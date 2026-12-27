"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Skeleton } from "@heroui/react";
import { StageFade } from "@/components/MotionPrimitives";
import YearReviewCuratorModal, { type YearReviewCuration } from "@/components/YearReviewCuratorModal";
import YearPosterModal from "@/components/YearPosterModal";
import { getAuthServerSnapshot, getAuthSnapshot, subscribeAuth } from "@/lib/api";
import { useSiteConfig } from "@/lib/site-config";

interface ReviewPhoto {
  id: number;
  title: string;
  location_name: string;
  latitude: number | null;
  longitude: number | null;
  shoot_time: string | null;
  camera_model: string;
  lens_model: string;
  focal_length: string;
  aperture: string;
  shutter_speed: string;
  iso: string;
  views: number;
  image_url: string;
  thumb_url: string;
}

export interface YearReviewData {
  available_years: number[];
  selected_year: number | "all";
  summary: {
    total_photos: number;
    active_days: number;
    cities_count: number;
    total_distance_km: number;
    total_views: number;
    busiest_month: { month: number; count: number } | null;
  };
  monthly: { month: number; count: number }[];
  hourly: number[];
  time_of_day: { id: string; label: string; hours: string; count: number }[];
  signature: {
    top_camera: { name: string; count: number } | null;
    top_lens: { name: string; count: number } | null;
    top_focal: { name: string; count: number } | null;
    top_aperture: { name: string; count: number } | null;
    median_iso: number | null;
  };
  top_cities: { name: string; count: number }[];
  extremes: {
    north: ReviewPhoto | null;
    south: ReviewPhoto | null;
    east: ReviewPhoto | null;
    west: ReviewPhoto | null;
  };
  cover: ReviewPhoto | null;
  highlights: ReviewPhoto[];
  curation?: YearReviewCuration;
}

const BAND_COLORS: Record<string, string> = {
  dawn: "#c88659",
  day: "#556f84",
  golden: "#d3542e",
  blue: "#395273",
  midnight: "#1a1d24",
};

const EXTREME_META = [
  {
    key: "north",
    en: "NORTH",
    label: "最北端",
    fmt: (p: ReviewPhoto) =>
      p.latitude != null ? `${Math.abs(p.latitude).toFixed(2)}°${p.latitude >= 0 ? "N" : "S"}` : "",
  },
  {
    key: "south",
    en: "SOUTH",
    label: "最南端",
    fmt: (p: ReviewPhoto) =>
      p.latitude != null ? `${Math.abs(p.latitude).toFixed(2)}°${p.latitude >= 0 ? "N" : "S"}` : "",
  },
  {
    key: "east",
    en: "EAST",
    label: "最东端",
    fmt: (p: ReviewPhoto) =>
      p.longitude != null ? `${Math.abs(p.longitude).toFixed(2)}°${p.longitude >= 0 ? "E" : "W"}` : "",
  },
  {
    key: "west",
    en: "WEST",
    label: "最西端",
    fmt: (p: ReviewPhoto) =>
      p.longitude != null ? `${Math.abs(p.longitude).toFixed(2)}°${p.longitude >= 0 ? "E" : "W"}` : "",
  },
] as const;

const DIAL_STEP = 56;

const HERO_PLATE_CLASS =
  "overflow-hidden rounded-2xl border border-border-subtle/80 bg-surface-paper shadow-[0_10px_28px_rgba(0,0,0,0.12),0_22px_54px_rgba(0,0,0,0.10)] max-md:shadow-[0_4px_14px_rgba(0,0,0,0.10)] transition-all duration-500 ease-out group-hover:-translate-y-1 group-hover:border-primary/25 group-hover:shadow-[0_14px_34px_rgba(0,0,0,0.16),0_28px_64px_rgba(0,0,0,0.14)] dark:shadow-none dark:max-md:shadow-none dark:group-hover:shadow-none";

