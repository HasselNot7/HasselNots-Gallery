"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { motion } from "motion/react";
import { Button, Drawer } from "@heroui/react";
import { useOverlayState } from "@heroui/react";
import { ScrollProgressRail } from "@/components/MotionPrimitives";
import { triggerCommandPalette, useShortcutLabel } from "@/components/CommandPalette";
import { useTheme } from "@/lib/theme";
import {
  subscribeAuth,
  getAuthSnapshot,
  getAuthServerSnapshot,
  clearToken,
} from "@/lib/api";
import { useSiteConfig } from "@/lib/site-config";

const links = [
  { href: "/", label: "首页" },
  { href: "/gallery", label: "图库" },
  { href: "/albums", label: "相册" },
  { href: "/blog", label: "笔记" },
  { href: "/map", label: "足迹" },
  { href: "/equipment", label: "器材" },
  { href: "/year", label: "年鉴" },
];

const navFontStyle = { fontFamily: "'Noto Serif SC', serif", fontWeight: 600 };

export default function Navbar({
  leadingSlot,
  heroOverlay = false,
  heroDark = false,
}: {
  leadingSlot?: ReactNode;
  heroOverlay?: boolean;
  heroDark?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { site_name, show_scroll_progress, scroll_progress_color, show_theme_toggle } = useSiteConfig();
  const { isDark, toggleTheme } = useTheme();
  const shortcut = useShortcutLabel();
  const showThemeBtn = show_theme_toggle !== "false";
  const authed = useSyncExternalStore(subscribeAuth, getAuthSnapshot, getAuthServerSnapshot);
  const drawerState = useOverlayState();
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  // 路由变化时收起移动端抽屉
  useEffect(() => {
    drawerState.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!heroOverlay) return;
    const onScroll = () => {
      setScrolledPastHero(window.scrollY > window.innerHeight - 96);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [heroOverlay]);

  const handleLogout = () => {
    clearToken();
    drawerState.close();
    router.push("/");
  };

  const isActiveLink = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/albums") return pathname === "/albums" || pathname.startsWith("/album/");
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const overHero = heroOverlay && !scrolledPastHero;
  const lightOnDark = overHero && (heroDark || isDark);
  const hideProgress = pathname === "/map" || pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/login";

  return (
    <nav
      className={`${
        heroOverlay ? "fixed top-0 inset-x-0" : "sticky top-0"
      } z-50 isolate w-full border-b transition-colors duration-300 ${
        overHero
          ? lightOnDark
            ? "border-white/12 bg-black/22 backdrop-blur-md"
            : "border-primary/10 bg-surface/35 backdrop-blur-md"
          : "border-border-subtle bg-surface/85 backdrop-blur-xl"
      }`}
    >
      <div className="flex items-center justify-between h-[64px] md:h-[72px] pl-0 pr-4 md:pr-grid-margin">
        <div className="flex items-center self-stretch">
          {leadingSlot}
          <div className="w-24 sm:w-28 md:w-36 flex items-center self-stretch">
            <Link
              href="/"
              className={`flex-1 flex items-center justify-center text-xl md:text-2xl tracking-[-0.01em] leading-none whitespace-nowrap transition-colors ${
                lightOnDark ? "text-white" : "text-primary"
              }`}
              style={{ fontFamily: "var(--font-sigma)" }}
            >
              {site_name}
            </Link>
            <div className={`w-px self-stretch transition-colors ${lightOnDark ? "bg-white/20" : "bg-primary/20"}`} />
          </div>
        </div>

        <div className="hidden md:flex items-center gap-7">
          {links.map((link) => {
            const active = isActiveLink(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                style={navFontStyle}
                className={`relative inline-flex h-8 items-center text-label-caps text-[15px] leading-none transition-colors ${
                  lightOnDark
                    ? active
                      ? "text-white"
                      : "text-white/70 hover:text-white"
                    : active
                      ? "text-primary"
                      : "text-on-surface-variant hover:text-primary"
                }`}
              >
                {link.label}
                {active && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    className={`pointer-events-none absolute inset-x-0 bottom-[2px] h-[1.5px] ${
                      lightOnDark ? "bg-white" : "bg-primary"
                    }`}
                  />
                )}
              </Link>
            );
          })}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (pathname === "/search") return;
                triggerCommandPalette();
              }}
              title={`搜索 (${shortcut})`}
              aria-label="打开快捷搜索面板"
              className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer ${
                lightOnDark
                  ? pathname === "/search"
                    ? "text-white"
                    : "text-white/75 hover:text-white hover:bg-white/10"
                  : pathname === "/search"
                    ? "text-primary"
                    : "text-on-surface-variant hover:text-primary hover:bg-primary/[0.06]"
              }`}
            >
              <span className="material-symbols-outlined text-[20px] leading-none">search</span>
            </button>

            {showThemeBtn && (
              <button
                type="button"
                onClick={toggleTheme}
                title={isDark ? "切换浅色模式" : "切换深色模式"}
                aria-label={isDark ? "切换浅色模式" : "切换深色模式"}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer ${
                  lightOnDark
                    ? "text-white/75 hover:text-white hover:bg-white/10"
                    : "text-on-surface-variant hover:text-primary hover:bg-primary/[0.06]"
                }`}
              >
                <span className="material-symbols-outlined text-[19px] leading-none">
                  {isDark ? "light_mode" : "dark_mode"}
                </span>
              </button>
            )}
          </div>

          {authed && (
            <Button
              variant={lightOnDark ? "outline" : "primary"}
              size="sm"
              style={navFontStyle}
              className={`h-8 leading-none ${lightOnDark ? "border-white/30 bg-white/10 text-white hover:bg-white/20" : ""}`}
              onPress={handleLogout}
            >
              退出登录
            </Button>
          )}
        </div>

        <div className="md:hidden relative z-[60] flex items-center gap-0.5">
          {showThemeBtn && (
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "切换浅色模式" : "切换深色模式"}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${
                lightOnDark
                  ? "text-white/90 active:bg-white/15"
                  : "text-primary active:bg-primary/10"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">
                {isDark ? "light_mode" : "dark_mode"}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (pathname === "/search") return;
              triggerCommandPalette();
            }}
            aria-label="搜索"
            className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${
              lightOnDark
                ? "text-white/90 active:bg-white/15"
                : "text-primary active:bg-primary/10"
            }`}
          >
            <span className="material-symbols-outlined text-[21px]">search</span>
          </button>
          <button
            onClick={drawerState.open}
            className={`w-10 h-10 flex items-center justify-center transition-colors rounded-full ${
              lightOnDark
                ? "text-white active:bg-white/15 pointer-fine:hover:bg-white/10"
                : "text-primary active:bg-primary/10 pointer-fine:hover:bg-primary/5"
            }`}
            aria-label="打开菜单"
          >
            <span className="material-symbols-outlined text-[23px]">menu</span>
          </button>
        </div>
      </div>

      <ScrollProgressRail
        lightOnDark={lightOnDark}
        hidden={hideProgress || show_scroll_progress === "false"}
        color={scroll_progress_color}
      />

      <Drawer.Backdrop isOpen={drawerState.isOpen} onOpenChange={drawerState.setOpen}>
        <Drawer.Content placement="right">
          <Drawer.Dialog>
            <Drawer.CloseTrigger />
            <Drawer.Header>
              <Drawer.Heading className="text-label-caps text-on-surface-variant">
                导航菜单
              </Drawer.Heading>
            </Drawer.Header>
            <Drawer.Body className="flex flex-col gap-1 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    style={navFontStyle}
                    className={`flex min-h-11 items-center px-3 py-2.5 text-[16px] rounded-xl transition-colors ${
                      isActiveLink(link.href)
                        ? "text-primary bg-primary/[0.06] font-bold"
                        : "text-on-surface-variant active:bg-black/5 hover:bg-black/5"
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href="/search"
                  style={navFontStyle}
                  className={`flex min-h-11 items-center gap-2 px-3 py-2.5 text-[16px] rounded-xl transition-colors ${
                    pathname === "/search"
                      ? "text-primary bg-primary/[0.06] font-bold"
                      : "text-on-surface-variant active:bg-black/5 hover:bg-black/5"
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">search</span>
                  搜索
                </Link>
                {authed && (
                  <Link
                    href="/admin"
                    style={navFontStyle}
                    className={`flex min-h-11 items-center gap-2 px-3 py-2.5 text-[16px] rounded-xl transition-colors ${
                      pathname === "/admin"
                        ? "text-primary bg-primary/[0.06] font-bold"
                        : "text-on-surface-variant active:bg-black/5 hover:bg-black/5"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">dashboard</span>
                    管理后台
                  </Link>
                )}
              </Drawer.Body>
              {authed && (
                <Drawer.Footer className="pb-[max(1rem,env(safe-area-inset-bottom))]">
                  <Button fullWidth style={navFontStyle} onPress={handleLogout}>
                    退出登录
                  </Button>
                </Drawer.Footer>
              )}
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </nav>
  );
}
