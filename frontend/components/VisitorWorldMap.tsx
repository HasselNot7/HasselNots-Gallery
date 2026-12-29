"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { Map as LeafletMap, Marker as LeafletMarker, TileLayer } from "leaflet";
import { motion } from "motion/react";
import { Button, ScrollShadow, Spinner } from "@heroui/react";
import { DEFAULT_MAP_CONFIG, fetchMapConfig } from "@/lib/map-config";
import { useTheme } from "@/lib/theme";

interface VisitorPoint {
  country: string;
  country_code: string;
  region: string;
  city: string;
  latitude: number;
  longitude: number;
  visits: number;
  visitors: number;
  last_visit: string;
}

interface CountryStat {
  country: string;
  country_code: string;
  visits: number;
  visitors: number;
}

interface VisitorMapResponse {
  summary: {
    total_visits: number;
    unique_visitors: number;
    countries: number;
    cities: number;
  };
  points: VisitorPoint[];
  countries: CountryStat[];
  current: {
    country: string;
    country_code: string;
    city: string;
    latitude: number;
    longitude: number;
  } | null;
}

const DAY_OPTIONS = [
  { value: 0, label: "全部" },
  { value: 30, label: "30 天" },
  { value: 7, label: "7 天" },
] as const;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] as string);

/** 2 位 ISO 国家码转国旗 Emoji（无依赖） */
function countryFlag(code: string): string {
  const cc = (code || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) return "🌐";
  return String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

function relativeTime(iso: string): string {
  if (!iso) return "";
  const ms = Date.now() - Date.parse(iso);
  if (!Number.isFinite(ms) || ms < 0) return "";
  const mins = Math.floor(ms / 60000);
  if (mins < 5) return "刚刚";
  if (mins < 60) return `${mins} 分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  return iso.slice(0, 10);
}

function isRecent24h(iso: string): boolean {
  if (!iso) return false;
  const ms = Date.now() - Date.parse(iso);
  return Number.isFinite(ms) && ms >= 0 && ms < 24 * 3600 * 1000;
}

function pointKey(p: Pick<VisitorPoint, "country_code" | "country" | "city">): string {
  return `${p.country_code}|${p.country}|${p.city}`;
}

const VISITOR_MAP_STYLE = `
  @keyframes visitor-beacon-pulse {
    0% { transform: translate(-50%, -50%) scale(0.85); opacity: 0.58; }
    70% { transform: translate(-50%, -50%) scale(2.4); opacity: 0; }
    100% { transform: translate(-50%, -50%) scale(2.4); opacity: 0; }
  }
  .visitor-beacon {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .visitor-beacon-ring {
    position: absolute;
    left: 50%;
    top: 50%;
    border-radius: 9999px;
    border: 1.5px solid #d3542e;
    animation: visitor-beacon-pulse 2.6s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    pointer-events: none;
  }
  .visitor-beacon-dot {
    border-radius: 9999px;
    background: #d3542e;
    box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.92), 0 4px 12px rgba(211, 84, 46, 0.38);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }
  .visitor-beacon:hover .visitor-beacon-dot,
  .visitor-beacon[data-active="true"] .visitor-beacon-dot {
    transform: scale(1.22);
    box-shadow: 0 0 0 2.5px #141414, 0 6px 18px rgba(211, 84, 46, 0.52);
  }
  .visitor-map-wrap[data-map-theme="dark"] .visitor-beacon-dot {
    box-shadow: 0 0 0 2px rgba(24, 24, 28, 0.92), 0 4px 12px rgba(211, 84, 46, 0.45);
  }
  .visitor-map-wrap[data-map-theme="dark"] .visitor-beacon:hover .visitor-beacon-dot,
  .visitor-map-wrap[data-map-theme="dark"] .visitor-beacon[data-active="true"] .visitor-beacon-dot {
    box-shadow: 0 0 0 2.5px #f1f0ec, 0 6px 18px rgba(211, 84, 46, 0.58);
  }
  .visitor-beacon[data-current="true"] .visitor-beacon-dot {
    background: #141414;
    box-shadow: 0 0 0 2.5px #ffffff, 0 0 0 4.5px #d3542e;
  }
  .visitor-map-wrap[data-map-theme="dark"] .visitor-beacon[data-current="true"] .visitor-beacon-dot {
    background: #f1f0ec;
    box-shadow: 0 0 0 2.5px #18181c, 0 0 0 4.5px #d3542e;
  }
  .visitor-popup .leaflet-popup-content-wrapper {
    border-radius: 12px;
    background: var(--theme-surface, #ffffff);
    color: var(--theme-primary, #141414);
    border: 1px solid var(--theme-border-subtle, rgba(20, 20, 20, 0.1));
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.16);
    padding: 0;
  }
  .visitor-popup .leaflet-popup-content {
    margin: 0;
  }
  .visitor-map-wrap .leaflet-container {
    background: transparent;
  }
  .visitor-popup .leaflet-popup-tip {
    background: var(--theme-surface, #ffffff);
    box-shadow: none;
  }
  html.dark .visitor-popup .leaflet-popup-content-wrapper,
  [data-theme="dark"] .visitor-popup .leaflet-popup-content-wrapper {
    background: #19191d;
    border-color: rgba(255, 255, 255, 0.12);
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
  }
  html.dark .visitor-popup .leaflet-popup-tip,
  [data-theme="dark"] .visitor-popup .leaflet-popup-tip {
    background: #19191d;
  }
  .vp-card {
    padding: 10px 12px;
    min-width: 176px;
    font-family: "JetBrains Mono", "Noto Serif SC", sans-serif;
  }
  .vp-head {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    color: var(--theme-primary, #141414);
  }
  .vp-badge {
    margin-left: auto;
    font-size: 9px;
    padding: 1px 6px;
    border-radius: 999px;
    background: #ffe4db;
    color: #a3321f;
  }
  html.dark .vp-badge,
  [data-theme="dark"] .vp-badge {
    background: rgba(211, 84, 46, 0.24);
    color: #ff9c7e;
  }
  .vp-region {
    margin-top: 2px;
    font-size: 11px;
    color: var(--theme-outline, #737373);
  }
  .vp-stats {
    margin-top: 8px;
    padding-top: 7px;
    border-top: 1px solid var(--theme-border-subtle, #ececec);
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 11px;
    color: var(--theme-on-surface-variant, #262626);
  }
  .vp-stats strong {
    color: var(--theme-primary, #141414);
    font-weight: 600;
  }
  .vp-seen {
    margin-top: 5px;
    font-size: 10px;
    color: var(--theme-outline, #8f8f8f);
  }
`;

/**
 * 全球访客位置分布交互地图：
 * - 支持 mode="full"（用于 /map 页面的「全球访客」视图）与 mode="embedded"（用于后台统计面板）。
 * - 复用站点 CARTO API Key 渲染高精浅色/深色世界底图，无 Key 时自动回退 OSM 镜像。
 */
export default function VisitorWorldMap({
  mode = "full",
  defaultTheme = "light",
}: {
  mode?: "full" | "embedded";
  defaultTheme?: "light" | "dark";
}) {
  const uid = useId();
  const { isDark } = useTheme();
  const [days, setDays] = useState<number>(0);
  const [data, setData] = useState<VisitorMapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [cfgDefaultTheme, setCfgDefaultTheme] = useState<"light" | "dark">(defaultTheme);
  const [themeOverride, setThemeOverride] = useState<{
    forSiteDark: boolean;
    theme: "light" | "dark";
  } | null>(null);
  const [rankTab, setRankTab] = useState<"cities" | "countries">("cities");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [zoomInfo, setZoomInfo] = useState({ z: 2, min: 2, max: 12 });

  const mapTheme: "light" | "dark" =
    themeOverride && themeOverride.forSiteDark === isDark
      ? themeOverride.theme
      : isDark
        ? "dark"
        : cfgDefaultTheme;

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const LRef = useRef<typeof import("leaflet") | null>(null);
  const tileLayersRef = useRef<TileLayer[]>([]);
  const tileWatchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cartoFailedRef = useRef(false);
  const markersRef = useRef<Map<string, LeafletMarker>>(new Map());
  const cartoKeyRef = useRef<string>("");
  const defaultThemeRef = useRef<"light" | "dark">(defaultTheme);
  const isDarkRef = useRef(isDark);
  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  const selectDays = (nextDays: number) => {
    if (nextDays === days) return;
    setLoading(true);
    setDays(nextDays);
  };

  // 拉取聚合访客坐标
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/visitors/map?days=${days}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: VisitorMapResponse | null) => {
        if (!cancelled && json) setData(json);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [days]);

  const clearTileLayers = useCallback(() => {
    if (tileWatchdogRef.current) {
      clearTimeout(tileWatchdogRef.current);
      tileWatchdogRef.current = null;
    }
    const map = mapRef.current;
    if (map) {
      tileLayersRef.current.forEach((layer) => map.removeLayer(layer));
    }
    tileLayersRef.current = [];
  }, []);

  const mountEsriCanvas = useCallback(
    (theme: "light" | "dark") => {
      const map = mapRef.current;
      const L = LRef.current;
      if (!map || !L) return;
      clearTileLayers();
      const baseName = theme === "dark" ? "World_Dark_Gray_Base" : "World_Light_Gray_Base";
      const refName = theme === "dark" ? "World_Dark_Gray_Reference" : "World_Light_Gray_Reference";
      const base = L.tileLayer(
        `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${baseName}/MapServer/tile/{z}/{y}/{x}`,
        {
          maxZoom: 16,
          minZoom: 2,
          noWrap: false,
          attribution: "Tiles &copy; Esri",
        },
      ).addTo(map);
      const ref = L.tileLayer(
        `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${refName}/MapServer/tile/{z}/{y}/{x}`,
        {
          maxZoom: 16,
          minZoom: 2,
          noWrap: false,
          attribution: "",
          zIndex: 50,
        },
      ).addTo(map);
      tileLayersRef.current = [base, ref];
    },
    [clearTileLayers],
  );

  const applyTileLayer = useCallback(
    (theme: "light" | "dark") => {
      const map = mapRef.current;
      const L = LRef.current;
      if (!map || !L) return;

      clearTileLayers();

      const key = cartoKeyRef.current;
      if (key && !cartoFailedRef.current) {
        const style = theme === "dark" ? "dark_all" : "light_all";
        let loaded = 0;
        let errors = 0;
        let fallenBack = false;
        const fallback = () => {
          if (fallenBack) return;
          fallenBack = true;
          cartoFailedRef.current = true;
          mountEsriCanvas(theme);
        };

        const layer = L.tileLayer(
          `https://{s}.basemaps.cartocdn.com/${style}/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(key)}`,
          {
            subdomains: "bc",
            maxZoom: 18,
            minZoom: 2,
            noWrap: false,
            attribution: "&copy; OpenStreetMap / CARTO",
          },
        );
        layer.on("tileload", () => {
          loaded += 1;
          if (tileWatchdogRef.current) {
            clearTimeout(tileWatchdogRef.current);
            tileWatchdogRef.current = null;
          }
        });
        layer.on("tileerror", () => {
          errors += 1;
          if (loaded === 0 && errors >= 2) {
            fallback();
          }
        });
        layer.addTo(map);
        tileLayersRef.current = [layer];

        // 若 CARTO 节点被网络阻断/超时（3.5 秒零瓦片成功），自动降级到免 Key 且国内直连的 Esri 极简灰/暗底图
        tileWatchdogRef.current = setTimeout(() => {
          if (loaded === 0) fallback();
        }, 3500);
      } else {
        mountEsriCanvas(theme);
      }
    },
    [clearTileLayers, mountEsriCanvas],
  );

  // 初始化 Leaflet 世界地图
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let alive = true;
    let styleEl: HTMLStyleElement | null = null;
    const markers = markersRef.current;

    (async () => {
      const [L, cfg] = await Promise.all([
        import("leaflet"),
        fetchMapConfig().catch(() => DEFAULT_MAP_CONFIG),
      ]);
      if (!alive || !containerRef.current) return;

      LRef.current = L;
      cartoKeyRef.current = (cfg.carto_api_key || "").trim();

      styleEl = document.createElement("style");
      styleEl.textContent = VISITOR_MAP_STYLE;
      document.head.appendChild(styleEl);

      const map = L.map(containerRef.current, {
        center: [24, 20],
        zoom: 2,
        minZoom: 2,
        maxZoom: 12,
        zoomControl: false,
        worldCopyJump: true,
        maxBounds: [
          [-82, -Infinity],
          [85, Infinity],
        ],
        maxBoundsViscosity: 0.9,
      });
      const syncZoom = () =>
        setZoomInfo({ z: map.getZoom(), min: map.getMinZoom(), max: map.getMaxZoom() });
      syncZoom();
      map.on("zoomend", syncZoom);
      mapRef.current = map;
      const cfgTheme: "light" | "dark" =
        cfg.visitor_map_default_theme === "dark" ? "dark" : defaultThemeRef.current;
      setCfgDefaultTheme(cfgTheme);
      const initialTheme: "light" | "dark" = isDarkRef.current ? "dark" : cfgTheme;
      applyTileLayer(initialTheme);
    })();

    return () => {
      alive = false;
      clearTileLayers();
      markers.clear();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      if (styleEl && styleEl.parentNode) {
        styleEl.parentNode.removeChild(styleEl);
      }
    };
  }, [applyTileLayer, clearTileLayers]);

  // 切换浅色 / 深色世界底图
  useEffect(() => {
    applyTileLayer(mapTheme);
  }, [mapTheme, applyTileLayer]);

  // 渲染访客城市信标
  useEffect(() => {
    const map = mapRef.current;
    const L = LRef.current;
    if (!map || !L || !data) return;

    markersRef.current.forEach((m) => map.removeLayer(m));
    markersRef.current.clear();

    const maxVisitors = Math.max(1, ...data.points.map((p) => p.visitors));
    const currentKey = data.current
      ? pointKey({
          country_code: data.current.country_code,
          country: data.current.country,
          city: data.current.city,
        })
      : "";

    data.points.forEach((p) => {
      const k = pointKey(p);
      const ratio = Math.log1p(p.visitors) / Math.log1p(maxVisitors);
      const size = Math.round(9 + ratio * 13);
      const pulse = isRecent24h(p.last_visit);
      const isCurrent = k === currentKey;
      const isActive = k === selectedKey;
      const box = size + 18;

      const icon = L.divIcon({
        className: "",
        iconSize: [box, box],
        iconAnchor: [box / 2, box / 2],
        html: `<div class="visitor-beacon" style="width:${box}px;height:${box}px" data-active="${isActive}" data-current="${isCurrent}">
          ${pulse ? `<span class="visitor-beacon-ring" style="width:${size}px;height:${size}px"></span>` : ""}
          <span class="visitor-beacon-dot" style="width:${size}px;height:${size}px"></span>
        </div>`,
      });

      const flag = countryFlag(p.country_code);
      const regionLine =
        p.region && p.region !== p.city ? `${esc(p.region)} · ${esc(p.country)}` : esc(p.country);
      const seen = relativeTime(p.last_visit);
      const popupHtml = `
        <div class="vp-card">
          <div class="vp-head">
            <span>${flag}</span>
            <span>${esc(p.city)}</span>
            ${isCurrent ? '<span class="vp-badge">当前</span>' : ""}
          </div>
          <div class="vp-region">${regionLine}</div>
          <div class="vp-stats">
            <span><strong>${p.visitors}</strong> 位访客</span>
            <span><strong>${p.visits}</strong> 次访问</span>
          </div>
          ${seen ? `<div class="vp-seen">最近来访 · ${esc(seen)}</div>` : ""}
        </div>
      `;

      const marker = L.marker([p.latitude, p.longitude], { icon, zIndexOffset: isCurrent ? 500 : p.visitors })
        .addTo(map)
        .bindPopup(popupHtml, { className: "visitor-popup", closeButton: false, offset: [0, -Math.round(size / 2)] });

      marker.on("click", () => {
        setSelectedKey(k);
      });

      markersRef.current.set(k, marker);
    });
  }, [data, selectedKey]);

  const flyToCity = (p: VisitorPoint) => {
    const k = pointKey(p);
    setSelectedKey(k);
    const map = mapRef.current;
    if (map) {
      map.flyTo([p.latitude, p.longitude], Math.max(map.getZoom(), 5), { duration: 0.75 });
      const marker = markersRef.current.get(k);
      if (marker) {
        setTimeout(() => marker.openPopup(), 260);
      }
    }
  };

  const flyToCountry = (cc: string, country: string) => {
    if (!data) return;
    const match = data.points.find((p) => p.country_code === cc && p.country === country);
    if (match) flyToCity(match);
  };

  const resetWorldView = () => {
    setSelectedKey(null);
    mapRef.current?.flyTo([24, 20], 2, { duration: 0.7 });
  };

  const maxCityVisitors = useMemo(
    () => Math.max(1, ...(data?.points.map((p) => p.visitors) ?? [1])),
    [data],
  );
  const maxCountryVisitors = useMemo(
    () => Math.max(1, ...(data?.countries.map((c) => c.visitors) ?? [1])),
    [data],
  );

  const summary = data?.summary ?? { total_visits: 0, unique_visitors: 0, countries: 0, cities: 0 };
  const isEmbedded = mode === "embedded";

  return (
    <div
      className={
        isEmbedded
          ? "rounded-2xl border border-border-subtle bg-surface p-5 md:p-6"
          : "flex flex-1 min-h-0 flex-col"
      }
    >
      {/* 顶部控制栏：统计数字 + 时间筛选 */}
      <div
        className={
          isEmbedded
            ? "mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle/70 pb-4"
            : "flex flex-wrap items-center justify-between gap-3 border-b border-primary/10 bg-surface-paper/75 px-4 py-3 md:px-grid-margin"
        }
      >
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1.5" style={{ fontFamily: "var(--font-display)" }}>
          {isEmbedded && (
            <h3 className="text-[13px] font-medium tracking-[0.06em] text-primary">全球访客分布</h3>
          )}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs tabular-nums text-on-surface-variant">
            <span>
              <strong className="text-sm font-medium text-primary">{summary.countries}</strong> 国家/地区
            </span>
            <span>
              <strong className="text-sm font-medium text-primary">{summary.cities}</strong> 城市
            </span>
            <span>
              <strong className="text-sm font-medium text-primary">{summary.unique_visitors}</strong> 访客
            </span>
            <span>
              <strong className="text-sm font-medium text-primary">{summary.total_visits}</strong> 访问
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {data?.current && (
            <button
              type="button"
              onClick={() => {
                const match = data.points.find(
                  (p) => p.city === data.current?.city && p.country_code === data.current?.country_code,
                );
                if (match) flyToCity(match);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-2.5 py-1 text-[11px] text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-tertiary" />
              {countryFlag(data.current.country_code)} {data.current.city}
            </button>
          )}
          <div className="inline-flex items-center rounded-full border border-border-subtle bg-surface p-0.5">
            {DAY_OPTIONS.map((opt) => {
              const active = days === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => selectDays(opt.value)}
                  className={`relative rounded-full px-2.5 py-0.5 text-[11px] transition-colors cursor-pointer ${
                    active ? "text-on-primary" : "text-on-surface-variant hover:text-primary"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId={`vmap-days-${uid}`}
                      transition={{ type: "spring", stiffness: 440, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-primary"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 主体：左世界地图 + 右侧国家/城市排行 */}
      <div
        className={
          isEmbedded
            ? "grid grid-cols-1 gap-4 lg:grid-cols-12"
            : "relative flex flex-col border-b border-primary/15 lg:flex-1 lg:min-h-0 lg:flex-row"
        }
      >
        <div
          data-map-theme={mapTheme}
          className={[
            "visitor-map-wrap relative isolate transition-colors duration-300",
            mapTheme === "dark" ? "bg-[#1a1d21]" : "bg-[#d4dadc]",
            isEmbedded
              ? "h-[320px] sm:h-[380px] overflow-hidden rounded-xl border border-border-subtle lg:col-span-8 lg:h-[440px]"
              : "h-[52svh] min-h-[300px] lg:h-full lg:min-h-0 lg:flex-1",
          ].join(" ")}
        >
          {/* className 必须保持静态常量：Leaflet 挂载后会往此节点注入 .leaflet-container 等类，
              若把动态 bg-* 写在这里，切换主题时 React 重写 className 会把 Leaflet 的类整套清掉导致瓦片全部消失 */}
          <div ref={containerRef} className="h-full w-full" />

          {/* 左上缩放按钮：与「拍摄足迹」保持完全一致的 HeroUI 圆形控件与上下限置灰 */}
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

          {/* 右上浮层控制：全球视角 + 浅/深底图切换（与拍摄足迹图层切换同侧对齐） */}
          <div className="absolute right-3 top-3 z-[600] flex items-center gap-1.5">
            <button
              type="button"
              onClick={resetWorldView}
              className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface/92 px-3 py-1 text-[11px] text-primary shadow-sm backdrop-blur-md transition-colors hover:bg-surface cursor-pointer"
            >
              <span aria-hidden className="material-symbols-outlined text-[14px]">public</span>
              全球视角
            </button>
            <button
              type="button"
              onClick={() =>
                setThemeOverride({
                  forSiteDark: isDark,
                  theme: mapTheme === "light" ? "dark" : "light",
                })
              }
              className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface/92 px-2.5 py-1 text-[11px] text-on-surface-variant shadow-sm backdrop-blur-md transition-colors hover:text-primary cursor-pointer"
              title="切换地图浅色 / 深色风格"
            >
              <span aria-hidden className="material-symbols-outlined text-[14px]">
                {mapTheme === "light" ? "dark_mode" : "light_mode"}
              </span>
              {mapTheme === "light" ? "深色" : "浅色"}
            </button>
          </div>

          {loading && (
            <div className="pointer-events-none absolute inset-0 z-[510] flex items-center justify-center bg-surface/40 backdrop-blur-[1px]">
              <Spinner size="sm" />
            </div>
          )}
        </div>

        {/* 右侧排行榜 */}
        <aside
          className={
            isEmbedded
              ? "flex h-[340px] flex-col rounded-xl border border-border-subtle bg-surface-paper/80 lg:col-span-4 lg:h-[440px]"
              : "relative flex w-full flex-col glass-panel lg:h-full lg:min-h-0 lg:w-80"
          }
        >
          <div className="flex items-center justify-between border-b border-border-subtle/70 px-4 py-3">
            <div className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface p-0.5">
              {(
                [
                  { id: "cities", label: `城市 (${summary.cities})` },
                  { id: "countries", label: `国家 (${summary.countries})` },
                ] as const
              ).map((tab) => {
                const active = rankTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRankTab(tab.id)}
                    className={`relative rounded-full px-2.5 py-0.5 text-[11px] transition-colors cursor-pointer ${
                      active ? "text-on-primary" : "text-on-surface-variant hover:text-primary"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId={`vmap-rank-${uid}`}
                        transition={{ type: "spring", stiffness: 440, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-primary"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
            <span className="text-[10px] uppercase tracking-[0.14em] text-outline" style={{ fontFamily: "var(--font-display)" }}>
              VISITORS
            </span>
          </div>

          <ScrollShadow
            className={isEmbedded ? "min-h-0 flex-1" : "min-h-0 flex-1 max-lg:contents"}
            orientation="vertical"
          >
            <div className="p-3">
              {!loading && (!data || data.points.length === 0) ? (
                <div className="flex flex-col items-center justify-center py-12 text-center text-outline">
                  <span aria-hidden className="material-symbols-outlined mb-2 text-3xl opacity-50">public</span>
                  <p className="text-metadata-sm">暂无访客位置数据</p>
                </div>
              ) : rankTab === "cities" ? (
                <ul className="flex flex-col gap-1">
                  {data?.points.map((p) => {
                    const k = pointKey(p);
                    const active = k === selectedKey;
                    const pct = Math.max(4, Math.round((p.visitors / maxCityVisitors) * 100));
                    return (
                      <li key={k}>
                        <button
                          type="button"
                          onClick={() => flyToCity(p)}
                          className={`group w-full rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                            active ? "bg-primary/[0.07]" : "hover:bg-primary/[0.04]"
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-primary">
                              <span className="shrink-0">{countryFlag(p.country_code)}</span>
                              <span className="truncate font-medium">{p.city}</span>
                              {p.country && p.country !== p.city && (
                                <span className="truncate text-[11px] text-outline">{p.country}</span>
                              )}
                            </span>
                            <span className="shrink-0 text-[11px] tabular-nums text-on-surface-variant">
                              {p.visitors}
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <div className="h-1 flex-1 overflow-hidden rounded-full bg-border-subtle/70">
                              <div
                                className="h-full rounded-full bg-tertiary/85 transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="shrink-0 text-[10px] tabular-nums text-outline">
                              {p.visits} PV
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <ul className="flex flex-col gap-1">
                  {data?.countries.map((c) => {
                    const pct = Math.max(4, Math.round((c.visitors / maxCountryVisitors) * 100));
                    return (
                      <li key={`${c.country_code}-${c.country}`}>
                        <button
                          type="button"
                          onClick={() => flyToCountry(c.country_code, c.country)}
                          className="group w-full rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-primary/[0.04] cursor-pointer"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-primary">
                              <span className="shrink-0">{countryFlag(c.country_code)}</span>
                              <span className="truncate font-medium">{c.country}</span>
                            </span>
                            <span className="shrink-0 text-[11px] tabular-nums text-on-surface-variant">
                              {c.visitors}
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <div className="h-1 flex-1 overflow-hidden rounded-full bg-border-subtle/70">
                              <div
                                className="h-full rounded-full bg-tertiary/85 transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="shrink-0 text-[10px] tabular-nums text-outline">
                              {c.visits} PV
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </ScrollShadow>
        </aside>
      </div>
    </div>
  );
}
