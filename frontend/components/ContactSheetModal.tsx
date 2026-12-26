"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Modal, Spinner, Switch, useOverlayState } from "@heroui/react";
import { getPhotoCanvasSourceUrl, getToken, resolvePhotoUrl } from "@/lib/api";
import { useSiteConfig } from "@/lib/site-config";

export interface ContactSheetPhoto {
  id: number;
  title: string;
  image_url?: string;
  thumb_url?: string;
  camera_model?: string;
  lens_model?: string;
  focal_length?: string;
  aperture?: string;
  shutter_speed?: string;
  iso?: string;
  shoot_time?: string | null;
}

type SheetStyle = "darkroom" | "paper";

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

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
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
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function renderContactSheet(
  canvas: HTMLCanvasElement,
  items: { photo: ContactSheetPhoto; img: HTMLImageElement }[],
  opts: {
    albumTitle: string;
    siteTitle: string;
    style: SheetStyle;
    cols: 3 | 4;
    showExif: boolean;
  },
) {
  const isDark = opts.style === "darkroom";
  const cols = opts.cols;
  const rows = Math.max(1, Math.ceil(items.length / cols));

  const W = 2400;
  const padX = 110;
  const headerH = 210;
  const footerH = 120;
  const colGap = isDark ? 28 : 42;
  const cellW = Math.floor((W - padX * 2 - colGap * (cols - 1)) / cols);
  const cellH = Math.round(cellW * (2 / 3)); // 3:2 经典 135 画幅
  const sprocketBand = isDark ? 52 : 18;
  const captionH = opts.showExif ? 52 : 28;
  const stripH = isDark ? sprocketBand * 2 + cellH + captionH : cellH + captionH + 26;
  const stripGap = isDark ? 44 : 32;

  const totalH = headerH + rows * stripH + Math.max(0, rows - 1) * stripGap + footerH;
  canvas.width = W;
  canvas.height = totalH;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // 背景底纸
  ctx.fillStyle = isDark ? "#0d0d0e" : "#f7f5f0";
  ctx.fillRect(0, 0, W, totalH);

  // 顶部刊头
  const ink = isDark ? "#f2efe9" : "#141414";
  const muted = isDark ? "rgba(242, 239, 233, 0.52)" : "rgba(20, 20, 20, 0.5)";
  const accent = isDark ? "#e6a44c" : "#d3542e";

  ctx.fillStyle = ink;
  ctx.font = `500 50px "Noto Serif SC", Georgia, serif`;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText(opts.albumTitle || "CONTACT SHEET", padX, 114);

  ctx.fillStyle = muted;
  ctx.font = `500 22px "JetBrains Mono", monospace`;
  ctx.fillText(
    `${isDark ? "35MM FILM PROOF" : "120 ARCHIVAL PROOF"} · ${String(items.length).padStart(2, "0")} FRAMES`,
    padX,
    154,
  );

  ctx.textAlign = "right";
  ctx.fillStyle = accent;
  ctx.font = `600 22px "JetBrains Mono", monospace`;
  ctx.fillText((opts.siteTitle || "GALLERY").toUpperCase(), W - padX, 114);

  // 刊头分隔细线
  ctx.strokeStyle = isDark ? "rgba(255,255,255,0.14)" : "rgba(20,20,20,0.14)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, headerH - 28);
  ctx.lineTo(W - padX, headerH - 28);
  ctx.stroke();

  // 逐行绘制胶片条 / 接触印样
  for (let r = 0; r < rows; r++) {
    const stripY = headerH + r * (stripH + stripGap);

    if (isDark) {
      // 胶片暗房黑底带
      ctx.fillStyle = "#171719";
      drawRoundedRect(ctx, padX - 24, stripY, W - padX * 2 + 48, stripH, 10);
      ctx.fill();

      // 上下电影胶片齿孔
      const holeW = 24;
      const holeH = 16;
      const holePitch = 52;
      ctx.fillStyle = "#0a0a0b";
      for (let hx = padX; hx < W - padX - holeW; hx += holePitch) {
        drawRoundedRect(ctx, hx, stripY + 14, holeW, holeH, 4);
        ctx.fill();
        drawRoundedRect(ctx, hx, stripY + stripH - 14 - holeH, holeW, holeH, 4);
        ctx.fill();
      }

      // 胶片边码注记
      ctx.fillStyle = accent;
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.textAlign = "left";
      ctx.fillText(`SAFETY FILM  ${String(r + 1).padStart(2, "0")}`, padX, stripY + sprocketBand - 8);
    }

    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      if (idx >= items.length) break;
      const { photo, img } = items[idx];
      const fx = padX + c * (cellW + colGap);
      const fy = stripY + (isDark ? sprocketBand + 6 : 8);

      // 画面外框与本体
      ctx.save();
      ctx.beginPath();
      ctx.rect(fx, fy, cellW, cellH);
      ctx.clip();
      drawCoverImage(ctx, img, fx, fy, cellW, cellH);
      ctx.restore();

      ctx.strokeStyle = isDark ? "rgba(255,255,255,0.12)" : "rgba(20,20,20,0.12)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(fx + 0.75, fy + 0.75, cellW - 1.5, cellH - 1.5);

      // 帧号 + EXIF 注记
      const frameNo = `${String(idx + 1).padStart(2, "0")}A`;
      const metaY = fy + cellH + 26;
      ctx.textAlign = "left";
      ctx.fillStyle = accent;
      ctx.font = `600 17px "JetBrains Mono", monospace`;
      ctx.fillText(`▶ ${frameNo}`, fx, metaY);

      if (opts.showExif) {
        const specs = [photo.focal_length, photo.aperture, photo.shutter_speed, photo.iso ? `ISO ${photo.iso}` : ""]
          .map((s) => (s || "").trim())
          .filter(Boolean)
          .slice(0, 3)
          .join(" · ");
        if (specs) {
          ctx.textAlign = "right";
          ctx.fillStyle = muted;
          ctx.font = `400 16px "JetBrains Mono", monospace`;
          ctx.fillText(specs, fx + cellW, metaY);
        }
      }
    }
  }

  // 页脚印记
  const footY = totalH - 48;
  ctx.fillStyle = muted;
  ctx.font = `400 18px "JetBrains Mono", monospace`;
  ctx.textAlign = "left";
  const today = new Date();
  const stamp = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, "0")}.${String(today.getDate()).padStart(2, "0")}`;
  ctx.fillText(`CONTACT SHEET · ${stamp}`, padX, footY);
  ctx.textAlign = "right";
  ctx.fillText(`${opts.siteTitle || "HASSELNOT'S GALLERY"}`, W - padX, footY);
}

export default function ContactSheetButton({
  albumTitle,
  photos,
}: {
  albumTitle: string;
  photos: ContactSheetPhoto[];
}) {
  const { site_title } = useSiteConfig();
  const state = useOverlayState();
  const [style, setStyle] = useState<SheetStyle>("darkroom");
  const [cols, setCols] = useState<3 | 4>(3);
  const [showExif, setShowExif] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>(() =>
    photos.slice(0, 9).map((p) => p.id),
  );
  const [renderedKey, setRenderedKey] = useState("");
  const [exporting, setExporting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgCacheRef = useRef<Map<number, HTMLImageElement>>(new Map());

  const selectedPhotos = useMemo(() => {
    const idSet = new Set(selectedIds);
    return photos.filter((p) => idSet.has(p.id));
  }, [photos, selectedIds]);

  const renderKey = `${selectedIds.join(",")}|${style}|${cols}|${showExif}|${albumTitle}|${site_title}`;
  const rendering = state.isOpen && selectedPhotos.length > 0 && renderedKey !== renderKey;

  const togglePhoto = (id: number) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 12) return prev;
      return [...prev, id];
    });
  };

  useEffect(() => {
    if (!state.isOpen || selectedPhotos.length === 0) return;
    let cancelled = false;

    (async () => {
      const token = getToken() ?? undefined;
      const loaded: { photo: ContactSheetPhoto; img: HTMLImageElement }[] = [];
      for (const p of selectedPhotos) {
        let img = imgCacheRef.current.get(p.id) ?? null;
        if (!img) {
          img = await loadCanvasImage(getPhotoCanvasSourceUrl(p.id, token, true));
          if (img) imgCacheRef.current.set(p.id, img);
        }
        if (img) loaded.push({ photo: p, img });
      }
      if (cancelled || !canvasRef.current || loaded.length === 0) {
        if (!cancelled) setRenderedKey(renderKey);
        return;
      }
      renderContactSheet(canvasRef.current, loaded, {
        albumTitle,
        siteTitle: site_title,
        style,
        cols,
        showExif,
      });
      setRenderedKey(renderKey);
    })();

    return () => {
      cancelled = true;
    };
  }, [state.isOpen, selectedPhotos, renderKey, albumTitle, site_title, style, cols, showExif]);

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
        const safe = (albumTitle || "contact-sheet")
          .replace(/[\\/:*?"<>|]+/g, "-")
          .replace(/\s+/g, "_")
          .slice(0, 40);
        a.href = url;
        a.download = `${safe}-contact-sheet.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      },
      "image/png",
    );
  };

  if (photos.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={state.open}
        className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs text-primary transition-colors hover:border-primary/45 hover:bg-primary/[0.04] cursor-pointer"
      >
        <span aria-hidden className="material-symbols-outlined text-[15px]">grid_view</span>
        <span>接触印样</span>
      </button>

      <Modal.Backdrop isOpen={state.isOpen} onOpenChange={state.setOpen} variant="blur">
        <Modal.Container size="lg" scroll="inside">
          <Modal.Dialog className="max-w-4xl">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>暗房接触印样 · {albumTitle}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="space-y-4">
              {/* 控制条 */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-paper px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-border-subtle bg-surface p-0.5 text-xs">
                    {(
                      [
                        { id: "darkroom", label: "35mm 暗房" },
                        { id: "paper", label: "120 暖纸" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStyle(opt.id)}
                        className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                          style === opt.id
                            ? "bg-primary text-on-primary"
                            : "text-on-surface-variant hover:text-primary"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex rounded-lg border border-border-subtle bg-surface p-0.5 text-xs">
                    {([3, 4] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCols(c)}
                        className={`rounded-md px-2.5 py-1 font-mono transition-colors cursor-pointer ${
                          cols === c
                            ? "bg-primary text-white"
                            : "text-on-surface-variant hover:text-primary"
                        }`}
                      >
                        {c} 列
                      </button>
                    ))}
                  </div>
                </div>

                <Switch size="sm" isSelected={showExif} onChange={setShowExif}>
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                  <Switch.Content>
                    <span className="text-xs text-primary">EXIF 注记</span>
                  </Switch.Content>
                </Switch>
              </div>

              {/* 选片条（最多 12 张） */}
              {photos.length > 1 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-outline">
                    <span>选片（{selectedIds.length} / {Math.min(12, photos.length)}）</span>
                    <button
                      type="button"
                      onClick={() => setSelectedIds(photos.slice(0, Math.min(12, photos.length)).map((p) => p.id))}
                      className="text-primary hover:underline cursor-pointer"
                    >
                      前 {Math.min(12, photos.length)} 张
                    </button>
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {photos.map((p) => {
                      const idx = selectedIds.indexOf(p.id);
                      const active = idx >= 0;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePhoto(p.id)}
                          className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                            active
                              ? "border-primary ring-2 ring-primary/60"
                              : "border-border-subtle opacity-45 hover:opacity-80"
                          }`}
                        >
                          <img
                            src={resolvePhotoUrl(p, true)}
                            alt={p.title}
                            className="h-full w-full object-cover"
                          />
                          {active && (
                            <span className="absolute right-0.5 top-0.5 rounded bg-primary px-1 font-mono text-[9px] leading-tight text-white">
                              {idx + 1}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 高清印样画布预览 */}
              <div className="relative flex min-h-[260px] items-center justify-center overflow-hidden rounded-xl border border-border-subtle bg-[#1a1a1c]/5 p-3">
                <canvas
                  ref={canvasRef}
                  className="max-h-[52vh] w-auto max-w-full rounded-lg shadow-lg"
                />
                {rendering && (
                  <div className="absolute inset-0 flex items-center justify-center bg-surface/65 backdrop-blur-[2px]">
                    <Spinner size="sm" />
                  </div>
                )}
              </div>
            </Modal.Body>
            <Modal.Footer className="flex items-center justify-end gap-2">
              <Button variant="secondary" onPress={state.close}>
                关闭
              </Button>
              <Button
                variant="primary"
                isPending={exporting}
                isDisabled={rendering || exporting || selectedPhotos.length === 0}
                onPress={handleDownload}
              >
                <span aria-hidden className="material-symbols-outlined text-[16px]">download</span>
                导出高清 PNG
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}
