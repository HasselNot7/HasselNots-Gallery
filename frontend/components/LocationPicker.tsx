"use client";

import { useEffect, useRef, useState } from "react";
import { SearchField, Spinner } from "@heroui/react";

import { attachLayerSwitcher, resolveLayerIndex } from "@/lib/mapLayers";
import { fromWgs, toWgs, type Datum } from "@/lib/coords";
import { DEFAULT_MAP_CONFIG, fetchMapConfig } from "@/lib/map-config";
import { searchPlaces, placeContext, placeSourceLabel, GeoResult } from "@/lib/geocode";

export default function LocationPicker({
  initial,
  onPick,
}: {
  initial: [number, number] | null;
  onPick: (coords: [number, number]) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  // 当前底图基准：存库的坐标永远是 WGS-84，只有画到瓦片上这一步跟着基准走
  const datumRef = useRef<Datum>("wgs84");
  const [picked, setPicked] = useState<[number, number] | null>(initial);

  // 地图只在挂载时按 initial 定位一次，之后 coords 变化不应重建地图，
  // 所以这里刻意冻结成 ref；onPick 每次渲染同步，避免拖拽回调拿到旧闭包。
  const initialRef = useRef(initial);
  const onPickRef = useRef(onPick);
  useEffect(() => {
    onPickRef.current = onPick;
  });

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    // 搜索结果是 WGS-84：存它本身，但落点与视野按底图基准投出去
    const at = fromWgs(r.latitude, r.longitude, datumRef.current);
    map.flyTo(at, r.zoom ?? 13, { duration: 1.1 });
    if (markerRef.current) markerRef.current.setLatLng(at);
    setPicked([r.latitude, r.longitude]);
    onPick([r.latitude, r.longitude]);
    setResults([]);
    setShowResults(false);
    setQuery(r.name);
  };

  useEffect(() => {
    if (!containerRef.current) return;
    let disposed = false;
    let map: any = null;

    import("leaflet").then(async ({ default: L }) => {
      if (disposed || !containerRef.current) return;
      // 拿不到配置就按默认建图：底图照样出图，不该因此整张地图打不开
      const mapConfig = await fetchMapConfig().catch(() => DEFAULT_MAP_CONFIG);
      if (disposed || !containerRef.current) return;
      const el = containerRef.current;
      const start: [number, number] = initialRef.current ?? [35.8617, 104.1954]; // China default
      map = L.map(el, {
        minZoom: 2,
        worldCopyJump: true,
        maxBounds: [
          [-85, -Infinity],
          [85, Infinity],
        ],
        maxBoundsViscosity: 0.9,
      }).setView(start, initialRef.current ? 12 : 5);
      mapRef.current = map;
      /**
       * 换底图时把视野与选点一起搬到位：两者存的都必须是同一块地面的 WGS-84 坐标，
       * 不能因为管理员当时开着高德就把火星坐标写进库。
       */
      const applyDatum = (next: Datum) => {
        const prev = datumRef.current;
        datumRef.current = next;
        if (prev === next) return;
        const c = map.getCenter();
        const [wLat, wLng] = toWgs(c.lat, c.lng, prev);
        map.setView(fromWgs(wLat, wLng, next), map.getZoom(), { animate: false });
        const m = markerRef.current;
        if (m) {
          const p = m.getLatLng();
          const [pLat, pLng] = toWgs(p.lat, p.lng, prev);
          m.setLatLng(fromWgs(pLat, pLng, next));
        }
      };
      attachLayerSwitcher(
        map,
        L,
        resolveLayerIndex(mapConfig.default_map_layer, mapConfig),
        mapConfig,
        applyDatum
      );

      const icon = L.divIcon({
        className: "custom-marker",
        html: `<div style="width:22px;height:22px;background:#141414;border-radius:50%;border:3px solid #141414;box-shadow:0 2px 8px rgba(0,0,0,0.35);cursor:grab;"></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

      const update = (latlng: any) => {
        // 从瓦片上读到的点先按当前基准还原成 WGS-84，再交给外面写库
        const c = toWgs(latlng.lat, latlng.lng, datumRef.current) as [number, number];
        setPicked(c);
        onPickRef.current(c);
      };

      const [sLat, sLng] = initialRef.current ?? start;
      markerRef.current = L
        .marker(fromWgs(sLat, sLng, datumRef.current), { icon, draggable: true })
        .addTo(map);
      markerRef.current.on("dragend", (e: any) => update(e.target.getLatLng()));
      map.on("click", (e: any) => {
        markerRef.current.setLatLng(e.latlng);
        update(e.latlng);
      });

      setTimeout(() => map.invalidateSize(), 200);
    });

    return () => {
      disposed = true;
      if (mapRef.current) mapRef.current.remove();
    };
  }, []);

  return (
    /* 与 MapClient 同一条理由：Leaflet 控件容器的 z-index 是 1000，不隔开会盖住导航栏 */
    <div className="relative isolate w-full h-full">
      <div ref={containerRef} className="w-full h-full" />

      {/* 地名与坐标搜索框 */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[600] w-72 max-w-[84%]">
        <SearchField
          value={query}
          onChange={(v) => {
            handleSearch(v);
            setShowResults(true);
          }}
          className="w-full"
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input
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
                  没有找到相关地点，也可直接粘贴经纬度（如 45.77, 126.62）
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
                    {ctx && (
                      <div className="mt-0.5 truncate text-metadata-sm text-outline" style={{ fontFamily: "'JetBrains Mono', 'Noto Serif SC', monospace" }}>
                        {ctx}
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {picked && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-surface/95 backdrop-blur border border-primary/20 px-3 py-1.5 text-metadata-sm text-primary shadow-md" style={{ fontFamily: "'JetBrains Mono', 'Noto Serif SC', monospace" }}>
          <span className="material-symbols-outlined text-[14px] align-middle mr-1">location_on</span>
          {picked[0].toFixed(5)}, {picked[1].toFixed(5)}
        </div>
      )}
    </div>
  );
}
