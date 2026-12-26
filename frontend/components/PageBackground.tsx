"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import type { RippleSettings } from "@/components/WaterRippleBackground";
import { useTheme } from "@/lib/theme";

const WaterRippleBackground = dynamic(() => import("@/components/WaterRippleBackground"), {
  ssr: false,
  loading: () => <StaticInkPaperBackdrop />,
});

const DESKTOP_MQ = "(min-width: 768px)";

function subscribeDesktop(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia(DESKTOP_MQ);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function getDesktopSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia(DESKTOP_MQ).matches;
}

function getDesktopServerSnapshot() {
  return false;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || "#171717").replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const v = Number.parseInt(full, 16);
  if (Number.isNaN(v)) return `rgba(23, 23, 23, ${alpha})`;
  const r = (v >> 16) & 255;
  const g = (v >> 8) & 255;
  const b = v & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * 移动端极简纯 CSS 宣纸墨韵背景（零 WebGL、零 GPU/CPU 负担、零闪屏）：
 * 同步读取后台配置的墨水主/副色与覆盖度，在宣纸暖白底上呈现柔和的底部水墨晕染。
 */
function StaticInkPaperBackdrop({ ripple, dark = false }: { ripple?: RippleSettings; dark?: boolean }) {
  if (dark) {
    return (
      <div
        className="fixed inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          zIndex: 0,
          backgroundColor: "#0d0d0f",
          backgroundImage: [
            "radial-gradient(115% 58% at 18% 96%, rgba(62, 64, 76, 0.22) 0%, transparent 66%)",
            "radial-gradient(105% 52% at 84% 92%, rgba(44, 46, 56, 0.24) 0%, transparent 64%)",
            "linear-gradient(180deg, #0d0d0f 0%, #101014 55%, #15151a 100%)",
          ].join(", "),
        }}
      />
    );
  }

  const ink1 = ripple?.ink1 || "#171717";
  const ink2 = ripple?.ink2 || "#0a0a0a";
  // inkTop 范围为 -0.5 ~ 0.5，映射到柔和的晕染不透明度（0.06 ~ 0.16）
  const rawTop = typeof ripple?.inkTop === "number" && Number.isFinite(ripple.inkTop) ? ripple.inkTop : 0.15;
  const t = Math.max(0, Math.min(1, rawTop + 0.5));
  const a1 = Number((0.06 + t * 0.08).toFixed(3));
  const a2 = Number((0.05 + t * 0.09).toFixed(3));
  const aBottom = Number((0.08 + t * 0.09).toFixed(3));

  return (
    <div
      className="fixed inset-0 pointer-events-none"
      aria-hidden="true"
      style={{
        zIndex: 0,
        backgroundColor: "#faf9f5",
        backgroundImage: [
          `radial-gradient(120% 58% at 18% 96%, ${hexToRgba(ink1, a1)} 0%, transparent 66%)`,
          `radial-gradient(110% 52% at 84% 92%, ${hexToRgba(ink2, a2)} 0%, transparent 64%)`,
          `linear-gradient(180deg, #ffffff 0%, #faf9f5 52%, ${hexToRgba(ink1, aBottom)} 100%)`,
        ].join(", "),
      }}
    />
  );
}

export default function PageBackground({
  ripple,
  enabled = true,
}: {
  ripple?: RippleSettings;
  enabled?: boolean;
}) {
  const pathname = usePathname();
  const { isDark } = useTheme();
  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    getDesktopSnapshot,
    getDesktopServerSnapshot,
  );

  if (!enabled) return null;
  if (
    pathname === "/" ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/photo/") ||
    pathname === "/map" ||
    pathname === "/login"
  ) {
    return null;
  }

  const effectiveRipple = ripple ?? { ink1: "#171717", ink2: "#0a0a0a", inkTop: 0.15, strength: 1.0 };

  // 手机端跳过 WebGL 与 three.js 加载，直接渲染轻盈稳定的纯 CSS 宣纸墨韵
  if (!isDesktop) {
    return <StaticInkPaperBackdrop ripple={effectiveRipple} dark={isDark} />;
  }

  return <WaterRippleBackground key={isDark ? "dark" : "light"} settings={effectiveRipple} dark={isDark} />;
}
