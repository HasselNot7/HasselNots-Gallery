"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion, useScroll, useSpring } from "motion/react";

export const OPTICAL_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * 1. 顶部极细 Ember 阅读进度条（GPU scaleX，零 React 重渲染）
 * 贴合在导航栏底边，滚动浏览长页时呈现精密刻度推进感。
 */
export function ScrollProgressRail({
  lightOnDark = false,
  hidden = false,
  color = "#d3542e",
}: {
  lightOnDark?: boolean;
  hidden?: boolean;
  color?: string;
}) {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  if (hidden || reduced) return null;

  const accent = color?.trim() || "#d3542e";

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-px h-[1.5px] origin-left"
      style={{
        scaleX,
        background: lightOnDark
          ? `linear-gradient(90deg, rgba(255,255,255,0.45) 0%, ${accent} 100%)`
          : `linear-gradient(90deg, color-mix(in srgb, ${accent} 32%, transparent) 0%, ${accent} 100%)`,
      }}
    />
  );
}

/**
 * 2. 画册幕布揭示（CurtainReveal）：
 * 仅对折线以下的作品在进入视口时触发丝滑自下而上 clip-path 幕布展开 + 轻微 1.05→1.0 光学定焦，
 * 首屏内容保持 0ms SSR 即时可见，不影响 LCP。
 */
export function CurtainReveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.14 });
  const [belowFold, setBelowFold] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    if (el.getBoundingClientRect().top >= window.innerHeight * 0.96) {
      setBelowFold(true);
    }
  }, [reduced]);

  const concealed = belowFold && !inView;

  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <motion.div
        initial={false}
        animate={
          concealed
            ? { clipPath: "inset(8% 0% 0% 0%)", scale: 1.055, opacity: 0.01 }
            : { clipPath: "inset(0% 0% 0% 0%)", scale: 1, opacity: 1 }
        }
        transition={
          reduced
            ? { duration: 0 }
            : { duration: 0.85, delay: delay / 1000, ease: OPTICAL_EASE }
        }
        className="h-full w-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * 3. 光桌漫射微光卡片容器（SpotlightSurface）：
 * 纯 CSS 变量追踪指针位置（零 React 状态更新），桌面端悬停时在纸面投下极克制的光学漫射高光。
 */
export function SpotlightSurface({
  children,
  className = "",
  tint = "rgba(20, 20, 20, 0.045)",
}: {
  children: ReactNode;
  className?: string;
  tint?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    ref.current.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      className={`group/spot relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-500 group-hover/spot:opacity-100"
        style={{
          background: `radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%), ${tint}, transparent 72%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/**
 * 4. 详情页柔和入场（StageFade）：
 * 极克制的微缩定焦（0.985 → 1.0）与轻上浮，赋予作品展台仪式感。
 */
export function StageFade({
  children,
  delay = 0,
  scaleFrom = 0.988,
  y = 10,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  scaleFrom?: number;
  y?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y, scale: scaleFrom }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.58, delay, ease: OPTICAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
