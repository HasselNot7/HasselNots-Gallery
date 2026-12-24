# HasselNot's Gallery — Photography Portfolio

个人摄影作品集与博客 / Personal photography portfolio & blog

基于 Next.js 16 + FastAPI 的个人摄影作品网站与博客。采用适马刊物风极简黑白与暖纸（`#f8f7f3`）配色，配以克制的 Ember（`#d3542e`）光学点缀与统一阻尼动效；内容页支持可选水墨波纹 WebGL 背景，完整覆盖照片画廊、主题相册、拍摄足迹与全球访客地图、器材与高复刻光学 CAD 工程蓝图、EXIF 展框导出、博客笔记、全站检索、管理后台及 Cloudflare R2 对象存储。

Built with Next.js 16 + FastAPI. Designed with a minimalist Sigma-inspired monochrome & warm-paper (`#f8f7f3`) aesthetic, subtle Ember (`#d3542e`) optical accents, and unified GPU-composited motion. Features a photo gallery, themed albums, photo footprints & global visitor world map, equipment analytics with high-fidelity SVG optical CAD blueprints, EXIF studio frame exporter, markdown journal, full-site search, admin studio, and Cloudflare R2 storage.

> 站点名、Hero 侧栏标签与品牌字、页脚标题/版权行、浏览器标签标题等**品牌文字可在后台修改**
> （`/admin → 站点设置 → 品牌与文案`）。本文出现的 `HasselNot's Gallery` / `Art` 是默认值，
> 唯一来源为 `backend/defaults.py`（前端镜像于 `frontend/lib/api-server.ts`）。
> Brand wording (site name, hero side label, footer title/copyright, document title) is
> editable in the admin; the names below are defaults defined in `backend/defaults.py`.

---

## 截图 / Screenshots

| | |
|---|---|
| ![首页 Home](docs/screenshots/home.png) | ![画廊 Gallery](docs/screenshots/gallery.png) |
| ![照片详情 Photo Detail](docs/screenshots/photo.png) | ![器材与光学蓝图 Equipment & CAD](docs/screenshots/equipment.png) |
| ![足迹地图 Footprints Map](docs/screenshots/map.png) | ![全球访客 Global Visitors](docs/screenshots/visitors.png) |
| ![相册 Albums](docs/screenshots/albums.png) | ![博客 Blog](docs/screenshots/blog.png) |

---

## 功能 / Features

**中文**

- **首页与动效体系**：全屏动态光斑 WebGL 背景（11 种配色预设，0ms CSS 渐变垫底，滚出视口/切后台自动暂停）+ 顶栏半透明毛玻璃浮层与极细 Ember 阅读进度线 + 逐行遮罩入场 Hero + 精选图版交叉叠化与轮播进度条 + Selected Works 幕布揭示 + 光桌微光 Index 卡片
- **内容页水墨背景**：水墨波纹 WebGL 背景（带边缘软吸收层，移动端自动降网格与 30fps 节能），覆盖图库/相册/笔记/器材/搜索，可在后台开关
- **画廊（`/gallery`）**：瀑布流 + 桌面端左侧无框光学游标刻度时间线 / 移动端底部安全区毛玻璃月份滑条 + 支持按相机/镜头/地点 URL 筛选反查 + 方向感知切图与下滑关闭灯箱 + 无限滚动懒加载
- **照片详情（`/photo/[id]`）**：按画幅比例自动切换 3 种排版（宽幅/变形宽银幕全宽影院图版、竖幅/方幅居中紧凑双栏、标准横幅平衡双栏）+ 缩略图 0ms 秒出渐进式原图解码 + 机身/镜头可点击反查作品 + 上/下一张缩略图与键盘 `←/→` 切换 + **EXIF Canvas 展框导出**（画廊白 / 暗房黑 / 刊物底栏 3 种风格，同源代理支持 HEIC/TIFF 无跨域导出）+ 地点地图与评论
- **相册（`/albums`、`/album/[slug]`）**：按主题/旅行地分组的独立专辑页，保留圆角深阴影与幕布揭示
- **足迹与全球访客地图（`/map`）**：顶栏弹簧切换「**拍摄足迹**」与「**全球访客**」（`/map?view=visitors`）
  - **拍摄足迹**：Leaflet 地图、按年份配色与动态像素聚合、年份筛选、地点双向联动、地名检索、9 种底图切换
  - **全球访客**：隐私优先的城市级 GeoIP 异步定位（不存原始 IP，仅存 `ip_hash` 与城市级坐标）、CARTO 浅/深世界底图切换、Ember 脉冲城市信标、全部 / 30 天 / 7 天窗口与城市/国家排行飞跃定位
