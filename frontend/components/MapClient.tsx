"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Marker } from "leaflet";
import { Button, SearchField, Spinner } from "@heroui/react";
import { attachLayerSwitcher, resolveLayerIndex } from "@/lib/mapLayers";
import { fromWgs, toWgs, type Datum } from "@/lib/coords";
import { DEFAULT_MAP_CONFIG, fetchMapConfig } from "@/lib/map-config";
import { clusterBasePoints, type BasePoint, type Cluster } from "@/lib/mapCluster";
import { yearColor, yearOf } from "@/lib/mapYears";
import { searchPlaces, placeContext, placeSourceLabel, GeoResult } from "@/lib/geocode";

export interface MapMarker {
  id: number;
  latitude: number;
  longitude: number;
  title: string;
  thumbnail: string;
  image_url?: string;
  width?: number;
  height?: number;
  camera: string;
  camera_make?: string;
  lens_model?: string;
  focal_length?: string;
  aperture?: string;
  shutter_speed?: string;
  iso?: string;
  shoot_time?: string;
  location?: string;
}

/** 标记的强调等级：选中 > 悬停 > 常态 */
type Emphasis = "active" | "hover" | "none";

/** 一个可渲染标记（可能是若干同坐标分组按当前 zoom 合并出来的簇） */
type RegisteredMarker = {
  marker: Marker;
  color: string;
  count: number;
  names: string[];
  emphasis: Emphasis;
};

export interface FocusRequest {
  name: string;
  seq: number;
}

/** 弹窗内容是拼 HTML 字符串的，标题来自 EXIF/用户编辑，必须转义 */
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] as string);

/**
 * 相机原始文件名：只有字母数字下划线连字符（没有空格、没有中日韩）且含 4 位以上连续数字。
 * 命中就当它没有标题 —— 同一地点三行都显示 `_DSF20` 前缀是零信息量的。
 */
const isRawCameraName = (t: string) => !/[\s\u3400-\u9fff]/.test(t) && /\d{4}/.test(t);

/** 行标签回落顺序：有意义的 title → 拍摄日期 → 第 N 张 */
const rowLabel = (m: MapMarker, i: number) => {
  const t = m.title?.trim();
  if (t && !isRawCameraName(t)) return t;
  return m.shoot_time ? m.shoot_time.slice(0, 10) : `第 ${i + 1} 张`;
};

const formatCoord = (lat: number, lng: number) =>
  `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? "N" : "S"} · ${Math.abs(lng).toFixed(2)}°${lng >= 0 ? "E" : "W"}`;

