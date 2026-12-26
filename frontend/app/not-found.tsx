import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { fetchSpotlight } from "@/lib/api-server";
import { OpticalSectionBlueprint, ApertureIrisBlueprint } from "@/components/OpticalBlueprints";

export default async function NotFound() {
  const spotlight = await fetchSpotlight().catch(() => null);
  const randomId = spotlight?.random_id ?? null;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-surface-canvas px-5 py-16 md:py-24">
        {/* 外围细线架构框，与首页 / 登录页呼应 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-2xl border border-primary/10 md:inset-6"
        />

        <OpticalSectionBlueprint className="pointer-events-none absolute -left-16 top-1/2 hidden w-[420px] -translate-y-1/2 text-primary/[0.06] lg:block" />
        <ApertureIrisBlueprint className="pointer-events-none absolute -right-14 bottom-10 hidden h-[280px] w-[280px] text-primary/[0.05] lg:block" />

        {/* 相机光学取景框 */}
        <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-border-subtle bg-surface/92 px-7 py-10 text-center shadow-[0_16px_46px_rgba(20,20,20,0.07)] backdrop-blur-md sm:px-12 sm:py-12">
          {/* 取景器四角对焦框线 */}
          <span aria-hidden="true" className="pointer-events-none absolute left-4 top-4 h-4 w-4 border-l-[1.5px] border-t-[1.5px] border-primary/40" />
          <span aria-hidden="true" className="pointer-events-none absolute right-4 top-4 h-4 w-4 border-r-[1.5px] border-t-[1.5px] border-primary/40" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-12 left-4 h-4 w-4 border-b-[1.5px] border-l-[1.5px] border-primary/40" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-12 right-4 h-4 w-4 border-b-[1.5px] border-r-[1.5px] border-primary/40" />

          {/* 顶部取景器状态 */}
          <div className="mb-6 flex items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-outline">
            <span className="h-[1.5px] w-3 bg-tertiary" />
            <span>AF-C · FRAME NOT FOUND</span>
          </div>

          {/* 中央裂像十字准星 + 404 主字标 */}
          <div className="relative mx-auto flex w-fit items-center justify-center px-10 py-3">
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-primary/[0.08]" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-primary/[0.08]" />
            <div
              className="relative select-none text-7xl leading-none tracking-[0.04em] text-primary tabular-nums sm:text-8xl"
              style={{ fontFamily: "var(--font-sigma)", fontWeight: 400 }}
            >
              404
            </div>
          </div>

          <p
            className="mt-4 text-base text-primary"
            style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}
          >
            该画幅不存在或已移出展厅
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/gallery"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs text-on-primary transition-opacity hover:opacity-90"
            >
              <span className="material-symbols-outlined text-[15px]">photo_library</span>
              浏览图库
            </Link>
            {randomId ? (
              <Link
                href={`/photo/${randomId}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-5 py-2.5 text-xs text-primary transition-colors hover:border-primary/45"
              >
                <span className="material-symbols-outlined text-[15px]">shuffle</span>
                随机漫游
              </Link>
            ) : (
              <Link
                href="/search"
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-5 py-2.5 text-xs text-primary transition-colors hover:border-primary/45"
              >
                <span className="material-symbols-outlined text-[15px]">search</span>
                全站搜索
              </Link>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-5 py-2.5 text-xs text-on-surface-variant transition-colors hover:border-primary/45 hover:text-primary"
            >
              <span className="material-symbols-outlined text-[15px]">home</span>
              首页
            </Link>
          </div>

          {/* 底部取景器光学读数条 */}
          <div className="mt-9 flex items-center justify-between border-t border-border-subtle/80 pt-3 font-mono text-[10px] tracking-[0.14em] text-outline/80 tabular-nums">
            <span>f/0.0</span>
            <span>1/—</span>
            <span>ISO —</span>
            <span className="text-tertiary">EXP 00</span>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