- **器材与光学 CAD 工程蓝图（`/equipment`）**：
  - 高精度交互图表：36 刻度光圈环形图、带峰值 Ember 顶标与触屏点击/横滑支持的 9 档分布柱图（焦段/光圈/ISO/快门）、逐年产出面积曲线、可点击排行条
  - **7 套高精度纯 SVG 光学 CAD 蓝图**（`OpticalBlueprints.tsx` + `LensBlueprints.tsx`）：1:1 复刻 DZOFILM 电影镜头三变体、Sigma I-Series 50/35mm F2、Sigma Art 定焦、Sigma Art/C 变焦、Viltrox Pro 定焦、Sigma Sports 70-200mm 长焦（带脚架脚）、Sony G 电动变焦，外加 11 片光学剖面、九叶片光圈与机身线稿，按镜头型号自动精准匹配
- **笔记与搜索（`/blog`、`/search`）**：Markdown 写作、标签、阅读量与评论；`/search` 支持跨照片与文章实时检索并同步 `?q=` URL
- **管理后台（`/admin`）**：暖纸工作台 + 可折叠侧栏（含数量徽标）+ 默认「总览工作台（OverviewPanel）」+ 拖拽批量上传（目标相册直选、进度条、浏览器端压缩并保留 EXIF/GPS）+ 照片网格/列表切换与批量归册 + 相册发布开关与成员管理 + 器材管理 + 访问统计（PV/UV、7 天曲线、热门榜、内嵌全球访客地图）+ 服务健康检测（20 项）+ 管理员管理
- **性能与工程化**：
  - R2 图片直连 CDN（跳过 302 跳转）+ 全量对象 `Cache-Control: public, max-age=31536000, immutable`
  - SQLite `WAL` 模式 + 17 个查询索引 + 后端数据指纹内存缓存（写入毫秒级自动失效）
  - Next.js 30s ISR / Data Cache 增量缓存、精简字体与 CDN `preconnect`、生产环境 Nginx HTTP/2 + 代理 Gzip + upstream `keepalive`
- **SEO 与备份**：`sitemap.xml`、`robots.txt`、OG 标签；每日自动备份数据库与配置至 R2 私有桶（见 `scripts/README.md`）

**English**

- **Home & Optical Motion System**: Full-bleed WebGL gradient hero (11 admin presets, 0ms CSS fallback, auto-paused off-screen/hidden) + frosted overlay navbar with an Ember scroll progress rail + staggered masked headline reveal + crossfading featured plate with playback bar + `CurtainReveal` gallery prints + cursor `SpotlightSurface` cards (all respecting `prefers-reduced-motion`)
- **Ink-Wash Content Background**: WebGL water-ripple backdrop with edge absorption and mobile 30fps/320-grid throttling across gallery, albums, blog, equipment, and search (toggleable in admin)
- **Gallery (`/gallery`)**: Masonry grid + frameless optical vernier timeline on desktop / frosted safe-area month scrubber on mobile + URL-driven `camera` / `lens` / `location` filters + directional swipe & swipe-down-to-close lightbox + infinite scroll
- **Photo Detail (`/photo/[id]`)**: Aspect-ratio-aware 3-mode layout (full-width cinema stage for wide/anamorphic frames, tightly paired spread for portraits, balanced 1:1 split for standard landscape) + progressive thumbnail-to-full-res decoding + clickable camera/lens cross-links + prev/next keyboard nav (`←/→`) + **EXIF Canvas Studio Frame Exporter** (3 presets via same-origin `/api/photos/{id}/canvas-source`) + map & comments
- **Albums (`/albums`, `/album/[slug]`)**: Curated theme/trip collections with rounded deep-shadow cards and curtain reveals
- **Footprints & Global Visitor Map (`/map`)**: Spring-animated toggle between **Photo Footprints** and **Global Visitors** (`/map?view=visitors`)
  - **Photo Footprints**: Leaflet map with year-colored clustering, year filter, two-way list/marker sync, place search, and 9 basemaps
  - **Global Visitors**: Privacy-first city-level GeoIP tracking (no raw IPs stored — only `ip_hash` + city coordinates), CARTO Light/Dark world map, pulsing Ember beacons, 7d/30d/all-time filters, and click-to-fly city/country rankings
