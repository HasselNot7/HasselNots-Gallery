"""站点设置默认值的唯一来源。

本文件不得 import 项目内其他模块（schemas.py 与 routes/settings.py 都依赖它），
前端 frontend/lib/api-server.ts 的 DEFAULT_SETTINGS 与本表逐字一致。
"""

DEFAULTS = {
    "hero_title": "Precision Capture.\nTimeless Frames.",
    "hero_description": "A curated collection of photographic works — each frame capturing the interplay of light, geometry, and fleeting moments across the globe.",
    "site_tagline": "Precision photography portfolio. Every frame tells a story.",
    "site_title": "HasselNot's Gallery",
    "site_name": "Art",
    "hero_side_label": "Collection",
    "hero_side_brand": "HasselNot",
    "footer_title": "HASSELNOT'S GALLERY",
    "footer_copyright": "© {year} HASSELNOT'S GALLERY. All rights reserved.",
    "hero_icon": "photo_camera",
    "hero_icon_url": "",
    "bg_color1": "#141414",
    "bg_color2": "#2b2b2b",
    "bg_color3": "#3a3a3a",
    "bg_color4": "#262626",
    "bg_color5": "#4d4d4d",
    "bg_color6": "#1c1c1c",
    "bg_base": "#141414",
    "water_ink1": "#171717",
    "water_ink2": "#0a0a0a",
    "water_ink_top": "0.15",
    "water_strength": "1.0",
    "hero_gradient_size": "0.85",
    "hero_gradient_count": "12.0",
    "hero_speed": "1.1",
    "hero_color1_weight": "1.0",
    "hero_color2_weight": "1.3",
    "show_hero_grain": "true",
    "hero_grain_intensity": "0.018",
    # 全站 HUD 装饰总开关（首页 Hero、/gallery、/map），键名保留 hero 前缀以兼容既有 KV 数据
    "show_hero_decorations": "true",
    "show_hero_shader": "true",
    "show_water_ripple": "true",
    # Hero 轮播与前台交互功能开关
    "hero_autoplay_sec": "7",
    "hero_deck_count": "5",
    "allow_comments": "true",
    "show_download_button": "true",
    "show_frame_button": "true",
    "show_scroll_progress": "true",
    "scroll_progress_color": "#d3542e",
    # 全站外观主题："light" = 浅色，"dark" = 深色，"system" = 跟随设备自适应；show_theme_toggle 控制顶栏快捷按钮
    "site_theme_mode": "light",
    "show_theme_toggle": "true",
    # 新年开屏彩蛋（后台「功能开关」可随时一键关闭）
    "show_new_year_splash": "true",
    # 首页 02 Index 索引卡片工程蓝图配置（支持开源用户自由定制）
    "home_footprints_blueprint_mode": "auto",
    "home_footprints_landmarks": "",
    "home_equipment_blueprint": "cine_dzofilm",
    "home_equipment_blueprint_brand": "DZOFILM",
    "home_equipment_blueprint_focal": "45",
    "home_equipment_blueprint_aperture": "T2.1",
    "home_blueprint_opacity": "0.16",
    # 器材页 & 照片详情页蓝图与展示配置（统一归口在后台「器材」面板管理）
    "show_optical_bench": "true",
    "optical_bench_default_preset": "art-35-14",
    "optical_bench_multifield": "true",
    "show_photo_lens_blueprint": "true",
    # 可选社交 / 联系外链（留空则不在页脚展示）
    "social_github": "",
    "social_instagram": "",
    "social_email": "",
    # 客户端底图密钥。故意只在这里 + SettingsUpdate 出现，不进 SettingsOut：
    # 公开的 GET /api/settings 靠 response_model 过滤掉它，浏览器改从 /api/map-config 取。
    "carto_api_key": "",
    # 服务端地名搜索密钥（高德地图 Web 服务 Key）。绝不下发到 /api/settings 或 /api/map-config，
    # 仅由后端 /api/geocode/search 使用并在 /api/secrets 里脱敏回显配置状态。
    "amap_api_key": "",
    # 下面两项同样是「只走 /api/map-config」的地图配置，不进 SettingsOut。
    # 值存图层名而不是数组下标：下标会随 TILE_LAYERS 增删静默错位。
    "osm_tile_source": "de",
    "default_map_layer": "Hybrid",
    # 自定义 XYZ 瓦片图层（开源用户可自由接入 Mapbox / MapTiler / 天地图等）
    "custom_tile_name": "",
    "custom_tile_url": "",
    "custom_tile_datum": "wgs84",
    "custom_tile_attribution": "",
    # 访客地图与坐标隐私配置
    "show_visitor_map": "true",
    "visitor_map_default_theme": "light",
    "gps_privacy_mode": "exact",
    # 逆地理编码源："global" = 国际英文（默认 BigDataCloud -> Nominatim），"amap" = 高德中文（海外自动回退）
    "reverse_geocode_provider": "global",
    # 足迹地图标记点外观与聚合密度：scale 0.7~1.5，radius 0~120px（0 = 关闭像素聚合）
    "map_marker_scale": "1.0",
    "map_cluster_radius": "60",
    # 地图底图展示排序（逗号分隔的图层 name 列表；留空使用内置默认顺序）
    "map_layer_order": "",
    # 年度摄影年鉴自定义策展配置（JSON：brand + per-year title / cover_photo_id / highlight_ids）
    "year_review_config": "{}",
    # AI 智能起标题配置（仅 admin-only /api/ai/* 读取，绝不进入公开 /api/settings）
    "ai_provider": "openai",
    "ai_base_url": "",
    "ai_model": "",
    "ai_api_key": "",
    "ai_title_style": "editorial",
    "ai_custom_prompt": "",
    "ai_generate_description": "true",
}
