import datetime
import json
import math
import re
import threading
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session
from auth import require_admin
from database import get_db
import brand_norm as bn
from models import Gear, Photo, Setting
from routes.photos import photo_media_urls

router = APIRouter(prefix="/api/stats", tags=["stats"])
_equip_cache_lock = threading.Lock()
_equip_cache: tuple[tuple, dict] | None = None


def _num(text: str) -> float:
    m = re.search(r"\d+(?:\.\d+)?", text or "")
    return float(m.group()) if m else float("inf")


def _shutter_seconds(text: str) -> float:
    m = re.search(r"(\d+(?:\.\d+)?)(?:\s*/\s*(\d+(?:\.\d+)?))?", text or "")
    if not m:
        return float("inf")
    if m.group(2):
        return float(m.group(1)) / float(m.group(2))
    return float(m.group(1))


FOCAL_RANGES = [
    ("<16mm", lambda v: v < 16),
    ("16-24mm", lambda v: 16 <= v < 24),
    ("24-35mm", lambda v: 24 <= v < 35),
    ("35-50mm", lambda v: 35 <= v < 50),
    ("50-85mm", lambda v: 50 <= v < 85),
    ("85-135mm", lambda v: 85 <= v < 135),
    ("135-200mm", lambda v: 135 <= v < 200),
    ("200-300mm", lambda v: 200 <= v < 300),
    (">300mm", lambda v: v >= 300),
]


def _focal_bucket(text: str) -> str | None:
    v = _num(text)
    if v == float("inf"):
        return None
    for label, in_range in FOCAL_RANGES:
        if in_range(v):
            return label
    return None


def _focal_buckets(db: Session) -> list[dict]:
    values = (
        db.query(Photo.id, Photo.focal_length)
        .filter(Photo.is_published == True, Photo.focal_length.isnot(None), Photo.focal_length != "")
        .all()
    )
    counts: dict[str, int] = {}
    for _, raw in values:
        label = _focal_bucket(raw)
        if label:
            counts[label] = counts.get(label, 0) + 1
    return [{"name": label, "count": counts.get(label, 0)} for label, _ in FOCAL_RANGES]


APERTURE_RANGES = [
    # 名字里的 ">" 指光圈更大（f 数更小），跟数值大小相反 —— 沿用摄影习惯写法
    (">f/1.4", lambda v: 0 < v < 1.4),
    ("f/1.4-1.8", lambda v: 1.4 <= v < 1.8),
    ("f/1.8-2", lambda v: 1.8 <= v < 2.0),
    ("f/2-2.8", lambda v: 2.0 <= v < 2.8),
    ("f/2.8-4", lambda v: 2.8 <= v < 4.0),
    ("f/4-5.6", lambda v: 4.0 <= v < 5.6),
    ("f/5.6-8", lambda v: 5.6 <= v < 8.0),
    ("<f/8", lambda v: v >= 8.0),
]


def _aperture_bucket(text: str) -> str | None:
    v = _num(text)
    if v == float("inf") or v <= 0:
        return None
    for label, in_range in APERTURE_RANGES:
        if in_range(v):
            return label
    return None


def _aperture_buckets(db: Session) -> list[dict]:
    values = (
        db.query(Photo.id, Photo.aperture)
        .filter(Photo.is_published == True, Photo.aperture.isnot(None), Photo.aperture != "")
        .all()
    )
    counts: dict[str, int] = {}
    for _, raw in values:
        label = _aperture_bucket(raw)
        if label:
            counts[label] = counts.get(label, 0) + 1
    return [{"name": label, "count": counts.get(label, 0)} for label, _ in APERTURE_RANGES]


def _opt_num(text) -> float | None:
    """从 'f/2.8'、'35mm' 这类串里取第一个数字；取不到给 None（_num 给 inf，别混用）。"""
    m = re.search(r"\d+(?:\.\d+)?", text or "")
    return float(m.group()) if m else None


def _brand_counts(db: Session, field) -> list[dict]:
    """品牌分布。没存过 Make 的老照片归进「未记录」，环形图各扇区之和才等于总张数。"""
    rows = (
        db.query(field, func.count(Photo.id))
        .filter(Photo.is_published == True)
        .group_by(field)
        .all()
    )
    counts: dict[str, int] = {}
    for name, cnt in rows:
        key = bn.normalize_brand(name) or "未记录"
        counts[key] = counts.get(key, 0) + cnt
    return sorted(({"name": k, "count": v} for k, v in counts.items()), key=lambda r: -r["count"])


