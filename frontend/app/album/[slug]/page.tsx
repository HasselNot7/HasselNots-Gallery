import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchAlbums, fetchAlbumPhotos } from "@/lib/api-server";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AlbumGrid from "@/components/AlbumGrid";
import ContactSheetButton from "@/components/ContactSheetModal";
import { AlbumSlideshowButton } from "@/components/SlideshowModal";
import { StageFade } from "@/components/MotionPrimitives";

function formatShortMonth(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}`;
}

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
    notFound();
  }

  // 自动提炼相册的拍摄时间跨度、涉及地点与主力机身
  const dated = photos
    .map((p) => p.shoot_time)
    .filter((t): t is string => Boolean(t))
    .sort();
  const dateRange =
    dated.length > 0
      ? (() => {
          const first = formatShortMonth(dated[0]);
          const last = formatShortMonth(dated[dated.length - 1]);
          return first && last && first !== last ? `${first} — ${last}` : first || last;
        })()
      : "";

  const locations = [...new Set(photos.map((p) => (p.location_name || "").trim()).filter(Boolean))].slice(0, 3);
  const camCounts = new Map<string, number>();
  photos.forEach((p) => {
    const c = (p.camera_model || "").trim();
    if (c) camCounts.set(c, (camCounts.get(c) ?? 0) + 1);
  });
  const primaryCamera = [...camCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "";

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
          <header className="mb-12 flex flex-col gap-4 border-b border-border-subtle pb-6 max-md:mb-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0">
                <h1
                  className="text-2xl md:text-4xl text-primary tracking-[0.02em]"
                  style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
                >
                  {album.title}
                </h1>
                {album.description && (
                  <p className="mt-3 text-[14px] leading-7 text-on-surface-variant max-w-2xl">
                    {album.description}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
                <AlbumSlideshowButton albumTitle={album.title} photos={photos} />
                <ContactSheetButton albumTitle={album.title} photos={photos} />
                <span
                  className="text-xs uppercase tracking-[0.18em] text-outline tabular-nums"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {String(photos.length).padStart(2, "0")} FRAMES
                </span>
              </div>
            </div>

            {(dateRange || locations.length > 0 || primaryCamera) && (
              <div
                className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-outline"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {dateRange && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <span className="material-symbols-outlined text-[14px]">calendar_month</span>
                    {dateRange}
                  </span>
                )}
                {locations.map((loc) => (
                  <Link
                    key={loc}
                    href={`/gallery?location=${encodeURIComponent(loc)}`}
                    className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 text-[11px] text-primary/85 transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    <span className="material-symbols-outlined text-[12px] text-outline">location_on</span>
                    {loc}
                  </Link>
                ))}
                {primaryCamera && (
                  <Link
                    href={`/gallery?camera=${encodeURIComponent(primaryCamera)}`}
                    className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 text-[11px] text-primary/85 transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    <span className="material-symbols-outlined text-[12px] text-outline">photo_camera</span>
                    {primaryCamera}
                  </Link>
                )}
              </div>
            )}
          </header>
        </StageFade>

        {photos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-on-surface-variant">
            <span className="material-symbols-outlined text-5xl mb-3 text-outline">photo_library</span>
            <p className="text-body-md text-on-surface-variant">相册暂无照片</p>
          </div>
        ) : (
          <AlbumGrid photos={photos} />
        )}
      </main>
      <Footer />
    </div>
  );
}
