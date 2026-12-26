"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, Skeleton } from "@heroui/react";
import { StageFade } from "@/components/MotionPrimitives";

interface ReviewPhoto {
  id: number;
  title: string;
  location_name: string;
  latitude: number | null;
  longitude: number | null;
  shoot_time: string | null;
  camera_model: string;
  lens_model: string;
  focal_length: string;
  aperture: string;
  shutter_speed: string;
  iso: string;
  views: number;
  image_url: string;
  thumb_url: string;
}

interface YearReviewData {
  available_years: number[];
  selected_year: number | "all";
  summary: {
    total_photos: number;
    active_days: number;
    cities_count: number;
    total_distance_km: number;
    total_views: number;
    busiest_month: { month: number; count: number } | null;
  };
  monthly: { month: number; count: number }[];
  hourly: number[];
  time_of_day: { id: string; label: string; hours: string; count: number }[];
  signature: {
    top_camera: { name: string; count: number } | null;
    top_lens: { name: string; count: number } | null;
    top_focal: { name: string; count: number } | null;
    top_aperture: { name: string; count: number } | null;
    median_iso: number | null;
  };
  top_cities: { name: string; count: number }[];
  extremes: {
    north: ReviewPhoto | null;
    south: ReviewPhoto | null;
    east: ReviewPhoto | null;
    west: ReviewPhoto | null;
  };
  highlights: ReviewPhoto[];
}

const BAND_COLORS: Record<string, string> = {
  dawn: "#d99262",
  day: "#6b8ba4",
  golden: "#d3542e",
  blue: "#3e5c82",
  midnight: "#1f2430",
};

const EXTREME_META = [
  { key: "north", label: "最北", icon: "north", fmt: (p: ReviewPhoto) => p.latitude != null ? `${Math.abs(p.latitude).toFixed(2)}°${p.latitude >= 0 ? "N" : "S"}` : "" },
  { key: "south", label: "最南", icon: "south", fmt: (p: ReviewPhoto) => p.latitude != null ? `${Math.abs(p.latitude).toFixed(2)}°${p.latitude >= 0 ? "N" : "S"}` : "" },
  { key: "east", label: "最东", icon: "east", fmt: (p: ReviewPhoto) => p.longitude != null ? `${Math.abs(p.longitude).toFixed(2)}°${p.longitude >= 0 ? "E" : "W"}` : "" },
  { key: "west", label: "最西", icon: "west", fmt: (p: ReviewPhoto) => p.longitude != null ? `${Math.abs(p.longitude).toFixed(2)}°${p.longitude >= 0 ? "E" : "W"}` : "" },
] as const;