def _yearly_counts(db: Session) -> list[dict]:
    rows = (
        db.query(func.strftime("%Y", Photo.shoot_time), func.count(Photo.id))
        .filter(Photo.is_published == True, Photo.shoot_time.isnot(None))
        .group_by(func.strftime("%Y", Photo.shoot_time))
        .all()
    )
    return sorted(({"name": y, "count": c} for y, c in rows if y), key=lambda r: r["name"])


def _recent_months(anchor, span: int = 12) -> list[str]:
    """以最后一张有拍摄时间的照片为锚点往回数 span 个月；用今天会让老库全是空柱。"""
    labels = []
    year, month = anchor.year, anchor.month
    for _ in range(span):
        labels.append(f"{year:04d}-{month:02d}")
        month -= 1
        if month == 0:
            year, month = year - 1, 12
    return list(reversed(labels))


def _gear_rows(db: Session, months: list[str], total: int) -> list[dict]:
    """每条器材的实际用量：出片张数、占比、近 12 个月序列、拍过的焦段区间、常用最大光圈。
    与照片的对应关系是 model 字符串相等（两边都先 clean 掉 NUL 与 '----'）。"""
    shots = (
        db.query(
            Photo.camera_model, Photo.lens_model, Photo.camera_make, Photo.lens_make,
            Photo.focal_length, Photo.aperture, Photo.shoot_time,
        )
        .filter(Photo.is_published == True)
        .all()
    )
    slot_of = {label: i for i, label in enumerate(months)}
    buckets: dict[tuple[str, str], list] = {}
    for s in shots:
        for kind, model, make in (
            ("camera", s.camera_model, s.camera_make),
            ("lens", s.lens_model, s.lens_make),
        ):
            key = (kind, bn.clean(model))
            if key[1]:
                buckets.setdefault(key, []).append(s)

    out = []
    for g in db.query(Gear).all():
        rows = buckets.get((g.kind, bn.clean(g.model)), [])
        series = [0] * len(months)
        focals, apertures, dates, brands = [], [], [], []
        for s in rows:
            if s.shoot_time:
                dates.append(s.shoot_time)
                slot = slot_of.get(s.shoot_time.strftime("%Y-%m"))
                if slot is not None:
                    series[slot] += 1
            focal = _opt_num(s.focal_length)
            if focal:
                focals.append(focal)
            aperture = _opt_num(s.aperture)
            if aperture:
                apertures.append(aperture)
            make = bn.normalize_brand(s.camera_make if g.kind == "camera" else s.lens_make)
            if make:
                brands.append(make)
        # 焦段与最大光圈是镜头的属性，机身卡片上出现「F1.4」只会让人以为是快门参数。
        # 没登记过的镜头退回「拍过的值」：定焦头一定准，变焦头只是下限，后台填了就以它为准。
        observed_range = observed_aperture = ""
        if g.kind == "lens" and focals:
            lo, hi = min(focals), max(focals)
            observed_range = f"{int(lo)}mm" if lo == hi else f"{int(lo)}-{int(hi)}mm"
            observed_aperture = f"F{min(apertures):g}" if apertures else ""
        out.append({
            "id": g.id,
            "kind": g.kind,
            # 后台填的品牌优先，空了才退回照片里的 Make
            "brand": bn.normalize_brand(g.brand) or (brands[0] if brands else ""),
            "model": g.model,
            "label": g.label,
            "note": g.note,
            "focal_range": g.focal_range or observed_range,
            "max_aperture": g.max_aperture or observed_aperture,
            "has_image": bool(g.image_path),
            "photos": len(rows),
            "share": round(len(rows) / total * 100, 1) if total else 0.0,
            "series": series,
            "first_shot": min(dates).strftime("%Y-%m-%d") if dates else "",
            "last_shot": max(dates).strftime("%Y-%m-%d") if dates else "",
        })
    out.sort(key=lambda r: (-r["photos"], r["brand"], r["model"]))
    return out


def _range_buckets(db: Session, field, parse, ranges) -> list[dict]:
    """按区间统计某个 EXIF 字符串字段。区间互斥，取第一个命中的；零值区间照样返回，
    柱状图靠它保持横轴连续（焦段/光圈两张图本来就是这个形状，ISO 与快门跟着对齐）。"""
    values = (
        db.query(field)
        .filter(Photo.is_published == True, field.isnot(None), field != "")
        .all()
    )
    counts: dict[str, int] = {}
    for (raw,) in values:
        v = parse(raw)
        if v is None:
            continue
        for label, in_range in ranges:
            if in_range(v):
                counts[label] = counts.get(label, 0) + 1
                break
    return [{"name": label, "count": counts.get(label, 0)} for label, _ in ranges]


