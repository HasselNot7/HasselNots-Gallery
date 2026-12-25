import datetime
import hashlib
import threading
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Request, Response
from sqlalchemy import func
from sqlalchemy.orm import Session
from database import get_db
from models import Comment, Photo, Article, VisitLog
from schemas import CommentOut, CommentCreate
from auth import require_admin
import geoip
import ratelimit

router = APIRouter(prefix="/api", tags=["comments"])
_vmap_cache_lock = threading.Lock()
_vmap_cache: dict[int, tuple[tuple, dict]] = {}

# 评论限速：每 IP 每小时 20 条
_COMMENT_MAX = 20
_COMMENT_WINDOW = 3600
# PV 打点限速：每 IP 每分钟 300 次（拦截脚本灌库，不影响正常浏览）
_VISIT_MAX = 300
_VISIT_WINDOW = 60


def _client_ip(request: Request) -> str:
    return geoip.extract_client_ip(request) or "unknown"


def _serialize_public_comment(c: Comment) -> dict:
    return {
        "id": c.id,
        "photo_id": c.photo_id,
        "article_id": c.article_id,
        "author": c.author,
        "content": c.content,
        "ip_masked": geoip.mask_ip(c.ip_address),
        "ip_location": c.ip_location or "",
        "created_at": c.created_at,
    }


