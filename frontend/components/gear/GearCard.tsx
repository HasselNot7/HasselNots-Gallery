import { useState } from "react";
import Link from "next/link";
import { Card, Separator } from "@heroui/react";
import { GearUsage } from "@/lib/api-server";
import { getGearImageUrl } from "@/lib/api";
import { BrandChip, Sparkline } from "@/components/gear/Charts";
import { CameraBlueprint } from "@/components/CameraBlueprints";
import { LensBlueprint } from "@/components/LensBlueprints";
import { SpotlightSurface } from "@/components/MotionPrimitives";

const MONO = "'JetBrains Mono', 'Noto Serif SC', monospace";

/** 行首图标。连字名必须 aria-hidden，否则读屏会念出 "photo_library" 这种字形名；
    与 11px 数字同基线时图标墨迹中心略高，下移 1.1px 补回（沿用照片详情页的量法） */
function TileIcon({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="material-symbols-outlined shrink-0 text-outline"
      style={{ fontSize: 11, transform: "translateY(1.1px)" }}
    >
      {name}
    </span>
  );
}

function Tile({ icon, label, value, hint }: { icon: string; label: string; value: string; hint?: string }) {
  if (!value) return null;
  return (
    <div className="flex items-baseline gap-1 rounded-lg border border-border-subtle px-1.5 py-1">
      <TileIcon name={icon} />
      <span className="sr-only">{label}</span>
      <span
        className="text-metadata-sm text-on-surface"
        title={hint || `${label} ${value}`}
        style={{ fontFamily: MONO, fontSize: 11, letterSpacing: 0 }}
      >
        {value}
      </span>
    </div>
  );
}

/** 光学工程蓝图封面：暖纸底细墨线，悬停微放大加深，呈现仪器图纸质感 */
function CoverBlueprint({ gear }: { gear: GearUsage }) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden bg-surface-canvas p-3 text-primary/58 transition-colors duration-500 group-hover:text-primary/90">
      {gear.kind === "camera" ? (
        <CameraBlueprint
          brand={gear.brand}
          model={gear.model}
          label={gear.label}
          showDimensions={false}
          className="h-full w-full max-w-[240px] transition-transform duration-700 ease-out group-hover:scale-[1.035]"
        />
      ) : (
        <LensBlueprint
          brand={gear.brand}
          model={gear.model}
          focal={gear.focal_range}
          aperture={gear.max_aperture}
          showDimensions={false}
          className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.035]"
        />
      )}
    </div>
  );
}

export default function GearCard({ gear }: { gear: GearUsage }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showPhoto = gear.has_image && !imgFailed;
  const modelStartsWithBrand =
    Boolean(gear.brand) && gear.model.toLowerCase().startsWith(gear.brand.toLowerCase());
  const name = gear.label || (gear.brand && !modelStartsWithBrand ? `${gear.brand} ${gear.model}` : gear.model);
  const period =
    gear.first_shot && gear.last_shot && gear.first_shot !== gear.last_shot
      ? `${gear.first_shot.slice(0, 7)} → ${gear.last_shot.slice(0, 7)}`
      : gear.first_shot
        ? gear.first_shot.slice(0, 7)
        : "";
  // 瓷砖只有 ~76px 内容宽，「2024-05 → 2025-12」必被截断，所以只显示末次月份，整段区间挂 title
  const latest = (gear.last_shot || gear.first_shot).slice(0, 7);
  const peak = Math.max(...gear.series, 1);
  const filterHref =
    gear.photos > 0 && gear.model
      ? `/gallery?${gear.kind === "camera" ? "camera" : "lens"}=${encodeURIComponent(gear.model)}`
      : null;

  const cardBody = (
    <SpotlightSurface
      className={`h-full rounded-2xl border border-border-subtle bg-surface ${
        filterHref
          ? "transition-all duration-300 ease-out group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-[0_12px_28px_rgba(20,20,20,0.08)]"
          : ""
      }`}
    >
    <Card className="flex h-full flex-col gap-0 overflow-hidden rounded-2xl border-0 bg-transparent p-0 shadow-none">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden">
        {showPhoto ? (
          <img
            src={getGearImageUrl(gear.id)}
            alt={name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <CoverBlueprint gear={gear} />
        )}
        <div className="absolute left-3 top-3 flex gap-2">
          <BrandChip>{gear.kind === "camera" ? "机身" : "镜头"}</BrandChip>
          {gear.brand ? <BrandChip>{gear.brand}</BrandChip> : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <h3
              className="truncate text-headline-mobile text-primary"
              style={{ fontFamily: "var(--font-display)", fontSize: 16 }}
              title={name}
            >
              {name}
            </h3>
            {/* 统一预留一行副标题高度，避免有无展示名时参数标签行与底栏参差不齐 */}
            <p
              aria-hidden={!gear.label}
              className="mt-0.5 truncate text-metadata-sm text-outline"
              title={gear.label ? gear.model : undefined}
              style={{ fontFamily: MONO }}
            >
              {gear.label ? gear.model : "\u00A0"}
            </p>
          </div>
          {filterHref && (
            <span
              aria-hidden="true"
              className="material-symbols-outlined shrink-0 text-[16px] text-outline transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
            >
              arrow_outward
            </span>
          )}
        </div>

        {/* 一行四张时卡片只有 ~256px，瓷砖再按三等分网格切会把「28-70mm」挤断；
            改成按内容宽度自动换行，宁可多占一行也不截断 */}
        <div className="flex flex-wrap gap-1.5">
          <Tile icon="photo_library" label="出片" value={`${gear.photos} 张`} />
          <Tile icon="camera" label="最大光圈" value={gear.max_aperture} />
          <Tile icon="straighten" label="焦段" value={gear.focal_range} />
          <Tile icon="donut_small" label="占比" value={`${gear.share}%`} />
          <Tile icon="schedule" label="最近拍摄" value={latest} hint={period ? `使用区间 ${period}` : undefined} />
        </div>

        {((peak > 0 && gear.photos > 0) || gear.note) && (
          <div className="mt-auto flex flex-col gap-3 pt-1">
            {peak > 0 && gear.photos > 0 && <Sparkline series={gear.series} />}
            {gear.note && (
              <>
                <Separator />
                <p className="line-clamp-3 text-body-md text-on-surface-variant">{gear.note}</p>
              </>
            )}
          </div>
        )}
      </div>
    </Card>
    </SpotlightSurface>
  );

  if (filterHref) {
    return (
      <Link
        href={filterHref}
        className="group block h-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-2xl"
        aria-label={`查看 ${name} 拍摄的 ${gear.photos} 张照片`}
      >
        {cardBody}
      </Link>
    );
  }

  return cardBody;
}
