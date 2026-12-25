"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { OPTICAL_EASE } from "@/components/MotionPrimitives";

/**
 * 笔记正文渲染容器：点击文中任意插图即可全屏放大欣赏细节，Esc 或点击背景关闭。
 */
export default function ArticleBody({ html }: { html: string }) {
  const [zoomed, setZoomed] = useState<{ src: string; alt: string } | null>(null);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomed(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (target && target.tagName === "IMG") {
      const img = target as HTMLImageElement;
      if (img.src) {
        e.preventDefault();
        setZoomed({ src: img.src, alt: img.alt || "" });
      }
    }
  };

  return (
    <>
      <article
        onClick={handleClick}
        className="prose prose-neutral max-w-none prose-headings:font-sigma prose-headings:text-primary prose-a:text-primary prose-img:rounded-xl prose-img:border prose-img:border-border-subtle prose-img:shadow-[0_8px_24px_rgba(20,20,20,0.10)] prose-img:cursor-zoom-in prose-img:transition-transform prose-img:duration-300 hover:prose-img:scale-[1.008]"
        dangerouslySetInnerHTML={{ __html: html }}
      />

      <AnimatePresence>
        {zoomed && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={zoomed.alt || "图片预览"}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: OPTICAL_EASE }}
            onClick={() => setZoomed(null)}
            className="fixed inset-0 z-[1600] flex flex-col items-center justify-center bg-white/75 p-4 backdrop-blur-2xl md:p-10 cursor-zoom-out"
          >
            <button
              type="button"
              onClick={() => setZoomed(null)}
              aria-label="关闭预览"
              className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-primary/15 bg-white/90 text-primary transition-colors hover:bg-primary hover:text-white cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
            <motion.img
              src={zoomed.src}
              alt={zoomed.alt}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.97, opacity: 0 }}
              transition={{ duration: 0.25, ease: OPTICAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[84vh] max-w-[92vw] rounded-xl border border-border-subtle object-contain shadow-[0_18px_50px_rgba(0,0,0,0.22)] cursor-default"
            />
            {zoomed.alt && (
              <p
                className="mt-4 max-w-xl truncate text-xs text-primary/80"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {zoomed.alt}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
