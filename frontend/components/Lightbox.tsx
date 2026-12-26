"use client";

import { useEffect, useCallback, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button, Modal, useOverlayState } from "@heroui/react";
import { resolvePhotoUrl } from "@/lib/api-server";
import PhotoFrameModal from "@/components/PhotoFrameModal";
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

export default function Lightbox({
  photos,
  index,
  onClose,
  onNavigate,
}: {
  photos: LightboxPhoto[];
  index: number;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}) {
  const photo = photos[index];
  const { show_frame_button } = useSiteConfig();
  const allowFrame = show_frame_button !== "false";
  const [frameOpen, setFrameOpen] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);
  const reduced = useReducedMotion();
  const state = useOverlayState({
    isOpen: !!photo,
    onOpenChange: (open) => {
      if (!open && !frameOpen) onClose();
    },
  });

  const prev = useCallback(() => {
    setDirection(-1);
    onNavigate((index - 1 + photos.length) % photos.length);
  }, [index, photos.length, onNavigate]);

  const next = useCallback(() => {
    setDirection(1);
    onNavigate((index + 1) % photos.length);
  }, [index, photos.length, onNavigate]);

  // 移动端左右滑动切换 / Mobile swipe navigation
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, []);

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!touchStart.current) return;
      const dx = e.changedTouches[0].clientX - touchStart.current.x;
      const dy = e.changedTouches[0].clientY - touchStart.current.y;
      touchStart.current = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        e.stopPropagation();
        if (dx < 0) next();
        else prev();
      } else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) {
        // 移动端下滑关闭灯箱
        e.stopPropagation();
        onClose();
      }
    },
    [next, prev, onClose]
  );

  useEffect(() => {
    if (frameOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, frameOpen]);

  if (!photo) return null;

  const dateStr = photo.shoot_time
    ? new Date(photo.shoot_time).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";

  return (
    // variant 取 transparent 而非 blur：opaque 与 blur 都会带上 bg-backdrop，
    // 会和自定义的 bg-white/40 抢背景色；透明变体让 className 成为唯一来源。
    <Modal.Backdrop
      variant="transparent"
      isOpen={state.isOpen}
      onOpenChange={state.setOpen}
      className="z-[1500] bg-white/40 backdrop-blur-2xl"
    >
      <Modal.Container size="full">
        {/* .modal__dialog 自带 bg-overlay（不透明）与 p-6，会把背后模糊层完全盖住；
            size="full" 只重置了圆角与阴影，背景与内边距必须在这里显式清掉。 */}
        <Modal.Dialog
          className="flex h-full flex-col rounded-none bg-transparent p-0 shadow-none"
          onClick={onClose}
        >
          {/* 顶栏 */}
          <div className="flex items-center justify-between px-3.5 py-2.5 md:px-8 md:py-4 text-primary">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-metadata-sm text-primary/60" style={{ fontFamily: "'JetBrains Mono', 'Noto Serif SC', monospace" }}>
                {index + 1} / {photos.length}
              </span>
              <span className="text-body-md text-primary truncate">{photo.title}</span>
              {dateStr && (
                <span className="text-metadata-sm text-primary/60 hidden md:inline" style={{ fontFamily: "'JetBrains Mono', 'Noto Serif SC', monospace" }}>
                  {dateStr}
                </span>
              )}
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center text-primary hover:bg-primary/10 transition-colors rounded-md"
              aria-label="Close"
            >
              <span className="material-symbols-outlined text-[24px]">close</span>
            </button>
          </div>

          {/* 图片区（方向感知平滑切图，画幅 100% 无遮挡） */}
          <Modal.Body
            className="relative flex flex-1 items-center justify-center overflow-hidden px-4 md:px-16 pb-2 min-h-0"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={photo.id}
                custom={direction}
                initial={reduced ? false : { opacity: 0, x: direction * 30, scale: 0.98 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, x: direction * -30, scale: 0.985 }}
                transition={{ duration: 0.26, ease: OPTICAL_EASE }}
                className="flex h-full w-full items-center justify-center"
              >
                <ProgressivePhoto
                  thumbSrc={resolvePhotoUrl(photo, true)}
                  fullSrc={resolvePhotoUrl(photo, false)}
                  alt={photo.title}
                  className="max-w-full max-h-full object-contain ring-1 ring-black/10 shadow-sm"
                  onClick={(e) => e.stopPropagation()}
                />
              </motion.div>
            </AnimatePresence>

            {/* 移动端用左右滑动切图，隐藏叠在图片上的箭头按钮让画面无遮挡 */}
            <div
              className="hidden md:block absolute left-6 top-1/2 -translate-y-1/2 w-11 h-11"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                isIconOnly
                variant="ghost"
                className="w-full h-full rounded-full text-primary [--button-bg:transparent] hover:[--button-bg-hover:color-mix(in_oklab,var(--color-primary)_10%,transparent)]"
                onPress={prev}
                aria-label="Previous"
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
                aria-label="Next"
              >
                <span className="material-symbols-outlined text-[28px]">chevron_right</span>
              </Button>
            </div>
          </Modal.Body>

          {/* 底部参数读数 + 查看详情与展框导出入口（位于画面之外，不遮挡照片） */}
          <Modal.Footer className="flex-col items-center justify-center gap-2 sm:gap-2.5 px-3 sm:px-4 pt-1.5 sm:pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
                  onClick={(e) => e.stopPropagation()}
                  className="max-w-full truncate rounded-full border border-primary/12 bg-white/78 px-3 sm:px-3.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] tracking-[0.04em] sm:tracking-[0.06em] text-primary/80 backdrop-blur-md tabular-nums"
                  style={{ fontFamily: "'JetBrains Mono', 'Noto Serif SC', monospace" }}
                >
                  {specs.join(" · ")}
                </div>
              );
            })()}
            <div className="flex items-center justify-center gap-2.5 sm:gap-3">
              {allowFrame && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFrameOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-label-caps px-4 py-2 sm:px-5 sm:py-2.5 bg-white/88 text-primary border border-primary/20 rounded-full hover:bg-white transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px] sm:text-[16px]">filter_frames</span>
                  生成展框
                </button>
              )}
              <a
                href={`/photo/${photo.id}`}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-label-caps px-5 py-2 sm:px-6 sm:py-2.5 bg-primary text-white rounded-full hover:bg-primary-container transition-colors"
              >
                <span className="material-symbols-outlined text-[15px] sm:text-[16px]">open_in_new</span>
                查看详情
              </a>
            </div>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
      <PhotoFrameModal key={photo.id} photo={photo} isOpen={frameOpen} onClose={() => setFrameOpen(false)} />
    </Modal.Backdrop>
  );
}
