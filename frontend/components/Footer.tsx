"use client";

import Link from "next/link";
import { useSiteConfig } from "@/lib/site-config";

const NAV_LINKS = [
  { href: "/", label: "首页" },
  { href: "/gallery", label: "图库" },
  { href: "/albums", label: "相册" },
  { href: "/blog", label: "笔记" },
  { href: "/map", label: "足迹" },
  { href: "/equipment", label: "器材" },
  { href: "/year", label: "年鉴" },
];

const SERIF = { fontFamily: "'Noto Serif SC', serif", fontWeight: 500 };

/** {year} 占位符替换为当前年份；模板里没写占位符就原样显示 */
const formatCopyright = (tpl: string, year: number) => tpl.replace(/\{year\}/g, String(year));

export default function Footer() {
  const {
    site_tagline,
    footer_title,
    footer_copyright,
    social_github,
    social_instagram,
    social_email,
  } = useSiteConfig();

  const socialLinks = [
    social_github ? { label: "GitHub", href: social_github, external: true } : null,
    social_instagram ? { label: "Instagram", href: social_instagram, external: true } : null,
    social_email
      ? {
          label: social_email.replace(/^mailto:/i, ""),
          href: social_email.startsWith("mailto:") ? social_email : `mailto:${social_email}`,
          external: false,
        }
      : null,
  ].filter((x): x is { label: string; href: string; external: boolean } => x !== null);

  return (
    <footer className="w-full border-t border-border-subtle bg-surface-paper/92 backdrop-blur-xl">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-5 py-10 md:grid-cols-4 md:gap-gutter md:px-14 md:py-16">
        <div className="md:col-span-2 flex flex-col gap-3">
          <span
            className="text-xs font-medium tracking-[0.2em] text-primary uppercase"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {footer_title}
          </span>
          <p
            className="max-w-sm text-[13px] leading-6 text-on-surface-variant max-md:line-clamp-3"
            style={{ fontFamily: "var(--font-display)", whiteSpace: "pre-line" }}
          >
            {site_tagline.replace(/\\n/g, "\n")}
          </p>
          {socialLinks.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              {socialLinks.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noopener noreferrer" : undefined}
                  className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface/80 px-3 py-1 text-[11px] text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {item.label}
                  {item.external && (
                    <span aria-hidden className="material-symbols-outlined text-[12px] opacity-65">
                      arrow_outward
                    </span>
                  )}
                </a>
              ))}
            </div>
          )}
          <span className="mt-1 text-[11px] font-mono tracking-wider text-outline">
            {formatCopyright(footer_copyright, new Date().getFullYear())}
          </span>
        </div>

        {/* 移动端双列清晰分栏，标题居上、触控区域舒适，桌面端展开为 2 个独立网格列 */}
        <div className="grid grid-cols-2 gap-6 border-t border-border-subtle/70 pt-6 md:contents">
          <div className="flex flex-col gap-1.5 md:gap-2.5">
            <span
              className="mb-1 text-xs uppercase tracking-[0.18em] text-outline"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Navigation
            </span>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 md:flex md:flex-col md:gap-2.5">
              {NAV_LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="inline-flex min-h-9 items-center text-[13px] text-on-surface-variant transition-colors hover:text-primary md:min-h-0"
                  style={SERIF}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5 md:gap-2.5">
            <span
              className="mb-1 text-xs uppercase tracking-[0.18em] text-outline"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Manage
            </span>
            <Link
              href="/login"
              className="inline-flex min-h-9 items-center text-[13px] text-on-surface-variant transition-colors hover:text-primary md:min-h-0"
              style={SERIF}
            >
              管理登录
            </Link>
            <Link
              href="/search"
              className="inline-flex min-h-9 items-center text-[13px] text-on-surface-variant transition-colors hover:text-primary md:min-h-0"
              style={SERIF}
            >
              全站搜索
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
