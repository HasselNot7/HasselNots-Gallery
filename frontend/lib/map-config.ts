export interface MapConfig {
  carto_api_key: string;
  /** "de" = tile.openstreetmap.de 镜像，"official" = tile.openstreetmap.org */
  osm_tile_source: string;
  /** 图层名（不是下标），解析不到时前端回退到 DEFAULT_MAP_LAYER_NAME */
  default_map_layer: string;
  /** 可选自定义 XYZ 瓦片图层（Mapbox / MapTiler / 天地图等） */
  custom_tile_name: string;
  custom_tile_url: string;
  custom_tile_datum: "wgs84" | "gcj02" | string;
  custom_tile_attribution: string;
  /** 访客地图与坐标隐私 */
  show_visitor_map: string;
  visitor_map_default_theme: "light" | "dark" | string;
  gps_privacy_mode: "exact" | "fuzzy" | "hide_coords" | string;
  /** 逆地理编码源："global" = 国际英文（默认），"amap" = 高德中文（海外自动回退英文） */
  reverse_geocode_provider: "global" | "amap" | string;
  /** 地图标记点缩放倍率（0.7 ~ 1.5，默认 1.0） */
  map_marker_scale: string;
  /** 地图邻近聚合网格边长像素（0 ~ 120，0 = 不聚合，默认 60） */
  map_cluster_radius: string;
  /** 底图选择器排序（逗号分隔图层名，留空走默认顺序） */
  map_layer_order: string;
}

/**
 * 取不到配置时的兜底，与 backend/defaults.py 逐字一致。
 * OSM 默认走 .de 镜像：官方域名在中国大陆被 DNS 污染，解析层面就挂，重试无意义。
 */
export const DEFAULT_MAP_CONFIG: MapConfig = {
  carto_api_key: "",
  osm_tile_source: "de",
  default_map_layer: "Hybrid",
  custom_tile_name: "",
  custom_tile_url: "",
  custom_tile_datum: "wgs84",
  custom_tile_attribution: "",
  show_visitor_map: "true",
  visitor_map_default_theme: "light",
  gps_privacy_mode: "exact",
  reverse_geocode_provider: "global",
  map_marker_scale: "1.0",
  map_cluster_radius: "60",
  map_layer_order: "",
};

let cached: MapConfig | null = null;
let inflight: Promise<MapConfig> | null = null;

/** 后台修改完地图配置后清缓存，保证预览与随后打开的选点器立即拿到最新配置 */
export function invalidateMapConfigCache() {
  cached = null;
  inflight = null;
}

/**
 * 浏览器运行时需要的地图配置。
 * 模块级缓存 + 单飞：页面上可能同时建两张地图（足迹页、照片详情页、选点器），只发一次请求。
 */
export function fetchMapConfig(force = false): Promise<MapConfig> {
  if (force) invalidateMapConfigCache();
  if (cached) return Promise.resolve(cached);
  if (!inflight) {
    inflight = fetch("/api/map-config")
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const raw = (await res.json()) as Partial<MapConfig>;
        return { ...DEFAULT_MAP_CONFIG, ...raw };
      })
      .then((cfg) => {
        cached = cfg;
        inflight = null;
        return cfg;
      })
      .catch((err) => {
        inflight = null;
        throw err;
      });
  }
  return inflight;
}