# 边界一律「下开上闭」，这样 ISO 200 归 100-200、400 归 200-400，不会两头都数一遍
ISO_RANGES = [
    ("≤100", lambda v: v <= 100),
    ("100-200", lambda v: 100 < v <= 200),
    ("200-400", lambda v: 200 < v <= 400),
    ("400-800", lambda v: 400 < v <= 800),
    ("800-1600", lambda v: 800 < v <= 1600),
    ("1600-3200", lambda v: 1600 < v <= 3200),
    ("3200-6400", lambda v: 3200 < v <= 6400),
    ("6400-12800", lambda v: 6400 < v <= 12800),
    (">12800", lambda v: v > 12800),
]

# 快门按秒数排，从长曝到高速；1/15、1/4 这类用分数写才看得懂是快门而不是时长
SHUTTER_RANGES = [
    ("≥1s", lambda v: v >= 1),
    ("1/4-1s", lambda v: 0.25 <= v < 1),
    ("1/15-1/4", lambda v: 1 / 15 <= v < 0.25),
    ("1/60-1/15", lambda v: 1 / 60 <= v < 1 / 15),
    ("1/125-1/60", lambda v: 1 / 125 <= v < 1 / 60),
    ("1/250-1/125", lambda v: 1 / 250 <= v < 1 / 125),
    ("1/500-1/250", lambda v: 1 / 500 <= v < 1 / 250),
    ("1/1000-1/500", lambda v: 0.001 <= v < 1 / 500),
    ("<1/1000", lambda v: v < 0.001),
]


def _iso_num(text) -> float | None:
    return _opt_num(text)


def _shutter_num(text) -> float | None:
    seconds = _shutter_seconds(text)
    # _shutter_seconds 认不出来时给 inf，会被 ≥1s 那档全接走，必须先挡掉
    return None if seconds == float("inf") else seconds


@router.get("/equipment")
def equipment_stats(response: Response, db: Session = Depends(get_db)):
    global _equip_cache
    response.headers["Cache-Control"] = "public, max-age=30, stale-while-revalidate=120"

    # 轻量指纹：只要照片/器材表没有增删改，直接命中内存缓存（<1ms）
    p_fp = db.query(func.count(Photo.id), func.max(Photo.updated_at)).one()
    g_fp = db.query(func.count(Gear.id), func.max(Gear.updated_at)).one()
    fp = (p_fp[0], str(p_fp[1] or ""), g_fp[0], str(g_fp[1] or ""))
    with _equip_cache_lock:
        if _equip_cache and _equip_cache[0] == fp:
            return _equip_cache[1]

    def group(field, exclude=""):
        q = db.query(field, func.count(Photo.id).label("cnt")).filter(
            Photo.is_published == True, field != "", field.isnot(None)
        )
        if exclude:
            q = q.filter(field != exclude)
        rows = q.group_by(field).all()
        return [{"name": name, "count": cnt} for name, cnt in rows]

    total = db.query(func.count(Photo.id)).filter(Photo.is_published == True).scalar() or 0

    last_shot = (
        db.query(func.max(Photo.shoot_time))
        .filter(Photo.is_published == True, Photo.shoot_time.isnot(None))
        .scalar()
    )
    months = _recent_months(last_shot or datetime.datetime.now())

    result = {
        "total_photos": total,
        "cameras": sorted(group(Photo.camera_model), key=lambda r: -r["count"]),
        "lenses": sorted(group(Photo.lens_model, exclude="----"), key=lambda r: -r["count"]),
        "focal_lengths": _focal_buckets(db),
        "apertures": _aperture_buckets(db),
        "iso_ranges": _range_buckets(db, Photo.iso, _iso_num, ISO_RANGES),
        "shutter_ranges": _range_buckets(db, Photo.shutter_speed, _shutter_num, SHUTTER_RANGES),
        "camera_brands": _brand_counts(db, Photo.camera_make),
        "lens_brands": _brand_counts(db, Photo.lens_make),
        "yearly": _yearly_counts(db),
        "months": months,
        "gear": _gear_rows(db, months, total),
    }
    with _equip_cache_lock:
        _equip_cache = (fp, result)
    return result


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r1, r2 = math.radians(lat1), math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = math.sin(dlat / 2) ** 2 + math.cos(r1) * math.cos(r2) * math.sin(dlng / 2) ** 2
    return 6371.0 * 2.0 * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))


