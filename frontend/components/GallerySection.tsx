"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Spinner } from "@heroui/react";
import { Photo, PhotoFilters, resolvePhotoUrl } from "@/lib/api-server";
import Lightbox from "@/components/Lightbox";
import Reveal from "@/components/reactbits/Reveal";

const PAGE_SIZE = 24;

const WINDOW_H = 340;
const CENTER_Y = WINDOW_H / 2;
const STEP = 38;
const MOBILE_STEP = 56;

/**
 * 移动端横向电影镜头对焦刻度环：
 * - 正中橙红竖向基准线固定不动；
 * - 拇指左右搓动、点选刻度或随图库滚动时，整个横向刻度环与底部滚花齿纹同步旋转，
 *   将目标年月旋入中央基准线之下。
 */
function MobileFocusTimeline({
  entries,
  active,
  onChange,
}: {
  entries: string[];
  active: string;
  onChange: (y: string) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const dragStateRef = useRef<{
    pointerId: number | null;
    startX: number;
    startIdx: number;
    captured: boolean;
  }>({ pointerId: null, startX: 0, startIdx: 0, captured: false });

  const activeIndex = useMemo(() => {
    if (entries.length === 0) return 0;
    const idx = entries.indexOf(active);
    return idx >= 0 ? idx : 0;
  }, [entries, active]);

  if (entries.length === 0) return null;

  const displayIndex = dragIndex ?? activeIndex;
  const snappedIndex = Math.max(0, Math.min(entries.length - 1, Math.round(displayIndex)));
  const currentEntry = entries[snappedIndex] ?? entries[0];
  const currentYear = currentEntry.slice(0, 4);
  const currentMonth = currentEntry.slice(5, 7);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (entries.length <= 1) return;
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startIdx: activeIndex,
      captured: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (st.pointerId !== e.pointerId) return;
    const deltaX = e.clientX - st.startX;
    if (!st.captured) {
      if (Math.abs(deltaX) < 5) return;
      st.captured = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    // 向左滑（deltaX < 0）→ 刻度环左旋 → 指向更早月份（index 增大）
    const nextIdx = Math.max(0, Math.min(entries.length - 1, st.startIdx - deltaX / MOBILE_STEP));
    setDragIndex(nextIdx);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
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
        Math.min(entries.length - 1, Math.round(dragIndex ?? activeIndex))
      );
      setDragging(false);
      setDragIndex(null);
      if (targetIdx !== activeIndex) {
        onChange(entries[targetIdx]);
      }
    }
  };

  const trackX = -(displayIndex * MOBILE_STEP);

  return (
    <div className="md:hidden sticky bottom-0 z-30 -mx-3 sm:-mx-4 mt-6 select-none border-t border-primary/12 bg-surface/92 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(20,20,20,0.07)]">
      {/* 顶部极简中央锁定读数 + 左右序号 */}
      <div
        className="flex items-center justify-between px-4 pt-1.5 pb-0.5 tabular-nums"
        style={{ fontFamily: "var(--font-display)" }}
      >
        <span
          className="text-[9px] uppercase tracking-[0.18em] text-outline/75"
          style={{ fontFamily: "var(--font-sigma)", fontWeight: 500 }}
        >
          FOCUS
        </span>
        <div className="flex items-baseline gap-1 leading-none">
          <span className="text-[14px] text-primary">{currentYear}</span>
          <span className="text-[11px] text-tertiary">·{currentMonth}</span>
        </div>
        <span className="text-[10px] tracking-[0.1em] text-outline/75">
          {String(snappedIndex + 1).padStart(2, "0")}/{String(entries.length).padStart(2, "0")}
        </span>
      </div>

      {/* 横向旋转圆柱对焦环视窗 */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className={`relative h-[50px] w-full overflow-hidden touch-none ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        aria-label="移动端镜头对焦环时间线"
      >
        {/* 固定不动的中央焦平面微光槽 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-12 -translate-x-1/2 border-x border-primary/[0.07] bg-primary/[0.025]"
        />

        {/* 固定不动的中央 2.5px 橙红竖向基准指示线（无圆点，呼应桌面端） */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 z-30 -translate-x-1/2"
        >
          <span className="block h-[14px] w-[2.5px] rounded-b-full bg-tertiary shadow-[0_0_8px_rgba(200,75,49,0.35)]" />
        </div>

        {/* 左右圆柱边缘渐隐遮罩 */}
        <div
          className="relative h-full w-full"
          style={{
            maskImage:
              "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 14%, black 28%, black 72%, rgba(0,0,0,0.45) 86%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 14%, black 28%, black 72%, rgba(0,0,0,0.45) 86%, transparent 100%)",
          }}
        >
          {/* 随拇指/滚动同步旋转的刻度带，原点固定在视窗正中 left-1/2 */}
          <motion.div
            animate={{ x: trackX }}
            transition={
              dragging
                ? { duration: 0 }
                : { type: "spring", stiffness: 280, damping: 32, mass: 0.75 }
            }
            className="absolute inset-y-0 left-1/2 will-change-transform"
          >
            {/* 底部同步旋转的细密机械滚花防滑纹 */}
            <div
              aria-hidden="true"
              style={{
                left: -320,
                width: entries.length * MOBILE_STEP + 640,
                backgroundImage:
                  "repeating-linear-gradient(to right, color-mix(in srgb, var(--theme-primary) 24%, transparent) 0px, color-mix(in srgb, var(--theme-primary) 24%, transparent) 1px, transparent 1px, transparent 5px)",
              }}
              className="pointer-events-none absolute bottom-0 h-[5px] opacity-55"
            />

            {entries.map((entry, idx) => {
              const dist = idx - displayIndex;
              const absDist = Math.abs(dist);
              if (absDist > 5.5) return null;

              const year = entry.slice(0, 4);
              const month = entry.slice(5, 7);
              const isYearBoundary = idx === 0 || entries[idx - 1].slice(0, 4) !== year;
              const isInFocus = absDist < 0.45;
              const cylOpacity = isInFocus
                ? 1
                : Math.max(0.2, Math.cos(Math.min(absDist / 4.6, 1) * (Math.PI / 2)) * 0.85);
              const cylScale = isInFocus ? 1 : Math.max(0.86, 1 - absDist * 0.03);

              return (
                <div
                  key={entry}
                  style={{
                    left: idx * MOBILE_STEP,
                    width: MOBILE_STEP,
                    opacity: cylOpacity,
                  }}
                  className="absolute inset-y-0 -translate-x-1/2"
                >
                  <button
                    type="button"
                    onClick={() => onChange(entry)}
                    aria-current={idx === activeIndex ? "date" : undefined}
                    style={{ transform: `scale(${cylScale})`, transformOrigin: "center top" }}
                    className="flex h-full w-full flex-col items-center pt-0 pb-1.5 cursor-pointer"
                  >
                    {/* 顶部雕刻刻度槽：居于中线红针下方时由红针接管 */}
                    <span aria-hidden="true" className="flex h-[14px] items-start justify-center">
                      <span
                        className={`block transition-all duration-200 ${
                          isInFocus
                            ? "h-3 w-[1.5px] bg-transparent"
                            : isYearBoundary
                              ? "h-3 w-[1.5px] bg-primary/65"
                              : "h-2 w-px bg-primary/35"
                        }`}
                      />
                    </span>

                    {/* 月份 + 跨年年份标签 */}
                    <span
                      className="mt-1 flex items-baseline gap-0.5 leading-none tabular-nums"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      <span
                        className={
                          isInFocus
                            ? "text-[14px] font-medium tracking-[0.04em] text-primary"
                            : "text-[12px] tracking-[0.04em] text-primary/75"
                        }
                      >
                        {month}
                      </span>
                      {isYearBoundary && (
                        <span
                          className={`text-[9px] ${
                            isInFocus ? "text-tertiary" : "text-outline/85"
                          }`}
                        >
                          &apos;{year.slice(2)}
                        </span>
                      )}
                    </span>
                  </button>

                  {/* 与下一档之间的两道等距游标微刻度 */}
                  {idx < entries.length - 1 && (
                    <>
                      <span
                        aria-hidden="true"
                        style={{ left: "calc(50% + 18.5px)" }}
                        className="pointer-events-none absolute top-0 block h-1.5 w-px bg-primary/18"
                      />
                      <span
                        aria-hidden="true"
                        style={{ left: "calc(50% + 37.5px)" }}
                        className="pointer-events-none absolute top-0 block h-2 w-px bg-primary/22"
                      />
                    </>
                  )}
                </div>
              );
            })}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/**
 * 真实电影镜头对焦刻度环（Rotary Cinema Focus Barrel）：
 * - 中央橙红基准指示线（witness mark）固定不动；
 * - 页面滚动、手拧拖拽、滚轮微调或点击刻度时，整个圆柱刻度环围绕中线顺滑转动，
 *   将目标年月旋入中央基准线之下；
 * - 固定视窗高度 + 上下圆柱景深衰减，无论未来积累多少年份都不会撑长页面。
 */
function DraggableTimeline({
  entries,
  active,
  onChange,
}: {
  entries: string[];
  active: string;
  onChange: (y: string) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const barrelRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    pointerId: number | null;
    startY: number;
    startIdx: number;
    captured: boolean;
  }>({ pointerId: null, startY: 0, startIdx: 0, captured: false });
  const wheelAccRef = useRef(0);

  const activeIndex = useMemo(() => {
    if (entries.length === 0) return 0;
    const idx = entries.indexOf(active);
    return idx >= 0 ? idx : 0;
  }, [entries, active]);

  const activeIndexRef = useRef(activeIndex);
  const entriesRef = useRef(entries);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    activeIndexRef.current = activeIndex;
    entriesRef.current = entries;
    onChangeRef.current = onChange;
  });

  // 在对焦环上悬停滚轮时逐档旋转，避免与页面主滚动冲突
  useEffect(() => {
    const el = barrelRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const list = entriesRef.current;
      if (list.length <= 1) return;
      e.preventDefault();
      wheelAccRef.current += e.deltaY;
      const threshold = 28;
      if (Math.abs(wheelAccRef.current) < threshold) return;
      const dir = wheelAccRef.current > 0 ? 1 : -1;
      wheelAccRef.current = 0;
      const nextIdx = Math.max(0, Math.min(list.length - 1, activeIndexRef.current + dir));
      if (nextIdx !== activeIndexRef.current) {
        onChangeRef.current(list[nextIdx]);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  if (entries.length === 0) return null;

  const displayIndex = dragIndex ?? activeIndex;
  const snappedIndex = Math.max(0, Math.min(entries.length - 1, Math.round(displayIndex)));
  const currentEntry = entries[snappedIndex] ?? entries[0];
  const currentYear = currentEntry.slice(0, 4);
  const currentMonth = currentEntry.slice(5, 7);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || entries.length <= 1) return;
    dragStateRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      startIdx: activeIndex,
      captured: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (st.pointerId !== e.pointerId) return;
    const deltaY = e.clientY - st.startY;
    if (!st.captured) {
      if (Math.abs(deltaY) < 5) return;
      st.captured = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    // 向上拖（deltaY < 0）→ 刻度环上旋 → 指向更早月份（index 增大）
    const nextIdx = Math.max(0, Math.min(entries.length - 1, st.startIdx - deltaY / STEP));
    setDragIndex(nextIdx);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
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
        Math.min(entries.length - 1, Math.round(dragIndex ?? activeIndex))
      );
      setDragging(false);
      setDragIndex(null);
      if (targetIdx !== activeIndex) {
        onChange(entries[targetIdx]);
      }
    }
  };

  const trackY = CENTER_Y - displayIndex * STEP;

  return (
    <div className="relative mb-8 w-[128px] select-none py-2">
      {/* 极轻无边框雾面托底：保证水波纹上的对比度 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-3 -inset-y-2 rounded-2xl bg-gradient-to-r from-background/88 via-background/65 to-transparent backdrop-blur-[3px]"
      />

      {/* 顶部固定读数窗：统一 Sigma 衬线字体，显示当前锁定年月 */}
      <div className="relative mb-3 pl-2">
        <div
          className="flex items-baseline gap-1 tabular-nums"
          style={{ fontFamily: "var(--font-display)" }}
        >
          <span className="text-[28px] leading-none tracking-[-0.02em] text-primary">
            {currentYear}
          </span>
          <span className="text-[13px] tracking-[0.06em] text-tertiary">
            ·{currentMonth}
          </span>
        </div>
        <div
          className="mt-1 flex items-center gap-1.5 text-[9px] tracking-[0.2em] text-outline/80 uppercase"
          style={{ fontFamily: "var(--font-sigma)", fontWeight: 500 }}
        >
          <span className="h-[1.5px] w-2.5 bg-tertiary" />
          <span>FOCUS</span>
        </div>
      </div>

      {/* 固定高度圆柱对焦环视窗 */}
      <div
        ref={barrelRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        style={{ height: WINDOW_H }}
        className={`relative overflow-hidden touch-none ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        aria-label="镜头对焦环时间线"
      >
        {/* 固定不动的中央焦平面微光带 */}
        <div
          aria-hidden="true"
          style={{ top: CENTER_Y }}
          className="pointer-events-none absolute inset-x-0 z-10 h-9 -translate-y-1/2 rounded-lg border-y border-primary/[0.08] bg-primary/[0.025]"
        />

        {/* 固定不动的中央橙红基准指示线（Witness Mark） */}
        <div
          aria-hidden="true"
          style={{ top: CENTER_Y }}
          className="pointer-events-none absolute left-0 z-30 flex -translate-y-1/2 items-center"
        >
          <span className="h-[2.5px] w-8 rounded-full bg-tertiary shadow-[0_0_8px_rgba(200,75,49,0.35)]" />
        </div>

        {/* 旋转的圆柱刻度带（带上下圆柱边缘渐隐遮罩） */}
        <div
          className="relative h-full w-full"
          style={{
            maskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 14%, black 28%, black 72%, rgba(0,0,0,0.45) 86%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 14%, black 28%, black 72%, rgba(0,0,0,0.45) 86%, transparent 100%)",
          }}
        >
          {/* 旋转中的刻度环主体（含左侧同步旋转的机械滚花齿纹）：拖拽 1:1 跟手，松手/滚动以光学阻尼弹簧旋入 */}
          <motion.div
            animate={{ y: trackY }}
            transition={
              dragging
                ? { duration: 0 }
                : { type: "spring", stiffness: 280, damping: 32, mass: 0.75 }
            }
            className="relative will-change-transform"
          >
            {/* 左侧随刻度带 1:1 同步旋转的细密滚花防滑纹 */}
            <div
              aria-hidden="true"
              style={{
                top: -WINDOW_H,
                height: entries.length * STEP + WINDOW_H * 2,
                backgroundImage:
                  "repeating-linear-gradient(to bottom, color-mix(in srgb, var(--theme-primary) 24%, transparent) 0px, color-mix(in srgb, var(--theme-primary) 24%, transparent) 1px, transparent 1px, transparent 5px)",
              }}
              className="pointer-events-none absolute left-0 w-[5px] opacity-55"
            />

            {entries.map((entry, idx) => {
              const dist = idx - displayIndex;
              const absDist = Math.abs(dist);
              // 仅渲染视窗附近的刻度（即使未来上百个月份也保持极低 DOM 开销）
              if (absDist > 6.5) return null;

              const year = entry.slice(0, 4);
              const month = entry.slice(5, 7);
              const isYearBoundary = idx === 0 || entries[idx - 1].slice(0, 4) !== year;
              const isInFocus = absDist < 0.45;
              // 模拟圆柱侧视余弦照度衰减 + 轻微远端缩放
              const cylOpacity = isInFocus
                ? 1
                : Math.max(0.18, Math.cos(Math.min(absDist / 5.4, 1) * (Math.PI / 2)) * 0.85);
              const cylScale = isInFocus ? 1 : Math.max(0.86, 1 - absDist * 0.028);

              return (
                <div
                  key={entry}
                  style={{
                    top: idx * STEP,
                    height: STEP,
                    opacity: cylOpacity,
                  }}
                  className="absolute inset-x-0 -translate-y-1/2"
                >
                  {/* 月份主刻度按钮 */}
                  <button
                    type="button"
                    onClick={() => onChange(entry)}
                    aria-current={idx === activeIndex ? "date" : undefined}
                    style={{
                      transform: `scale(${cylScale})`,
                      transformOrigin: "left center",
                    }}
                    className="group flex h-full w-full items-center gap-2.5 pl-2.5 text-left transition-colors cursor-pointer"
                  >
                    {/* 右对齐的雕刻刻度槽：中央处于基准线下方时由橙红基准线接管 */}
                    <span aria-hidden="true" className="flex w-6 shrink-0 items-center justify-end">
                      <span
                        className={`block transition-all duration-200 ${
                          isInFocus
                            ? "h-[1.5px] w-5 bg-transparent"
                            : isYearBoundary
                              ? "h-[1.5px] w-5 bg-primary/65 group-hover:bg-primary"
                              : "h-px w-3 bg-primary/35 group-hover:w-5 group-hover:bg-primary/80"
                        }`}
                      />
                    </span>

                    {/* 刻度数字：统一 Sigma 衬线体，年份切换处并列雕刻年份 */}
                    <span
                      className="flex items-baseline gap-1.5 leading-none tabular-nums"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      <span
                        className={`transition-colors duration-200 ${
                          isInFocus
                            ? "text-[16px] font-medium tracking-[0.06em] text-primary"
                            : "text-[13px] tracking-[0.06em] text-primary/75 group-hover:text-primary"
                        }`}
                      >
                        {month}
                      </span>
                      {isYearBoundary && (
                        <span
                          className={`transition-colors duration-200 ${
                            isInFocus
                              ? "text-[11px] tracking-[0.04em] text-tertiary"
                              : "text-[11px] tracking-[0.04em] text-outline/85 group-hover:text-primary/80"
                          }`}
                        >
                          {year}
                        </span>
                      )}
                    </span>
                  </button>

                  {/* 与下一档之间的两道等距游标微刻度（精准三等分 38px 步距） */}
                  {idx < entries.length - 1 && (
                    <>
                      <span
                        aria-hidden="true"
                        style={{ top: "calc(50% + 12.5px)" }}
                        className="pointer-events-none absolute left-2.5 flex w-6 justify-end"
                      >
                        <span className="block h-px w-1.5 bg-primary/18" />
                      </span>
                      <span
                        aria-hidden="true"
                        style={{ top: "calc(50% + 25.5px)" }}
                        className="pointer-events-none absolute left-2.5 flex w-6 justify-end"
                      >
                        <span className="block h-px w-2 bg-primary/22" />
                      </span>
                    </>
                  )}
                </div>
              );
            })}
          </motion.div>
        </div>
      </div>

      {/* 底部极简刻度档位读数 */}
      <div
        className="relative mt-2 flex items-center justify-between pl-2.5 pr-1 text-[10px] tracking-[0.12em] text-outline/75 tabular-nums"
        style={{ fontFamily: "var(--font-display)" }}
      >
        <span>{String(snappedIndex + 1).padStart(2, "0")} / {String(entries.length).padStart(2, "0")}</span>
        <span aria-hidden="true" className="text-[10px] opacity-60">⇅</span>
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

const GALLERY_CACHE_TTL_MS = 10 * 60 * 1000;

interface SavedGalleryState {
  ts: number;
  firstId: number | null;
  scrollY: number;
  photos: Photo[];
  total: number;
  activeYear: string;
  mobileCols: 1 | 2;
}

/** 图库卡片缩略图：首屏高优先级直出 + 轻呼吸暖纸占位 + 解码完成柔和淡入 */
function GalleryThumb({
  src,
  alt,
  eager,
  highPriority,
}: {
  src: string;
  alt: string;
  eager: boolean;
  highPriority: boolean;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      const raf = requestAnimationFrame(() => setLoaded(true));
      return () => cancelAnimationFrame(raf);
    }
  }, [src]);

  return (
    <>
      {!loaded && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 animate-pulse bg-surface-container-low"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={highPriority ? "high" : undefined}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`absolute inset-0 h-full w-full object-cover text-transparent transition-all duration-500 ease-out group-hover:scale-[1.03] ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </>
  );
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
  const storageKey = `gallery_state_v1:${filterCamera ?? ""}|${filterLens ?? ""}|${filterLocation ?? ""}`;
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
  const [mobileCols, setMobileCols] = useState<1 | 2>(2);
  const [desktopCols, setDesktopCols] = useState(3); // 首帧与 SSR 一致，挂载后按窗口宽度调整
  const [isNarrow, setIsNarrow] = useState(false);

  useEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      setIsNarrow(w < 640);
      setDesktopCols(w >= 1536 ? 5 : w >= 1280 ? 4 : w >= 1024 ? 3 : 2);
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);
  const colCount = isNarrow ? mobileCols : desktopCols;
  const gridRef = useRef<HTMLDivElement>(null);
  const photosRef = useRef(photos);
  const totalRef = useRef(total);
  const activeYearRef = useRef(activeYear);
  const mobileColsRef = useRef(mobileCols);

  const years = allYears;

  const hasMore = photos.length < total;
  const hasMoreRef = useRef(hasMore);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // 无限滚动与状态缓存回调要读最新值，因此在提交后同步
  useEffect(() => {
    photosRef.current = photos;
    totalRef.current = total;
    activeYearRef.current = activeYear;
    mobileColsRef.current = mobileCols;
    hasMoreRef.current = hasMore;
  });

  const persistState = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const curPhotos = photosRef.current;
      const payload: SavedGalleryState = {
        ts: Date.now(),
        firstId: curPhotos[0]?.id ?? null,
        scrollY: window.scrollY,
        photos: curPhotos.slice(0, 300),
        total: totalRef.current,
        activeYear: activeYearRef.current,
        mobileCols: mobileColsRef.current,
      };
      window.sessionStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // sessionStorage 满或禁用时静默跳过
    }
  }, [storageKey]);

  // 从照片详情页返回图库时，恢复之前已加载的批次与滚动位置
  useEffect(() => {
    if (typeof window === "undefined") return;
    let raw: string | null = null;
    try {
      raw = window.sessionStorage.getItem(storageKey);
    } catch {
      return;
    }
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as SavedGalleryState;
      const fresh = Date.now() - saved.ts < GALLERY_CACHE_TTL_MS;
      const sameHead = (initialPhotos[0]?.id ?? null) === saved.firstId;
      if (!fresh || !sameHead || !Array.isArray(saved.photos)) return;

      const raf = requestAnimationFrame(() => {
        if (saved.photos.length > initialPhotos.length) {
          setPhotos(saved.photos);
          photosRef.current = saved.photos;
          setTotal(saved.total);
        }
        if (saved.activeYear) setActiveYear(saved.activeYear);
        if (saved.mobileCols === 1 || saved.mobileCols === 2) setMobileCols(saved.mobileCols);
        if (saved.scrollY > 80) {
          requestAnimationFrame(() => {
            window.scrollTo({ top: saved.scrollY, behavior: "instant" as ScrollBehavior });
          });
        }
      });
      return () => cancelAnimationFrame(raf);
    } catch {
      // ignore corrupted storage
    }
  }, [storageKey, initialPhotos]);

  useEffect(() => {
    let saveTimer: ReturnType<typeof setTimeout> | null = null;
    const onScrollSave = () => {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(persistState, 220);
    };
    window.addEventListener("scroll", onScrollSave, { passive: true });
    window.addEventListener("pagehide", persistState);
    return () => {
      if (saveTimer) clearTimeout(saveTimer);
      window.removeEventListener("scroll", onScrollSave);
      window.removeEventListener("pagehide", persistState);
      persistState();
    };
  }, [persistState]);

  const loadingRef = useRef(false);

  const loadMore = useCallback(
    async (untilMonth?: string): Promise<boolean> => {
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
        if (untilMonth) params.set("until_month", untilMonth);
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
    },
    [filterCamera, filterLens, filterLocation],
  );

  const jumpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 程序化跳转期间抑制滚动联动，避免激活态沿滚动路径乱跳；滚动静默后恢复
  const spyHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spyHoldRef = useRef(false);
  const jumpToYear = useCallback(
    (year: string) => {
      setActiveYear(year);
      spyHoldRef.current = true;
      if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
      jumpTimerRef.current = setTimeout(async () => {
        const target = () =>
          gridRef.current?.querySelector(`[data-year="${year}"]`) as HTMLElement | null;
        let el = target();
        if (!el && hasMoreRef.current) {
          // 一次请求直达目标月份，避免旧版串行多页循环拉取
          await loadMore(year);
          await new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          );
          el = target();
        }
        spyHoldRef.current = true;
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    },
    [loadMore],
  );

  // 最短列优先（Greedy Shortest-Column）平衡瀑布流：按真实宽高比分配列，既让底端齐平又让触底续载零跳动
  const columns = useMemo(() => {
    const cols: { photo: Photo; idx: number }[][] = Array.from({ length: colCount }, () => []);
    const heights = new Array<number>(colCount).fill(0);
    photos.forEach((p, idx) => {
      let minCol = 0;
      for (let c = 1; c < colCount; c++) {
        if (heights[c] < heights[minCol]) minCol = c;
      }
      cols[minCol].push({ photo: p, idx });
      const ratio =
        p.image_width && p.image_height
          ? p.image_height / p.image_width
          : 0.75;
      heights[minCol] += Math.min(2.2, Math.max(0.35, ratio)) + 0.08;
    });
    return cols;
  }, [photos, colCount]);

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

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {activeFilters.map((f) => (
            <span
              key={f.key}
              className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-surface/88 px-3 py-1 text-metadata-sm text-primary shadow-sm"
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
        <div className="flex w-full items-center justify-between gap-3 sm:ml-auto sm:w-auto sm:justify-end">
          {/* 移动端专属：单列大图 / 双列瀑布流一键切换 */}
          <div
            role="group"
            aria-label="移动端列数切换"
            className="inline-flex sm:hidden items-center rounded-full border border-border-subtle bg-surface/90 p-0.5 shadow-xs"
          >
            <button
              type="button"
              onClick={() => setMobileCols(2)}
              aria-pressed={mobileCols === 2}
              aria-label="双列瀑布流"
              className={`flex h-7 w-8 items-center justify-center rounded-full transition-colors cursor-pointer ${
                mobileCols === 2 ? "bg-primary text-on-primary" : "text-outline"
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">grid_view</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileCols(1)}
              aria-pressed={mobileCols === 1}
              aria-label="单列大图"
              className={`flex h-7 w-8 items-center justify-center rounded-full transition-colors cursor-pointer ${
                mobileCols === 1 ? "bg-primary text-on-primary" : "text-outline"
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">view_agenda</span>
            </button>
          </div>
          <span className="text-[10px] sm:text-label-caps text-outline" style={{ fontFamily: "var(--font-sigma)", fontWeight: 500 }}>
            SORTED BY SHOOT DATE
          </span>
        </div>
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
              {/* flex 多列最短列优先平衡瀑布流（不用 CSS columns，避免阴影被碎片裁剪） */}
              <div
                ref={gridRef}
                className={`grid ${
                  mobileCols === 1 ? "grid-cols-1 gap-4" : "grid-cols-2 gap-3"
                } sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5`}
              >
                {columns.map((col, c) => (
                  <Reveal
                    key={c}
                    delay={(c % 3) * 80}
                    amount={0}
                    className={`flex flex-col ${mobileCols === 1 ? "gap-4" : "gap-3"} sm:gap-6 min-w-0`}
                  >
                    {col.map(({ photo, idx }) => {
                      const year = yearOf(photo);
                      return (
                        <button
                          key={photo.id}
                          data-year={year}
                          onClick={() => {
                            persistState();
                            setLightboxIndex(idx);
                          }}
                          className="group relative overflow-hidden rounded-xl border border-border-subtle bg-surface block w-full shadow-[0_4px_12px_rgba(0,0,0,0.16),0_10px_24px_rgba(0,0,0,0.14)] sm:shadow-[0_6px_14px_rgba(0,0,0,0.30),0_22px_52px_rgba(0,0,0,0.38)] transition-all duration-500 ease-out hover:-translate-y-2 hover:border-primary/30 hover:shadow-[0_14px_32px_rgba(0,0,0,0.44),0_44px_88px_rgba(0,0,0,0.50)] scroll-mt-40 text-left cursor-pointer"
                        >
                          <div
                            className="relative w-full overflow-hidden rounded-xl bg-surface-container-low"
                            style={{
                              aspectRatio: photo.image_width && photo.image_height
                                ? `${photo.image_width} / ${photo.image_height}`
                                : "4 / 3",
                            }}
                          >
                            <GalleryThumb
                              src={resolvePhotoUrl(photo, true)}
                              alt={photo.title}
                              eager={idx < 8}
                              highPriority={idx < 4}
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
                ))}
              </div>

              <div ref={sentinelRef} className="flex items-center justify-center gap-2 mt-12 py-2">
                {loadingMore && <Spinner size="sm" />}
                <span className="text-label-caps text-outline">
                  {loadingMore ? "加载中..." : hasMore ? "继续滚动加载更多" : `已加载全部 ${total} 张`}
                </span>
              </div>
            </>
          )}

          {/* 移动端：底部横向电影镜头对焦刻度环 */}
          <MobileFocusTimeline entries={years} active={activeYear} onChange={jumpToYear} />
        </div>
      </div>

      {lightboxIndex !== null && (
        <Lightbox
          photos={photos}
          index={lightboxIndex}
          hasMore={hasMore}
          totalCount={total}
          onNeedMore={() => void loadMore()}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
        />
      )}
    </>
  );
}
