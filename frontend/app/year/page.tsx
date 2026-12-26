import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import YearReviewView, { type YearReviewData } from "@/components/YearReviewView";
import { fetchYearReview } from "@/lib/api-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "摄影年鉴 · Year in Review",
  description: "按年份回看快门节拍、拍摄时段、地理四极、光学偏好与年度精选作品。",
};

export default async function YearReviewPage() {
  const initialData = (await fetchYearReview("latest")) as YearReviewData | null;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-6xl px-5 py-10 md:px-14 md:py-16">
        <YearReviewView initialData={initialData} />
      </main>
      <Footer />
    </div>
  );
}
