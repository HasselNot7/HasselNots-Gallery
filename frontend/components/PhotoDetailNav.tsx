"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PhotoNeighbor } from "@/lib/api-server";

/**
 * 照片详情页底部的「上一张 / 下一张」导航条，并附带键盘左右键切换。
 * 焦点在表单控件内或页面上打开了弹窗（灯箱/展框）时自动静默，避免误触。
 */
export default function PhotoDetailNav({
  prev,
  next,
}: {
  prev: PhotoNeighbor | null;
  next: PhotoNeighbor | null;
}) {
  const router = useRouter();

  useEffect(() => {
    if (!prev && !next) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      // 灯箱或展框弹窗打开时把方向键留给弹窗本身
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === "ArrowLeft" && prev) {
        e.preventDefault();
        router.push(`/photo/${prev.id}`);
      } else if (e.key === "ArrowRight" && next) {
        e.preventDefault();
        router.push(`/photo/${next.id}`);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [prev, next, router]);

  if (!prev && !next) return null;

  return (
    <nav
      aria-label="相邻照片导航"
      className="mt-8 grid grid-cols-2 gap-2.5 border-t border-border-subtle pt-5 sm:mt-10 sm:gap-3 sm:pt-6"
    >
      {prev ? (
        <Link
          href={`/photo/${prev.id}`}
          className="group flex items-center gap-2 sm:gap-3 rounded-xl border border-border-subtle bg-surface p-2.5 sm:p-3 transition-all duration-300 hover:border-primary/40 hover:bg-surface-container-low"
        >
          <span
            aria-hidden="true"
            className="material-symbols-outlined shrink-0 text-[16px] sm:text-[18px] text-outline transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:text-primary"
          >
            arrow_back
          </span>
          <div className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-surface-dim">
            <img
              src={prev.thumb_url}
              alt={prev.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </div>
          <div className="min-w-0 flex-1">
            <span className="block text-[9.5px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest text-outline font-mono">
              上一张<span className="hidden sm:inline"> · ←</span>
            </span>
            <span className="mt-0.5 block truncate text-xs sm:text-metadata-sm text-primary">
              {prev.title}
            </span>
          </div>
        </Link>
      ) : (
        <div />
      )}

      {next ? (
        <Link
          href={`/photo/${next.id}`}
          className="group flex items-center justify-end gap-2 sm:gap-3 rounded-xl border border-border-subtle bg-surface p-2.5 sm:p-3 text-right transition-all duration-300 hover:border-primary/40 hover:bg-surface-container-low"
        >
          <div className="min-w-0 flex-1">
            <span className="block text-[9.5px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest text-outline font-mono">
              下一张<span className="hidden sm:inline"> · →</span>
            </span>
            <span className="mt-0.5 block truncate text-xs sm:text-metadata-sm text-primary">
              {next.title}
            </span>
          </div>
          <div className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-surface-dim">
            <img
              src={next.thumb_url}
              alt={next.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </div>
          <span
            aria-hidden="true"
            className="material-symbols-outlined shrink-0 text-[16px] sm:text-[18px] text-outline transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-primary"
          >
            arrow_forward
          </span>
        </Link>
      ) : (
        <div />
      )}
    </nav>
  );
}