- **Equipment & Optical CAD Blueprints (`/equipment`)**:
  - Interactive charts: 36-tick optical donut, peak-capped distribution columns (mobile scrollable + tap-to-inspect), yearly area trend, clickable gear bars
  - **7 high-fidelity pure-SVG lens CAD blueprints** (`OpticalBlueprints.tsx` + `LensBlueprints.tsx`) automatically matched to each physical lens model (DZOFILM Cine 3-variant, Sigma I-Series F2, Sigma Art Prime, Sigma Art/C Zoom, Viltrox Pro Prime, Sigma Sports 70-200mm with tripod foot, Sony G Power Zoom) alongside optical cross-section, aperture iris, and camera body schematics
- **Journal & Search (`/blog`, `/search`)**: Markdown posts with tags, views, comments; live cross-content search synced to `?q=`
- **Admin Studio (`/admin`)**: Warm-paper workspace, collapsible sidebar with live counts, Overview dashboard, drag-and-drop batch upload (target album, progress bar, browser-side compression preserving EXIF/GPS), Photos Grid/List + batch album assignment, embedded Global Visitor Map in Analytics, 20-point service health checks, and user management
- **Performance & Reliability**:
  - Direct R2 CDN URLs (no 302 hops) with `Cache-Control: public, max-age=31536000, immutable`
  - SQLite `WAL` mode + 17 indexes + zero-staleness fingerprint in-memory caches
  - Next.js 30s ISR / Data Cache revalidation, slimmed font loading + CDN `preconnect`, and Nginx HTTP/2 + proxy Gzip + upstream keepalive
- **SEO & Backup**: `sitemap.xml`, `robots.txt`, Open Graph tags, and automated daily R2 backups (`scripts/README.md`)

---

## 技术栈 / Tech Stack

| 层 Layer | 技术 Tech |
|---|---|
| 前端 Frontend | Next.js 16（App Router + Turbopack + ISR）、React 19、HeroUI v3（React Aria + Tailwind v4）、motion/react、Leaflet、Three.js |
| 后端 Backend | FastAPI（Python 3.13）、SQLAlchemy、SQLite（WAL 模式） |
| 图片 Images | Pillow + pillow-heif（EXIF/缩略图/HEIC 转码）、piexif（后端注入）、piexifjs（浏览器端压缩后回写 EXIF/GPS）、Canvas 展框导出 |
| 存储与定位 Storage & GeoIP | Cloudflare R2（boto3，不可变强缓存）、城市级异步 GeoIP（`ip-api.com` + `ipwho.is` 兜底） |
| 字体 Fonts | Sigma Serif（本地 `next/font/local`）/ JetBrains Mono / Noto Serif SC（思源宋体） |

---

## 快速开始 / Quick Start

