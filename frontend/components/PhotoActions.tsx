"use client";

import { useState } from "react";
import type { ComponentProps, ReactElement } from "react";
import { Button, Tooltip } from "@heroui/react";
import PhotoFrameModal, { type FramePhoto } from "@/components/PhotoFrameModal";
import { useSiteConfig } from "@/lib/site-config";

function Glyph({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="material-symbols-outlined" style={{ fontSize: 16 }}>
      {name}
    </span>
  );
}

/**
 * 图标钮的悬停提示。用 render 把触发属性直接交给 <a>/<Button> 本身：
 * Tooltip.Trigger 默认会再包一层 div[role=button][tabindex=0]，多出一个 tab 停靠点。
 */
function Tip({
  label,
  render,
}: {
  label: string;
  // Trigger 的泛型只按它默认的 div 推断，回传的交互属性与宿主标签无关，故在调用处各自收窄
  render: (props: ComponentProps<"div">) => ReactElement;
}) {
  return (
    <Tooltip delay={400}>
      <Tooltip.Trigger render={render} />
      <Tooltip.Content placement="top" showArrow>
        <Tooltip.Arrow />
        <p>{label}</p>
      </Tooltip.Content>
    </Tooltip>
  );
}

export default function PhotoActions({
  exifText,
  href,
  photo,
}: {
  exifText: string;
  href: string;
  photo: FramePhoto;
}) {
  const { show_download_button, show_frame_button } = useSiteConfig();
  const allowDownload = show_download_button !== "false";
  const allowFrame = show_frame_button !== "false";
  const [note, setNote] = useState("");
  const [frameOpen, setFrameOpen] = useState(false);
  const copyExif = async () => {
    let ok = true;
    try {
      await navigator.clipboard.writeText(exifText);
    } catch {
      ok = false;
    }
    setNote(ok ? "EXIF 已复制" : "复制失败");
    setTimeout(() => setNote(""), 1800);
  };
  return (
    <div className="relative flex shrink-0 items-center">
      <div className="flex items-center gap-1.5">
        {allowFrame && (
          <Tip
            label="生成 EXIF 展框"
            render={(props) => (
              <Button
                {...(props as unknown as ComponentProps<typeof Button>)}
                aria-label="生成 EXIF 展框"
                isIconOnly
                onPress={() => setFrameOpen(true)}
                size="sm"
                variant="outline"
              >
                <Glyph name="filter_frames" />
              </Button>
            )}
          />
        )}
        {allowDownload && (
          <Tip
            label="查看原图"
            render={(props) => (
              // HeroUI 的 Button 明确不接受 href，链接只能套它的 BEM 类复刻同款圆钮
              <a
                {...(props as ComponentProps<"a">)}
                aria-label="查看原图"
                className="button button--icon-only button--outline button--sm no-underline"
                href={href}
                rel="noopener noreferrer"
                target="_blank"
              >
                <Glyph name="download" />
              </a>
            )}
          />
        )}
        <Tip
          label="复制 EXIF"
          render={(props) => (
            <Button
              {...(props as unknown as ComponentProps<typeof Button>)}
              aria-label="复制 EXIF"
              isIconOnly
              onPress={copyExif}
              size="sm"
              variant="outline"
            >
              <Glyph name="content_copy" />
            </Button>
          )}
        />
      </div>
      {note && (
        <span
          aria-live="polite"
          className="pointer-events-none absolute -bottom-5 right-0 whitespace-nowrap text-[10px] text-primary"
        >
          {note}
        </span>
      )}
      <PhotoFrameModal photo={photo} isOpen={frameOpen} onClose={() => setFrameOpen(false)} />
    </div>
  );
}
