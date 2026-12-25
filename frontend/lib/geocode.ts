export interface GeoResult {
  name: string;
  address?: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  city?: string;
  district?: string;
  kind?: "coord" | "poi" | "street" | "city" | "admin" | string;
  zoom?: number;
  source?: "coord" | "amap" | "arcgis" | "nominatim" | "photon" | "openmeteo" | "wiki" | string;
}

const SOURCE_LABELS: Record<string, string> = {
  coord: "坐标",
  amap: "高德",
  arcgis: "ArcGIS",
  nominatim: "OSM",
  photon: "OSM",
  openmeteo: "地名库",
  wiki: "维基",
};

export const placeSourceLabel = (source?: string): string =>
  (source && SOURCE_LABELS[source]) || "";

/**
 * 结果副标题：街道/详细地址 → 区 → 市 → 省 → 国家，自动去重。
 * 既能让「圣索菲亚教堂」展示「道里区透笼街88号 · 哈尔滨市」，又能区分全国同名路/公园。
 */
export const placeContext = (r: GeoResult): string => {
  const out: string[] = [];
  for (const raw of [r.address, r.district, r.city, r.admin1, r.country]) {
    const s = (raw || "").trim();
    if (!s || s === r.name) continue;
    if (out.some((x) => x === s || x.includes(s) || s.includes(x))) {
      // 如果新片段更完整（如「黑龙江省哈尔滨市道里区」包含已有「哈尔滨市」），用更完整的替换
      const idx = out.findIndex((x) => s.includes(x) && s.length > x.length);
      if (idx >= 0) out[idx] = s;
      continue;
    }
    out.push(s);
  }
  return out.slice(0, 3).join(" · ");
};

const COORD_RE =
  /^\s*([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([NnSsEeWw])?[\s,，;/]+([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([NnSsEeWw])?\s*$/;

/** 客户端即时经纬度解析（与后端同逻辑，零延迟并作为断网兜底） */
export function parseCoordinateQuery(q: string): GeoResult | null {
  const m = COORD_RE.exec(q);
  if (!m) return null;
  let v1 = Number(m[1]);
  const h1 = (m[2] || "").toUpperCase();
  let v2 = Number(m[3]);
  const h2 = (m[4] || "").toUpperCase();
  if (!Number.isFinite(v1) || !Number.isFinite(v2)) return null;

  if (h1 === "S" || h1 === "W") v1 = -Math.abs(v1);
  if (h2 === "S" || h2 === "W") v2 = -Math.abs(v2);

  let lat: number;
  let lng: number;
  if ((h1 === "E" || h1 === "W") && (h2 === "N" || h2 === "S")) {
    lng = v1;
    lat = v2;
  } else if ((h1 === "N" || h1 === "S") && (h2 === "E" || h2 === "W")) {
    lat = v1;
    lng = v2;
  } else if (Math.abs(v1) > 90 && Math.abs(v2) <= 90) {
    lng = v1;
    lat = v2;
  } else {
    lat = v1;
    lng = v2;
  }

  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return {
    name: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    address: "直贴经纬度坐标 (WGS-84)",
    latitude: Number(lat.toFixed(6)),
    longitude: Number(lng.toFixed(6)),
    kind: "coord",
    zoom: 15,
    source: "coord",
  };
}

/**
 * 多源地名搜索：
 * 优先走后端 /api/geocode/search（聚合坐标直贴 + 可选高德 Web 服务 + ArcGIS 中文 POI +
 * OSM Nominatim + Photon + Open-Meteo，国内直连不超时且隐藏服务端高德 Key）。
 */
export async function searchPlaces(q: string, signal?: AbortSignal): Promise<GeoResult[]> {
  const trimmed = q.trim();
  if (!trimmed) return [];

  const direct = parseCoordinateQuery(trimmed);
  if (direct) return [direct];

  const res = await fetch(
    `/api/geocode/search?q=${encodeURIComponent(trimmed)}&limit=8`,
    { signal },
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { results?: GeoResult[] };
  return Array.isArray(data.results) ? data.results : [];
}
