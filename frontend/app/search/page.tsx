"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { Chip, Spinner } from "@heroui/react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { OPTICAL_EASE, SpotlightSurface, StageFade } from "@/components/MotionPrimitives";
import { useShortcutLabel } from "@/components/CommandPalette";
import { resolvePhotoUrl } from "@/lib/api-server";

const RECENT_KEY = "gallery_recent_searches";

interface SearchPhoto {
  id: number;
  title: string;
  shoot_time: string | null;
  camera_model: string;
  lens_model?: string;
  location_name: string;
  thumb_url?: string;
  image_url?: string;
}

interface SearchAlbum {
  id: number;
  slug: string;
  title: string;
  description: string;
  cover_thumb_url: string;
  photo_count: number;
}

interface SearchArticle {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  tags: string;
  created_at: string;
}

interface SuggestionItem {
  label: string;
  count: number;
}

interface SuggestionsData {
  locations: SuggestionItem[];
  cameras: SuggestionItem[];
  lenses: SuggestionItem[];
  recent_photos: SearchPhoto[];
  counts: {
    photos: number;
    albums: number;
    articles: number;
  };
}

type ResultTab = "all" | "photos" | "albums" | "articles";

function loadRecent(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveRecent(term: string, prev: string[]): string[] {
  const clean = term.trim();
  if (!clean) return prev;
  const next = [clean, ...prev.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota
  }
  return next;
}

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduced = useReducedMotion();
  const shortcut = useShortcutLabel();
  const inputRef = useRef<HTMLInputElement>(null);
  const initialQ = searchParams.get("q") || "";
  const [q, setQ] = useState(initialQ);
  const [activeTab, setActiveTab] = useState<ResultTab>("all");
  const [recentTerms, setRecentTerms] = useState<string[]>(() => loadRecent());
  const [suggestions, setSuggestions] = useState<SuggestionsData | null>(null);
  const [result, setResult] = useState<{
    query: string;
    photos: SearchPhoto[];
    albums: SearchAlbum[];
    articles: SearchArticle[];
  } | null>(null);

  const query = q.trim();
  const current = result && result.query === query ? result : null;
  const loading = query !== "" && current === null;
  const searched = current !== null;
  const photos = current?.photos ?? [];
  const albums = current?.albums ?? [];
  const articles = current?.articles ?? [];

  // 加载真实图库检索索引建议
  useEffect(() => {
    let active = true;
    fetch("/api/search/suggestions")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: SuggestionsData | null) => {
        if (active && d) setSuggestions(d);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // 快捷键：/ 或 Cmd+K 聚焦，Esc 清空
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "Escape" && document.activeElement === inputRef.current && q) {
        setQ("");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q]);

  useEffect(() => {
    const urlQ = (searchParams.get("q") || "").trim();
    if (query !== urlQ) {
      router.replace(query ? `/search?q=${encodeURIComponent(query)}` : "/search", { scroll: false });
    }
    if (!query) return;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        setResult({
          query,
          photos: data.photos || [],
          albums: data.albums || [],
          articles: data.articles || [],
        });
        setRecentTerms((prev) => saveRecent(query, prev));
      } catch {
        setResult({ query, photos: [], albums: [], articles: [] });
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [query, router, searchParams]);

  const applySuggestion = (term: string) => {
    setActiveTab("all");
    setQ(term);
    inputRef.current?.focus();
  };

  const removeRecent = (term: string) => {
    setRecentTerms((prev) => {
      const next = prev.filter((x) => x !== term);
      try {
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const total = photos.length + albums.length + articles.length;
  const showPhotos = activeTab === "all" || activeTab === "photos";
  const showAlbums = activeTab === "all" || activeTab === "albums";
  const showArticles = activeTab === "all" || activeTab === "articles";

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-7 sm:px-5 sm:py-10 md:px-14 md:py-16">
        {/* 居中光学检索台 */}
        <StageFade scaleFrom={1} y={10}>
          <header className="mx-auto mb-7 sm:mb-10 max-w-3xl">
            <div className="mb-6 flex items-end justify-between gap-4 border-b border-border-subtle pb-4">
              <div>
                <div
                  className="mb-1.5 flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-outline"
                  style={{ fontFamily: "var(--font-sigma)", fontWeight: 500 }}
                >
                  <span className="h-[1.5px] w-3 bg-tertiary" />
                  <span>ARCHIVE INDEX</span>
                </div>
                <h1
                  className="text-3xl tracking-[0.03em] text-primary md:text-4xl"
                  style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
                >
                  Search
                </h1>
              </div>

              {suggestions && (
                <div
                  className="hidden sm:flex items-center gap-4 text-xs tabular-nums text-outline"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  <span>{suggestions.counts.photos} 照片</span>
                  <span className="h-3 w-px bg-border-subtle" />
                  <span>{suggestions.counts.albums} 相册</span>
                  <span className="h-3 w-px bg-border-subtle" />
                  <span>{suggestions.counts.articles} 笔记</span>
                </div>
              )}
            </div>

            {/* 磨砂圆角大检索框 */}
            <div className="group relative flex items-center rounded-2xl border border-primary/14 bg-surface/92 px-4 py-1.5 shadow-[0_8px_30px_rgba(20,20,20,0.06)] backdrop-blur-md transition-all duration-300 focus-within:border-primary/40 focus-within:bg-surface focus-within:shadow-[0_14px_40px_rgba(20,20,20,0.10)]">
              <span
                aria-hidden="true"
                className="material-symbols-outlined mr-3 text-[22px] text-outline transition-colors duration-200 group-focus-within:text-primary"
              >
                search
              </span>
              <input
                ref={inputRef}
                type="text"
                value={q}
                onChange={(e) => {
                  setActiveTab("all");
                  setQ(e.target.value);
                }}
                placeholder="搜索照片、相册、笔记、地点、机身或镜头…"
                aria-label="全站搜索"
                autoFocus
                className="h-12 w-full bg-transparent text-base text-primary outline-none placeholder:text-outline/65 md:text-[17px]"
                style={{ fontFamily: "var(--font-display)" }}
              />
              <div className="ml-2 flex shrink-0 items-center gap-2">
                {loading && <Spinner size="sm" />}
                {q && (
                  <button
                    type="button"
                    onClick={() => {
                      setQ("");
                      inputRef.current?.focus();
                    }}
                    aria-label="清除搜索"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-outline transition-colors hover:bg-primary/[0.07] hover:text-primary cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  </button>
                )}
                <kbd
                  className="hidden sm:inline-flex items-center rounded-lg border border-border-subtle bg-surface-container-low px-2 py-0.5 text-[10px] tracking-[0.06em] text-outline"
                  style={{ fontFamily: "var(--font-sigma)", fontWeight: 500 }}
                >
                  {q ? "ESC" : shortcut}
                </kbd>
              </div>
            </div>

            {/* 最近搜索胶囊 */}
            {!query && recentTerms.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[11px] tracking-[0.08em] text-outline">最近</span>
                {recentTerms.map((term) => (
                  <span
                    key={term}
                    className="inline-flex items-center gap-1 rounded-full border border-border-subtle/90 bg-surface/85 pl-3 pr-1.5 py-1 text-xs text-primary/85 backdrop-blur-sm transition-colors hover:border-primary/35"
                  >
                    <button
                      type="button"
                      onClick={() => applySuggestion(term)}
                      className="cursor-pointer hover:text-primary"
                    >
                      {term}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRecent(term)}
                      aria-label={`移除 ${term}`}
                      className="flex h-4 w-4 items-center justify-center rounded-full text-outline/70 hover:bg-primary/10 hover:text-primary cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[12px]">close</span>
                    </button>
                  </span>
                ))}
              </div>
            )}
          </header>
        </StageFade>

        {/* 未输入时的策展索引视图 */}
        {!loading && !searched && (
          <div className="mx-auto max-w-5xl space-y-10">
            {suggestions &&
              (suggestions.locations.length > 0 ||
                suggestions.cameras.length > 0 ||
                suggestions.lenses.length > 0) && (
                <section className="rounded-2xl border border-border-subtle/90 bg-surface/82 p-6 shadow-[0_8px_28px_rgba(20,20,20,0.04)] backdrop-blur-md md:p-8">
                  <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-7">
                    {[
                      { title: "地点", icon: "location_on", items: suggestions.locations },
                      { title: "机身", icon: "photo_camera", items: suggestions.cameras },
                      { title: "镜头", icon: "camera", items: suggestions.lenses },
                    ].map((group) => (
                      <div key={group.title} className="space-y-3.5">
                        <div className="flex items-center gap-1.5 border-b border-border-subtle/70 pb-2.5 text-xs tracking-[0.12em] text-outline">
                          <span className="material-symbols-outlined text-[15px] text-primary/70">
                            {group.icon}
                          </span>
                          <span>{group.title}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {group.items.map((item) => (
                            <button
                              key={item.label}
                              type="button"
                              onClick={() => applySuggestion(item.label)}
                              className="group inline-flex max-w-full items-baseline gap-1.5 rounded-full border border-border-subtle bg-surface/90 px-3 py-1.5 text-xs text-primary/90 transition-all duration-200 hover:-translate-y-px hover:border-primary hover:bg-primary hover:text-on-primary cursor-pointer"
                            >
                              <span className="truncate max-w-[190px]">{item.label}</span>
                              <span
                                className="shrink-0 text-[10px] tabular-nums text-outline transition-colors group-hover:text-on-primary/75"
                                style={{ fontFamily: "var(--font-display)" }}
                              >
                                {item.count}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

            {/* 近期作品印样条 */}
            {suggestions && suggestions.recent_photos.length > 0 && (
              <section>
                <div className="mb-4 flex items-baseline justify-between border-b border-border-subtle pb-2.5">
                  <span
                    className="text-xs uppercase tracking-[0.18em] text-outline"
                    style={{ fontFamily: "var(--font-sigma)", fontWeight: 500 }}
                  >
                    RECENT FRAMES
                  </span>
                  <Link
                    href="/gallery"
                    className="inline-flex items-center gap-1 text-xs text-outline transition-colors hover:text-primary"
                  >
                    全部图库
                    <span className="material-symbols-outlined text-[14px]">east</span>
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                  {suggestions.recent_photos.map((p, i) => (
                    <motion.div
                      key={p.id}
                      initial={reduced ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: i * 0.04, ease: OPTICAL_EASE }}
                    >
                      <Link
                        href={`/photo/${p.id}`}
                        className="group relative block aspect-[4/3] overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-[0_6px_16px_rgba(0,0,0,0.16),0_14px_30px_rgba(0,0,0,0.12)] transition-all duration-500 ease-out hover:-translate-y-1.5 hover:border-primary/35 hover:shadow-[0_12px_26px_rgba(0,0,0,0.24)]"
                      >
                        <img
                          src={resolvePhotoUrl(p, true)}
                          alt={p.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent px-2.5 py-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                          <p className="truncate text-[11px] text-white">{p.title || `#${p.id}`}</p>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* 搜索结果态 */}
        {!loading && searched && (
          <div className="space-y-10">
            {/* 分类胶囊切换条 + 命中统计 */}
            <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-b border-border-subtle pb-4">
              <div
                role="tablist"
                aria-label="结果分类筛选"
                className="inline-flex max-w-full overflow-x-auto items-center rounded-full border border-primary/12 bg-surface/88 p-1 shadow-[0_1px_3px_rgba(20,20,20,0.04)] backdrop-blur-md"
                style={{ scrollbarWidth: "none" }}
              >
                {(
                  [
                    { id: "all", label: "全部", count: total },
                    { id: "photos", label: "照片", count: photos.length },
                    { id: "albums", label: "相册", count: albums.length },
                    { id: "articles", label: "笔记", count: articles.length },
                  ] as const
                ).map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative inline-flex items-baseline gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                        selected ? "text-on-primary" : "text-on-surface-variant hover:text-primary"
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="search-tab-pill"
                          transition={{ type: "spring", stiffness: 440, damping: 34 }}
                          className="absolute inset-0 rounded-full bg-primary"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                      <span
                        className={`relative z-10 text-[10px] tabular-nums ${
                          selected ? "text-on-primary/75" : "text-outline"
                        }`}
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <span
                className="text-xs text-outline tabular-nums"
                style={{ fontFamily: "var(--font-display)" }}
              >
                “{query}” · 共 {total} 项
              </span>
            </div>

            {/* 命中相册 */}
            {showAlbums && albums.length > 0 && (
              <section>
                <div className="mb-4 flex items-baseline justify-between border-b border-primary/12 pb-2">
                  <h2 className="text-xs uppercase tracking-[0.16em] text-outline">
                    相册 · {albums.length}
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {albums.map((alb, i) => (
                    <motion.div
                      key={alb.id}
                      initial={reduced ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: Math.min(i * 0.04, 0.2), ease: OPTICAL_EASE }}
                    >
                      <Link
                        href={`/album/${alb.slug}`}
                        className="group flex items-center gap-4 rounded-2xl border border-border-subtle bg-surface/88 p-3 shadow-[0_4px_16px_rgba(20,20,20,0.05)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_12px_28px_rgba(20,20,20,0.10)]"
                      >
                        <div className="h-16 w-22 shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-surface-container-low">
                          {alb.cover_thumb_url ? (
                            <img
                              src={alb.cover_thumb_url}
                              alt={alb.title}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-outline/60">
                              <span className="material-symbols-outlined text-[20px]">photo_album</span>
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3
                            className="truncate text-[16px] text-primary"
                            style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}
                          >
                            {alb.title}
                          </h3>
                          <p className="mt-1 text-xs text-outline tabular-nums">
                            {alb.photo_count} 张照片
                          </p>
                        </div>
                        <span className="material-symbols-outlined mr-1 text-[16px] text-outline/60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary">
                          east
                        </span>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {/* 命中照片 */}
            {showPhotos && photos.length > 0 && (
              <section>
                <div className="mb-5 flex items-baseline justify-between border-b border-primary/12 pb-2">
                  <h2 className="text-xs uppercase tracking-[0.16em] text-outline">
                    照片 · {photos.length}
                  </h2>
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {photos.map((p, i) => {
                    const meta = [p.location_name, p.camera_model].filter(Boolean).join(" · ");
                    return (
                      <motion.div
                        key={p.id}
                        initial={reduced ? false : { opacity: 0, y: 12, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.36, delay: Math.min(i * 0.025, 0.22), ease: OPTICAL_EASE }}
                      >
                        <Link
                          href={`/photo/${p.id}`}
                          className="group relative block aspect-[4/3] overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-[0_6px_14px_rgba(0,0,0,0.18),0_18px_36px_rgba(0,0,0,0.16)] transition-all duration-500 ease-out hover:-translate-y-1.5 hover:border-primary/35 hover:shadow-[0_14px_30px_rgba(0,0,0,0.28)]"
                        >
                          <img
                            src={resolvePhotoUrl(p, true)}
                            alt={p.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent px-3 pb-2.5 pt-8">
                            <p
                              className="truncate text-[13px] text-white leading-tight"
                              style={{ fontFamily: "var(--font-display)" }}
                            >
                              {p.title || `#${p.id}`}
                            </p>
                            {meta && (
                              <p className="mt-0.5 truncate text-[10px] text-white/75">
                                {meta}
                              </p>
                            )}
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 命中笔记 */}
            {showArticles && articles.length > 0 && (
              <section>
                <div className="mb-5 flex items-baseline justify-between border-b border-primary/12 pb-2">
                  <h2 className="text-xs uppercase tracking-[0.16em] text-outline">
                    笔记 · {articles.length}
                  </h2>
                </div>
                <div className="space-y-3">
                  {articles.map((a, i) => (
                    <motion.div
                      key={a.id}
                      initial={reduced ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.36, delay: Math.min(i * 0.04, 0.2), ease: OPTICAL_EASE }}
                    >
                      <SpotlightSurface className="rounded-2xl border border-border-subtle bg-surface/88 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_28px_rgba(20,20,20,0.08)]">
                        <Link href={`/blog/${a.slug}`} className="block p-5 md:p-6">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3
                              className="text-lg text-primary"
                              style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
                            >
                              {a.title}
                            </h3>
                            <span
                              className="text-xs text-outline tabular-nums"
                              style={{ fontFamily: "var(--font-display)" }}
                            >
                              {new Date(a.created_at).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })}
                            </span>
                          </div>
                          {a.excerpt && (
                            <p className="mt-1.5 text-sm leading-relaxed text-on-surface-variant line-clamp-2">
                              {a.excerpt}
                            </p>
                          )}
                          {a.tags && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {a.tags
                                .split(",")
                                .filter(Boolean)
                                .map((tag) => (
                                  <Chip key={tag} size="sm" variant="soft">
                                    <Chip.Label>{tag.trim()}</Chip.Label>
                                  </Chip>
                                ))}
                            </div>
                          )}
                        </Link>
                      </SpotlightSurface>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {/* 空结果态 */}
            {(total === 0 ||
              (activeTab === "photos" && photos.length === 0) ||
              (activeTab === "albums" && albums.length === 0) ||
              (activeTab === "articles" && articles.length === 0)) && (
              <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface/80 px-6 py-16 text-center backdrop-blur-sm">
                <span className="material-symbols-outlined mb-3 text-[36px] text-outline/70">
                  search_off
                </span>
                <p className="text-sm text-on-surface-variant">没有找到匹配的内容</p>
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab !== "all" && total > 0) {
                      setActiveTab("all");
                    } else {
                      setQ("");
                      inputRef.current?.focus();
                    }
                  }}
                  className="mt-4 rounded-full border border-border-subtle bg-surface px-4 py-1.5 text-xs text-primary transition-colors hover:border-primary hover:bg-primary hover:text-on-primary cursor-pointer"
                >
                  {activeTab !== "all" && total > 0 ? "查看全部分类" : "返回检索索引"}
                </button>
              </div>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1 flex items-center justify-center">
            <Spinner size="sm" />
          </main>
          <Footer />
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
