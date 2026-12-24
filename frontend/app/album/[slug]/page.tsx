import Link from "next/link";
import { fetchAlbums, fetchAlbumPhotos } from "@/lib/api-server";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AlbumGrid from "@/components/AlbumGrid";
import { StageFade } from "@/components/MotionPrimitives";

export default async function AlbumPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let album: Awaited<ReturnType<typeof fetchAlbums>>[number] | null = null;
  let photos: Awaited<ReturnType<typeof fetchAlbumPhotos>> = [];
  try {
    const albums = await fetchAlbums();
    album = albums.find((a) => a.slug === slug) || null;
    if (album) photos = await fetchAlbumPhotos(album.id);
  } catch {
    // backend unavailable
  }

  if (!album) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-headline-mobile text-on-surface-variant">Album not found</p>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-5 py-12 md:px-14 md:py-16">
        <Link
          href="/albums"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-on-surface-variant hover:text-primary transition-colors mb-8"
          style={{ fontFamily: "var(--font-display)" }}
        >
          <span className="material-symbols-outlined text-[15px]">west</span>
          返回相册
        </Link>

        <StageFade scaleFrom={1} y={12}>
        <header className="mb-12 flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-6 max-md:mb-8">
          <div className="min-w-0">
            <h1
              className="text-2xl md:text-4xl text-primary tracking-[0.02em]"
              style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
            >
              {album.title}
            </h1>
            {album.description && (
              <p className="mt-3 text-[14px] leading-7 text-on-surface-variant max-w-2xl">
                {album.description}
              </p>
            )}
          </div>
          <span
            className="shrink-0 text-xs uppercase tracking-[0.18em] text-outline"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {String(photos.length).padStart(2, "0")} FRAMES
          </span>
        </header>
        </StageFade>

        {photos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-on-surface-variant">
            <span className="material-symbols-outlined text-6xl mb-4">photo_library</span>
            <p className="text-headline-mobile text-on-surface-variant">No photos in this album</p>
          </div>
        ) : (
          <AlbumGrid photos={photos} />
        )}
      </main>
      <Footer />
    </div>
  );
}
