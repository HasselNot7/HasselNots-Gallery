"""多源地名与坐标聚合搜索接口（GET /api/geocode/search）。

整合策略：
1. 直接经纬度粘贴解析（0ms，自动兼容 lat,lng 与高德 lng,lat 及 N/S/E/W 后缀）
2. 可选高德 Web 服务 API（后台填写 amap_api_key 后启用：输入提示 + POI 搜索，GCJ-02 自动转 WGS-84）
3. 零配置免费多源并行聚合：ArcGIS World Geocoding（支持中文 POI）+ OSM Nominatim（zh-CN）+ Photon + Open-Meteo
4. 10 分钟内存 TTL 缓存（避免高频重复打上游接口）+ 邻近坐标去重 + 智能缩放级别推荐
"""

from __future__ import annotations

import json
import math
import re
import threading
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session

from database import get_db
from routes.settings import get_setting
import geoip
import ratelimit

router = APIRouter(prefix="/api/geocode", tags=["geocode"])

_GEO_TOTAL_MAX = 60
_GEO_EXT_MAX = 25
_GEO_WINDOW = 60

USER_AGENT = "HasselNotsGallery/1.0 (+https://hasselnot.site)"

# ---- 内存 TTL 缓存（10 分钟，最多 512 条） ----
_CACHE_TTL = 600.0
_CACHE_MAX = 512
_cache_lock = threading.Lock()
_cache: dict[tuple[str, bool], tuple[float, list[dict[str, Any]]]] = {}


def _cache_get(key: tuple[str, bool]) -> list[dict[str, Any]] | None:
    now = time.monotonic()
    with _cache_lock:
        entry = _cache.get(key)
        if not entry:
            return None
        ts, data = entry
        if now - ts > _CACHE_TTL:
            _cache.pop(key, None)
            return None
        return data