def _brief_photo(p: Photo) -> dict:
    image_url, thumb_url = photo_media_urls(p)
    return {
        "id": p.id,
        "title": p.title or p.filename or "",
        "location_name": (p.location_name or "").strip(),
        "latitude": p.latitude,
        "longitude": p.longitude,
        "shoot_time": p.shoot_time.isoformat() if p.shoot_time else None,
        "camera_model": bn.clean(p.camera_model),
        "lens_model": bn.clean(p.lens_model),
        "focal_length": p.focal_length or "",
        "aperture": p.aperture or "",
        "shutter_speed": p.shutter_speed or "",
        "iso": p.iso or "",
        "views": p.views or 0,
        "image_url": image_url,
        "thumb_url": thumb_url,
    }


YEAR_REVIEW_SETTING_KEY = "year_review_config"


def _load_year_review_config(db: Session) -> dict:
    row = db.query(Setting).filter(Setting.key == YEAR_REVIEW_SETTING_KEY).first()
    if not row or not row.value:
        return {"brand": "", "years": {}}
    try:
        parsed = json.loads(row.value)
        if not isinstance(parsed, dict):
            return {"brand": "", "years": {}}
        brand = parsed.get("brand") if isinstance(parsed.get("brand"), str) else ""
        years = parsed.get("years") if isinstance(parsed.get("years"), dict) else {}
        return {"brand": brand, "years": years}
    except Exception:
        return {"brand": "", "years": {}}


def _save_year_review_config(db: Session, cfg: dict) -> None:
    raw = json.dumps(cfg, ensure_ascii=False)
    row = db.query(Setting).filter(Setting.key == YEAR_REVIEW_SETTING_KEY).first()
    if row:
        row.value = raw
    else:
        db.add(Setting(key=YEAR_REVIEW_SETTING_KEY, value=raw))
    db.commit()


def _normalize_year_entry(entry: object) -> dict:
    if not isinstance(entry, dict):
        return {"title": "", "cover_photo_id": None, "highlight_ids": []}
    title = entry.get("title").strip() if isinstance(entry.get("title"), str) else ""
    cover_raw = entry.get("cover_photo_id")
    cover_id = int(cover_raw) if isinstance(cover_raw, int) and cover_raw > 0 else None
    hl_raw = entry.get("highlight_ids")
    hl_ids: list[int] = []
    if isinstance(hl_raw, list):
        seen: set[int] = set()
        for item in hl_raw:
            if isinstance(item, int) and item > 0 and item not in seen:
                seen.add(item)
                hl_ids.append(item)
    return {"title": title, "cover_photo_id": cover_id, "highlight_ids": hl_ids}


class YearReviewConfigUpdate(BaseModel):
    year_key: str
    brand: Optional[str] = None
    title: Optional[str] = None
    cover_photo_id: Optional[int] = None
    clear_cover: bool = False
    highlight_ids: Optional[list[int]] = None


@router.put("/year-review/config")
def update_year_review_config(
    payload: YearReviewConfigUpdate,
    db: Session = Depends(get_db),
    _admin=Depends(require_admin),
):
    year_key = (payload.year_key or "").strip()
    if year_key != "all" and not (year_key.isdigit() and len(year_key) == 4):
        raise HTTPException(status_code=400, detail="Invalid year_key")

    cfg = _load_year_review_config(db)
    if payload.brand is not None:
        cfg["brand"] = payload.brand.strip()[:48]

    years = dict(cfg.get("years") or {})
    entry = _normalize_year_entry(years.get(year_key))

    if payload.title is not None:
        entry["title"] = payload.title.strip()[:80]
    if payload.clear_cover:
        entry["cover_photo_id"] = None
    elif payload.cover_photo_id is not None:
        entry["cover_photo_id"] = payload.cover_photo_id if payload.cover_photo_id > 0 else None
    if payload.highlight_ids is not None:
        seen: set[int] = set()
        cleaned: list[int] = []
        for pid in payload.highlight_ids:
            if isinstance(pid, int) and pid > 0 and pid not in seen:
                seen.add(pid)
                cleaned.append(pid)
        entry["highlight_ids"] = cleaned[:24]

    if entry["title"] or entry["cover_photo_id"] is not None or entry["highlight_ids"]:
        years[year_key] = entry
    else:
        years.pop(year_key, None)

    cfg["years"] = years
    _save_year_review_config(db, cfg)
    return {
        "brand": cfg["brand"],
        "year_key": year_key,
        **entry,
    }


