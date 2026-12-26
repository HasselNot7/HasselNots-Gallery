"use client";

import { useEffect, useState } from "react";
import { getPhotoCanvasSourceUrl, getToken } from "@/lib/api";
import { useTheme } from "@/lib/theme";

interface HistogramData {
  r: number[];
  g: number[];
  b: number[];
  l: number[];
  palette: string[];
}

const BINS = 64;

function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

/** 从像素中提取 5 个有代表性的主色调（过滤极端过黑过白噪点，按明度排序） */
function extractPalette(samples: [number, number, number][], k = 5): string[] {
  if (samples.length === 0) return [];
  // 优先挑出非极端纯黑/纯白像素做聚类，避免黑白边框占满色盘
  const rich = samples.filter(([r, g, b]) => {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return lum > 18 && lum < 242 && (max - min > 10 || (lum > 45 && lum < 210));
  });
  const pool = rich.length >= 60 ? rich : samples;

  // 确定性最远点初始化（k-means++ 简化版，结果稳定不闪烁）
  const centers: [number, number, number][] = [pool[Math.floor(pool.length / 2)]];
  while (centers.length < k && centers.length < pool.length) {
    let bestIdx = 0;
    let bestDist = -1;
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      let minD = Infinity;
      for (const c of centers) {
        const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
        if (d < minD) minD = d;
      }
      if (minD > bestDist) {
        bestDist = minD;
        bestIdx = i;
      }
    }
    centers.push([...pool[bestIdx]]);
  }

  // 6 轮 k-means 迭代
  const counts = new Array<number>(centers.length).fill(0);
  for (let iter = 0; iter < 6; iter++) {
    const sums = centers.map(() => [0, 0, 0]);
    counts.fill(0);
    for (const p of pool) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const d = (p[0] - centers[c][0]) ** 2 + (p[1] - centers[c][1]) ** 2 + (p[2] - centers[c][2]) ** 2;
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      sums[best][0] += p[0];
      sums[best][1] += p[1];
      sums[best][2] += p[2];
      counts[best] += 1;
    }
    for (let c = 0; c < centers.length; c++) {
      if (counts[c] > 0) {
        centers[c] = [sums[c][0] / counts[c], sums[c][1] / counts[c], sums[c][2] / counts[c]];
      }
    }
  }

  // 按明度从暗到亮排列，视觉上像一张暗房影调色带
  return centers
    .map((c, idx) => ({
      hex: rgbToHex(c[0], c[1], c[2]),
      lum: 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2],
      weight: counts[idx],
    }))
    .filter((c) => c.weight > 0)
    .sort((a, b) => a.lum - b.lum)
    .map((c) => c.hex);
}

/** 3 点加权平滑并按 97% 分位归一化，避免死黑/高光溢出的单根尖刺压扁整条直方图 */
function normalizeBins(raw: Uint32Array): number[] {
  const smooth = new Array<number>(BINS);
  for (let i = 0; i < BINS; i++) {
    const prev = raw[Math.max(0, i - 1)];
    const curr = raw[i];
    const next = raw[Math.min(BINS - 1, i + 1)];
    smooth[i] = prev * 0.2 + curr * 0.6 + next * 0.2;
  }
  const sorted = [...smooth].sort((a, b) => a - b);
  const peak = Math.max(1, sorted[Math.floor(BINS * 0.96)] || sorted[BINS - 1]);
  return smooth.map((v) => Math.min(1, v / peak));
}

