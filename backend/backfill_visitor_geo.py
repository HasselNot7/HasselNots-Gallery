"""
一次性回填脚本：从 Nginx 访问日志中提取历史 POST /api/visit 的客户端 IP，
按 SHA-256[:16] 与 visit_logs.ip_hash 精确匹配，批量解析城市级位置并补写进数据库。
全程不保存任何原始 IP，仅写入城市级 country/region/city/latitude/longitude。
"""

from __future__ import annotations

import glob
import gzip
import hashlib
import os
import re
import sys

from database import SessionLocal, engine
from geoip import lookup_ips_batch
from main import _ensure_visit_geo_columns
from models import VisitLog

LOG_LINE_RE = re.compile(r'^(\S+)\s+.*?"POST /api/visit')


def collect_visit_ips(log_pattern: str = "/var/log/nginx/access.log*") -> dict[str, str]:
    """返回 {ip_hash: ip} 映射（仅保留命中过 POST /api/visit 的公网客户端 IP）。"""
    found: dict[str, str] = {}
    for path in sorted(glob.glob(log_pattern)):
        opener = gzip.open if path.endswith(".gz") else open
        try:
            with opener(path, "rt", encoding="utf-8", errors="ignore") as f:
                for line in f:
                    m = LOG_LINE_RE.match(line)
                    if not m:
                        continue
                    ip = m.group(1)
                    h = hashlib.sha256(ip.encode()).hexdigest()[:16]
                    if h not in found:
                        found[h] = ip
        except OSError:
            continue
    return found


def main() -> None:
    _ensure_visit_geo_columns()
    db = SessionLocal()
    try:
        missing_hashes = {
            h
            for (h,) in db.query(VisitLog.ip_hash)
            .filter(VisitLog.latitude.is_(None), VisitLog.ip_hash != "")
            .distinct()
            .all()
        }
        if not missing_hashes:
            print("All visit_logs already have geo data.")
            return

        log_pattern = sys.argv[1] if len(sys.argv) > 1 else "/var/log/nginx/access.log*"
        hash_to_ip = collect_visit_ips(log_pattern)
        matched_ips = [ip for h, ip in hash_to_ip.items() if h in missing_hashes]
        print(f"Missing hashes: {len(missing_hashes)}, matched in nginx logs: {len(matched_ips)}")
        if not matched_ips:
            return

        geo_by_ip = lookup_ips_batch(matched_ips)
        updated_rows = 0
        for h, ip in hash_to_ip.items():
            geo = geo_by_ip.get(ip)
            if not geo or h not in missing_hashes:
                continue
            cnt = (
                db.query(VisitLog)
                .filter(VisitLog.ip_hash == h, VisitLog.latitude.is_(None))
                .update(
                    {
                        VisitLog.country: geo["country"],
                        VisitLog.country_code: geo["country_code"],
                        VisitLog.region: geo["region"],
                        VisitLog.city: geo["city"],
                        VisitLog.latitude: geo["latitude"],
                        VisitLog.longitude: geo["longitude"],
                    },
                    synchronize_session=False,
                )
            )
            updated_rows += cnt
        db.commit()
        print(f"Resolved {len(geo_by_ip)} unique visitor IPs -> updated {updated_rows} visit rows.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
