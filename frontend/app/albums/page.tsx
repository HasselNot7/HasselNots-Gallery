import Link from "next/link";
import { fetchAlbums, getPhotoImageUrl } from "@/lib/api-server";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Reveal from "@/components/reactbits/Reveal";
import { CurtainReveal, StageFade } from "@/components/MotionPrimitives";

export default async function AlbumsPage() {
  let albums: Awaited<ReturnType<typeof fetchAlbums>> = [];
  try {
    albums = await fetchAlbums();
  } catch {
    // backend unavailable
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-5 py-12 md:px-14 md:py-16">
        <StageFade scaleFrom={1} y={10}>
          <header
            className="mb-12 flex flex-wrap items-baseline justify-between gap-4 border-b border-border-subtle pb-5"
            style={{ fontFamily: "var(--font-display)" }}
          >
            <h1 className="text-2xl tracking-[0.04em] text-primary uppercase md:text-3xl font-normal">
              Albums
            </h1>
            <span className="text-xs uppercase tracking-[0.18em] text-outline">
              {String(albums.length).padStart(2, "0")} COLLECTION{albums.length === 1 ? "" : "S"}
            </span>
          </header>
        </StageFade>

        {albums.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-on-surface-variant">
            <span className="material-symbols-outlined text-5xl mb-4 text-outline">photo_album</span>
            <p className="text-body-md text-on-surface-variant">暂无专题相册</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {albums.map((album, idx) => (
              <Reveal key={album.id} delay={(idx % 3) * 70}>
                <Link href={`/album/${album.slug}`} className="group block">
                  <div className="relative pt-2">
                    {/* 画册叠页背衬：悬停时微微探出纸边，呼应实体摄影画册触感 */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 top-0 bottom-3 rounded-2xl border border-border-subtle/90 bg-surface-paper transition-transform duration-500 ease-out group-hover:-translate-y-1.5"
                    />
                    <CurtainReveal
                      delay={(idx % 3) * 80}
                      className="relative aspect-[4/3] w-full rounded-2xl border border-border-subtle bg-surface-container-low shadow-[0_6px_14px_rgba(0,0,0,0.22),0_20px_48px_rgba(0,0,0,0.24)] max-md:shadow-[0_3px_12px_rgba(0,0,0,0.14)] transition-all duration-500 group-hover:-translate-y-1.5 group-hover:border-primary/35 group-hover:shadow-[0_14px_30px_rgba(0,0,0,0.30),0_36px_72px_rgba(0,0,0,0.30)]"
                    >
                      {album.cover_photo_id ? (
                        <img
                          src={album.cover_thumb_url || getPhotoImageUrl(album.cover_photo_id, true)}
                          alt={album.title}
                          loading="lazy"
                          className="h-full w-full object-cover text-transparent transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <span className="material-symbols-outlined text-4xl text-outline">photo_album</span>
                        </div>
                      )}
                    </CurtainReveal>
                  </div>

                  {/* 画册式底栏图注：不遮挡封面，移动端同样清晰可读 */}
                  <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-border-subtle/80 pt-3">
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2.5">
                        <span className="shrink-0 text-[10px] font-mono tracking-[0.14em] text-outline">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <h2
                          className="truncate text-[18px] text-primary transition-opacity group-hover:opacity-70"
                          style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
                        >
                          {album.title}
                        </h2>
                      </div>
                      {album.description && (
                        <p className="mt-1 line-clamp-2 text-[13px] leading-6 text-on-surface-variant">
                          {album.description}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-[11px] font-mono tracking-wider text-outline">
                      {album.photo_count} 张
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
