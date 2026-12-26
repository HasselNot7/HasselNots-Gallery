import { DEFAULT_MAP_CONFIG, type MapConfig } from "./map-config";
import type { Datum } from "./coords";
import { createOsmHybridOverlayLayer } from "./osmVectorOverlay";

export interface TileLayerDef {
  name: string;
  /** 面板中展示的简洁中文名（缺省回退 name） */
  label?: string;
  /** 分组归类：卫星影像 / 矢量地图 */
  category?: "satellite" | "vector";
  /** 未填 {s} / {q} / {z} / {x} / {y} 之前的原始模板，不含任何密钥 */
  url: string;
  options: Record<string, unknown>;
  overlayUrls?: string[];
  /** 可选矢量透明叠加层（如 OpenFreeMap OSM 路网标注） */
  vectorOverlay?: "osm-hybrid";
  /** 该图层需要 provider 的 API Key 才没有水印；key 由 attachLayerSwitcher 在运行期拼上 */
  needsKey?: boolean;
  /** 该图层的瓦片主机由站点配置决定，url/options 里的值只是默认那一档 */
  hostFromConfig?: boolean;
  /** 瓦片用的坐标基准，缺省 wgs84。高德系是 gcj02，落点不重投影会在境内偏出几百米 */
  datum?: Datum;
  /** 缩略图配色与绘制风格：精致微缩地图 SVG 预览 */
  thumb?: {
    kind?: "vector" | "satellite" | "hybrid" | "dark";
    bg: string;
    road: string;
    park?: string;
    water?: string;
    accent?: string;
  };
}

const GAODE_SUB = ["webrd01", "webrd02", "webrd03", "webrd04"];
const GAODE_SAT_SUB = ["webst01", "webst02", "webst03", "webst04"];
/**
 * OSM Standard 的两套瓦片主机，与 backend/routes/services.py 的 OSM_SOURCES 逐字一致
 * （健康检查探的必须是这里真正在用的那台，否则又是"检测正常、用户看着空白"）。
 * 官方域名在中国大陆被 DNS 污染（A/AAAA 被打到 Meta 段），解析层面就挂，重试无意义。
 * 刻意不用 {s} 子域轮询：a/b/c/d.tile.openstreetmap.de 实测可用但分成两组后端，
 * 同一块瓦片回的字节日略有差，轮询会在相邻瓦片间看到渲染错位。
 */
const OSM_SOURCES: Record<string, string> = {
  de: "tile.openstreetmap.de",
  official: "tile.openstreetmap.org",
};
const OSM_DEFAULT_SOURCE = "de";
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const CARTO_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> / <a href="https://carto.com/">CARTO</a>';

function osmHostOf(source: string): string {
  return OSM_SOURCES[source] ?? OSM_SOURCES[OSM_DEFAULT_SOURCE];
}
/**
 * CARTO 子域轮询表。Leaflet 默认是 "abc"，但实测 a.basemaps.cartocdn.com 在本机
 * 解析到 157.240.12.36（Meta 的段）且 443 不可达，b/c 才落在 Fastly 199.232.114.132 ——
 * 按 "abc" 轮询会有三分之一瓦片直接失败。*.basemaps.cartocdn.com 是通配记录，
 * 三个标签背后同一个 Fastly 边缘，少轮询一个不损失什么。
 */
const CARTO_SUB = "bc";
const esriSat = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const gaodeSat = (sub: string[]) =>
  `https://${sub[Math.floor(Math.random() * sub.length)]}.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}`;
const gaodeLabels = (sub: string[]) =>
  `https://${sub[Math.floor(Math.random() * sub.length)]}.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}`;

