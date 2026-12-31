"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { OPTICAL_EASE } from "@/components/MotionPrimitives";

const STORAGE_KEY = "gallery_ny_splash_2027";
const AUTO_CLOSE_MS = 6500;

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
  bokeh: boolean;
}

const PALETTE = [
  "#f6d38b", // champagne gold
  "#e36640", // gallery vermilion accent
  "#f5efe3", // warm ivory
  "#f0a868", // amber glow
  "#ffd9a8", // soft pale gold
];

/**
 * 2027 新年光学散景开屏彩蛋：
 * - 暗房底色 + 取景框四角参考线 + 60fps 光学焦外烟花（支持点击屏幕任意位置燃放）
 * - 2026 → 2027 快门翻页动效，每个浏览器会话自动展示一次；带 ?splash=1 可随时重放
 * - 后台「站点设置 → 功能开关」支持一键开关与实时预览
 */
export default function NewYearSplash({
  enabled = true,
  brandName = "HasselNot's Gallery",
}: {
  enabled?: boolean;
  brandName?: string;
}) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [paused, setPaused] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparksRef = useRef<Spark[]>([]);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const spawnBurst = useCallback((cx: number, cy: number, scale = 1) => {
    const count = Math.round((28 + Math.random() * 14) * scale);
    const primary = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    const secondary = PALETTE[Math.floor(Math.random() * PALETTE.length)];

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.28;
      const speed = (1.1 + Math.random() * 3.4) * scale;
      const isBokeh = i % 5 === 0;
      sparksRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.4,
        alpha: isBokeh ? 0.55 + Math.random() * 0.25 : 0.9 + Math.random() * 0.1,
        decay: isBokeh ? 0.0085 + Math.random() * 0.006 : 0.013 + Math.random() * 0.01,
        size: isBokeh ? 7 + Math.random() * 14 : 1.2 + Math.random() * 2.1,
        color: i % 3 === 0 ? secondary : primary,
        bokeh: isBokeh,
      });
    }
  }, []);

  const dismiss = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // ignore storage errors
    }
    setVisible(false);
  }, []);

  const openSplash = useCallback(() => {
    setPaused(false);
    setFlipped(false);
    setVisible(true);
  }, []);

  // 首次访问自动触发 + 支持 ?splash=1 与后台「预览」自定义事件
  useEffect(() => {
    const onReplay = () => openSplash();
    window.addEventListener("gallery:replay-ny-splash", onReplay);

    const isAdminRoute = pathname.startsWith("/admin") || pathname.startsWith("/login");
    const params = new URLSearchParams(window.location.search);
    const force = params.get("splash") === "1";

    let rafId = 0;
    if (force) {
      rafId = requestAnimationFrame(() => openSplash());
    } else if (enabled && !isAdminRoute) {
      let seen = false;
      try {
        seen = sessionStorage.getItem(STORAGE_KEY) === "1";
      } catch {
        seen = false;
      }
      if (!seen) {
        rafId = requestAnimationFrame(() => openSplash());
      }
    }

    return () => {
      window.removeEventListener("gallery:replay-ny-splash", onReplay);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [enabled, pathname, openSplash]);

  // 2026 -> 2027 翻页触发 & 自动退场 & Esc 关闭 & 锁滚
  useEffect(() => {
    if (!visible) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const flipTimer = setTimeout(() => setFlipped(true), 680);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        dismiss();
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      clearTimeout(flipTimer);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [visible, dismiss]);

  // 未交互时温和自动退场，用户点击放烟花后则暂停自动退场交给手动点击进入
  useEffect(() => {
    if (!visible || paused) return;
    closeTimerRef.current = setTimeout(dismiss, AUTO_CLOSE_MS);
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [visible, paused, dismiss]);

  // 光学焦外烟花 Canvas 渲染循环
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth;
    let h = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    sparksRef.current = [];

    if (reducedMotion) {
      // 静态柔和散景光斑
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < 24; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = 10 + Math.random() * 26;
        const col = PALETTE[i % PALETTE.length];
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `${col}38`);
        g.addColorStop(0.8, `${col}14`);
        g.addColorStop(1, `${col}00`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      return () => window.removeEventListener("resize", resize);
    }

    // 开场三发错落光学烟花
    const t1 = setTimeout(() => spawnBurst(w * 0.28, h * 0.32, 1.05), 180);
    const t2 = setTimeout(() => spawnBurst(w * 0.72, h * 0.28, 1.1), 540);
    const t3 = setTimeout(() => spawnBurst(w * 0.5, h * 0.22, 1.2), 920);

    const interval = setInterval(() => {
      const bx = w * (0.16 + Math.random() * 0.68);
      const by = h * (0.16 + Math.random() * 0.44);
      spawnBurst(bx, by, 0.85 + Math.random() * 0.35);
    }, 1350);

    let raf = 0;
    const tick = () => {
      // 柔和余晖拖尾
      ctx.fillStyle = "rgba(9, 9, 11, 0.22)";
      ctx.fillRect(0, 0, w, h);

      const list = sparksRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const s = list[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.972;
        s.vy = s.vy * 0.972 + (s.bokeh ? 0.015 : 0.036);
        s.alpha -= s.decay;

        if (s.alpha <= 0.01) {
          list.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, s.alpha));
        if (s.bokeh) {
          // 模拟 f/1.4 镜头焦外光斑（柔心 + 微亮光学边缘）
          const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.size);
          grad.addColorStop(0, `${s.color}33`);
          grad.addColorStop(0.75, `${s.color}22`);
          grad.addColorStop(0.92, `${s.color}55`);
          grad.addColorStop(1, `${s.color}00`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearInterval(interval);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [visible, spawnBurst]);

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    setPaused(true);
    spawnBurst(e.clientX, e.clientY, 1.15);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="2027 新年开屏彩蛋"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.48, ease: OPTICAL_EASE }}
          onClick={handleStageClick}
          className="fixed inset-0 z-[2000] flex select-none flex-col items-center justify-center overflow-hidden bg-[#09090b] text-[#f4f1ea] cursor-crosshair"
        >
          {/* 光学散景烟花画布 */}
          <canvas ref={canvasRef} className="pointer-events-none absolute inset-0" />

          {/* 暖金暗房微晕 */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(56% 48% at 50% 48%, rgba(246, 211, 139, 0.08) 0%, rgba(227, 102, 64, 0.04) 45%, transparent 78%)",
            }}
          />

          {/* 取景器四角参考线 */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-5 sm:inset-8 md:inset-10">
            <span className="absolute left-0 top-0 h-5 w-5 border-l border-t border-white/20" />
            <span className="absolute right-0 top-0 h-5 w-5 border-r border-t border-white/20" />
            <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-white/20" />
            <span className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-white/20" />
          </div>

          {/* 右上角跳过 */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              dismiss();
            }}
            className="absolute right-6 top-6 z-20 inline-flex items-center gap-1 rounded-full border border-white/14 bg-white/[0.04] px-3 py-1 font-mono text-[11px] tracking-[0.12em] text-white/70 backdrop-blur-md transition-colors hover:border-white/35 hover:text-white sm:right-9 sm:top-9 cursor-pointer"
          >
            <span>跳过</span>
            <span className="material-symbols-outlined text-[14px]">close</span>
          </button>

          {/* 中央主体 */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.12, ease: OPTICAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex flex-col items-center px-6 text-center cursor-default"
          >
            {/* 极简光圈叶片图标 */}
            <motion.svg
              width="34"
              height="34"
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
              initial={{ rotate: -45, scale: 0.85, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              transition={{ duration: 1.0, ease: OPTICAL_EASE }}
              className="mb-5 text-[#f6d38b]"
            >
              <circle cx="18" cy="18" r="15.5" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
              <circle cx="18" cy="18" r="10.5" stroke="currentColor" strokeOpacity="0.55" strokeWidth="0.9" strokeDasharray="3 3" />
              <path
                d="M18 6.5L23.5 14.5M29.5 18L21.5 23.5M18 29.5L12.5 21.5M6.5 18L14.5 12.5"
                stroke="currentColor"
                strokeOpacity="0.72"
                strokeWidth="1"
                strokeLinecap="round"
              />
              <circle cx="18" cy="18" r="2.2" fill="#e36640" />
            </motion.svg>

            {/* 顶部光学参数刻度 */}
            <div className="mb-4 flex items-center gap-2.5 font-mono text-[10.5px] uppercase tracking-[0.26em] text-white/55">
              <span>EXP 2027.01.01</span>
              <span className="h-1 w-1 rounded-full bg-[#e36640]" />
              <span>HAPPY NEW YEAR</span>
            </div>

            {/* 2026 -> 2027 快门翻页年份 */}
            <div
              className="flex items-baseline justify-center text-[72px] leading-none tracking-[-0.03em] text-[#f7f3ea] sm:text-[104px] md:text-[124px]"
              style={{
                fontFamily: "var(--font-sigma), var(--font-display), serif",
                fontWeight: 500,
                textShadow: "0 0 42px rgba(246, 211, 139, 0.22)",
              }}
            >
              <span>202</span>
              <span className="relative inline-block h-[1em] w-[0.62em] overflow-hidden align-baseline">
                <motion.span
                  initial={{ y: "0%" }}
                  animate={{ y: flipped ? "-100%" : "0%" }}
                  transition={{ duration: 0.78, ease: OPTICAL_EASE }}
                  className="absolute inset-x-0 top-0 block text-center text-white/45"
                >
                  6
                </motion.span>
                <motion.span
                  initial={{ y: "100%" }}
                  animate={{ y: flipped ? "0%" : "100%" }}
                  transition={{ duration: 0.78, ease: OPTICAL_EASE }}
                  className="absolute inset-x-0 top-0 block text-center text-[#f6d38b]"
                >
                  7
                </motion.span>
              </span>
            </div>

            {/* 一行极简新年祝语 */}
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.85, ease: OPTICAL_EASE }}
              className="mt-5 text-base tracking-[0.34em] text-[#f4f1ea]/88 sm:text-lg"
              style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}
            >
              新岁光影 · 万象更新
            </motion.p>

            {/* 品牌落款 */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 1.05 }}
              className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.28em] text-white/40"
            >
              {brandName}
            </motion.div>

            {/* 进入按钮 */}
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 1.15, ease: OPTICAL_EASE }}
              onClick={dismiss}
              className="mt-9 inline-flex items-center gap-2 rounded-full border border-[#f6d38b]/40 bg-[#f6d38b]/12 px-6 py-2.5 text-xs tracking-[0.18em] text-[#f7ebd1] backdrop-blur-md transition-all duration-300 hover:border-[#f6d38b]/80 hover:bg-[#f6d38b] hover:text-[#111113] cursor-pointer"
            >
              <span>步入 2027</span>
              <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
            </motion.button>
          </motion.div>

          {/* 底部细微提示 + 自动退场进度细线 */}
          <div className="pointer-events-none absolute inset-x-0 bottom-6 flex flex-col items-center gap-3 px-6">
            <span className="font-mono text-[10px] tracking-[0.18em] text-white/32">
              CLICK ANYWHERE FOR BOKEH
            </span>
            {!paused && (
              <div className="h-[1.5px] w-36 overflow-hidden rounded-full bg-white/12">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: AUTO_CLOSE_MS / 1000, ease: "linear" }}
                  style={{ transformOrigin: "left" }}
                  className="h-full w-full bg-gradient-to-r from-[#e36640] to-[#f6d38b]"
                />
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
