"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { Card, Chip, SearchField, Spinner } from "@heroui/react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { OPTICAL_EASE, SpotlightSurface, StageFade } from "@/components/MotionPrimitives";
import { resolvePhotoUrl } from "@/lib/api-server";

const MONO = "'JetBrains Mono', 'Noto Serif SC', monospace";

interface SearchPhoto {
  id: number;
  title: string;
  shoot_time: string | null;
  camera_model: string;
  location_name: string;
  thumb_url?: string;
  image_url?: string;
}

interface SearchArticle {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  tags: string;
  created_at: string;
}

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduced = useReducedMotion();
  const initialQ = searchParams.get("q") || "";
  const [q, setQ] = useState(initialQ);
  const [result, setResult] = useState<{
    query: string;
    photos: SearchPhoto[];
    articles: SearchArticle[];
  } | null>(null);

  const query = q.trim();
  // 结果只属于取出它时的那个查询：查询一变就视为未落地，
  // 于是 loading / searched / 列表全变成派生值，effect 里不再同步 setState。
  const current = result && result.query === query ? result : null;
  const loading = query !== "" && current === null;
  const searched = current !== null;
  const photos = current?.photos ?? [];
  const articles = current?.articles ?? [];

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
        setResult({ query, photos: data.photos || [], articles: data.articles || [] });
      } catch {
        setResult({ query, photos: [], articles: [] });
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query, router, searchParams]);

  const total = photos.length + articles.length;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-5xl px-5 py-12 md:px-14 md:py-16">
        <StageFade scaleFrom={1} y={10}>
        <header className="mb-10">
          <div className="mb-6 border-b border-border-subtle pb-5">
            <h1
              className="text-2xl tracking-[0.04em] text-primary uppercase md:text-3xl"
              style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
            >
              Search
            </h1>
          </div>
          <SearchField
            value={q}
            onChange={setQ}
            className="w-full [&_.searchfield__group]:rounded-xl [&_.searchfield__group]:border [&_.searchfield__group]:border-border-subtle [&_.searchfield__group]:bg-surface [&_.searchfield__group]:px-3 [&_.searchfield__group]:py-1 [&_.searchfield__group]:shadow-none focus-within:[&_.searchfield__group]:border-primary/50"
          >
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input
                placeholder="搜索照片、笔记、地点、相机、镜头…"
                className="text-base py-2 placeholder:text-on-surface-variant/50"
                style={{ fontFamily: "var(--font-display)" }}
                autoFocus
              />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
        </header>
        </StageFade>

        {loading && (
          <div className="flex items-center gap-3 text-on-surface-variant py-8">
            <Spinner size="sm" />
            <span className="text-body-md" style={{ fontFamily: MONO }}>搜索中...</span>
          </div>
        )}

        {!loading && searched && (
          <>
            <div className="mb-8">
              <span className="text-metadata-sm text-outline" style={{ fontFamily: MONO }}>
                共 {total} 条结果 · &quot;{q.trim()}&quot;
              </span>
            </div>

            {photos.length > 0 && (
              <section className="mb-12">
                <h2 className="text-label-caps text-secondary tracking-widest border-b border-primary/15 pb-2 mb-5 uppercase">
                  照片 · {photos.length}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {photos.map((p, i) => (
                    <motion.div
                      key={p.id}
                      initial={reduced ? false : { opacity: 0, y: 12, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.36, delay: Math.min(i * 0.03, 0.24), ease: OPTICAL_EASE }}
                    >
                    <Link
                      href={`/photo/${p.id}`}
                      className="group relative block aspect-square overflow-hidden rounded-xl border border-border-subtle bg-surface transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_28px_rgba(20,20,20,0.12)]"
                    >
                      <img
                        src={resolvePhotoUrl(p, true)}
                        alt={p.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent px-2.5 py-2">
                        <p className="text-metadata-sm text-white truncate">{p.title}</p>
                      </div>
                    </Link>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {articles.length > 0 && (
              <section className="mb-12">
                <h2 className="text-label-caps text-secondary tracking-widest border-b border-primary/15 pb-2 mb-5 uppercase">
                  笔记 · {articles.length}
                </h2>
                <div className="space-y-3">
                  {articles.map((a, i) => (
                    <motion.div
                      key={a.id}
                      initial={reduced ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.36, delay: Math.min(i * 0.04, 0.2), ease: OPTICAL_EASE }}
                    >
                    <SpotlightSurface className="rounded-2xl border border-border-subtle bg-surface transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_10px_26px_rgba(20,20,20,0.06)]">
                    <Link href={`/blog/${a.slug}`} className="block">
                      <Card className="bg-transparent border-0 p-5 md:p-6 shadow-none">
                        <h3
                          className="text-body-lg text-primary mb-1"
                          style={{ fontFamily: "var(--font-sigma), 'Noto Serif SC', serif" }}
                        >
                          {a.title}
                        </h3>
                        {a.excerpt && (
                          <p className="text-body-md text-on-surface-variant line-clamp-2 mb-2">{a.excerpt}</p>
                        )}
                        <div className="flex gap-2 flex-wrap">
                          {a.tags
                            .split(",")
                            .filter(Boolean)
                            .map((tag) => (
                              <Chip key={tag} size="sm" variant="soft">
                                <Chip.Label>{tag}</Chip.Label>
                              </Chip>
                            ))}
                        </div>
                      </Card>
                    </Link>
                    </SpotlightSurface>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {total === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <span className="material-symbols-outlined text-[40px] text-outline mb-3">
                  search_off
                </span>
                <p className="text-body-md text-on-surface-variant">无匹配结果</p>
              </div>
            )}
          </>
        )}

        {!loading && !searched && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <span className="material-symbols-outlined text-[40px] text-outline/70 mb-3">
              search
            </span>
            <p className="text-metadata-sm text-outline" style={{ fontFamily: MONO }}>
              标题 · 地点 · 相机 · 镜头 · 标签
            </p>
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
