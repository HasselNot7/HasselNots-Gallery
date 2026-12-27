# HasselNot's Gallery

一个安静、克制的个人摄影作品集与笔记网站，基于 **Next.js 16 + FastAPI** 搭建。

> 在线预览：[hasselnot.site](https://hasselnot.site)

写这个项目的初衷很简单：社交媒体太吵，压缩也狠，我想给自己的照片找一个像实体摄影画册一样的地方。整体视觉参考了适马（Sigma）的纸质刊物和器材画册——默认是温和的暖纸白，也可以一键切到暗房碳黑，或者在后台设为跟随手机系统自适应。

站点名称、标语、页脚文案、首页光斑、地图底图、年度年鉴封面等都可以在管理后台直接改，如果你想拿去搭自己的图库，基本不需要碰代码。

![首页预览](docs/screenshots/home.png)

---

## 动态演示

### 深浅模式切换 & `⌘K` 全局命令面板
任意页面按下 `⌘K`（或点击顶栏搜索）就能原位呼出毛玻璃面板，实时搜照片、相册、笔记、城市和镜头，也可以一键随机看一张作品。

![深浅色切换与命令面板](docs/screenshots/demo-theme-cmdk.gif)

### 实时物理光具座（`/equipment`）
器材页里做了一块可交互的光学剖面图，内置 5 套真实镜头结构，拨动 `f/1.4` 到 `f/11` 光圈档位时，机械光阑和斯涅尔折射光束会实时收束。

![实时光学结构台演示](docs/screenshots/demo-optical-bench.gif)

### 灯箱浏览 & 暗房幻灯片放映
图库里点开任意照片即可用键盘或缩略胶片条连续浏览，支持双击/滚轮无级放大；点「放映」会进入暗房全屏自动轮播，接上大屏或平板就能直接当电子画框。

![灯箱与暗房放映演示](docs/screenshots/demo-lightbox-slideshow.gif)

---

## 页面截图

| 浅色暖纸图库（`/gallery`） | 暗房深色图库（Dark Mode） |
| :---: | :---: |
| ![图库浅色](docs/screenshots/gallery.png) | ![图库深色](docs/screenshots/gallery-dark.png) |

| 照片详情 · EXIF、直方图与镜头蓝图（`/photo/[id]`） | 年度摄影年鉴（`/year`） |
| :---: | :---: |
| ![照片详情](docs/screenshots/photo.png) | ![年度年鉴](docs/screenshots/year.png) |

| 器材库与光学工程图（`/equipment`） | 专题相册（`/albums`） |
| :---: | :---: |
| ![器材页](docs/screenshots/equipment.png) | ![相册页](docs/screenshots/albums.png) |

| 拍摄足迹地图（`/map`） | 全球访客分布（`/map?view=visitors`） |
| :---: | :---: |
| ![拍摄足迹](docs/screenshots/map.png) | ![全球访客](docs/screenshots/visitors.png) |

---

## 做了一些什么

### 看图与浏览体验
- **首页**：标题采用描边逐字显影动效，右侧轮播精选画幅，背景的 WebGL 光斑和内容页水墨波纹都可以在后台开关或换配色。
- **图库（`/gallery`）**：按最短列自动平衡的瀑布流，桌面端左侧是一枚可拖拽、可滚轮拨动的电影镜头对焦刻度环，移动端自动变为底部横向滑条；返回图库时会自动恢复浏览进度和滚动位置。
- **灯箱与放映**：支持滚轮/双击缩放、拖曳看细节、底部缩略胶片条快切，以及 5s / 8s / 12s 节奏切换的暗房幻灯片放映。
- **全站检索（`⌘K` & `/search`）**：原位命令面板 + 完整搜索页，同时搜照片、相册、笔记、拍摄地、机身与镜头。

### 照片详情与暗房小工具
- **自适应排版**：根据画幅比例自动分流——宽幅/横图走全宽影院图版，竖图和方图则与右侧信息卡严格等高对齐。
- **实时直方图与主色盘**：浏览器端直接采样像素绘制 RGB / 亮度双模式直方图，并提取 5 个主色块，点击即可复制 HEX 色值。
- **关联浏览**：除了键盘 `← / →` 切上一张/下一张，下方还会按同一相册或同一城市自动串出 4 张同组作品。
- **导出工具**：单张照片支持生成 EXIF 装裱展框（画廊白 / 暗房黑 / 刊物底栏），相册页支持一键导出 35mm 暗房或 120 暖纸风格的「接触印样」。

### 器材库与工程蓝图
- **相机与镜头 CAD 线稿**：为常用机身与镜头手绘了正视图风格的纯 SVG 工程蓝图，详情页与器材卡片都会按 EXIF 型号自动匹配（上传了器材实拍图则优先显示实拍图）。
- **拍摄习惯统计**：36 刻度光圈环形图、焦段/光圈/ISO/快门分布柱图、逐年出片趋势曲线，点任意机身或镜头都能直接跳回图库反查作品。

### 足迹地图、全球访客与年度年鉴
- **拍摄足迹（`/map`）**：支持按年份筛选、动态点聚合（后台可调点大小与聚合密度）、沉浸全屏模式、时间轴轨迹回放，以及 OSM 混合卫星图在内的多套底图排序切换。
- **地名搜索与编码**：内置多源地理编码（支持直接粘贴经纬度、可选配高德 Web 服务 Key，自动降级到免费源），逆地理编码支持国际英文与高德中文切换并一键全库对齐。
- **全球访客（`/map?view=visitors`）**：隐私优先的城市级 GeoIP 统计（只存哈希，不存原始 IP），带 7 天 / 30 天 / 全部切换与城市点击飞跃定位。
- **年度年鉴（`/year`）**：每年自动汇总年度封面、精选画幅、最远足迹与主力器材；后台可自定义标题、封面和精选顺序，前台支持一键导出适马风 PNG 年度海报。

### 主题与管理后台（`/admin`）
- **三种主题模式**：后台「网站设置」里可设定全站默认外观为 **浅色 / 深色 / 跟随设备**，并决定是否展示顶栏切换按钮，首帧渲染前即生效，刷新不闪屏。
- **后台工作台**：拖拽批量上传（浏览器端压缩的同时完整保留 EXIF 和 GPS）、照片网格/列表管理与批量改地点/归册、相册与 Markdown 笔记编辑、器材管理、访问统计及 20 项服务健康检查。

---

## 技术栈

| 模块 | 选型 |
| --- | --- |
| 前端 | Next.js 16 (App Router + Turbopack)、React 19、Tailwind CSS v4、HeroUI v3、`motion/react`、Leaflet、MapLibre GL、Three.js |
| 后端 | FastAPI (Python 3.13)、SQLAlchemy、SQLite (WAL 模式) |
| 图像处理 | Pillow + `pillow-heif`（缩略图与 HEIC 转码）、`piexif` / `piexifjs`（EXIF 保留）、Canvas（展框与海报导出） |
| 存储与地图 | Cloudflare R2（可选，未配置自动落盘本地 `backend/uploads/`）、GeoIP 城市定位 |
| 字体 | Sigma Serif（本地加载）、Noto Serif SC（思源宋体）、JetBrains Mono |

---

## 本地运行

需要 **Python 3.13+** 和 **Node.js 20+**。

### 1. 启动后端

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt

cp .env.example .env
# 编辑 .env，至少填上 JWT_SECRET_KEY（R2 配置留空即可用本地存储）

ADMIN_PASSWORD=你的密码 .venv/bin/python init_db.py
.venv/bin/uvicorn main:app --host 127.0.0.1 --port 8001
```

### 2. 启动前端

```bash
cd frontend
npm install
echo "NEXT_PUBLIC_SITE_URL=http://localhost:3000" > .env.local
npm run dev
```

打开 `http://localhost:3000` 即可预览，管理后台在 `/admin`。

> 仓库根目录也放了现成的启动脚本：`start-backend.sh`、`start-frontend-dev.sh` 和 `start-frontend-prod.sh`（带 `--build` 参数可构建并启动生产版）。

---

## Cloudflare R2 存储（可选）

如果希望原图和缩略图直接走 CDN，在 `backend/.env` 里填上这几项即可（留空则自动存到 `backend/uploads/`）：

```env
R2_ACCOUNT_ID=你的32位AccountID
R2_ACCESS_KEY_ID=你的AccessKey
R2_SECRET_ACCESS_KEY=你的SecretKey
R2_BUCKET=gallery
R2_PUBLIC_URL=https://cdn.example.com
```

附带几个常用的维护脚本（在 `backend/` 目录下运行）：
- `backfill_r2.py --delete-local`：把本地存量照片迁移到 R2
- `backfill_r2_cache.py`：为已有 R2 对象补齐一年强缓存头
- `backfill_visitor_geo.py`：从历史 Nginx 日志回填访客城市坐标

---

## 项目结构

```text
backend/                 # FastAPI 后端
├── main.py              # 应用入口 + 启动时自动检查表结构与索引
├── defaults.py          # 全站默认配置的唯一来源
├── storage.py           # Cloudflare R2 与本地存储封装
├── geoip.py             # 异步城市级访客定位
└── routes/              # auth, photos, albums, articles, gear, stats, settings 等路由

frontend/                # Next.js 16 前端
├── app/                 # /, /gallery, /albums, /blog, /map, /equipment, /year, /search, /photo/[id], /admin
├── components/          # 灯箱、幻灯片、命令面板、直方图、光具座、SVG 工程蓝图、地图与后台面板
└── lib/                 # SSR 数据获取、主题状态、底图图层与地理编码

docs/DEPLOY.md           # 生产环境部署指南（systemd + Nginx + HTTPS）
scripts/README.md        # 自动备份数据库与配置到 R2 的脚本说明
```

---

## 生产部署备忘

完整的 Nginx、HTTPS 与 systemd 配置见 [`docs/DEPLOY.md`](docs/DEPLOY.md)。日常更新代码时记住这两步就行：

```bash
cd /root/app/gallery && git pull origin main

# 后端改了才需要重启
systemctl restart gallery-backend

# 前端每次更新必须先 build 再 restart
cd frontend && npm run build && systemctl restart gallery-frontend
```

---

<details>
<summary><strong>English Summary</strong></summary>

**HasselNot's Gallery** is a minimalist photography portfolio and journal built with **Next.js 16** and **FastAPI**, inspired by Sigma's print monographs.

- **Light & Darkroom Themes**: Warm archival paper and darkroom carbon modes, plus OS-adaptive auto mode — all configurable in `/admin` with zero flash on load.
- **Gallery & Viewing**: Balanced masonry with a rotary cinema focus-ring timeline, zoomable lightbox with filmstrip, full-screen darkroom slideshow, and an in-place `⌘K` command palette.
- **Photo Detail**: Aspect-ratio-aware layouts, real-time RGB/luminance histogram & 5-color palette, lens CAD blueprints, related works strip, EXIF studio frame exporter, and contact sheet generator.
- **Equipment & Optical Bench**: Interactive Snell's-law ray-tracing optical bench with live iris stops, patent-style SVG camera/lens blueprints, and shooting analytics.
- **Footprints, Visitors & Yearbook**: Leaflet + OSM hybrid footprints map with immersive mode and journey playback, privacy-first city-level visitor map, and a customizable annual yearbook (`/year`) with PNG poster export.
- **Storage & Deployment**: Optional Cloudflare R2 with immutable CDN caching (falls back to local disk), SQLite WAL, and automated daily backups (`docs/DEPLOY.md`).

</details>

---

## 许可

代码采用 [MIT License](LICENSE) 开源。**示例截图与线上站点中的所有摄影作品及文章版权归作者所有，未经许可请勿使用。**
