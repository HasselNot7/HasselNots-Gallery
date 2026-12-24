import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
import envfile
from database import engine, Base
from routes import auth, photos, settings, articles, albums, comments, services, stats, search, secrets, map_config, gear

Base.metadata.create_all(bind=engine)


def _ensure_visit_geo_columns() -> None:
    """为既有 SQLite 的 visit_logs 幂等补齐访客地理字段，避免旧库升级报错。"""
    wanted = {
        "country": "TEXT DEFAULT ''",
        "country_code": "TEXT DEFAULT ''",
        "region": "TEXT DEFAULT ''",
        "city": "TEXT DEFAULT ''",
        "latitude": "REAL",
        "longitude": "REAL",
    }
    with engine.begin() as conn:
        cols = {row[1] for row in conn.execute(text("PRAGMA table_info(visit_logs)")).fetchall()}
        for col, ddl in wanted.items():
            if col not in cols:
                conn.execute(text(f"ALTER TABLE visit_logs ADD COLUMN {col} {ddl}"))
        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_visit_logs_ip_hash ON visit_logs (ip_hash)"))


_ensure_visit_geo_columns()

app = FastAPI(title="Gallery API")

# 浏览器与 API 同源（Next.js rewrites 反代），默认无需 CORS；
# 前后端分离部署时通过 CORS_ORIGINS 显式开启，例如 "https://a.com,https://b.com"
cors_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
if cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(auth.router)
app.include_router(photos.router)
app.include_router(settings.router)
app.include_router(articles.router)
app.include_router(albums.router)
app.include_router(comments.router)
app.include_router(services.router)
app.include_router(secrets.router)
app.include_router(map_config.router)
app.include_router(stats.router)
app.include_router(search.router)
app.include_router(gear.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
