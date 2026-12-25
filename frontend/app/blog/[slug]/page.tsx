import { fetchArticle, getPhotoImageUrl } from "@/lib/api-server";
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
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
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
  try {
    article = await fetchArticle(slug);
  } catch {
    // not found
  }

  if (!article) {
    notFound();
  }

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
              style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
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
              <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-container-low shadow-[0_8px_28px_rgba(20,20,20,0.10)]">
                <img src={coverUrl} alt={article.title} className="w-full h-auto object-cover max-h-[460px]" />
              </div>
            </PhotoLightbox>
          </StageFade>
        )}

        <StageFade delay={0.12} scaleFrom={1} y={12}>
          <ArticleBody html={article.content_html} />
        </StageFade>

        <CommentSection articleId={String(article.id)} title={`Comments (${article.title})`} />
      </main>
      <Footer />
    </div>
  );
}
