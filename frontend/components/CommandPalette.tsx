"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Spinner } from "@heroui/react";
import { getAuthServerSnapshot, getAuthSnapshot, subscribeAuth } from "@/lib/api";
import { resolvePhotoUrl } from "@/lib/api-server";
import { OPTICAL_EASE } from "@/components/MotionPrimitives";

interface SearchPhoto {
  id: number;
  title: string;
  camera_model: string;
  location_name: string;
  thumb_url?: string;
  image_url?: string;
}

interface SearchAlbum {
  id: number;
  slug: string;
  title: string;
  photo_count: number;
  cover_thumb_url: string;
}

interface SearchArticle {
  id: number;
  slug: string;
  title: string;
}

interface SuggestionItem {
  label: string;
  count: number;
}

interface PaletteAction {
  id: string;
  group: string;
  label: string;
  sub?: string;
  icon?: string;
  thumb?: string;
  run: () => void;
}

export const OPEN_COMMAND_PALETTE_EVENT = "gallery:open-command-palette";

const noopSubscribe = () => () => {};
function getClientShortcutLabel(): string {
  if (typeof navigator === "undefined") return "Ctrl+K";
  const ua = `${navigator.platform || ""} ${navigator.userAgent || ""}`;
  return /Mac|iPhone|iPad|iPod/i.test(ua) ? "⌘K" : "Ctrl+K";
}
function getServerShortcutLabel(): string {
  return "Ctrl+K";
}

/** 自动识别系统：macOS 显示 ⌘K，Windows / Linux 显示 Ctrl+K（无 SSR 水合差异） */
export function useShortcutLabel(): string {
  return useSyncExternalStore(noopSubscribe, getClientShortcutLabel, getServerShortcutLabel);
}

export function triggerCommandPalette() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT));
  }
}

const NAV_COMMANDS = [
  { href: "/", label: "首页", sub: "Home", icon: "home" },
  { href: "/gallery", label: "图库", sub: "Gallery", icon: "photo_library" },
  { href: "/albums", label: "相册", sub: "Albums", icon: "photo_album" },
  { href: "/blog", label: "笔记", sub: "Journal", icon: "article" },
  { href: "/map", label: "足迹", sub: "Footprints", icon: "public" },
  { href: "/equipment", label: "器材", sub: "Equipment", icon: "camera" },
  { href: "/year", label: "年鉴", sub: "Year in Review", icon: "auto_awesome" },
  { href: "/search", label: "完整搜索页", sub: "Full Search", icon: "search" },
] as const;

