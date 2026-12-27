import { fetchArticle, fetchArticles, getPhotoImageUrl } from "@/lib/api-server";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ViewCounter from "@/components/ViewCounter";
import CommentSection from "@/components/CommentSection";
import PhotoLightbox from "@/components/PhotoLightbox";
import ArticleBody from "@/components/ArticleBody";
import { StageFade } from "@/components/MotionPrimitives";
import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const article = await fetchArticle(slug);
    return {
      title: article.title,
      description: article.excerpt || undefined,
      openGraph: {
        title: article.title,
        description: article.excerpt || undefined,
        type: "article",
      },
    };
  } catch {
    return { title: "Article" };
  }
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

function estimateReadMinutes(md: string): number {
  const plain = (md || "").replace(/```[\s\S]*?```/g, " ").replace(/[#>*`_\-\[\]()]/g, " ");
  const cjk = (plain.match(/[\u3400-\u9fff]/g) || []).length;
  const words = (plain.replace(/[\u3400-\u9fff]/g, " ").match(/[A-Za-z0-9]+/g) || []).length;
  return Math.max(1, Math.ceil(cjk / 320 + words / 200));
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let article: Awaited<ReturnType<typeof fetchArticle>> | null = null;
  let allArticles: Awaited<ReturnType<typeof fetchArticles>> = [];
  try {
    const [a, list] = await Promise.all([
      fetchArticle(slug),
      fetchArticles().catch(() => []),
    ]);
    article = a;
    allArticles = list;
  } catch {
    // not found
  }

  if (!article) {
    notFound();
  }

  const currentIdx = allArticles.findIndex((item) => item.slug === article.slug);
  const prevArticle = currentIdx > 0 ? allArticles[currentIdx - 1] : null;
  const nextArticle =
    currentIdx >= 0 && currentIdx < allArticles.length - 1 ? allArticles[currentIdx + 1] : null;

  const coverUrl = article.cover_photo_id ? getPhotoImageUrl(article.cover_photo_id) : null;
  const readMins = estimateReadMinutes(article.content_md);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-5 py-12 md:px-10 md:py-16">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-on-surface-variant hover:text-primary transition-colors mb-8"
          style={{ fontFamily: "var(--font-display)" }}
        >
          <span className="material-symbols-outlined text-[15px]">west</span>
          返回笔记
        </Link>

        <StageFade scaleFrom={1} y={10}>
          <header className="mb-10 border-b border-border-subtle pb-7">
            <h1
              className="text-2xl md:text-4xl text-primary leading-tight mb-4"
              style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
            >
              {article.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-mono tracking-wider text-outline">
              <span>{formatDate(article.created_at)}</span>
              <span>{readMins} MIN READ</span>
              <ViewCounter kind="article" slug={article.slug} currentViews={article.views} />
              {article.tags && (
                <div className="flex flex-wrap gap-2">
                  {article.tags.split(",").filter(Boolean).map((t) => {
                    const clean = t.trim();
                    return (
                      <Link
                        key={clean}
                        href={`/search?q=${encodeURIComponent(clean)}`}
                        className="rounded-full border border-border-subtle bg-surface-container-low px-2.5 py-0.5 text-[11px] font-mono text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        {clean}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </header>
        </StageFade>

        {coverUrl && (
          <StageFade delay={0.07} className="mb-10">
            <PhotoLightbox src={coverUrl} alt={article.title}>
              <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-container-low shadow-[0_8px_28px_rgba(0,0,0,0.10)] dark:shadow-none">
                <img src={coverUrl} alt={article.title} className="w-full h-auto object-cover max-h-[460px]" />
              </div>
            </PhotoLightbox>
          </StageFade>
        )}

        <StageFade delay={0.12} scaleFrom={1} y={12}>
          <ArticleBody html={article.content_html} />
        </StageFade>

        {(prevArticle || nextArticle) && (
          <nav
            aria-label="相邻笔记导航"
            className="mt-12 grid grid-cols-1 gap-3 border-t border-border-subtle pt-6 sm:grid-cols-2"
          >
            {prevArticle ? (
              <Link
                href={`/blog/${prevArticle.slug}`}
                className="group flex items-center gap-3 rounded-xl border border-border-subtle bg-surface p-4 transition-all duration-300 hover:border-primary/40 hover:bg-surface-container-low"
              >
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined shrink-0 text-[18px] text-outline transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:text-primary"
                >
                  arrow_back
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-outline">
                    上一篇 · {formatDate(prevArticle.created_at)}
                  </span>
                  <span
                    className="mt-1 block truncate text-sm text-primary"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {prevArticle.title}
                  </span>
                </div>
              </Link>
            ) : (
              <div className="hidden sm:block" />
            )}

            {nextArticle ? (
              <Link
                href={`/blog/${nextArticle.slug}`}
                className="group flex items-center justify-end gap-3 rounded-xl border border-border-subtle bg-surface p-4 text-right transition-all duration-300 hover:border-primary/40 hover:bg-surface-container-low"
              >
                <div className="min-w-0 flex-1">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-outline">
                    下一篇 · {formatDate(nextArticle.created_at)}
                  </span>
                  <span
                    className="mt-1 block truncate text-sm text-primary"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {nextArticle.title}
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined shrink-0 text-[18px] text-outline transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-primary"
                >
                  arrow_forward
                </span>
              </Link>
            ) : (
              <div className="hidden sm:block" />
            )}
          </nav>
        )}

        <CommentSection articleId={String(article.id)} title="评论" />
      </main>
      <Footer />
    </div>
  );
}
