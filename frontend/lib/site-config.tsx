"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/api-server";

export type SiteConfig = Pick<
  SiteSettings,
  | "site_title"
  | "site_name"
  | "footer_title"
  | "footer_copyright"
  | "site_tagline"
  | "allow_comments"
  | "show_download_button"
  | "show_frame_button"
  | "show_scroll_progress"
  | "scroll_progress_color"
  | "site_theme_mode"
  | "show_theme_toggle"
  | "social_github"
  | "social_instagram"
  | "social_email"
>;

const SiteConfigContext = createContext<SiteConfig>(DEFAULT_SETTINGS);

/** 空串/纯空白一律回退默认值，避免后台清空字段后前台留白 */
const textOr = (v: string | undefined, fallback: string) => (v && v.trim() !== "" ? v : fallback);

export function SiteConfigProvider({
  value,
  children,
}: {
  value: Partial<SiteConfig>;
  children: ReactNode;
}) {
  const config: SiteConfig = {
    site_title: textOr(value.site_title, DEFAULT_SETTINGS.site_title),
    site_name: textOr(value.site_name, DEFAULT_SETTINGS.site_name),
    footer_title: textOr(value.footer_title, DEFAULT_SETTINGS.footer_title),
    footer_copyright: textOr(value.footer_copyright, DEFAULT_SETTINGS.footer_copyright),
    site_tagline: textOr(value.site_tagline, DEFAULT_SETTINGS.site_tagline),
    allow_comments: value.allow_comments ?? DEFAULT_SETTINGS.allow_comments,
    show_download_button: value.show_download_button ?? DEFAULT_SETTINGS.show_download_button,
    show_frame_button: value.show_frame_button ?? DEFAULT_SETTINGS.show_frame_button,
    show_scroll_progress: value.show_scroll_progress ?? DEFAULT_SETTINGS.show_scroll_progress,
    scroll_progress_color: textOr(value.scroll_progress_color, DEFAULT_SETTINGS.scroll_progress_color),
    site_theme_mode: textOr(value.site_theme_mode, DEFAULT_SETTINGS.site_theme_mode),
    show_theme_toggle: value.show_theme_toggle ?? DEFAULT_SETTINGS.show_theme_toggle,
    social_github: (value.social_github || "").trim(),
    social_instagram: (value.social_instagram || "").trim(),
    social_email: (value.social_email || "").trim(),
  };
  return <SiteConfigContext.Provider value={config}>{children}</SiteConfigContext.Provider>;
}

export function useSiteConfig(): SiteConfig {
  return useContext(SiteConfigContext);
}