const GRID_PLATE_CLASS =
  "overflow-hidden rounded-xl border border-border-subtle/80 bg-surface-paper shadow-[0_6px_18px_rgba(0,0,0,0.10),0_16px_38px_rgba(0,0,0,0.08)] max-md:shadow-[0_3px_10px_rgba(0,0,0,0.10)] transition-all duration-500 ease-out group-hover:-translate-y-1 group-hover:border-primary/25 group-hover:shadow-[0_12px_28px_rgba(0,0,0,0.15),0_24px_50px_rgba(0,0,0,0.12)] dark:shadow-none dark:max-md:shadow-none dark:group-hover:shadow-none";

function formatPhotoMeta(p: ReviewPhoto): string {
  return [
    p.shoot_time ? p.shoot_time.slice(0, 10).replace(/-/g, ".") : "",
    p.camera_model,
    p.focal_length,
    p.aperture,
  ]
    .filter(Boolean)
    .slice(0, 3)
    .join(" · ");
}

/** 适马年鉴式「左栏标题 + 细竖线 + 右栏画幅」经典瑞士栅格章节容器 */
function EditorialSection({
  title,
  index,
  meta,
  children,
}: {
  title: string;
  index: string;
  meta?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-primary/20 pt-8 md:pt-11">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[172px_minmax(0,1fr)] md:gap-0 lg:grid-cols-[208px_minmax(0,1fr)]">
        <div className="flex items-baseline justify-between gap-3 md:flex-col md:justify-start md:pr-8">
          <div>
            <h2
              className="text-[19px] leading-snug tracking-[0.04em] text-primary md:text-[21px]"
              style={{ fontFamily: "'Noto Serif SC', serif", fontWeight: 600 }}
            >
              {title}
            </h2>
            <div className="mt-1.5 font-mono text-[10px] tracking-[0.22em] text-outline">
              NO.{index}
            </div>
          </div>
          {meta && (
            <div className="font-mono text-[11px] tabular-nums text-outline md:mt-5">
              {meta}
            </div>
          )}
        </div>

        <div className="md:border-l md:border-primary/18 md:pl-10 lg:pl-12">
          {children}
        </div>
      </div>
    </section>
  );
}

/**
 * 极简无框光学对焦刻度条：
 * - 去掉冗余边框、底色与标签，仅留一道基准细线、正中 2px 橙红竖针（无圆点）与滑动刻度数字；
 * - 支持点击、拖拽与滚轮切换年份。
 */
