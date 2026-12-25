"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Card } from "@heroui/react";
import CountUp from "@/components/reactbits/CountUp";
import Reveal from "@/components/reactbits/Reveal";
import GearCard from "@/components/gear/GearCard";
import { AreaTrendChart, BarRows, ColumnChart, DonutChart, SectionTitle } from "@/components/gear/Charts";
import { OpticalSectionBlueprint } from "@/components/OpticalBlueprints";
import { LensBlueprint } from "@/components/LensBlueprints";
import { SpotlightSurface } from "@/components/MotionPrimitives";
import { EquipmentStats, GearUsage } from "@/lib/api-server";

/** 后端区间图会把零值档也返回（保持横轴连续），全零的那张图不必占一屏 */
function hasCounts(items: { count: number }[]) {
  return items.some((i) => i.count > 0);
}

function Metric({ value, label, sub, suffix = "" }: { value: number; label: string; sub: string; suffix?: string }) {
  return (
    <Card className="gap-1.5 rounded-2xl border border-border-subtle bg-surface/95 p-4 sm:p-5 shadow-none backdrop-blur-sm">
      <div className="flex items-baseline justify-between gap-2">
        <span
          className="text-xs uppercase tracking-[0.16em] text-outline"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {sub}
        </span>
        <span className="text-[12px] text-on-surface-variant">{label}</span>
      </div>
      <span
        className="mt-1 text-3xl text-primary tabular-nums md:text-4xl"
        style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
      >
        <CountUp to={value} duration={1.1} />
        {suffix && <span className="ml-1.5 text-sm tracking-[0.12em] text-outline">{suffix}</span>}
      </span>
    </Card>
  );
}

function ChartCard({
  title,
  aside,
  children,
  className = "",
  centerBody = false,
}: {
  title: string;
  aside?: string;
  children: React.ReactNode;
  className?: string;
  centerBody?: boolean;
}) {
  return (
    <Card className={`h-full gap-4 rounded-2xl border border-border-subtle bg-surface/95 p-4 sm:p-6 shadow-none backdrop-blur-sm ${className}`}>
      <div
        className="flex items-baseline justify-between gap-3 border-b border-border-subtle/70 pb-3"
        style={{ fontFamily: "var(--font-display)" }}
      >
        <h3 className="text-[13px] font-medium tracking-[0.06em] text-primary">{title}</h3>
        {aside && (
          <span className="shrink-0 text-[11px] uppercase tracking-[0.14em] tabular-nums text-outline">
            {aside}
          </span>
        )}
      </div>
      <div className={centerBody ? "flex flex-1 flex-col justify-center" : "flex-1"}>
        {children}
      </div>
    </Card>
  );
}

function GearGrid({
  items,
  empty,
  displayMode,
}: {
  items: GearUsage[];
  empty: string;
  displayMode: "blueprint" | "photo";
}) {
  if (!items.length) {
    return <p className="text-body-md text-outline">{empty}</p>;
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((g, i) => (
        <Reveal key={`${g.kind}-${g.id}`} delay={(i % 4) * 55} amount={0.1}>
          <GearCard gear={g} displayMode={displayMode} />
        </Reveal>
      ))}
    </div>
  );
}