export default function YearReviewView() {
  const [yearParam, setYearParam] = useState<string>("latest");
  const [data, setData] = useState<YearReviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/stats/year-review?year=${encodeURIComponent(yearParam)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: YearReviewData | null) => {
        if (!cancelled && json) setData(json);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [yearParam]);

  const selectYear = (next: string) => {
    if (next === yearParam) return;
    setLoading(true);
    setYearParam(next);
  };

  if (!data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-64 rounded-xl" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  const activeYearLabel =
    data.selected_year === "all" ? "全部年份" : String(data.selected_year);
  const maxMonth = Math.max(1, ...data.monthly.map((m) => m.count));
  const totalDated = Math.max(1, data.time_of_day.reduce((s, b) => s + b.count, 0));
  const maxHour = Math.max(1, ...data.hourly);
  const extremeEntries = EXTREME_META.map((m) => ({
    ...m,
    photo: data.extremes[m.key],
  })).filter((e): e is (typeof EXTREME_META)[number] & { photo: ReviewPhoto } => Boolean(e.photo));

  return (
    <div className={`space-y-10 transition-opacity duration-200 ${loading ? "opacity-65" : "opacity-100"}`}>
      {/* 刊头与年份选择器 */}
      <StageFade scaleFrom={1} y={10}>
        <header className="flex flex-col gap-5 border-b border-border-subtle pb-7 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-outline">
              YEAR IN REVIEW · PHOTOGRAPHY ALMANAC
            </div>
            <h1
              className="mt-2 text-3xl text-primary md:text-5xl"
              style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
            >
              {activeYearLabel} · 摄影年鉴
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {data.available_years.map((y) => {
              const active = data.selected_year === y;
              return (
                <button
                  key={y}
                  type="button"
                  onClick={() => selectYear(String(y))}
                  className={`rounded-full border px-3 py-1 font-mono text-xs tabular-nums transition-colors cursor-pointer ${
                    active
                      ? "border-primary bg-primary text-white"
                      : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
                  }`}
                >
                  {y}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => selectYear("all")}
              className={`rounded-full border px-3 py-1 text-xs transition-colors cursor-pointer ${
                data.selected_year === "all"
                  ? "border-primary bg-primary text-white"
                  : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
              }`}
            >
              全部
            </button>
          </div>
        </header>
      </StageFade>

      {/* 核心四项数字 */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[
          {
            code: "FRAMES",
            label: "收录快门",
            value: data.summary.total_photos.toLocaleString(),
            unit: "张",
          },
          {
            code: "DAYS",
            label: "举机拍摄",
            value: data.summary.active_days.toLocaleString(),
            unit: "天",
          },
          {
            code: "CITIES",
            label: "抵达地点",
            value: data.summary.cities_count.toLocaleString(),
            unit: "处",
          },
          {
            code: "DISTANCE",
            label: "城际轨迹",
            value: data.summary.total_distance_km.toLocaleString(),
            unit: "km",
          },
        ].map((item) => (
          <Card
            key={item.code}
            className="gap-1.5 rounded-2xl border border-border-subtle bg-surface p-4 md:p-5 shadow-none"
          >
            <span className="font-mono text-[10px] tracking-[0.2em] text-outline">{item.code}</span>
            <div
              className="mt-1 flex items-baseline gap-1.5 text-3xl tabular-nums text-primary md:text-4xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              <span>{item.value}</span>
              <span className="text-xs font-mono text-outline">{item.unit}</span>
            </div>
            <span className="text-xs text-on-surface-variant">{item.label}</span>
          </Card>
        ))}
      </section>

      {/* 01 · 月度节拍 + 光影时段 */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="gap-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none lg:col-span-7">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2" style={{ fontFamily: "var(--font-display)" }}>
              <span className="text-xs tracking-[0.2em] text-outline">01</span>
              <h2 className="text-base text-primary">月度快门节拍</h2>
            </div>
            {data.summary.busiest_month && (
              <span className="font-mono text-[11px] tabular-nums text-outline">
                峰值 {data.summary.busiest_month.month} 月 · {data.summary.busiest_month.count} 张
              </span>
            )}
          </div>

          <div className="grid h-44 grid-cols-12 items-end gap-1.5 pt-4 sm:gap-2.5">
            {data.monthly.map((m) => {
              const pct = m.count > 0 ? Math.max(8, Math.round((m.count / maxMonth) * 100)) : 2;
              const isPeak = data.summary.busiest_month?.month === m.month && m.count > 0;
              return (
                <div key={m.month} className="group flex h-full flex-col items-center justify-end gap-1.5">
                  <span className="font-mono text-[10px] tabular-nums text-outline opacity-0 transition-opacity group-hover:opacity-100">
                    {m.count}
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={`w-full rounded-t-md transition-all duration-500 ${
                        isPeak
                          ? "bg-tertiary"
                          : m.count > 0
                            ? "bg-primary/80 group-hover:bg-primary"
                            : "bg-primary/10"
                      }`}
                      style={{ height: `${pct}%` }}
                      title={`${m.month} 月 · ${m.count} 张`}
                    />
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-outline">{m.month}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="gap-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none lg:col-span-5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2" style={{ fontFamily: "var(--font-display)" }}>
              <span className="text-xs tracking-[0.2em] text-outline">02</span>
              <h2 className="text-base text-primary">拍摄光影时段</h2>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-outline">24H LIGHT</span>
          </div>

          <div className="space-y-2.5">
            {data.time_of_day.map((band) => {
              const pct = Math.round((band.count / totalDated) * 100);
              return (
                <div key={band.id} className="space-y-1">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-primary">
                      {band.label}
                      <span className="ml-1.5 font-mono text-[10px] text-outline">{band.hours}</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-on-surface-variant">
                      {band.count} 张 · {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-primary/[0.07]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${band.count > 0 ? Math.max(4, pct) : 0}%`,
                        backgroundColor: BAND_COLORS[band.id] || "#141414",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* 24 小时细刻度柱 */}
          <div className="mt-auto border-t border-border-subtle/70 pt-3">
            <div className="grid h-8 grid-cols-24 items-end gap-[2px]">
              {data.hourly.map((cnt, h) => (
                <div
                  key={h}
                  className="rounded-t-[2px] bg-primary/55"
                  style={{ height: `${cnt > 0 ? Math.max(14, Math.round((cnt / maxHour) * 100)) : 6}%`, opacity: cnt > 0 ? 0.85 : 0.16 }}
                  title={`${String(h).padStart(2, "0")}:00 · ${cnt} 张`}
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between font-mono text-[9px] text-outline">
              <span>00</span>
              <span>06</span>
              <span>12</span>
              <span>18</span>
              <span>23</span>
            </div>
          </div>
        </Card>
      </section>

      {/* 03 · 光学签名 + 热门城市 */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="gap-4 rounded-2xl border border-border-subtle bg-[#f8f7f3]/75 p-5 shadow-none lg:col-span-7">
          <div className="flex items-baseline gap-2" style={{ fontFamily: "var(--font-display)" }}>
            <span className="text-xs tracking-[0.2em] text-outline">03</span>
            <h2 className="text-base text-primary">光学签名</h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {[
              { label: "主力机身", value: data.signature.top_camera?.name || "—", sub: data.signature.top_camera ? `${data.signature.top_camera.count} 张` : "" },
              { label: "主力镜头", value: data.signature.top_lens?.name || "—", sub: data.signature.top_lens ? `${data.signature.top_lens.count} 张` : "" },
              { label: "最爱焦段", value: data.signature.top_focal?.name || "—", sub: data.signature.top_focal ? `${data.signature.top_focal.count} 张` : "" },
              { label: "最爱光圈", value: data.signature.top_aperture?.name || "—", sub: data.signature.top_aperture ? `${data.signature.top_aperture.count} 张` : "" },
              { label: "中位感光度", value: data.signature.median_iso ? `ISO ${data.signature.median_iso}` : "—", sub: "MEDIAN" },
              { label: "总浏览量", value: data.summary.total_views.toLocaleString(), sub: "VIEWS" },
            ].map((item) => (
              <div
                key={item.label}
                className="flex flex-col justify-between gap-1 rounded-xl border border-border-subtle bg-surface p-3"
              >
                <span className="text-[11px] text-outline">{item.label}</span>
                <span className="truncate text-sm font-medium text-primary" title={item.value}>
                  {item.value}
                </span>
                {item.sub && <span className="font-mono text-[10px] text-outline">{item.sub}</span>}
              </div>
            ))}
          </div>
        </Card>

        <Card className="gap-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none lg:col-span-5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2" style={{ fontFamily: "var(--font-display)" }}>
              <span className="text-xs tracking-[0.2em] text-outline">04</span>
              <h2 className="text-base text-primary">常驻城市</h2>
            </div>
            <Link href="/map" className="text-xs text-outline hover:text-primary transition-colors">
              地图足迹 ↗
            </Link>
          </div>

          {data.top_cities.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-8 text-xs text-outline">暂无地理标注</div>
          ) : (
            <div className="space-y-2.5">
              {data.top_cities.map((c) => {
                const pct = Math.round((c.count / Math.max(1, data.top_cities[0].count)) * 100);
                return (
                  <Link
                    key={c.name}
                    href={`/gallery?location=${encodeURIComponent(c.name)}`}
                    className="group block space-y-1"
                  >
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="truncate text-primary group-hover:text-tertiary transition-colors">{c.name}</span>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-outline">{c.count} 张</span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-primary/[0.07]">
                      <div className="h-full rounded-full bg-primary/75 group-hover:bg-tertiary transition-colors" style={{ width: `${pct}%` }} />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>
      </section>

      {/* 05 · 地理四极 */}
      {extremeEntries.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline gap-2" style={{ fontFamily: "var(--font-display)" }}>
            <span className="text-xs tracking-[0.2em] text-outline">05</span>
            <h2 className="text-lg text-primary">年度地理四极</h2>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {extremeEntries.map(({ key, label, icon, fmt, photo }) => (
              <Link
                key={key}
                href={`/photo/${photo.id}`}
                className="group overflow-hidden rounded-2xl border border-border-subtle bg-surface transition-all hover:border-primary/40 hover:shadow-md"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-container">
                  <img
                    src={photo.thumb_url}
                    alt={photo.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-primary/82 px-2.5 py-0.5 text-[11px] text-white backdrop-blur-sm">
                    <span aria-hidden className="material-symbols-outlined text-[13px]">{icon}</span>
                    {label}
                  </span>
                  <span className="absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-white backdrop-blur-sm">
                    {fmt(photo)}
                  </span>
                </div>
                <div className="p-3">
                  <div className="truncate text-xs font-medium text-primary">
                    {photo.location_name || photo.title}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[10.5px] text-outline">
                    {photo.shoot_time ? photo.shoot_time.slice(0, 10) : ""}
                    {photo.camera_model ? ` · ${photo.camera_model}` : ""}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 06 · 年度代表作 */}
      {data.highlights.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2" style={{ fontFamily: "var(--font-display)" }}>
              <span className="text-xs tracking-[0.2em] text-outline">06</span>
              <h2 className="text-lg text-primary">年度精选作品</h2>
            </div>
            <Link href="/gallery" className="text-xs text-outline hover:text-primary transition-colors">
              全部图库 ↗
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {data.highlights.map((p) => (
              <Link
                key={p.id}
                href={`/photo/${p.id}`}
                className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border-subtle bg-surface-container"
              >
                <img
                  src={p.thumb_url}
                  alt={p.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 pb-2.5 pt-8 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <div className="truncate text-xs text-white">{p.title}</div>
                  <div className="mt-0.5 truncate font-mono text-[10px] text-white/75">
                    {[p.location_name, p.focal_length, p.aperture].filter(Boolean).join(" · ")}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