function curvePath(values: number[], width: number, height: number): string {
  if (!values.length) return "";
  const step = width / (values.length - 1);
  const pts = values.map((v, i) => [i * step, height - v * (height - 4) - 1] as const);
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = ((x0 + x1) / 2).toFixed(1);
    const my = ((y0 + y1) / 2).toFixed(1);
    d += ` Q ${x0.toFixed(1)} ${y0.toFixed(1)} ${mx} ${my}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
  return d;
}

function areaPath(values: number[], width: number, height: number): string {
  const top = curvePath(values, width, height);
  if (!top) return "";
  return `M 0 ${height} L ${top.slice(2)} L ${width} ${height} Z`;
}

export default function PhotoHistogram({
  photoId,
  layout = "stacked",
}: {
  photoId: number;
  layout?: "stacked" | "horizontal";
}) {
  const [data, setData] = useState<HistogramData | null>(null);
  const [mode, setMode] = useState<"rgb" | "luma">("rgb");
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const { isDark } = useTheme();

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      try {
        const maxSide = 160;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(16, Math.round((img.naturalWidth || 160) * scale));
        const h = Math.max(16, Math.round((img.naturalHeight || 160) * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const pixels = ctx.getImageData(0, 0, w, h).data;

        const rBins = new Uint32Array(BINS);
        const gBins = new Uint32Array(BINS);
        const bBins = new Uint32Array(BINS);
        const lBins = new Uint32Array(BINS);
        const samples: [number, number, number][] = [];
        const totalPx = pixels.length / 4;
        const sampleStride = Math.max(1, Math.floor(totalPx / 720));

        for (let i = 0, pxIdx = 0; i < pixels.length; i += 4, pxIdx++) {
          const r = pixels[i];
          const g = pixels[i + 1];
          const b = pixels[i + 2];
          const l = Math.min(255, Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b));
          rBins[r >> 2] += 1;
          gBins[g >> 2] += 1;
          bBins[b >> 2] += 1;
          lBins[l >> 2] += 1;
          if (pxIdx % sampleStride === 0) {
            samples.push([r, g, b]);
          }
        }

        if (!cancelled) {
          setData({
            r: normalizeBins(rBins),
            g: normalizeBins(gBins),
            b: normalizeBins(bBins),
            l: normalizeBins(lBins),
            palette: extractPalette(samples, 5),
          });
        }
      } catch {
        // 跨域或解码失败时静默隐藏
      }
    };
    const token = getToken() ?? undefined;
    img.src = getPhotoCanvasSourceUrl(photoId, token, true);
    return () => {
      cancelled = true;
    };
  }, [photoId]);

  const copyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    window.setTimeout(() => {
      setCopiedHex((cur) => (cur === hex ? null : cur));
    }, 1400);
  };

  if (!data) {
    return (
      <div className="flex flex-col gap-2">
        <div
          className={`w-full animate-pulse rounded-lg bg-primary/[0.04] ${
            layout === "horizontal" ? "h-[54px]" : "h-[70px]"
          }`}
        />
        <div className="grid grid-cols-5 gap-1.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-5 animate-pulse rounded-md bg-primary/[0.04]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[10px] uppercase tracking-[0.16em] text-outline"
          style={{ fontFamily: "var(--font-display)" }}
        >
          HISTOGRAM &amp; PALETTE
        </span>
        <div className="inline-flex rounded-full border border-border-subtle bg-surface p-0.5 text-[10px]">
          {(
            [
              { id: "rgb", label: "RGB" },
              { id: "luma", label: "亮度" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              className={`rounded-full px-2 py-0.5 transition-colors cursor-pointer ${
                mode === item.id
                  ? "bg-primary text-on-primary"
                  : "text-outline hover:text-primary"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={
          layout === "horizontal"
            ? "grid grid-cols-1 gap-2.5 md:grid-cols-[minmax(0,1fr)_320px] md:items-stretch"
            : "flex flex-col gap-2"
        }
      >
        {/* 光学曝光直方图 */}
        <div className="overflow-hidden rounded-lg border border-border-subtle/80 bg-surface px-1.5 pt-1.5 pb-0">
          <svg
            viewBox="0 0 256 64"
            className={`block w-full ${layout === "horizontal" ? "h-[52px]" : "h-[68px]"}`}
            preserveAspectRatio="none"
            aria-label={mode === "rgb" ? "RGB 直方图" : "亮度直方图"}
          >
            {/* 25% / 50% / 75% 曝光分度细线 */}
            <line x1="64" y1="0" x2="64" y2="64" stroke={isDark ? "rgba(255,255,255,0.09)" : "rgba(20,20,20,0.08)"} strokeWidth="1" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
            <line x1="128" y1="0" x2="128" y2="64" stroke={isDark ? "rgba(255,255,255,0.13)" : "rgba(20,20,20,0.10)"} strokeWidth="1" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
            <line x1="192" y1="0" x2="192" y2="64" stroke={isDark ? "rgba(255,255,255,0.09)" : "rgba(20,20,20,0.08)"} strokeWidth="1" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />

            {mode === "rgb" ? (
              <g style={{ mixBlendMode: isDark ? "screen" : "multiply" }}>
                <path d={areaPath(data.r, 256, 64)} fill={isDark ? "rgba(239, 98, 94, 0.36)" : "rgba(217, 83, 79, 0.34)"} stroke="none" />
                <path d={areaPath(data.g, 256, 64)} fill={isDark ? "rgba(74, 200, 128, 0.34)" : "rgba(66, 165, 108, 0.34)"} stroke="none" />
                <path d={areaPath(data.b, 256, 64)} fill={isDark ? "rgba(92, 158, 240, 0.38)" : "rgba(72, 132, 206, 0.34)"} stroke="none" />
                <path d={curvePath(data.r, 256, 64)} fill="none" stroke={isDark ? "rgba(244, 114, 110, 0.88)" : "rgba(217, 83, 79, 0.78)"} strokeWidth="1.1" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                <path d={curvePath(data.g, 256, 64)} fill="none" stroke={isDark ? "rgba(86, 212, 140, 0.88)" : "rgba(66, 165, 108, 0.78)"} strokeWidth="1.1" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                <path d={curvePath(data.b, 256, 64)} fill="none" stroke={isDark ? "rgba(108, 172, 248, 0.90)" : "rgba(72, 132, 206, 0.78)"} strokeWidth="1.1" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </g>
            ) : (
              <g>
                <path d={areaPath(data.l, 256, 64)} fill={isDark ? "rgba(241, 240, 236, 0.22)" : "rgba(20, 20, 20, 0.16)"} stroke="none" />
                <path
                  d={curvePath(data.l, 256, 64)}
                  fill="none"
                  stroke={isDark ? "rgba(241, 240, 236, 0.84)" : "rgba(20, 20, 20, 0.78)"}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )}
          </svg>
        </div>

        {/* 5 主色调色盘（点击复制 HEX） */}
        {data.palette.length > 0 && (
          <div className="grid grid-cols-5 gap-1.5">
            {data.palette.map((hex) => {
              const copied = copiedHex === hex;
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => copyHex(hex)}
                  title={`复制色值 ${hex}`}
                  className="group flex flex-col items-center justify-center gap-1 rounded-lg border border-border-subtle/70 bg-surface p-1 transition-all hover:-translate-y-0.5 hover:border-primary/40 cursor-pointer"
                >
                  <span
                    className={`block w-full rounded-[4px] shadow-[inset_0_0_0_1px_rgba(20,20,20,0.08)] ${
                      layout === "horizontal" ? "h-6" : "h-5"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                  <span className="w-full truncate text-center font-mono text-[9px] tabular-nums text-outline group-hover:text-primary">
                    {copied ? "已复制" : hex}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
