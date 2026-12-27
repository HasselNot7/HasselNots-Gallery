import os
import re
import uuid
import base64
import datetime
import json
import urllib.request
import urllib.parse
from fractions import Fraction
from io import BytesIO
from fastapi import APIRouter, Body, Depends, HTTPException, UploadFile, File, Form, Query, Request
from fastapi.responses import FileResponse, RedirectResponse, Response
from sqlalchemy import func
from sqlalchemy.orm import Session
from PIL import Image
from PIL.ExifTags import TAGS, GPSTAGS
from PIL import ImageOps
from database import get_db
from models import Album, Photo
from schemas import (
    PhotoOut,
    PhotoUpdate,
    BatchDelete,
    BatchStatus,
    BatchAlbum,
    BatchLocation,
    PhotoLocationUpdate,
    RegeocodeAllRequest,
)
from auth import get_current_user, require_admin, user_from_token
import brand_norm as bn
import storage
import ratelimit
from routes.gear import sync_gear_from_photo
from routes.settings import get_setting
from routes.geocode import _outside_china, _wgs84_to_gcj02

# Register HEIF/HEIC opener so PIL can decode iPhone photos
try:
    import pillow_heif
    pillow_heif.register_heif_opener()
except ImportError:
    pass

router = APIRouter(prefix="/api/photos", tags=["photos"])
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
THUMBNAIL_SIZE = (800, 800)
MAX_UPLOAD_BYTES = 100 * 1024 * 1024

import geoip
import ratelimit

# 浏览量限速：每 IP 每张照片每分钟 2 次，防止刷计数
_VIEW_MAX = 2
_VIEW_WINDOW = 60
# canvas-source 代理流限速：防脚本并发从 R2 拖原图打满 VPS 出口带宽
_CANVAS_FULL_MAX = 25
_CANVAS_THUMB_MAX = 120
_CANVAS_WINDOW = 60


def _client_ip(request: Request) -> str:
    return geoip.extract_client_ip(request) or "unknown"


def photo_media_urls(photo: Photo) -> tuple[str, str]:
    """Return (image_url, thumb_url).

    Published R2 objects with a configured public CDN domain skip the backend
    302 redirect hop and point directly to R2_PUBLIC_URL; unpublished items and
    local/presigned storage keep going through /api/photos/{id}/...
    """
    fallback_image = f"/api/photos/{photo.id}/image"
    fallback_thumb = f"/api/photos/{photo.id}/thumbnail"
    if not photo.is_published or not storage.PUBLIC_URL:
        return fallback_image, fallback_thumb
    image_url = storage.public_url(photo.file_path) if storage.is_remote(photo.file_path) else fallback_image
    thumb_src = photo.thumbnail_path or photo.file_path
    thumb_url = storage.public_url(thumb_src) if storage.is_remote(thumb_src) else fallback_thumb
    return image_url or fallback_image, thumb_url or fallback_thumb


def photo_to_out(photo: Photo) -> PhotoOut:
    out = PhotoOut.model_validate(photo)
    out.image_url, out.thumb_url = photo_media_urls(photo)
    return out


def _apply_photo_filters(
    query,
    album_id: int | None = None,
    camera: str | None = None,
    lens: str | None = None,
    location: str | None = None,
):
    if album_id is not None:
        query = query.filter(Photo.album_id == album_id)
    if camera and camera.strip():
        target = bn.clean(camera)
        query = query.filter(func.trim(func.replace(Photo.camera_model, "\x00", "")) == target)
    if lens and lens.strip():
        target = bn.clean(lens)
        query = query.filter(func.trim(func.replace(Photo.lens_model, "\x00", "")) == target)
    if location and location.strip():
        target = location.strip()
        query = query.filter(func.trim(Photo.location_name) == target)
    return query


def _resolve_path(stored_path: str) -> str:
    """Resolve a stored path to a real filesystem path.

    New uploads store bare filenames; legacy rows may contain absolute paths
    from another machine. Always prefer resolving against UPLOAD_DIR so the
    DB stays portable across servers.
    """
    if not stored_path:
        return ""
    name = os.path.basename(stored_path)
    local = os.path.join(UPLOAD_DIR, name)
    if os.path.exists(local):
        return local
    if os.path.exists(stored_path):
        return stored_path
    return local


def _remove_media(stored_paths):
    """Delete stored media files (local or remote R2 object)."""
    for stored in stored_paths:
        if not stored:
            continue
        if storage.is_remote(stored):
            storage.delete_object(stored)
        else:
            path = _resolve_path(stored)
            if path and os.path.exists(path):
                os.remove(path)


def _reverse_geocode_amap(lat: float, lng: float, api_key: str) -> str:
    """高德逆地理编码（v3/geocode/regeo，15 万/月基础 LBS 配额）。

    仅对中国境内坐标生效，产出规范中文城市名（如「北京市」「南京市」「万宁市」「香港」）；
    境外坐标或调用失败返回空串，由调用方自动回退至 BigDataCloud / Nominatim。
    """
    if not api_key or _outside_china(lng, lat):
        return ""
    try:
        g_lat, g_lng = _wgs84_to_gcj02(lat, lng)
        url = "https://restapi.amap.com/v3/geocode/regeo?" + urllib.parse.urlencode(
            {
                "location": f"{g_lng:.6f},{g_lat:.6f}",
                "key": api_key,
                "extensions": "base",
            }
        )
        req = urllib.request.Request(url, headers={"User-Agent": "GalleryApp/1.0"})
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        if data.get("status") != "1":
            return ""
        ac = (data.get("regeocode") or {}).get("addressComponent") or {}
        country = ac.get("country") if isinstance(ac.get("country"), str) else ""
        if country != "中国":
            return ""
        prov = ac.get("province") if isinstance(ac.get("province"), str) else ""
        city = ac.get("city") if isinstance(ac.get("city"), str) else ""
        dist = ac.get("district") if isinstance(ac.get("district"), str) else ""

        name = ""
        if city:
            name = city
        elif prov and (prov.endswith("市") or prov.endswith("特别行政区")):
            name = prov
        elif dist:
            # 省直辖县级市（如海南省万宁市、湖北省仙桃市等）city 为空，用 district
            name = dist
        elif prov:
            name = prov

        name = name.strip()
        if name.endswith("特别行政区"):
            name = name[:-5]
        return name
    except Exception:
        return ""


