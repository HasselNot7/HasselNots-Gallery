"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Modal, Spinner, Switch, useOverlayState } from "@heroui/react";
import { getPhotoCanvasSourceUrl, getToken } from "@/lib/api";
import { useSiteConfig } from "@/lib/site-config";

export interface FramePhoto {
  id: number;
  title: string;
  camera_model?: string;
  camera_make?: string;
  lens_model?: string;
  focal_length?: string;
  aperture?: string;
  shutter_speed?: string;
  iso?: string;
  shoot_time?: string | null;
  location_name?: string;
}

type FrameStyle = "gallery" | "noir" | "editorial";
type FrameMargin = "standard" | "wide";

const STYLES: { id: FrameStyle; label: string }[] = [
  { id: "gallery", label: "画廊白边" },
  { id: "noir", label: "暗房黑框" },
  { id: "editorial", label: "刊物底栏" },
];

function isRawCameraTitle(t: string): boolean {
  const s = t.trim();
  return !s || (!/[\s\u3400-\u9fff]/.test(s) && /\d{4}/.test(s));
}

function formatFrameDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}.${m}.${day}`;
}

function formatCameraHeading(make?: string, model?: string): string {
  const m = (make || "").trim();
  const md = (model || "").trim();
  if (!m) return md;
  if (!md) return m;
  if (md.toLowerCase().startsWith(m.toLowerCase())) return md;
  return `${m} ${md}`;
}

function sanitizeFileName(name: string, id: number): string {
  const cleaned = (name || "")
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "_")
    .slice(0, 48);
  return `${cleaned || `photo-${id}`}-frame.png`;
}

function drawFrameCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  photo: FramePhoto,
  opts: {
    style: FrameStyle;
    margin: FrameMargin;
    showTitle: boolean;
    showLens: boolean;
    showMeta: boolean;
    showBrand: boolean;
    siteTitle: string;
  },
) {
  const maxLongEdge = 2000;
  const natW = img.naturalWidth || 1600;
  const natH = img.naturalHeight || 1200;
  const scale = Math.min(1, maxLongEdge / Math.max(natW, natH));
  const imgW = Math.round(natW * scale);
  const imgH = Math.round(natH * scale);
  const unit = Math.max(Math.min(imgW, imgH), 720);

  const isDark = opts.style === "noir";
  const isEditorial = opts.style === "editorial";

  const padRatio = isEditorial
    ? opts.margin === "wide"
      ? 0.045
      : 0.025
    : opts.margin === "wide"
      ? 0.085
      : 0.055;
  const padX = Math.round(unit * padRatio);
  const padTop = padX;
  const footerH = Math.round(unit * (isEditorial ? 0.165 : 0.195));

  const totalW = imgW + padX * 2;
  const totalH = imgH + padTop + footerH;

  canvas.width = totalW;
  canvas.height = totalH;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // 背景底衬
  ctx.fillStyle = isDark ? "#141414" : "#ffffff";
  ctx.fillRect(0, 0, totalW, totalH);

  // 照片本体
  ctx.drawImage(img, padX, padTop, imgW, imgH);

  // 极细照片内框线，防止浅色画面融进白边
  ctx.strokeStyle = isDark ? "rgba(255,255,255,0.14)" : "rgba(20,20,20,0.09)";
  ctx.lineWidth = Math.max(1, Math.round(unit * 0.0012));
  ctx.strokeRect(padX + 0.5, padTop + 0.5, imgW - 1, imgH - 1);

  const fgPrimary = isDark ? "#f4f4f4" : "#141414";
  const fgMuted = isDark ? "rgba(244,244,244,0.62)" : "rgba(20,20,20,0.56)";
  const fgSubtle = isDark ? "rgba(244,244,244,0.36)" : "rgba(20,20,20,0.35)";
  const dividerColor = isDark ? "rgba(255,255,255,0.16)" : "rgba(20,20,20,0.14)";
  const accentColor = "#d3542e";

  const monoFont = '"JetBrains Mono", "Noto Serif SC", ui-monospace, monospace';
  const serifFont = '"Noto Serif SC", Georgia, serif';

  const cameraText = formatCameraHeading(photo.camera_make, photo.camera_model);
  const lensText = opts.showLens ? (photo.lens_model || "").trim() : "";
  const titleText = opts.showTitle && !isRawCameraTitle(photo.title) ? photo.title.trim() : "";
  const specs = [
    photo.focal_length,
    photo.aperture,
    photo.shutter_speed,
    photo.iso ? `ISO ${photo.iso}` : "",
  ]
    .filter(Boolean)
    .join("  ·  ");

  const metaParts = opts.showMeta
    ? [photo.location_name?.trim(), formatFrameDate(photo.shoot_time)].filter(Boolean)
    : [];
  const metaText = metaParts.join("  //  ");

  const footerTop = padTop + imgH;
  const centerY = footerTop + footerH / 2;

  ctx.textBaseline = "middle";

  if (isEditorial) {
    // 刊物底栏：左列机型/镜头/标题，右列参数/地点日期，中间留白
    const leftX = padX;
    const rightX = padX + imgW;
    const titleSize = Math.round(unit * 0.028);
    const subSize = Math.round(unit * 0.0175);
    const specSize = Math.round(unit * 0.022);
    const tinySize = Math.round(unit * 0.0155);

    // 左侧
    ctx.textAlign = "left";
    const leftPrimary = titleText || cameraText || opts.siteTitle;
    const leftSecondary = titleText
      ? [cameraText, lensText].filter(Boolean).join("  ·  ")
      : lensText || (opts.showBrand ? opts.siteTitle : "");

    if (leftSecondary) {
      ctx.font = `600 ${titleSize}px ${titleText ? serifFont : monoFont}`;
      ctx.fillStyle = fgPrimary;
      ctx.fillText(leftPrimary, leftX, centerY - footerH * 0.14, imgW * 0.54);

      ctx.font = `400 ${subSize}px ${monoFont}`;
      ctx.fillStyle = fgMuted;
      ctx.fillText(leftSecondary, leftX, centerY + footerH * 0.16, imgW * 0.54);
    } else {
      ctx.font = `600 ${titleSize}px ${titleText ? serifFont : monoFont}`;
      ctx.fillStyle = fgPrimary;
      ctx.fillText(leftPrimary, leftX, centerY, imgW * 0.54);
    }

    // 右侧
    ctx.textAlign = "right";
    const rightPrimary = specs || cameraText;
    const rightSecondary = [metaText, opts.showBrand && titleText ? opts.siteTitle.toUpperCase() : ""]
      .filter(Boolean)
      .join("  ·  ");

    if (rightPrimary && rightSecondary) {
      ctx.font = `600 ${specSize}px ${monoFont}`;
      ctx.fillStyle = fgPrimary;
      ctx.fillText(rightPrimary, rightX, centerY - footerH * 0.14, imgW * 0.44);

      ctx.font = `400 ${tinySize}px ${monoFont}`;
      ctx.fillStyle = fgMuted;
      ctx.fillText(rightSecondary, rightX, centerY + footerH * 0.16, imgW * 0.44);
    } else if (rightPrimary || rightSecondary) {
      ctx.font = `600 ${specSize}px ${monoFont}`;
      ctx.fillStyle = fgPrimary;
      ctx.fillText(rightPrimary || rightSecondary, rightX, centerY, imgW * 0.44);
    }

    // 极细装饰线
    ctx.fillStyle = accentColor;
    const barW = Math.max(18, Math.round(unit * 0.024));
    const barH = Math.max(2, Math.round(unit * 0.0025));
    ctx.fillRect(leftX, footerTop + Math.round(footerH * 0.14), barW, barH);
  } else {
    // 画廊白边 & 暗房黑框：居中对称排布
    const cx = totalW / 2;
    const headingSize = Math.round(unit * 0.029);
    const specSize = Math.round(unit * 0.019);
    const metaSize = Math.round(unit * 0.0155);

    ctx.textAlign = "center";

    // 主行（优先标题，否则机身型号）
    const primaryLine = titleText || cameraText || opts.siteTitle;
    const secondaryLine = [
      titleText ? cameraText : "",
      lensText,
      specs,
    ]
      .filter(Boolean)
      .join("  ·  ");
    const tertiaryParts = [
      metaText,
      opts.showBrand ? opts.siteTitle.toUpperCase() : "",
    ].filter(Boolean);
    const tertiaryLine = tertiaryParts.join("  ·  ");

    const lines = [
      primaryLine ? { text: primaryLine, font: `600 ${headingSize}px ${titleText ? serifFont : monoFont}`, color: fgPrimary } : null,
      secondaryLine ? { text: secondaryLine, font: `400 ${specSize}px ${monoFont}`, color: fgMuted } : null,
      tertiaryLine ? { text: tertiaryLine, font: `400 ${metaSize}px ${monoFont}`, color: fgSubtle } : null,
    ].filter((l): l is { text: string; font: string; color: string } => l !== null);

    // 暗房黑框在文字上方点一枚 Ember 橙红小短线
    if (isDark) {
      const ruleW = Math.max(20, Math.round(unit * 0.028));
      const ruleH = Math.max(2, Math.round(unit * 0.0025));
      ctx.fillStyle = accentColor;
      ctx.fillRect(cx - ruleW / 2, footerTop + Math.round(footerH * 0.16), ruleW, ruleH);
    } else {
      ctx.fillStyle = dividerColor;
      const ruleW = Math.max(24, Math.round(unit * 0.032));
      ctx.fillRect(cx - ruleW / 2, footerTop + Math.round(footerH * 0.16), ruleW, 1);
    }

    const lineGap = Math.round(footerH * 0.22);
    const startY = centerY + Math.round(footerH * 0.05) - ((lines.length - 1) * lineGap) / 2;
    lines.forEach((line, idx) => {
      ctx.font = line.font;
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, cx, startY + idx * lineGap, imgW * 0.94);
    });
  }
}

export default function PhotoFrameModal({
  photo,
  isOpen,
  onClose,
}: {
  photo: FramePhoto;
  isOpen: boolean;
  onClose: () => void;
}) {
  const { site_title } = useSiteConfig();
  const state = useOverlayState({
    isOpen,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [imageReady, setImageReady] = useState(0);

  const [style, setStyle] = useState<FrameStyle>("gallery");
  const [margin, setMargin] = useState<FrameMargin>("standard");
  const [showTitle, setShowTitle] = useState(() => !isRawCameraTitle(photo.title));
  const [showLens, setShowLens] = useState(true);
  const [showMeta, setShowMeta] = useState(true);
  const [showBrand, setShowBrand] = useState(true);
  const [exporting, setExporting] = useState(false);

  // 打开弹窗时按需拉取同源原图字节流，规避 R2 跨域导致的 Canvas 污染
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    let objectUrl = "";

    const load = async () => {
      setLoading(true);
      setError("");
      imgRef.current = null;
      try {
        const token = getToken() ?? undefined;
        const res = await fetch(getPhotoCanvasSourceUrl(photo.id, token));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.decoding = "async";
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error("图片解码失败"));
          img.src = objectUrl;
        });
        if (document.fonts?.ready) {
          await document.fonts.ready.catch(() => {});
        }
        if (cancelled) return;
        imgRef.current = img;
        setImageReady((v) => v + 1);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "图片加载失败");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isOpen, photo.id]);

  // 参数或图片就绪后重绘 Canvas
  useEffect(() => {
    if (!isOpen || !imgRef.current || !canvasRef.current) return;
    drawFrameCanvas(canvasRef.current, imgRef.current, photo, {
      style,
      margin,
      showTitle,
      showLens,
      showMeta,
      showBrand,
      siteTitle: site_title,
    });
  }, [isOpen, imageReady, photo, style, margin, showTitle, showLens, showMeta, showBrand, site_title]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imgRef.current) return;
    setExporting(true);
    canvas.toBlob(
      (blob) => {
        setExporting(false);
        if (!blob) {
          setError("导出失败，请重试");
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = sanitizeFileName(photo.title, photo.id);
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      "image/png",
    );
  };

  if (!isOpen) return null;

  return (
    <Modal.Backdrop isOpen={state.isOpen} onOpenChange={state.setOpen} variant="blur">
      <Modal.Container size="lg">
        <Modal.Dialog
          className="flex max-h-[92dvh] max-w-4xl flex-col overflow-hidden border border-border-subtle bg-surface p-0"
          onClick={(e) => e.stopPropagation()}
        >
          <Modal.Header className="flex shrink-0 items-center justify-between border-b border-border-subtle px-4 py-3.5 md:px-5 md:py-4">
            <div className="flex items-center gap-2 min-w-0">
              <span aria-hidden="true" className="material-symbols-outlined text-[18px] text-primary">
                filter_frames
              </span>
              <Modal.Heading className="text-label-caps text-primary tracking-widest uppercase">
                EXIF 展框导出
              </Modal.Heading>
            </div>
            <Modal.CloseTrigger />
          </Modal.Header>

          <Modal.Body className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto overscroll-contain p-4 md:grid-cols-12 md:gap-5 md:p-5">
            {/* 左侧实时预览画布 */}
            <div className="md:col-span-8 flex min-h-[200px] items-center justify-center rounded-xl border border-border-subtle bg-surface-container-low p-3 md:min-h-[300px] md:p-4">
              {loading && (
                <div className="flex flex-col items-center gap-3 text-outline">
                  <Spinner size="md" />
                  <span className="text-metadata-sm font-mono">正在读取原图并渲染展框...</span>
                </div>
              )}
              {!loading && error && (
                <div className="text-center text-metadata-sm text-danger">
                  <p>无法生成展框：{error}</p>
                </div>
              )}
              <canvas
                ref={canvasRef}
                className={`max-h-[34vh] md:max-h-[56vh] w-auto max-w-full rounded shadow-[0_12px_36px_rgba(0,0,0,0.20)] ${
                  loading || error || !imageReady ? "hidden" : "block"
                }`}
              />
            </div>

            {/* 右侧版式与开关控制 */}
            <div className="md:col-span-4 flex flex-col justify-between gap-4 md:gap-5">
              <div className="flex flex-col gap-4 md:gap-5">
                <div>
                  <span className="mb-2 block text-[10px] font-mono uppercase tracking-widest text-outline">
                    展框风格
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {STYLES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setStyle(s.id)}
                        className={`rounded-lg border px-2 py-2 text-metadata-sm transition-colors cursor-pointer ${
                          style === s.id
                            ? "border-primary bg-primary text-white"
                            : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-2 block text-[10px] font-mono uppercase tracking-widest text-outline">
                    留白比例
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: "standard", label: "标准" },
                        { id: "wide", label: "宽裕" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMargin(m.id)}
                        className={`rounded-lg border px-2 py-1.5 text-metadata-sm transition-colors cursor-pointer ${
                          margin === m.id
                            ? "border-primary bg-primary/10 font-medium text-primary"
                            : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-border-subtle bg-surface-container-low p-3.5 md:grid-cols-1">
                  <span className="col-span-2 md:col-span-1 text-[10px] font-mono uppercase tracking-widest text-outline">
                    显示信息
                  </span>
                  <Switch isSelected={showTitle} onChange={setShowTitle} size="sm">
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                    <Switch.Content>
                      <span className="text-metadata-sm text-on-surface">作品标题</span>
                    </Switch.Content>
                  </Switch>
                  <Switch isSelected={showLens} onChange={setShowLens} size="sm">
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                    <Switch.Content>
                      <span className="text-metadata-sm text-on-surface">镜头型号</span>
                    </Switch.Content>
                  </Switch>
                  <Switch isSelected={showMeta} onChange={setShowMeta} size="sm">
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                    <Switch.Content>
                      <span className="text-metadata-sm text-on-surface">地点与日期</span>
                    </Switch.Content>
                  </Switch>
                  <Switch isSelected={showBrand} onChange={setShowBrand} size="sm">
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                    <Switch.Content>
                      <span className="text-metadata-sm text-on-surface">站点署名</span>
                    </Switch.Content>
                  </Switch>
                </div>
              </div>

              <div className="sticky bottom-0 -mx-4 border-t border-border-subtle/70 bg-surface/95 px-4 pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-sm md:static md:m-0 md:border-0 md:bg-transparent md:p-0">
                <Button
                  variant="primary"
                  fullWidth
                  isDisabled={loading || !!error || !imageReady || exporting}
                  onPress={handleDownload}
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
                    download
                  </span>
                  {exporting ? "正在导出..." : "导出 PNG"}
                </Button>
              </div>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