export const TILE_LAYERS: TileLayerDef[] = [
  {
    name: "Bing",
    label: "必应",
    category: "vector",
    url: "https://dynamic.t0.tiles.ditu.live.com/comp/ch/{q}?it=G,VE,BX,L,LA&mkt=zh-cn,syr&n=z&ur=CN",
    // ditu.live.com 是 Bing 中国矢量图，境内按 GCJ-02 出图：实测标记会偏出去，与两张高德同类
    datum: "gcj02",
    options: {
      attribution: "&copy; 必应地图",
      maxZoom: 19,
    },
    thumb: { kind: "vector", bg: "#EEF2F7", road: "#FFFFFF", park: "#CFE6CC", water: "#A9CCE8", accent: "#F2C572" },
  },
  {
    name: "Bing Satellite",
    label: "必应卫星",
    category: "satellite",
    url: "https://ecn.t0.tiles.virtualearth.net/tiles/a{q}.jpeg?g=1",
    options: {
      attribution: "&copy; 必应地图",
      maxZoom: 19,
    },
    thumb: { kind: "satellite", bg: "#2B3D30", road: "#495E4C", park: "#3E583D", water: "#193040", accent: "#6B8463" },
  },
  {
    name: "Streets",
    label: "街道",
    category: "vector",
    // 默认档 = osm_tile_source "de"；实际主机在 attachLayerSwitcher 里按配置换
    hostFromConfig: true,
    url: `https://${OSM_SOURCES[OSM_DEFAULT_SOURCE]}/{z}/{x}/{y}.png`,
    options: {
      attribution: OSM_ATTRIBUTION,
      // 实测 .de 在密集区给到 z20（z21 起 404），但 z20 覆盖不全，留 19 不会出灰块
      maxZoom: 19,
    },
    thumb: { kind: "vector", bg: "#F4EFE4", road: "#FFFFFF", park: "#CBE0B8", water: "#ACD0DE", accent: "#E3B265" },
  },
  {
    name: "Light",
    label: "素白",
    category: "vector",
    url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    needsKey: true,
    options: {
      attribution: CARTO_ATTRIBUTION,
      maxZoom: 19,
      // 交给 Leaflet 轮询子域，不再把 {s} 手工换成字面量 "abc"（那只是蹭通配 DNS 能解析）
      subdomains: CARTO_SUB,
    },
    thumb: { kind: "vector", bg: "#F4F4F2", road: "#FFFFFF", park: "#E5E6E1", water: "#D6DEE4", accent: "#C6C8C4" },
  },
  {
    name: "Satellite",
    label: "Esri 卫星",
    category: "satellite",
    url: esriSat,
    options: {
      attribution: "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics",
      maxZoom: 19,
    },
    thumb: { kind: "satellite", bg: "#233329", road: "#3B4E40", park: "#344D36", water: "#162A38", accent: "#5E765A" },
  },
  {
    name: "Hybrid",
    label: "高德混合",
    category: "satellite",
    url: gaodeSat(GAODE_SAT_SUB),
    datum: "gcj02",
    options: {
      attribution: "&copy; 高德地图",
      maxNativeZoom: 18,
      maxZoom: 19,
    },
    // 同源高德透明路网标注层（style=8，同样是 GCJ-02），彻底消除此前叠 Esri WGS-84 参考层导致的
    // 500 米偏移与 z>=14 国内空白问题。
    overlayUrls: [gaodeLabels(GAODE_SAT_SUB)],
    thumb: { kind: "hybrid", bg: "#293B2F", road: "#F2C14E", park: "#3C553B", water: "#1A3342", accent: "#42B874" },
  },
  {
    name: "Gaode",
    label: "高德",
    category: "vector",
    url: `https://${GAODE_SUB[Math.floor(Math.random() * GAODE_SUB.length)]}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}`,
    datum: "gcj02",
    options: {
      attribution: "&copy; 高德地图",
      maxZoom: 19,
    },
    thumb: { kind: "vector", bg: "#F8F2E8", road: "#FFFFFF", park: "#CFE4C4", water: "#B4D6EA", accent: "#F29D4B" },
  },
  {
    name: "Dark",
    label: "暗夜",
    category: "vector",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    needsKey: true,
    options: {
      attribution: CARTO_ATTRIBUTION,
      maxZoom: 19,
      subdomains: CARTO_SUB,
    },
    thumb: { kind: "dark", bg: "#1E2025", road: "#393D47", park: "#232E29", water: "#131924", accent: "#6B7280" },
  },
  {
    // 追加在末尾而不是挨着 Light/Dark：访客侧 mapSkinName 存的是数组下标，
    // 插在中间会把已有记忆静默指到别的图层上；追加则老下标全部不变。
    name: "Voyager",
    label: "旅行",
    category: "vector",
    // Voyager 只挂在 rastertiles/ 下，根路径 /voyager/ 实测 404（Light/Dark 两种都通）
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    needsKey: true,
    options: {
      attribution: CARTO_ATTRIBUTION,
      // 实测 z20 起返回 103 字节的空白瓦，真实覆盖到 19，与 Light/Dark 一致
      maxZoom: 19,
      subdomains: CARTO_SUB,
    },
    thumb: { kind: "vector", bg: "#F6F1E6", road: "#FFFFFF", park: "#BBE0B3", water: "#9CCEE6", accent: "#E78E64" },
  },
  {
    // 追加在末尾以保持老访客 localStorage 下标不漂移；全球覆盖（含海外高分影像与路网标注）
    name: "Bing Hybrid",
    label: "必应混合",
    category: "satellite",
    url: "https://ecn.t0.tiles.virtualearth.net/tiles/h{q}.jpeg?g=1&mkt=zh-CN",
    options: {
      attribution: "&copy; 必应地图",
      maxZoom: 19,
    },
    thumb: { kind: "hybrid", bg: "#24352B", road: "#E7ECE8", park: "#39523F", water: "#183040", accent: "#5CB890" },
  },
  {
    // 全球 WGS-84 零偏移：Esri 高清卫星底图 + OpenFreeMap（OSM 数据）透明矢量路网与中文标注
    name: "OSM Hybrid",
    label: "OSM 混合",
    category: "satellite",
    url: esriSat,
    vectorOverlay: "osm-hybrid",
    options: {
      attribution:
        'Tiles &copy; Esri &mdash; Roads &amp; Labels &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> / <a href="https://openfreemap.org">OpenFreeMap</a>',
      maxZoom: 19,
    },
    thumb: { kind: "hybrid", bg: "#22342C", road: "#F8DF8C", park: "#35503A", water: "#162C3C", accent: "#E07A48" },
  },
];

