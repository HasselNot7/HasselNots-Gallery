"use client";

import { useState, useCallback, useRef, useEffect, useMemo, Fragment } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Spinner } from "@heroui/react";
import { Photo, PhotoFilters, resolvePhotoUrl } from "@/lib/api-server";
import Lightbox from "@/components/Lightbox";
import Reveal from "@/components/reactbits/Reveal";

const PAGE_SIZE = 24;

function DraggableTimeline({ entries, active, onChange }: { entries: string[]; active: string; onChange: (y: string) => void }) {
  const [dragging, setDragging] = useState(false);
  const tickRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const railRef = useRef<HTMLDivElement>(null);
  const [cursorY, setCursorY] = useState<number | null>(null);

  const groups = useMemo(() => {
    const years = [...new Set(entries.map((e) => e.slice(0, 4)))];
    return years.map((y) => ({ year: y, months: entries.filter((e) => e.startsWith(`${y}-`)) }));
  }, [entries]);

  const activeYear = active.slice(0, 4);
  const activeGroupIdx = Math.max(
    0,
    groups.findIndex((g) => g.year === activeYear)
  );

  // 纵向每个年份/展开月份有独立 Y 坐标，沿左刻度拖拽可顺滑吸附到最近刻度
  const valueFromY = useCallback(
    (clientY: number) => {
      let bestVal = active;
      let bestDist = Infinity;
      tickRefs.current.forEach((el, val) => {
        const rect = el.getBoundingClientRect();
        const dist = Math.abs(clientY - (rect.top + rect.height / 2));
        if (dist < bestDist) {
          bestDist = dist;
          bestVal = val;
        }
      });
      return bestVal;
    },
    [active]
  );

  const cursorFromEvent = (clientY: number) => {
    const cr = railRef.current?.getBoundingClientRect();
    if (!cr) return 0;
    return Math.max(0, Math.min(cr.height, clientY - cr.top));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    setCursorY(cursorFromEvent(e.clientY));
    onChange(valueFromY(e.clientY));
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    setCursorY(cursorFromEvent(e.clientY));
    onChange(valueFromY(e.clientY));
  };

  const stopDragging = () => {
    setDragging(false);
    setCursorY(null);
  };

  if (groups.length === 0) return null;

  return (
    <div className="relative mb-8 w-[112px] select-none py-2">
      {/* 极轻无边框雾面托底：只保暗水纹上的对比度，不画卡片框与阴影 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-3 -inset-y-2 rounded-2xl bg-gradient-to-r from-white/75 via-white/55 to-transparent backdrop-blur-[2px]"
      />

      {/* 顶部极简基准读数：一根细橙红基准线 + YYYY · MM */}
      <div className="relative mb-5 flex items-center gap-2 pl-1">
        <span aria-hidden="true" className="h-[1.5px] w-3 bg-tertiary" />
        <span
          className="text-[10px] tracking-[0.2em] text-primary/70 tabular-nums"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          {active ? active.replace("-", " · ") : activeYear}
        </span>
      </div>

      {/* 无框雕刻刻度标尺（右对齐刻度线，模拟圆柱镜筒侧视景深衰减） */}
      <div ref={railRef} className="relative">
        {/* 拖拽实时橙红指针 */}
        {dragging && cursorY !== null && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 z-30 flex -translate-y-1/2 items-center"
            style={{ top: cursorY }}
          >
            <span className="h-[1.5px] w-7 bg-tertiary" />
            <span className="h-1.5 w-1.5 -ml-0.5 rounded-full bg-tertiary" />
          </div>
        )}

        {/* 左侧刻度拖拽感应条（不遮挡右侧文字点击） */}
        <div
          className="absolute left-0 top-0 bottom-0 z-20 w-7 touch-none cursor-ns-resize"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopDragging}
          onPointerLeave={stopDragging}
          onPointerCancel={stopDragging}
        />

        <div className="relative flex flex-col">
          {groups.map((g, gi) => {
            const isActiveYear = g.year === activeYear;
            const firstMonth = g.months[0];
            const isLastGroup = gi === groups.length - 1;
            const yearDist = Math.abs(gi - activeGroupIdx);
            // 模拟圆柱镜筒远端景深渐淡
            const yearOpacity = isActiveYear ? 1 : Math.max(0.32, 0.72 - yearDist * 0.16);
            const activeMonthIdx = isActiveYear ? g.months.indexOf(active) : -1;

            return (
              <div key={g.year} className="relative">
                {/* 年份主刻度 */}
                <button
                  type="button"
                  ref={(el) => {
                    if (!firstMonth) return;
                    if (el && !isActiveYear) tickRefs.current.set(firstMonth, el);
                    else if (!isActiveYear) tickRefs.current.delete(firstMonth);
                  }}
                  onClick={() => firstMonth && onChange(firstMonth)}
                  aria-current={isActiveYear ? "true" : undefined}
                  style={{ opacity: yearOpacity }}
                  className="group flex h-7 w-full items-center gap-3 text-left transition-opacity duration-300 hover:!opacity-100 cursor-pointer"
                >
                  {/* 右对齐的刻度槽（固定 24px 宽，所有长短刻度右端对齐同一基准线） */}
                  <span aria-hidden="true" className="flex w-6 shrink-0 justify-end">
                    <span
                      className={`block transition-all duration-300 ${
                        isActiveYear
                          ? "h-[1.5px] w-6 bg-primary"
                          : "h-px w-3.5 bg-primary/45 group-hover:w-6 group-hover:bg-primary"
                      }`}
                    />
                  </span>
                  <span
                    className={`leading-none tabular-nums transition-all duration-300 ${
                      isActiveYear
                        ? "text-[26px] font-normal tracking-[-0.02em] text-primary"
                        : "text-[13px] tracking-[0.06em] text-primary/75 group-hover:text-primary"
                    }`}
                    style={{
                      fontFamily: isActiveYear
                        ? "var(--font-display)"
                        : "'JetBrains Mono', monospace",
                    }}
                  >
                    {g.year}
                  </span>
                </button>

                {/* 仅展开当前年份的细分月份刻度 */}
                {isActiveYear && (
                  <div
                    key={`${g.year}-months`}
                    className="my-2 flex flex-col"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    {g.months.map((m, mi) => {
                      const isActiveMonth = m === active;
                      const isLastMonth = mi === g.months.length - 1;
                      const mDist = activeMonthIdx >= 0 ? Math.abs(mi - activeMonthIdx) : 0;
                      const mOpacity = isActiveMonth ? 1 : Math.max(0.35, 0.78 - mDist * 0.1);

                      return (
                        <div key={m}>
                          <button
                            type="button"
                            ref={(el) => {
                              if (el) tickRefs.current.set(m, el);
                              else tickRefs.current.delete(m);
                            }}
                            onClick={() => onChange(m)}
                            aria-current={isActiveMonth ? "date" : undefined}
                            style={{
                              opacity: mOpacity,
                              animation: `tl-rise-in 240ms ${mi * 16}ms cubic-bezier(0.22,1,0.36,1) both`,
                            }}
                            className="group flex h-[22px] w-full items-center gap-3 text-left transition-opacity duration-200 hover:!opacity-100 cursor-pointer"
                          >
                            <span aria-hidden="true" className="flex w-6 shrink-0 items-center justify-end">
                              {isActiveMonth && !dragging ? (
                                <>
                                  <span className="block h-[1.5px] w-6 bg-tertiary" />
                                  <span className="block h-1 w-1 -ml-0.5 rounded-full bg-tertiary" />
                                </>
                              ) : (
                                <span
                                  className={`block transition-all duration-200 ${
                                    isActiveMonth
                                      ? "h-[1.5px] w-5 bg-tertiary"
                                      : "h-px w-2.5 bg-primary/35 group-hover:w-4 group-hover:bg-primary/80"
                                  }`}
                                />
                              )}
                            </span>

                            <span
                              className={`leading-none tabular-nums tracking-[0.12em] transition-colors ${
                                isActiveMonth
                                  ? "text-[13px] font-semibold text-primary"
                                  : "text-[11px] text-primary/70 group-hover:text-primary"
                              }`}
                            >
                              {m.slice(5)}
                            </span>
                          </button>

                          {/* 月份间两格极细游标分度线 */}
                          {!isLastMonth && (
                            <div aria-hidden="true" className="pointer-events-none flex flex-col gap-[3px] py-[2px]">
                              <span className="flex w-6 justify-end">
                                <span className="block h-px w-1.5 bg-primary/15" />
                              </span>
                              <span className="flex w-6 justify-end">
                                <span className="block h-px w-1 bg-primary/12" />
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 年份间 3 格连续微刻度（右对齐，保持连续光学分度质感） */}
                {!isLastGroup && (
                  <div aria-hidden="true" className="pointer-events-none flex flex-col gap-[5px] py-1.5">
                    <span className="flex w-6 justify-end">
                      <span className="block h-px w-1.5 bg-primary/15" />
                    </span>
                    <span className="flex w-6 justify-end">
                      <span className="block h-px w-2.5 bg-primary/22" />
                    </span>
                    <span className="flex w-6 justify-end">
                      <span className="block h-px w-1.5 bg-primary/15" />
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatTime(dateStr: string | null) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function GallerySection({
  initialPhotos,
  initialTotal,
  initialYears = [],
  filters,
}: {
  initialPhotos: Photo[];
  initialTotal: number;
  initialYears?: string[];
  filters?: PhotoFilters;
}) {
  const filterCamera = filters?.camera;
  const filterLens = filters?.lens;
  const filterLocation = filters?.location;
  const activeFilters = [
    filterCamera ? { key: "camera", label: "机身", value: filterCamera } : null,
    filterLens ? { key: "lens", label: "镜头", value: filterLens } : null,
    filterLocation ? { key: "location", label: "地点", value: filterLocation } : null,
  ].filter((x): x is { key: string; label: string; value: string } => x !== null);
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [total, setTotal] = useState(initialTotal);
  const yearOf = (p: Photo) => (p.shoot_time ? p.shoot_time.slice(0, 7) : "");
  const allYears = initialYears.length > 0 ? initialYears : [...new Set(initialPhotos.map(yearOf).filter(Boolean))].sort().reverse();
  const [activeYear, setActiveYear] = useState<string>(allYears[0] ?? "");
  const [loadingMore, setLoadingMore] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [colCount, setColCount] = useState(3); // 首帧与 SSR 一致，挂载后按窗口宽度调整

  useEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      const n = w >= 1536 ? 5 : w >= 1280 ? 4 : w >= 1024 ? 3 : w >= 640 ? 2 : 1;
      setColCount(n);
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);
  const gridRef = useRef<HTMLDivElement>(null);
  const photosRef = useRef(photos);

  const years = allYears;

  const hasMore = photos.length < total;
  const hasMoreRef = useRef(hasMore);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // 无限滚动的 IntersectionObserver 回调要读最新值，因此在提交后同步，而不是 render 期写 ref
  useEffect(() => {
    photosRef.current = photos;
    hasMoreRef.current = hasMore;
  });

  const loadingRef = useRef(false);

  const loadMore = useCallback(async (): Promise<boolean> => {
    if (loadingRef.current) return false;
    loadingRef.current = true;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        published_only: "true",
        skip: String(photosRef.current.length),
        limit: String(PAGE_SIZE),
      });
      if (filterCamera) params.set("camera", filterCamera);
      if (filterLens) params.set("lens", filterLens);
      if (filterLocation) params.set("location", filterLocation);
      const res = await fetch(`/api/photos?${params.toString()}`);
      const data = await res.json();
      setPhotos((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const merged = [...prev, ...data.items.filter((p: Photo) => !seen.has(p.id))];
        photosRef.current = merged;
        return merged;
      });
      setTotal(data.total);
      return data.items.length > 0;
    } catch {
      return false;
    } finally {
      loadingRef.current = false;
      setLoadingMore(false);
    }
  }, [filterCamera, filterLens, filterLocation]);

  const jumpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 程序化跳转期间抑制滚动联动，避免激活态沿滚动路径乱跳；滚动静默后恢复
  const spyHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spyHoldRef = useRef(false);
  const jumpToYear = useCallback((year: string) => {
    setActiveYear(year);
    spyHoldRef.current = true;
    if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
    jumpTimerRef.current = setTimeout(async () => {
      const target = () =>
        gridRef.current?.querySelector(`[data-year="${year}"]`) as HTMLElement | null;
      let el = target();
      while (!el && hasMore) {
        const ok = await loadMore();
        if (!ok) break;
        el = target();
      }
      spyHoldRef.current = true;
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  }, [hasMore, loadMore]);

  useEffect(() => {
    return () => {
      if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
      if (spyHoldTimerRef.current) clearTimeout(spyHoldTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMoreRef.current) loadMore();
      },
      { rootMargin: "600px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore]);

  // 滚动监听：时间线跟随浏览位置，取阈值线以下第一张照片的月份（DOM 序即日期降序）
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        if (spyHoldRef.current) {
          // 程序化滚动进行中：保持目标年月，滚动静默 400ms 后恢复联动
          if (spyHoldTimerRef.current) clearTimeout(spyHoldTimerRef.current);
          spyHoldTimerRef.current = setTimeout(() => {
            spyHoldRef.current = false;
          }, 400);
          return;
        }
        const grid = gridRef.current;
        if (!grid) return;
        for (const el of grid.querySelectorAll("[data-year]")) {
          if (el.getBoundingClientRect().bottom > 180) {
            const y = el.getAttribute("data-year");
            if (y) setActiveYear((prev) => (prev === y ? prev : y));
            break;
          }
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // 移动端月份条：激活项会随滚动联动移到可视区外，把它滚回中间
  const monthBarRef = useRef<HTMLDivElement>(null);
  const monthBtnRefs = useRef(new Map<string, HTMLButtonElement>());
  useEffect(() => {
    const bar = monthBarRef.current;
    const el = monthBtnRefs.current.get(activeYear);
    if (!bar || !el) return;
    const br = bar.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const delta = er.left + er.width / 2 - (br.left + br.width / 2);
    const max = bar.scrollWidth - bar.clientWidth;
    bar.scrollTo({ left: Math.max(0, Math.min(bar.scrollLeft + delta, max)), behavior: "smooth" });
  }, [activeYear]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {activeFilters.map((f) => (
            <span
              key={f.key}
              className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white/85 px-3 py-1 text-metadata-sm text-primary shadow-sm"
              style={{ fontFamily: "'JetBrains Mono', 'Noto Serif SC', monospace" }}
            >
              <span className="text-[10px] uppercase tracking-wider text-outline">{f.label}</span>
              <span className="truncate max-w-[180px] sm:max-w-[260px] font-medium">{f.value}</span>
              <span className="text-[10px] text-outline">· {total} 张</span>
            </span>
          ))}
          {activeFilters.length > 0 && (
            <Link
              href="/gallery"
              className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface px-2.5 py-1 text-metadata-sm text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary"
              style={{ fontFamily: "'JetBrains Mono', 'Noto Serif SC', monospace" }}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[14px]">close</span>
              清除筛选
            </Link>
          )}
        </div>
        <span className="text-label-caps text-outline ml-auto" style={{ fontFamily: "var(--font-sigma)", fontWeight: 500 }}>SORTED BY SHOOT DATE</span>
      </div>

      <div className="flex flex-col md:flex-row md:gap-8 md:items-start">
        {/* 桌面端：左侧镜头对焦刻度尺 */}
        <div className="hidden md:block flex-shrink-0 md:sticky md:top-28">
          <DraggableTimeline entries={years} active={activeYear} onChange={jumpToYear} />
        </div>

        <div className="flex-1 min-w-0">
          {photos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 text-on-surface-variant">
              <span className="material-symbols-outlined text-6xl mb-4">photo_library</span>
              <p className="text-headline-mobile text-on-surface-variant mb-2">No photos yet</p>
            </div>
          ) : (
            <>
              {/* flex 多列瀑布流（不用 CSS columns，避免阴影被碎片裁剪） */}
              <div
                ref={gridRef}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6"
              >
                {(() => {
                  const columns: Photo[][] = Array.from({ length: colCount }, () => []);
                  photos.forEach((p, i) => columns[i % colCount].push(p));
                  return columns.map((col, c) => (
                    <Reveal
                      key={c}
                      delay={(c % 3) * 80}
                      amount={0}
                      className="flex flex-col gap-6 min-w-0"
                    >
                      {col.map((photo) => {
                        const idx = photos.indexOf(photo);
                        const year = yearOf(photo);
                        return (
                          <button
                            key={photo.id}
                            data-year={year}
                            onClick={() => setLightboxIndex(idx)}
                            className="group relative overflow-hidden rounded-xl border border-border-subtle bg-surface block w-full shadow-[0_6px_14px_rgba(0,0,0,0.30),0_22px_52px_rgba(0,0,0,0.38)] transition-all duration-500 ease-out hover:-translate-y-2 hover:border-primary/30 hover:shadow-[0_14px_32px_rgba(0,0,0,0.44),0_44px_88px_rgba(0,0,0,0.50)] scroll-mt-40 text-left cursor-pointer"
                          >
                            <div
                              className="relative w-full overflow-hidden rounded-xl bg-surface-container-low"
                              style={{
                                aspectRatio: photo.image_width && photo.image_height
                                  ? `${photo.image_width} / ${photo.image_height}`
                                  : "4 / 3",
                              }}
                            >
                              <img
                                src={resolvePhotoUrl(photo, true)}
                                alt={photo.title}
                                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                                loading="lazy"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex flex-col justify-end p-4">
                                <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-white/75 translate-y-1.5 group-hover:translate-y-0 transition-transform duration-500 ease-out">
                                  {formatDate(photo.shoot_time)}
                                  {photo.shoot_time && ` · ${formatTime(photo.shoot_time)}`}
                                </span>
                                <div className="mt-1.5 flex items-center justify-between gap-2 translate-y-1.5 group-hover:translate-y-0 transition-transform duration-500 ease-out delay-[30ms]">
                                  <span className="truncate text-[15px] font-medium text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                                    {photo.title || "Untitled"}
                                  </span>
                                  <span className="material-symbols-outlined shrink-0 text-white/90 text-[16px]">open_in_full</span>
                                </div>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </Reveal>
                  ));
                })()}
              </div>

              <div ref={sentinelRef} className="flex items-center justify-center gap-2 mt-12 py-2">
                {loadingMore && <Spinner size="sm" />}
                <span className="text-label-caps text-outline">
                  {loadingMore ? "加载中..." : hasMore ? "继续滚动加载更多" : `已加载全部 ${total} 张`}
                </span>
              </div>
            </>
          )}

          {/* 移动端：底部浮动毛玻璃月份条，滚到页脚时随列尾自然释放，不遮挡 footer */}
          {years.length > 0 && (
            <div className="md:hidden sticky bottom-0 z-30 -mx-4 mt-6 border-t border-primary/10 bg-white/90 backdrop-blur-md pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(20,20,20,0.06)]">
              <div ref={monthBarRef} className="flex items-center gap-0.5 overflow-x-auto px-2" style={{ scrollbarWidth: "none" }}>
                {years.map((y, i) => {
                  const isActive = activeYear === y;
                  const showYear = i === 0 || years[i - 1].slice(0, 4) !== y.slice(0, 4);
                  return (
                    <Fragment key={y}>
                      {showYear && (
                        <span
                          className="flex-shrink-0 pl-2 pr-1 text-[9px] tracking-[0.2em] text-outline"
                          style={{ fontFamily: "'JetBrains Mono', monospace" }}
                        >
                          {y.slice(0, 4)}
                        </span>
                      )}
                      <button
                        ref={(el) => {
                          if (el) monthBtnRefs.current.set(y, el);
                          else monthBtnRefs.current.delete(y);
                        }}
                        onClick={() => jumpToYear(y)}
                        aria-current={isActive ? "date" : undefined}
                        className="group relative flex h-11 min-w-11 flex-shrink-0 items-center justify-center"
                      >
                        <span
                          className={`relative rounded-full px-3 py-1.5 text-[11px] leading-none tabular-nums tracking-widest transition-colors duration-200 ${
                            isActive
                              ? "font-bold text-white"
                              : "text-on-surface-variant group-active:bg-primary/[0.07] group-active:text-primary"
                          }`}
                          style={{ fontFamily: "'JetBrains Mono', monospace" }}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="gallery-mobile-month-pill"
                              transition={{ type: "spring", stiffness: 420, damping: 34 }}
                              className="absolute inset-0 -z-10 rounded-full bg-primary shadow-[0_3px_10px_rgba(20,20,20,0.25)]"
                            />
                          )}
                          {y.slice(5, 7)}
                        </span>
                      </button>
                    </Fragment>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {lightboxIndex !== null && (
        <Lightbox
          photos={photos}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
        />
      )}
    </>
  );
}
