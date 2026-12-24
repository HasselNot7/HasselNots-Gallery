"use client";

import { useEffect, useState, type CSSProperties, type MouseEventHandler } from "react";

/**
 * 渐进式高清图组件：
 * 首帧立刻展示已缓存的缩略图（0ms 出图、零布局抖动），后台异步下载并解码原图后无缝无闪烁切换为高清原图。
 */
export default function ProgressivePhoto({
  thumbSrc,
  fullSrc,
  alt,
  className = "",
  style,
  onClick,
  priority = true,
}: {
  thumbSrc?: string | null;
  fullSrc: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  onClick?: MouseEventHandler<HTMLImageElement>;
  priority?: boolean;
}) {
  const initial = thumbSrc && thumbSrc !== fullSrc ? thumbSrc : fullSrc;
  const [src, setSrc] = useState(initial);

  useEffect(() => {
    if (!thumbSrc || thumbSrc === fullSrc) {
      return;
    }
    let cancelled = false;
    const img = new window.Image();
    img.decoding = "async";
    img.src = fullSrc;

    const finish = () => {
      if (!cancelled) setSrc(fullSrc);
    };

    if (typeof img.decode === "function") {
      img.decode().then(finish).catch(() => {
        if (!cancelled && img.complete && img.naturalWidth > 0) finish();
      });
    } else {
      img.onload = finish;
    }

    return () => {
      cancelled = true;
    };
  }, [thumbSrc, fullSrc]);

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      onClick={onClick}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
    />
  );
}