/** 站点默认底图解析不到时的兜底图层名 */
export const FALLBACK_LAYER_NAME = "Hybrid";

const DEFAULT_SAT_ORDER = ["Hybrid", "OSM Hybrid", "Bing Hybrid", "Bing Satellite", "Satellite"];
const DEFAULT_VEC_ORDER = ["Gaode", "Bing", "Streets", "Light", "Voyager", "Dark"];

export interface OrderedTileLayerEntry {
  def: TileLayerDef;
  /** 在 getEffectiveTileLayers 中的原始下标（供 localStorage 记忆使用，不受排序影响） */
  index: number;
}

/**
 * 按后台配置的 map_layer_order 将图层分为「卫星影像」与「矢量地图」两组并排序。
 * 未在自定义序列里的图层按内置默认顺序接在末尾，保证新增图层与自定义 XYZ 图层不会丢。
 */
export function getGroupedOrderedTileLayers(
  config?: Partial<MapConfig> | null
): { satellite: OrderedTileLayerEntry[]; vector: OrderedTileLayerEntry[] } {
  const effective = getEffectiveTileLayers(config);
  const customNames = (config?.map_layer_order || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const rankMap = new Map<string, number>();
  customNames.forEach((name, idx) => {
    if (!rankMap.has(name)) rankMap.set(name, idx);
  });

  const sortGroup = (
    entries: OrderedTileLayerEntry[],
    defaultOrder: string[]
  ): OrderedTileLayerEntry[] =>
    [...entries].sort((a, b) => {
      const ra = rankMap.get(a.def.name);
      const rb = rankMap.get(b.def.name);
      if (ra !== undefined && rb !== undefined) return ra - rb;
      if (ra !== undefined) return -1;
      if (rb !== undefined) return 1;
      const da = defaultOrder.indexOf(a.def.name);
      const db = defaultOrder.indexOf(b.def.name);
      if (da !== db) return (da < 0 ? 999 : da) - (db < 0 ? 999 : db);
      return a.index - b.index;
    });

  const all: OrderedTileLayerEntry[] = effective.map((def, index) => ({ def, index }));
  return {
    satellite: sortGroup(
      all.filter(({ def }) => def.category === "satellite"),
      DEFAULT_SAT_ORDER
    ),
    vector: sortGroup(
      all.filter(({ def }) => def.category !== "satellite"),
      DEFAULT_VEC_ORDER
    ),
  };
}

/**
 * 返回运行时有效的完整图层列表：9 个内置图层 +（若后台配置了合法的自定义 XYZ 地址）追加自定义图层。
 * 追加在末尾以保证既有访客 localStorage 中保存的图层下标不发生错位。
 */
export function getEffectiveTileLayers(config?: Partial<MapConfig> | null): TileLayerDef[] {
  const customUrl = (config?.custom_tile_url || "").trim();
  if (!/^https?:\/\//i.test(customUrl)) {
    return TILE_LAYERS;
  }
  const customName = (config?.custom_tile_name || "").trim() || "Custom";
  const customDatum: Datum = config?.custom_tile_datum === "gcj02" ? "gcj02" : "wgs84";
  const customAttr = (config?.custom_tile_attribution || "").trim() || "&copy; Custom Tile Layer";
  const customLayer: TileLayerDef = {
    name: customName,
    label: customName,
    category: "vector",
    url: customUrl,
    datum: customDatum,
    options: {
      attribution: customAttr,
      maxZoom: 19,
    },
    thumb: { kind: "vector", bg: "#F4EFE6", road: "#FFFFFF", park: "#CBD9C7", water: "#A9C8D9", accent: "#D3542E" },
  };
  return [...TILE_LAYERS, customLayer];
}

/**
 * 把站点配置的图层名解析成有效图层数组下标；名字对不上时回退到 Hybrid。
 */
export function resolveLayerIndex(name: string, config?: Partial<MapConfig> | null): number {
  const layers = getEffectiveTileLayers(config);
  const byName = layers.findIndex((l) => l.name === name);
  if (byName >= 0) return byName;
  const fallback = layers.findIndex((l) => l.name === FALLBACK_LAYER_NAME);
  return fallback >= 0 ? fallback : 0;
}

/**
 * 为后台「默认底图实时预览」生成 2×2 真实瓦片 URL（北京中心 z=12 区域）
 */
export function buildPreviewTileUrls(def: TileLayerDef, config: MapConfig = DEFAULT_MAP_CONFIG): string[] {
  const apiKey = (config.carto_api_key || "").trim();
  const osmHost = osmHostOf(config.osm_tile_source);
  let tpl = def.url;
  if (def.hostFromConfig) {
    tpl = `https://${osmHost}/{z}/{x}/{y}.png`;
  } else if (def.needsKey && apiKey) {
    tpl = `${tpl}?key=${encodeURIComponent(apiKey)}`;
  }

  const sub = typeof def.options.subdomains === "string" && def.options.subdomains.length > 0
    ? def.options.subdomains[0]
    : "b";
  const coords = [
    { x: 3367, y: 1551, z: 12 },
    { x: 3368, y: 1551, z: 12 },
    { x: 3367, y: 1552, z: 12 },
    { x: 3368, y: 1552, z: 12 },
  ];
  return coords.map(({ x, y, z }) => {
    const q = tileToQuadkey(x, y, z);
    return tpl
      .replace(/\{s\}/g, sub)
      .replace(/\{r\}/g, "")
      .replace(/\{q\}/g, q)
      .replace(/\{z\}/g, String(z))
      .replace(/\{x\}/g, String(x))
      .replace(/\{y\}/g, String(y));
  });
}

/** 为带叠加层的混合底图生成对应 2×2 叠加瓦片 URL 列表 */
export function buildPreviewOverlayUrls(def: TileLayerDef): string[][] {
  if (!def.overlayUrls?.length) return [];
  const coords = [
    { x: 3367, y: 1551, z: 12 },
    { x: 3368, y: 1551, z: 12 },
    { x: 3367, y: 1552, z: 12 },
    { x: 3368, y: 1552, z: 12 },
  ];
  return def.overlayUrls.map((tpl) =>
    coords.map(({ x, y, z }) => {
      const q = tileToQuadkey(x, y, z);
      return tpl
        .replace(/\{s\}/g, "b")
        .replace(/\{r\}/g, "")
        .replace(/\{q\}/g, q)
        .replace(/\{z\}/g, String(z))
        .replace(/\{x\}/g, String(x))
        .replace(/\{y\}/g, String(y));
    })
  );
}

/** 生成精致微缩地图缩略图 SVG（按卫星 / 混合 / 暗夜 / 矢量区分制图质感）。后台「默认底图」与前台共用。 */
export function schemeThumb(t: TileLayerDef["thumb"]): string {
  const {
    kind = "vector",
    bg,
    road,
    park = bg,
    water = bg,
    accent = road,
  } = t || { bg: "#ECEAE4", road: "#FFFFFF" };

  let svg: string;
  if (kind === "satellite" || kind === "hybrid") {
    const hybridRoads =
      kind === "hybrid"
        ? `
  <path d='M-4,44 C18,38 36,24 84,12' fill='none' stroke='rgba(0,0,0,0.45)' stroke-width='4.2' stroke-linecap='round'/>
  <path d='M-4,44 C18,38 36,24 84,12' fill='none' stroke='${road}' stroke-width='2.4' stroke-linecap='round'/>
  <path d='M24,-4 L42,64' fill='none' stroke='rgba(255,255,255,0.55)' stroke-width='1.3'/>
  <path d='M10,20 L74,40' fill='none' stroke='rgba(255,255,255,0.38)' stroke-width='1'/>
  <rect x='46' y='15' width='13' height='7' rx='2' fill='${accent}' stroke='rgba(255,255,255,0.85)' stroke-width='0.7'/>
  <rect x='14' y='35' width='9' height='4' rx='1.5' fill='rgba(255,255,255,0.75)'/>`
        : "";
    svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 60'>
  <defs>
    <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0%' stop-color='${park}'/>
      <stop offset='55%' stop-color='${bg}'/>
      <stop offset='100%' stop-color='#1B2720'/>
    </linearGradient>
  </defs>
  <rect width='80' height='60' fill='url(#g)'/>
  <path d='M0,6 C18,12 28,2 44,10 C56,16 64,22 80,18 L80,0 L0,0 Z' fill='${park}' opacity='0.65'/>
  <path d='M-2,48 C18,40 34,48 54,38 C66,32 74,36 82,30 L82,62 L-2,62 Z' fill='${water}'/>
  <path d='M-2,48 C18,40 34,48 54,38 C66,32 74,36 82,30' fill='none' stroke='rgba(255,255,255,0.14)' stroke-width='1.2'/>
  <circle cx='20' cy='24' r='11' fill='${park}' opacity='0.45'/>
  <circle cx='58' cy='18' r='13' fill='${bg}' opacity='0.5'/>
  <path d='M8,16 Q26,28 48,18 T76,26' fill='none' stroke='rgba(255,255,255,0.08)' stroke-width='1.4'/>
  ${hybridRoads}
</svg>`;
  } else if (kind === "dark") {
    svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 60'>
  <rect width='80' height='60' fill='${bg}'/>
  <path d='M0,45 C22,38 42,50 80,36 L80,60 L0,60 Z' fill='${water}'/>
  <rect x='46' y='6' width='22' height='15' rx='4' fill='${park}'/>
  <rect x='6' y='26' width='16' height='11' rx='3' fill='${park}' opacity='0.8'/>
  <path d='M0,18 L80,14 M0,32 L80,29 M24,0 L20,60 M52,0 L56,60' stroke='${road}' stroke-width='1.3' opacity='0.85'/>
  <path d='M-4,40 C24,30 48,22 84,10' fill='none' stroke='${accent}' stroke-width='2.6' stroke-linecap='round'/>
  <circle cx='38' cy='25' r='2.2' fill='#E5E7EB'/>
</svg>`;
  } else {
    svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 60'>
  <rect width='80' height='60' fill='${bg}'/>
  <path d='M0,44 C20,37 42,49 80,35 L80,60 L0,60 Z' fill='${water}'/>
  <rect x='46' y='6' width='24' height='16' rx='4' fill='${park}'/>
  <rect x='6' y='26' width='15' height='11' rx='3' fill='${park}' opacity='0.85'/>
  <path d='M0,16 L80,13 M0,31 L80,28 M24,0 L21,60 M42,0 L44,60 M64,0 L66,60' stroke='${road}' stroke-width='2.4'/>
  <path d='M-4,40 C22,31 48,23 84,10' fill='none' stroke='rgba(20,20,20,0.08)' stroke-width='4.4' stroke-linecap='round'/>
  <path d='M-4,40 C22,31 48,23 84,10' fill='none' stroke='${accent}' stroke-width='2.6' stroke-linecap='round'/>
  <circle cx='39' cy='24' r='2.4' fill='#FFFFFF' stroke='${accent}' stroke-width='1.4'/>
</svg>`;
  }
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const LAYER_STYLE = `
  .map-scheme {
    position: relative;
    z-index: 1;
    margin: 0 0 10px 10px !important;
  }
  .map-scheme .current-scheme-btn {
    position: relative;
    display: block;
    width: 56px;
    height: 56px;
    padding: 3px;
    border: 1px solid rgba(20, 20, 20, 0.14);
    border-radius: 13px;
    background: rgba(248, 247, 243, 0.92);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    box-shadow: 0 6px 20px -4px rgba(20, 20, 20, 0.22), 0 1px 3px rgba(20, 20, 20, 0.08);
    cursor: pointer;
    box-sizing: border-box;
    transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
  }
  .map-scheme .current-scheme-btn:hover {
    transform: translateY(-1px) scale(1.02);
    border-color: rgba(20, 20, 20, 0.28);
    box-shadow: 0 10px 24px -4px rgba(20, 20, 20, 0.28);
  }
  .map-scheme .current-scheme-btn .current-scheme-thumb {
    position: relative;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    width: 100%;
    height: 100%;
    border-radius: 9px;
    overflow: hidden;
    background: #e9e6de var(--thumb) center / cover no-repeat;
  }
  .map-scheme .current-scheme-btn .current-scheme-label {
    width: 100%;
    padding: 10px 3px 3px;
    background: linear-gradient(to top, rgba(16, 16, 16, 0.80) 0%, rgba(16, 16, 16, 0.34) 60%, transparent 100%);
    color: #ffffff;
    font-family: var(--font-sans, "JetBrains Mono", "Noto Serif SC", sans-serif);
    font-size: 9.5px;
    font-weight: 500;
    letter-spacing: 0.01em;
    line-height: 1.15;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .map-scheme .current-scheme-btn .current-scheme-ico {
    position: absolute;
    top: 3px;
    right: 3px;
    width: 15px;
    height: 15px;
    border-radius: 5px;
    background: rgba(20, 20, 20, 0.45);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
  }
  .scheme-select-shadow {
    position: fixed;
    inset: 0;
    background: transparent;
    z-index: 10000;
  }
  .scheme-select-shadow[data-hide="true"] { display: none; }
  .scheme-select-shadow .scheme-btn-list {
    position: absolute;
    z-index: 10001;
    width: min(328px, calc(100vw - 24px));
    padding: 10px;
    background: rgba(248, 247, 243, 0.94);
    backdrop-filter: blur(18px) saturate(1.15);
    -webkit-backdrop-filter: blur(18px) saturate(1.15);
    border: 1px solid rgba(20, 20, 20, 0.11);
    border-radius: 16px;
    box-shadow:
      0 20px 44px -10px rgba(20, 20, 20, 0.22),
      0 2px 8px rgba(20, 20, 20, 0.06),
      inset 0 1px 0 rgba(255, 255, 255, 0.75);
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 10px;
    animation: scheme-pop 0.16s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  @keyframes scheme-pop {
    from { opacity: 0; transform: translateY(4px) scale(0.97); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  .scheme-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .scheme-group-title {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 2px;
    font-family: var(--font-sans, "JetBrains Mono", "Noto Serif SC", sans-serif);
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.08em;
    color: rgba(20, 20, 20, 0.48);
  }
  .scheme-group-title::after {
    content: "";
    flex: 1;
    height: 1px;
    background: rgba(20, 20, 20, 0.07);
  }
  .scheme-group-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
  }
  .scheme-select-shadow .scheme-btn-list .scheme-btn {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 3px 3px 5px;
    border: 1px solid transparent;
    border-radius: 11px;
    background: transparent;
    cursor: pointer;
    box-sizing: border-box;
    transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
  }
  .scheme-select-shadow .scheme-btn-list .scheme-btn:hover {
    background: rgba(20, 20, 20, 0.045);
    transform: translateY(-1px);
  }
  .scheme-select-shadow .scheme-btn-list .scheme-btn[data-current="true"] {
    background: rgba(255, 255, 255, 0.85);
    border-color: rgba(20, 20, 20, 0.14);
    box-shadow: 0 2px 8px rgba(20, 20, 20, 0.06);
  }
  .scheme-btn-thumb {
    position: relative;
    width: 100%;
    aspect-ratio: 4 / 3;
    border-radius: 8px;
    overflow: hidden;
    background: #e9e6de var(--thumb) center / cover no-repeat;
    box-shadow: inset 0 0 0 1px rgba(20, 20, 20, 0.09);
    transition: box-shadow 0.15s ease;
  }
  .scheme-btn[data-current="true"] .scheme-btn-thumb {
    box-shadow: 0 0 0 1.8px #141414;
  }
  .scheme-btn-check {
    position: absolute;
    top: 3px;
    right: 3px;
    width: 14px;
    height: 14px;
    border-radius: 999px;
    background: #141414;
    color: #ffffff;
    display: none;
    align-items: center;
    justify-content: center;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
  }
  .scheme-btn[data-current="true"] .scheme-btn-check {
    display: flex;
  }
  .scheme-btn-name {
    width: 100%;
    font-family: var(--font-sans, "JetBrains Mono", "Noto Serif SC", sans-serif);
    font-size: 10.5px;
    font-weight: 400;
    line-height: 1.2;
    color: rgba(20, 20, 20, 0.72);
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .scheme-btn[data-current="true"] .scheme-btn-name {
    color: #141414;
    font-weight: 600;
  }
  /* 需要 API Key 却还没配：缩略图左上角挂一个轻巧 KEY 标 */
  .scheme-btn[data-nokey="true"] .scheme-btn-thumb::after,
  .current-scheme-btn[data-nokey="true"] .current-scheme-thumb::after {
    content: "KEY";
    position: absolute;
    top: 3px;
    left: 3px;
    padding: 0 3.5px;
    border-radius: 4px;
    background: var(--color-tertiary, #d3542e);
    color: var(--color-on-tertiary, #ffffff);
    font-family: 'JetBrains Mono', monospace;
    font-size: 7px;
    font-weight: 600;
    line-height: 12px;
    letter-spacing: 0.02em;
  }
  .scheme-key-note {
    position: absolute;
    top: 62px;
    right: 0;
    width: 196px;
    padding: 6px 9px;
    border-radius: 10px;
    background: rgba(20, 20, 20, 0.88);
    backdrop-filter: blur(8px);
    color: #f8f7f3;
    font-size: 10.5px;
    font-weight: 400;
    line-height: 1.45;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.22);
  }
  .scheme-key-note[data-hide="true"] { display: none; }
  @media (max-width: 767px) {
    .map-scheme { margin: 0 10px 10px 0 !important; }
    .map-scheme .current-scheme-btn { width: 46px; height: 46px; padding: 2.5px; border-radius: 11px; }
    .map-scheme .current-scheme-btn .current-scheme-thumb { border-radius: 8px; }
    .map-scheme .current-scheme-btn .current-scheme-label { font-size: 8.5px; padding: 8px 2px 2px; }
    .map-scheme .current-scheme-btn .current-scheme-ico { width: 13px; height: 13px; top: 2px; right: 2px; }
    .scheme-key-note { top: auto; bottom: 52px; }
    .scheme-select-shadow .scheme-btn-list {
      width: min(360px, calc(100vw - 20px));
      padding: 8px 9px;
      gap: 7px;
      border-radius: 14px;
    }
    .scheme-group { gap: 4px; }
    .scheme-group-title { font-size: 9.5px; }
    .scheme-group-grid {
      display: flex;
      flex-wrap: nowrap;
      overflow-x: auto;
      gap: 5px;
      padding: 1px 1px 2px;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
    }
    .scheme-group-grid::-webkit-scrollbar { display: none; }
    .scheme-select-shadow .scheme-btn-list .scheme-btn {
      flex: 0 0 58px;
      gap: 3px;
      padding: 2px 2px 3px;
      border-radius: 9px;
    }
    .scheme-btn-thumb { border-radius: 6px; }
    .scheme-btn-check { width: 12px; height: 12px; top: 2px; right: 2px; }
    .scheme-btn-name { font-size: 9.5px; }
  }
`;

function tileToQuadkey(x: number, y: number, z: number): string {
  let qk = "";
  for (let i = z; i > 0; i--) {
    let digit = 0;
    const mask = 1 << (i - 1);
    if (x & mask) digit += 1;
    if (y & mask) digit += 2;
    qk += digit;
  }
  return qk;
}

/** 支持 {q}（quadkey）占位符的瓦片图层（Leaflet 核心不支持 {q}） */
function makeTileLayer(L: any, url: string, options: Record<string, unknown>) {
  if (!url.includes("{q}")) return L.tileLayer(url, options);
  const QuadKeyLayer = L.TileLayer.extend({
    getTileUrl(coords: any) {
      const q = tileToQuadkey(coords.x, coords.y, coords.z);
      return L.Util.template(url, L.Util.extend({ q }, this.options));
    },
  });
  return new QuadKeyLayer(options);
}

const SKIN_KEY = "mapSkinName";

/**
 * Attach a base-layer switcher (anitabi 风格：缩略图方案选择器）。
 * 选中方案记忆在 localStorage，移动端位于右下角。
 *
 * config.carto_api_key 只拼进瓦片 URL 的 query，绝不进 attribution（attribution 会被
 * Leaflet 原样注入 DOM 并显示在页面上），也不参与任何日志。
 */
export function attachLayerSwitcher(
  map: any,
  L: any,
  initialIndex = 0,
  config: MapConfig = DEFAULT_MAP_CONFIG,
  /** 当前底图的坐标基准变化时回调（含建图时的首次）。访客的 localStorage 记忆会改初始档，
      所以基准只能由这里报出来，外面自己算初始下标算不准 */
  onDatumChange?: (datum: Datum) => void
) {
  const activeDefs = getEffectiveTileLayers(config);
  const datumOf = (i: number): Datum => activeDefs[i]?.datum ?? "wgs84";
  const apiKey = (config.carto_api_key || "").trim();
  const osmHost = osmHostOf(config.osm_tile_source);
  const groups = activeDefs.map((def) => {
    let url = def.url;
    let options = def.options;
    if (def.hostFromConfig) {
      url = `https://${osmHost}/{z}/{x}/{y}.png`;
      options = {
        ...options,
        attribution:
          osmHost === OSM_SOURCES[OSM_DEFAULT_SOURCE]
            ? `${OSM_ATTRIBUTION} / 瓦片由 FOSSGIS 镜像提供`
            : OSM_ATTRIBUTION,
      };
    } else if (def.needsKey && apiKey) {
      url = `${url}?key=${encodeURIComponent(apiKey)}`;
    }
    const layers = [makeTileLayer(L, url, options)];
    (def.overlayUrls || []).forEach((u) => {
      layers.push(
        L.tileLayer(u, {
          maxNativeZoom: typeof options.maxNativeZoom === "number" ? options.maxNativeZoom : undefined,
          maxZoom: typeof options.maxZoom === "number" ? options.maxZoom : 19,
          attribution: "",
          zIndex: 50,
        })
      );
    });
    if (def.vectorOverlay === "osm-hybrid") {
      layers.push(createOsmHybridOverlayLayer(L));
    }
    return layers;
  });

  // 访客自己动过选择器就以他的存储为准，站点默认只管首次访问者 —— 这里 localStorage
  // 压过 initialIndex 是设计。后台「默认底图」面板里也把这句话写给了管理员。
  let active = initialIndex >= 0 && initialIndex < groups.length ? initialIndex : 0;
  try {
    const saved = localStorage.getItem(SKIN_KEY);
    if (saved !== null) {
      const idx = parseInt(saved, 10);
      if (!isNaN(idx) && idx >= 0 && idx < groups.length) active = idx;
    }
  } catch {
    // ignore
  }
  groups[active].forEach((l: any) => l.addTo(map));
  onDatumChange?.(datumOf(active));

  const styleEl = document.createElement("style");
  styleEl.textContent = LAYER_STYLE;
  document.head.appendChild(styleEl);

  const container = L.DomUtil.create("div", "leaflet-control");
  const wrap = document.createElement("div");
  wrap.className = "map-scheme";

  const labelOf = (def: TileLayerDef) => def.label || def.name;

  const currentBtn = document.createElement("button");
  currentBtn.type = "button";
  currentBtn.className = "current-scheme-btn";
  currentBtn.setAttribute("aria-label", "切换地图底图");

  const currentThumb = document.createElement("span");
  currentThumb.className = "current-scheme-thumb";
  currentThumb.style.setProperty("--thumb", `url("${schemeThumb(activeDefs[active].thumb)}")`);

  const currentIco = document.createElement("span");
  currentIco.className = "current-scheme-ico";
  currentIco.innerHTML = `<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.2 14 5.5 8 8.8 2 5.5 8 2.2Z"/><path d="M2 8.8 8 12.1 14 8.8"/><path d="M2 11.7 8 15 14 11.7"/></svg>`;

  const currentLabel = document.createElement("span");
  currentLabel.className = "current-scheme-label";
  currentLabel.textContent = labelOf(activeDefs[active]);

  currentThumb.appendChild(currentIco);
  currentThumb.appendChild(currentLabel);
  currentBtn.appendChild(currentThumb);

  const keyNote = document.createElement("div");
  keyNote.className = "scheme-key-note";
  keyNote.textContent = "此底图需要 CARTO API Key，未配置时瓦片会带水印";

  /** 当前方案要不要提示缺 key。文案是常量，不含 key 值本身。 */
  const applyKeyHint = (index: number) => {
    const missing = !!activeDefs[index].needsKey && !apiKey;
    currentBtn.dataset.nokey = String(missing);
    keyNote.dataset.hide = String(!missing);
  };
  applyKeyHint(active);

  const shadow = document.createElement("div");
  shadow.className = "scheme-select-shadow";
  shadow.dataset.hide = "true";
  const list = document.createElement("div");
  list.className = "scheme-btn-list";

  // 按「卫星影像 / 矢量地图」分组并套用后台自定义排序；每个按钮仍绑定原始数组下标，保持 localStorage 兼容
  const { satellite: satEntries, vector: vecEntries } = getGroupedOrderedTileLayers(config);

  const checkSvg = `<svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.3 5 8.8 9.5 3.5"/></svg>`;

  const buildGroup = (title: string, entries: OrderedTileLayerEntry[]) => {
    if (!entries.length) return;
    const group = document.createElement("div");
    group.className = "scheme-group";
    const heading = document.createElement("div");
    heading.className = "scheme-group-title";
    heading.textContent = title;
    const grid = document.createElement("div");
    grid.className = "scheme-group-grid";

    entries.forEach(({ def, index: i }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "scheme-btn";
      btn.dataset.scheme = String(i);
      btn.dataset.current = String(i === active);
      btn.dataset.nokey = String(!!def.needsKey && !apiKey);
      btn.title = def.name;

      const thumb = document.createElement("span");
      thumb.className = "scheme-btn-thumb";
      thumb.style.setProperty("--thumb", `url("${schemeThumb(def.thumb)}")`);

      const check = document.createElement("span");
      check.className = "scheme-btn-check";
      check.innerHTML = checkSvg;
      thumb.appendChild(check);

      const nameEl = document.createElement("span");
      nameEl.className = "scheme-btn-name";
      nameEl.textContent = labelOf(def);

      btn.appendChild(thumb);
      btn.appendChild(nameEl);

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (i !== active) {
          groups[active].forEach((l: any) => map.removeLayer(l));
          groups[i].forEach((l: any) => l.addTo(map));
          active = i;
          onDatumChange?.(datumOf(i));
          currentThumb.style.setProperty("--thumb", `url("${schemeThumb(def.thumb)}")`);
          currentLabel.textContent = labelOf(def);
          applyKeyHint(i);
          list.querySelectorAll(".scheme-btn").forEach((b) => {
            (b as HTMLElement).dataset.current = String((b as HTMLElement).dataset.scheme === String(i));
          });
          try {
            localStorage.setItem(SKIN_KEY, String(i));
          } catch {
            // ignore
          }
        }
        shadow.dataset.hide = "true";
      });
      grid.appendChild(btn);
    });

    group.appendChild(heading);
    group.appendChild(grid);
    list.appendChild(group);
  };

  buildGroup("卫星影像", satEntries);
  buildGroup("矢量地图", vecEntries);
  shadow.appendChild(list);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && shadow.dataset.hide === "false") {
      e.stopPropagation();
      shadow.dataset.hide = "true";
    }
  };
  window.addEventListener("keydown", onKeyDown, true);

  currentBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = shadow.dataset.hide === "false";
    if (isOpen) {
      shadow.dataset.hide = "true";
      return;
    }
    shadow.dataset.hide = "false";
    // 在按钮附近展开：默认按钮下方靠右对齐，空间不足时移到上方
    requestAnimationFrame(() => {
      const sr = shadow.getBoundingClientRect();
      const r = currentBtn.getBoundingClientRect();
      const listH = list.offsetHeight;
      const listW = list.offsetWidth;
      let top = r.bottom + 8;
      if (top + listH > window.innerHeight - 10) {
        top = Math.max(10, r.top - listH - 8);
      }
      const left = Math.max(10, Math.min(r.right - listW, window.innerWidth - listW - 10));
      list.style.left = `${left - sr.left}px`;
      list.style.top = `${top - sr.top}px`;
      list
        .querySelector<HTMLElement>('.scheme-btn[data-current="true"]')
        ?.scrollIntoView({ inline: "nearest", block: "nearest" });
    });
  });
  shadow.addEventListener("pointerdown", (e) => e.stopPropagation());
  shadow.addEventListener("mousedown", (e) => e.stopPropagation());
  shadow.addEventListener("click", (e) => {
    e.stopPropagation();
    if (e.target === shadow) shadow.dataset.hide = "true";
  });

  wrap.appendChild(currentBtn);
  wrap.appendChild(keyNote);
  container.appendChild(wrap);
  if (L.DomEvent) {
    L.DomEvent.disableClickPropagation(container);
    L.DomEvent.disableScrollPropagation(container);
  }
  // 若地图嵌套在 React Aria Modal（如后台「地图选点」弹窗）里，挂到 document.body 会被
  // Modal 的 inert / 外部点击拦截直接吞掉点击事件；挂到最近的 dialog 容器内即可正常切换。
  const mapEl = typeof map.getContainer === "function" ? (map.getContainer() as HTMLElement) : null;
  const portalHost = mapEl?.closest('[role="dialog"]') || document.body;
  portalHost.appendChild(shadow);

  if (typeof map.on === "function") {
    map.on("unload", () => {
      window.removeEventListener("keydown", onKeyDown, true);
      shadow.remove();
      styleEl.remove();
    });
  }

  const isMobile =
    window.matchMedia("(max-width: 767px)").matches ||
    (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0);
  const control = new L.Control({
    position: isMobile ? "bottomright" : "topright",
  });
  control.onAdd = () => container;
  map.addControl(control);

  return groups;
}
