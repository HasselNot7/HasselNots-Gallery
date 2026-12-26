"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { OPTICAL_EASE } from "@/components/MotionPrimitives";

/**
 * 极简悬浮回顶按钮：滚过首屏后浮现，在地图与后台页自动隐藏以免遮挡工具栏。
 */
export default function ScrollToTopButton() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  const suppressed =
    pathname === "/map" ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/login";

  useEffect(() => {
    if (suppressed) return;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        setVisible(window.scrollY > 560);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [suppressed]);

  if (suppressed) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 12, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.92 }}
          transition={{ duration: 0.24, ease: OPTICAL_EASE }}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="返回顶部"
          title="返回顶部"
          className={`fixed right-4 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-primary/15 bg-surface/90 text-primary shadow-[0_8px_24px_rgba(20,20,20,0.16)] backdrop-blur-md transition-colors hover:border-primary hover:bg-primary hover:text-on-primary md:bottom-7 md:right-7 cursor-pointer ${
            pathname === "/gallery" ? "bottom-[calc(5.25rem+env(safe-area-inset-bottom))]" : "bottom-[calc(1.25rem+env(safe-area-inset-bottom))]"
          }`}
        >
          <span className="material-symbols-outlined text-[19px]">arrow_upward</span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