const formatExifLine = (m: MapMarker) =>
  [m.camera, m.focal_length, m.aperture]
    .map((s) => (s || "").trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(" · ");

const formatDateSpan = (photos: MapMarker[]) => {
  const dates = photos
    .map((p) => (p.shoot_time || "").slice(0, 7))
    .filter(Boolean)
    .sort();
  if (!dates.length) return "";
  const first = dates[0];
  const last = dates[dates.length - 1];
  if (first === last) return first.replace("-", ".");
  const y1 = first.slice(0, 4);
  const y2 = last.slice(0, 4);
  return y1 === y2 ? `${first.replace("-", ".")} – ${last.slice(5)}` : `${y1} — ${y2}`;
};

interface JourneyStop {
  name: string;
  lat: number;
  lng: number;
  date: string;
  count: number;
  cover: MapMarker;
  cumulativeKm: number;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** 按拍摄时间顺序生成旅程站点（连续同城或 15km 内相邻点合并为一站，保留跨城折返轨迹） */
function buildJourneyStops(markers: MapMarker[]): JourneyStop[] {
  const sorted = [...markers].sort((a, b) => {
    const ta = a.shoot_time || "";
    const tb = b.shoot_time || "";
    if (ta && tb && ta !== tb) return ta.localeCompare(tb);
    if (ta && !tb) return -1;
    if (!ta && tb) return 1;
    return a.id - b.id;
  });

  const stops: JourneyStop[] = [];
  for (const m of sorted) {
    const loc = (m.location || "").trim() || formatCoord(m.latitude, m.longitude);
    const prev = stops[stops.length - 1];
    if (
      prev &&
      (prev.name === loc || haversineKm(prev.lat, prev.lng, m.latitude, m.longitude) < 15)
    ) {
      const nextCount = prev.count + 1;
      prev.lat = (prev.lat * prev.count + m.latitude) / nextCount;
      prev.lng = (prev.lng * prev.count + m.longitude) / nextCount;
      prev.count = nextCount;
      continue;
    }
    const km = prev ? prev.cumulativeKm + haversineKm(prev.lat, prev.lng, m.latitude, m.longitude) : 0;
    stops.push({
      name: loc,
      lat: m.latitude,
      lng: m.longitude,
      date: m.shoot_time ? m.shoot_time.slice(0, 10) : "",
      count: 1,
      cover: m,
      cumulativeKm: Math.round(km),
    });
  }
  return stops;
}

/** 生成两点之间的柔和二次贝塞尔航线弧点（用于地图轨迹可视化） */
function curvedArcPoints(
  a: [number, number],
  b: [number, number],
  segments = 28
): [number, number][] {
  const [lat1, lng1] = a;
  const [lat2, lng2] = b;
  const dLat = lat2 - lat1;
  const dLng = lng2 - lng1;
  const dist = Math.hypot(dLat, dLng);
  if (dist < 0.01) return [a, b];
  // 垂直方向抬起弧度（向北微拱，视觉最像航线图）
  const bulge = Math.min(dist * 0.22, 6.5);
  let nx = -dLng / dist;
  let ny = dLat / dist;
  if (nx < 0) {
    nx = -nx;
    ny = -ny;
  }
  const cLat = (lat1 + lat2) / 2 + nx * bulge;
  const cLng = (lng1 + lng2) / 2 + ny * bulge;
  const pts: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const u = 1 - t;
    pts.push([
      u * u * lat1 + 2 * u * t * cLat + t * t * lat2,
      u * u * lng1 + 2 * u * t * cLng + t * t * lng2,
    ]);
  }
  return pts;
}

export default function MapClient({
  markers,
  center,
  activeLocation,
  hoveredLocation,
  focusRequest,
  keyboardEnabled = true,
  onSelectLocation,
  journeyOpen = false,
  onJourneyOpenChange,
}: {
  markers: MapMarker[];
  center: [number, number];
  activeLocation?: string | null;
  hoveredLocation?: string | null;
  focusRequest?: FocusRequest | null;
  /** 灯箱等有全屏键盘监听的浮层打开时置 false，避免方向键同时平移地图 */
  keyboardEnabled?: boolean;
  /** 地图只会传 null（点跨地点聚合体时清除选中）；传地点名 = 选中该地点，由列表侧驱动 */
  onSelectLocation?: (location: string | null) => void;
  /** 是否开启时间轨迹回放 */
  journeyOpen?: boolean;
  onJourneyOpenChange?: (open: boolean) => void;
}) {
  const mapRef = useRef<any>(null);
  const LRef = useRef<typeof import("leaflet") | null>(null);
  // 地点名 -> 该地点当前可见的标记（跨地点的簇会同时登记在它包含的每个地点名下）
  const markersByName = useRef<Map<string, RegisteredMarker[]>>(new Map());
  // 地点名 -> 该地点所有照片的加权中心，flyTo 用它，避免受聚合形态影响
  const centroidByName = useRef<Map<string, [number, number]>>(new Map());
  // 当前底图的坐标基准。数据侧永远是 WGS-84，只有落到图上这一刻才按基准投出去
  const datumRef = useRef<Datum>("wgs84");
  const activeRef = useRef<string | null>(null);
  const hoverRef = useRef<string | null>(null);
  // onSelectLocation 每次渲染同步，避免标记回调拿到旧闭包
  const selectRef = useRef(onSelectLocation);
  useEffect(() => {
    selectRef.current = onSelectLocation;
  });
  const keyboardRef = useRef(keyboardEnabled);
  // Leaflet 的 Keyboard 处理器同时吃 方向键 与 +/-，浮层打开期间要让给它
  const applyKeyboard = useCallback(() => {
    const map = mapRef.current;
    if (!map?.keyboard) return;
    if (keyboardRef.current) map.keyboard.enable();
    else map.keyboard.disable();
  }, []);
  useEffect(() => {
    keyboardRef.current = keyboardEnabled;
    applyKeyboard();
  }, [keyboardEnabled, applyKeyboard]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  // 缩放按钮的可用区间随底图变（高德 18、OSM 19），所以 zoom 变化时一并重取上下限
  const [zoomInfo, setZoomInfo] = useState({ z: 0, min: 0, max: 0 });
  const markerScaleRef = useRef(1.0);
  const clusterRadiusRef = useRef(60);
  const journeyLayerRef = useRef<any>(null);
  const [datumTick, setDatumTick] = useState(0);

  const journeyStops = useMemo(() => buildJourneyStops(markers), [markers]);
  const [journeyState, setJourneyState] = useState<{
    index: number;
    playing: boolean;
  }>({ index: 0, playing: true });
  const journeyIdx =
    journeyStops.length > 0 ? Math.min(journeyState.index, journeyStops.length - 1) : 0;
  const journeyPlaying = journeyOpen && journeyState.playing;

  // 自动前进定时器（关闭时在清理/再次打开由按钮控制状态，避免 effect 内同步 setState）
  useEffect(() => {
    if (!journeyOpen || !journeyPlaying || journeyStops.length < 2) return;
    if (journeyIdx >= journeyStops.length - 1) return;
    const timer = window.setTimeout(() => {
      setJourneyState((s) => {
        const next = Math.min(journeyStops.length - 1, s.index + 1);
        return { index: next, playing: next < journeyStops.length - 1 };
      });
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [journeyOpen, journeyPlaying, journeyIdx, journeyStops.length]);

  // 绘制弧线轨迹 + 飞行到当前站点
  useEffect(() => {
    const map = mapRef.current;
    const L = LRef.current;
    if (journeyLayerRef.current && map) {
      map.removeLayer(journeyLayerRef.current);
      journeyLayerRef.current = null;
    }
    if (!journeyOpen || !map || !L || journeyStops.length < 2) return;

    const group = L.layerGroup().addTo(map);
    journeyLayerRef.current = group;

    const projected = journeyStops.map((s) => fromWgs(s.lat, s.lng, datumRef.current));

    // 全程虚线底轨
    for (let i = 0; i < projected.length - 1; i++) {
      const arc = curvedArcPoints(projected[i], projected[i + 1]);
      L.polyline(arc, {
        color: "#141414",
        weight: 1.5,
        opacity: 0.28,
        dashArray: "4 6",
        interactive: false,
      }).addTo(group);
    }

    // 已走过路段：朱砂实线弧线
    for (let i = 0; i < journeyIdx; i++) {
      const arc = curvedArcPoints(projected[i], projected[i + 1]);
      L.polyline(arc, {
        color: "#d3542e",
        weight: 2.6,
        opacity: 0.9,
        interactive: false,
      }).addTo(group);
    }

    // 当前站点光晕信标
    const curPt = projected[journeyIdx];
    if (curPt) {
      L.circleMarker(curPt, {
        radius: 13,
        color: "#d3542e",
        weight: 2,
        fillColor: "#d3542e",
        fillOpacity: 0.18,
        interactive: false,
      }).addTo(group);
      L.circleMarker(curPt, {
        radius: 5.5,
        color: "#ffffff",
        weight: 2,
        fillColor: "#d3542e",
        fillOpacity: 1,
        interactive: false,
      }).addTo(group);

      const targetZoom = Math.min(Math.max(map.getZoom(), 6), 10);
      map.flyTo(curPt, targetZoom, { duration: 1.15 });
    }

    return () => {
      if (journeyLayerRef.current && mapRef.current) {
        mapRef.current.removeLayer(journeyLayerRef.current);
        journeyLayerRef.current = null;
      }
    };
  }, [journeyOpen, journeyIdx, journeyStops, datumTick]);

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /**
   * 标记外观。尺寸跟随站点配置的 map_marker_scale（默认 1.0）按比例缩放，
   * 选中/悬停只是把圆点放大、描边加粗并叠一圈光晕。
   */
  const iconSpec = (
    color: string,
    count: number,
    emphasis: Emphasis
  ): { className: string; html: string; iconSize: [number, number]; iconAnchor: [number, number] } => {
    const scale = markerScaleRef.current;
    const grown = emphasis !== "none";
    const base = count >= 100 ? 26 : count > 1 ? 22 : 12;
    const extra = emphasis === "active" ? 8 : emphasis === "hover" ? 4 : 0;
    const size = Math.max(8, Math.round((base + extra) * scale));
    const fontSize = Math.max(9, Math.round((grown ? 13 : count >= 100 ? 10 : 11) * scale));
    const ring = "#f8faf8";
    const border = grown ? 3 : 2;
    const halo =
      emphasis === "active" ? ",0 0 0 4px rgba(20,20,20,0.22)" : emphasis === "hover" ? ",0 0 0 3px rgba(20,20,20,0.12)" : "";
    const html =
      count > 1
        ? `<div style="width:${size}px;height:${size}px;background:${color};color:#fff;border-radius:50%;border:${border}px solid ${ring};box-shadow:0 2px 4px rgba(0,0,0,0.25)${halo};cursor:pointer;display:flex;align-items:center;justify-content:center;font-family:'JetBrains Mono',monospace;font-size:${fontSize}px;font-weight:700;">${count}</div>`
        : `<div style="width:${size}px;height:${size}px;background:${color};border-radius:50%;border:${border}px solid ${ring};box-shadow:0 2px 4px rgba(0,0,0,0.2)${halo};cursor:pointer;"></div>`;
    return { className: "custom-marker", html, iconSize: [size, size], iconAnchor: [size / 2, size / 2] };
  };

  // 只改 icon 与层级，不重建标记；重复调用时按已记录的状态跳过无变化的标记
  const applyEmphasis = useCallback(() => {
    const L = LRef.current;
    if (!L) return;
    const seen = new Set<RegisteredMarker>();
    markersByName.current.forEach((group) => {
      group.forEach((entry) => {
        if (seen.has(entry)) return;
        seen.add(entry);
        // 跨地点的簇只要包含目标地点就给反馈；它本身不会被「选中」，见点击规则
        const hit = (name: string | null) => (name ? entry.names.includes(name) : false);
        const state: Emphasis = hit(activeRef.current) ? "active" : hit(hoverRef.current) ? "hover" : "none";
        if (entry.emphasis !== state) {
          entry.emphasis = state;
          entry.marker.setIcon(L.divIcon(iconSpec(entry.color, entry.count, state)));
        }
        entry.marker.setZIndexOffset(state === "active" ? 1000 : state === "hover" ? 600 : 0);
      });
    });
  }, []);

  useEffect(() => {
    activeRef.current = activeLocation ?? null;
    applyEmphasis();
  }, [activeLocation, applyEmphasis]);

  useEffect(() => {
    hoverRef.current = hoveredLocation ?? null;
    applyEmphasis();
  }, [hoveredLocation, applyEmphasis]);

  // 列表点击 -> 地图飞过去（seq 变化即重新触发，重复点同一项也有效）
  useEffect(() => {
    if (!focusRequest) return;
    const map = mapRef.current;
    const at = centroidByName.current.get(focusRequest.name);
    if (!map || !at) return;
    map.flyTo(fromWgs(at[0], at[1], datumRef.current), Math.max(map.getZoom(), 9), { duration: 0.9 });
  }, [focusRequest]);

  const searchAbort = useRef<AbortController | null>(null);

  const handleSearch = (q: string) => {
    setQuery(q);
    setShowResults(true);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (searchAbort.current) searchAbort.current.abort();
    if (!q.trim()) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    searchTimer.current = setTimeout(async () => {
      const ac = new AbortController();
      searchAbort.current = ac;
      try {
        const hits = await searchPlaces(q.trim(), ac.signal);
        if (!ac.signal.aborted) setResults(hits);
      } catch (err) {
        if ((err as Error)?.name !== "AbortError" && !ac.signal.aborted) setResults([]);
      } finally {
        if (!ac.signal.aborted) setSearching(false);
      }
    }, 320);
  };

  const jumpTo = (r: GeoResult) => {
    const map = mapRef.current;
    if (!map) return;
    // 搜索结果是 WGS-84，落点要按底图基准投；弹窗里那行数字仍给真实坐标
    const at = fromWgs(r.latitude, r.longitude, datumRef.current);
    map.flyTo(at, r.zoom ?? 12, { duration: 1.1 });
    setResults([]);
    setShowResults(false);
    setQuery(r.name);

    // 临时搜索标记（薄荷色），与其他摄影标记区分
    const L = (window as any).L;
    if (map._searchMarker) map.removeLayer(map._searchMarker);
    const icon = L.divIcon({
      className: "custom-marker",
      html: `<div style="width:20px;height:20px;background:#2b2b2b;border-radius:50%;border:3px solid #141414;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });
    const label = placeContext(r);
    map._searchMarker = L.marker(at, { icon }).addTo(map);
    // 与摄影标记的 popup 同一套 .mp 外壳与 maxWidth，两种弹窗风格不能一个定制一个没动
    map._searchMarker
      .bindPopup(
        `<div class="mp mp--search"><div class="mp-head">
            <div class="mp-title">${esc(r.name)}</div>
            <div class="mp-coord">${formatCoord(r.latitude, r.longitude)}</div>
            ${label ? `<div class="mp-sub">${esc(label)}</div>` : ""}
          </div></div>`,
        { maxWidth: 300 }
      )
      .openPopup();
  };

  useEffect(() => {
    let map: any;
    let disposed = false;
    let container: HTMLElement | null = null;
    const closeOnEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") mapRef.current?.closePopup();
    };
    import("leaflet").then(async ({ default: L }) => {
      const mapContainer = document.getElementById("leaflet-map");
      // StrictMode 会先跑一次 cleanup 再跑第二次 effect，而首次的 map 是异步建的：
      // 没有 disposed 就会留下一个「卸载时无人可拆」的地图，之后 _leaflet_id 挡住所有重建
      if (disposed || !mapContainer || (mapContainer as any)._leaflet_id) return;

      // 拿不到配置就按默认建图：底图照样出图，不该因此整张地图打不开
      const mapConfig = await fetchMapConfig().catch(() => DEFAULT_MAP_CONFIG);
      if (disposed) return;

      const rawScale = Number.parseFloat(mapConfig.map_marker_scale);
      markerScaleRef.current = Number.isFinite(rawScale)
        ? Math.min(1.6, Math.max(0.6, rawScale))
        : 1.0;
      const rawRadius = Number.parseInt(mapConfig.map_cluster_radius, 10);
      clusterRadiusRef.current = Number.isFinite(rawRadius)
        ? Math.min(140, Math.max(0, rawRadius))
        : 60;

      map = L.map("leaflet-map", {
        zoomControl: false,
        minZoom: 2,
        worldCopyJump: true,
        maxBounds: [
          [-85, -Infinity],
          [85, Infinity],
        ],
        maxBoundsViscosity: 0.9,
      }).setView(
        center,
        markers.length === 1 ? 12 : 5
      );
      mapRef.current = map;
      const syncZoom = () =>
        setZoomInfo({ z: map.getZoom(), min: map.getMinZoom(), max: map.getMaxZoom() });
      syncZoom();
      map.on("zoomend", syncZoom);
      LRef.current = L;
      markersByName.current = new Map();
      /**
       * 切到高德系底图时把落点整体投到 GCJ-02，切回来还原：数据侧永远存 WGS-84，
       * 只有画到瓦片上这一步跟着基准走。视图中心也换一次基准，否则切底图会看到
       * 整幅画面平移几百米，用户以为标记跳了位。
       */
      let markersReady = false;
      const applyDatum = (next: Datum) => {
        const prev = datumRef.current;
        datumRef.current = next;
        if (prev === next || !markersReady) return;
        const c = map.getCenter();
        const [wLat, wLng] = toWgs(c.lat, c.lng, prev);
        map.setView(fromWgs(wLat, wLng, next), map.getZoom(), { animate: false });
        render();
        setDatumTick((t) => t + 1);
      };
      attachLayerSwitcher(
        map,
        L,
        resolveLayerIndex(mapConfig.default_map_layer, mapConfig),
        mapConfig,
        applyDatum
      );

      const bounds: [number, number][] = [];

      // Group markers by coordinate (rounded to 4 decimals)
      const groups = new Map<string, MapMarker[]>();
      markers.forEach((m) => {
        const key = `${m.latitude.toFixed(4)},${m.longitude.toFixed(4)}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(m);
      });

      // 基础点：按坐标分组的结果，是聚合的最小单位
      const basePoints: BasePoint<MapMarker>[] = [];
      const centroid = new Map<string, { lat: number; lng: number; n: number }>();
      groups.forEach((group) => {
        const lat = group[0].latitude;
        const lng = group[0].longitude;
        bounds.push(fromWgs(lat, lng, datumRef.current));

        // 取组内最新拍摄年份作为标记颜色
        let year: number | null = null;
        group.forEach((m) => {
          const y = yearOf(m.shoot_time);
          if (y !== null && (year === null || y > year)) year = y;
        });
        const name = group[0].location ?? null;
        basePoints.push({
          lat,
          lng,
          count: group.length,
          color: year !== null ? yearColor(year) : "#141414",
          name,
          photos: group,
        });

        if (name) {
          const acc = centroid.get(name) ?? { lat: 0, lng: 0, n: 0 };
          acc.lat += lat * group.length;
          acc.lng += lng * group.length;
          acc.n += group.length;
          centroid.set(name, acc);
        }
      });
      centroidByName.current = new Map(
        Array.from(centroid, ([name, c]) => [name, [c.lat / c.n, c.lng / c.n]] as [string, [number, number]])
      );

      const popupClusters = new WeakMap<object, Cluster<MapMarker>>();

      const clusterHasSpread = (c: Cluster<MapMarker>) => {
        if (c.photos.length <= 1) return false;
        let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
        for (const p of c.photos) {
          if (p.latitude < minLat) minLat = p.latitude;
          if (p.latitude > maxLat) maxLat = p.latitude;
          if (p.longitude < minLng) minLng = p.longitude;
          if (p.longitude > maxLng) maxLng = p.longitude;
        }
        return maxLat - minLat > 0.0005 || maxLng - minLng > 0.0005;
      };

      const dominantName = (c: Cluster<MapMarker>) => {
        if (c.names.length <= 1) return c.names[0] ?? "未标注地点";
        const counts = new Map<string, number>();
        for (const p of c.photos) {
          const n = p.location?.trim();
          if (n) counts.set(n, (counts.get(n) || 0) + 1);
        }
        const top = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? c.names[0];
        return `${top} 等 ${c.names.length} 处`;
      };

      const popupHtml = (c: Cluster<MapMarker>) => {
        // 弹窗里报 GPS 原始坐标，不跟着底图基准走：换张底图不该改变一个地点的经纬度
        const n = c.photos.length || 1;
        const wLat = c.photos.reduce((s, p) => s + p.latitude, 0) / n;
        const wLng = c.photos.reduce((s, p) => s + p.longitude, 0) / n;
        const locName = dominantName(c);
        const coordStr = formatCoord(wLat, wLng);

        // 单张照片：按原图宽高比自适应画框（横图 / 超宽银幕 / 方图 / 竖图各得其所，避免过度裁切）
        if (c.photos.length === 1) {
          const m = c.photos[0];
          const label = rowLabel(m, 0);
          const dateStr = m.shoot_time ? m.shoot_time.slice(0, 10) : "";
          const dateBadge = dateStr && label !== dateStr ? dateStr.replace(/-/g, ".") : "";
          const exif = formatExifLine(m);
          const rawRatio = m.width && m.height && m.height > 0 ? m.width / m.height : 1.5;
          const clampedRatio = Math.max(0.66, Math.min(2.35, rawRatio));
          const shapeClass =
            rawRatio < 0.9
              ? " mp--portrait"
              : rawRatio < 1.08
                ? " mp--square"
                : rawRatio >= 1.85
                  ? " mp--cinema"
                  : "";
          return `<div class="mp mp--single${shapeClass}">
            <div class="mp-head">
              <div class="mp-head-row">
                <span class="mp-title">${esc(locName)}</span>
              </div>
              <div class="mp-coord">${coordStr}</div>
            </div>
            <a class="mp-hero" href="/photo/${m.id}">
              <div class="mp-hero-frame" style="aspect-ratio:${clampedRatio.toFixed(4)}">
                <img class="mp-hero-img" src="${esc(m.thumbnail)}" alt="${esc(label)}" loading="lazy" />
              </div>
              <div class="mp-hero-meta">
                <div class="mp-hero-text">
                  <div class="mp-hero-title">${esc(label)}</div>
                  ${
                    dateBadge || exif
                      ? `<div class="mp-hero-exif">${
                          dateBadge ? `<span class="mp-hero-date">${esc(dateBadge)}</span>` : ""
                        }${exif ? `<span class="mp-hero-spec">${esc(exif)}</span>` : ""}</div>`
                      : ""
                  }
                </div>
                <span class="mp-arrow" aria-hidden="true">↗</span>
              </div>
            </a>
          </div>`;
        }

        // 多张照片：摄影接触表网格（2 张时按竖图/横图自适应双列，3 张及以上 3 列方格矩阵）
        const isPair = c.photos.length === 2;
        const pairAllPortrait =
          isPair &&
          c.photos.every((p) => Boolean(p.width && p.height && p.width / p.height < 0.92));
        const tiles = c.photos
          .map((m, i) => {
            const label = rowLabel(m, i);
            const tileMod = isPair ? (pairAllPortrait ? " mp-tile--tall" : " mp-tile--wide") : "";
            return `<a class="mp-tile${tileMod}" href="/photo/${m.id}" title="${esc(label)}">
              <img class="mp-tile-img" src="${esc(m.thumbnail)}" alt="${esc(label)}" loading="lazy" />
              <span class="mp-tile-cap">${esc(label)}</span>
            </a>`;
          })
          .join("");
        const span = formatDateSpan(c.photos);
        const canExpand = clusterHasSpread(c);
        const galleryHref = c.names.length === 1 && c.names[0]
          ? `/gallery?location=${encodeURIComponent(c.names[0])}`
          : "";

        return `<div class="mp mp--grid">
          <div class="mp-head">
            <div class="mp-head-row">
              <span class="mp-title">${esc(locName)}</span>
              <span class="mp-count">${c.count} 张</span>
            </div>
            <div class="mp-coord">${coordStr}</div>
          </div>
          <div class="mp-body">
            <div class="mp-list mp-grid${isPair ? " mp-grid--pair" : ""}" tabindex="0" role="region" aria-label="该地点的照片网格">${tiles}</div>
            ${c.photos.length > 9 ? `<div class="mp-fade" aria-hidden="true"></div>` : ""}
          </div>
          <div class="mp-foot">
            <span class="mp-span">${esc(span)}</span>
            <div class="mp-actions">
              ${canExpand ? `<button type="button" class="mp-zoom" data-mp-zoom="1">展开</button>` : ""}
              ${galleryHref ? `<a class="mp-all" href="${galleryHref}">全部 ${c.count} 张 ↗</a>` : ""}
            </div>
          </div>
        </div>`;
      };

      /**
       * 按当前 zoom 重画标记。
       * 无论单地点还是跨地点聚合簇，点击一律直接弹出照片画册（免去反复点开再点开）；
       * 若簇内包含多个分散坐标，弹窗底栏提供「展开」按钮按需放大拆分。
       */
      const renderedByKey = new Map<string, RegisteredMarker>();

      const clusterKey = (c: Cluster<MapMarker>) =>
        c.photos
          .map((p) => p.id)
          .sort((a, b) => a - b)
          .join(",");

      const render = () => {
        const zoom = map.getZoom();
        // 聚合按屏幕距离合并，喂给它的必须是当前基准下的落点，否则在高德图上簇会错开
        const plotted = basePoints.map((p) => {
          const [la, ln] = fromWgs(p.lat, p.lng, datumRef.current);
          return { ...p, lat: la, lng: ln };
        });
        const clusters = clusterBasePoints(
          (la, ln, z) => map.project([la, ln], z),
          plotted,
          zoom,
          clusterRadiusRef.current
        );

        const nextByKey = new Map<string, RegisteredMarker>();
        const nextByName = new Map<string, RegisteredMarker[]>();

        clusters.forEach((c) => {
          const key = clusterKey(c);
          const reused = renderedByKey.get(key);
          let entry: RegisteredMarker;

          if (reused) {
            // 簇成员未变化时复用原 Marker：缩放或切换坐标系时已打开的弹出框保持不关闭、不闪烁
            reused.marker.setLatLng([c.lat, c.lng]);
            const popup = reused.marker.getPopup();
            if (popup) popupClusters.set(popup, c);
            entry = reused;
          } else {
            const marker = L.marker([c.lat, c.lng], {
              icon: L.divIcon(iconSpec(c.color, c.count, "none")),
            }).addTo(map);
            // 点开弹窗后再点一次关，浏览器算 dblclick，地图于是缩放一级。Leaflet 在
            // _fireDOMEvent 里见到 originalEvent._stopped 就不再往地图冒，doubleClickZoom
            // 收不到事件；弹窗容器 Leaflet 自己已经挡过 dblclick，只有 marker 没挡。
            marker.on("dblclick", L.DomEvent.stopPropagation);

            // 不传 maxHeight：Leaflet 一旦启用它就会给内容加 .leaflet-popup-scrolled 的第二层滚动，
            // 与内层 .mp-list 叠成两层两条滚动条。
            // 顶部留 64px：搜索浮层盖在地图上方，弹窗右上角的 ✕ 会落到它下面 ——
            // 靠 autoPan 把弹窗整体推离顶部。
            marker.bindPopup(popupHtml(c), {
              maxWidth: 340,
              autoPanPaddingTopLeft: [16, 64],
              autoPanPaddingBottomRight: [16, 16],
            });
            const popup = marker.getPopup();
            if (popup) popupClusters.set(popup, c);
            entry = { marker, color: c.color, count: c.count, names: c.names, emphasis: "none" };
          }

          nextByKey.set(key, entry);
          c.names.forEach((n) => {
            const list = nextByName.get(n);
            if (list) list.push(entry);
            else nextByName.set(n, [entry]);
          });
        });

        // 仅移除已被合并或拆分的旧标记
        renderedByKey.forEach((entry, key) => {
          if (!nextByKey.has(key)) {
            map.removeLayer(entry.marker);
          }
        });
        renderedByKey.clear();
        nextByKey.forEach((entry, key) => renderedByKey.set(key, entry));
        markersByName.current = nextByName;

        applyEmphasis();
      };

      map.on("zoomend", render);

      /*
       * 底部渐隐与「展开」放大按钮：成对挂在 popupopen / popupclose 上，防止监听器泄漏。
       */
      let fade: { root: HTMLElement; list: HTMLElement } | null = null;
      let zoomCleanup: (() => void) | null = null;
      const syncFade = () => {
        if (!fade) return;
        const atBottom = fade.list.scrollTop + fade.list.clientHeight >= fade.list.scrollHeight - 1;
        fade.root.dataset.atBottom = String(atBottom);
      };
      map.on("popupopen", (e: { popup: { getElement(): HTMLElement | null } }) => {
        const root = e.popup.getElement()?.querySelector<HTMLElement>(".mp");
        const list = root?.querySelector<HTMLElement>(".mp-list");
        if (root && list) {
          fade = { root, list };
          list.addEventListener("scroll", syncFade);
          syncFade();
        }
        const zoomBtn = root?.querySelector<HTMLButtonElement>("[data-mp-zoom]");
        const cluster = popupClusters.get(e.popup);
        if (zoomBtn && cluster) {
          const onExpand = () => {
            map.closePopup();
            selectRef.current?.(null);
            const b = L.latLngBounds(
              cluster.photos.map(
                (p) => fromWgs(p.latitude, p.longitude, datumRef.current) as [number, number]
              )
            );
            const curZoom = map.getZoom();
            const fit = map.getBoundsZoom(b);
            const target = Math.min(curZoom + 3, map.getMaxZoom(), Math.max(curZoom + 1, fit));
            map.flyTo(b.getCenter(), target, { duration: 0.8 });
          };
          zoomBtn.addEventListener("click", onExpand);
          zoomCleanup = () => zoomBtn.removeEventListener("click", onExpand);
        }
      });
      map.on("popupclose", () => {
        fade?.list.removeEventListener("scroll", syncFade);
        fade = null;
        zoomCleanup?.();
        zoomCleanup = null;
      });

      // Leaflet 的 ESC 只在焦点落在地图容器/代理元素上才生效，而点完标记焦点停在 marker
      // 的 div 上，弹窗因此关不掉。补一个容器级 keydown；没开弹窗时 closePopup() 是空操作。
      const mapEl: HTMLElement = map.getContainer();
      container = mapEl;
      mapEl.addEventListener("keydown", closeOnEsc);

      // 地图建好后补一次键盘设置（键盘默认开着，而浮层可能已经先打开了）
      applyKeyboard();

      if (bounds.length > 1) map.fitBounds(bounds, { padding: [50, 50] });

      // 建完立刻按最终 zoom 画一次（fitBounds 之后再由 zoomend 重算）
      render();
      markersReady = true;

      let resizeObserver: ResizeObserver | null = null;
      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => {
          map?.invalidateSize({ pan: false });
        });
        resizeObserver.observe(mapEl);
      }

      // Ensure correct sizing after mount (mobile layouts, late CSS, etc.)
      setTimeout(() => {
        if (map) map.invalidateSize({ pan: false });
      }, 300);

      (mapEl as HTMLElement & { __ro?: ResizeObserver | null }).__ro = resizeObserver;
    });

    return () => {
      disposed = true;
      // 容器 div 是 React 的，map.remove() 不会带走挂在它上面的监听器；
      // 年份筛选会让这个 effect 整个重跑一遍，不摘就是一次筛选叠一个 handler
      container?.removeEventListener("keydown", closeOnEsc);
      const ro = (container as (HTMLElement & { __ro?: ResizeObserver | null }) | null)?.__ro;
      ro?.disconnect();
      if (map) map.remove();
      else if (mapRef.current) mapRef.current.remove();
      if (mapRef.current) mapRef.current = null;
      LRef.current = null;
      markersByName.current.clear();
    };
  }, [markers, center, applyEmphasis, applyKeyboard]);

  return (
    /* isolate：Leaflet 给 .leaflet-top/.leaflet-bottom 的 z-index 是 1000，容器不自成层叠
       上下文就会盖掉 sticky z-50 的导航栏；图层选择器的遮罩是 append 到 body 的，不受这里影响 */
    <div className="relative isolate w-full h-full">
      <div id="leaflet-map" className="w-full h-full" />
      {/* Leaflet 自带的 +/- 是裸字形配浏览器默认按钮底，和站内其它 HeroUI 控件两套风格；
          关掉 zoomControl，用两个 Button 叠在同一个位置，到上下限就置灰 */}
      <div className="absolute left-3 top-3 z-[600] flex flex-col gap-1">
        <Button
          aria-label="放大"
          size="sm"
          variant="secondary"
          isIconOnly
          className="max-lg:h-11 max-lg:w-11 shadow-lg"
          isDisabled={zoomInfo.z >= zoomInfo.max}
          onPress={() => mapRef.current?.zoomIn()}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
        </Button>
        <Button
          aria-label="缩小"
          size="sm"
          variant="secondary"
          isIconOnly
          className="max-lg:h-11 max-lg:w-11 shadow-lg"
          isDisabled={zoomInfo.z <= zoomInfo.min}
          onPress={() => mapRef.current?.zoomOut()}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>remove</span>
        </Button>
      </div>
      {/*
        地名搜索框。<768px 改成通栏：左边缘让到缩放按钮右缘（12+44=56px）之后，再留 12px。
        768px 起恢复居中 —— 那一档底图切换器在右上角，通栏会和它叠在一起。
      */}
      <div className="absolute top-3 left-[68px] right-3 z-[600] md:left-1/2 md:right-auto md:w-72 md:max-w-[80%] md:-translate-x-1/2">
        <SearchField
          fullWidth
          value={query}
          onChange={(v) => {
            handleSearch(v);
            setShowResults(true);
          }}
        >
          {/* 移动端它是画面上唯一显眼的入口控件，压给一点存在感：实底 + 描边 + 44px 命中高度。
              只用 max-lg: 加，桌面端保持原样（这次改动要求桌面逐像素不变） */}
          <SearchField.Group className="max-lg:h-11 max-lg:bg-surface max-lg:ring-1 max-lg:ring-primary/15">
            <SearchField.SearchIcon className="max-lg:text-outline" />
            <SearchField.Input
              className="min-w-0"
              placeholder="搜索地点或经纬度…"
              onFocus={() => setShowResults(true)}
              onBlur={() => setTimeout(() => setShowResults(false), 200)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && results.length > 0) jumpTo(results[0]);
              }}
            />
            <SearchField.ClearButton
              onPress={() => {
                setQuery("");
                setResults([]);
                setShowResults(false);
              }}
            />
          </SearchField.Group>
        </SearchField>
        {showResults && (
          <div className="absolute top-full left-0 right-0 mt-1 max-h-72 overflow-y-auto bg-surface/95 backdrop-blur border border-border-subtle shadow-lg rounded-md z-[700]">
            {searching ? (
              <div className="px-4 py-3 text-metadata-sm text-outline flex items-center gap-2">
                <Spinner size="sm" /> 搜索中...
              </div>
            ) : results.length === 0 ? (
              query.trim() && (
                <div className="px-4 py-3 text-metadata-sm text-outline">
                  没有找到相关地点，也可直接粘贴经纬度
                </div>
              )
            ) : (
              results.map((r, i) => {
                const srcTag = placeSourceLabel(r.source);
                const ctx = placeContext(r);
                return (
                  <button
                    key={i}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => jumpTo(r)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-mint-accent/30 transition-colors border-b border-border-subtle last:border-0 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-body-md text-on-surface leading-tight">{r.name}</span>
                      {srcTag && (
                        <span className="shrink-0 rounded bg-primary/8 px-1.5 py-0.5 font-mono text-[10px] text-outline">
                          {srcTag}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-metadata-sm text-outline" style={{ fontFamily: "'JetBrains Mono', 'Noto Serif SC', monospace" }}>
                      {ctx}
                      <span className={ctx ? "ml-2 opacity-75" : "opacity-75"}>
                        {r.latitude.toFixed(3)}, {r.longitude.toFixed(3)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* 时间轨迹回放悬浮 HUD */}
      {journeyOpen && journeyStops.length >= 2 && (() => {
        const stop = journeyStops[journeyIdx];
        const pct = ((journeyIdx + 1) / journeyStops.length) * 100;
        const atEnd = journeyIdx >= journeyStops.length - 1;
        return (
          <div className="absolute bottom-16 left-3 right-3 z-[640] mx-auto max-w-[440px] rounded-2xl border border-primary/14 bg-surface/94 p-2.5 shadow-[0_18px_44px_-10px_rgba(20,20,20,0.24)] backdrop-blur-xl md:bottom-4 md:left-1/2 md:right-auto md:w-[430px] md:-translate-x-1/2">
            <div className="flex items-center gap-3">
              <Link
                href={`/photo/${stop.cover.id}`}
                className="relative h-14 w-[74px] shrink-0 overflow-hidden rounded-xl border border-primary/10 bg-surface-container"
              >
                <img
                  src={stop.cover.thumbnail}
                  alt={stop.name}
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                />
                <span className="absolute bottom-1 right-1 rounded bg-primary/80 px-1 py-0.5 font-mono text-[9px] leading-none text-white">
                  {stop.count}
                </span>
              </Link>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-xs font-medium text-primary">{stop.name}</span>
                  <span className="shrink-0 font-mono text-[10px] tabular-nums text-outline">
                    {String(journeyIdx + 1).padStart(2, "0")} / {String(journeyStops.length).padStart(2, "0")}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 font-mono text-[10.5px] tabular-nums text-on-surface-variant">
                  {stop.date && <span>{stop.date}</span>}
                  {stop.cumulativeKm > 0 && (
                    <>
                      <span className="text-outline/50">·</span>
                      <span>{stop.cumulativeKm.toLocaleString()} km</span>
                    </>
                  )}
                </div>

                {/* 可点击进度轨 */}
                <div className="mt-2 flex items-center gap-1">
                  <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-primary/10">
                    <div
                      className="h-full rounded-full bg-tertiary transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={journeyIdx <= 0}
                  onClick={() =>
                    setJourneyState((s) => ({
                      ...s,
                      index: Math.max(0, journeyIdx - 1),
                      playing: false,
                    }))
                  }
                  aria-label="上一站"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-border-subtle bg-surface text-primary transition-colors hover:bg-primary/5 disabled:opacity-35 cursor-pointer"
                >
                  <span aria-hidden className="material-symbols-outlined text-[15px]">skip_previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (atEnd) {
                      setJourneyState((s) => ({ ...s, index: 0, playing: true }));
                    } else {
                      setJourneyState((s) => ({ ...s, playing: !s.playing }));
                    }
                  }}
                  aria-label={journeyPlaying ? "暂停" : "播放"}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white transition-opacity hover:opacity-90 cursor-pointer"
                >
                  <span aria-hidden className="material-symbols-outlined text-[17px]">
                    {journeyPlaying ? "pause" : atEnd ? "replay" : "play_arrow"}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={atEnd}
                  onClick={() =>
                    setJourneyState((s) => ({
                      ...s,
                      index: Math.min(journeyStops.length - 1, journeyIdx + 1),
                      playing: false,
                    }))
                  }
                  aria-label="下一站"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-border-subtle bg-surface text-primary transition-colors hover:bg-primary/5 disabled:opacity-35 cursor-pointer"
                >
                  <span aria-hidden className="material-symbols-outlined text-[15px]">skip_next</span>
                </button>
                <button
                  type="button"
                  onClick={() => onJourneyOpenChange?.(false)}
                  aria-label="退出轨迹回放"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-outline transition-colors hover:bg-primary/8 hover:text-primary cursor-pointer"
                >
                  <span aria-hidden className="material-symbols-outlined text-[15px]">close</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