```bash
# 后端 Backend (Python 3.13)
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env        # 填入 JWT_SECRET_KEY 与 R2 配置（R2 可选） / Fill in JWT_SECRET_KEY & optional R2 config
ADMIN_PASSWORD=你的密码 .venv/bin/python init_db.py   # 创建管理员 / Create admin
.venv/bin/uvicorn main:app --host 127.0.0.1 --port 8001

# 前端 Frontend (Node 20+)
cd frontend
npm install
echo "NEXT_PUBLIC_SITE_URL=http://localhost:3000" > .env.local
npm run dev
```

访问 `http://localhost:3000`，后台入口 `/admin`。

Visit `http://localhost:3000`, admin at `/admin`.

### 启动脚本 / Startup Scripts

仓库根目录提供现成脚本 / Ready-made scripts in the repo root:

| 脚本 Script | 用途 Purpose |
|---|---|
| `start-backend.sh` | 后端开发模式（建表 + uvicorn :8001）/ Backend dev (init DB + uvicorn :8001) |
| `start-frontend-dev.sh` | 前端开发模式（`npm run dev`）/ Frontend dev (`npm run dev`) |
| `start-frontend-prod.sh` | 前端生产模式（`npm run start`，需先 build；`--build` 参数可先构建再启动）/ Frontend production (`npm run start`, pass `--build` to build first) |

---

## 对象存储 / Object Storage (Cloudflare R2)

照片存储于 R2（原图 + 缩略图），默认直连 `R2_PUBLIC_URL` 并写入 `Cache-Control: public, max-age=31536000, immutable`。配置见 `backend/.env.example`：

Photos are stored in R2 (original + thumbnail), served directly via `R2_PUBLIC_URL` with immutable 1-year cache headers. See `backend/.env.example`:

```bash
R2_ACCOUNT_ID=Cloudflare账户ID（32位十六进制）/ Cloudflare account ID (32 hex chars)
R2_ACCESS_KEY_ID=R2 API Token Access Key
R2_SECRET_ACCESS_KEY=R2 API Token Secret
R2_BUCKET=gallery
R2_PUBLIC_URL=https://cdn.example.com   # 推荐自定义域名（走 CDN 边缘缓存）/ prefer a custom domain
                                        # 未配置域名前可用 https://pub-xxxx.r2.dev 开发 / r2.dev works for dev
```

常用维护脚本 / Maintenance scripts:

- 存量照片迁移至 R2 / Migrate local photos to R2: `cd backend && .venv/bin/python backfill_r2.py --delete-local`
- 为已有 R2 对象补齐强缓存头 / Backfill immutable `Cache-Control` on existing R2 objects: `cd backend && .venv/bin/python backfill_r2_cache.py`
- 从 Nginx 日志回填历史访客城市坐标 / Backfill historical visitor city coordinates from nginx logs: `cd backend && .venv/bin/python backfill_visitor_geo.py`

> 未配置 R2 时自动回退本地 `backend/uploads/` 存储。
> Falls back to local `backend/uploads/` when R2 is not configured.

---

## 目录结构 / Directory Structure

