"use client";

import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import type { RippleSettings } from "@/components/WaterRippleBackground";

const WaterRippleBackground = dynamic(() => import("@/components/WaterRippleBackground"), {
  ssr: false,
  loading: () => (
    <div
      className="fixed inset-0 pointer-events-none"
      aria-hidden="true"
      style={{
        zIndex: 0,
        background: "linear-gradient(to bottom, #ffffff 35%, #d9d9d9 100%)",
      }}
    />
  ),
});

export default function PageBackground({
  ripple,
  enabled = true,
}: {
  ripple?: RippleSettings;
  enabled?: boolean;
}) {
  const pathname = usePathname();
  if (!enabled) return null;
  if (
    pathname === "/" ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/photo/") ||
    pathname === "/map" ||
    pathname === "/login"
  )
    return null;

  return <WaterRippleBackground settings={ripple ?? { ink1: "#171717", ink2: "#0a0a0a", inkTop: 0.15, strength: 1.0 }} />;
}
