import { fetchArticle, getPhotoImageUrl } from "@/lib/api-server";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ViewCounter from "@/components/ViewCounter";
import CommentSection from "@/components/CommentSection";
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
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let article: Awaited<ReturnType<typeof fetchArticle>> | null = null;
  try {
    article = await fetchArticle(slug);
  } catch {
    // not found
  }

  if (!article) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-headline-mobile text-on-surface-variant">Article not found</p>
        </main>
        <Footer />
      </div>
    );
  }

  const coverUrl = article.cover_photo_id ? getPhotoImageUrl(article.cover_photo_id) : null;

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
            style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
          >
            {article.title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-mono tracking-wider text-outline">
            <span>{formatDate(article.created_at)}</span>
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">visibility</span>
              {article.views}
            </span>
            {article.tags && (
              <div className="flex flex-wrap gap-2">
                {article.tags.split(",").filter(Boolean).map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-border-subtle bg-surface-container-low px-2.5 py-0.5 text-[11px] font-mono text-on-surface-variant"
                  >
                    {t.trim()}
                  </span>
                ))}
              </div>
            )}
          </div>
        </header>
        </StageFade>

        {coverUrl && (
          <StageFade delay={0.07} className="mb-10 overflow-hidden rounded-2xl border border-border-subtle bg-surface-container-low">
            <img src={coverUrl} alt={article.title} className="w-full h-auto object-cover max-h-[460px]" />
          </StageFade>
        )}

        <StageFade delay={0.12} scaleFrom={1} y={12}>
        <article
          className="prose prose-neutral max-w-none prose-headings:font-sigma prose-headings:text-primary prose-a:text-primary prose-img:rounded-md"
          dangerouslySetInnerHTML={{ __html: article.content_html }}
        />
        </StageFade>

        <div className="mt-12 pt-6 border-t border-border-subtle flex items-center justify-between text-metadata-sm text-outline" style={{ fontFamily: "'JetBrains Mono', 'Noto Serif SC', monospace" }}>
          <span>{article.slug}</span>
          <ViewCounter kind="article" slug={article.slug} currentViews={article.views} />
        </div>

        <CommentSection articleId={String(article.id)} title={`Comments (${article.title})`} />
      </main>
      <Footer />
    </div>
  );
}
