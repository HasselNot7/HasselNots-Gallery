"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Modal, Spinner, useOverlayState } from "@heroui/react";
import { getPhotoCanvasSourceUrl, getToken } from "@/lib/api";
import type { YearReviewData } from "@/components/YearReviewView";

type PosterTheme = "paper" | "sigma";

function loadCanvasImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCoverImageRounded(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  borderColor: string,
) {
  const iw = img.naturalWidth || 1;
  const ih = img.naturalHeight || 1;
  const targetRatio = w / h;
  const imgRatio = iw / ih;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;
  if (imgRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / targetRatio;
    sy = (ih - sh) / 2;
  }
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, r);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (!text) return "";
  if (ctx.measureText(text).width <= maxWidth) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxWidth) {
    s = s.slice(0, -1);
  }
  return `${s}…`;
}

function renderYearPoster(
  canvas: HTMLCanvasElement,
  data: YearReviewData,
  masthead: string,
  theme: PosterTheme,
  images: Map<number, HTMLImageElement>,
  sigmaFontFamily: string,
) {
  const isDark = theme === "sigma";
  const bg = isDark ? "#0b0b0c" : "#faf9f5";
  const ink = isDark ? "#f4f3ef" : "#141414";
  const sub = isDark ? "rgba(244,243,239,0.56)" : "rgba(20,20,20,0.52)";
  const line = isDark ? "rgba(244,243,239,0.16)" : "rgba(20,20,20,0.15)";
  const softFill = isDark ? "rgba(255,255,255,0.06)" : "rgba(20,20,20,0.06)";
  const accent = "#d3542e";

  const SERIF_EN = `${sigmaFontFamily}, "Noto Serif SC", Georgia, serif`;
  const SERIF_CN = `"Noto Serif SC", Georgia, serif`;
  const MONO = `"JetBrains Mono", "Noto Serif SC", monospace`;

  const W = 1600;
  const padX = 96;
  const leftColW = 248;
  const rightX = padX + leftColW + 46;
  const rightW = W - padX - rightX;

  const coverPhoto = data.cover ?? data.highlights[0] ?? null;
  const extremeEntries = [
    { label: "NORTH · 最北端", photo: data.extremes.north },
    { label: "SOUTH · 最南端", photo: data.extremes.south },
    { label: "EAST · 最东端", photo: data.extremes.east },
    { label: "WEST · 最西端", photo: data.extremes.west },
  ].flatMap((e) => (e.photo ? [{ label: e.label, photo: e.photo }] : []));

  const curatedList = (data.cover ? data.highlights : data.highlights.slice(1)).slice(0, 4);

  // 动态计算总画布高度
  const headerH = 260;
  const coverImgH = coverPhoto ? Math.round(rightW * 0.62) : 0;
  const sec1H = 52 + (coverPhoto ? coverImgH + 92 : 0) + 152 + 44;
  const sec2H = 52 + 240 + 44;
  const sec3H = 52 + 245 + 44;
  const gridCardW = Math.floor((rightW - 36) / 2);
  const gridCardH = Math.round(gridCardW * 0.72);
  const extRows = Math.ceil(extremeEntries.length / 2);
  const sec4H = extremeEntries.length > 0 ? 52 + extRows * (gridCardH + 86) + 32 : 0;
  const hlRows = Math.ceil(curatedList.length / 2);
  const sec5H = curatedList.length > 0 ? 52 + hlRows * (gridCardH + 82) + 32 : 0;
  const footerH = 128;

  const totalH = headerH + sec1H + sec2H + sec3H + sec4H + sec5H + footerH;
  canvas.width = W;
  canvas.height = totalH;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, totalH);

  // 刊头巨幅字标
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let mastheadSize = 132;
  ctx.font = `400 ${mastheadSize}px ${SERIF_EN}`;
  while (ctx.measureText(masthead).width > W - padX * 2 && mastheadSize > 56) {
    mastheadSize -= 6;
    ctx.font = `400 ${mastheadSize}px ${SERIF_EN}`;
  }
  ctx.fillText(masthead, W / 2, 148);

  const drawSectionHeader = (y: number, sectionH: number, title: string, index: string, meta?: string) => {
    // 顶部水平细线
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(W - padX, y);
    ctx.stroke();

    // 垂直分割细线
    ctx.beginPath();
    ctx.moveTo(padX + leftColW, y + 40);
    ctx.lineTo(padX + leftColW, y + sectionH - 28);
    ctx.stroke();

    // 左栏章节标题
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = ink;
    ctx.font = `600 32px ${SERIF_CN}`;
    ctx.fillText(title, padX, y + 74);

    ctx.fillStyle = sub;
    ctx.font = `500 16px ${MONO}`;
    ctx.fillText(`NO.${index}`, padX, y + 106);

    if (meta) {
      ctx.font = `400 16px ${MONO}`;
      ctx.fillText(meta, padX, y + 150);
    }
  };

  let curY = headerH;

  // 01 · 年度封面与核心数字
  drawSectionHeader(curY, sec1H, "年度封面", "01", `${data.summary.total_photos} FRAMES`);
  let innerY = curY + 46;
  if (coverPhoto) {
    const img = images.get(coverPhoto.id);
    if (img) {
      drawCoverImageRounded(ctx, img, rightX, innerY, rightW, coverImgH, 22, line);
    } else {
      ctx.fillStyle = softFill;
      drawRoundedRect(ctx, rightX, innerY, rightW, coverImgH, 22);
      ctx.fill();
    }
    innerY += coverImgH + 38;
    ctx.textAlign = "left";
    ctx.fillStyle = ink;
    ctx.font = `500 28px ${SERIF_EN}`;
    ctx.fillText(fitText(ctx, coverPhoto.title || "Untitled", rightW), rightX, innerY);

    ctx.fillStyle = sub;
    ctx.font = `400 18px ${MONO}`;
    const coverSub = [
      coverPhoto.location_name,
      coverPhoto.shoot_time ? coverPhoto.shoot_time.slice(0, 10).replace(/-/g, ".") : "",
      coverPhoto.camera_model,
      coverPhoto.focal_length,
    ]
      .filter(Boolean)
      .join(" · ");
    ctx.fillText(fitText(ctx, coverSub, rightW), rightX, innerY + 30);
    innerY += 66;
  }

  // 4 列建筑指标条
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(rightX, innerY);
  ctx.lineTo(rightX + rightW, innerY);
  ctx.moveTo(rightX, innerY + 128);
  ctx.lineTo(rightX + rightW, innerY + 128);
  ctx.stroke();

  const metrics = [
    { code: "FRAMES", label: "收录快门", val: data.summary.total_photos.toLocaleString(), unit: "张" },
    { code: "DAYS", label: "举机拍摄", val: data.summary.active_days.toLocaleString(), unit: "天" },
    { code: "CITIES", label: "抵达地点", val: data.summary.cities_count.toLocaleString(), unit: "处" },
    { code: "DISTANCE", label: "城际轨迹", val: data.summary.total_distance_km.toLocaleString(), unit: "km" },
  ];
  const mColW = rightW / 4;
  metrics.forEach((m, i) => {
    const mx = rightX + i * mColW;
    if (i > 0) {
      ctx.strokeStyle = line;
      ctx.beginPath();
      ctx.moveTo(mx, innerY + 16);
      ctx.lineTo(mx, innerY + 112);
      ctx.stroke();
    }
    const tx = mx + (i > 0 ? 26 : 0);
    ctx.textAlign = "left";
    ctx.fillStyle = sub;
    ctx.font = `500 14px ${MONO}`;
    ctx.fillText(m.code, tx, innerY + 34);

    ctx.fillStyle = ink;
    ctx.font = `400 42px ${SERIF_EN}`;
    ctx.fillText(m.val, tx, innerY + 84);
    const valW = ctx.measureText(m.val).width;

    ctx.fillStyle = sub;
    ctx.font = `400 16px ${MONO}`;
    ctx.fillText(m.unit, tx + valW + 8, innerY + 84);

    ctx.font = `400 16px ${SERIF_CN}`;
    ctx.fillText(m.label, tx, innerY + 112);
  });

  curY += sec1H;

  // 02 · 快门节拍
  drawSectionHeader(
    curY,
    sec2H,
    "快门节拍",
    "02",
    data.summary.busiest_month ? `PEAK ${String(data.summary.busiest_month.month).padStart(2, "0")}M` : undefined,
  );
  const chartY = curY + 58;
  const chartH = 148;
  const maxM = Math.max(1, ...data.monthly.map((m) => m.count));
  const barGap = 16;
  const barW = Math.floor((rightW - barGap * 11) / 12);

  data.monthly.forEach((m, i) => {
    const bx = rightX + i * (barW + barGap);
    const hRatio = m.count > 0 ? Math.max(0.08, m.count / maxM) : 0.025;
    const bh = Math.round(chartH * hRatio);
    const by = chartY + chartH - bh;
    const isPeak = data.summary.busiest_month?.month === m.month && m.count > 0;
    ctx.fillStyle = isPeak ? accent : m.count > 0 ? ink : softFill;
    drawRoundedRect(ctx, bx, by, barW, bh, 4);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = sub;
    ctx.font = `400 15px ${MONO}`;
    ctx.fillText(String(m.month).padStart(2, "0"), bx + barW / 2, chartY + chartH + 28);
  });

  curY += sec2H;

  // 03 · 光学与城市
  drawSectionHeader(curY, sec3H, "光学与城市", "03", "OPTICS & PLACES");
  const specs = [
    { code: "BODY · 主力机身", val: data.signature.top_camera?.name || "—", sub: data.signature.top_camera ? `${data.signature.top_camera.count} 张` : "" },
    { code: "LENS · 主力镜头", val: data.signature.top_lens?.name || "—", sub: data.signature.top_lens ? `${data.signature.top_lens.count} 张` : "" },
    { code: "FOCAL · 最爱焦段", val: data.signature.top_focal?.name || "—", sub: data.signature.top_focal ? `${data.signature.top_focal.count} 张` : "" },
    { code: "APERTURE · 最爱光圈", val: data.signature.top_aperture?.name || "—", sub: data.signature.top_aperture ? `${data.signature.top_aperture.count} 张` : "" },
    { code: "ISO · 中位感光度", val: data.signature.median_iso ? `ISO ${data.signature.median_iso}` : "—", sub: "MEDIAN" },
    { code: "CITIES · 常驻城市", val: data.top_cities.slice(0, 2).map((c) => c.name.split(",")[0]).join(" · ") || "—", sub: `${data.summary.cities_count} 处` },
  ];
  const sColW = (rightW - 48) / 3;
  specs.forEach((s, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const sx = rightX + col * (sColW + 24);
    const sy = curY + 52 + row * 112;
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + sColW, sy);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = sub;
    ctx.font = `500 13px ${MONO}`;
    ctx.fillText(s.code, sx, sy + 26);

    ctx.fillStyle = ink;
    ctx.font = `500 22px ${SERIF_EN}`;
    ctx.fillText(fitText(ctx, s.val, sColW), sx, sy + 60);

    if (s.sub) {
      ctx.fillStyle = sub;
      ctx.font = `400 14px ${MONO}`;
      ctx.fillText(s.sub, sx, sy + 86);
    }
  });

  curY += sec3H;

  // 04 · 地理四极
  if (extremeEntries.length > 0) {
    drawSectionHeader(curY, sec4H, "地理四极", "04", "EXTREMES");
    extremeEntries.forEach((item, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const gx = rightX + col * (gridCardW + 36);
      const gy = curY + 46 + row * (gridCardH + 86);
      const img = images.get(item.photo.id);
      if (img) {
        drawCoverImageRounded(ctx, img, gx, gy, gridCardW, gridCardH, 16, line);
      } else {
        ctx.fillStyle = softFill;
        drawRoundedRect(ctx, gx, gy, gridCardW, gridCardH, 16);
        ctx.fill();
      }
      ctx.textAlign = "left";
      ctx.fillStyle = accent;
      ctx.font = `500 15px ${MONO}`;
      ctx.fillText(item.label, gx, gy + gridCardH + 28);

      ctx.fillStyle = ink;
      ctx.font = `500 22px ${SERIF_EN}`;
      ctx.fillText(fitText(ctx, item.photo.location_name || item.photo.title, gridCardW), gx, gy + gridCardH + 58);
    });
    curY += sec4H;
  }

  // 05 · 年度精选
  if (curatedList.length > 0) {
    drawSectionHeader(curY, sec5H, "年度精选", "05", `${curatedList.length} SELECTED`);
    curatedList.forEach((p, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const gx = rightX + col * (gridCardW + 36);
      const gy = curY + 46 + row * (gridCardH + 82);
      const img = images.get(p.id);
      if (img) {
        drawCoverImageRounded(ctx, img, gx, gy, gridCardW, gridCardH, 16, line);
      } else {
        ctx.fillStyle = softFill;
        drawRoundedRect(ctx, gx, gy, gridCardW, gridCardH, 16);
        ctx.fill();
      }
      ctx.textAlign = "left";
      ctx.fillStyle = ink;
      ctx.font = `500 22px ${SERIF_EN}`;
      ctx.fillText(fitText(ctx, p.title || "Untitled", gridCardW), gx, gy + gridCardH + 30);

      ctx.fillStyle = sub;
      ctx.font = `400 15px ${MONO}`;
      ctx.fillText(
        fitText(ctx, [p.location_name, p.camera_model, p.focal_length].filter(Boolean).join(" · "), gridCardW),
        gx,
        gy + gridCardH + 56,
      );
    });
    curY += sec5H;
  }

  // 页脚印记
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, totalH - footerH + 24);
  ctx.lineTo(W - padX, totalH - footerH + 24);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = sub;
  ctx.font = `500 16px ${MONO}`;
  ctx.fillText(masthead, padX, totalH - 48);

  ctx.textAlign = "right";
  ctx.fillStyle = sub;
  ctx.font = `400 16px ${MONO}`;
  ctx.fillText("YEAR IN REVIEW", W - padX, totalH - 48);
}