```
backend/                    # FastAPI 后端 / Backend
├── main.py                 # 入口 + SQLite 列与索引幂等升级 / Entry + idempotent schema & index init
├── database.py             # SQLAlchemy 引擎（WAL + 缓存 PRAGMA） / Engine (WAL + PRAGMA tuning)
├── defaults.py             # 站点设置默认值的唯一来源 / Single source of setting defaults
├── geoip.py                # 隐私优先城市级异步 GeoIP 解析与缓存 / Async city-level GeoIP resolver
├── storage.py              # R2 对象存储层（含强缓存头） / R2 storage layer (immutable cache)
├── routes/                 # 12 个路由模块 / 12 route modules:
│                           #   auth, photos, articles, albums, comments, gear,
│                           #   map_config, search, secrets, services, settings, stats
├── init_db.py              # 建表 + 创建管理员 / Init DB + create admin
└── backfill_*.py           # R2 迁移、缓存头补齐、访客地理与地点回填脚本 / Backfill scripts
frontend/                   # Next.js 前端 / Frontend
├── app/                    # 页面 / Pages (/, /gallery, /albums, /album/[slug], /blog,
│                           #   /blog/[slug], /equipment, /search, /map, /photo/[id], /login, /admin)
├── components/
│   ├── MotionPrimitives.tsx    # 阅读进度线、幕布揭示、光桌微光、展台入场 / Optical motion primitives
│   ├── OpticalBlueprints.tsx   # 电影镜头、光学剖面、光圈叶片、机身 CAD 蓝图 / Core CAD blueprints
│   ├── LensBlueprints.tsx      # 6 大真实镜头高精度 CAD 蓝图与智能型号匹配 / Model-matched lens CADs
│   ├── VisitorWorldMap.tsx     # 全球访客交互世界地图（前台 + 后台共用） / Global visitor world map
│   ├── PhotoFrameModal.tsx     # EXIF Canvas 展框导出弹窗 / EXIF studio frame exporter
│   ├── ProgressivePhoto.tsx    # 缩略图秒出 + 后台解码原图切换 / Progressive high-res photo loader
│   ├── admin/                  # 后台总览与器材面板 / Admin overview & gear panels
│   └── gear/                   # 器材卡片与高精度统计图表 / Gear cards & charts
└── lib/                    # API 客户端（ISR 缓存）、地图图层与聚合、站点设置 Context
scripts/README.md           # 备份脚本说明 / Backup script docs
docs/DEPLOY.md              # 部署指南 / Deployment guide (systemd + nginx + HTTPS)
PROJECT.md                  # 项目文档 / Project docs
```

---

## 部署 / Deployment

完整部署步骤（systemd + nginx HTTP/2 + Gzip + HTTPS）见 [`docs/DEPLOY.md`](docs/DEPLOY.md)。要点 / Highlights：

- 代码 + `backend/gallery.db` + `backend/.env`（密钥）三件套迁移 / migrate code + db + secrets
- 环境变量：`NEXT_PUBLIC_SITE_URL`（站点域名）、`JWT_SECRET_KEY`（**必填**，缺失后端将拒绝启动；轮换密钥会使所有登录失效 / **required** — backend refuses to start without it; rotating it logs everyone out）
- 推荐在 Nginx 开启 `listen 443 ssl http2;`、`gzip_proxied any;` 与 `upstream keepalive` 以最大化首屏与 API 传输效率
- 照片本体在 R2，迁移服务器无需搬运图片 / photos live in R2, no need to move images

### 服务器日常操作 / Server Operations

生产服务器（systemd 管理两个服务）/ Production server (both services managed by systemd):

```bash
# 后端重启 / Restart backend
systemctl restart gallery-backend
systemctl status gallery-backend          # 状态与最近日志 / status & recent logs
journalctl -u gallery-backend -n 50       # 查看后端日志 / view backend logs

# 前端重启 / Restart frontend
systemctl restart gallery-frontend
journalctl -u gallery-frontend -n 50      # 查看前端日志 / view frontend logs
```

部署新代码 / Deploying new code:

```bash
cd /root/app/gallery
git pull origin main

# 后端：直接重启即加载新代码（启动时自动完成新列与索引幂等升级）
# backend: restart loads new code and runs idempotent column/index migrations
systemctl restart gallery-backend

# 前端：必须先重新构建，再重启（只 build 不 restart 会导致页面加载失败）
# frontend: MUST rebuild first, then restart
# (building without restarting breaks the page — old process + new build mismatch)
cd frontend
npm run build
systemctl restart gallery-frontend
```

> 注意：前端部署**必须 build + restart 两步**，缺一不可。
> Note: frontend deploys require BOTH `npm run build` AND `systemctl restart gallery-frontend`.

---

## 许可 / License

代码采用 MIT 协议（见 [`LICENSE`](LICENSE)）。**照片与文章内容版权归作者所有，未经许可不得使用。**

Code is licensed under the [MIT License](LICENSE). **All photos and articles are copyrighted by the author; do not use without permission.**