def _cache_set(key: tuple[str, bool], data: list[dict[str, Any]]) -> None:
    now = time.monotonic()
    with _cache_lock:
        if len(_cache) >= _CACHE_MAX:
            # 淘汰最早写入的 20%
            oldest = sorted(_cache.items(), key=lambda kv: kv[1][0])[: max(1, _CACHE_MAX // 5)]
            for k, _ in oldest:
                _cache.pop(k, None)
        _cache[key] = (now, data)


# ---- GCJ-02 <-> WGS-84 精确互转（与 frontend/lib/coords.ts 同算法） ----
_PI = math.pi
_SEMI_MAJOR = 6378245.0
_ECC_SQ = 0.00669342162296594323


def _outside_china(lng: float, lat: float) -> bool:
    return not (72.004 < lng < 137.8347 and 0.8293 < lat < 55.8271)


def _dlat(x: float, y: float) -> float:
    r = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * math.sqrt(abs(x))
    r += (20.0 * math.sin(6.0 * x * _PI) + 20.0 * math.sin(2.0 * x * _PI)) * 2.0 / 3.0
    r += (20.0 * math.sin(y * _PI) + 40.0 * math.sin(y / 3.0 * _PI)) * 2.0 / 3.0
    r += (160.0 * math.sin(y / 12.0 * _PI) + 320.0 * math.sin(y * _PI / 30.0)) * 2.0 / 3.0
    return r


def _dlng(x: float, y: float) -> float:
    r = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * math.sqrt(abs(x))
    r += (20.0 * math.sin(6.0 * x * _PI) + 20.0 * math.sin(2.0 * x * _PI)) * 2.0 / 3.0
    r += (20.0 * math.sin(x * _PI) + 40.0 * math.sin(x / 3.0 * _PI)) * 2.0 / 3.0
    r += (150.0 * math.sin(x / 12.0 * _PI) + 300.0 * math.sin(x / 30.0 * _PI)) * 2.0 / 3.0
    return r


def _wgs84_to_gcj02(lat: float, lng: float) -> tuple[float, float]:
    if _outside_china(lng, lat):
        return lat, lng
    x = lng - 105.0
    y = lat - 35.0
    dl = _dlat(x, y)
    dg = _dlng(x, y)
    rad_lat = lat / 180.0 * _PI
    magic = math.sin(rad_lat)
    magic = 1.0 - _ECC_SQ * magic * magic
    sqrt_magic = math.sqrt(magic)
    dl = (dl * 180.0) / ((_SEMI_MAJOR * (1.0 - _ECC_SQ)) / (magic * sqrt_magic) * _PI)
    dg = (dg * 180.0) / (_SEMI_MAJOR / sqrt_magic * math.cos(rad_lat) * _PI)
    return lat + dl, lng + dg


def gcj02_to_wgs84(lat: float, lng: float) -> tuple[float, float]:
    """迭代反解 GCJ-02 → WGS-84，3 轮收敛至 ~1cm 内。"""
    if _outside_china(lng, lat):
        return lat, lng
    g_lat, g_lng = lat, lng
    for _ in range(3):
        t_lat, t_lng = _wgs84_to_gcj02(g_lat, g_lng)
        g_lat += lat - t_lat
        g_lng += lng - t_lng
    return g_lat, g_lng


# ---- 坐标直贴解析 ----
_COORD_RE = re.compile(
    r"^\s*([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([NnSsEeWw])?"
    r"[\s,，;/]+"
    r"([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([NnSsEeWw])?\s*$"
)
_CJK_RE = re.compile(r"[\u4e00-\u9fff]")


def _parse_coordinates(q: str) -> dict[str, Any] | None:
    m = _COORD_RE.match(q)
    if not m:
        return None
    v1 = float(m.group(1))
    h1 = (m.group(2) or "").upper()
    v2 = float(m.group(3))
    h2 = (m.group(4) or "").upper()

    if h1 in ("S", "W"):
        v1 = -abs(v1)
    if h2 in ("S", "W"):
        v2 = -abs(v2)

    if h1 in ("E", "W") and h2 in ("N", "S"):
        lng, lat = v1, v2
    elif h1 in ("N", "S") and h2 in ("E", "W"):
        lat, lng = v1, v2
    elif abs(v1) > 90 and abs(v2) <= 90:
        # 常见高德/GeoJSON 复制格式：lng, lat（如 126.642, 45.756）
        lng, lat = v1, v2
    else:
        lat, lng = v1, v2

    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return None

    return {
        "name": f"{lat:.5f}, {lng:.5f}",
        "address": "直贴经纬度坐标 (WGS-84)",
        "latitude": round(lat, 6),
        "longitude": round(lng, 6),
        "country": "",
        "admin1": "",
        "city": "",
        "district": "",
        "kind": "coord",
        "zoom": 15,
        "source": "coord",
        "_rank": -10,
    }


def _fetch_json(url: str, timeout: float = 4.0) -> Any:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


# ---- 1. 高德 Web 服务（可选 amap_api_key） ----
# 基础搜索（inputtips + place/text）共享 5,000 次/月配额；
# 地理编码（v3/geocode/geo）走基础 LBS 服务的 150,000 次/月独立配额。
# 当搜索配额耗尽或触发限流时，自动进入冷却并降级到「地理编码 + 免费多源」。
_AMAP_QUOTA_CODES = {
    "10003",  # DAILY_QUERY_OVER_LIMIT
    "10004",  # ACCESS_TOO_FREQUENT
    "10019",  # USERQPS_HAS_EXCEEDED_THE_LIMIT
    "10020",  # ACCOUNT_QPS_HAS_EXCEEDED_THE_LIMIT
    "10021",  # CUQPS_HAS_EXCEEDED_THE_LIMIT
    "10044",  # USER_DAILY_QUERY_OVER_LIMIT
}
_AMAP_QPS_CODES = {"10004", "10019", "10020", "10021"}
_amap_poi_cooldown_lock = threading.Lock()
_amap_poi_cooldown: dict[str, float] = {}  # api_key -> monotonic deadline


def _amap_poi_in_cooldown(api_key: str) -> bool:
    now = time.monotonic()
    with _amap_poi_cooldown_lock:
        deadline = _amap_poi_cooldown.get(api_key, 0.0)
        if deadline <= now:
            _amap_poi_cooldown.pop(api_key, None)
            return False
        return True


def _mark_amap_poi_cooldown(api_key: str, seconds: float) -> None:
    deadline = time.monotonic() + seconds
    with _amap_poi_cooldown_lock:
        _amap_poi_cooldown[api_key] = max(_amap_poi_cooldown.get(api_key, 0.0), deadline)


def _is_amap_quota_error(data: Any) -> tuple[bool, float]:
    """判断高德响应是否属于配额耗尽或 QPS 限流，并返回建议冷却秒数。"""
    if not isinstance(data, dict) or data.get("status") == "1":
        return False, 0.0
    code = str(data.get("infocode") or "").strip()
    info = str(data.get("info") or "").upper()
    if code in _AMAP_QPS_CODES or "QPS" in info or "FREQUENT" in info:
        return True, 30.0
    if code in _AMAP_QUOTA_CODES or "OVER_LIMIT" in info or "EXCEEDED" in info or "QUOTA" in info:
        return True, 1800.0
    return False, 0.0


def _amap_zoom_and_kind(typecode: str, name: str, address: str) -> tuple[str, int]:
    if typecode.startswith("190102") or name.endswith("省"):
        return "admin", 7
    if typecode.startswith("190104") or typecode.startswith("190105"):
        return "city", 11
    if typecode.startswith("1903"):
        return "street", 15
    if not address and (name.endswith("市") or name.endswith("区") or name.endswith("县")):
        return "city", 12
    return "poi", 15


def _amap_geo_zoom_and_kind(level: str) -> tuple[str, int]:
    if level == "国家":
        return "admin", 5
    if level == "省":
        return "admin", 7
    if level == "市":
        return "city", 11
    if level in ("区县", "开发区", "乡镇"):
        return "city", 12
    if level in ("道路", "道路交叉路口"):
        return "street", 15
    return "poi", 15


def _search_amap_geocode(q: str, api_key: str) -> list[dict[str, Any]]:
    """高德地理编码（v3/geocode/geo，15 万/月独立配额）：用于 POI 搜索配额耗尽或无命中时的兜底。"""
    hits: list[dict[str, Any]] = []
    seen_loc: set[str] = set()
    try:
        url = "https://restapi.amap.com/v3/geocode/geo?" + urllib.parse.urlencode(
            {"address": q, "key": api_key}
        )
        data = _fetch_json(url, timeout=3.5)
        if data.get("status") != "1":
            return hits
        for g in (data.get("geocodes") or [])[:5]:
            loc = g.get("location")
            if not isinstance(loc, str) or "," not in loc:
                continue
            try:
                lng_s, lat_s = loc.split(",", 1)
                g_lng, g_lat = float(lng_s), float(lat_s)
            except (ValueError, TypeError):
                continue
            w_lat, w_lng = gcj02_to_wgs84(g_lat, g_lng)
            lk = f"{w_lat:.4f},{w_lng:.4f}"
            if lk in seen_loc:
                continue
            seen_loc.add(lk)

            formatted = g.get("formatted_address")
            name = formatted.strip() if isinstance(formatted, str) and formatted.strip() else q
            prov = g.get("province") if isinstance(g.get("province"), str) else ""
            city = g.get("city") if isinstance(g.get("city"), str) else ""
            dist = g.get("district") if isinstance(g.get("district"), str) else ""
            dist_str = "".join(p for p in [prov, city if city != prov else "", dist] if p)
            level = g.get("level") if isinstance(g.get("level"), str) else ""
            kind, zoom = _amap_geo_zoom_and_kind(level)
            hits.append(
                {
                    "name": name,
                    "address": dist_str if dist_str != name else "",
                    "latitude": round(w_lat, 6),
                    "longitude": round(w_lng, 6),
                    "country": "中国",
                    "admin1": prov,
                    "city": dist_str,
                    "district": dist,
                    "kind": kind,
                    "zoom": zoom,
                    "source": "amap",
                    "_rank": -0.5,
                }
            )
    except Exception:
        pass
    return hits


def _search_amap(q: str, api_key: str) -> tuple[list[dict[str, Any]], str]:
    """返回 (hits, mode)，mode 为 'poi' 或 'geocode_fallback'。"""
    hits: list[dict[str, Any]] = []
    seen_loc: set[str] = set()
    poi_quota_hit = _amap_poi_in_cooldown(api_key)

    def _add(name: str, loc_str: str, district: str, address: str, typecode: str, base_rank: int):
        if not name or not loc_str or "," not in loc_str:
            return
        try:
            lng_s, lat_s = loc_str.split(",", 1)
            g_lng, g_lat = float(lng_s), float(lat_s)
        except (ValueError, TypeError):
            return
        w_lat, w_lng = gcj02_to_wgs84(g_lat, g_lng)
        lk = f"{w_lat:.4f},{w_lng:.4f}"
        if lk in seen_loc:
            return
        seen_loc.add(lk)
        kind, zoom = _amap_zoom_and_kind(typecode, name, address)
        hits.append(
            {
                "name": name,
                "address": address if isinstance(address, str) else "",
                "latitude": round(w_lat, 6),
                "longitude": round(w_lng, 6),
                "country": "中国",
                "admin1": "",
                "city": district if isinstance(district, str) else "",
                "district": "",
                "kind": kind,
                "zoom": zoom,
                "source": "amap",
                "_rank": base_rank,
            }
        )

    # 先拉输入提示（对简称、地标、口语地名召回极强）
    if not poi_quota_hit:
        try:
            url = "https://restapi.amap.com/v3/assistant/inputtips?" + urllib.parse.urlencode(
                {"keywords": q, "key": api_key, "datatype": "all"}
            )
            data = _fetch_json(url, timeout=3.5)
            is_quota, cooldown = _is_amap_quota_error(data)
            if is_quota:
                _mark_amap_poi_cooldown(api_key, cooldown)
                poi_quota_hit = True
            elif data.get("status") == "1":
                for tip in (data.get("tips") or [])[:8]:
                    loc = tip.get("location")
                    if not isinstance(loc, str) or "," not in loc:
                        continue
                    addr = tip.get("address")
                    addr_str = addr if isinstance(addr, str) else ""
                    dist = tip.get("district")
                    dist_str = dist if isinstance(dist, str) else ""
                    _add(
                        str(tip.get("name") or "").strip(),
                        loc,
                        dist_str,
                        addr_str,
                        str(tip.get("typecode") or ""),
                        -2,
                    )
        except Exception:
            pass

    # 若输入提示不足 4 条且未触发配额熔断，再补一次 POI 关键字搜索
    if not poi_quota_hit and len(hits) < 4:
        try:
            url = "https://restapi.amap.com/v3/place/text?" + urllib.parse.urlencode(
                {"keywords": q, "key": api_key, "offset": 6, "page": 1, "extensions": "base"}
            )
            data = _fetch_json(url, timeout=3.5)
            is_quota, cooldown = _is_amap_quota_error(data)
            if is_quota:
                _mark_amap_poi_cooldown(api_key, cooldown)
                poi_quota_hit = True
            elif data.get("status") == "1":
                for poi in (data.get("pois") or [])[:6]:
                    loc = poi.get("location")
                    if not isinstance(loc, str) or "," not in loc:
                        continue
                    pname = poi.get("pname") or ""
                    cname = poi.get("cityname") or ""
                    adname = poi.get("adname") or ""
                    dist_str = "".join(p for p in [pname, cname if cname != pname else "", adname] if p)
                    addr = poi.get("address")
                    addr_str = addr if isinstance(addr, str) else ""
                    _add(
                        str(poi.get("name") or "").strip(),
                        loc,
                        dist_str,
                        addr_str,
                        str(poi.get("typecode") or ""),
                        -1,
                    )
        except Exception:
            pass

    # 搜索配额耗尽（熔断期）或 POI 未命中时，自动降级到 15 万/月额度的「地理编码」
    if poi_quota_hit or not hits:
        geo_hits = _search_amap_geocode(q, api_key)
        for gh in geo_hits:
            lk = f"{gh['latitude']:.4f},{gh['longitude']:.4f}"
            if lk not in seen_loc:
                seen_loc.add(lk)
                hits.append(gh)
        return hits, "geocode_fallback" if (poi_quota_hit or bool(geo_hits)) else "poi"

    return hits, "poi"


# ---- 2. ArcGIS World Geocoding（免费、支持中文 POI 与行政区） ----
_ARCGIS_LOW_TYPES = {
    "food", "japanese food", "chinese food", "american food", "italian food",
    "coffee shop", "bar or pub", "restaurant", "fast food", "bakery",
    "gas station", "atm", "bank", "pharmacy", "convenience store",
}


def _search_arcgis(q: str) -> list[dict[str, Any]]:
    url = "https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?" + urllib.parse.urlencode(
        {
            "SingleLine": q,
            "f": "json",
            "maxLocations": 6,
            "langCode": "zh-CN",
            "outFields": "PlaceName,Place_addr,City,Subregion,Region,CntryName,Addr_type,Type",
        }
    )
    data = _fetch_json(url, timeout=4.0)
    out: list[dict[str, Any]] = []
    for c in data.get("candidates") or []:
        score = float(c.get("score") or 0)
        if score < 70:
            continue
        loc = c.get("location") or {}
        lat, lng = loc.get("y"), loc.get("x")
        if lat is None or lng is None:
            continue
        attrs = c.get("attributes") or {}
        addr_type = str(attrs.get("Addr_type") or "")
        sub_type = str(attrs.get("Type") or "")
        name = str(attrs.get("PlaceName") or c.get("address") or "").strip()
        if not name:
            continue

        low = sub_type.lower() in _ARCGIS_LOW_TYPES or "food" in sub_type.lower()
        sub_lower = sub_type.lower()
        if addr_type in ("Admin", "Country"):
            kind, zoom, rank = "admin", (6 if addr_type == "Country" else 8), 0
        elif addr_type in ("Locality", "Subadmin") and sub_lower in ("city", "district", "subregion", "municipality", "county"):
            kind, zoom, rank = "city", 11, 0
        elif addr_type == "Locality":
            # 小村庄 / 社区（Neighborhood/Hamlet）不当作城市级置顶，避免「外滩村」「究院村」压过知名地标
            kind, zoom, rank = "poi", 14, 2.2
        elif addr_type in ("StreetName", "StreetAddress", "StreetInt"):
            kind, zoom, rank = "street", 15, 2.5
        else:
            kind, zoom = "poi", 15
            rank = 4 if low else 1

        out.append(
            {
                "name": name,
                "address": str(attrs.get("Place_addr") or "").strip(),
                "latitude": round(float(lat), 6),
                "longitude": round(float(lng), 6),
                "country": str(attrs.get("CntryName") or "").strip(),
                "admin1": str(attrs.get("Region") or "").strip(),
                "city": str(attrs.get("City") or attrs.get("Subregion") or "").strip(),
                "district": "",
                "kind": kind,
                "zoom": zoom,
                "source": "arcgis",
                "_rank": rank,
            }
        )
    return out


# ---- 3. OSM Nominatim（免费、支持 zh-CN 与地标/商圈/景点） ----
_NOM_LOW_TYPES = {
    "restaurant", "cafe", "fast_food", "bar", "pub", "bank", "atm",
    "fuel", "pharmacy", "bus_stop", "vending_machine", "toilets", "parking",
}


def _search_nominatim(q: str) -> list[dict[str, Any]]:
    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(
        {
            "q": q,
            "format": "jsonv2",
            "addressdetails": 1,
            "limit": 6,
            "accept-language": "zh-CN,zh,en",
        }
    )
    data = _fetch_json(url, timeout=4.5)
    out: list[dict[str, Any]] = []
    for item in data or []:
        try:
            lat = float(item["lat"])
            lng = float(item["lon"])
        except (KeyError, ValueError, TypeError):
            continue
        addr = item.get("address") or {}
        cat = str(item.get("category") or "")
        typ = str(item.get("type") or "")
        name = str(item.get("name") or "").strip()
        if not name:
            disp = str(item.get("display_name") or "")
            name = disp.split(",")[0].strip()
        if not name:
            continue

        if cat in ("boundary", "place") and typ in ("country", "state", "province", "region"):
            kind, zoom, rank = "admin", 7, 0
        elif cat in ("boundary", "place") and typ in ("city", "town", "county", "district", "municipality", "administrative"):
            kind, zoom, rank = "city", 11, 0
        elif cat == "highway":
            kind, zoom, rank = "street", 15, 3
        else:
            kind, zoom = "poi", 15
            rank = 4 if typ in _NOM_LOW_TYPES else 1

        city = str(
            addr.get("city")
            or addr.get("town")
            or addr.get("municipality")
            or addr.get("county")
            or ""
        ).strip()
        district = str(addr.get("suburb") or addr.get("city_district") or addr.get("district") or "").strip()
        admin1 = str(addr.get("state") or addr.get("province") or addr.get("region") or "").strip()
        country = str(addr.get("country") or "").strip()
        road = str(addr.get("road") or "").strip()

        out.append(
            {
                "name": name,
                "address": road,
                "latitude": round(lat, 6),
                "longitude": round(lng, 6),
                "country": country,
                "admin1": admin1,
                "city": city,
                "district": district if district != city else "",
                "kind": kind,
                "zoom": zoom,
                "source": "nominatim",
                "_rank": rank,
            }
        )
    return out


# ---- 4. Photon（Komoot OSM 全球前缀搜索） ----
_PHOTON_DROP_KEYS = {"building", "information", "advertisment"}
_PHOTON_DROP_PAIRS = {"railway/stop", "highway/bus_stop"}
_PHOTON_LOW = {
    "car_wash", "restaurant", "cafe", "fast_food", "bar", "pub", "motel",
    "massage", "fishing", "bank", "fuel", "pharmacy", "vending_machine",
}


def _search_photon(q: str) -> list[dict[str, Any]]:
    url = "https://photon.komoot.io/api/?" + urllib.parse.urlencode({"q": q, "limit": 6})
    data = _fetch_json(url, timeout=3.5)
    out: list[dict[str, Any]] = []
    for f in data.get("features") or []:
        p = f.get("properties") or {}
        key = str(p.get("osm_key") or "")
        val = str(p.get("osm_value") or "")
        name = str(p.get("name") or "").strip()
        coords = (f.get("geometry") or {}).get("coordinates")
        if not name or not coords or len(coords) < 2:
            continue
        if key in _PHOTON_DROP_KEYS or f"{key}/{val}" in _PHOTON_DROP_PAIRS:
            continue

        if key in ("place", "boundary"):
            kind = "admin" if val in ("country", "state") else "city"
            zoom = 7 if kind == "admin" else 11
            rank = 0
        elif key == "highway":
            kind, zoom, rank = "street", 15, 3
        else:
            kind, zoom = "poi", 15
            rank = 4 if val in _PHOTON_LOW else 2

        out.append(
            {
                "name": name,
                "address": str(p.get("street") or "").strip(),
                "latitude": round(float(coords[1]), 6),
                "longitude": round(float(coords[0]), 6),
                "country": str(p.get("country") or "").strip(),
                "admin1": str(p.get("state") or "").strip(),
                "city": str(p.get("city") or p.get("district") or p.get("county") or "").strip(),
                "district": "",
                "kind": kind,
                "zoom": zoom,
                "source": "photon",
                "_rank": rank,
            }
        )
    return out


# ---- 5. Open-Meteo GeoNames（全球城市与行政居民点） ----
def _search_open_meteo(q: str) -> list[dict[str, Any]]:
    url = "https://geocoding-api.open-meteo.com/v1/search?" + urllib.parse.urlencode(
        {"name": q, "count": 5, "language": "zh"}
    )
    data = _fetch_json(url, timeout=3.5)
    out: list[dict[str, Any]] = []
    for r in data.get("results") or []:
        name = str(r.get("name") or "").strip()
        if not name or r.get("latitude") is None or r.get("longitude") is None:
            continue
        fcode = str(r.get("feature_code") or "")
        is_admin = fcode.startswith("PCLI") or fcode.startswith("ADM1")
        out.append(
            {
                "name": name,
                "address": "",
                "latitude": round(float(r["latitude"]), 6),
                "longitude": round(float(r["longitude"]), 6),
                "country": str(r.get("country") or "").strip(),
                "admin1": str(r.get("admin1") or "").strip(),
                "city": str(r.get("admin2") or "").strip(),
                "district": "",
                "kind": "admin" if is_admin else "city",
                "zoom": 7 if is_admin else 11,
                "source": "openmeteo",
                "_rank": 0,
            }
        )
    return out


# ---- 6. 中文维基百科地标 + 简称/别名全称扩展（免费，专治海外引擎中文不切词盲区） ----
_WIKI_SKIP_DESC = (
    "人物", "学者", "教授", "院士", "科学家", "专家", "演员", "歌手", "导演",
    "作家", "画家", "政治", "官员", "企业家", "运动员", "事件", "事故", "战役",
    "电影", "电视剧", "歌曲", "专辑", "消歧义", "小说", "游戏",
)


def _search_zh_wiki(q: str) -> tuple[list[dict[str, Any]], list[str]]:
    """返回 (直接带坐标的维基地标列表, 可用于全称二次检索的官方标准名列表)。"""
    url = "https://zh.wikipedia.org/w/api.php?" + urllib.parse.urlencode(
        {
            "action": "query",
            "generator": "search",
            "gsrsearch": q,
            "gsrlimit": 6,
            "prop": "coordinates|description",
            "format": "json",
            "utf8": 1,
        }
    )
    data = _fetch_json(url, timeout=3.5)
    pages = (data.get("query") or {}).get("pages") or {}
    ordered = sorted(pages.values(), key=lambda x: x.get("index", 99))

    geo_hits: list[dict[str, Any]] = []
    aliases: list[str] = []
    ql = q.strip().lower()

    for p in ordered:
        title = str(p.get("title") or "").strip()
        desc = str(p.get("description") or "").strip()
        if not title:
            continue
        if any(bad in desc for bad in _WIKI_SKIP_DESC) or any(bad in title for bad in ("事件", "事故", "踩踏", "消歧义")):
            continue

        clean_title = re.sub(r"\s*[（(][^）)]*[）)]\s*$", "", title).strip()
        coords = p.get("coordinates") or []
        if coords and isinstance(coords, list):
            c0 = coords[0]
            lat, lng = c0.get("lat"), c0.get("lon")
            if lat is not None and lng is not None:
                geo_hits.append(
                    {
                        "name": title,
                        "address": desc[:48] if desc else "维基百科地标坐标",
                        "latitude": round(float(lat), 6),
                        "longitude": round(float(lng), 6),
                        "country": "",
                        "admin1": "",
                        "city": "",
                        "district": "",
                        "kind": "poi",
                        "zoom": 15,
                        "source": "wiki",
                        "_rank": 0.7,
                    }
                )
        elif clean_title and clean_title.lower() != ql and (ql in clean_title.lower() or len(aliases) == 0):
            # 典型场景：搜「空天信息创新研究院」→ 命中无坐标条目「中国科学院空天信息创新研究院」
            if clean_title not in aliases:
                aliases.append(clean_title)

    return geo_hits, aliases[:2]


def _name_match_bonus(query: str, name: str) -> float:
    ql = query.strip().lower()
    nl = name.strip().lower()
    if not ql or not nl:
        return 0.0
    if nl == ql:
        return -1.8
    if ql in nl:
        return -1.0
    # 过滤「空天信息创新研究院 → 究院」「清华西门 → 清华村」这类超短碎片误命中
    if len(ql) >= 4 and len(nl) <= 2:
        return 3.0
    if nl in ql and len(nl) >= len(ql) * 0.65:
        return -0.35
    return 0.0


@router.get("/search")
def search_places(
    request: Request,
    q: str = Query(..., min_length=1, max_length=120),
    limit: int = Query(8, ge=1, le=15),
    db: Session = Depends(get_db),
):
    ip = geoip.extract_client_ip(request) or "unknown"
    retry_after = ratelimit.check_and_record(f"geocode:{ip}", _GEO_TOTAL_MAX, _GEO_WINDOW)
    if retry_after > 0:
        raise HTTPException(status_code=429, detail="搜索过于频繁，请稍后再试", headers={"Retry-After": str(retry_after)})

    query = q.strip()
    if not query:
        return {"query": "", "amap_enabled": False, "results": []}

    # 1. 经纬度直贴优先（0ms，不打外部接口）
    coord_hit = _parse_coordinates(query)
    if coord_hit:
        clean = {k: v for k, v in coord_hit.items() if not k.startswith("_")}
        return {"query": query, "amap_enabled": bool(get_setting(db, "amap_api_key").strip()), "results": [clean]}

    amap_key = get_setting(db, "amap_api_key").strip()
    cache_key = (query.lower(), bool(amap_key))
    cached = _cache_get(cache_key)
    if cached is not None:
        return {"query": query, "amap_enabled": bool(amap_key), "results": cached[:limit]}

    # 缓存未命中即将并发打外部接口（含高德 Key）：按更严格的单 IP 频率限流
    ext_retry = ratelimit.check_and_record(f"geocode_ext:{ip}", _GEO_EXT_MAX, _GEO_WINDOW)
    if ext_retry > 0:
        raise HTTPException(status_code=429, detail="搜索过于频繁，请稍后再试", headers={"Retry-After": str(ext_retry)})

    has_cjk = bool(_CJK_RE.search(query))

    tasks: dict[str, Any] = {
        "arcgis": lambda: _search_arcgis(query),
        "nominatim": lambda: _search_nominatim(query),
        "photon": lambda: _search_photon(query),
        "openmeteo": lambda: _search_open_meteo(query),
    }
    if amap_key:
        tasks["amap"] = lambda: _search_amap(query, amap_key)
    if has_cjk:
        tasks["wiki"] = lambda: _search_zh_wiki(query)

    by_source: dict[str, list[dict[str, Any]]] = {}
    wiki_aliases: list[str] = []
    amap_mode = "off"
    with ThreadPoolExecutor(max_workers=len(tasks)) as pool:
        futs = {pool.submit(fn): name for name, fn in tasks.items()}
        for fut in as_completed(futs):
            src = futs[fut]
            try:
                res = fut.result()
                if src == "wiki" and isinstance(res, tuple):
                    by_source["wiki"] = res[0] or []
                    wiki_aliases = res[1] or []
                elif src == "amap" and isinstance(res, tuple):
                    by_source["amap"] = res[0] or []
                    amap_mode = res[1] or "poi"
                else:
                    by_source[src] = res or []
            except Exception:
                by_source[src] = []

    # 阶段二全称兜底：若用户搜的是中文简称（如「空天信息创新研究院」），
    # 海外引擎因不做中文分词而返回极少结果，则自动用维基识别出的官方全称再查一次 Nominatim/Photon/ArcGIS。
    direct_count = sum(len(by_source.get(s, [])) for s in ("amap", "nominatim", "arcgis", "photon", "openmeteo"))
    if has_cjk and direct_count < 2 and wiki_aliases:
        alias = wiki_aliases[0]
        alias_tasks = {
            "nominatim": lambda: _search_nominatim(alias),
            "photon": lambda: _search_photon(alias),
            "arcgis": lambda: _search_arcgis(alias),
        }
        with ThreadPoolExecutor(max_workers=3) as pool:
            futs = {pool.submit(fn): name for name, fn in alias_tasks.items()}
            for fut in as_completed(futs):
                src = futs[fut]
                try:
                    extra = fut.result() or []
                    by_source.setdefault(src, []).extend(extra)
                except Exception:
                    pass

    # 合并顺序决定邻近坐标去重时的优先级（中文优先高德 > Nominatim > ArcGIS > 维基 > Open-Meteo > Photon）
    source_order = (
        ["amap", "nominatim", "arcgis", "wiki", "openmeteo", "photon"]
        if has_cjk
        else ["nominatim", "openmeteo", "photon", "arcgis", "amap", "wiki"]
    )

    merged: list[dict[str, Any]] = []
    for src in source_order:
        for hit in by_source.get(src, []):
            lat = hit["latitude"]
            lng = hit["longitude"]
            # ~300m 内同位置去重（同名或同一地点保留高优先级源）
            dup = False
            for existing in merged:
                if abs(existing["latitude"] - lat) < 0.003 and abs(existing["longitude"] - lng) < 0.003:
                    dup = True
                    break
            if dup:
                continue
            merged.append(hit)

    has_non_street = any(h["kind"] in ("admin", "city", "poi") and h["_rank"] < 4 for h in merged)

    def _sort_key(h: dict[str, Any]) -> tuple[float, int]:
        rank = float(h["_rank"])
        # 如果已经搜到真正的景点/城市，就把纯街道沉底
        if has_non_street and h["kind"] == "street":
            rank = 4.5
        # 含中文且配置了高德时，高德结果优先排在前面
        if has_cjk and h["source"] == "amap":
            rank -= 2.0
        # 名称高度匹配加权
        rank += _name_match_bonus(query, h["name"])
        src_tie = source_order.index(h["source"]) if h["source"] in source_order else 9
        return (rank, src_tie)

    merged.sort(key=_sort_key)
    cleaned = [{k: v for k, v in h.items() if not k.startswith("_")} for h in merged[:15]]
    if cleaned:
        _cache_set(cache_key, cleaned)

    return {
        "query": query,
        "amap_enabled": bool(amap_key),
        "amap_mode": amap_mode,
        "results": cleaned[:limit],
    }
