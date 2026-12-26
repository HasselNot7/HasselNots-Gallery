"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  Chip,
  Input,
  Label,
  Link as HeroLink,
  Radio,
  RadioGroup,
  Skeleton,
  Switch,
  TextField,
} from "@heroui/react";
import { DEFAULT_MAP_CONFIG, type MapConfig } from "@/lib/map-config";
import {
  buildPreviewOverlayUrls,
  buildPreviewTileUrls,
  FALLBACK_LAYER_NAME,
  getEffectiveTileLayers,
  getGroupedOrderedTileLayers,
  schemeThumb,
  type TileLayerDef,
} from "@/lib/mapLayers";

export interface MapVerifyResult {
  ok: boolean | null;
  detail: string;
}

export interface MapGeoSummary {
  totalPhotos: number;
  geotaggedPhotos: number;
  unlocatedPhotos: number;
  locationCount: number;
}

const OSM_SOURCE_OPTIONS = [
  {
    value: "de",
    label: "德国镜像",
    host: "tile.openstreetmap.de",
    note: "FOSSGIS 镜像，中国大陆可直连",
    warn: "",
  },
  {
    value: "official",
    label: "官方域名",
    host: "tile.openstreetmap.org",
    note: "OSM 官方瓦片服务",
    warn: "大陆不可用",
  },
] as const;

const PRIVACY_OPTIONS = [
  {
    value: "exact",
    label: "精确坐标",
    desc: "展示 4 位小数经纬度与精确落点",
  },
  {
    value: "fuzzy",
    label: "模糊 ~1km",
    desc: "经纬度与地图落点脱敏至 2 位小数",
  },
  {
    value: "hide_coords",
    label: "隐藏坐标",
    desc: "仅保留地名标签，隐藏经纬度与小地图",
  },
] as const;

function SectionHeader({
  index,
  title,
  aside,
}: {
  index: string;
  title: string;
  aside?: string;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <div className="flex items-baseline gap-2.5" style={{ fontFamily: "var(--font-display)" }}>
        <span className="text-xs tracking-[0.2em] text-outline">{index}</span>
        <h3 className="text-[15px] font-medium tracking-[0.04em] text-primary">{title}</h3>
      </div>
      {aside && <span className="font-mono text-[11px] text-outline">{aside}</span>}
    </div>
  );
}

/**
 * 实时 2×2 真实瓦片预览与延迟探测（纯浏览器侧测速，验证当前网络对所选底图的真实连通性）
 */