@router.get("/comments/admin")
def list_all_comments_admin(
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    """后台评论总览：按时间倒序返回全站评论并关联目标照片/文章标题与跳转链接。"""
    rows = db.query(Comment).order_by(Comment.created_at.desc()).limit(300).all()
    photo_ids = {c.photo_id for c in rows if c.photo_id is not None}
    article_ids = {c.article_id for c in rows if c.article_id is not None}

    photo_map = {}
    if photo_ids:
        import storage as r2
        for p in db.query(Photo).filter(Photo.id.in_(photo_ids)).all():
            thumb = ""
            if p.thumbnail_path and r2.is_remote(p.thumbnail_path):
                thumb = r2.public_url(p.thumbnail_path) or ""
            elif p.file_path and r2.is_remote(p.file_path):
                thumb = r2.public_url(p.file_path) or ""
            if not thumb:
                thumb = f"/api/photos/{p.id}/thumbnail"
            photo_map[p.id] = {"title": p.title or p.original_filename or f"#{p.id}", "thumb_url": thumb}

    article_map = {}
    if article_ids:
        for a in db.query(Article).filter(Article.id.in_(article_ids)).all():
            article_map[a.id] = {"title": a.title or a.slug, "slug": a.slug}

    out = []
    for c in rows:
        if c.photo_id is not None:
            info = photo_map.get(c.photo_id, {"title": f"照片 #{c.photo_id}", "thumb_url": ""})
            target_type = "photo"
            target_title = info["title"]
            target_url = f"/photo/{c.photo_id}"
            thumb_url = info["thumb_url"]
        elif c.article_id is not None:
            info = article_map.get(c.article_id, {"title": f"笔记 #{c.article_id}", "slug": ""})
            target_type = "article"
            target_title = info["title"]
            target_url = f"/blog/{info['slug']}" if info["slug"] else "/blog"
            thumb_url = ""
        else:
            target_type = "other"
            target_title = ""
            target_url = "/"
            thumb_url = ""
        out.append(
            {
                "id": c.id,
                "photo_id": c.photo_id,
                "article_id": c.article_id,
                "author": c.author,
                "content": c.content,
                "ip_address": c.ip_address or "",
                "ip_location": c.ip_location or "",
                "created_at": c.created_at.isoformat() + "Z" if c.created_at else "",
                "target_type": target_type,
                "target_title": target_title,
                "target_url": target_url,
                "thumb_url": thumb_url,
            }
        )
    return out


@router.get("/comments", response_model=list[CommentOut])
def list_comments(
    photo_id: int | None = Query(None),
    article_id: int | None = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(Comment)
    if photo_id is not None:
        query = query.filter(Comment.photo_id == photo_id)
    if article_id is not None:
        query = query.filter(Comment.article_id == article_id)
    return [_serialize_public_comment(c) for c in query.order_by(Comment.created_at.asc()).all()]


@router.post("/comments", response_model=CommentOut)
def create_comment(payload: CommentCreate, request: Request, db: Session = Depends(get_db)):
    from routes.settings import get_setting
    if get_setting(db, "allow_comments") == "false":
        raise HTTPException(status_code=403, detail="评论功能已关闭")
    ip = _client_ip(request)
    key = f"comment:{ip}"
    lockout = ratelimit.blocked(key, _COMMENT_MAX, _COMMENT_WINDOW)
    if lockout > 0:
        raise HTTPException(
            status_code=429,
            detail=f"Too many comments. Try again in {lockout} seconds.",
            headers={"Retry-After": str(lockout)},
        )
    if not payload.author.strip() or not payload.content.strip():
        raise HTTPException(status_code=400, detail="Author and content required")
    if len(payload.content) > 2000:
        raise HTTPException(status_code=400, detail="Comment too long")
    if payload.photo_id is None and payload.article_id is None:
        raise HTTPException(status_code=400, detail="Missing target")
    if payload.photo_id is not None:
        if not db.query(Photo).filter(Photo.id == payload.photo_id).first():
            raise HTTPException(status_code=404, detail="Photo not found")
    if payload.article_id is not None:
        if not db.query(Article).filter(Article.id == payload.article_id).first():
            raise HTTPException(status_code=404, detail="Article not found")
    stored_ip = "" if ip == "unknown" else ip
    ip_hash = hashlib.sha256(stored_ip.encode()).hexdigest()[:16] if stored_ip else ""
    ip_location = geoip.resolve_ip_location_sync(stored_ip, ip_hash, db) if stored_ip else ""
    comment = Comment(
        photo_id=payload.photo_id,
        article_id=payload.article_id,
        author=payload.author.strip()[:50],
        content=payload.content.strip(),
        ip_address=stored_ip,
        ip_location=ip_location,
    )
    ratelimit.record(key, _COMMENT_WINDOW)
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return _serialize_public_comment(comment)


@router.delete("/comments/{comment_id}")
def delete_comment(
    comment_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    comment = db.query(Comment).filter(Comment.id == comment_id).first()
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    db.delete(comment)
    db.commit()
    return {"ok": True}


@router.post("/visit")
def record_visit(
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """记录一次页面访问（PV），用 IP 哈希做 UV 去重，并异步解析城市级访客位置。"""
    ip = _client_ip(request)
    key = f"visit:{ip}"
    lockout = ratelimit.blocked(key, _VISIT_MAX, _VISIT_WINDOW)
    if lockout > 0:
        raise HTTPException(
            status_code=429,
            detail="Too many requests",
            headers={"Retry-After": str(lockout)},
        )
    ratelimit.record(key, _VISIT_WINDOW)
    path = (request.query_params.get("path") or "/")[:300]
    ip_hash = hashlib.sha256(ip.encode()).hexdigest()[:16]

    # 优先复用内存缓存或数据库里已解析过的同 ip_hash 坐标，0 外部开销
    hit, geo = geoip.get_cached_geo(ip_hash)
    if not hit:
        prev = (
            db.query(VisitLog)
            .filter(VisitLog.ip_hash == ip_hash, VisitLog.latitude.isnot(None))
            .order_by(VisitLog.id.desc())
            .first()
        )
        if prev:
            geo = {
                "country": prev.country or "",
                "country_code": prev.country_code or "",
                "region": prev.region or "",
                "city": prev.city or "",
                "latitude": prev.latitude,
                "longitude": prev.longitude,
            }
            geoip.put_cached_geo(ip_hash, geo)
            hit = True

    visit = VisitLog(
        path=path,
        ip_hash=ip_hash,
        country=geo["country"] if geo else "",
        country_code=geo["country_code"] if geo else "",
        region=geo["region"] if geo else "",
        city=geo["city"] if geo else "",
        latitude=geo["latitude"] if geo else None,
        longitude=geo["longitude"] if geo else None,
    )
    db.add(visit)
    db.commit()
    db.refresh(visit)

    if not hit:
        background_tasks.add_task(geoip.resolve_visit_geo_bg, visit.id, ip, ip_hash)

    return {"ok": True}


@router.get("/visitors/map")
def visitors_map(
    request: Request,
    response: Response,
    days: int = Query(0, ge=0, le=3650),
    db: Session = Depends(get_db),
):
    """公开的匿名化全球访客位置聚合接口（仅返回城市级统计，不含任何 IP 或路径隐私）。"""
    response.headers["Cache-Control"] = "private, max-age=15"

    # 指纹缓存：有新地理访客写入或跨小时时自动重算
    fp_row = (
        db.query(func.count(VisitLog.id), func.max(VisitLog.id))
        .filter(VisitLog.latitude.isnot(None))
        .one()
    )
    fp = (fp_row[0], fp_row[1] or 0, datetime.datetime.utcnow().strftime("%Y-%m-%d-%H"))
    cached_agg = None
    with _vmap_cache_lock:
        hit = _vmap_cache.get(days)
        if hit and hit[0] == fp:
            cached_agg = hit[1]

    if cached_agg is None:
        q = db.query(
            VisitLog.ip_hash,
            VisitLog.country,
            VisitLog.country_code,
            VisitLog.region,
            VisitLog.city,
            VisitLog.latitude,
            VisitLog.longitude,
            VisitLog.created_at,
        ).filter(VisitLog.latitude.isnot(None), VisitLog.longitude.isnot(None))

        if days > 0:
            since = datetime.datetime.utcnow() - datetime.timedelta(days=days)
            q = q.filter(VisitLog.created_at >= since)

        rows = q.all()

        city_buckets: dict[tuple[str, str, str], dict] = {}
        country_buckets: dict[tuple[str, str], dict] = {}
        all_visitors: set[str] = set()

        for ip_hash, country, cc, region, city, lat, lon, created_at in rows:
            country_s = (country or "Unknown").strip()
            cc_s = (cc or "").strip().upper()
            region_s = (region or "").strip()
            city_s = (city or region_s or country_s).strip()
            if ip_hash:
                all_visitors.add(ip_hash)

            ckey = (cc_s, country_s, city_s)
            cb = city_buckets.get(ckey)
            if cb is None:
                cb = {
                    "country": country_s,
                    "country_code": cc_s,
                    "region": region_s,
                    "city": city_s,
                    "lat_sum": 0.0,
                    "lon_sum": 0.0,
                    "visits": 0,
                    "ips": set(),
                    "last_visit": created_at,
                }
                city_buckets[ckey] = cb
            cb["lat_sum"] += float(lat)
            cb["lon_sum"] += float(lon)
            cb["visits"] += 1
            if ip_hash:
                cb["ips"].add(ip_hash)
            if created_at and (cb["last_visit"] is None or created_at > cb["last_visit"]):
                cb["last_visit"] = created_at

            nkey = (cc_s, country_s)
            nb = country_buckets.get(nkey)
            if nb is None:
                nb = {"country": country_s, "country_code": cc_s, "visits": 0, "ips": set()}
                country_buckets[nkey] = nb
            nb["visits"] += 1
            if ip_hash:
                nb["ips"].add(ip_hash)

        points = sorted(
            (
                {
                    "country": b["country"],
                    "country_code": b["country_code"],
                    "region": b["region"],
                    "city": b["city"],
                    "latitude": round(b["lat_sum"] / b["visits"], 4),
                    "longitude": round(b["lon_sum"] / b["visits"], 4),
                    "visits": b["visits"],
                    "visitors": len(b["ips"]),
                    "last_visit": b["last_visit"].isoformat() + "Z" if b["last_visit"] else "",
                }
                for b in city_buckets.values()
            ),
            key=lambda p: (-p["visitors"], -p["visits"], p["city"]),
        )

        countries = sorted(
            (
                {
                    "country": b["country"],
                    "country_code": b["country_code"],
                    "visits": b["visits"],
                    "visitors": len(b["ips"]),
                }
                for b in country_buckets.values()
            ),
            key=lambda c: (-c["visitors"], -c["visits"], c["country"]),
        )

        cached_agg = {
            "summary": {
                "total_visits": len(rows),
                "unique_visitors": len(all_visitors),
                "countries": len(countries),
                "cities": len(points),
            },
            "points": points,
            "countries": countries,
        }
        with _vmap_cache_lock:
            _vmap_cache[days] = (fp, cached_agg)

    # 识别当前访客自己所在的城市（仅用于高亮「你的位置」，不回传 IP）
    cur_ip = _client_ip(request)
    cur_hash = hashlib.sha256(cur_ip.encode()).hexdigest()[:16] if cur_ip else ""
    current_city = None
    if cur_hash:
        me = (
            db.query(VisitLog.country, VisitLog.country_code, VisitLog.city, VisitLog.latitude, VisitLog.longitude)
            .filter(VisitLog.ip_hash == cur_hash, VisitLog.latitude.isnot(None))
            .order_by(VisitLog.id.desc())
            .first()
        )
        if me:
            current_city = {
                "country": me.country or "",
                "country_code": (me.country_code or "").upper(),
                "city": me.city or "",
                "latitude": me.latitude,
                "longitude": me.longitude,
            }

    return {**cached_agg, "current": current_city}


@router.get("/analytics")
def analytics(db: Session = Depends(get_db), current_user=Depends(require_admin)):
    today = datetime.date.today()
    start_today = datetime.datetime.combine(today, datetime.time.min)
    start_week = start_today - datetime.timedelta(days=6)

    total_pv = db.query(VisitLog).count()
    today_pv = db.query(VisitLog).filter(VisitLog.created_at >= start_today).count()
    week_pv = db.query(VisitLog).filter(VisitLog.created_at >= start_week).count()
    total_uv = db.query(VisitLog.ip_hash).distinct().count()
    today_uv = (
        db.query(VisitLog.ip_hash)
        .filter(VisitLog.created_at >= start_today)
        .distinct()
        .count()
    )

    top_pages = (
        db.query(VisitLog.path, VisitLog.created_at)
        .filter(VisitLog.created_at >= start_week)
        .all()
    )
    page_counts: dict[str, int] = {}
    for path, _ in top_pages:
        page_counts[path] = page_counts.get(path, 0) + 1
    top_pages_out = sorted(page_counts.items(), key=lambda x: -x[1])[:10]

    top_photos = (
        db.query(Photo)
        .order_by(Photo.views.desc())
        .filter(Photo.views > 0)
        .limit(10)
        .all()
    )
    top_articles = (
        db.query(Article)
        .order_by(Article.views.desc())
        .filter(Article.views > 0)
        .limit(5)
        .all()
    )

    # 最近 7 天 PV 曲线
    days = []
    for i in range(7):
        day_start = start_today - datetime.timedelta(days=6 - i)
        day_end = day_start + datetime.timedelta(days=1)
        count = (
            db.query(VisitLog)
            .filter(VisitLog.created_at >= day_start, VisitLog.created_at < day_end)
            .count()
        )
        days.append({"date": day_start.date().isoformat(), "pv": count})

    return {
        "total_pv": total_pv,
        "today_pv": today_pv,
        "week_pv": week_pv,
        "total_uv": total_uv,
        "today_uv": today_uv,
        "top_pages": [{"path": p, "count": c} for p, c in top_pages_out],
        "top_photos": [
            {"id": p.id, "title": p.title, "views": p.views, "location": p.location_name}
            for p in top_photos
        ],
        "top_articles": [
            {"slug": a.slug, "title": a.title, "views": a.views} for a in top_articles
        ],
        "daily": days,
    }
