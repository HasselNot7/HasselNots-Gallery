"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { motion } from "motion/react";
import { Popover, ScrollShadow } from "@heroui/react";
import Lightbox, { type LightboxPhoto } from "./Lightbox";
import MapClient, { type FocusRequest, type MapMarker } from "./MapClient";
import VisitorWorldMap from "./VisitorWorldMap";
import { yearColor, yearOf, yearsForLegend } from "@/lib/mapYears";

export interface ExplorerLocation {
  name: string;
  count: number;
  photos: MapMarker[];
}

const toLightboxPhotos = (photos: MapMarker[]): LightboxPhoto[] =>
  photos.map((p) => ({
    id: p.id,
    title: p.title,
    shoot_time: p.shoot_time ?? null,
    camera_model: p.camera,
    camera_make: p.camera_make,
    lens_model: p.lens_model,
    focal_length: p.focal_length,
    aperture: p.aperture,
    shutter_speed: p.shutter_speed,
    iso: p.iso,
    location_name: p.location,
    image_url: p.image_url,
    thumb_url: p.thumbnail,
  }));

const rowButtonClass = (active: boolean) =>
  [
    "relative flex min-w-0 flex-1 items-baseline gap-2 rounded-md text-left",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    active ? "font-medium text-primary" : "text-on-surface",
  ].join(" ");

const VISIBLE_YEAR_LIMIT = 5;

/**
 * 年份刻度档位三态：
 * - quiet：未筛选（全部年份同时展示），每个年份保持清晰图例色与比例曝光条
 * - on：筛选中且命中，以该年份主色轻底 + 描边 + 光环高亮
 * - off：筛选中被排除，整体降透明度并在悬停时复原以便随时勾选回来
 */
type ChipState = "quiet" | "on" | "off";

/**
 * 足迹页的交互容器：持有年份筛选、地点选中与灯箱状态，并渲染头部统计、地图区、
 * 地点列表与底部计数 —— 所有会随筛选变化的数字都出自同一份派生数据。
 * 服务端 page.tsx 只负责取数、HUD 判断与装饰节点。
 */