function LiveTilePreview({
  layer,
  config,
  probeSeed,
  onRetest,
}: {
  layer: TileLayerDef | null;
  config: MapConfig;
  probeSeed: number;
  onRetest: () => void;
}) {
  const urls = useMemo(
    () => (layer ? buildPreviewTileUrls(layer, config) : []),
    [layer, config],
  );
  const overlayLayers = useMemo(
    () => (layer ? buildPreviewOverlayUrls(layer) : []),
    [layer],
  );
  const urlKey = `${urls.join("|")}#${probeSeed}`;
  const [probe, setProbe] = useState<{
    key: string;
    status: "loading" | "ok" | "error";
    ms: number | null;
  }>({ key: "", status: "loading", ms: null });

  useEffect(() => {
    if (!urls.length) return;
    let cancelled = false;
    const t0 = performance.now();
    const img = new Image();
    img.referrerPolicy = "no-referrer-when-downgrade";
    img.onload = () => {
      if (cancelled) return;
      setProbe({ key: urlKey, status: "ok", ms: Math.max(1, Math.round(performance.now() - t0)) });
    };
    img.onerror = () => {
      if (cancelled) return;
      setProbe({ key: urlKey, status: "error", ms: Math.max(1, Math.round(performance.now() - t0)) });
    };
    img.src = urls[0];
    return () => {
      cancelled = true;
    };
  }, [urls, urlKey]);

  const activeStatus = probe.key === urlKey ? probe.status : "loading";
  const activeMs = probe.key === urlKey ? probe.ms : null;

  if (!layer) return null;
  const needsKeyWarning = Boolean(layer.needsKey && !(config.carto_api_key || "").trim());

  return (
    <div className="flex h-full flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface-paper/80 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-xs font-medium text-primary">
            实景瓦片预览 · {layer.name}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-outline">
            <span>{(layer.datum || "wgs84").toUpperCase()}</span>
            {layer.needsKey && (
              <>
                <span>·</span>
                <span className={needsKeyWarning ? "text-tertiary" : ""}>
                  {needsKeyWarning ? "缺 CARTO Key" : "CARTO Key"}
                </span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onRetest}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border-subtle bg-surface px-2.5 py-1 text-[11px] text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
          title="重新探测当前底图瓦片连通性"
        >
          <span aria-hidden className="material-symbols-outlined text-[13px]">refresh</span>
          测速
        </button>
      </div>

      {/* 2×2 真实瓦片拼接画布 */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border-subtle bg-surface-container">
        <div className="grid h-full w-full grid-cols-2 grid-rows-2">
          {urls.map((src, idx) => (
            <img
              key={`${src}-${probeSeed}-${idx}`}
              src={src}
              alt=""
              className="h-full w-full object-cover"
              loading="eager"
            />
          ))}
        </div>
        {overlayLayers.map((ovUrls, layerIdx) => (
          <div
            key={`ov-${layerIdx}`}
            className="pointer-events-none absolute inset-0 grid h-full w-full grid-cols-2 grid-rows-2"
          >
            {ovUrls.map((src, idx) => (
              <img
                key={`${src}-${probeSeed}-${idx}`}
                src={src}
                alt=""
                className="h-full w-full object-cover"
                loading="eager"
              />
            ))}
          </div>
        ))}
        {/* 中心坐标准星 */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="h-3.5 w-3.5 rounded-full border-2 border-white bg-tertiary shadow-md" />
        </div>
        {/* 底部连通性与耗时状态徽标 */}
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2">
          <span className="rounded-md bg-primary/80 px-2 py-0.5 font-mono text-[10px] text-white backdrop-blur-sm">
            39.90°N · 116.40°E · Z12
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] backdrop-blur-sm ${
              activeStatus === "ok"
                ? "bg-emerald-700/85 text-white"
                : activeStatus === "error"
                  ? "bg-red-700/85 text-white"
                  : "bg-primary/70 text-white"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                activeStatus === "ok"
                  ? "bg-emerald-300"
                  : activeStatus === "error"
                    ? "bg-red-200"
                    : "bg-white/70 animate-pulse"
              }`}
            />
            {activeStatus === "ok"
              ? `可用 · ${activeMs}ms`
              : activeStatus === "error"
                ? "加载失败"
                : "探测中..."}
          </span>
        </div>
      </div>

      <p className="text-[11px] leading-5 text-outline">
        站点默认底图对首次访客生效；访客手动切换图层后将优先记忆其本地偏好。
      </p>
    </div>
  );
}

export default function MapSettingsPanel({
  mapCfg,
  mapCfgSaving,
  saveMapSetting,
  cartoConfigured,
  cartoKey,
  setCartoKey,
  cartoDirty,
  setCartoDirty,
  cartoSaving,
  cartoVerifying,
  cartoVerify,
  setCartoVerify,
  saveCartoKey,
  verifyCartoKey,
  amapConfigured,
  amapKey,
  setAmapKey,
  amapDirty,
  setAmapDirty,
  amapSaving,
  amapVerifying,
  amapVerify,
  setAmapVerify,
  saveAmapKey,
  verifyAmapKey,
  geoSummary,
  onJumpUnlocated,
  regeocoding,
  onRegeocodeAll,
}: {
  mapCfg: MapConfig | null;
  mapCfgSaving: boolean;
  saveMapSetting: (patch: Partial<MapConfig>) => Promise<void> | void;
  cartoConfigured: boolean;
  cartoKey: string;
  setCartoKey: (v: string) => void;
  cartoDirty: boolean;
  setCartoDirty: (v: boolean) => void;
  cartoSaving: boolean;
  cartoVerifying: boolean;
  cartoVerify: MapVerifyResult | null;
  setCartoVerify: (v: MapVerifyResult | null) => void;
  saveCartoKey: () => void;
  verifyCartoKey: () => void;
  amapConfigured: boolean;
  amapKey: string;
  setAmapKey: (v: string) => void;
  amapDirty: boolean;
  setAmapDirty: (v: boolean) => void;
  amapSaving: boolean;
  amapVerifying: boolean;
  amapVerify: MapVerifyResult | null;
  setAmapVerify: (v: MapVerifyResult | null) => void;
  saveAmapKey: () => void;
  verifyAmapKey: () => void;
  geoSummary: MapGeoSummary;
  onJumpUnlocated: () => void;
  regeocoding: boolean;
  onRegeocodeAll: (provider: "global" | "amap") => void;
}) {
  const cfg = mapCfg ?? DEFAULT_MAP_CONFIG;
  const reverseProvider: "global" | "amap" =
    cfg.reverse_geocode_provider === "amap" ? "amap" : "global";

  const savedMarkerScale = (() => {
    const n = Number.parseFloat(cfg.map_marker_scale);
    return Number.isFinite(n) ? Math.min(1.5, Math.max(0.7, Math.round(n * 20) / 20)) : 1.0;
  })();
  const savedClusterRadius = (() => {
    const n = Number.parseInt(cfg.map_cluster_radius, 10);
    return Number.isFinite(n) ? Math.min(120, Math.max(0, n)) : 60;
  })();
  const [markerDraft, setMarkerDraft] = useState<{
    dirty: boolean;
    scale: number;
    radius: number;
  }>({ dirty: false, scale: 1.0, radius: 60 });

  const markerScale = markerDraft.dirty ? markerDraft.scale : savedMarkerScale;
  const clusterRadius = markerDraft.dirty ? markerDraft.radius : savedClusterRadius;

  const applyMarkerPreset = async (scale: number, radius: number) => {
    setMarkerDraft({ dirty: false, scale, radius });
    await saveMapSetting({
      map_marker_scale: scale.toFixed(2).replace(/\.?0+$/, (m) => (m.startsWith(".") ? ".0" : "")),
      map_cluster_radius: String(radius),
    });
  };

  const saveMarkerDraft = async () => {
    await applyMarkerPreset(markerScale, clusterRadius);
  };
  const effectiveLayers = useMemo(() => getEffectiveTileLayers(cfg), [cfg]);
  const groupedLayers = useMemo(() => getGroupedOrderedTileLayers(cfg), [cfg]);
  const savedLayer = cfg.default_map_layer;
  const layerKnown = effectiveLayers.some((l) => l.name === savedLayer);
  const activeLayerDef =
    effectiveLayers.find((l) => l.name === savedLayer) ||
    effectiveLayers.find((l) => l.name === FALLBACK_LAYER_NAME) ||
    effectiveLayers[0];

  const [probeSeed, setProbeSeed] = useState(0);
  const [draggingLayer, setDraggingLayer] = useState<{
    group: "satellite" | "vector";
    name: string;
  } | null>(null);
  const [dragOverLayer, setDragOverLayer] = useState<string | null>(null);

  const commitGroupOrder = async (
    group: "satellite" | "vector",
    nextGroupNames: string[],
  ) => {
    const satNames =
      group === "satellite"
        ? nextGroupNames
        : groupedLayers.satellite.map((e) => e.def.name);
    const vecNames =
      group === "vector"
        ? nextGroupNames
        : groupedLayers.vector.map((e) => e.def.name);
    await saveMapSetting({ map_layer_order: [...satNames, ...vecNames].join(",") });
  };

  const moveLayerInGroup = (
    group: "satellite" | "vector",
    fromIdx: number,
    toIdx: number,
  ) => {
    const list = (group === "satellite" ? groupedLayers.satellite : groupedLayers.vector).map(
      (e) => e.def.name,
    );
    if (
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= list.length ||
      toIdx >= list.length ||
      fromIdx === toIdx
    ) {
      return;
    }
    const next = [...list];
    const [item] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, item);
    void commitGroupOrder(group, next);
  };

  // 自定义 XYZ 图层本地草稿状态（仅在用户修改时维护，未修改时回显已保存值）
  const [customDraft, setCustomDraft] = useState<{
    dirty: boolean;
    name: string;
    url: string;
    datum: "wgs84" | "gcj02";
    attribution: string;
  }>({
    dirty: false,
    name: "",
    url: "",
    datum: "wgs84",
    attribution: "",
  });

  const customName = customDraft.dirty ? customDraft.name : cfg.custom_tile_name || "";
  const customUrl = customDraft.dirty ? customDraft.url : cfg.custom_tile_url || "";
  const customDatum: "wgs84" | "gcj02" = customDraft.dirty
    ? customDraft.datum
    : cfg.custom_tile_datum === "gcj02"
      ? "gcj02"
      : "wgs84";
  const customAttr = customDraft.dirty ? customDraft.attribution : cfg.custom_tile_attribution || "";

  const updateCustom = (
    partial: Partial<{ name: string; url: string; datum: "wgs84" | "gcj02"; attribution: string }>,
  ) => {
    setCustomDraft({
      dirty: true,
      name: partial.name ?? customName,
      url: partial.url ?? customUrl,
      datum: partial.datum ?? customDatum,
      attribution: partial.attribution ?? customAttr,
    });
  };

  const customUrlTrimmed = customUrl.trim();
  const customUrlValid = !customUrlTrimmed || /^https?:\/\/.+\{z\}.+\{x\}.+\{y\}/i.test(customUrlTrimmed);

  const saveCustomTile = async (andSetDefault = false) => {
    if (!customUrlValid) return;
    const finalName = customName.trim() || (customUrlTrimmed ? "Custom" : "");
    const patch: Partial<MapConfig> = {
      custom_tile_name: finalName,
      custom_tile_url: customUrlTrimmed,
      custom_tile_datum: customDatum,
      custom_tile_attribution: customAttr.trim(),
    };
    if (andSetDefault && customUrlTrimmed && finalName) {
      patch.default_map_layer = finalName;
    }
    await saveMapSetting(patch);
    setCustomDraft((d) => ({ ...d, dirty: false }));
  };

  const clearCustomTile = async () => {
    const patch: Partial<MapConfig> = {
      custom_tile_name: "",
      custom_tile_url: "",
      custom_tile_datum: "wgs84",
      custom_tile_attribution: "",
    };
    if (cfg.custom_tile_name && cfg.default_map_layer === cfg.custom_tile_name) {
      patch.default_map_layer = FALLBACK_LAYER_NAME;
    }
    await saveMapSetting(patch);
    setCustomDraft({ dirty: false, name: "", url: "", datum: "wgs84", attribution: "" });
  };

  const coveragePct =
    geoSummary.totalPhotos > 0
      ? Math.round((geoSummary.geotaggedPhotos / geoSummary.totalPhotos) * 100)
      : 0;
  const showVisitorMap = cfg.show_visitor_map !== "false";
  const visitorTheme = cfg.visitor_map_default_theme === "dark" ? "dark" : "light";
  const privacyMode =
    cfg.gps_privacy_mode === "fuzzy" || cfg.gps_privacy_mode === "hide_coords"
      ? cfg.gps_privacy_mode
      : "exact";

  return (
    <div className="space-y-8">
      {/* 顶部标题 */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border-subtle pb-4">
        <div>
          <h2 className="text-headline-lg text-primary">地图</h2>
          <p className="mt-1 text-xs text-outline">
            底图源、实时瓦片测速、访客地图公开策略与 GPS 坐标隐私
          </p>
        </div>
        <a
          href="/map"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary"
        >
          <span aria-hidden className="material-symbols-outlined text-[14px]">map</span>
          查看前台足迹页
          <span aria-hidden className="material-symbols-outlined text-[13px] opacity-65">arrow_outward</span>
        </a>
      </div>

      {/* 顶部 GPS 覆盖率与状态条 */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="gap-1.5 rounded-2xl border border-border-subtle bg-surface p-4 shadow-none">
          <div className="flex items-center justify-between text-[11px] font-mono text-outline">
            <span>GPS COVERAGE</span>
            <span>{coveragePct}%</span>
          </div>
          <div className="text-2xl font-normal tabular-nums text-primary" style={{ fontFamily: "var(--font-display)" }}>
            {geoSummary.geotaggedPhotos}
            <span className="ml-1 text-xs font-mono text-outline">/ {geoSummary.totalPhotos}</span>
          </div>
          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-border-subtle/70">
            <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${coveragePct}%` }} />
          </div>
        </Card>

        <Card className="gap-1.5 rounded-2xl border border-border-subtle bg-surface p-4 shadow-none">
          <div className="flex items-center justify-between text-[11px] font-mono text-outline">
            <span>UNLOCATED</span>
            {geoSummary.unlocatedPhotos > 0 && (
              <button
                type="button"
                onClick={onJumpUnlocated}
                className="inline-flex items-center gap-0.5 text-[11px] font-sans font-medium text-tertiary hover:underline cursor-pointer"
              >
                去补录 →
              </button>
            )}
          </div>
          <div className="text-2xl font-normal tabular-nums text-primary" style={{ fontFamily: "var(--font-display)" }}>
            {geoSummary.unlocatedPhotos}
            <span className="ml-1 text-xs font-sans text-outline">张无坐标</span>
          </div>
          <div className="text-[11px] text-outline">
            {geoSummary.unlocatedPhotos > 0 ? "可在照片管理批量地图打点" : "全部作品均已标注位置"}
          </div>
        </Card>

        <Card className="gap-1.5 rounded-2xl border border-border-subtle bg-surface p-4 shadow-none">
          <div className="text-[11px] font-mono text-outline">LOCATIONS</div>
          <div className="text-2xl font-normal tabular-nums text-primary" style={{ fontFamily: "var(--font-display)" }}>
            {geoSummary.locationCount}
            <span className="ml-1 text-xs font-sans text-outline">个地点</span>
          </div>
          <div className="text-[11px] text-outline">
            当前默认：{activeLayerDef?.name || FALLBACK_LAYER_NAME}
          </div>
        </Card>

        <Card className="gap-1.5 rounded-2xl border border-border-subtle bg-surface p-4 shadow-none">
          <div className="flex items-center justify-between text-[11px] font-mono text-outline">
            <span>CARTO KEY</span>
            <Chip size="sm" color={cartoConfigured ? "success" : "warning"} variant="soft">
              <Chip.Label>{cartoConfigured ? "已配置" : "未配置"}</Chip.Label>
            </Chip>
          </div>
          <div className="text-2xl font-normal tabular-nums text-primary" style={{ fontFamily: "var(--font-display)" }}>
            {effectiveLayers.length}
            <span className="ml-1 text-xs font-sans text-outline">套底图可用</span>
          </div>
          <div className="text-[11px] text-outline">
            {cfg.custom_tile_url ? `含自定义图层「${cfg.custom_tile_name || "Custom"}」` : "支持扩展自定义 XYZ 源"}
          </div>
        </Card>
      </div>

      {/* 01 · 默认底图与实时瓦片预览 */}
      <section>
        <SectionHeader
          index="01"
          title="默认底图与实时预览"
          aside={savedLayer ? `ACTIVE · ${savedLayer.toUpperCase()}` : undefined}
        />
        <Card className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-none">
          {!mapCfg ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="flex flex-wrap gap-2.5 lg:col-span-8">
                {Array.from({ length: 9 }).map((_, i) => (
                  <Skeleton key={i} className="h-[124px] w-[108px] rounded-xl" />
                ))}
              </div>
              <Skeleton className="h-[240px] w-full rounded-xl lg:col-span-4" />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
                  <span>
                    当前默认底图：
                    <strong className="font-medium text-primary">
                      {layerKnown ? activeLayerDef?.label || savedLayer : savedLayer || "（空）"}
                    </strong>
                    {savedLayer && !layerKnown && (
                      <span className="text-[var(--danger)]">
                        {" "}· 未找到该图层，前端自动按 {FALLBACK_LAYER_NAME} 兜底
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-outline">拖拽或点箭头可排序</span>
                    {Boolean((cfg.map_layer_order || "").trim()) && (
                      <button
                        type="button"
                        disabled={mapCfgSaving}
                        onClick={() => saveMapSetting({ map_layer_order: "" })}
                        className="rounded-full border border-border-subtle px-2 py-0.5 text-[11px] text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
                      >
                        恢复默认顺序
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  {(
                    [
                      { key: "satellite", title: "卫星影像", items: groupedLayers.satellite },
                      { key: "vector", title: "矢量地图", items: groupedLayers.vector },
                    ] as const
                  ).map(({ key: groupKey, title: groupTitle, items }) => (
                    <div key={groupKey} className="space-y-2">
                      <div className="flex items-center gap-2 text-[11px] text-outline">
                        <span>{groupTitle}</span>
                        <span className="h-px flex-1 bg-border-subtle/70" />
                      </div>
                      <div
                        role="radiogroup"
                        aria-label={groupTitle}
                        className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5"
                      >
                        {items.map(({ def }, idx) => {
                          const selected = def.name === savedLayer;
                          const isCustom = Boolean(
                            cfg.custom_tile_url && def.url === cfg.custom_tile_url.trim(),
                          );
                          const isDragging =
                            draggingLayer?.group === groupKey && draggingLayer.name === def.name;
                          const isOver =
                            dragOverLayer === def.name &&
                            draggingLayer?.group === groupKey &&
                            draggingLayer.name !== def.name;

                          return (
                            <div
                              key={def.name}
                              draggable={!mapCfgSaving}
                              onDragStart={(e) => {
                                setDraggingLayer({ group: groupKey, name: def.name });
                                e.dataTransfer.effectAllowed = "move";
                                e.dataTransfer.setData("text/plain", def.name);
                              }}
                              onDragOver={(e) => {
                                if (draggingLayer?.group !== groupKey) return;
                                e.preventDefault();
                                e.dataTransfer.dropEffect = "move";
                                if (dragOverLayer !== def.name) setDragOverLayer(def.name);
                              }}
                              onDragLeave={() => {
                                if (dragOverLayer === def.name) setDragOverLayer(null);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                if (draggingLayer && draggingLayer.group === groupKey) {
                                  const fromIdx = items.findIndex(
                                    (item) => item.def.name === draggingLayer.name,
                                  );
                                  moveLayerInGroup(groupKey, fromIdx, idx);
                                }
                                setDraggingLayer(null);
                                setDragOverLayer(null);
                              }}
                              onDragEnd={() => {
                                setDraggingLayer(null);
                                setDragOverLayer(null);
                              }}
                              className={[
                                "group relative flex flex-col rounded-xl border bg-surface p-2 pb-2 transition-all",
                                selected
                                  ? "border-primary bg-surface-paper/80 ring-2 ring-primary/70 ring-offset-1 ring-offset-surface"
                                  : "border-border-subtle opacity-85 hover:border-primary/45 hover:opacity-100",
                                isDragging ? "scale-95 opacity-40" : "",
                                isOver ? "border-tertiary ring-2 ring-tertiary/60" : "",
                              ].join(" ")}
                            >
                              <button
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                disabled={mapCfgSaving}
                                onClick={() =>
                                  def.name !== savedLayer &&
                                  saveMapSetting({ default_map_layer: def.name })
                                }
                                className="flex w-full flex-col items-center gap-1.5 text-left cursor-pointer"
                              >
                                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border-subtle/70">
                                  <img
                                    src={schemeThumb(def.thumb)}
                                    alt=""
                                    draggable={false}
                                    className="h-full w-full object-cover"
                                  />
                                  <span className="absolute bottom-1 left-1 rounded bg-primary/75 px-1.5 py-0.5 font-mono text-[9px] leading-none text-white">
                                    {(def.datum || "wgs84") === "gcj02" ? "GCJ" : "WGS"}
                                  </span>
                                  {def.needsKey && (
                                    <span
                                      className={`absolute right-1 top-1 rounded px-1.5 py-0.5 font-mono text-[9px] leading-none ${
                                        cartoConfigured
                                          ? "bg-white/85 text-primary"
                                          : "bg-tertiary text-white"
                                      }`}
                                    >
                                      KEY
                                    </span>
                                  )}
                                  {isCustom && (
                                    <span className="absolute right-1 top-1 rounded bg-primary px-1.5 py-0.5 font-mono text-[9px] leading-none text-white">
                                      XYZ
                                    </span>
                                  )}
                                </div>
                                <span
                                  className={`w-full truncate text-center text-[11.5px] leading-tight ${
                                    selected ? "font-medium text-primary" : "text-on-surface-variant"
                                  }`}
                                >
                                  {def.label || def.name}
                                </span>
                              </button>

                              {/* 排序微调按钮（支持触屏与精确移动） */}
                              <div className="mt-1.5 flex items-center justify-between border-t border-border-subtle/60 pt-1 text-outline">
                                <button
                                  type="button"
                                  disabled={mapCfgSaving || idx === 0}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveLayerInGroup(groupKey, idx, idx - 1);
                                  }}
                                  aria-label={`将${def.label || def.name}前移`}
                                  className="flex h-5 w-6 items-center justify-center rounded transition-colors hover:bg-primary/10 hover:text-primary disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <span aria-hidden className="material-symbols-outlined text-[14px]">
                                    chevron_left
                                  </span>
                                </button>
                                <span
                                  aria-hidden
                                  className="material-symbols-outlined text-[13px] opacity-40 cursor-grab active:cursor-grabbing"
                                  title="拖拽排序"
                                >
                                  drag_indicator
                                </span>
                                <button
                                  type="button"
                                  disabled={mapCfgSaving || idx === items.length - 1}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveLayerInGroup(groupKey, idx, idx + 1);
                                  }}
                                  aria-label={`将${def.label || def.name}后移`}
                                  className="flex h-5 w-6 items-center justify-center rounded transition-colors hover:bg-primary/10 hover:text-primary disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <span aria-hidden className="material-symbols-outlined text-[14px]">
                                    chevron_right
                                  </span>
                                </button>
                              </div>

                              {selected && (
                                <span
                                  aria-hidden
                                  className="pointer-events-none absolute -right-1.5 -top-1.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-primary text-white shadow-sm"
                                >
                                  <span className="material-symbols-outlined" style={{ fontSize: 12 }}>
                                    check
                                  </span>
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4">
                <LiveTilePreview
                  layer={activeLayerDef}
                  config={cfg}
                  probeSeed={probeSeed}
                  onRetest={() => setProbeSeed((n) => n + 1)}
                />
              </div>
            </div>
          )}
        </Card>
      </section>

      {/* 02 · 访客地图与坐标隐私 */}
      <section>
        <SectionHeader index="02" title="访客地图与坐标隐私" aside="PUBLIC BEHAVIOR" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="gap-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-paper text-primary">
                  <span className="material-symbols-outlined text-[17px]">public</span>
                </span>
                <div>
                  <div className="text-sm font-medium text-primary">前台公开「全球访客」地图</div>
                  <div className="mt-0.5 text-xs text-outline">关闭后仅在后台查看访客分布</div>
                </div>
              </div>
              <Switch
                isSelected={showVisitorMap}
                isDisabled={mapCfgSaving}
                onChange={(v) => saveMapSetting({ show_visitor_map: v ? "true" : "false" })}
                aria-label="公开展示全球访客地图"
              >
                <Switch.Content>
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                </Switch.Content>
              </Switch>
            </div>

            <div className={`border-t border-border-subtle/70 pt-3.5 transition-opacity ${showVisitorMap ? "opacity-100" : "opacity-45"}`}>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-primary">全球访客地图默认底图风格</span>
                <span className="font-mono text-[11px] text-outline uppercase">{visitorTheme}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "light", label: "浅色画廊（Light）", icon: "light_mode" },
                    { id: "dark", label: "深色暗房（Dark）", icon: "dark_mode" },
                  ] as const
                ).map((item) => {
                  const active = visitorTheme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={mapCfgSaving}
                      onClick={() => saveMapSetting({ visitor_map_default_theme: item.id })}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs transition-colors cursor-pointer ${
                        active
                          ? "border-primary bg-primary text-white"
                          : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
                      }`}
                    >
                      <span aria-hidden className="material-symbols-outlined text-[15px]">{item.icon}</span>
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          <Card className="gap-3.5 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-paper text-primary">
                <span className="material-symbols-outlined text-[17px]">shield_lock</span>
              </span>
              <div>
                <div className="text-sm font-medium text-primary">照片详情页 GPS 坐标隐私</div>
                <div className="mt-0.5 text-xs text-outline">控制公开页面的经纬度精度</div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {PRIVACY_OPTIONS.map((opt) => {
                const active = privacyMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={mapCfgSaving}
                    onClick={() => saveMapSetting({ gps_privacy_mode: opt.value })}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer ${
                      active
                        ? "border-primary bg-primary text-on-primary shadow-sm"
                        : "border-border-subtle bg-surface text-primary hover:border-primary/40"
                    }`}
                  >
                    <div className="text-xs font-medium">{opt.label}</div>
                    <div className={`mt-1 text-[11px] leading-4 ${active ? "text-on-primary/75" : "text-outline"}`}>
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* 标记点大小与聚合密度 */}
          <Card className="gap-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-paper text-primary">
                  <span className="material-symbols-outlined text-[17px]">bubble_chart</span>
                </span>
                <span className="text-sm font-medium text-primary">标记点大小与聚合密度</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { label: "不聚合", scale: 0.85, radius: 0 },
                    { label: "细腻", scale: 0.85, radius: 35 },
                    { label: "默认", scale: 1.0, radius: 60 },
                    { label: "紧凑", scale: 1.15, radius: 95 },
                  ] as const
                ).map((preset) => {
                  const active =
                    Math.abs(markerScale - preset.scale) < 0.01 &&
                    clusterRadius === preset.radius;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={mapCfgSaving}
                      onClick={() => void applyMarkerPreset(preset.scale, preset.radius)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors cursor-pointer ${
                        active
                          ? "border-primary bg-primary text-white"
                          : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
              <div className="space-y-3.5 md:col-span-7">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-on-surface-variant">标记点大小</span>
                    <span className="font-mono tabular-nums text-primary">{markerScale.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.7}
                    max={1.5}
                    step={0.05}
                    value={markerScale}
                    onChange={(e) =>
                      setMarkerDraft({
                        dirty: true,
                        scale: Number.parseFloat(e.target.value),
                        radius: clusterRadius,
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-on-surface-variant">聚合半径</span>
                    <span className="font-mono tabular-nums text-primary">
                      {clusterRadius === 0 ? "不聚合" : `${clusterRadius}px`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={120}
                    step={5}
                    value={clusterRadius}
                    onChange={(e) =>
                      setMarkerDraft({
                        dirty: true,
                        scale: markerScale,
                        radius: Number.parseInt(e.target.value, 10),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-primary"
                  />
                </div>

                {markerDraft.dirty && (
                  <div className="flex items-center gap-2 pt-0.5">
                    <Button size="sm" isPending={mapCfgSaving} onPress={() => void saveMarkerDraft()}>
                      保存
                    </Button>
                    <Button
                      size="sm"
                      variant="tertiary"
                      onPress={() => setMarkerDraft({ dirty: false, scale: savedMarkerScale, radius: savedClusterRadius })}
                    >
                      取消
                    </Button>
                  </div>
                )}
              </div>

              {/* 实时比例预览 */}
              <div className="flex h-[108px] items-center justify-center gap-6 rounded-xl border border-border-subtle bg-surface-paper px-4 md:col-span-5">
                <div className="flex flex-col items-center gap-2">
                  <span
                    className="rounded-full border-2 border-[#f8faf8] bg-[#9c4c6e] shadow-sm transition-all"
                    style={{
                      width: Math.max(8, Math.round(12 * markerScale)),
                      height: Math.max(8, Math.round(12 * markerScale)),
                    }}
                  />
                  <span className="font-mono text-[10px] text-outline">单点</span>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <div className="relative flex items-center justify-center">
                    {clusterRadius > 0 && (
                      <span
                        className="pointer-events-none absolute rounded-full border border-dashed border-primary/25 transition-all"
                        style={{
                          width: Math.min(82, Math.max(28, Math.round(clusterRadius * 0.68))),
                          height: Math.min(82, Math.max(28, Math.round(clusterRadius * 0.68))),
                        }}
                      />
                    )}
                    <span
                      className="relative flex items-center justify-center rounded-full border-2 border-[#f8faf8] bg-[#9c4c6e] font-mono font-bold text-white shadow-sm transition-all"
                      style={{
                        width: Math.max(14, Math.round(22 * markerScale)),
                        height: Math.max(14, Math.round(22 * markerScale)),
                        fontSize: Math.max(9, Math.round(11 * markerScale)),
                      }}
                    >
                      22
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-outline">
                    {clusterRadius === 0 ? "独立点" : `簇 · ${clusterRadius}px`}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* 03 · 底图密钥、地名搜索与瓦片源 */}
      <section>
        <SectionHeader index="03" title="底图密钥、地名搜索与瓦片源" aside="CREDENTIALS & GEOCODE" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* 高德 Web 服务 Key */}
          <Card className="gap-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none lg:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-primary">高德地图 Web 服务 Key</span>
              <Chip size="sm" color={amapConfigured ? "success" : "default"} variant="soft">
                <Chip.Label>{amapConfigured ? "已配置" : "未配置"}</Chip.Label>
              </Chip>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
              <TextField
                className="md:col-span-8"
                value={amapKey}
                onChange={(v) => {
                  setAmapKey(v);
                  setAmapDirty(true);
                  setAmapVerify(null);
                }}
              >
                <Label className="text-xs text-on-surface-variant">Key</Label>
                <Input
                  placeholder={
                    amapConfigured
                      ? "不回显当前值；输入即替换，留空清除"
                      : "高德「Web服务」Key（可选）"
                  }
                />
              </TextField>

              <div className="flex flex-wrap items-center justify-between gap-2 md:col-span-4 md:justify-end">
                <HeroLink
                  className="text-primary text-xs mr-auto md:mr-2"
                  href="https://console.amap.com/dev/key/app"
                  target="_blank"
                  rel="noreferrer"
                >
                  高德控制台
                  <HeroLink.Icon />
                </HeroLink>
                <Button size="sm" variant="tertiary" isPending={amapVerifying} onPress={verifyAmapKey}>
                  验证
                </Button>
                <Button size="sm" isDisabled={!amapDirty} isPending={amapSaving} onPress={saveAmapKey}>
                  保存
                </Button>
              </div>
            </div>

            {amapVerify && (
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                  amapVerify.ok
                    ? "border-primary/25 bg-surface-paper"
                    : "border-[var(--danger)]/40 bg-red-50/60"
                }`}
              >
                <span
                  className={`material-symbols-outlined ${amapVerify.ok ? "text-primary" : "text-[var(--danger)]"}`}
                  style={{ fontSize: 17 }}
                >
                  {amapVerify.ok ? "check_circle" : "error"}
                </span>
                <span className={amapVerify.ok ? "text-primary" : "text-[var(--danger)]"}>
                  {amapVerify.detail}
                </span>
              </div>
            )}

            {/* 逆地理编码源切换 + 一键全库对齐 */}
            <div className="flex flex-col gap-3 border-t border-border-subtle/70 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-primary">逆地理编码地名</span>
                <div className="inline-flex rounded-xl border border-border-subtle bg-surface-paper p-0.5">
                  {(
                    [
                      { id: "global", label: "国际英文（默认）" },
                      { id: "amap", label: "高德中文" },
                    ] as const
                  ).map((opt) => {
                    const active = reverseProvider === opt.id;
                    const disabled = mapCfgSaving || (opt.id === "amap" && !amapConfigured);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => saveMapSetting({ reverse_geocode_provider: opt.id })}
                        className={`rounded-lg px-2.5 py-1 text-xs transition-colors ${
                          active
                            ? "bg-primary text-white shadow-xs"
                            : "text-on-surface-variant hover:text-primary"
                        } ${disabled ? "opacity-45 cursor-not-allowed" : "cursor-pointer"}`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button
                size="sm"
                variant="secondary"
                isPending={regeocoding}
                isDisabled={
                  regeocoding ||
                  geoSummary.geotaggedPhotos === 0 ||
                  (reverseProvider === "amap" && !amapConfigured)
                }
                onPress={() => onRegeocodeAll(reverseProvider)}
              >
                <span aria-hidden className="material-symbols-outlined text-[15px]">sync</span>
                {regeocoding ? "对齐中..." : "一键对齐全部地名"}
              </Button>
            </div>
          </Card>

          {/* CARTO Key */}
          <Card className="gap-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-primary">CARTO 底图 API Key</span>
              <Chip size="sm" color={cartoConfigured ? "success" : "warning"} variant="soft">
                <Chip.Label>{cartoConfigured ? "已配置" : "未配置"}</Chip.Label>
              </Chip>
            </div>

            <TextField
              value={cartoKey}
              onChange={(v) => {
                setCartoKey(v);
                setCartoDirty(true);
                setCartoVerify(null);
              }}
            >
              <Label className="text-xs text-on-surface-variant">Key</Label>
              <Input
                placeholder={
                  cartoConfigured
                    ? "不回显当前值；输入即替换，留空即清除"
                    : "尚未配置，CARTO 底图当前带水印"
                }
              />
            </TextField>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-3 text-xs text-outline">
                <HeroLink className="text-primary text-xs" href="https://carto.com/basemaps/apikey/" target="_blank" rel="noreferrer">
                  申请 key
                  <HeroLink.Icon />
                </HeroLink>
                <HeroLink className="text-primary text-xs" href="https://dashboard.basemaps.carto.com" target="_blank" rel="noreferrer">
                  管理 key
                  <HeroLink.Icon />
                </HeroLink>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="tertiary" isPending={cartoVerifying} onPress={verifyCartoKey}>
                  验证
                </Button>
                <Button size="sm" isDisabled={!cartoDirty} isPending={cartoSaving} onPress={saveCartoKey}>
                  保存
                </Button>
              </div>
            </div>

            {cartoVerify && (
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                  cartoVerify.ok
                    ? "border-primary/25 bg-surface-paper"
                    : "border-[var(--danger)]/40 bg-red-50/60"
                }`}
              >
                <span
                  className={`material-symbols-outlined ${cartoVerify.ok ? "text-primary" : "text-[var(--danger)]"}`}
                  style={{ fontSize: 17 }}
                >
                  {cartoVerify.ok ? "check_circle" : "error"}
                </span>
                <span className={cartoVerify.ok ? "text-primary" : "text-[var(--danger)]"}>
                  {cartoVerify.detail}
                </span>
              </div>
            )}
          </Card>

          {/* OSM 瓦片源 */}
          <Card className="gap-3.5 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none">
            <div>
              <div className="text-sm font-medium text-primary">OSM 瓦片源</div>
              <div className="mt-0.5 text-xs text-outline">控制 Streets（OpenStreetMap）图层的瓦片主机</div>
            </div>

            {!mapCfg ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
              </div>
            ) : (
              <RadioGroup
                aria-label="OSM 瓦片源"
                className="gap-2.5 **:data-[slot=radio]:mt-0"
                isDisabled={mapCfgSaving}
                value={cfg.osm_tile_source}
                onChange={(v) => v !== cfg.osm_tile_source && saveMapSetting({ osm_tile_source: String(v) })}
              >
                {OSM_SOURCE_OPTIONS.map((o) => (
                  <Radio key={o.value} value={o.value}>
                    <Radio.Content className="group flex min-h-14 flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl border border-border-subtle px-3.5 py-2.5 text-left transition-colors data-[hovered=true]:border-primary/45 data-[selected=true]:border-primary data-[selected=true]:bg-surface-paper/80 data-[selected=true]:ring-1 data-[selected=true]:ring-primary/50">
                      <Radio.Control>
                        <Radio.Indicator />
                      </Radio.Control>
                      <span className="text-sm font-medium text-primary">{o.label}</span>
                      <code className="font-mono text-xs text-outline">{o.host}</code>
                      {o.warn && (
                        <Chip size="sm" color="warning" variant="soft">
                          <Chip.Label>{o.warn}</Chip.Label>
                        </Chip>
                      )}
                      <Chip size="sm" variant="soft" className="hidden group-data-[selected=true]:inline-flex">
                        <Chip.Label>使用中</Chip.Label>
                      </Chip>
                      <span className="w-full pl-6 text-xs text-outline">{o.note}</span>
                    </Radio.Content>
                  </Radio>
                ))}
              </RadioGroup>
            )}
          </Card>
        </div>
      </section>

      {/* 04 · 自定义 XYZ 底图图层（开源扩展） */}
      <section>
        <SectionHeader index="04" title="自定义 XYZ 底图图层" aside="MAPBOX / MAPTILER / 天地图" />
        <Card className="gap-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-outline">
              填写任意标准 XYZ 瓦片模板（需包含 <code className="font-mono text-primary">{"{z}/{x}/{y}"}</code>），保存后会自动加入前台图层切换器并可设为默认底图。
            </p>
            {cfg.custom_tile_url && (
              <Chip size="sm" color="success" variant="soft">
                <Chip.Label>已启用 · {cfg.custom_tile_name || "Custom"}</Chip.Label>
              </Chip>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
            <TextField
              className="md:col-span-3"
              value={customName}
              onChange={(v) => updateCustom({ name: v })}
            >
              <Label className="text-xs text-on-surface-variant">图层名称</Label>
              <Input placeholder="如 MapTiler / 天地图" />
            </TextField>

            <TextField
              className="md:col-span-6"
              value={customUrl}
              onChange={(v) => updateCustom({ url: v })}
            >
              <Label className="text-xs text-on-surface-variant">XYZ 瓦片模板 URL</Label>
              <Input
                placeholder="https://api.maptiler.com/maps/streets/{z}/{x}/{y}.png?key=YOUR_KEY"
                className="font-mono text-xs"
              />
            </TextField>

            <div className="md:col-span-3">
              <div className="mb-1.5 text-xs text-on-surface-variant">坐标基准</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "wgs84", label: "WGS-84" },
                    { id: "gcj02", label: "GCJ-02" },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => updateCustom({ datum: d.id })}
                    className={`h-9 rounded-lg border font-mono text-xs transition-colors cursor-pointer ${
                      customDatum === d.id
                        ? "border-primary bg-primary text-white"
                        : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <TextField
              className="md:col-span-12"
              value={customAttr}
              onChange={(v) => updateCustom({ attribution: v })}
            >
              <Label className="text-xs text-on-surface-variant">版权归属文案（可选）</Label>
              <Input placeholder="&copy; MapTiler &copy; OpenStreetMap contributors" className="text-xs" />
            </TextField>
          </div>

          {!customUrlValid && (
            <p className="text-xs text-[var(--danger)]">
              URL 需以 http:// 或 https:// 开头，并包含 {"{z}"}、{"{x}"}、{"{y}"} 占位符。
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle/70 pt-3">
            <span className="text-[11px] text-outline">
              提示：国内高德/腾讯系选 GCJ-02，海外 Mapbox/MapTiler/OSM/Stadia 选 WGS-84。
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {cfg.custom_tile_url && (
                <Button size="sm" variant="ghost" isDisabled={mapCfgSaving} onPress={clearCustomTile}>
                  移除自定义图层
                </Button>
              )}
              <Button
                size="sm"
                variant="secondary"
                isDisabled={!customDraft.dirty || !customUrlValid || mapCfgSaving}
                onPress={() => saveCustomTile(false)}
              >
                保存图层
              </Button>
              <Button
                size="sm"
                isDisabled={!customUrlTrimmed || !customUrlValid || mapCfgSaving}
                onPress={() => saveCustomTile(true)}
              >
                保存并设为默认
              </Button>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
