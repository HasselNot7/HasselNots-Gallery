"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Photo, resolvePhotoUrl } from "@/lib/api-server";
import Reveal from "@/components/reactbits/Reveal";
import { CurtainReveal } from "@/components/MotionPrimitives";

export default function AlbumGrid({ photos }: { photos: Photo[] }) {
  const [colCount, setColCount] = useState(3); // 首帧与 SSR 一致，挂载后按窗口宽度调整

  useEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      setColCount(w >= 1280 ? 4 : w >= 1024 ? 3 : w >= 640 ? 2 : 1);
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);

  const columns: Photo[][] = Array.from({ length: colCount }, () => []);
  photos.forEach((p, i) => columns[i % colCount].push(p));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {columns.map((col, c) => (
        <Reveal key={c} delay={(c % 4) * 70} amount={0} className="flex flex-col gap-6 min-w-0">
          {col.map((photo, rowIdx) => (
            <Link
              key={photo.id}
              href={`/photo/${photo.id}`}
              className="group relative overflow-hidden rounded-xl border border-border-subtle bg-surface block w-full shadow-[0_6px_14px_rgba(0,0,0,0.30),0_22px_52px_rgba(0,0,0,0.38)] max-md:shadow-[0_2px_6px_rgba(0,0,0,0.16)] transition-all duration-500 ease-out hover:-translate-y-2 hover:border-primary/30 hover:shadow-[0_14px_32px_rgba(0,0,0,0.44),0_44px_88px_rgba(0,0,0,0.50)]"
            >
              <CurtainReveal
                delay={((c + rowIdx) % 4) * 55}
                className="relative w-full rounded-xl bg-surface-container-low"
              >
                <div
                  className="relative w-full"
                  style={{
                    aspectRatio: photo.image_width && photo.image_height
                      ? `${photo.image_width} / ${photo.image_height}`
                      : "4 / 3",
                  }}
                >
                  <img
                    src={resolvePhotoUrl(photo, true)}
                    alt={photo.title}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                </div>
              </CurtainReveal>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent px-4 py-3 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 ease-out">
                <span className="text-[14px] text-white font-medium truncate block" style={{ fontFamily: "var(--font-display)" }}>
                  {photo.title || "Untitled"}
                </span>
              </div>
            </Link>
          ))}
        </Reveal>
      ))}
    </div>
  );
}