function YearFocusScale({
  years,
  selected,
  onSelect,
}: {
  years: number[];
  selected: number | "all";
  onSelect: (next: string) => void;
}) {
  const items = useMemo(
    () => [
      ...years.map((y) => ({ key: String(y), label: String(y), isAll: false })),
      { key: "all", label: "全部", isAll: true },
    ],
    [years],
  );

  const activeKey = selected === "all" ? "all" : String(selected);
  const activeIndex = useMemo(() => {
    const idx = items.findIndex((it) => it.key === activeKey);
    return idx >= 0 ? idx : 0;
  }, [items, activeKey]);

  const [dragging, setDragging] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const dragRef = useRef<{
    pointerId: number | null;
    startX: number;
    startIdx: number;
    captured: boolean;
  }>({ pointerId: null, startX: 0, startIdx: 0, captured: false });
  const wheelLockRef = useRef(0);

  const displayIndex = dragIndex ?? activeIndex;
  const trackX = -(displayIndex * DIAL_STEP);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (items.length <= 1) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startIdx: activeIndex,
      captured: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (st.pointerId !== e.pointerId) return;
    const deltaX = e.clientX - st.startX;
    if (!st.captured) {
      if (Math.abs(deltaX) < 5) return;
      st.captured = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    const nextIdx = Math.max(0, Math.min(items.length - 1, st.startIdx - deltaX / DIAL_STEP));
    setDragIndex(nextIdx);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (st.pointerId !== e.pointerId) return;
    const wasCaptured = st.captured;
    st.pointerId = null;
    st.captured = false;
    if (wasCaptured) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      const targetIdx = Math.max(
        0,
        Math.min(items.length - 1, Math.round(dragIndex ?? activeIndex)),
      );
      setDragging(false);
      setDragIndex(null);
      if (targetIdx !== activeIndex) {
        onSelect(items[targetIdx].key);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (items.length <= 1) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 12) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 160) return;
    wheelLockRef.current = now;
    const nextIdx = Math.max(
      0,
      Math.min(items.length - 1, activeIndex + (delta > 0 ? 1 : -1)),
    );
    if (nextIdx !== activeIndex) {
      onSelect(items[nextIdx].key);
    }
  };

  if (items.length <= 1) return null;

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onWheel={handleWheel}
      aria-label="年份对焦刻度"
      className={`relative h-[36px] w-[240px] select-none overflow-hidden touch-none ${
        dragging ? "cursor-grabbing" : "cursor-grab"
      }`}
    >
      {/* 极细水平基准线 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent"
      />
      {/* 正中橙红竖向对焦基准针（无圆点） */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 z-20 block h-[11px] w-[2px] -translate-x-1/2 rounded-b-full bg-tertiary"
      />

      <div
        className="relative h-full w-full"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.4) 16%, black 32%, black 68%, rgba(0,0,0,0.4) 84%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.4) 16%, black 32%, black 68%, rgba(0,0,0,0.4) 84%, transparent 100%)",
        }}
      >
        <motion.div
          animate={{ x: trackX }}
          transition={
            dragging
              ? { duration: 0 }
              : { type: "spring", stiffness: 280, damping: 32, mass: 0.75 }
          }
          className="absolute inset-y-0 left-1/2 will-change-transform"
        >
          {/* 相邻年份间的 2 道细微刻度 */}
          {items.slice(0, -1).map((item, idx) => (
            <div
              key={`sub-${item.key}`}
              aria-hidden="true"
              style={{ left: idx * DIAL_STEP, width: DIAL_STEP }}
              className="pointer-events-none absolute top-0 flex justify-evenly"
            >
              <span className="block h-[4px] w-px bg-primary/16" />
              <span className="block h-[4px] w-px bg-primary/16" />
            </div>
          ))}

          {items.map((item, idx) => {
            const absDist = Math.abs(idx - displayIndex);
            const isInFocus = absDist < 0.45;
            const opacity = isInFocus
              ? 1
              : Math.max(0.24, Math.cos(Math.min(absDist / 2.6, 1) * (Math.PI / 2)) * 0.8);

            return (
              <div
                key={item.key}
                style={{ left: idx * DIAL_STEP, width: DIAL_STEP, opacity }}
                className="absolute inset-y-0 -translate-x-1/2"
              >
                <button
                  type="button"
                  onClick={() => onSelect(item.key)}
                  aria-pressed={idx === activeIndex}
                  className="flex h-full w-full flex-col items-center pt-0 cursor-pointer"
                >
                  <span aria-hidden="true" className="flex h-[11px] items-start justify-center">
                    <span
                      className={`block transition-opacity ${
                        isInFocus ? "h-[7px] w-px opacity-0" : "h-[7px] w-px bg-primary/35"
                      }`}
                    />
                  </span>
                  <span
                    className={`mt-1 leading-none tabular-nums ${
                      isInFocus
                        ? "text-[12.5px] font-medium tracking-[0.06em] text-primary"
                        : "text-[11px] tracking-[0.04em] text-outline"
                    }`}
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {item.isAll ? "∞" : item.label}
                  </span>
                </button>
              </div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}

export default function YearReviewView({
  initialData = null,
}: {
  initialData?: YearReviewData | null;
}) {
  const { site_title, site_name } = useSiteConfig();
  const authed = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getAuthServerSnapshot,
  );
  const [yearParam, setYearParam] = useState<string>("latest");
  const [data, setData] = useState<YearReviewData | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [curatorOpen, setCuratorOpen] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const skippedInitialRef = useRef(Boolean(initialData));

  const loadYear = useCallback((target: string) => {
    fetch(`/api/stats/year-review?year=${encodeURIComponent(target)}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: YearReviewData | null) => {
        if (json) setData(json);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (skippedInitialRef.current && yearParam === "latest") {
      skippedInitialRef.current = false;
      return;
    }
    let cancelled = false;
    fetch(`/api/stats/year-review?year=${encodeURIComponent(yearParam)}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: YearReviewData | null) => {
        if (!cancelled && json) setData(json);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [yearParam]);

  const selectYear = (next: string) => {
    if (next === yearParam) return;
    setLoading(true);
    setYearParam(next);
  };

  if (!data) {
    return (
      <div className="space-y-10">
        <Skeleton className="mx-auto h-20 w-80 rounded-xl" />
        <Skeleton className="h-[360px] w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-xl" />
      </div>
    );
  }

  const curation: YearReviewCuration = data.curation ?? {
    brand: "",
    title: "",
    cover_photo_id: null,
    highlight_ids: [],
  };

  const fallbackBrand = (
    site_title?.split(/['’]/)[0]?.trim() ||
    site_name ||
    "GALLERY"
  ).toUpperCase();
  const activeBrand = (curation.brand || fallbackBrand).toUpperCase();
  const yearSuffix =
    data.selected_year === "all" ? "ALL" : `${String(data.selected_year).slice(-2)}'`;
  const defaultMasthead = `${activeBrand} ${yearSuffix}`;
  const customMasthead = curation.title.trim();
  const yearKey = data.selected_year === "all" ? "all" : String(data.selected_year);

  const heroFrame = data.cover ?? data.highlights[0] ?? null;
  const highlightsList = data.cover ? data.highlights : data.highlights.slice(1);
  // 末章压轴宽幅画板：若精选作品 >=3 张且为奇数，将最后一张作为全宽闭幕画幅
  const closingFrame =
    highlightsList.length >= 3 && highlightsList.length % 2 === 1
      ? highlightsList[highlightsList.length - 1]
      : null;
  const galleryPairs = closingFrame ? highlightsList.slice(0, -1) : highlightsList;

  const maxMonth = Math.max(1, ...data.monthly.map((m) => m.count));
  const totalDated = Math.max(1, data.time_of_day.reduce((s, b) => s + b.count, 0));
  const maxHour = Math.max(1, ...data.hourly);
  const extremeEntries = EXTREME_META.map((m) => ({
    ...m,
    photo: data.extremes[m.key],
  })).filter((e): e is (typeof EXTREME_META)[number] & { photo: ReviewPhoto } => Boolean(e.photo));

  return (
    <article
      className={`pb-6 transition-opacity duration-200 ${
        loading ? "opacity-65" : "opacity-100"
      }`}
    >
      {/* 极简巨幅刊头 + 紧贴首条分界线的无框对焦刻度 */}
      <StageFade scaleFrom={1} y={12}>
        <header className="pt-2 pb-3 md:pt-4 md:pb-4">
          <h1
            className="select-none text-center text-[clamp(2.15rem,8.6vw,6.4rem)] leading-[0.96] tracking-[0.06em] text-primary"
            style={{ fontFamily: "var(--font-sigma)", fontWeight: 400 }}
          >
            {customMasthead ? (
              customMasthead
            ) : (
              <>
                <span>{activeBrand}</span>
                <span className="ml-[0.26em] text-primary/90">{yearSuffix}</span>
              </>
            )}
          </h1>

          <div className="mt-7 flex flex-col items-center justify-between gap-3 md:mt-10 md:flex-row md:items-end">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPosterOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface/80 px-3 py-1 text-[11px] text-on-surface-variant backdrop-blur-sm transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">download</span>
                <span>导出海报</span>
              </button>
              {authed && (
                <button
                  type="button"
                  onClick={() => setCuratorOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface/80 px-3 py-1 text-[11px] text-on-surface-variant backdrop-blur-sm transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[14px]">tune</span>
                  <span>自定义</span>
                </button>
              )}
            </div>

            <YearFocusScale
              years={data.available_years}
              selected={data.selected_year}
              onSelect={selectYear}
            />
          </div>
        </header>
      </StageFade>

      <div className="space-y-12 md:space-y-16">

      {/* 01 · 年度封面与核心数字 */}
      <EditorialSection
        title="年度封面"
        index="01"
        meta={`${data.summary.total_photos} FRAMES`}
      >
        <div className="space-y-8">
          {heroFrame && (
            <Link href={`/photo/${heroFrame.id}`} className="group block">
              <div className={HERO_PLATE_CLASS}>
                <img
                  src={heroFrame.image_url || heroFrame.thumb_url}
                  alt={heroFrame.title}
                  className="aspect-[16/10] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                />
              </div>
              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div
                    className="text-lg tracking-[0.03em] text-primary transition-colors group-hover:text-tertiary md:text-xl"
                    style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}
                  >
                    {heroFrame.title || "Untitled"}
                  </div>
                  <div className="mt-1 text-xs text-outline">
                    {[heroFrame.location_name, formatPhotoMeta(heroFrame)].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <span className="font-mono text-[11px] text-outline group-hover:text-primary">
                  VIEW FRAME ↗
                </span>
              </div>
            </Link>
          )}

          {/* 4 列极简建筑标尺数字条 */}
          <div className="grid grid-cols-2 border-y border-primary/14 sm:grid-cols-4">
            {[
              { code: "FRAMES", label: "收录快门", value: data.summary.total_photos.toLocaleString(), unit: "张" },
              { code: "DAYS", label: "举机拍摄", value: data.summary.active_days.toLocaleString(), unit: "天" },
              { code: "CITIES", label: "抵达地点", value: data.summary.cities_count.toLocaleString(), unit: "处" },
              { code: "DISTANCE", label: "城际轨迹", value: data.summary.total_distance_km.toLocaleString(), unit: "km" },
            ].map((item, idx) => (
              <div
                key={item.code}
                className={`py-4 ${
                  idx % 2 === 1 ? "border-l border-primary/12 pl-4 sm:pl-5" : "pr-4"
                } ${idx >= 2 ? "border-t border-primary/12 sm:border-t-0 sm:border-l sm:pl-5" : ""}`}
              >
                <div className="font-mono text-[9.5px] tracking-[0.2em] text-outline">
                  {item.code}
                </div>
                <div
                  className="mt-1.5 flex items-baseline gap-1 text-2xl tabular-nums text-primary md:text-3xl"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  <span>{item.value}</span>
                  <span className="font-mono text-[11px] text-outline">{item.unit}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-on-surface-variant">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </EditorialSection>

      {/* 02 · 快门节拍与光影时段 */}
      <EditorialSection
        title="快门与光影"
        index="02"
        meta={
          data.summary.busiest_month
            ? `PEAK ${String(data.summary.busiest_month.month).padStart(2, "0")}M`
            : undefined
        }
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-7">
            <div className="flex items-baseline justify-between border-b border-primary/10 pb-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-outline">
                MONTHLY CADENCE
              </span>
              {data.summary.busiest_month && (
                <span className="font-mono text-[11px] tabular-nums text-on-surface-variant">
                  {data.summary.busiest_month.month} 月峰值 · {data.summary.busiest_month.count} 张
                </span>
              )}
            </div>

            <div className="grid h-44 grid-cols-12 items-end gap-1.5 pt-6 sm:gap-2.5">
              {data.monthly.map((m) => {
                const pct = m.count > 0 ? Math.max(8, Math.round((m.count / maxMonth) * 100)) : 2;
                const isPeak = data.summary.busiest_month?.month === m.month && m.count > 0;
                return (
                  <div key={m.month} className="group flex h-full flex-col items-center justify-end gap-1.5">
                    <span className="font-mono text-[10px] tabular-nums text-outline opacity-0 transition-opacity group-hover:opacity-100">
                      {m.count}
                    </span>
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className={`w-full rounded-t-[3px] transition-all duration-500 ${
                          isPeak
                            ? "bg-tertiary"
                            : m.count > 0
                              ? "bg-primary/82 group-hover:bg-primary"
                              : "bg-primary/10"
                        }`}
                        style={{ height: `${pct}%` }}
                        title={`${m.month} 月 · ${m.count} 张`}
                      />
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-outline">
                      {String(m.month).padStart(2, "0")}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-5 lg:col-span-5 lg:border-l lg:border-primary/12 lg:pl-8">
            <div className="flex items-baseline justify-between border-b border-primary/10 pb-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-outline">
                DAYLIGHT WINDOW
              </span>
              <span className="font-mono text-[10px] text-outline">24H</span>
            </div>

            <div className="space-y-3">
              {data.time_of_day.map((band) => {
                const pct = Math.round((band.count / totalDated) * 100);
                return (
                  <div key={band.id} className="space-y-1">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="text-primary">
                        {band.label}
                        <span className="ml-1.5 font-mono text-[10px] text-outline">{band.hours}</span>
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-on-surface-variant">
                        {band.count} · {pct}%
                      </span>
                    </div>
                    <div className="h-[3px] w-full overflow-hidden rounded-full bg-primary/[0.08]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${band.count > 0 ? Math.max(3, pct) : 0}%`,
                          backgroundColor: BAND_COLORS[band.id] || "#141414",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-primary/10 pt-3">
              <div className="grid h-7 grid-cols-24 items-end gap-[2px]">
                {data.hourly.map((cnt, h) => (
                  <div
                    key={h}
                    className="rounded-t-[1.5px] bg-primary/65"
                    style={{
                      height: `${cnt > 0 ? Math.max(14, Math.round((cnt / maxHour) * 100)) : 8}%`,
                      opacity: cnt > 0 ? 0.85 : 0.16,
                    }}
                    title={`${String(h).padStart(2, "0")}:00 · ${cnt} 张`}
                  />
                ))}
              </div>
              <div className="mt-1 flex justify-between font-mono text-[9px] text-outline">
                <span>00</span>
                <span>06</span>
                <span>12</span>
                <span>18</span>
                <span>23</span>
              </div>
            </div>
          </div>
        </div>
      </EditorialSection>

      {/* 03 · 光学签名与常驻城市 */}
      <EditorialSection title="光学与城市" index="03" meta="OPTICS & PLACES">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:col-span-7">
            {[
              { code: "BODY", label: "主力机身", value: data.signature.top_camera?.name || "—", sub: data.signature.top_camera ? `${data.signature.top_camera.count} 张` : "" },
              { code: "LENS", label: "主力镜头", value: data.signature.top_lens?.name || "—", sub: data.signature.top_lens ? `${data.signature.top_lens.count} 张` : "" },
              { code: "FOCAL", label: "最爱焦段", value: data.signature.top_focal?.name || "—", sub: data.signature.top_focal ? `${data.signature.top_focal.count} 张` : "" },
              { code: "APERTURE", label: "最爱光圈", value: data.signature.top_aperture?.name || "—", sub: data.signature.top_aperture ? `${data.signature.top_aperture.count} 张` : "" },
              { code: "ISO", label: "中位感光度", value: data.signature.median_iso ? `ISO ${data.signature.median_iso}` : "—", sub: "MEDIAN" },
              { code: "VIEWS", label: "年度浏览", value: data.summary.total_views.toLocaleString(), sub: "TOTAL" },
            ].map((item) => (
              <div key={item.code} className="border-t border-primary/14 pt-3">
                <div className="font-mono text-[9.5px] tracking-[0.18em] text-outline">
                  {item.code} · {item.label}
                </div>
                <div
                  className="mt-1.5 truncate text-[15px] text-primary"
                  style={{ fontFamily: "var(--font-display)" }}
                  title={item.value}
                >
                  {item.value}
                </div>
                {item.sub && <div className="mt-0.5 font-mono text-[10.5px] text-outline">{item.sub}</div>}
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-primary/12 lg:pl-8">
            <div className="flex items-baseline justify-between border-b border-primary/10 pb-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-outline">
                FREQUENT CITIES
              </span>
              <Link href="/map" className="font-mono text-[10.5px] text-outline transition-colors hover:text-primary">
                MAP ↗
              </Link>
            </div>

            {data.top_cities.length === 0 ? (
              <div className="py-6 text-xs text-outline">暂无地理标注</div>
            ) : (
              <div className="mt-3 space-y-3">
                {data.top_cities.map((c) => {
                  const pct = Math.round((c.count / Math.max(1, data.top_cities[0].count)) * 100);
                  return (
                    <Link
                      key={c.name}
                      href={`/gallery?location=${encodeURIComponent(c.name)}`}
                      className="group block space-y-1"
                    >
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="truncate text-primary transition-colors group-hover:text-tertiary">
                          {c.name}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-outline">
                          {c.count} 张
                        </span>
                      </div>
                      <div className="h-[2.5px] w-full overflow-hidden rounded-full bg-primary/[0.08]">
                        <div
                          className="h-full rounded-full bg-primary/75 transition-colors group-hover:bg-tertiary"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </EditorialSection>

      {/* 04 · 地理四极 */}
      {extremeEntries.length > 0 && (
        <EditorialSection title="地理四极" index="04" meta="EXTREMES">
          <div className="grid grid-cols-1 gap-x-7 gap-y-9 sm:grid-cols-2">
            {extremeEntries.map(({ key, en, label, fmt, photo }) => (
              <Link key={key} href={`/photo/${photo.id}`} className="group block">
                <div className={GRID_PLATE_CLASS}>
                  <img
                    src={photo.thumb_url}
                    alt={photo.title}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="mt-3.5 space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2 font-mono text-[11px] tracking-[0.12em] text-tertiary">
                    <span>
                      {en} · {label}
                    </span>
                    <span className="tabular-nums text-outline">{fmt(photo)}</span>
                  </div>
                  <div
                    className="truncate text-[16px] text-primary transition-colors group-hover:text-tertiary"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {photo.location_name || photo.title}
                  </div>
                  <div className="truncate text-[11.5px] text-outline">
                    {formatPhotoMeta(photo)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </EditorialSection>
      )}

      {/* 05 · 年度精选 */}
      {highlightsList.length > 0 && (
        <EditorialSection
          title="年度精选"
          index="05"
          meta={`${highlightsList.length} SELECTED`}
        >
          <div className="space-y-10">
            {galleryPairs.length > 0 && (
              <div className="grid grid-cols-1 gap-x-7 gap-y-9 sm:grid-cols-2">
                {galleryPairs.map((p) => (
                  <Link key={p.id} href={`/photo/${p.id}`} className="group block">
                    <div className={GRID_PLATE_CLASS}>
                      <img
                        src={p.thumb_url}
                        alt={p.title}
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="mt-3.5 space-y-0.5">
                      {p.location_name && (
                        <div className="font-mono text-[10.5px] tracking-[0.06em] text-outline">
                          {p.location_name}
                        </div>
                      )}
                      <div
                        className="truncate text-[16px] text-primary transition-colors group-hover:text-tertiary"
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        {p.title || "Untitled"}
                      </div>
                      <div className="truncate text-[11.5px] text-outline">
                        {formatPhotoMeta(p)}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {closingFrame && (
              <div className="border-t border-primary/14 pt-8">
                <Link href={`/photo/${closingFrame.id}`} className="group block">
                  <div className={HERO_PLATE_CLASS}>
                    <img
                      src={closingFrame.image_url || closingFrame.thumb_url}
                      alt={closingFrame.title}
                      loading="lazy"
                      className="aspect-[16/9] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <div
                        className="text-[17px] text-primary transition-colors group-hover:text-tertiary"
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        {closingFrame.title || "Untitled"}
                      </div>
                      <div className="mt-0.5 text-xs text-outline">
                        {[closingFrame.location_name, formatPhotoMeta(closingFrame)]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-outline group-hover:text-primary">
                      VIEW FRAME ↗
                    </span>
                  </div>
                </Link>
              </div>
            )}

            <div className="flex justify-end border-t border-primary/10 pt-5">
              <Link
                href="/gallery"
                className="font-mono text-[11px] tracking-[0.14em] text-outline transition-colors hover:text-primary"
              >
                ALL FRAMES ↗
              </Link>
            </div>
          </div>
        </EditorialSection>
      )}
      </div>

      {posterOpen && (
        <YearPosterModal
          isOpen={posterOpen}
          data={data}
          masthead={customMasthead || defaultMasthead}
          onClose={() => setPosterOpen(false)}
        />
      )}

      {authed && curatorOpen && (
        <YearReviewCuratorModal
          key={`${yearKey}-${curation.brand}-${curation.title}-${curation.cover_photo_id ?? "auto"}-${curation.highlight_ids.join(",")}`}
          isOpen={curatorOpen}
          yearKey={yearKey}
          defaultBrand={fallbackBrand}
          defaultTitle={defaultMasthead}
          curation={curation}
          currentCover={heroFrame}
          currentHighlights={highlightsList}
          onClose={() => setCuratorOpen(false)}
          onSaved={() => {
            setLoading(true);
            loadYear(yearParam);
          }}
        />
      )}
    </article>
  );
}
