import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchPhoto, fetchPhotoContext, fetchSettings, Photo, PhotoContext, resolvePhotoUrl } from "@/lib/api-server";
import { Card, Separator } from "@heroui/react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PhotoLocationPanel from "@/components/PhotoLocationPanel";
import PhotoDetailNav from "@/components/PhotoDetailNav";
import ViewCounter from "@/components/ViewCounter";
import PhotoActions from "@/components/PhotoActions";
import PhotoTitleEditable from "@/components/PhotoTitleEditable";
import CommentSection from "@/components/CommentSection";
import PhotoLightbox from "@/components/PhotoLightbox";
import ProgressivePhoto from "@/components/ProgressivePhoto";
import PhotoHistogram from "@/components/PhotoHistogram";
import { StageFade } from "@/components/MotionPrimitives";
import { LensBlueprint } from "@/components/LensBlueprints";
import type { Metadata } from "next";

import { SITE_URL as BASE } from "@/lib/site";

function toAbsoluteUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `${BASE}${url}`;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const photo = await fetchPhoto(parseInt(id));
    return {
      title: photo.title || "Photo",
      description: photo.description || (photo.location_name ? `Shot at ${photo.location_name}` : undefined),
      openGraph: {
        title: photo.title || "Photo",
        description: photo.description || undefined,
        type: "website",
        images: [{ url: toAbsoluteUrl(resolvePhotoUrl(photo, false)) }],
      },
    };
  } catch {
    return { title: "Photo" };
  }
}

/** 行首图标。连字名必须 aria-hidden，否则读屏会念出 "photo_camera" 这种字形名；
    items-baseline 场景下 12px 图标墨迹中心略高，下移 1.25px 补回；items-center 场景居中则不偏移 */
function SpecIcon({ name, centered = false }: { name: string; centered?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="material-symbols-outlined shrink-0 text-outline leading-none"
      style={centered ? { fontSize: 13 } : { fontSize: 12, transform: "translateY(1.25px)" }}
    >
      {name}
    </span>
  );
}

/* 参数瓷砖：左侧图标标识、值靠右，可点击的机身/镜头带外链箭头；compact 模式下用于 2×2 / 4 列曝光网格 */
function ExifTile({
  icon,
  label,
  prefix,
  value,
  href,
  compact = false,
}: {
  icon: string;
  label: string;
  prefix?: string;
  value: string;
  href?: string;
  compact?: boolean;
}) {
  const text = prefix ? `${prefix} ${value}` : value;
  const content = (
    <>
      <span className="sr-only">{label}</span>
      <SpecIcon name={icon} />
      <span
        className={`text-metadata-sm min-w-0 truncate text-on-surface tabular-nums ${compact ? "text-[12.5px]" : "text-[13px]"}`}
        title={text}
      >
        {text}
      </span>
    </>
  );
  if (href) {
    return (
      <Link
        href={href}
        title={`筛选 ${text} 拍摄的作品`}
        className="group flex items-baseline justify-between gap-3 rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 transition-colors hover:border-primary/40 hover:bg-primary/[0.03]"
      >
        <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3">{content}</div>
        <span
          aria-hidden="true"
          className="material-symbols-outlined shrink-0 text-[12px] text-outline/60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
          style={{ transform: "translateY(1.25px)" }}
        >
          arrow_outward
        </span>
      </Link>
    );
  }
  return (
    <div
      className={`flex items-baseline justify-between gap-2 rounded-xl border border-border-subtle bg-surface ${
        compact ? "px-3 py-2" : "px-3.5 py-2.5"
      }`}
    >
      {content}
    </div>
  );
}

/* 透明左右边框 + px-3 是为了凑出瓷砖那 1px 框 + 12px 内边距，图标才和上面各块对齐 */
function SpecRow({ icon, label, v }: { icon: string; label: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-x border-transparent px-3">
      <span className="sr-only">{label}</span>
      <SpecIcon name={icon} />
      <span className="text-metadata-sm min-w-0 tabular-nums text-on-surface">{v}</span>
    </div>
  );
}