@router.get("/year-review/candidates")
def year_review_candidates(
    year: str = Query("all"),
    db: Session = Depends(get_db),
    _admin=Depends(require_admin),
):
    """供年鉴策展弹窗选取年度封面与年度精选的轻量照片列表。"""
    q = db.query(Photo).filter(Photo.is_published == True).order_by(Photo.shoot_time.desc(), Photo.id.desc())
    rows = q.all()
    if year != "all" and year.isdigit():
        target_year = int(year)
        rows = [p for p in rows if p.shoot_time and p.shoot_time.year == target_year]
    return [_brief_photo(p) for p in rows]


@router.get("/year-review")
def year_review(
    response: Response,
    year: str = Query("latest"),
    db: Session = Depends(get_db),
):
    """年度摄影年鉴：按年份（或全部）汇总拍摄节奏、时段光影、地理极点、光学偏好与年度代表作。"""
    response.headers["Cache-Control"] = "no-cache"

    all_photos = (
        db.query(Photo)
        .filter(Photo.is_published == True)
        .order_by(Photo.shoot_time.asc(), Photo.id.asc())
        .all()
    )
    photo_by_id = {p.id: p for p in all_photos}

    years_set = sorted({p.shoot_time.year for p in all_photos if p.shoot_time}, reverse=True)
    selected_year: int | None
    if year == "all":
        selected_year = None
    elif year.isdigit() and int(year) in years_set:
        selected_year = int(year)
    else:
        selected_year = years_set[0] if years_set else None

    year_key = str(selected_year) if selected_year is not None else "all"
    cfg = _load_year_review_config(db)
    year_cfg = _normalize_year_entry((cfg.get("years") or {}).get(year_key))

    photos = [
        p for p in all_photos
        if selected_year is None or (p.shoot_time and p.shoot_time.year == selected_year)
    ]

    monthly = [0] * 12
    hourly = [0] * 24
    active_days: set[str] = set()
    cam_counts: dict[str, int] = {}
    lens_counts: dict[str, int] = {}
    focal_counts: dict[str, int] = {}
    aperture_counts: dict[str, int] = {}
    iso_values: list[int] = []
    city_counts: dict[str, int] = {}
    total_views = 0

    for p in photos:
        total_views += p.views or 0
        if p.shoot_time:
            monthly[p.shoot_time.month - 1] += 1
            hourly[p.shoot_time.hour] += 1
            active_days.add(p.shoot_time.strftime("%Y-%m-%d"))
        cam = bn.clean(p.camera_model)
        if cam:
            cam_counts[cam] = cam_counts.get(cam, 0) + 1
        lens = bn.clean(p.lens_model)
        if lens and lens != "----":
            lens_counts[lens] = lens_counts.get(lens, 0) + 1
        fl = (p.focal_length or "").strip()
        if fl:
            focal_counts[fl] = focal_counts.get(fl, 0) + 1
        ap = (p.aperture or "").strip()
        if ap:
            aperture_counts[ap] = aperture_counts.get(ap, 0) + 1
        iso_n = _iso_num(p.iso or "")
        if iso_n != float("inf") and iso_n > 0:
            iso_values.append(int(iso_n))
        loc = (p.location_name or "").strip()
        if loc:
            city_counts[loc] = city_counts.get(loc, 0) + 1

    # 时段光影分布（按拍摄小时）
    time_bands = [
        {"id": "dawn", "label": "拂晓清晨", "hours": "05–08", "count": sum(hourly[5:8])},
        {"id": "day", "label": "日间光影", "hours": "08–16", "count": sum(hourly[8:16])},
        {"id": "golden", "label": "黄金时刻", "hours": "16–19", "count": sum(hourly[16:19])},
        {"id": "blue", "label": "蓝调夜幕", "hours": "19–23", "count": sum(hourly[19:23])},
        {"id": "midnight", "label": "午夜暗房", "hours": "23–05", "count": hourly[23] + sum(hourly[0:5])},
    ]

    # 地理极点与累计里程（按时间顺序累计相邻 >15km 的城际移动距离）
    geo_photos = [p for p in photos if p.latitude is not None and p.longitude is not None]
    total_km = 0.0
    prev_geo: tuple[float, float] | None = None
    for p in geo_photos:
        cur = (float(p.latitude), float(p.longitude))
        if prev_geo is not None:
            d = _haversine_km(prev_geo[0], prev_geo[1], cur[0], cur[1])
            if d >= 15.0:
                total_km += d
                prev_geo = cur
        else:
            prev_geo = cur

    extremes: dict[str, dict | None] = {"north": None, "south": None, "east": None, "west": None}
    if geo_photos:
        extremes["north"] = _brief_photo(max(geo_photos, key=lambda p: float(p.latitude)))
        extremes["south"] = _brief_photo(min(geo_photos, key=lambda p: float(p.latitude)))
        extremes["east"] = _brief_photo(max(geo_photos, key=lambda p: float(p.longitude)))
        extremes["west"] = _brief_photo(min(geo_photos, key=lambda p: float(p.longitude)))

    def _top_entry(d: dict[str, int]) -> dict | None:
        if not d:
            return None
        name, cnt = max(d.items(), key=lambda kv: kv[1])
        return {"name": name, "count": cnt}

    iso_values.sort()
    median_iso = iso_values[len(iso_values) // 2] if iso_values else None

    busiest_month = None
    if any(monthly):
        m_idx = max(range(12), key=lambda i: monthly[i])
        busiest_month = {"month": m_idx + 1, "count": monthly[m_idx]}

    # 年度封面：优先使用后台自定义封面，未设置时自动取浏览量最高的作品
    ranked = sorted(photos, key=lambda p: (-(p.views or 0), -(p.id or 0)))
    custom_cover_id = year_cfg["cover_photo_id"]
    cover_photo: Photo | None = (
        photo_by_id.get(custom_cover_id) if custom_cover_id is not None else None
    )
    if cover_photo is None and ranked:
        cover_photo = ranked[0]

    # 年度精选：优先使用自定义顺序列表，未设置时兼顾浏览量与地点多样性自动选最多 7 张（排除封面）
    custom_hl_ids = year_cfg["highlight_ids"]
    highlights: list[Photo] = []
    if custom_hl_ids:
        for pid in custom_hl_ids:
            p = photo_by_id.get(pid)
            if p is not None:
                highlights.append(p)
    else:
        used_locs: dict[str, int] = {}
        cover_id = cover_photo.id if cover_photo else None
        for p in ranked:
            if len(highlights) >= 7:
                break
            if p.id == cover_id:
                continue
            loc_key = (p.location_name or "").strip() or f"_id_{p.id}"
            if used_locs.get(loc_key, 0) < 2:
                highlights.append(p)
                used_locs[loc_key] = used_locs.get(loc_key, 0) + 1
        if len(highlights) < 7:
            chosen = {p.id for p in highlights}
            if cover_id is not None:
                chosen.add(cover_id)
            for p in ranked:
                if len(highlights) >= 7:
                    break
                if p.id not in chosen:
                    highlights.append(p)

    return {
        "available_years": years_set,
        "selected_year": selected_year if selected_year is not None else "all",
        "summary": {
            "total_photos": len(photos),
            "active_days": len(active_days),
            "cities_count": len(city_counts),
            "total_distance_km": int(round(total_km)),
            "total_views": total_views,
            "busiest_month": busiest_month,
        },
        "monthly": [{"month": i + 1, "count": monthly[i]} for i in range(12)],
        "hourly": hourly,
        "time_of_day": time_bands,
        "signature": {
            "top_camera": _top_entry(cam_counts),
            "top_lens": _top_entry(lens_counts),
            "top_focal": _top_entry(focal_counts),
            "top_aperture": _top_entry(aperture_counts),
            "median_iso": median_iso,
        },
        "top_cities": [
            {"name": name, "count": cnt}
            for name, cnt in sorted(city_counts.items(), key=lambda kv: -kv[1])[:6]
        ],
        "extremes": extremes,
        "cover": _brief_photo(cover_photo) if cover_photo else None,
        "highlights": [_brief_photo(p) for p in highlights],
        "curation": {
            "brand": cfg.get("brand", ""),
            "title": year_cfg["title"],
            "cover_photo_id": year_cfg["cover_photo_id"],
            "highlight_ids": year_cfg["highlight_ids"],
        },
    }