def _reverse_geocode(
    lat: float,
    lng: float,
    db: Session | None = None,
    provider: str | None = None,
) -> str:
    """Resolve human-readable city label from WGS-84 coordinates.

    - provider == "amap": 高德中文逆地理编码（国内规范中文，海外/未配 Key 自动回退英文）
    - provider == "global" (default): BigDataCloud -> OSM Nominatim，统一产出英文 City, Country
    """
    effective_provider = provider
    amap_key = ""
    if db is not None:
        if not effective_provider:
            effective_provider = (get_setting(db, "reverse_geocode_provider") or "global").strip()
        if effective_provider == "amap":
            amap_key = get_setting(db, "amap_api_key").strip()

    if effective_provider == "amap" and amap_key:
        zh_name = _reverse_geocode_amap(lat, lng, amap_key)
        if zh_name:
            return zh_name

    # Primary (global): BigDataCloud (no API key required)
    try:
        url = "https://api.bigdatacloud.net/data/reverse-geocode-client?" + urllib.parse.urlencode(
            {"latitude": lat, "longitude": lng, "localityLanguage": "en"}
        )
        req = urllib.request.Request(url, headers={"User-Agent": "GalleryApp/1.0"})
        with urllib.request.urlopen(req, timeout=6) as resp:
            data = json.loads(resp.read().decode())
        city = data.get("city") or data.get("locality") or data.get("principalSubdivision") or ""
        country = data.get("countryName", "")
        if city and country:
            return f"{city}, {country}"
        if city:
            return city
    except Exception:
        pass

    # Fallback: Nominatim
    try:
        url = "https://nominatim.openstreetmap.org/reverse?" + urllib.parse.urlencode(
            {"lat": lat, "lon": lng, "format": "json", "zoom": 10, "accept-language": "en"}
        )
        req = urllib.request.Request(url, headers={"User-Agent": "GalleryApp/1.0"})
        with urllib.request.urlopen(req, timeout=3) as resp:
            data = json.loads(resp.read().decode())
        addr = data.get("address", {})
        city = (
            addr.get("city")
            or addr.get("town")
            or addr.get("village")
            or addr.get("municipality")
            or addr.get("state")
            or addr.get("county")
            or ""
        )
        country = addr.get("country", "")
        if city and country:
            return f"{city}, {country}"
        if city:
            return city
    except Exception:
        pass

    return ""


def _format_shutter(value) -> str:
    if value is None:
        return ""
    try:
        val = float(value)
    except (ValueError, TypeError):
        return str(value)
    if val >= 1:
        return f"{val:.1f}s"
    frac = Fraction(val).limit_denominator(10000)
    return f"1/{frac.denominator}s"


def _format_aperture(value) -> str:
    if value is None:
        return ""
    try:
        val = float(value)
        if val == int(val):
            return f"f/{int(val)}"
        return f"f/{val:.1f}"
    except (ValueError, TypeError):
        return str(value)


def _format_focal(value) -> str:
    if value is None:
        return ""
    try:
        val = float(value)
        return f"{int(val)}mm"
    except (ValueError, TypeError):
        return str(value)


def _convert_to_degrees(value):
    d, m, s = value
    return float(d) + float(m) / 60.0 + float(s) / 3600.0


def _read_exif(image: Image.Image) -> dict:
    exif_data = {}
    try:
        getter = getattr(image, "getexif", None) or getattr(image, "_getexif", None)
        exif = getter() if getter else None
        if exif is None:
            return exif_data

        # Newer PIL: getexif() returns an Exif object where GPSInfo/ExifOffset are IFD pointers
        gps_ifd = None
        try:
            gps_ifd = exif.get_ifd(0x8825)
        except Exception:
            gps_ifd = None

        if gps_ifd is None and isinstance(exif, dict):
            raw = exif
        else:
            # Rebuild plain dict for older-style parsing; keep raw values for others
            raw = {}
            for tag_id, value in exif.items():
                raw[tag_id] = value

        for tag_id, value in raw.items():
            tag_name = TAGS.get(tag_id, tag_id)
            exif_data[tag_name] = value

        # Prefer IFD-resolved GPS dictionary
        gps_info = gps_ifd or exif_data.get("GPSInfo")
        if gps_info:
            gps_dict = {}
            for k, v in gps_info.items():
                gps_dict[GPSTAGS.get(k, k)] = v

            lat = gps_dict.get("GPSLatitude")
            lat_ref = gps_dict.get("GPSLatitudeRef", "N")
            lon = gps_dict.get("GPSLongitude")
            lon_ref = gps_dict.get("GPSLongitudeRef", "E")

            if lat and lon:
                latitude = _convert_to_degrees(lat)
                longitude = _convert_to_degrees(lon)
                if lat_ref == "S":
                    latitude = -latitude
                if lon_ref == "W":
                    longitude = -longitude
                exif_data["parsed_latitude"] = latitude
                exif_data["parsed_longitude"] = longitude

            alt = gps_dict.get("GPSAltitude")
            if alt is not None:
                alt_ref = gps_dict.get("GPSAltitudeRef", 0)
                # AltitudeRef may be int 0/1 or a bytes value like b"\x00"/b"\x01"
                if isinstance(alt_ref, (bytes, bytearray)):
                    alt_ref = int(alt_ref[0]) if alt_ref else 0
                else:
                    try:
                        alt_ref = int(alt_ref)
                    except (ValueError, TypeError):
                        alt_ref = 0
                exif_data["parsed_altitude"] = float(alt) if alt_ref == 0 else -float(alt)

        # Exif IFD (DateTimeOriginal etc.) is at offset 0x8769 in new PIL
        try:
            exif_ifd = exif.get_ifd(0x8769)
        except Exception:
            exif_ifd = None
        if exif_ifd:
            for tag_id, value in exif_ifd.items():
                tag_name = TAGS.get(tag_id, tag_id)
                exif_data[tag_name] = value
    except Exception:
        pass

    return exif_data