export default function YearPosterModal({
  isOpen,
  data,
  masthead,
  onClose,
}: {
  isOpen: boolean;
  data: YearReviewData;
  masthead: string;
  onClose: () => void;
}) {
  const [theme, setTheme] = useState<PosterTheme>("paper");
  const [renderedKey, setRenderedKey] = useState<string>("");
  const [exporting, setExporting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgCacheRef = useRef<Map<number, HTMLImageElement>>(new Map());

  const state = useOverlayState({
    isOpen,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
  });

  const neededIds = useMemo(() => {
    const ids = new Set<number>();
    const cover = data.cover ?? data.highlights[0];
    if (cover) ids.add(cover.id);
    for (const k of ["north", "south", "east", "west"] as const) {
      const p = data.extremes[k];
      if (p) ids.add(p.id);
    }
    const list = (data.cover ? data.highlights : data.highlights.slice(1)).slice(0, 4);
    for (const p of list) ids.add(p.id);
    return Array.from(ids);
  }, [data]);

  const renderKey = `${data.selected_year}-${masthead}-${theme}-${neededIds.join(",")}`;
  const rendering = isOpen && renderedKey !== renderKey;

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const token = getToken() ?? undefined;

    (async () => {
      if (typeof document !== "undefined" && document.fonts?.ready) {
        await document.fonts.ready;
      }
      await Promise.all(
        neededIds.map(async (id) => {
          if (imgCacheRef.current.has(id)) return;
          const img = await loadCanvasImage(getPhotoCanvasSourceUrl(id, token, true));
          if (img) imgCacheRef.current.set(id, img);
        }),
      );
      if (cancelled || !canvasRef.current) return;
      const sigmaVar =
        typeof window !== "undefined"
          ? getComputedStyle(document.documentElement).getPropertyValue("--font-sigma").trim()
          : "";
      renderYearPoster(
        canvasRef.current,
        data,
        masthead,
        theme,
        imgCacheRef.current,
        sigmaVar || "Georgia",
      );
      setRenderedKey(renderKey);
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, data, masthead, theme, neededIds, renderKey]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    canvas.toBlob(
      (blob) => {
        setExporting(false);
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const safe = masthead.replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, "-").replace(/^-|-$/g, "") || "year-review";
        a.href = url;
        a.download = `${safe}-poster.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      },
      "image/png",
    );
  };

  if (!isOpen) return null;

  return (
    <Modal.Backdrop isOpen={state.isOpen} onOpenChange={state.setOpen} variant="blur">
      <Modal.Container size="lg" scroll="inside">
        <Modal.Dialog className="max-w-3xl">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading className="text-base">年度海报</Modal.Heading>
          </Modal.Header>
          <Modal.Body className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-full border border-border-subtle bg-surface-container-low p-0.5 text-xs">
                {(
                  [
                    { id: "paper", label: "宣纸浅色" },
                    { id: "sigma", label: "适马暗夜" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${
                      theme === opt.id
                        ? "bg-primary text-white"
                        : "text-on-surface-variant hover:text-primary"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <span className="font-mono text-[11px] text-outline">1600px PNG</span>
            </div>

            <div className="relative flex max-h-[60vh] justify-center overflow-y-auto rounded-xl border border-border-subtle bg-[#141414]/[0.05] p-4">
              <canvas
                ref={canvasRef}
                className="h-auto w-full max-w-[460px] rounded-lg shadow-[0_14px_40px_rgba(0,0,0,0.16)]"
              />
              {rendering && (
                <div className="absolute inset-0 flex items-center justify-center bg-surface/65 backdrop-blur-[2px]">
                  <Spinner size="sm" />
                </div>
              )}
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="tertiary" onPress={onClose}>
              关闭
            </Button>
            <Button
              variant="primary"
              isPending={exporting}
              isDisabled={rendering || exporting}
              onPress={handleDownload}
            >
              <span aria-hidden className="material-symbols-outlined text-[16px]">download</span>
              导出高清 PNG
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
