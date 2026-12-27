import Link from "next/link";
import {
  getPhotoImageUrl,
  resolvePhotoUrl,
  type Album,
  type EquipmentStats,
  type Photo,
} from "@/lib/api-server";
import Reveal from "@/components/reactbits/Reveal";
import { CurtainReveal, SpotlightSurface } from "@/components/MotionPrimitives";
import {
  EquipmentCardBlueprint,
  FootprintsCardBlueprint,
  parseBlueprintOpacity,
  type HomeBlueprintsConfig,
} from "@/components/HomeIndexBlueprints";

function isRawCameraTitle(t?: string): boolean {
  const s = (t || "").trim();
  return !s || (!/[\s\u3400-\u9fff]/.test(s) && /\d{4}/.test(s));
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

export default function HomeShowcase({
  photos,
  totalPhotos,
  albums,
  cities,
  equipment,
  blueprints,
}: {
  photos: Photo[];
  totalPhotos: number;
  albums: Album[];
  cities: { name: string; count: number }[];
  equipment: EquipmentStats;
  blueprints?: HomeBlueprintsConfig;
}) {
  const curated = photos.slice(0, 6);
  const topCameras = equipment.cameras.slice(0, 3).map((c) => c.name);
  const topCities = cities.slice(0, 4).map((c) => c.name.split(",")[0]);
  const bpOpacity = parseBlueprintOpacity(blueprints?.opacity);

  return (
    <div className="bg-background text-primary">
      {/* 01 // 近期精选 — 适马画册式直角图版 */}
      {curated.length > 0 && (
        <section id="curated-works" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 md:px-14 md:py-28">
          <div
            className="mb-8 flex flex-wrap items-baseline justify-between gap-3 border-b border-border-subtle pb-4 sm:mb-12 md:mb-16 md:pb-5"
            style={{ fontFamily: "var(--font-display)" }}
          >
            <div className="flex items-baseline gap-3 sm:gap-4">
              <span className="text-xs tracking-[0.2em] text-outline">01</span>
              <h2 className="text-xl tracking-[0.04em] uppercase sm:text-2xl md:text-3xl font-normal">
                Selected Works
              </h2>
            </div>

            <Link
              href="/gallery"
              className="group inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-on-surface-variant transition-colors hover:text-primary"
            >
              <span>Archive ({totalPhotos})</span>
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[14px] transition-transform duration-300 group-hover:translate-x-0.5"
              >
                east
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-x-8 gap-y-9 sm:gap-y-14 md:grid-cols-12 md:gap-y-20">
            {curated.map((photo, idx) => {
              const row = Math.floor(idx / 2);
              const isLeft = idx % 2 === 0;
              const isWide = row % 2 === 0 ? isLeft : !isLeft;
              const colClass = isWide ? "md:col-span-7" : "md:col-span-5";
              const aspectClass = isWide ? "aspect-[16/10]" : "aspect-[11/10]";
              const displayTitle = isRawCameraTitle(photo.title)
                ? photo.location_name || photo.camera_model || "Untitled"
                : photo.title;
              const metaLine = [photo.camera_model, photo.focal_length, photo.aperture]
                .filter(Boolean)
                .join(" · ");

              return (
                <Reveal key={photo.id} delay={(idx % 2) * 80} className={`col-span-1 ${colClass}`}>
                  <Link href={`/photo/${photo.id}`} className="group block">
                    <CurtainReveal
                      delay={(idx % 2) * 90}
                      className={`relative w-full rounded-xl border border-border-subtle bg-surface-container-low shadow-[0_6px_18px_rgba(0,0,0,0.10),0_18px_42px_rgba(0,0,0,0.08)] max-md:shadow-[0_3px_10px_rgba(0,0,0,0.10)] transition-all duration-500 ease-out group-hover:-translate-y-1.5 group-hover:border-primary/30 group-hover:shadow-[0_12px_28px_rgba(0,0,0,0.16),0_28px_56px_rgba(0,0,0,0.14)] dark:shadow-none dark:max-md:shadow-none dark:group-hover:shadow-none ${aspectClass}`}
                    >
                      <img
                        src={resolvePhotoUrl(photo, true)}
                        alt={photo.title || "Photograph"}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
                      />
                    </CurtainReveal>

                    <div className="mt-3.5 flex items-baseline justify-between gap-4 border-t border-border-subtle/70 pt-3">
                      <div className="flex min-w-0 items-baseline gap-3">
                        <span className="shrink-0 text-[10px] font-mono tracking-[0.14em] text-outline">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <h3
                            className="truncate text-[16px] text-primary transition-opacity group-hover:opacity-70"
                            style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}
                          >
                            {displayTitle}
                          </h3>
                          {metaLine && (
                            <p className="mt-0.5 truncate text-[11px] font-mono text-outline">
                              {metaLine}
                            </p>
                          )}
                        </div>
                      </div>
                      {photo.shoot_time && (
                        <span className="shrink-0 text-[10px] font-mono tracking-wider text-outline">
                          {formatDate(photo.shoot_time)}
                        </span>
                      )}
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* 02 // 影像索引 — 极简圆角细线目录 */}
      <section className="border-t border-border-subtle bg-surface-paper">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 md:px-14 md:py-24">
          <div className="mb-7 flex items-baseline gap-3 sm:mb-10 sm:gap-4" style={{ fontFamily: "var(--font-display)" }}>
            <span className="text-xs tracking-[0.2em] text-outline">02</span>
            <h2 className="text-xl tracking-[0.04em] uppercase sm:text-2xl md:text-3xl font-normal">
              Index
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3">
            {/* 相册（移动端占整行，足迹与器材并排两列） */}
            <SpotlightSurface className="col-span-2 md:col-span-1 rounded-2xl border border-border-subtle bg-surface transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_30px_rgba(0,0,0,0.06)]">
            <Link
              href="/albums"
              className="group flex h-full flex-col justify-between p-5 sm:p-7"
            >
              <div>
                <div
                  className="flex items-center justify-between text-xs uppercase tracking-[0.18em] text-outline"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  <span>Albums</span>
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-[15px] transition-transform duration-300 group-hover:translate-x-0.5"
                  >
                    east
                  </span>
                </div>
                <div
                  className="mt-4 text-4xl font-normal tabular-nums text-primary"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {String(albums.length).padStart(2, "0")}
                </div>

                {albums.length > 0 && (
                  <div className="mt-6 grid grid-cols-3 gap-2">
                    {albums.slice(0, 3).map((album) => (
                      <div
                        key={album.id}
                        className="aspect-[4/3] overflow-hidden rounded-lg border border-border-subtle bg-surface-dim"
                      >
                        {album.cover_photo_id ? (
                          <img
                            src={album.cover_thumb_url || getPhotoImageUrl(album.cover_photo_id, true)}
                            alt={album.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                          />
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {albums.length > 0 && (
                <p className="mt-6 truncate text-metadata-sm text-on-surface-variant">
                  {albums.slice(0, 3).map((a) => a.title).join(" / ")}
                </p>
              )}
            </Link>
            </SpotlightSurface>

            {/* 足迹 */}
            <SpotlightSurface className="col-span-1 rounded-2xl border border-border-subtle bg-surface transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_30px_rgba(0,0,0,0.06)]">
            <Link
              href="/map"
              className="group relative flex h-full min-h-[210px] flex-col justify-between overflow-hidden p-5 sm:min-h-[250px] sm:p-7"
            >
              <FootprintsCardBlueprint
                cities={topCities}
                mode={blueprints?.footprintsMode}
                landmarks={blueprints?.footprintsLandmarks}
                opacity={bpOpacity}
              />
              <div className="relative z-10">
                <div
                  className="flex items-center justify-between text-xs uppercase tracking-[0.18em] text-outline"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  <span>Footprints</span>
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-[15px] transition-transform duration-300 group-hover:translate-x-0.5"
                  >
                    east
                  </span>
                </div>
                <div
                  className="mt-4 text-4xl font-normal tabular-nums text-primary"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {String(cities.length).padStart(2, "0")}
                </div>
              </div>

              {topCities.length > 0 && (
                <p className="relative z-10 mt-6 text-[13px] leading-7 text-on-surface-variant">
                  {topCities.join(" · ")}
                </p>
              )}
            </Link>
            </SpotlightSurface>

            {/* 器材 */}
            <SpotlightSurface className="col-span-1 rounded-2xl border border-border-subtle bg-surface transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_30px_rgba(0,0,0,0.06)]">
            <Link
              href="/equipment"
              className="group relative flex h-full min-h-[210px] flex-col justify-between overflow-hidden p-5 sm:min-h-[250px] sm:p-7"
            >
              <EquipmentCardBlueprint
                blueprintId={blueprints?.equipmentBlueprint}
                brand={blueprints?.equipmentBrand}
                focal={blueprints?.equipmentFocal}
                aperture={blueprints?.equipmentAperture}
                opacity={bpOpacity}
              />
              <div className="relative z-10">
                <div
                  className="flex items-center justify-between text-xs uppercase tracking-[0.18em] text-outline"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  <span>Equipment</span>
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-[15px] transition-transform duration-300 group-hover:translate-x-0.5"
                  >
                    east
                  </span>
                </div>
                <div
                  className="mt-4 text-4xl font-normal tabular-nums text-primary"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {String(equipment.gear.length).padStart(2, "0")}
                </div>
              </div>

              {topCameras.length > 0 && (
                <ul className="relative z-10 mt-6 space-y-1 text-[12px] font-mono text-on-surface-variant">
                  {topCameras.map((cam) => (
                    <li key={cam} className="truncate">
                      {cam}
                    </li>
                  ))}
                </ul>
              )}
            </Link>
            </SpotlightSurface>
          </div>
        </div>
      </section>
    </div>
  );
}
