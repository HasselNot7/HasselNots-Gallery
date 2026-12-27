"""
轻量、隐私友好的 IP 城市级地理定位工具。
- 绝不在数据库落盘原始 IP，仅按 ip_hash 缓存城市级坐标与地区名。
- 优先使用内存 TTL 缓存与库内已有 ip_hash 记录，未命中时再走后台异步查询，不阻塞 /api/visit。
- 主接口 ip-api.com（支持中文地名），备用 ipwho.is；内网/回环 IP 自动跳过。
"""

from __future__ import annotations

import ipaddress
import json
import threading
import time
import urllib.request
from typing import Any
from fastapi import Request

from database import SessionLocal
from models import VisitLog

_CACHE_TTL = 24 * 3600
_CACHE_MAX = 2048
_cache_lock = threading.Lock()
# ip_hash -> (expire_ts, geo_dict | None)
_geo_cache: dict[str, tuple[float, dict[str, Any] | None]] = {}


def _is_global_ip(raw: str) -> bool:
    try:
        addr = ipaddress.ip_address(raw.strip())
        return bool(addr.is_global)
    except ValueError:
        return False


def _is_loopback(raw: str) -> bool:
    s = (raw or "").strip()
    if s == "localhost":
        return True
    try:
        return bool(ipaddress.ip_address(s).is_loopback)
    except ValueError:
        return False


def extract_client_ip(request: Request) -> str:
    """提取可信客户端真实 IP。

    仅当直连对端是本机反代（127.0.0.1 / ::1）时才信任反代头；优先读取 Nginx
    经 Cloudflare 可信段还原后覆写的 X-Real-IP，防止攻击者直连源站伪造 CF 头绕过限速。
    """
    peer = request.client.host if request.client else ""
    if not _is_loopback(peer):
        return peer

    for header in ("x-real-ip", "cf-connecting-ip"):
        val = (request.headers.get(header) or "").strip()
        if val and _is_global_ip(val):
            return val

    xff = (request.headers.get("x-forwarded-for") or "").strip()
    if xff:
        for part in xff.split(","):
            candidate = part.strip()
            if candidate and _is_global_ip(candidate):
                return candidate

    for header in ("x-real-ip", "x-forwarded-for"):
        val = (request.headers.get(header) or "").split(",")[0].strip()
        if val:
            return val
    return peer


def get_cached_geo(ip_hash: str) -> tuple[bool, dict[str, Any] | None]:
    """返回 (hit, geo_dict)。未命中或已过期返回 (False, None)。"""
    now = time.monotonic()
    with _cache_lock:
        entry = _geo_cache.get(ip_hash)
        if entry is None:
            return False, None
        exp, data = entry
        if now > exp:
            _geo_cache.pop(ip_hash, None)
            return False, None
        return True, data


