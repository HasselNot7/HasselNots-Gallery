"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { resolvePhotoUrl } from "@/lib/api-server";

export interface SlideshowPhoto {
  id: number;
  title: string;
  shoot_time?: string | null;
  camera_model?: string;
  focal_length?: string;
  aperture?: string;
  shutter_speed?: string;
  iso?: string;
  location_name?: string;
  image_url?: string;
  thumb_url?: string;
}

const PACES = [5, 8, 12] as const;
type PaceSec = (typeof PACES)[number];

/**
 * 暗房影院级全屏幻灯片放映器：
 * - 纯黑暗房画布 + 柔和 Ken Burns 缓慢光学推镜 + 丝滑淡入交叉过渡；
 * - 支持 5s / 8s / 12s 节奏切换、暂停/继续（Space）、左右切图、浏览器全屏（F）与静置自动隐藏控制条。
 */
export default function SlideshowModal({
  isOpen,
  photos,
  startIndex = 0,
  title,
  onClose,
}: {
  isOpen: boolean;
  photos: SlideshowPhoto[];
  startIndex?: number;
  title?: string;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(startIndex);
  const [playing, setPlaying] = useState(true);
  const [paceSec, setPaceSec] = useState<PaceSec>(8);
  const [hudVisible, setHudVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const safeIndex = photos.length > 0 ? ((index % photos.length) + photos.length) % photos.length : 0;
  const current = photos[safeIndex];

  const wakeHud = useCallback(() => {
    setHudVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setHudVisible(false);
    }, 2600);
  }, []);

  const goNext = useCallback(() => {
    if (photos.length <= 1) return;
    setIndex((i) => (i + 1) % photos.length);
  }, [photos.length]);

  const goPrev = useCallback(() => {
    if (photos.length <= 1) return;
    setIndex((i) => (i - 1 + photos.length) % photos.length);
  }, [photos.length]);

  const toggleFullscreen = useCallback(() => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      rootRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleClose = useCallback(() => {
    if (typeof document !== "undefined" && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    onClose();
  }, [onClose]);

  // 监听原生全屏变化
  useEffect(() => {
    if (!isOpen) return;
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, [isOpen]);

  // 自动轮播定时器
  useEffect(() => {
    if (!isOpen || !playing || photos.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % photos.length);
    }, paceSec * 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, playing, paceSec, photos.length, safeIndex]);

  // 后台预热下一张原图，保证切换零卡顿
  useEffect(() => {
    if (!isOpen || photos.length <= 1) return;
    const nextPhoto = photos[(safeIndex + 1) % photos.length];
    if (!nextPhoto) return;
    const img = new window.Image();
    img.decoding = "async";
    img.src = resolvePhotoUrl(nextPhoto, false);
  }, [isOpen, photos, safeIndex]);

  // 键盘控制 & 初始唤醒 HUD
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => wakeHud());

    const onKey = (e: KeyboardEvent) => {
      wakeHud();
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === " ") {
        e.preventDefault();
        setPlaying((v) => !v);
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, wakeHud, handleClose, goNext, goPrev, toggleFullscreen]);

  if (!isOpen || !current || typeof document === "undefined") return null;

  const kenBurnsDir = safeIndex % 2 === 0 ? 1 : -1;
  const specs = [
    current.location_name,
    current.camera_model,
    current.focal_length,
    current.aperture,
    current.shutter_speed,
    current.iso ? `ISO ${current.iso}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={title ? `${title} 暗房放映` : "暗房幻灯片放映"}
      onMouseMove={wakeHud}
      onClick={wakeHud}
      className="fixed inset-0 z-[1700] flex flex-col bg-[#09090a] text-white select-none"
    >
      {/* 顶部极细进度条 */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 h-[2px] bg-white/10">
        {playing && photos.length > 1 && (
          <motion.div
            key={`${safeIndex}-${paceSec}-${playing}`}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: paceSec, ease: "linear" }}
            className="h-full origin-left bg-[#d3542e]"
          />
        )}
      </div>

      {/* 顶栏 HUD */}
      <div
        className={`fixed inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/75 via-black/30 to-transparent px-5 py-4 transition-opacity duration-500 md:px-8 ${
          hudVisible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 font-mono text-xs text-white/75 tabular-nums">
          <span>
            {String(safeIndex + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
          </span>
          {title && (
            <>
              <span className="text-white/30">·</span>
              <span className="truncate text-white/85" style={{ fontFamily: "var(--font-display)" }}>
                {title}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFullscreen();
            }}
            aria-label={isFullscreen ? "退出全屏" : "全屏放映"}
            className="flex h-9 w-9 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/12 hover:text-white cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">
              {isFullscreen ? "fullscreen_exit" : "fullscreen"}
            </span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClose();
            }}
            aria-label="退出放映"
            className="flex h-9 w-9 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/12 hover:text-white cursor-pointer"
          >
            <span className="material-symbols-outlined text-[21px]">close</span>
          </button>
        </div>
      </div>

      {/* 中央暗房主画面 + 缓慢 Ken Burns 光学推镜 */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4 md:p-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-full w-full items-center justify-center overflow-hidden"
          >
            <motion.img
              src={resolvePhotoUrl(current, false)}
              alt={current.title || "Photograph"}
              initial={reduced ? false : { scale: 1, x: 0 }}
              animate={
                reduced || !playing
                  ? { scale: 1.02, x: 0 }
                  : { scale: 1.065, x: kenBurnsDir * 12 }
              }
              transition={{ duration: paceSec + 1.2, ease: "linear" }}
              className="max-h-full max-w-full rounded-md object-contain shadow-[0_24px_80px_rgba(0,0,0,0.65)] will-change-transform"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 底栏：作品题注 + 播放控制胶囊 */}
      <div
        className={`fixed inset-x-0 bottom-0 z-20 flex flex-wrap items-end justify-between gap-4 bg-gradient-to-t from-black/82 via-black/35 to-transparent px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-8 transition-opacity duration-500 md:px-8 ${
          hudVisible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="min-w-0 max-w-md">
          <div
            className="truncate text-base text-white md:text-lg"
            style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}
          >
            {current.title || "Untitled"}
          </div>
          {specs && (
            <div className="mt-0.5 truncate font-mono text-[11px] text-white/60 tabular-nums">
              {specs}
            </div>
          )}
        </div>

        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 p-1 backdrop-blur-xl"
        >
          <button
            type="button"
            onClick={goPrev}
            aria-label="上一张"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/14 hover:text-white cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">skip_previous</span>
          </button>
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            aria-label={playing ? "暂停" : "播放"}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black transition-opacity hover:opacity-90 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">
              {playing ? "pause" : "play_arrow"}
            </span>
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="下一张"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/14 hover:text-white cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">skip_next</span>
          </button>

          <span aria-hidden="true" className="mx-1 h-4 w-px bg-white/18" />

          {PACES.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setPaceSec(sec)}
              className={`rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                paceSec === sec
                  ? "bg-white/22 text-white"
                  : "text-white/55 hover:text-white"
              }`}
            >
              {sec}s
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** 相册详情页直接使用的「放映」触发按钮 */
export function AlbumSlideshowButton({
  albumTitle,
  photos,
}: {
  albumTitle: string;
  photos: SlideshowPhoto[];
}) {
  const [open, setOpen] = useState(false);
  if (photos.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs text-primary transition-colors hover:border-primary/45 hover:bg-primary/[0.04] cursor-pointer"
      >
        <span aria-hidden className="material-symbols-outlined text-[15px]">slideshow</span>
        <span>放映</span>
      </button>
      {open && (
        <SlideshowModal
          isOpen={open}
          photos={photos}
          startIndex={0}
          title={albumTitle}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
