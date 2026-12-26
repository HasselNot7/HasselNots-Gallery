"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Modal, useOverlayState } from "@heroui/react";

const MIN_SCALE = 1;
const MAX_SCALE = 4;

/** 详情页大图灯箱：支持滚轮/双击无级缩放、放大拖拽检视细节，Esc/点击背景关闭。 */
export default function PhotoLightbox({
  src,
  alt,
  triggerClassName = "",
  children,
}: {
  src: string;
  alt: string;
  triggerClassName?: string;
  children?: React.ReactNode;
}) {
  const state = useOverlayState();
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const panRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({ pointerId: null, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });
  const suppressClickRef = useRef(false);

  const isZoomed = scale > 1.01;

  const applyZoom = useCallback((nextScale: number, nx = 0, ny = 0) => {
    const clamped = Math.max(MIN_SCALE, Math.min(MAX_SCALE, Number(nextScale.toFixed(2))));
    setScale(clamped);
    setOffset(clamped <= 1.01 ? { x: 0, y: 0 } : { x: nx, y: ny });
  }, []);

  const resetZoom = useCallback(() => applyZoom(1, 0, 0), [applyZoom]);

  const handleClose = useCallback(() => {
    resetZoom();
    state.close();
  }, [resetZoom, state]);

  useEffect(() => {
    if (!state.isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "+" || e.key === "=") applyZoom(scale + 0.5, offset.x, offset.y);
      else if (e.key === "-") applyZoom(scale - 0.5, offset.x, offset.y);
      else if (e.key === "0") resetZoom();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state.isOpen, scale, offset.x, offset.y, applyZoom, resetZoom]);

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const factor = Math.exp(-e.deltaY * 0.0022);
    const next = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale * factor));
    if (next <= 1.02) {
      resetZoom();
      return;
    }
    const ratio = next / scale;
    applyZoom(next, offset.x * ratio, offset.y * ratio);
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isZoomed) {
      resetZoom();
    } else {
      const rect = stageRef.current?.getBoundingClientRect();
      if (rect) {
        const cx = e.clientX - (rect.left + rect.width / 2);
        const cy = e.clientY - (rect.top + rect.height / 2);
        applyZoom(2.5, -cx * 0.9, -cy * 0.9);
      } else {
        applyZoom(2.5, 0, 0);
      }
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isZoomed || e.button !== 0) return;
    e.stopPropagation();
    panRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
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
    setOffset({
      x: Math.max(-maxPan, Math.min(maxPan, st.origX + dx)),
      y: Math.max(-maxPan, Math.min(maxPan, st.origY + dy)),
    });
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

  return (
    <>
      <button
        type="button"
        onClick={state.open}
        aria-label={alt}
        className={`block max-w-full cursor-zoom-in text-left appearance-none border-0 bg-transparent p-0 ${triggerClassName || "mx-auto w-fit"}`}
      >
        {children}
      </button>
      <Modal.Backdrop
        isOpen={state.isOpen}
        onOpenChange={(open) => {
          if (!open) handleClose();
          else state.setOpen(true);
        }}
        variant="blur"
        className="z-[1500]"
      >
        <Modal.Container size="full">
          <Modal.Dialog
            className="flex h-full flex-col bg-transparent p-0 shadow-none"
            onClick={() => {
              if (suppressClickRef.current) return;
              handleClose();
            }}
          >
            <div
              className="flex items-center justify-between px-4 py-3 md:px-8 md:py-4"
              onClick={(e) => e.stopPropagation()}
            >
              <span
                className="truncate text-xs text-primary-fixed/80"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {alt}
              </span>
              <div className="flex items-center gap-2">
                <div className="hidden sm:inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-black/35 p-0.5 backdrop-blur-md">
                  <button
                    type="button"
                    disabled={scale <= MIN_SCALE}
                    onClick={() => applyZoom(scale - 0.5, offset.x, offset.y)}
                    aria-label="缩小"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-primary-fixed/85 hover:bg-white/12 disabled:opacity-30 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">remove</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetZoom}
                    className="min-w-[44px] rounded-full px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-primary-fixed hover:bg-white/12 cursor-pointer"
                  >
                    {Math.round(scale * 100)}%
                  </button>
                  <button
                    type="button"
                    disabled={scale >= MAX_SCALE}
                    onClick={() => applyZoom(scale + 0.5, offset.x, offset.y)}
                    aria-label="放大"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-primary-fixed/85 hover:bg-white/12 disabled:opacity-30 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="关闭"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/35 text-primary-fixed backdrop-blur-md transition-colors hover:bg-white/15 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[19px] leading-none">close</span>
                </button>
              </div>
            </div>

            <Modal.Body
              ref={stageRef}
              onWheel={onWheel}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className={`flex flex-1 items-center justify-center overflow-hidden px-4 pb-6 min-h-0 select-none ${
                isZoomed ? (panning ? "cursor-grabbing" : "cursor-grab") : ""
              }`}
            >
              <div
                style={{
                  transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
                  transition: panning ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={onDoubleClick}
                className="flex max-h-full max-w-full items-center justify-center will-change-transform"
              >
                <img
                  src={src}
                  alt={alt}
                  draggable={false}
                  className={`max-h-[86vh] max-w-full object-contain ${
                    isZoomed ? "pointer-events-none" : "cursor-zoom-in"
                  }`}
                />
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}