def _exif_brands(exif_data: dict) -> tuple[str, str]:
    """Make / LensMake → 品牌名（Sony、Sigma…）。
    副厂手动头装在 Sony 机身上时 LensMake 是空的（实测适马、唯卓仕都不写），
    只能靠 brand_norm 的型号规则补；两边都认不出来才留空。"""
    return (
        bn.camera_brand(exif_data.get("Make"), exif_data.get("Model")),
        bn.lens_brand(exif_data.get("LensMake"), exif_data.get("LensModel")),
    )


def _parse_date(value) -> datetime.datetime | None:
    if value is None:
        return None
    try:
        s = str(value).strip()
        if not s:
            return None
        for fmt in ["%Y:%m:%d %H:%M:%S", "%Y-%m-%d %H:%M:%S", "%Y/%m/%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%dT%H:%M", "%Y-%m-%d %H:%M"]:
            try:
                return datetime.datetime.strptime(s, fmt)
            except ValueError:
                continue
        return None
    except Exception:
        return None


@router.get("")
def list_photos(
    response: Response,
    published_only: bool = Query(True),
    skip: int = Query(0, ge=0),
    limit: int = Query(12, ge=1, le=100),
    album_id: int | None = Query(None),
    camera: str | None = Query(None),
    lens: str | None = Query(None),
    location: str | None = Query(None),
    until_month: str | None = Query(None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    is_admin = bool(current_user is not None and current_user.is_admin)
    query = db.query(Photo)
    if published_only and not is_admin:
        query = query.filter(Photo.is_published == True)
    elif not published_only and not is_admin:
        raise HTTPException(status_code=403, detail="Admin access required")
    query = _apply_photo_filters(query, album_id=album_id, camera=camera, lens=lens, location=location)

    # 公开匿名浏览可安全短缓存；管理员态禁止缓存以便上传/修改立即可见
    if published_only and not is_admin:
        response.headers["Cache-Control"] = "public, max-age=15, stale-while-revalidate=60"
    else:
        response.headers["Cache-Control"] = "private, no-store"

    total = query.count()
    effective_limit = limit
    if until_month and re.fullmatch(r"\d{4}-\d{2}", until_month.strip()):
        try:
            y_str, m_str = until_month.strip().split("-")
            start_dt = datetime.datetime(int(y_str), int(m_str), 1, 0, 0, 0)
            count_through = query.filter(Photo.shoot_time >= start_dt).count()
            effective_limit = min(500, max(limit, count_through - skip + 6))
        except ValueError:
            pass

    photos = (
        query.order_by(Photo.shoot_time.desc().nullslast(), Photo.created_at.desc(), Photo.id.desc())
        .offset(skip)
        .limit(effective_limit)
        .all()
    )
    return {"items": [photo_to_out(p) for p in photos], "total": total}


@router.get("/geotagged", response_model=list[PhotoOut])
def list_geotagged(db: Session = Depends(get_db)):
    photos = (
        db.query(Photo)
        .filter(Photo.latitude.isnot(None), Photo.longitude.isnot(None), Photo.is_published == True)
        .order_by(Photo.shoot_time.desc().nullslast())
        .all()
    )
    return [photo_to_out(p) for p in photos]


@router.get("/years")
def list_years(
    response: Response,
    camera: str | None = Query(None),
    lens: str | None = Query(None),
    location: str | None = Query(None),
    db: Session = Depends(get_db),
):
    response.headers["Cache-Control"] = "public, max-age=30, stale-while-revalidate=120"
    base = _apply_photo_filters(
        db.query(Photo).filter(Photo.shoot_time.isnot(None), Photo.is_published == True),
        camera=camera,
        lens=lens,
        location=location,
    )
    rows = base.with_entities(func.strftime("%Y", Photo.shoot_time).label("year")).distinct().all()
    years = sorted((r[0] for r in rows if r[0]), reverse=True)

    month_rows = base.with_entities(func.strftime("%Y-%m", Photo.shoot_time).label("month")).distinct().all()
    months = sorted((r[0] for r in month_rows if r[0]), reverse=True)

    return {"years": years, "months": months}


@router.get("/spotlight")
def get_spotlight(db: Session = Depends(get_db)):
    """Lightweight summary for the homepage live HUD and random-frame shortcut."""
    base = db.query(Photo).filter(Photo.is_published == True)
    total = base.count()
    if total == 0:
        return {"total": 0, "latest": None, "random_id": None}
    latest = (
        base.order_by(Photo.shoot_time.desc().nullslast(), Photo.created_at.desc(), Photo.id.desc())
        .first()
    )
    random_row = base.with_entities(Photo.id).order_by(func.random()).first()
    latest_out = None
    if latest:
        _, thumb_url = photo_media_urls(latest)
        latest_out = {
            "id": latest.id,
            "title": latest.title or "Untitled",
            "focal_length": latest.focal_length or "",
            "iso": latest.iso or "",
            "aperture": latest.aperture or "",
            "shutter_speed": latest.shutter_speed or "",
            "camera_model": latest.camera_model or "",
            "location_name": latest.location_name or "",
            "thumb_url": thumb_url,
        }
    return {
        "total": total,
        "latest": latest_out,
        "random_id": random_row[0] if random_row else None,
    }


@router.post("/batch-delete")
def batch_delete_photos(
    payload: BatchDelete,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    photos = db.query(Photo).filter(Photo.id.in_(payload.ids)).all()
    for photo in photos:
        _remove_media((photo.file_path, photo.thumbnail_path))
        db.delete(photo)
    db.commit()
    return {"ok": True, "deleted": len(photos)}


@router.post("/batch-status")
def batch_status_photos(
    payload: BatchStatus,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    photos = db.query(Photo).filter(Photo.id.in_(payload.ids)).all()
    for photo in photos:
        photo.is_published = payload.is_published
    db.commit()
    return {"ok": True, "updated": len(photos)}


@router.post("/batch-album")
def batch_album_photos(
    payload: BatchAlbum,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    if payload.album_id is not None:
        if not db.query(Album).filter(Album.id == payload.album_id).first():
            raise HTTPException(status_code=404, detail="Album not found")
    photos = db.query(Photo).filter(Photo.id.in_(payload.ids)).all()
    for photo in photos:
        photo.album_id = payload.album_id
    db.commit()
    return {"ok": True, "updated": len(photos)}


@router.post("/batch-location")
def batch_location_photos(
    payload: BatchLocation,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    """批量设置或清空多张照片的拍摄坐标与地名；同一次请求只反查一次地理编码。"""
    photos = db.query(Photo).filter(Photo.id.in_(payload.ids)).all()
    if not photos:
        return {"ok": True, "updated": 0, "location_name": ""}

    if payload.latitude is None or payload.longitude is None:
        for photo in photos:
            photo.latitude = None
            photo.longitude = None
            photo.location_name = ""
        db.commit()
        return {"ok": True, "updated": len(photos), "location_name": ""}

    loc_name = (payload.location_name or "").strip()
    if not loc_name:
        loc_name = _reverse_geocode(payload.latitude, payload.longitude, db=db)

    for photo in photos:
        photo.latitude = payload.latitude
        photo.longitude = payload.longitude
        photo.location_name = loc_name
    db.commit()
    return {"ok": True, "updated": len(photos), "location_name": loc_name}


@router.post("/regeocode-all")
def regeocode_all_photos(
    payload: RegeocodeAllRequest | None = Body(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    """按当前（或指定的）逆地理编码源一键重刷全库带坐标照片的地名，避免中英文分裂。"""
    provider = (
        (payload.provider if payload and payload.provider else None)
        or get_setting(db, "reverse_geocode_provider")
        or "global"
    ).strip()
    if provider not in ("global", "amap"):
        raise HTTPException(status_code=400, detail="Unsupported reverse geocode provider")

    amap_key = get_setting(db, "amap_api_key").strip()
    if provider == "amap" and not amap_key:
        raise HTTPException(status_code=400, detail="请先配置高德地图 Web 服务 Key")

    photos = (
        db.query(Photo)
        .filter(Photo.latitude.isnot(None), Photo.longitude.isnot(None))
        .order_by(Photo.id.asc())
        .all()
    )

    cell_cache: dict[tuple[float, float], str] = {}
    updated = 0
    unchanged = 0
    failed = 0
    distinct_locations: set[str] = set()

    for p in photos:
        cell = (round(float(p.latitude), 2), round(float(p.longitude), 2))
        if cell in cell_cache:
            name = cell_cache[cell]
        else:
            name = _reverse_geocode(float(p.latitude), float(p.longitude), db=db, provider=provider)
            cell_cache[cell] = name

        if not name:
            failed += 1
            if p.location_name:
                distinct_locations.add(p.location_name)
            continue

        distinct_locations.add(name)
        if p.location_name != name:
            p.location_name = name
            updated += 1
        else:
            unchanged += 1

    db.commit()
    return {
        "ok": True,
        "provider": provider,
        "total": len(photos),
        "updated": updated,
        "unchanged": unchanged,
        "failed": failed,
        "locations": len(distinct_locations),
    }


@router.get("/{photo_id}", response_model=PhotoOut)
def get_photo(
    photo_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    photo = db.query(Photo).filter(Photo.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")
    # 未发布照片只对管理员可见；用 404 避免泄露其存在性
    if not photo.is_published and (current_user is None or not current_user.is_admin):
        raise HTTPException(status_code=404, detail="Photo not found")
    return photo_to_out(photo)


@router.get("/{photo_id}/context")
def get_photo_context(
    photo_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Return prev/next published neighbors and parent album for photo detail navigation."""
    photo = db.query(Photo).filter(Photo.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")
    is_admin = current_user is not None and current_user.is_admin
    if not photo.is_published and not is_admin:
        raise HTTPException(status_code=404, detail="Photo not found")

    def _neighbor_summary(pid: int | None):
        if pid is None:
            return None
        row = db.query(Photo).filter(Photo.id == pid).first()
        if not row:
            return None
        _, thumb_url = photo_media_urls(row)
        return {"id": row.id, "title": row.title or "Untitled", "thumb_url": thumb_url}

    ordered_ids = [
        row[0]
        for row in db.query(Photo.id)
        .filter(Photo.is_published == True)
        .order_by(Photo.shoot_time.desc().nullslast(), Photo.created_at.desc(), Photo.id.desc())
        .all()
    ]
    prev_id = next_id = None
    if photo.id in ordered_ids:
        idx = ordered_ids.index(photo.id)
        if idx > 0:
            prev_id = ordered_ids[idx - 1]
        if idx + 1 < len(ordered_ids):
            next_id = ordered_ids[idx + 1]

    album_out = None
    if photo.album_id is not None:
        album = db.query(Album).filter(Album.id == photo.album_id).first()
        if album and (album.is_published or is_admin):
            album_out = {"id": album.id, "slug": album.slug, "title": album.title}

    # 相关作品推荐：优先同相册，否则同拍摄城市（最多 4 张，排除当前照片）
    def _related_item(row: Photo) -> dict:
        _, thumb_url = photo_media_urls(row)
        return {
            "id": row.id,
            "title": row.title or "Untitled",
            "thumb_url": thumb_url,
            "shoot_time": row.shoot_time.isoformat() if row.shoot_time else None,
            "camera_model": bn.clean(row.camera_model),
            "focal_length": row.focal_length or "",
            "aperture": row.aperture or "",
            "location_name": (row.location_name or "").strip(),
        }

    related_rows: list[Photo] = []
    related_label = ""
    related_href = ""
    if album_out is not None:
        candidates = (
            db.query(Photo)
            .filter(Photo.is_published == True, Photo.album_id == album_out["id"], Photo.id != photo.id)
            .order_by(Photo.shoot_time.desc().nullslast(), Photo.id.desc())
            .all()
        )
        if candidates:
            # 优先挑非紧邻 prev/next 的同辑作品以丰富浏览，不足 4 张再用紧邻补足
            neighbor_ids = {i for i in (prev_id, next_id) if i is not None}
            non_neighbors = [r for r in candidates if r.id not in neighbor_ids]
            neighbors_fallback = [r for r in candidates if r.id in neighbor_ids]
            related_rows = (non_neighbors + neighbors_fallback)[:4]
            related_label = f"同辑 · {album_out['title']}"
            related_href = f"/album/{album_out['slug']}"

    loc_name = (photo.location_name or "").strip()
    if not related_rows and loc_name:
        candidates = (
            db.query(Photo)
            .filter(Photo.is_published == True, Photo.location_name == loc_name, Photo.id != photo.id)
            .order_by(Photo.shoot_time.desc().nullslast(), Photo.id.desc())
            .all()
        )
        if candidates:
            neighbor_ids = {i for i in (prev_id, next_id) if i is not None}
            non_neighbors = [r for r in candidates if r.id not in neighbor_ids]
            neighbors_fallback = [r for r in candidates if r.id in neighbor_ids]
            related_rows = (non_neighbors + neighbors_fallback)[:4]
            related_label = f"同地 · {loc_name}"
            related_href = f"/gallery?location={urllib.parse.quote(loc_name)}"

    return {
        "prev": _neighbor_summary(prev_id),
        "next": _neighbor_summary(next_id),
        "album": album_out,
        "related": [_related_item(r) for r in related_rows],
        "related_label": related_label,
        "related_href": related_href,
    }


@router.get("/{photo_id}/canvas-source")
def get_photo_canvas_source(
    photo_id: int,
    request: Request,
    token: str = Query(""),
    thumb: bool = Query(False),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Same-origin image stream for client-side Canvas EXIF frame export, histogram & contact sheet.

    Avoids cross-origin canvas taint when R2 custom domain does not emit CORS
    headers, and transcodes HEIC/TIFF originals to JPEG so browsers can draw them.
    """
    ip = _client_ip(request)
    is_admin_req = bool(current_user and current_user.is_admin)
    if not is_admin_req:
        bucket = f"canvas:{'t' if thumb else 'f'}:{ip}"
        limit = _CANVAS_THUMB_MAX if thumb else _CANVAS_FULL_MAX
        retry_after = ratelimit.check_and_record(bucket, limit, _CANVAS_WINDOW)
        if retry_after > 0:
            raise HTTPException(
                status_code=429,
                detail="Too many requests",
                headers={"Retry-After": str(retry_after)},
            )
    photo = db.query(Photo).filter(Photo.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")
    if not photo.is_published:
        user = current_user or user_from_token(token or None, db)
        if user is None or not user.is_admin:
            raise HTTPException(status_code=404, detail="Photo not found")

    target_path = (photo.thumbnail_path or photo.file_path) if thumb else photo.file_path
    if storage.is_remote(target_path):
        client = storage.get_client()
        if client is None:
            raise HTTPException(status_code=404, detail="Storage unavailable")
        key = target_path[len(storage.R2_PREFIX):]
        try:
            obj = client.get_object(Bucket=storage.BUCKET, Key=key)
            raw = obj["Body"].read()
        except Exception:
            raise HTTPException(status_code=404, detail="File not found")
        ext = os.path.splitext(key)[1].lower()
    else:
        path = _resolve_path(target_path)
        if not os.path.exists(path):
            raise HTTPException(status_code=404, detail="File not found")
        with open(path, "rb") as f:
            raw = f.read()
        ext = os.path.splitext(path)[1].lower()

    media_map = {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
    }
    media_type = media_map.get(ext)
    if media_type is None:
        img = ImageOps.exif_transpose(Image.open(BytesIO(raw))).convert("RGB")
        buf = BytesIO()
        img.save(buf, format="JPEG", quality=92)
        raw = buf.getvalue()
        media_type = "image/jpeg"

    cache_header = "public, max-age=86400" if photo.is_published else "private, no-store"
    return Response(content=raw, media_type=media_type, headers={"Cache-Control": cache_header})


@router.get("/{photo_id}/image")
def get_photo_image(
    photo_id: int,
    token: str = Query(""),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    photo = db.query(Photo).filter(Photo.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")
    # <img> 标签无法携带 Authorization 头，管理端通过 ?token= 访问未发布图片
    if not photo.is_published:
        user = current_user or user_from_token(token or None, db)
        if user is None or not user.is_admin:
            raise HTTPException(status_code=404, detail="Photo not found")
    if storage.is_remote(photo.file_path):
        url = storage.public_url(photo.file_path)
        if not url:
            raise HTTPException(status_code=404, detail="File not found")
        headers = {"Cache-Control": "public, max-age=31536000, immutable"} if storage.PUBLIC_URL else {}
        return RedirectResponse(url, status_code=302, headers=headers)
    path = _resolve_path(photo.file_path)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(path)


@router.get("/{photo_id}/thumbnail")
def get_photo_thumbnail(
    photo_id: int,
    token: str = Query(""),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    photo = db.query(Photo).filter(Photo.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")
    if not photo.is_published:
        user = current_user or user_from_token(token or None, db)
        if user is None or not user.is_admin:
            raise HTTPException(status_code=404, detail="Photo not found")
    stored = photo.thumbnail_path or photo.file_path
    if storage.is_remote(stored):
        url = storage.public_url(stored)
        if not url:
            raise HTTPException(status_code=404, detail="File not found")
        headers = {"Cache-Control": "public, max-age=31536000, immutable"} if storage.PUBLIC_URL else {}
        return RedirectResponse(url, status_code=302, headers=headers)
    path = _resolve_path(stored)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(path)


def _compress_to_size(img: Image.Image, target_bytes: int) -> bytes:
    """Recompress image to fit target file size without changing dimensions."""
    work = img.convert("RGB") if img.mode not in ("RGB", "L") else img
    if img.mode == "RGBA":
        background = Image.new("RGB", img.size, (255, 255, 255))
        background.paste(img, mask=img.split()[-1])
        work = background

    lo, hi = 5, 95
    best: bytes | None = None
    while lo <= hi:
        q = (lo + hi) // 2
        buf = BytesIO()
        work.save(buf, format="JPEG", quality=q, optimize=True)
        data = buf.getvalue()
        if len(data) <= target_bytes:
            best = data
            lo = q + 1
        else:
            hi = q - 1
    if best is not None:
        return best
    # 即使 quality=5 也超目标大小时，返回最低质量结果而不是 None
    buf = BytesIO()
    work.save(buf, format="JPEG", quality=5, optimize=True)
    return buf.getvalue()


def _dms_to_deg(vals) -> float:
    """Convert [deg, min, sec] (possibly rational pairs) to decimal degrees."""
    total = 0.0
    for i, v in enumerate(vals):
        if isinstance(v, (list, tuple)) and len(v) == 2:
            num, den = v
            val = float(num) / float(den) if den else 0.0
        else:
            val = float(v)
        total += val / (60.0 ** i)
    return total


def _apply_exif_json(photo, data: dict):
    """Apply client-provided EXIF JSON onto a Photo object (safe overrides)."""
    if data.get("datetime_original"):
        photo.shoot_time = _parse_date(str(data["datetime_original"]))
    elif data.get("datetime_digitized"):
        photo.shoot_time = _parse_date(str(data["datetime_digitized"]))
    if data.get("model"):
        photo.camera_model = bn.clean(data["model"])
    make = bn.clean(data.get("make"))
    if make:
        # 存归一后的品牌名（'FUJIFILM CORPORATION' → Fujifilm），不是厂商注册串
        photo.camera_make = make
        if not photo.camera_model:
            photo.camera_model = make
    if data.get("lens_model"):
        photo.lens_model = bn.clean(data["lens_model"])
    photo.lens_make = bn.clean(data.get("lens_make")) or bn.lens_brand(
        "", data.get("lens_model") or photo.lens_model
    )
    if data.get("focal_length") is not None:
        photo.focal_length = _format_focal(data["focal_length"])
    if data.get("f_number") is not None:
        photo.aperture = _format_aperture(data["f_number"])
    if data.get("exposure_time") is not None:
        photo.shutter_speed = _format_shutter(data["exposure_time"])
    if data.get("iso") is not None:
        photo.iso = str(int(data["iso"]))
    gps_lat = data.get("gps_lat") or {}
    gps_lng = data.get("gps_lng") or {}
    if gps_lat.get("deg") and gps_lng.get("deg"):
        lat = _dms_to_deg(gps_lat["deg"])
        lng = _dms_to_deg(gps_lng["deg"])
        if str(gps_lat.get("ref", "")).upper() == "S":
            lat = -lat
        if str(gps_lng.get("ref", "")).upper() == "W":
            lng = -lng
        photo.latitude = lat
        photo.longitude = lng
        if data.get("gps_alt") is not None:
            photo.altitude = float(data["gps_alt"])


@router.post("/upload", response_model=PhotoOut)
def upload_photo(
    file: UploadFile = File(...),
    title: str = Form(""),
    description: str = Form(""),
    compress: bool = Form(False),
    target_size_mb: float = Form(1.0),
    exif_base64: str = Form(""),
    exif_json: str = Form(""),
    album_id: str = Form(""),
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    os.makedirs(UPLOAD_DIR, exist_ok=True)

    ext = os.path.splitext(file.filename or "photo.jpg")[1].lower()
    if ext not in (".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".tiff", ".tif"):
        raise HTTPException(status_code=400, detail="Unsupported file format")

    # 重复检测：以收到的文件内容哈希为准（客户端压缩过的文件哈希稳定）
    import hashlib
    contents = file.file.read(MAX_UPLOAD_BYTES + 1)
    if len(contents) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File too large (max 100MB)")
    file_hash = hashlib.sha256(contents).hexdigest()
    dup = db.query(Photo).filter(Photo.file_hash == file_hash).first()
    if dup:
        raise HTTPException(
            status_code=409,
            detail=f"Duplicate image: already uploaded as #{dup.id} ({dup.title or 'Untitled'})",
        )

    unique_name = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)

    with open(file_path, "wb") as f:
        f.write(contents)

    thumb_path = os.path.join(UPLOAD_DIR, f"thumb_{unique_name}")

    # 落盘后的任何失败都要清掉已生成的文件（本地与 R2），避免孤儿文件
    r2_file = r2_thumb = None
    try:
        img = Image.open(file_path)
        exif_data = _read_exif(img)
        img = ImageOps.exif_transpose(img)

        # Optional recompression to target size (dimensions unchanged)
        if compress:
            target_bytes = max(int(target_size_mb * 1024 * 1024), 1)
            if os.path.getsize(file_path) > target_bytes:
                data = _compress_to_size(img, target_bytes)
                jpg_path = os.path.join(UPLOAD_DIR, f"{uuid.uuid4().hex}.jpg")
                with open(jpg_path, "wb") as f:
                    f.write(data)
                os.remove(file_path)
                file_path = jpg_path
                unique_name = os.path.basename(jpg_path)
                thumb_path = os.path.join(UPLOAD_DIR, f"thumb_{unique_name}")
                img = Image.open(file_path)

        # If the client provided EXIF (from frontend compression), inject it back
        # (raw byte-exact segment; piexif supports both JPEG and WebP)
        if exif_base64 and ext in (".jpg", ".jpeg", ".webp"):
            import piexif
            exif_bytes = base64.b64decode(exif_base64)
            # Raw insert preserves GPS byte-for-byte. Some phone EXIF (e.g. Xiaomi
            # private tags) cannot be re-serialized by piexif.dump — in that case
            # keep the raw insert and skip orientation removal rather than losing
            # all EXIF data.
            piexif.insert(exif_bytes, file_path)
            try:
                exif_dict = piexif.load(file_path)
                if 274 in exif_dict["0th"]:
                    exif_dict["0th"].pop(274, None)
                    piexif.insert(piexif.dump(exif_dict), file_path)
            except Exception as e:
                import logging
                logging.getLogger("photos").warning(
                    "EXIF re-encode failed, keeping raw segment (GPS preserved): %s", e
                )
            img = Image.open(file_path)
            exif_data = _read_exif(img)

        w, h = img.size
        # Thumbnails always saved as JPEG (HEIC has no encoder; RGBA needs RGB)
        thumb_img = img.convert("RGB")
        thumb_img.thumbnail(THUMBNAIL_SIZE, Image.LANCZOS)
        thumb_path = os.path.join(UPLOAD_DIR, f"thumb_{os.path.splitext(unique_name)[0]}.jpg")
        thumb_img.save(thumb_path, format="JPEG", quality=85)

        shoot_time = _parse_date(
            exif_data.get("DateTimeOriginal")
            or exif_data.get("DateTimeDigitized")
            or exif_data.get("DateTime")
        )
        brands = _exif_brands(exif_data)

        photo = Photo(
            filename=unique_name,
            original_filename=file.filename or "photo.jpg",
            title=title or (file.filename or "Untitled"),
            description=description,
            file_path=unique_name,
            thumbnail_path=f"thumb_{os.path.splitext(unique_name)[0]}.jpg",
            file_hash=file_hash,
            shoot_time=shoot_time,
            camera_model=bn.clean(exif_data.get("Model")),
            camera_make=brands[0],
            lens_model=bn.clean(exif_data.get("LensModel")),
            lens_make=brands[1],
            focal_length=_format_focal(exif_data.get("FocalLength")),
            aperture=_format_aperture(exif_data.get("FNumber")),
            shutter_speed=_format_shutter(exif_data.get("ExposureTime")),
            iso=str(exif_data.get("ISOSpeedRatings", "")),
            latitude=exif_data.get("parsed_latitude"),
            longitude=exif_data.get("parsed_longitude"),
            altitude=exif_data.get("parsed_altitude"),
            location_name=_reverse_geocode(
                exif_data["parsed_latitude"], exif_data["parsed_longitude"], db=db
            ) if exif_data.get("parsed_latitude") is not None and exif_data.get("parsed_longitude") is not None else "",
            image_width=w,
            image_height=h,
            album_id=int(album_id) if album_id.strip().isdigit() else None,
            is_published=True,
        )
        # Prefer client-provided EXIF JSON (reliable path for frontend-compressed uploads)
        if exif_json:
            try:
                client_exif = json.loads(exif_json)
                _apply_exif_json(photo, client_exif)
                # 前端压缩过的文件里 PIL 未必还读得到 LensSpecification，用客户端那份补，
                # 器材条目的焦段/最大光圈就来自这个 tag
                if client_exif.get("lens_spec") and not exif_data.get("LensSpecification"):
                    exif_data["LensSpecification"] = client_exif["lens_spec"]
            except Exception:
                pass
        # Clean NaN coords that may come from corrupt injected EXIF
        import math
        if photo.latitude is not None and (isinstance(photo.latitude, float) and math.isnan(photo.latitude)):
            photo.latitude = None
        if photo.longitude is not None and (isinstance(photo.longitude, float) and math.isnan(photo.longitude)):
            photo.longitude = None
        # Reverse geocode if we now have coordinates but no location name
        if photo.latitude is not None and photo.longitude is not None and not photo.location_name:
            # 优先复用附近（约 1km）已有照片的地名，保证同地点命名一致
            # 纬度 0.01 度 ≈ 1.1km，经度按纬度缩放
            deg_lat = 0.01
            deg_lng = deg_lat / max(abs(math.cos(math.radians(photo.latitude))), 0.1)
            nearby = (
                db.query(Photo)
                .filter(
                    Photo.latitude.isnot(None),
                    Photo.longitude.isnot(None),
                    Photo.location_name != "",
                    Photo.latitude.between(photo.latitude - deg_lat, photo.latitude + deg_lat),
                    Photo.longitude.between(photo.longitude - deg_lng, photo.longitude + deg_lng),
                )
                .first()
            )
            if nearby:
                photo.location_name = nearby.location_name
            else:
                photo.location_name = _reverse_geocode(photo.latitude, photo.longitude, db=db)
        # Snapshot the EXIF-derived coordinates so the admin can reset manual edits later
        photo.original_latitude = photo.latitude
        photo.original_longitude = photo.longitude

        # Upload to R2 if configured; keep local files otherwise
        r2_file = storage.upload_file(file_path, f"photos/{os.path.basename(file_path)}")
        r2_thumb = storage.upload_file(thumb_path, f"photos/{os.path.basename(thumb_path)}")
        if r2_file:
            if r2_thumb is None:
                storage.delete_object(r2_file)
                r2_file = None
            else:
                photo.file_path = r2_file
                photo.thumbnail_path = r2_thumb
                # Local copies are no longer needed once safely in R2
                try:
                    if os.path.exists(file_path):
                        os.remove(file_path)
                    if os.path.exists(thumb_path):
                        os.remove(thumb_path)
                except OSError:
                    pass

        db.add(photo)
        db.commit()
    except Exception:
        db.rollback()
        for leftover in (file_path, thumb_path):
            try:
                if os.path.exists(leftover):
                    os.remove(leftover)
            except OSError:
                pass
        if r2_file:
            storage.delete_object(r2_file)
        if r2_thumb:
            storage.delete_object(r2_thumb)
        raise
    db.refresh(photo)
    # 器材登记出岔不该让已经落库的照片上传失败，单独吞掉
    try:
        sync_gear_from_photo(db, photo, exif_data)
    except Exception:
        db.rollback()
    return photo_to_out(photo)


@router.post("/{photo_id}/location", response_model=PhotoOut)
def set_photo_location(
    photo_id: int,
    payload: PhotoLocationUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    photo = db.query(Photo).filter(Photo.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")
    photo.latitude = payload.latitude
    photo.longitude = payload.longitude
    if photo.latitude is not None and photo.longitude is not None:
        photo.location_name = _reverse_geocode(photo.latitude, photo.longitude, db=db)
    else:
        photo.location_name = ""
    photo.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(photo)
    return photo_to_out(photo)


@router.post("/{photo_id}/location/reset", response_model=PhotoOut)
def reset_photo_location(
    photo_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    photo = db.query(Photo).filter(Photo.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")
    photo.latitude = photo.original_latitude
    photo.longitude = photo.original_longitude
    if photo.latitude is not None and photo.longitude is not None:
        photo.location_name = _reverse_geocode(photo.latitude, photo.longitude, db=db)
    else:
        photo.location_name = ""
    photo.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(photo)
    return photo_to_out(photo)


@router.post("/{photo_id}/view")
def increment_photo_view(photo_id: int, request: Request, db: Session = Depends(get_db)):
    photo = db.query(Photo).filter(Photo.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")
    key = f"pview:{_client_ip(request)}:{photo_id}"
    lockout = ratelimit.blocked(key, _VIEW_MAX, _VIEW_WINDOW)
    if lockout > 0:
        raise HTTPException(
            status_code=429,
            detail="Too many requests",
            headers={"Retry-After": str(lockout)},
        )
    ratelimit.record(key, _VIEW_WINDOW)
    photo.views = (photo.views or 0) + 1
    db.commit()
    return {"ok": True, "views": photo.views}


@router.patch("/{photo_id}", response_model=PhotoOut)
def update_photo(
    photo_id: int,
    payload: PhotoUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    photo = db.query(Photo).filter(Photo.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")
    if payload.title is not None:
        photo.title = payload.title
    if payload.description is not None:
        photo.description = payload.description
    if payload.is_published is not None:
        photo.is_published = payload.is_published
    if payload.shoot_time is not None:
        if payload.shoot_time.strip():
            photo.shoot_time = _parse_date(payload.shoot_time)
    if payload.camera_model is not None and payload.camera_model != "":
        photo.camera_model = payload.camera_model
    if payload.lens_model is not None and payload.lens_model != "":
        photo.lens_model = payload.lens_model
    if payload.focal_length is not None and payload.focal_length != "":
        photo.focal_length = payload.focal_length
    if payload.aperture is not None and payload.aperture != "":
        photo.aperture = payload.aperture
    if payload.shutter_speed is not None and payload.shutter_speed != "":
        photo.shutter_speed = payload.shutter_speed
    if payload.iso is not None and payload.iso != "":
        photo.iso = payload.iso
    fields_set = payload.model_fields_set
    if "latitude" in fields_set:
        photo.latitude = payload.latitude
    if "longitude" in fields_set:
        photo.longitude = payload.longitude
    if "location_name" in fields_set:
        photo.location_name = (payload.location_name or "").strip()
    if (
        photo.latitude is not None
        and photo.longitude is not None
        and not (photo.location_name or "").strip()
    ):
        photo.location_name = _reverse_geocode(photo.latitude, photo.longitude, db=db)
    if payload.album_id is not None:
        photo.album_id = payload.album_id
    photo.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(photo)
    return photo_to_out(photo)


@router.delete("/{photo_id}")
def delete_photo(
    photo_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    photo = db.query(Photo).filter(Photo.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")
    _remove_media((photo.file_path, photo.thumbnail_path))
    db.delete(photo)
    db.commit()
    return {"ok": True}