export default function EquipmentStatsView({ stats }: { stats: EquipmentStats }) {
  const [displayMode, setDisplayMode] = useState<"blueprint" | "photo">("blueprint");
  const hasAnyPhoto = stats.gear.some((g) => g.has_image);
  const cameras = stats.gear.filter((g) => g.kind === "camera");
  const lenses = stats.gear.filter((g) => g.kind === "lens");
  // 「未记录」是后端给没存过 Make 的老照片兜的底，不该算进品牌数
  const brands = new Set(
    [...stats.camera_brands, ...stats.lens_brands]
      .filter((b) => b.name !== "未记录")
      .map((b) => b.name),
  );
  const years = stats.yearly.map((y) => Number(y.name)).filter(Number.isFinite);
  const span = years.length ? Math.max(...years) - Math.min(...years) + 1 : 0;
  const usage = stats.gear
    .filter((g) => g.photos > 0)
    .map((g) => ({
      name: g.label || `${g.brand} ${g.model}`.trim() || g.model,
      count: g.photos,
      share: g.share,
      href: g.model
        ? `/gallery?${g.kind === "camera" ? "camera" : "lens"}=${encodeURIComponent(g.model)}`
        : undefined,
    }));

  const topLenses = [...lenses]
    .sort((a, b) => b.photos - a.photos)
    .slice(0, 3);
  const blueprintSpecs =
    topLenses.length >= 3
      ? topLenses.map((l) => ({
          brand: l.brand || "OPTICAL",
          model: l.model || "",
          focal: l.focal_range || "35mm",
          aperture: l.max_aperture || "F1.4",
          href: l.model ? `/gallery?lens=${encodeURIComponent(l.model)}` : undefined,
        }))
      : [
          { brand: "Sigma", model: "35mm F2 DG DN | Contemporary", focal: "35mm", aperture: "F2", href: undefined },
          { brand: "Sigma", model: "35mm F1.4 DG II | Art", focal: "35mm", aperture: "F1.4", href: undefined },
          { brand: "DZOFILM", model: "Arcana 45mm T2.1", focal: "45mm", aperture: "T2.1", href: undefined },
        ];

  return (
    <div className="flex flex-col gap-14 max-md:gap-10">
      <section>
        <SectionTitle index="01" aside={`${stats.total_photos} FRAMES`}>总览</SectionTitle>
        <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
          <Metric value={stats.total_photos} sub="Frames" label="照片" />
          <Metric value={stats.gear.length} sub="Gear" label="器材" />
          <Metric value={brands.size} sub="Brands" label="品牌" />
          <Metric value={span} sub="Span" label="跨度" suffix="YRS" />
        </div>

        {/* 轻盈无黑底的纸面墨线光学蓝图带：光桌漫射微光 + 桌面三联 / 移动端横向吸附 */}
        <SpotlightSurface
          tint="rgba(211, 84, 46, 0.055)"
          className="mt-6 rounded-2xl border border-border-subtle/80 bg-[#f8f7f3]/75 backdrop-blur-sm"
        >
        <div className="grid grid-cols-1 items-center gap-5 px-4 py-5 md:gap-6 md:px-8 md:py-6 lg:grid-cols-12">
          <div className="lg:col-span-4 flex items-center justify-center">
            <OpticalSectionBlueprint className="w-full max-w-[340px] sm:max-w-[380px] text-primary/40" />
          </div>
          <div
            className="lg:col-span-8 flex overflow-x-auto snap-x snap-mandatory gap-4 pb-1 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:pb-0 items-center"
            style={{ scrollbarWidth: "none" }}
          >
            {blueprintSpecs.map((spec, idx) => {
              const svg = (
                <LensBlueprint
                  brand={spec.brand}
                  model={spec.model}
                  focal={spec.focal}
                  aperture={spec.aperture}
                  showDimensions
                  variant={(idx % 3) as 0 | 1 | 2}
                  className="mx-auto h-[200px] w-full max-w-[230px] text-primary/48 transition-colors duration-300 group-hover:text-primary/90 sm:h-[240px]"
                />
              );
              return spec.href ? (
                <Link
                  key={`${spec.model || spec.focal}-${idx}`}
                  href={spec.href}
                  title={`查看 ${spec.brand} ${spec.model || spec.focal} 作品`}
                  className="group block min-w-[180px] shrink-0 snap-center rounded-xl py-1 transition-transform duration-300 hover:-translate-y-0.5 sm:min-w-0"
                >
                  {svg}
                </Link>
              ) : (
                <div key={`${spec.model || spec.focal}-${idx}`} className="min-w-[180px] shrink-0 snap-center py-1 sm:min-w-0">
                  {svg}
                </div>
              );
            })}
          </div>
        </div>
        </SpotlightSurface>
      </section>

      {(stats.camera_brands.length > 0 || stats.lens_brands.length > 0) && (
        <section>
          <SectionTitle index="02">品牌构成</SectionTitle>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {stats.camera_brands.length > 0 && (
              <ChartCard title="机身品牌" aside={`${stats.camera_brands.length} 家`} centerBody>
                <DonutChart data={stats.camera_brands} />
              </ChartCard>
            )}
            {stats.lens_brands.length > 0 && (
              <ChartCard title="镜头品牌" aside={`${stats.lens_brands.length} 家`} centerBody>
                <DonutChart data={stats.lens_brands} />
              </ChartCard>
            )}
          </div>
        </section>
      )}

      {cameras.length > 0 && (
        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
            <div className="flex items-baseline gap-3" style={{ fontFamily: "var(--font-display)" }}>
              <span className="text-xs tracking-[0.2em] text-outline">03</span>
              <h2 className="text-xl font-normal tracking-[0.04em] text-primary sm:text-2xl">机身</h2>
              <span className="text-xs uppercase tracking-[0.16em] text-outline tabular-nums">
                {cameras.length} 台
              </span>
            </div>
            {hasAnyPhoto && (
              <div className="inline-flex items-center rounded-full border border-border-subtle bg-surface p-0.5">
                {(
                  [
                    { id: "blueprint", label: "工程蓝图", icon: "architecture" },
                    { id: "photo", label: "实拍图", icon: "photo_camera" },
                  ] as const
                ).map((mode) => {
                  const active = displayMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setDisplayMode(mode.id)}
                      className={`relative inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs transition-colors cursor-pointer ${
                        active ? "text-white" : "text-on-surface-variant hover:text-primary"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="gear-view-mode"
                          transition={{ type: "spring", stiffness: 440, damping: 34 }}
                          className="absolute inset-0 rounded-full bg-primary"
                        />
                      )}
                      <span aria-hidden className="material-symbols-outlined relative z-10 text-[14px]">
                        {mode.icon}
                      </span>
                      <span className="relative z-10">{mode.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <GearGrid items={cameras} empty="暂无机身" displayMode={displayMode} />
        </section>
      )}

      {lenses.length > 0 && (
        <section>
          <SectionTitle index="04" aside={`${lenses.length} 支`}>镜头</SectionTitle>
          <GearGrid items={lenses} empty="暂无镜头" displayMode={displayMode} />
        </section>
      )}

      {(hasCounts(stats.focal_lengths) || hasCounts(stats.apertures)) && (
        <section>
          <SectionTitle index="05">焦段与光圈</SectionTitle>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {hasCounts(stats.focal_lengths) && (
              <ChartCard title="焦段分布" aside="MM">
                <ColumnChart data={stats.focal_lengths} />
              </ChartCard>
            )}
            {hasCounts(stats.apertures) && (
              <ChartCard title="光圈分布" aside="F-STOP">
                <ColumnChart data={stats.apertures} />
              </ChartCard>
            )}
          </div>
        </section>
      )}

      {(hasCounts(stats.iso_ranges) || hasCounts(stats.shutter_ranges)) && (
        <section>
          <SectionTitle index="06">感光度与快门</SectionTitle>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {hasCounts(stats.iso_ranges) && (
              <ChartCard title="ISO" aside="SENSITIVITY">
                <ColumnChart data={stats.iso_ranges} />
              </ChartCard>
            )}
            {hasCounts(stats.shutter_ranges) && (
              <ChartCard title="快门" aside="EXPOSURE">
                <ColumnChart data={stats.shutter_ranges} />
              </ChartCard>
            )}
          </div>
        </section>
      )}

      {stats.yearly.length > 0 && (
        <section>
          <SectionTitle index="07">产出趋势</SectionTitle>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <ChartCard title="逐年出片" aside="YEARLY" centerBody>
              <AreaTrendChart data={stats.yearly} />
            </ChartCard>
            {usage.length > 0 && (
              <ChartCard title="常用器材" aside="TOP 8" centerBody>
                <BarRows items={usage.slice(0, 8)} />
              </ChartCard>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
