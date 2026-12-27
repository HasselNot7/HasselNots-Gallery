import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
import envfile
from database import engine, Base
from routes import auth, photos, settings, articles, albums, comments, services, stats, search, secrets, map_config, gear, geocode, ai

Base.metadata.create_all(bind=engine)


def _ensure_visit_geo_columns() -> None:
    """幂等补齐 visit_logs 地理列与高频查询索引，旧库平滑升级零停机。"""
    wanted = {
        "country": "TEXT DEFAULT ''",
        "country_code": "TEXT DEFAULT ''",
        "region": "TEXT DEFAULT ''",
        "city": "TEXT DEFAULT ''",
        "latitude": "REAL",
        "longitude": "REAL",
    }
    indexes = [
        "CREATE INDEX IF NOT EXISTS ix_visit_logs_ip_hash ON visit_logs (ip_hash)",
        "CREATE INDEX IF NOT EXISTS ix_visit_logs_created ON visit_logs (created_at)",
        "CREATE INDEX IF NOT EXISTS ix_photos_pub_shoot ON photos (is_published, shoot_time DESC, id DESC)",
        "CREATE INDEX IF NOT EXISTS ix_photos_album_pub ON photos (album_id, is_published)",
        "CREATE INDEX IF NOT EXISTS ix_photos_camera ON photos (camera_model)",
        "CREATE INDEX IF NOT EXISTS ix_photos_lens ON photos (lens_model)",
        "CREATE INDEX IF NOT EXISTS ix_photos_geo ON photos (is_published, latitude, longitude)",
        "CREATE INDEX IF NOT EXISTS ix_comments_photo ON comments (photo_id)",
        "CREATE INDEX IF NOT EXISTS ix_comments_article ON comments (article_id)",
    ]
    comment_wanted = {
        "ip_address": "TEXT DEFAULT ''",
        "ip_location": "TEXT DEFAULT ''",
    }
    with engine.begin() as conn:
        cols = {row[1] for row in conn.execute(text("PRAGMA table_info(visit_logs)")).fetchall()}
        for col, ddl in wanted.items():
            if col not in cols:
                conn.execute(text(f"ALTER TABLE visit_logs ADD COLUMN {col} {ddl}"))
        comment_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(comments)")).fetchall()}
        for col, ddl in comment_wanted.items():
            if col not in comment_cols:
                conn.execute(text(f"ALTER TABLE comments ADD COLUMN {col} {ddl}"))
        for ddl in indexes:
            conn.execute(text(ddl))


_ensure_visit_geo_columns()

_enable_docs = os.getenv("ENABLE_API_DOCS", "").lower() in ("1", "true", "yes")
app = FastAPI(
    title="Gallery API",
    docs_url="/docs" if _enable_docs else None,
    redoc_url="/redoc" if _enable_docs else None,
    openapi_url="/openapi.json" if _enable_docs else None,
)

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
app.include_router(geocode.router)
app.include_router(stats.router)
app.include_router(search.router)
app.include_router(gear.router)
app.include_router(ai.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
