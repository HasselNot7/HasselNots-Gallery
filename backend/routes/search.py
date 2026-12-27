from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy import func
from sqlalchemy.orm import Session
from database import get_db
from models import Photo, Article, Album
from schemas import ArticleOut
from routes.photos import photo_to_out
import geoip
import ratelimit
import storage as r2

router = APIRouter(prefix="/api/search", tags=["search"])

_SEARCH_MAX = 60
_SEARCH_WINDOW = 60


def _album_cover_thumb(db: Session, album: Album) -> str:
    photo = None
    if album.cover_photo_id:
        photo = db.query(Photo).filter(Photo.id == album.cover_photo_id).first()
    if not photo:
        photo = (
            db.query(Photo)
            .filter(Photo.album_id == album.id, Photo.is_published == True)
            .order_by(Photo.shoot_time.desc().nullslast(), Photo.created_at.desc())
            .first()
        )
    if not photo:
        return ""
    if photo.thumbnail_path and r2.is_remote(photo.thumbnail_path):
        return r2.public_url(photo.thumbnail_path) or ""
    if photo.file_path and r2.is_remote(photo.file_path):
        return r2.public_url(photo.file_path) or ""
    return f"/api/photos/{photo.id}/thumbnail"


@router.get("/suggestions")
def search_suggestions(request: Request, response: Response, db: Session = Depends(get_db)):
    """返回基于真实图库数据的检索建议（高频地点、机身、镜头、近期作品与归档计数）。"""
    ip = geoip.extract_client_ip(request) or "unknown"
    retry_after = ratelimit.check_and_record(f"search_sug:{ip}", _SEARCH_MAX, _SEARCH_WINDOW)
    if retry_after > 0:
        raise HTTPException(status_code=429, detail="Too many requests", headers={"Retry-After": str(retry_after)})
    response.headers["Cache-Control"] = "public, max-age=30, stale-while-revalidate=60"
    top_locations = (
        db.query(Photo.location_name, func.count(Photo.id).label("cnt"))
        .filter(Photo.is_published == True, Photo.location_name != "", Photo.location_name.isnot(None))
        .group_by(Photo.location_name)
        .order_by(func.count(Photo.id).desc())
        .limit(8)
        .all()
    )
    top_cameras = (
        db.query(Photo.camera_model, func.count(Photo.id).label("cnt"))
        .filter(Photo.is_published == True, Photo.camera_model != "", Photo.camera_model.isnot(None))
        .group_by(Photo.camera_model)
        .order_by(func.count(Photo.id).desc())
        .limit(6)
        .all()
    )
    top_lenses = (
        db.query(Photo.lens_model, func.count(Photo.id).label("cnt"))
        .filter(Photo.is_published == True, Photo.lens_model != "", Photo.lens_model.isnot(None))
        .group_by(Photo.lens_model)
        .order_by(func.count(Photo.id).desc())
        .limit(6)
        .all()
    )
    recent_photos = (
        db.query(Photo)
        .filter(Photo.is_published == True)
        .order_by(Photo.shoot_time.desc().nullslast(), Photo.created_at.desc())
        .limit(6)
        .all()
    )
    photo_count = db.query(func.count(Photo.id)).filter(Photo.is_published == True).scalar() or 0
    album_count = db.query(func.count(Album.id)).filter(Album.is_published == True).scalar() or 0
    article_count = db.query(func.count(Article.id)).filter(Article.is_published == True).scalar() or 0

    return {
        "locations": [{"label": name, "count": cnt} for name, cnt in top_locations],
        "cameras": [{"label": name, "count": cnt} for name, cnt in top_cameras],
        "lenses": [{"label": name, "count": cnt} for name, cnt in top_lenses],
        "recent_photos": [photo_to_out(p) for p in recent_photos],
        "counts": {
            "photos": photo_count,
            "albums": album_count,
            "articles": article_count,
        },
    }


@router.get("")
def search(request: Request, q: str = Query(..., min_length=1, max_length=100), db: Session = Depends(get_db)):
    ip = geoip.extract_client_ip(request) or "unknown"
    retry_after = ratelimit.check_and_record(f"search:{ip}", _SEARCH_MAX, _SEARCH_WINDOW)
    if retry_after > 0:
        raise HTTPException(status_code=429, detail="Too many requests", headers={"Retry-After": str(retry_after)})
    like = f"%{q.strip()}%"
    photos = (
        db.query(Photo)
        .filter(
            Photo.is_published == True,
            (
                Photo.title.ilike(like)
                | Photo.description.ilike(like)
                | Photo.location_name.ilike(like)
                | Photo.camera_model.ilike(like)
                | Photo.lens_model.ilike(like)
                | Photo.tags.ilike(like)
                | Photo.original_filename.ilike(like)
            ),
        )
        .order_by(Photo.shoot_time.desc().nullslast(), Photo.created_at.desc())
        .limit(60)
        .all()
    )
    albums_rows = (
        db.query(Album)
        .filter(
            Album.is_published == True,
            (
                Album.title.ilike(like)
                | Album.description.ilike(like)
                | Album.slug.ilike(like)
            ),
        )
        .order_by(Album.created_at.desc())
        .limit(12)
        .all()
    )
    albums = []
    for alb in albums_rows:
        cnt = db.query(func.count(Photo.id)).filter(Photo.album_id == alb.id, Photo.is_published == True).scalar() or 0
        albums.append(
            {
                "id": alb.id,
                "slug": alb.slug,
                "title": alb.title,
                "description": alb.description or "",
                "cover_thumb_url": _album_cover_thumb(db, alb),
                "photo_count": cnt,
            }
        )
    articles = (
        db.query(Article)
        .filter(
            Article.is_published == True,
            (
                Article.title.ilike(like)
                | Article.excerpt.ilike(like)
                | Article.tags.ilike(like)
            ),
        )
        .order_by(Article.created_at.desc())
        .limit(20)
        .all()
    )
    return {
        "query": q.strip(),
        "photos": [photo_to_out(p) for p in photos],
        "albums": albums,
        "articles": [ArticleOut.model_validate(a) for a in articles],
    }
