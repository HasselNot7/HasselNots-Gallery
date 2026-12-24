"use client";

import Link from "next/link";
import { Button, Card, Skeleton } from "@heroui/react";
import type { Album, Photo } from "@/lib/api";
import type { Article } from "@/lib/api-server";
import { AreaTrendChart } from "@/components/gear/Charts";

const MONO = "'JetBrains Mono', 'Noto Serif SC', monospace";

export interface OverviewAnalytics {
  today_pv: number;
  today_uv: number;
  week_pv: number;
  total_pv: number;
  total_uv: number;
  daily: { date: string; pv: number }[];
}

export interface PhotoQuickFilter {
  status?: "all" | "published" | "draft";
  gps?: "all" | "with" | "without";
  album?: string;
  unnamedOnly?: boolean;
}

function isRawCameraFilename(t?: string): boolean {
  const s = (t || "").trim();
  return !s || (!/[\s\u3400-\u9fff]/.test(s) && /\d{4}/.test(s));
}

export default function OverviewPanel({
  photos,
  albums,
  articles,
  loading,
  analytics,
  photoThumbUrl,
  onNavigate,
  onEditPhoto,
  onCreateAlbum,
  onCreateArticle,
}: {
  photos: Photo[];
  albums: Album[];
  articles: Article[];
  loading: boolean;
  analytics: OverviewAnalytics | null;
  photoThumbUrl: (p: Photo) => string;
  onNavigate: (
    tab: "upload" | "photos" | "albums" | "blog" | "comments" | "gear" | "analytics" | "services" | "settings",
    filter?: PhotoQuickFilter,
  ) => void;
  onEditPhoto: (p: Photo) => void;
  onCreateAlbum: () => void;
  onCreateArticle: () => void;
}) {
  const publishedCount = photos.filter((p) => p.is_published).length;
  const draftCount = photos.length - publishedCount;
  const geotaggedCount = photos.filter((p) => p.latitude != null && p.longitude != null).length;
  const noGpsCount = photos.length - geotaggedCount;
  const ungroupedCount = photos.filter((p) => p.album_id == null).length;
  const unnamedCount = photos.filter((p) => isRawCameraFilename(p.title)).length;
  const gpsPct = photos.length > 0 ? Math.round((geotaggedCount / photos.length) * 100) : 0;

  const recentPhotos = [...photos]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 6);

  const dailyData = (analytics?.daily || []).map((d) => ({
    name: d.date.slice(5),
    count: d.pv,
  }));

  return (
    <div className="flex flex-col gap-8">
      {/* 顶栏 */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-5">
        <div>
          <span
            className="text-xs uppercase tracking-[0.18em] text-outline"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Studio Overview
          </span>
          <h1
            className="mt-1 text-2xl text-primary md:text-3xl"
            style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
          >
            工作台
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="primary" onPress={() => onNavigate("upload")}>
            <span className="material-symbols-outlined text-[16px]">cloud_upload</span>
            上传照片
          </Button>
          <Button size="sm" variant="secondary" onPress={onCreateAlbum}>
            <span className="material-symbols-outlined text-[16px]">add</span>
            新建相册
          </Button>
          <Button size="sm" variant="secondary" onPress={onCreateArticle}>
            <span className="material-symbols-outlined text-[16px]">edit_note</span>
            新建笔记
          </Button>
          <Button size="sm" variant="secondary" onPress={() => onNavigate("comments")}>
            <span className="material-symbols-outlined text-[16px]">forum</span>
            评论管理
          </Button>
          {unnamedCount > 0 && (
            <Button
              size="sm"
              variant="tertiary"
              onPress={() => onNavigate("photos", { status: "all", gps: "all", album: "all", unnamedOnly: true })}
            >
              未命名 {unnamedCount}
            </Button>
          )}
        </div>
      </header>

      {/* 核心指标 */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate("photos", { status: "all", gps: "all", album: "all" })}
          className="text-left cursor-pointer group"
        >
          <Card className="h-full gap-1.5 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none transition-colors group-hover:border-primary/40">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.18em] text-outline">
              <span>Frames</span>
              <span className="material-symbols-outlined text-[16px] text-outline/70 group-hover:text-primary">photo_library</span>
            </div>
            <div className="mt-1 text-3xl text-primary tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
              {loading ? "—" : photos.length}
            </div>
            <div className="text-[11px] font-mono text-outline">
              已发布 {publishedCount} · 草稿 {draftCount}
            </div>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("photos", { status: "all", gps: noGpsCount > 0 ? "without" : "all", album: "all" })}
          className="text-left cursor-pointer group"
        >
          <Card className="h-full gap-1.5 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none transition-colors group-hover:border-primary/40">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.18em] text-outline">
              <span>Geotagged</span>
              <span className="material-symbols-outlined text-[16px] text-outline/70 group-hover:text-primary">location_on</span>
            </div>
            <div className="mt-1 text-3xl text-primary tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
              {loading ? "—" : `${gpsPct}%`}
            </div>
            <div className="text-[11px] font-mono text-outline">
              {geotaggedCount} 已定位 · {noGpsCount} 待补
            </div>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("albums")}
          className="text-left cursor-pointer group"
        >
          <Card className="h-full gap-1.5 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none transition-colors group-hover:border-primary/40">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.18em] text-outline">
              <span>Collections</span>
              <span className="material-symbols-outlined text-[16px] text-outline/70 group-hover:text-primary">photo_album</span>
            </div>
            <div className="mt-1 text-3xl text-primary tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
              {albums.length}
              <span className="ml-2 text-lg text-outline">/ {articles.length}</span>
            </div>
            <div className="text-[11px] font-mono text-outline">
              相册 · 笔记
            </div>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("analytics")}
          className="text-left cursor-pointer group"
        >
          <Card className="h-full gap-1.5 rounded-2xl border border-border-subtle bg-surface p-5 shadow-none transition-colors group-hover:border-primary/40">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.18em] text-outline">
              <span>Today PV</span>
              <span className="material-symbols-outlined text-[16px] text-outline/70 group-hover:text-primary">monitoring</span>
            </div>
            <div className="mt-1 text-3xl text-primary tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
              {analytics ? analytics.today_pv : "—"}
            </div>
            <div className="text-[11px] font-mono text-outline">
              {analytics ? `UV ${analytics.today_uv} · 7日 ${analytics.week_pv}` : "加载中"}
            </div>
          </Card>
        </button>
      </section>

      {/* 快捷待整理筛选胶囊 */}
      {!loading && (draftCount > 0 || noGpsCount > 0 || ungroupedCount > 0 || unnamedCount > 0) && (
        <section className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-outline mr-1">
            快捷筛选
          </span>
          {unnamedCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate("photos", { status: "all", gps: "all", album: "all", unnamedOnly: true })}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 py-1 text-metadata-sm text-primary transition-colors hover:border-primary/45 cursor-pointer"
              style={{ fontFamily: MONO }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              未命名 · {unnamedCount}
            </button>
          )}
          {draftCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate("photos", { status: "draft", gps: "all", album: "all" })}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 py-1 text-metadata-sm text-primary transition-colors hover:border-primary/45 cursor-pointer"
              style={{ fontFamily: MONO }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-outline" />
              草稿 · {draftCount}
            </button>
          )}
          {noGpsCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate("photos", { status: "all", gps: "without", album: "all" })}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 py-1 text-metadata-sm text-primary transition-colors hover:border-primary/45 cursor-pointer"
              style={{ fontFamily: MONO }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-tertiary" />
              无坐标 · {noGpsCount}
            </button>
          )}
          {ungroupedCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate("photos", { status: "all", gps: "all", album: "none" })}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 py-1 text-metadata-sm text-primary transition-colors hover:border-primary/45 cursor-pointer"
              style={{ fontFamily: MONO }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-primary/50" />
              未归相册 · {ungroupedCount}
            </button>
          )}
        </section>
      )}

      {/* 主区：左最近上传 + 右 7 天访问趋势 */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 gap-4 rounded-2xl border border-border-subtle bg-surface p-6 shadow-none">
          <div className="flex items-baseline justify-between border-b border-border-subtle/70 pb-3">
            <h2 className="text-[13px] font-medium tracking-[0.06em] text-primary">最近上传</h2>
            <button
              type="button"
              onClick={() => onNavigate("photos", { status: "all", gps: "all", album: "all" })}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-outline hover:text-primary cursor-pointer"
            >
              全部照片
              <span className="material-symbols-outlined text-[14px]">east</span>
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
              ))}
            </div>
          ) : recentPhotos.length === 0 ? (
            <div className="py-12 text-center text-metadata-sm text-outline">暂无照片</div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {recentPhotos.map((p) => (
                <div
                  key={p.id}
                  className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border-subtle bg-surface-container-low"
                >
                  <Link href={`/photo/${p.id}`} className="block h-full w-full">
                    <img
                      src={photoThumbUrl(p)}
                      alt={p.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </Link>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent px-2.5 py-2">
                    <p className="truncate text-[11px] text-white">{p.title || "无标题"}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEditPhoto(p)}
                    aria-label={`编辑 ${p.title}`}
                    className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-primary opacity-0 shadow-sm transition-opacity group-hover:opacity-100 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">edit</span>
                  </button>
                  {!p.is_published && (
                    <span className="absolute top-2 left-2 rounded-full bg-black/65 px-2 py-0.5 text-[9px] font-mono text-white">
                      草稿
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 gap-4 rounded-2xl border border-border-subtle bg-surface p-6 shadow-none flex flex-col justify-between">
          <div>
            <div className="mb-4 flex items-baseline justify-between border-b border-border-subtle/70 pb-3">
              <h2 className="text-[13px] font-medium tracking-[0.06em] text-primary">近 7 天访问</h2>
              <button
                type="button"
                onClick={() => onNavigate("analytics")}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-outline hover:text-primary cursor-pointer"
              >
                详细分析
                <span className="material-symbols-outlined text-[14px]">east</span>
              </button>
            </div>
            {dailyData.length > 0 ? (
              <AreaTrendChart data={dailyData} height={164} unit="PV" />
            ) : (
              <Skeleton className="h-[196px] w-full rounded-xl" />
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border-subtle/70 pt-4">
            <button
              type="button"
              onClick={() => onNavigate("gear")}
              className="flex flex-col items-center gap-1 rounded-xl border border-border-subtle bg-surface-container-low/60 py-2.5 text-[11px] text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">photo_camera</span>
              器材
            </button>
            <button
              type="button"
              onClick={() => onNavigate("settings")}
              className="flex flex-col items-center gap-1 rounded-xl border border-border-subtle bg-surface-container-low/60 py-2.5 text-[11px] text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">tune</span>
              站点设置
            </button>
            <button
              type="button"
              onClick={() => onNavigate("services")}
              className="flex flex-col items-center gap-1 rounded-xl border border-border-subtle bg-surface-container-low/60 py-2.5 text-[11px] text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">monitor_heart</span>
              服务检测
            </button>
          </div>
        </Card>
      </section>
    </div>
  );
}
