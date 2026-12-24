import Link from "next/link";
import { fetchArticles, getPhotoImageUrl } from "@/lib/api-server";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Reveal from "@/components/reactbits/Reveal";
import { CurtainReveal, SpotlightSurface, StageFade } from "@/components/MotionPrimitives";

function formatDate(dateStr: string | null) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

export default async function BlogPage() {
  let articles: Awaited<ReturnType<typeof fetchArticles>> = [];
  try {
    articles = await fetchArticles();
  } catch {
    // backend unavailable
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-5xl px-5 py-12 md:px-14 md:py-16">
        <StageFade scaleFrom={1} y={10}>
        <header
          className="mb-12 flex flex-wrap items-baseline justify-between gap-4 border-b border-border-subtle pb-5"
          style={{ fontFamily: "var(--font-display)" }}
        >
          <h1 className="text-2xl tracking-[0.04em] text-primary uppercase md:text-3xl font-normal">
            Journal
          </h1>
          <span className="text-xs uppercase tracking-[0.18em] text-outline">
            {String(articles.length).padStart(2, "0")} POST{articles.length === 1 ? "" : "S"}
          </span>
        </header>
        </StageFade>

        {articles.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-on-surface-variant">
            <span className="material-symbols-outlined text-5xl mb-4 text-outline">article</span>
            <p className="text-body-md text-on-surface-variant">暂无笔记</p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {articles.map((a, i) => (
              <Reveal key={a.id} delay={(i % 4) * 60}>
                <SpotlightSurface className="rounded-2xl border border-border-subtle bg-surface transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_30px_rgba(20,20,20,0.06)]">
                <Link
                  href={`/blog/${a.slug}`}
                  className="group grid grid-cols-1 gap-6 p-6 md:grid-cols-12 md:p-7"
                >
                  <div className={a.cover_photo_id ? "md:col-span-8 flex flex-col justify-between" : "md:col-span-12 flex flex-col justify-between"}>
                    <div>
                      <div className="mb-3 flex items-center gap-4 text-[11px] font-mono tracking-wider text-outline">
                        <span>{String(i + 1).padStart(2, "0")}</span>
                        <span>{formatDate(a.created_at)}</span>
                        <span className="inline-flex items-center gap-1">
                          <span className="material-symbols-outlined text-[13px]">visibility</span>
                          {a.views}
                        </span>
                      </div>

                      <h2
                        className="text-xl text-primary transition-opacity group-hover:opacity-75 md:text-2xl"
                        style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
                      >
                        {a.title}
                      </h2>

                      {a.excerpt && (
                        <p className="mt-2.5 line-clamp-2 text-[14px] leading-7 text-on-surface-variant">
                          {a.excerpt}
                        </p>
                      )}
                    </div>

                    {a.tags && (
                      <div className="mt-5 flex flex-wrap gap-2">
                        {a.tags.split(",").filter(Boolean).map((t) => (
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

                  {a.cover_photo_id && (
                    <CurtainReveal delay={(i % 4) * 70} className="md:col-span-4 aspect-[16/10] md:aspect-[4/3] rounded-xl border border-border-subtle bg-surface-container-low">
                      <img
                        src={getPhotoImageUrl(a.cover_photo_id, true)}
                        alt={a.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    </CurtainReveal>
                  )}
                </Link>
                </SpotlightSurface>
              </Reveal>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