export default async function PhotoDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const numericId = parseInt(id);
  let photo: Photo | null = null;
  let context: PhotoContext = { prev: null, next: null, album: null };
  let gpsPrivacyMode = "exact";
  let showPhotoLensBlueprint = true;

  try {
    const [p, ctx, settings] = await Promise.all([
      fetchPhoto(numericId),
      fetchPhotoContext(numericId),
      fetchSettings().catch(() => null),
    ]);
    photo = p;
    context = ctx;
    gpsPrivacyMode = settings?.gps_privacy_mode || "exact";
    showPhotoLensBlueprint = settings?.show_photo_lens_blueprint !== "false";
  } catch {
    // photo not found or backend unavailable
  }

  if (!photo) {
    notFound();
  }

  // 根据画幅比例切换两种排版：
  // - landscape (≥1.15，含 4:3 / 3:2 / 16:9 / 宽银幕)：全幅大图居中置顶 + 下方横向参数带，避免横图被右侧高信息卡压矮
  // - portrait (<1.15，含 2:3 / 3:4 / 4:5 / 1:1)：双栏等高排布，右侧信息卡与竖拍照片顶底齐平
  const hasDims = photo.image_width > 0 && photo.image_height > 0;
  const aspect = hasDims ? photo.image_width / photo.image_height : 1.5;
  const isUltraWide = aspect >= 1.68;
  const layoutMode: "landscape" | "portrait" = aspect >= 1.15 ? "landscape" : "portrait";

  // label 只喂给「复制 EXIF」，瓷砖上靠图标认
  const tile = (icon: string, label: string, raw: string | null | undefined, prefix?: string, href?: string) =>
    raw ? { icon, label, prefix, value: raw, href } : null;
  const deviceFields = [
    tile(
      "photo_camera",
      "CAMERA",
      photo.camera_model,
      undefined,
      photo.camera_model ? `/gallery?camera=${encodeURIComponent(photo.camera_model)}` : undefined,
    ),
    // 连字名和字形对不上：camera 是光圈叶片（所以给光圈），镜头用镜圈加对焦框的 center_focus_strong
    // ——camera_videobadge 更像镜头但占 2em 宽，会把图标列撑歪
    tile(
      "center_focus_strong",
      "LENS",
      photo.lens_model,
      undefined,
      photo.lens_model ? `/gallery?lens=${encodeURIComponent(photo.lens_model)}` : undefined,
    ),
  ].filter((f) => f !== null);
  const exposureFields = [
    tile("camera", "APERTURE", photo.aperture),
    tile("shutter_speed", "SHUTTER", photo.shutter_speed),
    tile("grain", "ISO", photo.iso, "ISO"),
    tile("straighten", "FOCAL", photo.focal_length),
  ].filter((f) => f !== null);
  const megapixels = ((photo.image_width * photo.image_height) / 1e6).toFixed(1);
  const fuzzyCoord = (v: number) => Math.round(v * 100) / 100;
  const displayLat =
    photo.latitude == null || gpsPrivacyMode === "hide_coords"
      ? null
      : gpsPrivacyMode === "fuzzy"
        ? fuzzyCoord(photo.latitude)
        : photo.latitude;
  const displayLng =
    photo.longitude == null || gpsPrivacyMode === "hide_coords"
      ? null
      : gpsPrivacyMode === "fuzzy"
        ? fuzzyCoord(photo.longitude)
        : photo.longitude;
  const coordText =
    displayLat != null && displayLng != null
      ? gpsPrivacyMode === "fuzzy"
        ? `~${displayLat.toFixed(2)}, ${displayLng.toFixed(2)}`
        : `${displayLat.toFixed(4)}, ${displayLng.toFixed(4)}`
      : "";
  const exifText = [
    `${photo.title || photo.filename}`,
    ...[...deviceFields, ...exposureFields].map((f) => `${f.label}: ${f.value}`),
    `DIMENSIONS: ${photo.image_width} x ${photo.image_height} px (${megapixels} MP)`,
    photo.location_name && `LOCATION: ${photo.location_name}`,
    coordText && `COORDS: ${coordText}`,
  ]
    .filter(Boolean)
    .join("\n");

  const shootDate = (() => {
    if (!photo.shoot_time) return "";
    const d = new Date(photo.shoot_time);
    if (Number.isNaN(d.getTime())) return "";
    const datePart = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
    const timePart = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    return `${datePart} · ${timePart}`;
  })();

  const hasDedicatedLens = Boolean(
    showPhotoLensBlueprint &&
      photo.lens_model &&
      !/^(unknown|none|-|--|\s*|xiaomi|apple|iphone|lg|samsung|huawei|vivo|oppo|google|pixel|oneplus)$/i.test(
        photo.lens_model.trim(),
      ),
  );
  const hasGearPlate = hasDedicatedLens;

  /** 独立无遮挡的实拍镜头 CAD 工程蓝图展示栏（横置排布，收紧卡片高度同时放大蓝图细节） */
  const renderGearPlate = (variant: "compact" | "wide") => {
    if (!hasDedicatedLens) return null;
    const isWide = variant === "wide";
    const cellHeight = isWide ? "h-[86px]" : "min-h-[84px] flex-1";
    return (
      <Link
        href={`/gallery?lens=${encodeURIComponent(photo.lens_model)}`}
        title={`查看 ${photo.lens_model} 拍摄的作品`}
        className={`group flex w-full items-center justify-center overflow-hidden rounded-xl border border-border-subtle/80 bg-surface/85 px-4 py-2 text-primary/68 transition-all duration-300 hover:border-primary/40 hover:text-primary ${cellHeight}`}
      >
        <LensBlueprint
          brand={photo.lens_make || ""}
          model={photo.lens_model}
          focal={photo.focal_length || ""}
          aperture={photo.aperture || ""}
          orientation="horizontal"
          horizontalSize={isWide ? "sm" : "md"}
          className={`h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
            isWide ? "max-w-[200px]" : "max-w-[260px]"
          }`}
        />
      </Link>
    );
  };

  const photoUrl = resolvePhotoUrl(photo, false);
  const photoThumbUrl = resolvePhotoUrl(photo, true);
  const landscapeStyle =
    layoutMode === "landscape" && hasDims
      ? {
          width: `min(100%, calc(78vh * ${aspect.toFixed(4)}))`,
          aspectRatio: `${photo.image_width} / ${photo.image_height}`,
        }
      : undefined;
  const photoFrame = (
    <PhotoLightbox
      src={photoUrl}
      alt={photo.title || "Untitled"}
      triggerClassName={layoutMode === "landscape" ? "mx-auto w-full" : "mx-auto w-fit lg:mx-0"}
    >
      <ProgressivePhoto
        thumbSrc={photoThumbUrl}
        fullSrc={photoUrl}
        alt={photo.title}
        style={landscapeStyle}
        className={`block max-w-full rounded-2xl border border-border-subtle/80 shadow-[0_10px_28px_rgba(15,15,15,0.14),0_26px_64px_rgba(15,15,15,0.15)] ${
          layoutMode === "landscape"
            ? "mx-auto h-auto max-h-[78vh] object-cover"
            : "mx-auto w-auto max-h-[min(85vh,795px)] lg:mx-0"
        }`}
      />
    </PhotoLightbox>
  );

  const metaBadges = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-metadata-sm text-on-surface-variant">
      {shootDate && (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="material-symbols-outlined text-outline" style={{ fontSize: 14 }}>
            calendar_month
          </span>
          {shootDate}
        </span>
      )}
      <ViewCounter kind="photo" slug={String(photo.id)} currentViews={photo.views} />
      {photo.location_name && (
        <Link
          href={`/gallery?location=${encodeURIComponent(photo.location_name)}`}
          className="inline-flex w-fit items-center gap-1 rounded-full border border-border-subtle bg-surface-container-low px-2.5 py-0.5 text-[11px] text-primary transition-colors hover:border-primary/40 hover:bg-primary/[0.04]"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-outline" style={{ fontSize: 13 }}>
            location_on
          </span>
          <span className="truncate max-w-[180px]">{photo.location_name}</span>
        </Link>
      )}
      {context.album && (
        <Link
          href={`/album/${context.album.slug}`}
          className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border-subtle bg-surface-container-low px-2.5 py-0.5 text-[11px] text-primary transition-colors hover:border-primary/40 hover:bg-primary/[0.04]"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-outline" style={{ fontSize: 13 }}>
            photo_album
          </span>
          <span className="truncate max-w-[200px]">{context.album.title}</span>
        </Link>
      )}
    </div>
  );

  const sideInfoCard = (
    <Card
      className={`gap-5 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none md:p-6 ${
        layoutMode === "portrait" ? "lg:flex-1" : ""
      }`}
    >
      <div className="flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <PhotoTitleEditable
              photoId={photo.id}
              initialTitle={photo.title || ""}
              className="text-[22px] leading-[1.24] tracking-[-0.01em] text-primary md:text-[26px]"
            />
          </div>
          <PhotoActions exifText={exifText} href={photoUrl} photo={photo} />
        </div>
        {metaBadges}
      </div>

      {photo.description && (
        <p className="text-body-md break-words text-on-surface-variant">{photo.description}</p>
      )}

      <section
        className={`flex flex-col gap-3.5 rounded-xl border border-border-subtle bg-surface-paper/85 p-4 ${
          layoutMode === "portrait" ? "lg:flex-1" : ""
        }`}
      >
        <header className="flex items-center justify-between gap-2 border-b border-border-subtle/80 pb-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 15 }}>
              tune
            </span>
            <h2
              className="truncate text-[11px] uppercase tracking-[0.18em] text-primary"
              style={{ fontFamily: "var(--font-display)" }}
            >
              EXIF &amp; TECHNICAL
            </h2>
          </div>
        </header>

        {(deviceFields.length > 0 || exposureFields.length > 0) && (
          <div className="relative z-10 flex flex-col gap-2">
            {deviceFields.length > 0 && (
              <div className="flex flex-col gap-2">
                {deviceFields.map((f) => (
                  <ExifTile key={f.label} icon={f.icon} label={f.label} prefix={f.prefix} value={f.value} href={f.href} />
                ))}
              </div>
            )}

            {exposureFields.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {exposureFields.map((f) => (
                  <ExifTile
                    key={f.label}
                    icon={f.icon}
                    label={f.label}
                    prefix={f.prefix}
                    value={f.value}
                    compact
                  />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col gap-1.5 border-t border-border-subtle/80 pt-3">
          <SpecRow icon="aspect_ratio" label="Dimensions" v={`${photo.image_width} × ${photo.image_height} px · ${megapixels} MP`} />
          {photo.altitude != null && <SpecRow icon="altitude" label="Altitude" v={`${Number(photo.altitude).toFixed(1)} m`} />}
          {coordText && <SpecRow icon="my_location" label="Coordinates" v={coordText} />}
        </div>

        <div className="border-t border-border-subtle/80 pt-3">
          <PhotoHistogram photoId={photo.id} />
        </div>

        {hasGearPlate && (
          <div className="flex flex-1 flex-col border-t border-border-subtle/80 pt-3">
            {renderGearPlate("compact")}
          </div>
        )}
      </section>
    </Card>
  );

  const wideInfoBand = (
    <Card className="mt-6 gap-5 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none md:p-7">
      <div className="flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <PhotoTitleEditable
              photoId={photo.id}
              initialTitle={photo.title || ""}
              className="text-2xl leading-[1.2] tracking-[-0.01em] text-primary md:text-[30px]"
            />
          </div>
          <PhotoActions exifText={exifText} href={photoUrl} photo={photo} />
        </div>
        {metaBadges}
      </div>

      {photo.description && (
        <p className="text-body-md max-w-3xl break-words text-on-surface-variant">{photo.description}</p>
      )}

      <section className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface-paper/85 p-4 md:p-5">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border-subtle/80 pb-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 15 }}>
              tune
            </span>
            <h2
              className="truncate text-[11px] uppercase tracking-[0.18em] text-primary"
              style={{ fontFamily: "var(--font-display)" }}
            >
              EXIF &amp; TECHNICAL
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-metadata-sm leading-none tabular-nums text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5 leading-none">
              <SpecIcon name="aspect_ratio" centered />
              <span>{photo.image_width} × {photo.image_height} px · {megapixels} MP</span>
            </span>
            {photo.altitude != null && (
              <span className="inline-flex items-center gap-1.5 leading-none">
                <SpecIcon name="altitude" centered />
                <span>{Number(photo.altitude).toFixed(1)} m</span>
              </span>
            )}
            {coordText && (
              <span className="inline-flex items-center gap-1.5 leading-none">
                <SpecIcon name="my_location" centered />
                <span>{coordText}</span>
              </span>
            )}
          </div>
        </header>

        <div className={hasGearPlate ? "grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-center" : "flex flex-col gap-3"}>
          <div className="flex flex-col gap-2">
            {deviceFields.length > 0 && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {deviceFields.map((f) => (
                  <ExifTile key={f.label} icon={f.icon} label={f.label} prefix={f.prefix} value={f.value} href={f.href} />
                ))}
              </div>
            )}

            {exposureFields.length > 0 && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {exposureFields.map((f) => (
                  <ExifTile
                    key={f.label}
                    icon={f.icon}
                    label={f.label}
                    prefix={f.prefix}
                    value={f.value}
                    compact
                  />
                ))}
              </div>
            )}
          </div>
          {renderGearPlate("wide")}
        </div>
        <Separator />
        <PhotoHistogram photoId={photo.id} layout="horizontal" />
      </section>
    </Card>
  );

  const containerWidth =
    layoutMode === "portrait"
      ? "max-w-[1120px]"
      : isUltraWide
        ? "max-w-7xl"
        : "max-w-6xl";

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className={`flex-1 mx-auto w-full ${containerWidth} px-4 py-6 sm:px-5 sm:py-8 md:px-14 md:py-12`}>
        <Link
          href="/gallery"
          className="mb-5 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-on-surface-variant transition-colors hover:text-primary md:mb-7"
          style={{ fontFamily: "var(--font-display)" }}
        >
          <span className="material-symbols-outlined text-[15px]">west</span>
          返回图库
        </Link>

        {layoutMode === "landscape" ? (
          <div>
            <StageFade className="w-full">{photoFrame}</StageFade>
            <StageFade delay={0.07} scaleFrom={1} y={14}>{wideInfoBand}</StageFade>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-7 lg:flex-row lg:items-stretch lg:gap-8">
            <StageFade className="flex min-w-0 shrink items-center justify-center lg:justify-start">
              {photoFrame}
            </StageFade>
            <StageFade
              delay={0.07}
              scaleFrom={1}
              y={14}
              className="flex w-full flex-col lg:min-w-[400px] lg:flex-1"
            >
              {sideInfoCard}
            </StageFade>
          </div>
        )}

        <PhotoDetailNav prev={context.prev} next={context.next} />

        {context.related && context.related.length > 0 && (
          <section className="mt-10 border-t border-border-subtle pt-6">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2
                className="truncate text-base text-primary md:text-lg"
                style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
              >
                {context.related_label || "相关作品"}
              </h2>
              {context.related_href && (
                <Link
                  href={context.related_href}
                  className="shrink-0 font-mono text-[11px] tracking-[0.1em] text-outline transition-colors hover:text-primary"
                >
                  全部 ↗
                </Link>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              {context.related.map((item) => (
                <Link key={item.id} href={`/photo/${item.id}`} className="group block">
                  <div className="overflow-hidden rounded-xl border border-border-subtle/85 bg-surface-paper shadow-[0_4px_14px_rgba(20,20,20,0.08)] transition-all duration-400 ease-out group-hover:-translate-y-1 group-hover:border-primary/30 group-hover:shadow-[0_10px_24px_rgba(20,20,20,0.14)]">
                    <img
                      src={item.thumb_url}
                      alt={item.title}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover text-transparent transition-transform duration-600 ease-out group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="mt-2 min-w-0">
                    <div
                      className="truncate text-[13px] text-primary transition-colors group-hover:text-tertiary"
                      style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}
                    >
                      {item.title}
                    </div>
                    {(item.focal_length || item.aperture) && (
                      <div className="truncate font-mono text-[10px] text-outline tabular-nums">
                        {[item.focal_length, item.aperture].filter(Boolean).join(" · ")}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <PhotoLocationPanel
          photoId={photo.id}
          latitude={displayLat}
          longitude={displayLng}
          originalLatitude={gpsPrivacyMode === "exact" ? photo.original_latitude : null}
          originalLongitude={gpsPrivacyMode === "exact" ? photo.original_longitude : null}
          locationName={photo.location_name}
          title={photo.title}
          thumbnail={resolvePhotoUrl(photo, true)}
          imageWidth={photo.image_width}
          imageHeight={photo.image_height}
          camera={photo.camera_model}
          shootTime={photo.shoot_time || undefined}
          focalLength={photo.focal_length || undefined}
          aperture={photo.aperture || undefined}
          lensModel={photo.lens_model || undefined}
        />

        <CommentSection photoId={photo.id} title="评论" />
      </main>
      <Footer />
    </div>
  );
}
