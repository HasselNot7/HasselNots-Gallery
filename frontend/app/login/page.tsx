import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LoginForm from "@/components/LoginForm";
import { StageFade } from "@/components/MotionPrimitives";
import { CineLensBlueprint, OpticalSectionBlueprint } from "@/components/OpticalBlueprints";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-surface-canvas px-5 py-16">
        {/* 呼应首页的极简圆角细线架构框 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 md:inset-6 rounded-2xl border border-primary/10"
        />

        {/* 左右对称光学工程线稿暗纹 */}
        <CineLensBlueprint
          focal="50"
          aperture="T1.5"
          label="PRIME"
          className="pointer-events-none absolute left-10 top-1/2 hidden w-[260px] -translate-y-1/2 text-primary/[0.08] lg:block"
        />
        <OpticalSectionBlueprint className="pointer-events-none absolute -right-12 bottom-12 hidden w-[460px] text-primary/[0.08] lg:block" />

        <StageFade className="relative z-10 w-full max-w-md" scaleFrom={0.975} y={14}>
          <div className="rounded-2xl border border-border-subtle bg-surface p-8 md:p-10 shadow-[0_14px_40px_rgba(20,20,20,0.06)]">
            <div className="mb-8 flex flex-col items-center text-center">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-primary/20 text-primary">
                <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
                  lock
                </span>
              </div>
              <h1
                className="text-2xl text-primary"
                style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
              >
                管理登录
              </h1>
            </div>
            <LoginForm />
          </div>
        </StageFade>
      </main>
      <Footer />
    </div>
  );
}