export default function MapExplorer({
  markers,
  center,
  mapDecorations,
  asideDecor,
  showHud = true,
  initialView = "photos",
  showVisitorMap = true,
  visitorDefaultTheme = "light",
}: {
  markers: MapMarker[];
  center: [number, number];
  mapDecorations?: ReactNode;
  asideDecor?: ReactNode;
  showHud?: boolean;
  initialView?: "photos" | "visitors";
  showVisitorMap?: boolean;
  visitorDefaultTheme?: "light" | "dark";
}) {
  const [viewMode, setViewMode] = useState<"photos" | "visitors">(
    showVisitorMap ? initialView : "photos",
  );
  const [active, setActive] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const switchView = (next: "photos" | "visitors") => {
    setViewMode(next);
    const url = new URL(window.location.href);
    if (next === "visitors") {
      url.searchParams.set("view", "visitors");
    } else {
      url.searchParams.delete("view");
    }
    window.history.replaceState({}, "", url.toString());
  };
  const [focus, setFocus] = useState<FocusRequest | null>(null);
  const [lightbox, setLightbox] = useState<{ photos: LightboxPhoto[]; index: number } | null>(null);
  const [immersive, setImmersive] = useState(false);
  const [immersiveSidebar, setImmersiveSidebar] = useState(false);
  const [journeyOpen, setJourneyOpen] = useState(false);

  // 沉浸模式锁住外层滚动条，并支持按 Esc 退出（灯箱或地图弹窗打开时优先让给它们）
  useEffect(() => {
    if (!immersive) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || lightbox) return;
      if (document.querySelector(".leaflet-popup")) return;
      if (document.querySelector('.scheme-select-shadow[data-hide="false"]')) return;
      if (journeyOpen) {
        setJourneyOpen(false);
        return;
      }
      if (immersiveSidebar) {
        setImmersiveSidebar(false);
        return;
      }
      setImmersive(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [immersive, immersiveSidebar, journeyOpen, lightbox]);
  const rows = useRef<Record<string, HTMLButtonElement | null>>({});
  // 桌面端列表的内滚容器（移动端它是 display:contents，量不出滚动，见下面的 effect）
  const listScroller = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  const allYears = useMemo(() => yearsForLegend(markers), [markers]);
  const [activeYears, setActiveYears] = useState<Set<number>>(() => new Set(yearsForLegend(markers)));
  const showAllYears = activeYears.size === 0 || activeYears.size >= allYears.length;
  const filtering = !showAllYears;

  /**
   * 每个年份的照片总数。刻意不随筛选变化：若算的是"当前可见数"，被排除的年份
   * 会一律显示 0，读起来像数据坏了。它同时给芯片当信息量用。
   */
  const yearCounts = useMemo(() => {
    const acc = new Map<number, number>();
    markers.forEach((m) => {
      const y = yearOf(m.shoot_time);
      if (y !== null) acc.set(y, (acc.get(y) ?? 0) + 1);
    });
    return acc;
  }, [markers]);

  const maxYearCount = useMemo(
    () => Math.max(1, ...Array.from(yearCounts.values())),
    [yearCounts]
  );

  const visibleYears = useMemo(() => allYears.slice(0, VISIBLE_YEAR_LIMIT), [allYears]);
  const archiveYears = useMemo(() => allYears.slice(VISIBLE_YEAR_LIMIT), [allYears]);
  const activeArchiveYears = useMemo(
    () => (filtering ? archiveYears.filter((y) => activeYears.has(y)) : []),
    [filtering, archiveYears, activeYears]
  );

  const toggleArchiveAll = () => {
    if (archiveYears.length === 0) return;
    setActiveYears((prev) => {
      const isAll = prev.size === 0 || prev.size >= allYears.length;
      if (isAll) return new Set(archiveYears);
      const allArchiveOn = archiveYears.every((y) => prev.has(y));
      const next = new Set(prev);
      if (allArchiveOn) {
        archiveYears.forEach((y) => next.delete(y));
      } else {
        archiveYears.forEach((y) => next.add(y));
      }
      return next.size === 0 ? new Set(allYears) : next;
    });
  };

  const filteredMarkers = useMemo(
    () =>
      markers.filter((m) => {
        if (showAllYears) return true;
        const y = yearOf(m.shoot_time);
        // 无年份（shoot_time 为空）的照片不属于任何可筛选的年份，任何选择都不把它藏起来 ——
        // 否则它会从界面消失却仍被总数算过。让它恒在，头部数字也就恒含它，两边永远对得上。
        return y === null || activeYears.has(y);
      }),
    [markers, activeYears, showAllYears]
  );

  // 地点分组从 filteredMarkers 派生：列表、头部统计、底部计数共用这一份
  const locations = useMemo<ExplorerLocation[]>(() => {
    const acc = new Map<string, ExplorerLocation>();
    filteredMarkers.forEach((m) => {
      const name = m.location ?? "Unknown Location";
      const group = acc.get(name);
      if (group) {
        group.photos.push(m);
        group.count++;
      } else {
        acc.set(name, { name, count: 1, photos: [m] });
      }
    });
    return Array.from(acc.values());
  }, [filteredMarkers]);

  const toggleYear = (y: number) =>
    setActiveYears((prev) => {
      // 全选态直接点某一年 = 聚焦看这一年；筛选中再点其他年份则支持多选叠加
      if (prev.size === 0 || prev.size >= allYears.length) {
        return new Set([y]);
      }
      const next = new Set(prev);
      if (next.has(y)) next.delete(y);
      else next.add(y);
      // 全部取消 = 回到全部：不允许出现「地图空了但不知道为什么」
      return next.size === 0 ? new Set(allYears) : next;
    });

  // 选中地点是否还在当前筛选结果里 —— 用派生而不是 useEffect 回写 state：
  // 既避免 set-state-in-effect，也让「筛掉再筛回来」时选中自然复原，
  // 且地图那侧拿到的是 null，不会残留已不可见地点的强调
  const activeName = active !== null && locations.some((l) => l.name === active) ? active : null;

  const openLightbox = (photos: MapMarker[], index: number) =>
    setLightbox({ photos: toLightboxPhotos(photos), index });

  // 列表 -> 地图：切换选中并请求 flyTo（重复点同一项也要重新飞）
  const selectFromList = (name: string) => {
    const next = activeName === name ? null : name;
    setActive(next);
    if (next) {
      seq.current += 1;
      setFocus({ name: next, seq: seq.current });
    }
  };

  // 地图 -> 列表：只切选中态，不反向移动地图视野。
  // name 为 null 表示点击了跨地点的聚合体：视野已离开原选中地点，直接清除选中。
  const selectFromMap = (name: string | null) =>
    setActive((prev) => (name === null || prev === name ? null : name));

  useEffect(() => {
    if (!activeName) return;
    // 只有列表真的是个内滚盒子时才把它滚进视野。移动端列表铺在文档流里，
    // 这时候 scrollIntoView 会去滚整页，用户刚点的地图标记立刻被顶出屏幕。
    // display:contents 的元素 clientHeight/scrollHeight 都是 0，正好据此判断「当前没有内滚」。
    const scroller = listScroller.current;
    if (!scroller || scroller.scrollHeight - scroller.clientHeight < 2) return;
    rows.current[activeName]?.scrollIntoView({ block: "nearest" });
  }, [activeName]);

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key === "Escape") {
      setActive(null);
      setHovered(null);
    }
  };

  return (
    <>
      {/*
        头部：移动端压成一行 —— 标题在左、年份芯片在右，统计行只在 lg 起出现。
        移动端 sticky + backdrop-blur：列表滚走后筛选仍然可达，同时给一个「你在哪」的锚点
        （列表区的「地点」小标题在移动端是有意藏掉的，见下面 :307 那段注释）。
        z-[1100] 要压过 Leaflet 的控件层（.leaflet-top/.leaflet-bottom 是 1000），
        又必须低于底图选择器的弹层（mapLayers.ts 的 10000/10001），否则点开就看不见。
        lg 起用 relative 而不是 static：这层里面的网格底纹是 absolute inset-0，
        头部一旦不再是包含块，那张 40px 网格就会甩到整个页面上去（实测桌面端整页像素差 5.7%）。
      */}
      <section className="sticky top-0 w-full border-b border-primary/15 bg-surface/92 px-3.5 py-2.5 max-lg:z-[1100] max-lg:backdrop-blur-md lg:relative lg:bg-primary-fixed/5 lg:pt-4 lg:pb-3 md:px-grid-margin">
        <div className="relative z-10 flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-6 lg:gap-y-3">
          <div className="flex w-full items-center justify-between gap-x-3 gap-y-2 lg:w-auto lg:justify-start lg:gap-x-5">
            <h1 className="shrink-0 text-lg text-primary uppercase md:text-2xl" style={{ fontFamily: "var(--font-display)" }}>
              {viewMode === "visitors" ? "全球访客" : "影像足迹"}
            </h1>

            {showVisitorMap && (
              <div
                role="tablist"
                aria-label="地图视图切换"
                className="inline-flex shrink-0 items-center rounded-full border border-border-subtle bg-surface/90 p-0.5"
              >
                {(
                  [
                    { id: "photos", label: "拍摄足迹", icon: "photo_camera" },
                    { id: "visitors", label: "全球访客", icon: "public" },
                  ] as const
                ).map((item) => {
                  const isSelected = viewMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => switchView(item.id)}
                      className={`relative inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] sm:px-3 sm:text-xs transition-colors cursor-pointer ${
                        isSelected ? "text-white" : "text-on-surface-variant hover:text-primary"
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="map-view-pill"
                          transition={{ type: "spring", stiffness: 440, damping: 34 }}
                          className="absolute inset-0 rounded-full bg-primary"
                        />
                      )}
                      <span aria-hidden className="relative z-10 material-symbols-outlined text-[14px]">
                        {item.icon}
                      </span>
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {viewMode === "photos" && (
              <div className="hidden flex-wrap items-center gap-x-5 gap-y-1 text-metadata-sm text-on-surface-variant lg:flex">
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-primary">location_on</span>
                  {locations.length} 地点
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-primary">photo_camera</span>
                  {filteredMarkers.length} 照片
                </span>
              </div>
            )}
          </div>

          {viewMode === "photos" && allYears.length > 0 && (
            /*
              一体化光学年份刻度轨道（呼应图库页电影镜头对焦标尺）：
              - 左侧固定「全部」复位锚点，切换筛选时零位移动；
              - 年份间以极细光学分度线分隔，保留与地图标记一致的图例色；
              - 每个年份下方嵌比例曝光条（开方缩放），一眼读出各年份拍摄密度。
            */
            <ScrollShadow orientation="horizontal" hideScrollBar className="w-full min-w-0 lg:w-auto lg:max-w-full">
              <div
                role="group"
                aria-label="按年份筛选"
                className="inline-flex w-max items-center rounded-full border border-primary/12 bg-surface/90 p-1 shadow-[0_1px_3px_rgba(20,20,20,0.04),inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-md"
              >
                {/* 左侧固定锚点：全部 */}
                <button
                  type="button"
                  aria-pressed={!filtering}
                  onClick={() => setActiveYears(new Set(allYears))}
                  className={`relative inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] tracking-[0.06em] transition-colors duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    !filtering
                      ? "text-white"
                      : "text-on-surface-variant hover:bg-primary/[0.05] hover:text-primary"
                  }`}
                >
                  {!filtering && (
                    <motion.span
                      layoutId="map-year-all-pill"
                      transition={{ type: "spring", stiffness: 440, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-primary shadow-[0_1px_3px_rgba(20,20,20,0.18)]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1">
                    {filtering && (
                      <span aria-hidden className="material-symbols-outlined text-[13px] opacity-70">
                        restart_alt
                      </span>
                    )}
                    全部
                  </span>
                </button>

                {/* 雕刻分隔刻度 */}
                <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-primary/12" />

                {/* 年份光学刻度档位（仅外显最近 5 年，更早年份收进右侧归档浮层） */}
                <div className="flex items-center">
                  {visibleYears.map((y, idx) => {
                    const state: ChipState = filtering ? (activeYears.has(y) ? "on" : "off") : "quiet";
                    const color = yearColor(y);
                    const count = yearCounts.get(y) ?? 0;
                    const barPct = Math.max(22, Math.round(Math.sqrt(count / maxYearCount) * 100));
                    const isOn = state === "on";
                    const isOff = state === "off";

                    return (
                      <div key={y} className="flex items-center">
                        {idx > 0 && (
                          <span
                            aria-hidden
                            className="mx-0.5 flex shrink-0 items-center gap-[2px] opacity-60"
                          >
                            <span className="h-1 w-px bg-primary/15" />
                            <span className="h-2.5 w-px bg-primary/20" />
                            <span className="h-1 w-px bg-primary/15" />
                          </span>
                        )}
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          aria-pressed={state !== "off"}
                          onClick={() => toggleYear(y)}
                          style={
                            isOn
                              ? {
                                  backgroundColor: `${color}16`,
                                  boxShadow: `inset 0 0 0 1px ${color}55, 0 1px 4px ${color}14`,
                                }
                              : undefined
                          }
                          className={`group relative flex shrink-0 flex-col items-center justify-center rounded-full px-3 py-1 transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                            isOn
                              ? "text-primary"
                              : isOff
                                ? "text-outline opacity-35 hover:opacity-85 hover:bg-primary/[0.03]"
                                : "text-primary/85 hover:bg-primary/[0.045] hover:text-primary"
                          }`}
                        >
                          <span
                            className="flex items-baseline gap-1.5 leading-none tabular-nums"
                            style={{ fontFamily: "var(--font-display)" }}
                          >
                            {/* 地图图例同色圆点（激活时带柔和同色光环） */}
                            <span
                              aria-hidden
                              className="h-[7px] w-[7px] shrink-0 self-center rounded-full transition-transform duration-300 group-hover:scale-[1.15]"
                              style={{
                                backgroundColor: color,
                                boxShadow: isOn
                                  ? `0 0 0 2.5px ${color}30`
                                  : "0 0 0 1.5px rgba(255,255,255,0.85)",
                              }}
                            />
                            <span className="text-[13px] tracking-[0.03em]">{y}</span>
                            <span
                              className={`text-[10px] transition-colors ${
                                isOn ? "text-primary/70" : "text-outline/80 group-hover:text-primary/65"
                              }`}
                            >
                              {count}
                            </span>
                          </span>

                          {/* 底部比例曝光密度条 */}
                          <span
                            aria-hidden
                            className="mt-1 h-[2px] w-10 overflow-hidden rounded-full bg-primary/[0.07]"
                          >
                            <span
                              className="block h-full rounded-full transition-all duration-500 ease-out"
                              style={{
                                width: `${barPct}%`,
                                backgroundColor: color,
                                opacity: isOn ? 1 : isOff ? 0.25 : 0.65,
                                transform: isOff ? "scaleX(0.45)" : "scaleX(1)",
                                transformOrigin: "left center",
                              }}
                            />
                          </span>
                        </motion.button>
                      </div>
                    );
                  })}
                </div>

                {/* 更早年份归档浮层：仅当年份超过 5 个时出现，顶栏永不撑爆 */}
                {archiveYears.length > 0 && (() => {
                  const archiveHasActive = activeArchiveYears.length > 0;
                  const singleActiveYear = activeArchiveYears.length === 1 ? activeArchiveYears[0] : null;
                  const singleColor = singleActiveYear !== null ? yearColor(singleActiveYear) : null;
                  const archiveMuted = filtering && !archiveHasActive;
                  const allArchiveOn = filtering && archiveYears.every((y) => activeYears.has(y));
                  const oldestYear = archiveYears[archiveYears.length - 1];
                  const newestArchiveYear = archiveYears[0];
                  const rangeLabel =
                    archiveYears.length === 1 ? String(oldestYear) : `${oldestYear} — ${newestArchiveYear}`;

                  return (
                    <>
                      <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-primary/12" />
                      <Popover>
                        <Popover.Trigger
                          aria-label={`展开更早年份（共 ${archiveYears.length} 个）`}
                          style={
                            singleColor
                              ? {
                                  backgroundColor: `${singleColor}16`,
                                  boxShadow: `inset 0 0 0 1px ${singleColor}55, 0 1px 4px ${singleColor}14`,
                                }
                              : archiveHasActive
                                ? {
                                    backgroundColor: "rgba(20,20,20,0.07)",
                                    boxShadow: "inset 0 0 0 1px rgba(20,20,20,0.22)",
                                  }
                                : undefined
                          }
                          className={`group inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                            archiveHasActive
                              ? "text-primary"
                              : archiveMuted
                                ? "text-outline opacity-40 hover:opacity-90 hover:bg-primary/[0.04]"
                                : "text-primary/80 hover:bg-primary/[0.05] hover:text-primary"
                          }`}
                        >
                          {singleActiveYear !== null && singleColor ? (
                            <span
                              className="flex items-baseline gap-1.5 leading-none tabular-nums"
                              style={{ fontFamily: "var(--font-display)" }}
                            >
                              <span
                                aria-hidden
                                className="h-[7px] w-[7px] shrink-0 self-center rounded-full"
                                style={{
                                  backgroundColor: singleColor,
                                  boxShadow: `0 0 0 2.5px ${singleColor}30`,
                                }}
                              />
                              <span className="text-[13px] tracking-[0.03em]">{singleActiveYear}</span>
                              <span className="text-[10px] text-primary/70">
                                {yearCounts.get(singleActiveYear)}
                              </span>
                            </span>
                          ) : (
                            <span className="flex items-center gap-1.5 leading-none">
                              <span aria-hidden className="flex -space-x-1">
                                {(archiveHasActive ? activeArchiveYears : archiveYears)
                                  .slice(0, 3)
                                  .map((y) => (
                                    <span
                                      key={y}
                                      className="h-[7px] w-[7px] rounded-full ring-1 ring-surface"
                                      style={{ backgroundColor: yearColor(y) }}
                                    />
                                  ))}
                              </span>
                              <span className="text-[11px] tracking-[0.04em]">
                                {archiveHasActive ? `更早 · ${activeArchiveYears.length}` : "更早"}
                              </span>
                            </span>
                          )}
                          <span
                            aria-hidden
                            className="material-symbols-outlined text-[15px] opacity-65 transition-transform duration-200 group-data-[expanded=true]:rotate-180"
                          >
                            expand_more
                          </span>
                        </Popover.Trigger>

                        <Popover.Content
                          placement="bottom end"
                          offset={10}
                          className="z-[1500] w-[264px] sm:w-[292px] rounded-2xl border border-primary/12 bg-surface/95 p-3.5 shadow-[0_14px_38px_rgba(20,20,20,0.12)] backdrop-blur-xl"
                        >
                          <Popover.Dialog className="outline-none">
                            <div className="mb-3 flex items-center justify-between gap-2 border-b border-border-subtle/80 pb-2.5">
                              <div className="flex items-baseline gap-2">
                                <Popover.Heading className="text-[11px] font-medium tracking-[0.06em] text-primary">
                                  更早年份
                                </Popover.Heading>
                                <span
                                  className="text-[11px] text-outline tabular-nums"
                                  style={{ fontFamily: "var(--font-display)" }}
                                >
                                  {rangeLabel}
                                </span>
                              </div>
                              {archiveYears.length > 1 && (
                                <button
                                  type="button"
                                  onClick={toggleArchiveAll}
                                  className="rounded-full px-2 py-0.5 text-[11px] text-on-surface-variant transition-colors hover:bg-primary/[0.06] hover:text-primary cursor-pointer"
                                >
                                  {allArchiveOn ? "取消选中" : "全选更早"}
                                </button>
                              )}
                            </div>

                            <div className="grid max-h-[256px] grid-cols-2 gap-2 overflow-y-auto pr-0.5">
                              {archiveYears.map((y) => {
                                const state: ChipState = filtering
                                  ? activeYears.has(y)
                                    ? "on"
                                    : "off"
                                  : "quiet";
                                const color = yearColor(y);
                                const count = yearCounts.get(y) ?? 0;
                                const barPct = Math.max(
                                  18,
                                  Math.round(Math.sqrt(count / maxYearCount) * 100)
                                );
                                const isOn = state === "on";
                                const isOff = state === "off";

                                return (
                                  <button
                                    key={y}
                                    type="button"
                                    aria-pressed={state !== "off"}
                                    onClick={() => toggleYear(y)}
                                    style={
                                      isOn
                                        ? {
                                            backgroundColor: `${color}16`,
                                            boxShadow: `inset 0 0 0 1px ${color}55`,
                                          }
                                        : undefined
                                    }
                                    className={`group flex flex-col gap-1.5 rounded-xl border px-3 py-2 text-left transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                                      isOn
                                        ? "border-transparent text-primary"
                                        : isOff
                                          ? "border-border-subtle/70 bg-surface/60 text-outline opacity-45 hover:opacity-95 hover:border-primary/25"
                                          : "border-border-subtle/80 bg-surface text-primary/90 hover:border-primary/35 hover:bg-primary/[0.025]"
                                    }`}
                                  >
                                    <div
                                      className="flex w-full items-baseline justify-between gap-1.5 leading-none tabular-nums"
                                      style={{ fontFamily: "var(--font-display)" }}
                                    >
                                      <span className="flex items-center gap-1.5">
                                        <span
                                          aria-hidden
                                          className="h-[7px] w-[7px] shrink-0 rounded-full"
                                          style={{
                                            backgroundColor: color,
                                            boxShadow: isOn ? `0 0 0 2.5px ${color}30` : undefined,
                                          }}
                                        />
                                        <span className="text-[14px] tracking-[0.03em]">{y}</span>
                                      </span>
                                      <span
                                        className={`text-[11px] ${
                                          isOn ? "text-primary/75" : "text-outline"
                                        }`}
                                      >
                                        {count}
                                      </span>
                                    </div>
                                    <span
                                      aria-hidden
                                      className="h-[2px] w-full overflow-hidden rounded-full bg-primary/[0.07]"
                                    >
                                      <span
                                        className="block h-full rounded-full transition-all duration-300"
                                        style={{
                                          width: `${barPct}%`,
                                          backgroundColor: color,
                                          opacity: isOn ? 1 : isOff ? 0.3 : 0.7,
                                        }}
                                      />
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </Popover.Dialog>
                        </Popover.Content>
                      </Popover>
                    </>
                  );
                })()}
              </div>
            </ScrollShadow>
          )}
        </div>
      </section>

      {showVisitorMap && viewMode === "visitors" ? (
        <VisitorWorldMap mode="full" defaultTheme={visitorDefaultTheme} />
      ) : (
        <>
      <div
        className={
          immersive
            ? "fixed inset-0 z-[1200] flex flex-col bg-surface"
            : "relative border-y border-primary/15 lg:flex lg:flex-1 lg:min-h-0 lg:flex-col"
        }
      >
        <div
          className={
            immersive
              ? "relative flex flex-1 min-h-0 flex-row"
              : "flex flex-col lg:flex-1 lg:min-h-0 lg:flex-row"
          }
        >
          {/* 窄屏：地图按视口比例给高度，并留 320px 下限防止矮屏手机被压成一条；
              沉浸模式下铺满 100vw × 100dvh，上下导航与状态栏全部收起，地图不卸载、状态无损保留。 */}
          <div
            className={
              immersive
                ? "relative h-full min-h-0 flex-1"
                : "relative h-[62svh] min-h-[320px] lg:h-full lg:min-h-0 lg:flex-1"
            }
          >
            {mapDecorations}

            {/* 左下角沉浸模式悬浮控制（避开左上缩放、顶部搜索、右上/右下底图切换器） */}
            <div className="absolute bottom-4 left-3 z-[650] flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setImmersive((v) => {
                    if (v) setImmersiveSidebar(false);
                    return !v;
                  });
                }}
                aria-pressed={immersive}
                aria-label={immersive ? "退出沉浸模式" : "沉浸模式"}
                title={immersive ? "退出沉浸模式 (Esc)" : "沉浸模式"}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-primary/15 bg-surface/92 px-3 text-xs text-primary backdrop-blur-md shadow-lg transition-colors hover:bg-surface cursor-pointer md:h-9"
              >
                <span aria-hidden className="material-symbols-outlined text-[17px]">
                  {immersive ? "close_fullscreen" : "open_in_full"}
                </span>
                <span>{immersive ? "退出沉浸" : "沉浸"}</span>
              </button>
              {locations.length >= 2 && (
                <button
                  type="button"
                  onClick={() => setJourneyOpen((v) => !v)}
                  aria-pressed={journeyOpen}
                  aria-label={journeyOpen ? "退出轨迹回放" : "时间轨迹回放"}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-xs backdrop-blur-md shadow-lg transition-colors cursor-pointer md:h-9 ${
                    journeyOpen
                      ? "border-tertiary bg-tertiary text-white"
                      : "border-primary/15 bg-surface/92 text-primary hover:bg-surface"
                  }`}
                >
                  <span aria-hidden className="material-symbols-outlined text-[16px]">route</span>
                  <span>轨迹</span>
                </button>
              )}
              {immersive && (
                <button
                  type="button"
                  onClick={() => setImmersiveSidebar((v) => !v)}
                  aria-pressed={immersiveSidebar}
                  aria-label={immersiveSidebar ? "收起地点列表" : "展开地点列表"}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-xs backdrop-blur-md shadow-lg transition-colors cursor-pointer md:h-9 ${
                    immersiveSidebar
                      ? "border-primary bg-primary text-white"
                      : "border-primary/15 bg-surface/92 text-primary hover:bg-surface"
                  }`}
                >
                  <span aria-hidden className="material-symbols-outlined text-[16px]">view_sidebar</span>
                  <span>列表</span>
                </button>
              )}
            </div>

            {/*
              地名搜索（在 MapClient 内）走后端多源检索，不受年份筛选影响：
              它是「定位」用途而非「浏览」用途，点选结果后正常 flyTo，
              即使该处标记已被筛掉也不做任何特殊处理。
            */}
            <MapClient
              markers={filteredMarkers}
              center={center}
              activeLocation={activeName}
              hoveredLocation={hovered}
              focusRequest={focus}
              keyboardEnabled={!lightbox}
              onSelectLocation={selectFromMap}
              journeyOpen={journeyOpen}
              onJourneyOpenChange={setJourneyOpen}
            />
          </div>

          <aside
            aria-hidden={immersive && !immersiveSidebar ? true : undefined}
            className={
              immersive
                ? [
                    "absolute top-3 right-3 bottom-3 z-[660] w-[min(320px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-primary/12 bg-surface/92 backdrop-blur-xl shadow-[0_20px_50px_rgba(20,20,20,0.18)]",
                    "transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[transform,opacity]",
                    immersiveSidebar
                      ? "translate-x-0 opacity-100 pointer-events-auto"
                      : "translate-x-[calc(100%+20px)] opacity-0 pointer-events-none",
                  ].join(" ")
                : "relative w-full glass-panel lg:h-full lg:min-h-0 lg:w-80"
            }
          >
            {!immersive && asideDecor}
            {/*
              移动端把 ScrollShadow 变成 display:contents：盒子不再被生成，于是它的
              overflow-y:auto 与上下 mask 一起消失，列表直接铺进文档流——比「留着盒子
              再逐条否定它的内置行为」干净，也不会多出第二个滚动容器。
              沉浸模式下抽屉固定在视口内，全端统一内部滚动。
            */}
            <ScrollShadow
              ref={listScroller}
              className={immersive ? "h-full" : "h-full max-lg:contents"}
              orientation="vertical"
            >
              <div className="p-4 md:p-6">
                {/* 移动端列表铺进文档流后，这行标题+计数是纯开销：头部已经写着「N 地点」。
                    沉浸抽屉和 lg 起照旧显示。 */}
                <div
                  className={
                    immersive
                      ? "mb-3 flex items-center justify-between gap-2"
                      : "mb-3 hidden items-baseline justify-between gap-2 lg:flex"
                  }
                >
                  <div className="flex items-baseline gap-2">
                    <h2 className="text-label-caps text-outline">地点</h2>
                    <span className="text-metadata-sm text-outline font-mono">{locations.length}</span>
                  </div>
                  {locations.length >= 2 && (
                <button
                  type="button"
                  onClick={() => setJourneyOpen((v) => !v)}
                  aria-pressed={journeyOpen}
                  aria-label={journeyOpen ? "退出轨迹回放" : "时间轨迹回放"}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-xs backdrop-blur-md shadow-lg transition-colors cursor-pointer md:h-9 ${
                    journeyOpen
                      ? "border-tertiary bg-tertiary text-white"
                      : "border-primary/15 bg-surface/92 text-primary hover:bg-surface"
                  }`}
                >
                  <span aria-hidden className="material-symbols-outlined text-[16px]">route</span>
                  <span>轨迹</span>
                </button>
              )}
              {immersive && (
                    <button
                      type="button"
                      onClick={() => setImmersiveSidebar(false)}
                      aria-label="收起地点列表"
                      className="flex h-7 w-7 items-center justify-center rounded-full text-outline transition-colors hover:bg-primary/[0.06] hover:text-primary cursor-pointer"
                    >
                      <span aria-hidden className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  )}
                </div>
                {locations.length === 0 ? (
                  <p className="text-metadata-sm text-outline">
                    {markers.length === 0 ? "暂无带坐标的照片" : "该年份下没有带坐标的照片"}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-3 lg:gap-5" onKeyDown={onKeyDown}>
                    {locations.map((loc) => {
                      const isActive = activeName === loc.name;
                      const overflow = loc.count - 3;
                      return (
                        <li
                          key={loc.name}
                          className="group relative rounded-xl border border-border-subtle/75 bg-surface/90 p-3 shadow-[0_2px_10px_rgba(20,20,20,0.03)] transition-colors duration-300 lg:-mx-2 lg:rounded-lg lg:border-transparent lg:bg-transparent lg:px-2 lg:py-2 lg:shadow-none lg:hover:bg-primary/[0.04]"
                        >
                          {isActive && (
                            <span aria-hidden className="absolute -left-[5px] top-2 bottom-2 w-[3px] rounded-full bg-primary" />
                          )}
                          <div className="mb-1.5 flex items-baseline justify-between gap-2 lg:mb-2">
                            <button
                              type="button"
                              ref={(el) => {
                                rows.current[loc.name] = el;
                              }}
                              aria-pressed={isActive}
                              onClick={() => selectFromList(loc.name)}
                              onMouseEnter={() => setHovered(loc.name)}
                              onMouseLeave={() => setHovered((h) => (h === loc.name ? null : h))}
                              onFocus={() => setHovered(loc.name)}
                              onBlur={() => setHovered((h) => (h === loc.name ? null : h))}
                              className={rowButtonClass(isActive)}
                            >
                              {/* 图标不参与基线对齐：material symbols 与正文的基线度量不同，
                                  self-center 让字身盒对正文字行盒，无需像素补偿 */}
                              <span className="material-symbols-outlined shrink-0 self-center text-[14px] text-primary">
                                location_on
                              </span>
                              <span className="min-w-0 break-words text-metadata-sm transition-colors duration-500 ease-out group-hover:text-primary">
                                {loc.name}
                              </span>
                            </button>
                            {/* 「N 张」是灯箱入口之一：p-1.5 -m-1.5 把命中区向四周扩 6px 而不移动文字 */}
                            <button
                              type="button"
                              onClick={() => openLightbox(loc.photos, 0)}
                              aria-label={`浏览 ${loc.name} 的全部 ${loc.count} 张照片`}
                              className="-m-1.5 inline-flex shrink-0 cursor-pointer items-baseline rounded p-1.5 text-metadata-sm font-mono text-outline underline-offset-2 transition-colors duration-500 ease-out hover:bg-primary/[0.06] hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              {loc.count} 张
                            </button>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {loc.photos.slice(0, 3).map((p, i) => (
                              <div key={p.id} className="relative h-24 lg:h-16">
                                <a
                                  href={`/photo/${p.id}`}
                                  onClick={(e) => {
                                    // 保留 href：Cmd/Ctrl/中键仍然新标签打开详情页
                                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                                    e.preventDefault();
                                    openLightbox(loc.photos, i);
                                  }}
                                  className="group/thumb block h-full w-full overflow-hidden rounded-md ring-1 ring-black/5"
                                >
                                  <img
                                    src={p.thumbnail}
                                    alt={p.title}
                                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover/thumb:scale-[1.04]"
                                  />
                                  {i === 2 && overflow > 0 && (
                                    <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
                                  )}
                                </a>
                                {i === 2 && overflow > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => openLightbox(loc.photos, 3)}
                                    aria-label={`浏览 ${loc.name} 第 4 张起的 ${overflow} 张照片`}
                                    className="absolute bottom-0 right-0 rounded-md p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                                  >
                                    <span className="block rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-mono text-white">
                                      +{overflow}
                                    </span>
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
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

      <div className="flex w-full flex-col justify-between gap-2 border-x border-primary/15 px-4 py-4 text-metadata-sm sm:flex-row sm:items-center md:px-grid-margin">
        <span className="text-on-surface-variant flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full border border-primary/50" />
          <span className="w-4 border-t border-dashed border-primary/25" />
          {/* 未筛选时报总数；筛选中改成「显示 N / 总数」—— 这里只负责表达筛选态，
              不再和头部的「N 照片」重复同一句话 */}
          {filtering
            ? `显示 ${filteredMarkers.length} / ${markers.length}`
            : `${filteredMarkers.length} 张带坐标的照片`}
        </span>
        {showHud && (
          <span className="w-1.5 h-1.5 rounded-full bg-mint-accent border border-primary animate-pulse" />
        )}
      </div>

      {lightbox && (
        <Lightbox
          photos={lightbox.photos}
          index={lightbox.index}
          onClose={() => setLightbox(null)}
          onNavigate={(index) => setLightbox((s) => (s ? { ...s, index } : s))}
        />
      )}
        </>
      )}
    </>
  );
}
