import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import YearReviewView from "@/components/YearReviewView";

export const metadata: Metadata = {
  title: "摄影年鉴 · Year in Review",
  description: "按年份回看快门节拍、拍摄时段、地理四极、光学偏好与年度精选作品。",
};

export default function YearReviewPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-5 py-10 md:px-14 md:py-14">
        <YearReviewView />
      </main>
      <Footer />
    </div>
  );
}
