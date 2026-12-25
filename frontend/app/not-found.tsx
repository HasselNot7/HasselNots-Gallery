import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { OpticalSectionBlueprint, ApertureIrisBlueprint } from "@/components/OpticalBlueprints";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-5 py-16 md:py-24">
        <OpticalSectionBlueprint className="pointer-events-none absolute -left-16 top-1/2 hidden w-[420px] -translate-y-1/2 text-primary/[0.06] lg:block" />
        <ApertureIrisBlueprint className="pointer-events-none absolute -right-16 bottom-10 hidden h-[280px] w-[280px] text-primary/[0.05] lg:block" />

        <div className="relative z-10 mx-auto max-w-lg rounded-2xl border border-border-subtle bg-white/85 px-8 py-12 text-center shadow-[0_14px_40px_rgba(20,20,20,0.06)] backdrop-blur-md md:px-12">
          <div
            className="mb-3 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-outline"
            style={{ fontFamily: "var(--font-sigma)", fontWeight: 500 }}
          >
            <span className="h-[1.5px] w-3 bg-tertiary" />
            <span>OUT OF FOCUS · 404</span>
          </div>

          <div
            className="text-6xl leading-none tracking-[-0.03em] text-primary tabular-nums md:text-7xl"
            style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
          >
            404
          </div>

          <p
            className="mt-4 text-base text-primary"
            style={{ fontFamily: "var(--font-display)" }}
          >
            画面已失焦，未找到该页面
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs text-white transition-opacity hover:opacity-90"
            >
              <span className="material-symbols-outlined text-[15px]">home</span>
              返回首页
            </Link>
            <Link
              href="/gallery"
              className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-5 py-2.5 text-xs text-primary transition-colors hover:border-primary/45"
            >
              <span className="material-symbols-outlined text-[15px]">photo_library</span>
              浏览图库
            </Link>
            <Link
              href="/search"
              className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-5 py-2.5 text-xs text-primary transition-colors hover:border-primary/45"
            >
              <span className="material-symbols-outlined text-[15px]">search</span>
              全站搜索
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