def put_cached_geo(ip_hash: str, data: dict[str, Any] | None) -> None:
    now = time.monotonic()
    with _cache_lock:
        if len(_geo_cache) >= _CACHE_MAX:
            # 清理最旧的四分之一条目
            oldest = sorted(_geo_cache.items(), key=lambda kv: kv[1][0])[: _CACHE_MAX // 4]
            for k, _ in oldest:
                _geo_cache.pop(k, None)
        # 查询失败时短缓存 15 分钟，避免反复打外部接口
        ttl = _CACHE_TTL if data else 900
        _geo_cache[ip_hash] = (now + ttl, data)


def _fetch_json(url: str, timeout: float = 3.5) -> dict[str, Any] | None:
    req = urllib.request.Request(url, headers={"User-Agent": "HasselNotsGallery/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status != 200:
                return None
            return json.loads(resp.read().decode("utf-8", errors="ignore"))
    except Exception:
        return None


def lookup_ip(ip: str) -> dict[str, Any] | None:
    """查询单个公网 IP 的城市级位置。非公网 IP 或失败返回 None。"""
    if not ip or not _is_global_ip(ip):
        return None

    # 1. ip-api.com（中文地名准确、延迟低）
    d = _fetch_json(
        f"http://ip-api.com/json/{ip}?fields=status,country,countryCode,regionName,city,lat,lon&lang=zh-CN"
    )
    if d and d.get("status") == "success" and d.get("lat") is not None and d.get("lon") is not None:
        return {
            "country": (d.get("country") or "").strip(),
            "country_code": (d.get("countryCode") or "").strip().upper(),
            "region": (d.get("regionName") or "").strip(),
            "city": (d.get("city") or d.get("regionName") or d.get("country") or "").strip(),
            "latitude": float(d["lat"]),
            "longitude": float(d["lon"]),
        }

    # 2. 备用 ipwho.is
    d2 = _fetch_json(f"https://ipwho.is/{ip}")
    if d2 and d2.get("success") and d2.get("latitude") is not None and d2.get("longitude") is not None:
        return {
            "country": (d2.get("country") or "").strip(),
            "country_code": (d2.get("country_code") or "").strip().upper(),
            "region": (d2.get("region") or "").strip(),
            "city": (d2.get("city") or d2.get("region") or d2.get("country") or "").strip(),
            "latitude": float(d2["latitude"]),
            "longitude": float(d2["longitude"]),
        }

    return None


def lookup_ips_batch(ips: list[str]) -> dict[str, dict[str, Any]]:
    """使用 ip-api.com/batch 批量查询公网 IP（单次最多 100 个），供历史回填脚本使用。"""
    results: dict[str, dict[str, Any]] = {}
    valid = [ip.strip() for ip in ips if _is_global_ip(ip)]
    for i in range(0, len(valid), 100):
        chunk = valid[i : i + 100]
        payload = json.dumps(
            [{"query": ip, "fields": "status,query,country,countryCode,regionName,city,lat,lon", "lang": "zh-CN"} for ip in chunk]
        ).encode("utf-8")
        req = urllib.request.Request(
            "http://ip-api.com/batch",
            data=payload,
            headers={"Content-Type": "application/json", "User-Agent": "HasselNotsGallery/1.0"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=8) as resp:
                rows = json.loads(resp.read().decode("utf-8", errors="ignore"))
                if isinstance(rows, list):
                    for item in rows:
                        if item.get("status") == "success" and item.get("lat") is not None and item.get("lon") is not None:
                            q = item.get("query", "")
                            results[q] = {
                                "country": (item.get("country") or "").strip(),
                                "country_code": (item.get("countryCode") or "").strip().upper(),
                                "region": (item.get("regionName") or "").strip(),
                                "city": (item.get("city") or item.get("regionName") or item.get("country") or "").strip(),
                                "latitude": float(item["lat"]),
                                "longitude": float(item["lon"]),
                            }
        except Exception:
            pass
        if i + 100 < len(valid):
            time.sleep(1.5)
    return results


def resolve_visit_geo_bg(visit_id: int, ip: str, ip_hash: str) -> None:
    """BackgroundTasks 回调：异步查询 IP 地理坐标并回填该条（及同 ip_hash 缺坐标的）访问记录。"""
    hit, geo = get_cached_geo(ip_hash)
    if not hit:
        geo = lookup_ip(ip)
        put_cached_geo(ip_hash, geo)
    if not geo:
        return

    db = SessionLocal()
    try:
        row = db.query(VisitLog).filter(VisitLog.id == visit_id).first()
        if row and row.latitude is None:
            row.country = geo["country"]
            row.country_code = geo["country_code"]
            row.region = geo["region"]
            row.city = geo["city"]
            row.latitude = geo["latitude"]
            row.longitude = geo["longitude"]
            db.commit()
    except Exception:
        db.rollback()
    finally:
        db.close()


_CN_REGION_SUFFIXES = (
    "维吾尔自治区",
    "壮族自治区",
    "回族自治区",
    "特别行政区",
    "自治区",
    "省",
    "市",
)


def mask_ip(raw: str | None) -> str:
    """将原始 IP 脱敏为前台展示形式：IPv4 → a.b.*.*，IPv6 → a:b:*:*。"""
    s = (raw or "").strip()
    if not s or s == "unknown":
        return ""
    try:
        addr = ipaddress.ip_address(s)
    except ValueError:
        return ""
    if isinstance(addr, ipaddress.IPv4Address):
        parts = s.split(".")
        return f"{parts[0]}.{parts[1]}.*.*"
    # IPv6：取展开后的前两段，压缩前导零保持紧凑
    hextets = addr.exploded.split(":")
    h0 = hextets[0].lstrip("0") or "0"
    h1 = hextets[1].lstrip("0") or "0"
    return f"{h0}:{h1}:*:*"


def format_ip_location(geo: dict[str, Any] | None) -> str:
    """将 GeoIP 结果格式化为简短中文属地（中国大陆取省/直辖市，港澳台取地区，海外取国家或城市）。"""
    if not geo:
        return ""
    cc = (geo.get("country_code") or "").strip().upper()
    country = (geo.get("country") or "").strip()
    region = (geo.get("region") or "").strip()
    city = (geo.get("city") or "").strip()

    if cc in ("HK", "MO", "TW"):
        return country or region or city

    if cc == "CN" or country == "中国":
        label = region or city
        for suf in _CN_REGION_SUFFIXES:
            if label.endswith(suf) and len(label) > len(suf):
                label = label[: -len(suf)]
                break
        return label or "中国"

    if country and city and city != country:
        return f"{country} · {city}"
    return country or city or region


def resolve_ip_location_sync(ip: str, ip_hash: str, db) -> str:
    """同步获取评论者 IP 属地：优先内存缓存 → visit_logs 已有记录 → 实时 GeoIP 查询。"""
    if not ip or not _is_global_ip(ip):
        return ""

    hit, geo = get_cached_geo(ip_hash)
    if hit:
        return format_ip_location(geo)

    # 访客打开详情页时已触发 /api/visit，库里往往已有同 ip_hash 的属地记录，0ms 复用
    try:
        existing = (
            db.query(VisitLog)
            .filter(VisitLog.ip_hash == ip_hash, VisitLog.country != "")
            .order_by(VisitLog.id.desc())
            .first()
        )
        if existing:
            geo = {
                "country": existing.country or "",
                "country_code": existing.country_code or "",
                "region": existing.region or "",
                "city": existing.city or "",
            }
            put_cached_geo(ip_hash, geo)
            return format_ip_location(geo)
    except Exception:
        pass

    geo = lookup_ip(ip)
    put_cached_geo(ip_hash, geo)
    return format_ip_location(geo)
