"use client";

import { useEffect, useCallback, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button, Modal, useOverlayState } from "@heroui/react";
import { resolvePhotoUrl } from "@/lib/api-server";
import PhotoFrameModal from "@/components/PhotoFrameModal";
import SlideshowModal from "@/components/SlideshowModal";
import ProgressivePhoto from "@/components/ProgressivePhoto";
import { OPTICAL_EASE } from "@/components/MotionPrimitives";
import { useSiteConfig } from "@/lib/site-config";

export interface LightboxPhoto {
  id: number;
  title: string;
  shoot_time: string | null;
  camera_model: string;
  camera_make?: string;
  lens_model?: string;
  focal_length?: string;
  aperture?: string;
  shutter_speed?: string;
  iso?: string;
  location_name?: string;
  image_url?: string;
  thumb_url?: string;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

export default function Lightbox({
  photos,
  index,
  onClose,
  onNavigate,
  hasMore = false,
  totalCount,
  onNeedMore,
}: {
  photos: LightboxPhoto[];
  index: number;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
  hasMore?: boolean;
  totalCount?: number;
  onNeedMore?: () => void;
}) {
  const photo = photos[index];
  const { show_frame_button } = useSiteConfig();
  const allowFrame = show_frame_button !== "false";
  const [frameOpen, setFrameOpen] = useState(false);
  const [slideshowOpen, setSlideshowOpen] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [zoom, setZoom] = useState<{ photoId: number; scale: number; x: number; y: number }>({
    photoId: photo?.id ?? -1,
    scale: 1,
    x: 0,
    y: 0,
  });
  const [panning, setPanning] = useState(false);
  const reduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const filmstripRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const panRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({ pointerId: null, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });
  const suppressClickRef = useRef(false);

  // 切图自动归零缩放，避免在 useEffect 里同步 setState
  const scale = photo && zoom.photoId === photo.id ? zoom.scale : 1;
  const offsetX = photo && zoom.photoId === photo.id ? zoom.x : 0;
  const offsetY = photo && zoom.photoId === photo.id ? zoom.y : 0;
  const isZoomed = scale > 1.01;

  const setZoomForCurrent = useCallback(
    (nextScale: number, nextX = 0, nextY = 0) => {
      if (!photo) return;
      const clamped = Math.max(MIN_SCALE, Math.min(MAX_SCALE, Number(nextScale.toFixed(2))));
      setZoom({
        photoId: photo.id,
        scale: clamped,
        x: clamped <= 1.01 ? 0 : nextX,
        y: clamped <= 1.01 ? 0 : nextY,
      });
    },
    [photo],
  );

  const resetZoom = useCallback(() => setZoomForCurrent(1, 0, 0), [setZoomForCurrent]);

  const state = useOverlayState({
    isOpen: !!photo,
    onOpenChange: (open) => {
      if (!open && !frameOpen && !slideshowOpen) onClose();
    },
  });

  const goTo = useCallback(
    (nextIdx: number) => {
      if (nextIdx === index) return;
      setDirection(nextIdx > index ? 1 : -1);
      onNavigate(nextIdx);
    },
    [index, onNavigate],
  );

  const prev = useCallback(() => {
    setDirection(-1);
    onNavigate((index - 1 + photos.length) % photos.length);
  }, [index, photos.length, onNavigate]);

  const next = useCallback(() => {
    setDirection(1);
    if (index + 1 >= photos.length) {
      if (hasMore) {
        onNeedMore?.();
        return;
      }
      onNavigate(0);
      return;
    }
    onNavigate(index + 1);
  }, [index, photos.length, hasMore, onNeedMore, onNavigate]);

  // 接近已加载末尾时自动静默续载下一批，实现整库连续翻看
  useEffect(() => {
    if (!photo || !hasMore || !onNeedMore) return;
    if (index >= photos.length - 3) {
      onNeedMore();
    }
  }, [photo, index, photos.length, hasMore, onNeedMore]);

  // 后台静默预加载前后相邻 1 张高清原图，翻页即刻清晰呈现
  useEffect(() => {
    if (!photo || photos.length <= 1) return;
    const timer = window.setTimeout(() => {
      const neighbors: LightboxPhoto[] = [];
      if (index + 1 < photos.length) neighbors.push(photos[index + 1]);
      if (index - 1 >= 0) neighbors.push(photos[index - 1]);
      for (const n of neighbors) {
        const img = new window.Image();
        img.decoding = "async";
        img.src = resolvePhotoUrl(n, false);
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [photo, index, photos]);

  // 底部缩略胶片条自动居中当前帧
  useEffect(() => {
    if (!photo || photos.length <= 1) return;
    filmstripRefs.current[photo.id]?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: "smooth",
    });
  }, [photo, photos.length]);

  // 移动端左右滑动切图（仅 1× 未缩放态生效，放大后让位给单指拖拽细节）
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (isZoomed || e.touches.length > 1) return;
      touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    [isZoomed],
  );

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!touchStart.current || isZoomed) return;
      const dx = e.changedTouches[0].clientX - touchStart.current.x;
      const dy = e.changedTouches[0].clientY - touchStart.current.y;
      touchStart.current = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        e.stopPropagation();
        if (dx < 0) next();
        else prev();
      } else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) {
        e.stopPropagation();
        onClose();
      }
    },
    [isZoomed, next, prev, onClose],
  );

  // 滚轮无级缩放（1× – 4×）
  const onStageWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      e.stopPropagation();
      const factor = Math.exp(-e.deltaY * 0.0022);
      const nextScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale * factor));
      if (nextScale <= 1.02) {
        setZoomForCurrent(1, 0, 0);
        return;
      }
      const ratio = nextScale / scale;
      setZoomForCurrent(nextScale, offsetX * ratio, offsetY * ratio);
    },
    [scale, offsetX, offsetY, setZoomForCurrent],
  );

  // 双击 1× ↔ 2.5× 快速检视细节
  const onImageDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isZoomed) {
        resetZoom();
      } else {
        const rect = stageRef.current?.getBoundingClientRect();
        if (rect) {
          const cx = e.clientX - (rect.left + rect.width / 2);
          const cy = e.clientY - (rect.top + rect.height / 2);
          setZoomForCurrent(2.5, -cx * 0.9, -cy * 0.9);
        } else {
          setZoomForCurrent(2.5, 0, 0);
        }
      }
    },
    [isZoomed, resetZoom, setZoomForCurrent],
  );

  // 放大后拖拽平移细节
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isZoomed || e.button !== 0) return;
    e.stopPropagation();
    panRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: offsetX,
      origY: offsetY,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setPanning(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = panRef.current;
    if (st.pointerId !== e.pointerId) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) st.moved = true;
    const maxPan = 420 * (scale - 1);
    const nx = Math.max(-maxPan, Math.min(maxPan, st.origX + dx));
    const ny = Math.max(-maxPan, Math.min(maxPan, st.origY + dy));
    setZoomForCurrent(scale, nx, ny);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = panRef.current;
    if (st.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (st.moved) {
      suppressClickRef.current = true;
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
    }
    st.pointerId = null;
    setPanning(false);
  };

  useEffect(() => {
    if (frameOpen || slideshowOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "+" || e.key === "=") setZoomForCurrent(scale + 0.5, offsetX, offsetY);
      else if (e.key === "-") setZoomForCurrent(scale - 0.5, offsetX, offsetY);
      else if (e.key === "0") resetZoom();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, frameOpen, slideshowOpen, scale, offsetX, offsetY, setZoomForCurrent, resetZoom]);

  if (!photo) return null;

  const dateStr = photo.shoot_time
    ? new Date(photo.shoot_time).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";

  return (
    <Modal.Backdrop
      variant="transparent"
      isOpen={state.isOpen}
      onOpenChange={state.setOpen}
      className="z-[1500] bg-white/55 dark:bg-[#09090b]/84 backdrop-blur-2xl"
    >
      <Modal.Container size="full">
        <Modal.Dialog
          className="flex h-full flex-col rounded-none bg-transparent p-0 shadow-none"
          onClick={() => {
            if (suppressClickRef.current) return;
            onClose();
          }}
        >
          {/* 顶栏 */}
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 md:px-8 md:py-3.5 text-primary">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="shrink-0 text-metadata-sm tabular-nums text-primary/60"
                style={{ fontFamily: "'JetBrains Mono', 'Noto Serif SC', monospace" }}
              >
                {index + 1} / {totalCount ?? photos.length}
              </span>
              <span
                className="truncate text-body-md text-primary"
                style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}
              >
                {photo.title}
              </span>
              {dateStr && (
                <span
                  className="hidden md:inline shrink-0 text-metadata-sm text-primary/60"
                  style={{ fontFamily: "'JetBrains Mono', 'Noto Serif SC', monospace" }}
                >
                  {dateStr}
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
              {/* 缩放微控件 */}
              <div className="hidden sm:inline-flex items-center gap-0.5 rounded-full border border-primary/12 bg-surface/85 p-0.5 backdrop-blur-md">
                <button
                  type="button"
                  disabled={scale <= MIN_SCALE}
                  onClick={() => setZoomForCurrent(scale - 0.5, offsetX, offsetY)}
                  aria-label="缩小"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-primary/80 transition-colors hover:bg-primary/8 hover:text-primary disabled:opacity-30 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">remove</span>
                </button>
                <button
                  type="button"
                  onClick={resetZoom}
                  title="重置缩放 (0)"
                  className="min-w-[44px] rounded-full px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-primary/85 transition-colors hover:bg-primary/8 cursor-pointer"
                >
                  {Math.round(scale * 100)}%
                </button>
                <button
                  type="button"
                  disabled={scale >= MAX_SCALE}
                  onClick={() => setZoomForCurrent(scale + 0.5, offsetX, offsetY)}
                  aria-label="放大"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-primary/80 transition-colors hover:bg-primary/8 hover:text-primary disabled:opacity-30 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                </button>
              </div>
              {isZoomed && (
                <button
                  type="button"
                  onClick={resetZoom}
                  className="inline-flex sm:hidden items-center rounded-full border border-primary/15 bg-surface/85 px-2.5 py-1 font-mono text-[11px] text-primary"
                >
                  {scale.toFixed(1)}×
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full text-primary transition-colors hover:bg-primary/10 cursor-pointer"
                aria-label="关闭"
              >
                <span className="material-symbols-outlined text-[22px]">close</span>
              </button>
            </div>
          </div>

          {/* 主画幅区：方向感知切图 + 滚轮/双击无级缩放 + 拖拽细节 */}
          <Modal.Body
            ref={stageRef}
            className="relative flex flex-1 items-center justify-center overflow-hidden px-4 md:px-16 pb-1 min-h-0"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            onWheel={onStageWheel}
          >
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={photo.id}
                custom={direction}
                initial={reduced ? false : { opacity: 0, x: direction * 26, scale: 0.985 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, x: direction * -26, scale: 0.985 }}
                transition={{ duration: 0.24, ease: OPTICAL_EASE }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                className={`flex h-full w-full items-center justify-center select-none ${
                  isZoomed ? (panning ? "cursor-grabbing" : "cursor-grab") : ""
                }`}
              >
                <div
                  style={{
                    transform: `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale})`,
                    transition: panning ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onDoubleClick={onImageDoubleClick}
                  className="flex max-h-full max-w-full items-center justify-center will-change-transform"
                >
                  <ProgressivePhoto
                    thumbSrc={resolvePhotoUrl(photo, true)}
                    fullSrc={resolvePhotoUrl(photo, false)}
                    alt={photo.title}
                    className={`max-h-[calc(100dvh-185px)] max-w-full rounded-lg object-contain ring-1 ring-black/10 shadow-[0_14px_40px_rgba(15,15,15,0.16)] ${
                      isZoomed ? "pointer-events-none" : "cursor-zoom-in"
                    }`}
                  />
                </div>
              </motion.div>
            </AnimatePresence>

            {/* 双击缩放直接绑在图片包裹层上 */}
            {!isZoomed && photos.length > 1 && (
              <>
                <div
                  className="hidden md:block absolute left-6 top-1/2 -translate-y-1/2 w-11 h-11"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    isIconOnly
                    variant="ghost"
                    className="w-full h-full rounded-full text-primary [--button-bg:transparent] hover:[--button-bg-hover:color-mix(in_oklab,var(--color-primary)_10%,transparent)]"
                    onPress={prev}
                    aria-label="上一张"
                  >
                    <span className="material-symbols-outlined text-[28px]">chevron_left</span>
                  </Button>
                </div>
                <div
                  className="hidden md:block absolute right-6 top-1/2 -translate-y-1/2 w-11 h-11"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    isIconOnly
                    variant="ghost"
                    className="w-full h-full rounded-full text-primary [--button-bg:transparent] hover:[--button-bg-hover:color-mix(in_oklab,var(--color-primary)_10%,transparent)]"
                    onPress={next}
                    aria-label="下一张"
                  >
                    <span className="material-symbols-outlined text-[28px]">chevron_right</span>
                  </Button>
                </div>
              </>
            )}
          </Modal.Body>

          {/* 底部：微缩胶片条 + EXIF 参数条 + 展框 / 详情 */}
          <Modal.Footer
            className={`flex-col items-center justify-center gap-2 px-3 sm:px-4 pt-1.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] transition-opacity duration-200 ${
              isZoomed ? "opacity-35 hover:opacity-100" : "opacity-100"
            }`}
          >
            {/* 极简暗房缩略胶片条（多图时显示） */}
            {photos.length > 1 && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex max-w-[min(640px,calc(100vw-24px))] items-center gap-1.5 overflow-x-auto rounded-full border border-primary/10 bg-surface/78 px-2 py-1.5 backdrop-blur-md"
                style={{ scrollbarWidth: "none" }}
              >
                {photos.map((item, idx) => {
                  const active = idx === index;
                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        filmstripRefs.current[item.id] = el;
                      }}
                      type="button"
                      onClick={() => goTo(idx)}
                      aria-label={item.title || `第 ${idx + 1} 张`}
                      className={`relative h-9 w-12 shrink-0 overflow-hidden rounded-md transition-all duration-200 cursor-pointer ${
                        active
                          ? "ring-2 ring-primary opacity-100 scale-105"
                          : "opacity-45 hover:opacity-90"
                      }`}
                    >
                      <img
                        src={resolvePhotoUrl(item, true)}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            <div
              onClick={(e) => e.stopPropagation()}
              className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5"
            >
              {(() => {
                const specs = [
                  photo.camera_model,
                  photo.focal_length,
                  photo.aperture,
                  photo.shutter_speed,
                  photo.iso ? `ISO ${photo.iso}` : "",
                ].filter(Boolean);
                if (specs.length === 0) return null;
                return (
                  <div
                    className="max-w-full truncate rounded-full border border-primary/12 bg-surface/85 px-3 py-1 text-[10px] sm:text-[11px] tracking-[0.04em] text-primary/80 backdrop-blur-md tabular-nums"
                    style={{ fontFamily: "'JetBrains Mono', 'Noto Serif SC', monospace" }}
                  >
                    {specs.join(" · ")}
                  </div>
                );
              })()}

              <div className="flex items-center gap-2">
                {photos.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSlideshowOpen(true)}
                    className="inline-flex items-center gap-1.5 text-[11px] px-3.5 py-1.5 bg-surface/90 text-primary border border-primary/20 rounded-full hover:bg-surface transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">slideshow</span>
                    放映
                  </button>
                )}
                {allowFrame && (
                  <button
                    type="button"
                    onClick={() => setFrameOpen(true)}
                    className="inline-flex items-center gap-1.5 text-[11px] px-3.5 py-1.5 bg-surface/90 text-primary border border-primary/20 rounded-full hover:bg-surface transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">filter_frames</span>
                    展框
                  </button>
                )}
                <a
                  href={`/photo/${photo.id}`}
                  className="inline-flex items-center gap-1.5 text-[11px] px-4 py-1.5 bg-primary text-on-primary rounded-full hover:bg-primary-container transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]">open_in_new</span>
                  详情
                </a>
              </div>
            </div>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
      <PhotoFrameModal key={photo.id} photo={photo} isOpen={frameOpen} onClose={() => setFrameOpen(false)} />
      {slideshowOpen && (
        <SlideshowModal
          isOpen={slideshowOpen}
          photos={photos}
          startIndex={index}
          onClose={() => setSlideshowOpen(false)}
        />
      )}
    </Modal.Backdrop>
  );
}