export default function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const authed = useSyncExternalStore(subscribeAuth, getAuthSnapshot, getAuthServerSnapshot);
  const shortcut = useShortcutLabel();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [randomBusy, setRandomBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<{
    locations: SuggestionItem[];
    lenses: SuggestionItem[];
  } | null>(null);
  const [results, setResults] = useState<{
    q: string;
    photos: SearchPhoto[];
    albums: SearchAlbum[];
    articles: SearchArticle[];
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const suggestionsLoadedRef = useRef(false);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  }, []);

  const openPalette = useCallback(() => {
    setOpen(true);
    setActiveIndex(0);
    requestAnimationFrame(() => inputRef.current?.focus());
    if (!suggestionsLoadedRef.current) {
      suggestionsLoadedRef.current = true;
      fetch("/api/search/suggestions")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) {
            setSuggestions({
              locations: (d.locations || []).slice(0, 5),
              lenses: (d.lenses || []).slice(0, 4),
            });
          }
        })
        .catch(() => {});
    }
  }, []);

  // 全局 ⌘K / Ctrl+K 以及自定义事件唤起（/search 页面本身留给页内输入框）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (pathname === "/search") return;
        e.preventDefault();
        if (open) close();
        else openPalette();
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        close();
      }
    };
    const onEvent = () => openPalette();
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onEvent);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onEvent);
    };
  }, [pathname, open, close, openPalette]);

  // 路由切换时自动关闭
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => close());
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // 实时搜索防抖
  const trimmed = query.trim();
  useEffect(() => {
    if (!open || !trimmed) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!cancelled) {
          setResults({
            q: trimmed,
            photos: (data.photos || []).slice(0, 6),
            albums: (data.albums || []).slice(0, 3),
            articles: (data.articles || []).slice(0, 3),
          });
          setActiveIndex(0);
        }
      } catch {
        if (!cancelled) setResults({ q: trimmed, photos: [], albums: [], articles: [] });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, trimmed]);

  const jumpRandom = useCallback(async () => {
    if (randomBusy) return;
    setRandomBusy(true);
    try {
      const res = await fetch("/api/photos/spotlight", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data?.random_id) {
          close();
          router.push(`/photo/${data.random_id}`);
          return;
        }
      }
    } catch {
      // ignore
    } finally {
      setRandomBusy(false);
    }
    close();
    router.push("/gallery");
  }, [randomBusy, close, router]);

  const navigate = useCallback(
    (href: string) => {
      close();
      router.push(href);
    },
    [close, router],
  );

  const actions = useMemo<PaletteAction[]>(() => {
    const list: PaletteAction[] = [];

    if (!trimmed) {
      list.push({
        id: "act-random",
        group: "快捷操作",
        label: randomBusy ? "正在抽取作品…" : "随机看一张作品",
        sub: "Random Frame",
        icon: "shuffle",
        run: () => void jumpRandom(),
      });
      for (const nav of NAV_COMMANDS) {
        list.push({
          id: `nav-${nav.href}`,
          group: "前往页面",
          label: nav.label,
          sub: nav.sub,
          icon: nav.icon,
          run: () => navigate(nav.href),
        });
      }
      if (authed) {
        list.push({
          id: "nav-admin",
          group: "前往页面",
          label: "管理后台",
          sub: "Admin",
          icon: "dashboard",
          run: () => navigate("/admin"),
        });
      }
      return list;
    }

    const cur = results && results.q === trimmed ? results : null;
    if (cur) {
      for (const p of cur.photos) {
        list.push({
          id: `photo-${p.id}`,
          group: "照片",
          label: p.title || `#${p.id}`,
          sub: [p.location_name, p.camera_model].filter(Boolean).join(" · "),
          thumb: resolvePhotoUrl(p, true),
          run: () => navigate(`/photo/${p.id}`),
        });
      }
      for (const a of cur.albums) {
        list.push({
          id: `album-${a.id}`,
          group: "相册",
          label: a.title,
          sub: `${a.photo_count} 张`,
          icon: "photo_album",
          thumb: a.cover_thumb_url || undefined,
          run: () => navigate(`/album/${a.slug}`),
        });
      }
      for (const art of cur.articles) {
        list.push({
          id: `art-${art.id}`,
          group: "笔记",
          label: art.title,
          sub: "Journal",
          icon: "article",
          run: () => navigate(`/blog/${art.slug}`),
        });
      }
    }

    // 匹配页面名称
    const lower = trimmed.toLowerCase();
    for (const nav of NAV_COMMANDS) {
      if (nav.label.toLowerCase().includes(lower) || nav.sub.toLowerCase().includes(lower)) {
        list.push({
          id: `match-nav-${nav.href}`,
          group: "页面",
          label: nav.label,
          sub: nav.sub,
          icon: nav.icon,
          run: () => navigate(nav.href),
        });
      }
    }

    list.push({
      id: "full-search",
      group: "检索",
      label: `在搜索页查看「${trimmed}」全部结果`,
      sub: "Enter",
      icon: "north_east",
      run: () => navigate(`/search?q=${encodeURIComponent(trimmed)}`),
    });

    return list;
  }, [trimmed, results, authed, randomBusy, jumpRandom, navigate]);

  const safeIndex = actions.length > 0 ? Math.min(activeIndex, actions.length - 1) : 0;

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (actions.length > 0) setActiveIndex((i) => (i + 1) % actions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (actions.length > 0) setActiveIndex((i) => (i - 1 + actions.length) % actions.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      actions[safeIndex]?.run();
    }
  };

  // 按分组归类渲染（保留原始扁平索引以便键盘高亮）
  const grouped = useMemo(() => {
    const map = new Map<string, { action: PaletteAction; flatIndex: number }[]>();
    actions.forEach((action, flatIndex) => {
      const arr = map.get(action.group) ?? [];
      arr.push({ action, flatIndex });
      map.set(action.group, arr);
    });
    return Array.from(map.entries());
  }, [actions]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="快捷命令面板"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={close}
          className="fixed inset-0 z-[1650] flex items-start justify-center bg-black/28 px-4 pt-[11vh] backdrop-blur-sm sm:pt-[14vh]"
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.2, ease: OPTICAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[580px] overflow-hidden rounded-2xl border border-primary/14 bg-surface/95 shadow-[0_24px_70px_rgba(15,15,15,0.28)] backdrop-blur-2xl"
          >
            {/* 输入框 */}
            <div className="flex items-center gap-3 border-b border-border-subtle/90 px-4 py-3.5">
              <span className="material-symbols-outlined text-[20px] text-outline">search</span>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={onInputKeyDown}
                placeholder="搜索照片、相册、笔记、地点、器材，或跳转页面…"
                className="w-full bg-transparent text-[14.5px] text-primary outline-none placeholder:text-outline/65"
                style={{ fontFamily: "var(--font-display)" }}
              />
              {loading && <Spinner size="sm" />}
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  aria-label="清空"
                  className="flex h-6 w-6 items-center justify-center rounded-full text-outline hover:bg-primary/8 hover:text-primary cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              )}
              <kbd className="hidden sm:inline-flex rounded-md border border-border-subtle bg-surface-container-low px-1.5 py-0.5 font-mono text-[10px] text-outline">
                ESC
              </kbd>
            </div>

            {/* 热门城市/镜头快筛（无输入时） */}
            {!trimmed && suggestions && (suggestions.locations.length > 0 || suggestions.lenses.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5 border-b border-border-subtle/70 bg-surface-paper/80 px-4 py-2.5">
                {suggestions.locations.map((loc) => (
                  <button
                    key={`loc-${loc.label}`}
                    type="button"
                    onClick={() => setQuery(loc.label)}
                    className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 text-[11px] text-on-surface-variant transition-colors hover:border-primary/45 hover:text-primary cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[12px] text-outline">location_on</span>
                    <span>{loc.label.split(",")[0]}</span>
                  </button>
                ))}
                {suggestions.lenses.slice(0, 2).map((lens) => (
                  <button
                    key={`lens-${lens.label}`}
                    type="button"
                    onClick={() => setQuery(lens.label)}
                    className="inline-flex max-w-[170px] items-center gap-1 rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 text-[11px] text-on-surface-variant transition-colors hover:border-primary/45 hover:text-primary cursor-pointer"
                  >
                    <span className="material-symbols-outlined shrink-0 text-[12px] text-outline">camera</span>
                    <span className="truncate">{lens.label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* 命令与结果列表 */}
            <div ref={listRef} className="max-h-[54vh] overflow-y-auto p-2">
              {grouped.map(([group, items]) => (
                <div key={group} className="mb-2 last:mb-0">
                  <div className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-outline">
                    {group}
                  </div>
                  <div className="space-y-0.5">
                    {items.map(({ action, flatIndex }) => {
                      const active = flatIndex === safeIndex;
                      return (
                        <button
                          key={action.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(flatIndex)}
                          onClick={action.run}
                          className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                            active
                              ? "bg-primary text-on-primary"
                              : "text-primary hover:bg-primary/[0.06]"
                          }`}
                        >
                          {action.thumb ? (
                            <img
                              src={action.thumb}
                              alt=""
                              className="h-9 w-12 shrink-0 rounded-md object-cover ring-1 ring-black/15"
                            />
                          ) : (
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                                active
                                  ? "bg-on-primary/14 text-on-primary"
                                  : "bg-surface-container-low text-outline"
                              }`}
                            >
                              <span className="material-symbols-outlined text-[17px]">
                                {action.icon || "arrow_forward"}
                              </span>
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <div
                              className="truncate text-[13.5px]"
                              style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}
                            >
                              {action.label}
                            </div>
                            {action.sub && (
                              <div
                                className={`truncate font-mono text-[10.5px] ${
                                  active ? "text-on-primary/70" : "text-outline"
                                }`}
                              >
                                {action.sub}
                              </div>
                            )}
                          </div>
                          <span
                            className={`material-symbols-outlined shrink-0 text-[15px] ${
                              active ? "text-on-primary/80" : "text-outline/40"
                            }`}
                          >
                            subdirectory_arrow_left
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* 底部按键提示 */}
            <div className="flex items-center justify-between border-t border-border-subtle/80 bg-surface-paper/75 px-4 py-2 font-mono text-[10px] text-outline">
              <div className="flex items-center gap-3">
                <span>↑↓ 选择</span>
                <span>↵ 打开</span>
                <span>ESC 关闭</span>
              </div>
              <span>{shortcut}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
