"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { OPTICAL_EASE } from "@/components/MotionPrimitives";

interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

/**
 * 笔记正文杂志级渲染容器：
 * - 桌面宽屏长文（>= 2 个小节标题）在右侧自动呈现极简细线浮动目录；
 * - 点击文中任意插图即可全屏放大欣赏细节，支持双击 2× 缩放与 Esc 关闭。
 */
export default function ArticleBody({ html }: { html: string }) {
  const articleRef = useRef<HTMLElement>(null);
  const [toc, setToc] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [zoomed, setZoomed] = useState<{ src: string; alt: string } | null>(null);
  const [zoomedIn, setZoomedIn] = useState(false);

  // 自动提取正文 h2 / h3 构建极简目录并监听当前阅读章节
  useEffect(() => {
    const root = articleRef.current;
    if (!root) return;
    const headings = Array.from(root.querySelectorAll<HTMLHeadingElement>("h2, h3"));
    const items: TocItem[] = [];
    headings.forEach((el, idx) => {
      const text = (el.textContent || "").trim();
      if (!text) return;
      const id = el.id || `sec-${idx + 1}`;
      el.id = id;
      items.push({ id, text, level: el.tagName === "H3" ? 3 : 2 });
    });

    const raf = requestAnimationFrame(() => {
      setToc(items);
      if (items.length > 0) setActiveId(items[0].id);
    });

    if (items.length < 2) {
      return () => cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-16% 0px -70% 0px", threshold: 0 },
    );
    headings.forEach((h) => observer.observe(h));

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [html]);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setZoomed(null);
        setZoomedIn(false);
      }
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
        setZoomedIn(false);
        setZoomed({ src: img.src, alt: img.alt || "" });
      }
    }
  };

  return (
    <div className="relative">
      <article
        ref={articleRef}
        onClick={handleClick}
        className="article-editorial prose prose-neutral max-w-none prose-headings:text-primary prose-a:text-primary"
        dangerouslySetInnerHTML={{ __html: html }}
      />

      {/* 桌面端极简浮动目录（仅 >= 2 个小节标题时自动浮现于正文右侧留白区） */}
      {toc.length >= 2 && (
        <aside
          aria-label="文章目录"
          className="hidden xl:block fixed right-8 top-32 z-20 w-48"
        >
          <div className="border-l border-border-subtle pl-3.5">
            <div className="mb-2.5 font-mono text-[9.5px] uppercase tracking-[0.2em] text-outline">
              CONTENTS
            </div>
            <ul className="space-y-1.5">
              {toc.map((item) => {
                const active = activeId === item.id;
                return (
                  <li key={item.id} className={item.level === 3 ? "pl-3" : ""}>
                    <a
                      href={`#${item.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                        setActiveId(item.id);
                      }}
                      className={`relative block truncate text-[12px] leading-5 transition-colors ${
                        active
                          ? "font-medium text-primary"
                          : "text-outline hover:text-primary"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute -left-[15px] top-1 bottom-1 w-[2px] rounded-full bg-tertiary"
                        />
                      )}
                      {item.text}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      )}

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
            onClick={() => {
              setZoomed(null);
              setZoomedIn(false);
            }}
            className="fixed inset-0 z-[1600] flex flex-col items-center justify-center bg-white/78 dark:bg-[#09090b]/84 p-4 backdrop-blur-2xl md:p-10 cursor-zoom-out"
          >
            <button
              type="button"
              onClick={() => {
                setZoomed(null);
                setZoomedIn(false);
              }}
              aria-label="关闭预览"
              className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-primary/15 bg-surface/90 text-primary transition-colors hover:bg-primary hover:text-on-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
            <motion.img
              src={zoomed.src}
              alt={zoomed.alt}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: zoomedIn ? 1.85 : 1, opacity: 1 }}
              exit={{ scale: 0.97, opacity: 0 }}
              transition={{ duration: 0.25, ease: OPTICAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => {
                e.stopPropagation();
                setZoomedIn((v) => !v);
              }}
              className={`max-h-[84vh] max-w-[92vw] rounded-xl border border-border-subtle object-contain shadow-[0_18px_50px_rgba(0,0,0,0.22)] ${
                zoomedIn ? "cursor-zoom-out" : "cursor-zoom-in"
              }`}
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
    </div>
  );
}
