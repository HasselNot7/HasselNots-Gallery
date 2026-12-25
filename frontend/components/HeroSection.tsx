"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { resolvePhotoUrl, type Photo, type SpotlightData } from "@/lib/api-server";
import { OpticalSectionBlueprint } from "@/components/OpticalBlueprints";
import { OPTICAL_EASE } from "@/components/MotionPrimitives";

const ShaderHeroBackground = dynamic(() => import("@/components/ShaderHeroBackground"), {
  ssr: false,
});

function isDarkColor(hex?: string): boolean {
  if (!hex) return true;
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  if (!m) return true;
  const r = parseInt(m[1], 16) / 255;
  const g = parseInt(m[2], 16) / 255;
  const b = parseInt(m[3], 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.45;
}

function isRawCameraTitle(t?: string): boolean {
  const s = (t || "").trim();
  return !s || (!/[\s\u3400-\u9fff]/.test(s) && /\d{4}/.test(s));
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

export default function HeroSection({
  heroTitle = "Precision Capture.\nTimeless Frames.",
  heroDescription = "A curated collection of photographic works — each frame capturing the interplay of light, geometry, and fleeting moments across the globe.",
  heroIcon = "photo_camera",
  heroIconUrl = "",
  shaderColors,
  sideLabel,
  sideBrand,
  showDecorations = true,
  showShader = true,
  autoplaySec = 7,
  deckCount = 5,
  spotlight = null,
  featuredPhotos = [],
  stats,
}: {
  heroTitle?: string;
  heroDescription?: string;
  heroIcon?: string;
  heroIconUrl?: string;
  sideLabel?: string;
  sideBrand?: string;
  shaderColors?: {
    color1?: string;
    color2?: string;
    color3?: string;
    color4?: string;
    color5?: string;
    color6?: string;
    base?: string;
    gradientSize?: number;
    gradientCount?: number;
    speed?: number;
    color1Weight?: number;
    color2Weight?: number;
    grainEnabled?: boolean;
    grainIntensity?: number;
  };
  showDecorations?: boolean;
  showShader?: boolean;
  autoplaySec?: number;
  deckCount?: number;
  spotlight?: SpotlightData | null;
  featuredPhotos?: Photo[];
  stats?: {
    totalPhotos: number;
    cityCount: number;
    gearCount: number;
  };
}) {
  const deck = featuredPhotos.slice(0, Math.max(1, deckCount));
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (deck.length <= 1 || paused || autoplaySec <= 0) return;
    const timer = setInterval(() => {
      setActiveIdx((i) => (i + 1) % deck.length);
    }, autoplaySec * 1000);
    return () => clearInterval(timer);
  }, [deck.length, paused, autoplaySec]);

  const activePhoto = deck[activeIdx] ?? null;
  const titleLines = heroTitle.split("\n");
  const sideLabelText = sideLabel?.trim() ? sideLabel : "Collection";
  const sideBrandText = sideBrand?.trim() ? sideBrand : "HasselNot";

  // 关闭光斑时为适马画册宣纸素底；开启光斑时按 base 亮度自动切换墨黑 / 瓷白排版
  const darkSurface = showShader && isDarkColor(shaderColors?.base);

  const hudFocal = (activePhoto?.focal_length || spotlight?.latest?.focal_length || "35MM").toUpperCase();
  const hudIso = activePhoto?.iso || spotlight?.latest?.iso || "100";
  const totalCount = stats?.totalPhotos ?? spotlight?.total ?? 0;
  const hudFrames = totalCount > 0 ? String(totalCount).padStart(3, "0") : "000";

  const activeCaptionTitle = activePhoto
    ? isRawCameraTitle(activePhoto.title)
      ? activePhoto.location_name || activePhoto.camera_model || "Untitled"
      : activePhoto.title
    : "";
  const activeSpecs = activePhoto
    ? [
        activePhoto.camera_model,
        activePhoto.focal_length,
        activePhoto.aperture,
        activePhoto.shutter_speed,
        activePhoto.iso ? `ISO ${activePhoto.iso}` : "",
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  const prevSlide = () => setActiveIdx((i) => (i - 1 + deck.length) % deck.length);
  const nextSlide = () => setActiveIdx((i) => (i + 1) % deck.length);

  // 移动端图版左右滑动切换精选作品
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const onPlateTouchStart = (e: React.TouchEvent) => {
    if (deck.length <= 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onPlateTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || deck.length <= 1) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0) nextSlide();
      else prevSlide();
    }
  };

  const lineClass = darkSurface ? "border-white/15" : "border-primary/14";
  const mutedText = darkSurface ? "text-white/55" : "text-primary/55";
  const subtleText = darkSurface ? "text-white/40" : "text-primary/40";

  return (
    <section
      className={`relative w-full overflow-hidden border-b border-border-subtle ${
        darkSurface ? "bg-[#141414] text-white" : "bg-[#f5f4ef] text-primary"
      }`}
    >
      {/* WebGL 光斑（可在后台关闭） */}
      {showShader && <ShaderHeroBackground colors={shaderColors} />}

      {/* 柔纸质感罩层：压静背景对比，保留微弱流动光晕 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background: darkSurface
            ? "linear-gradient(135deg, rgba(16,16,16,0.74) 0%, rgba(18,18,18,0.52) 55%, rgba(16,16,16,0.72) 100%)"
            : "linear-gradient(135deg, rgba(245,244,239,0.82) 0%, rgba(245,244,239,0.58) 55%, rgba(245,244,239,0.82) 100%)",
        }}
      />

      {/* Sigma 书页式四边细线架构框 + 底层微弱光学剖面蓝图暗纹 */}
      {showDecorations && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 bottom-3 top-[72px] sm:inset-x-4 sm:bottom-4 sm:top-[78px] md:inset-x-6 md:bottom-6 md:top-[88px] z-[2] rounded-2xl border"
            style={{
              borderColor: darkSurface ? "rgba(255,255,255,0.12)" : "rgba(20,20,20,0.10)",
            }}
          />
          <OpticalSectionBlueprint
            className={`pointer-events-none absolute -bottom-8 -left-10 z-[2] hidden w-[560px] lg:block ${
              darkSurface ? "text-white/[0.06]" : "text-primary/[0.065]"
            }`}
          />
        </>
      )}

      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-between px-6 pt-[84px] pb-6 sm:px-7 md:px-14 md:pt-[104px] md:pb-10">
        {/* 顶栏：左刊物落款 + 右圆形印记（统一 Sigma 字体，不混搭） */}
        <header className={`flex items-center justify-between gap-4 border-b pb-3.5 md:pb-5 ${lineClass}`}>
          <div
            className="flex items-baseline gap-4 uppercase"
            style={{ fontFamily: "var(--font-display)" }}
          >
            <span className="text-xs tracking-[0.22em]">
              {sideBrandText}
            </span>
            <span className={`hidden sm:inline text-xs tracking-[0.22em] ${subtleText}`}>
              {sideLabelText}
            </span>
          </div>

          <div className="flex items-center gap-5">
            {showDecorations && (activePhoto || spotlight?.latest) && (
              <Link
                href={`/photo/${activePhoto?.id ?? spotlight?.latest?.id}`}
                title={`当前画幅：${activeCaptionTitle || spotlight?.latest?.title}`}
                className={`hidden md:flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] tabular-nums transition-opacity hover:opacity-100 ${mutedText}`}
                style={{ fontFamily: "var(--font-display)" }}
              >
                <span>{hudFocal}</span>
                <span className="opacity-35">/</span>
                <span>ISO {hudIso}</span>
                <span className="opacity-35">/</span>
                <span>{hudFrames} FRM</span>
              </Link>
            )}

            {/* 单枚极简圆形印记 */}
            {heroIconUrl ? (
              <div
                className={`h-8 w-8 shrink-0 overflow-hidden rounded-full border ${
                  darkSurface ? "border-white/30" : "border-primary/25"
                }`}
              >
                <img src={heroIconUrl} alt="" className="h-full w-full object-cover" />
              </div>
            ) : (
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                  darkSurface ? "border-white/30 text-white/85" : "border-primary/30 text-primary"
                }`}
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[15px]">
                  {heroIcon}
                </span>
              </div>
            )}
          </div>
        </header>

        {/* 中央主版面：1px 细竖线分隔左右，极致留白与克制 */}
        <div className="my-auto grid grid-cols-1 items-center gap-5 py-4 sm:gap-7 sm:py-6 lg:grid-cols-12 lg:gap-0 lg:py-12">
          {/* 左区：纯文字排版 + 简洁方框动作（逐行遮罩升起） */}
          <div className={`lg:col-span-6 lg:pr-12 lg:border-r ${lineClass}`}>
            <h1
              className="text-[28px] leading-[1.12] tracking-[0.01em] sm:text-5xl lg:text-[54px] uppercase"
              style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
            >
              {titleLines.map((line, i) => (
                <span key={i} className="block overflow-hidden pb-[0.06em]">
                  <motion.span
                    className="block"
                    initial={reduced ? false : { y: "105%", opacity: 0 }}
                    animate={{ y: "0%", opacity: 1 }}
                    transition={{ duration: 0.78, delay: 0.06 + i * 0.09, ease: OPTICAL_EASE }}
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>

            {heroDescription.trim() !== "" && (
              <motion.p
                initial={reduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.68, delay: 0.24, ease: OPTICAL_EASE }}
                className={`mt-4 max-w-md text-[13.5px] leading-[1.8] sm:mt-7 sm:text-[14px] sm:leading-[1.85] ${mutedText}`}
              >
                {heroDescription}
              </motion.p>
            )}

            {/* 极简圆角细框按钮 + 素雅文字链接 */}
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.68, delay: 0.34, ease: OPTICAL_EASE }}
              className="mt-5 flex flex-wrap items-center gap-4 sm:mt-10 sm:gap-6"
            >
              <Link
                href="/gallery"
                className={`inline-flex items-center gap-2.5 rounded-full border px-5 py-2.5 sm:px-6 sm:py-3 text-[11px] font-mono uppercase tracking-[0.18em] transition-colors duration-300 ${
                  darkSurface
                    ? "border-white/45 text-white hover:border-white hover:bg-white hover:text-primary"
                    : "border-primary text-primary hover:bg-primary hover:text-white"
                }`}
              >
                <span>进入图库</span>
                <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
                  arrow_forward
                </span>
              </Link>

              {spotlight?.random_id && (
                <Link
                  href={`/photo/${spotlight.random_id}`}
                  className={`inline-flex items-center gap-1.5 border-b border-transparent pb-0.5 text-[11px] font-mono uppercase tracking-[0.16em] transition-colors ${
                    darkSurface
                      ? "text-white/70 hover:border-white/60 hover:text-white"
                      : "text-primary/70 hover:border-primary/60 hover:text-primary"
                  }`}
                >
                  <span>随机一帧</span>
                </Link>
              )}
            </motion.div>
          </div>

          {/* 右区：纯净无遮挡的摄影图版（Plate，丝滑交叉叠化 + 极细轮播进度线 + 移动端左右滑动切图） */}
          <div
            className="lg:col-span-6 lg:pl-12"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onTouchStart={onPlateTouchStart}
            onTouchEnd={onPlateTouchEnd}
          >
            {activePhoto && (
              <div>
                <Link
                  href={`/photo/${activePhoto.id}`}
                  className={`group block overflow-hidden rounded-2xl border ${
                    darkSurface ? "border-white/15 bg-black/30" : "border-primary/12 bg-white"
                  }`}
                >
                  <div className="relative aspect-[3/2] w-full overflow-hidden">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.img
                        key={activePhoto.id}
                        src={resolvePhotoUrl(activePhoto, true)}
                        alt={activePhoto.title || "Featured photograph"}
                        fetchPriority={activeIdx === 0 ? "high" : undefined}
                        decoding="async"
                        initial={reduced ? false : { opacity: 0.25, scale: 1.035 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reduced ? undefined : { opacity: 0.2, scale: 0.99 }}
                        transition={{ duration: 0.65, ease: OPTICAL_EASE }}
                        className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.025]"
                      />
                    </AnimatePresence>
                  </div>
                </Link>

                {/* 图版下方极简印刷铭牌：画面上零遮挡 + 极细 1.5px 轮播进度条 */}
                <div className={`relative mt-3 sm:mt-4 flex items-start justify-between gap-3 sm:gap-4 border-t pt-3 sm:pt-3.5 ${lineClass}`}>
                  {deck.length > 1 && autoplaySec > 0 && !reduced && (
                    <motion.span
                      key={`bar-${activePhoto.id}-${paused ? "p" : "r"}`}
                      aria-hidden="true"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: paused ? 0 : 1 }}
                      transition={paused ? { duration: 0.2 } : { duration: autoplaySec, ease: "linear" }}
                      className={`pointer-events-none absolute inset-x-0 -top-px h-[1.5px] origin-left ${
                        darkSurface ? "bg-white/65" : "bg-primary/65"
                      }`}
                    />
                  )}
                  <div className="min-w-0">
                    <div
                      className="flex items-baseline gap-3"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      <span className={`shrink-0 text-[11px] tracking-[0.16em] tabular-nums ${subtleText}`}>
                        {String(activeIdx + 1).padStart(2, "0")} / {String(deck.length).padStart(2, "0")}
                      </span>
                      <Link
                        href={`/photo/${activePhoto.id}`}
                        className="min-w-0 truncate text-[15px] hover:underline underline-offset-4"
                      >
                        {activeCaptionTitle}
                      </Link>
                    </div>
                    {activeSpecs && (
                      <p className={`mt-1 truncate text-[11px] font-mono tracking-[0.04em] ${mutedText}`}>
                        {activeSpecs}
                        {activePhoto.shoot_time ? ` · ${formatShortDate(activePhoto.shoot_time)}` : ""}
                      </p>
                    )}
                  </div>

                  {deck.length > 1 && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={prevSlide}
                        aria-label="上一张作品"
                        className={`inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                          darkSurface
                            ? "border-white/18 text-white/70 hover:border-white/50 hover:text-white"
                            : "border-primary/15 text-primary/65 hover:border-primary/45 hover:text-primary"
                        }`}
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
                          west
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={nextSlide}
                        aria-label="下一张作品"
                        className={`inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                          darkSurface
                            ? "border-white/18 text-white/70 hover:border-white/50 hover:text-white"
                            : "border-primary/15 text-primary/65 hover:border-primary/45 hover:text-primary"
                        }`}
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
                          east
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 底栏：极简档案计数 + 下滑指引 */}
        <footer
          className={`flex flex-wrap items-center justify-between gap-3 border-t pt-3.5 sm:pt-5 text-[10.5px] sm:text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.2em] ${lineClass} ${mutedText}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-1 tabular-nums">
            {stats && (
              <>
                <span>{String(stats.totalPhotos).padStart(3, "0")} FRAMES</span>
                <span>{String(stats.cityCount).padStart(2, "0")} LOCATIONS</span>
                <span>{String(stats.gearCount).padStart(2, "0")} GEAR</span>
              </>
            )}
          </div>
          {deck.length > 0 && (
            <a
              href="#curated-works"
              className="inline-flex items-center gap-2 transition-opacity hover:opacity-100"
            >
              <span>Selected Works</span>
              <span aria-hidden="true" className="material-symbols-outlined text-[13px]">
                south
              </span>
            </a>
          )}
        </footer>
      </div>
    </section>
  );
}
