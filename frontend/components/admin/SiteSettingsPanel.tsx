"use client";

import { useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Button, Card, Input, Label, Slider, Switch, TextArea, TextField } from "@heroui/react";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/api-server";

type SectionFilter = "all" | "identity" | "hero" | "shader" | "water" | "features";

const SECTION_TABS: { id: SectionFilter; label: string; icon: string }[] = [
  { id: "all", label: "全部", icon: "grid_view" },
  { id: "identity", label: "品牌与页脚", icon: "badge" },
  { id: "hero", label: "首页 Hero", icon: "view_carousel" },
  { id: "shader", label: "光斑着色器", icon: "gradient" },
  { id: "water", label: "水波背景", icon: "water" },
  { id: "features", label: "功能开关", icon: "tune" },
];

const HERO_ICON_PRESETS = [
  { id: "photo_camera", label: "相机" },
  { id: "camera", label: "光圈" },
  { id: "center_focus_strong", label: "对焦" },
  { id: "shutter_speed", label: "快门" },
  { id: "filter_vintage", label: "胶片" },
  { id: "flare", label: "光晕" },
  { id: "landscape", label: "风光" },
  { id: "auto_awesome", label: "星芒" },
];

const WATER_PRESETS: { name: string; ink1: string; ink2: string; inkTop: string; strength: string }[] = [
  { name: "徽墨深灰", ink1: "#171717", ink2: "#0a0a0a", inkTop: "0.15", strength: "1.0" },
  { name: "青黛松烟", ink1: "#1c2a30", ink2: "#0f171b", inkTop: "0.12", strength: "0.9" },
  { name: "赭石暖茶", ink1: "#3b2c22", ink2: "#1f1610", inkTop: "0.10", strength: "0.85" },
  { name: "暮蓝静水", ink1: "#182436", ink2: "#0c121c", inkTop: "0.14", strength: "1.1" },
];

const PROGRESS_COLOR_PRESETS = [
  { name: "橙红", hex: "#d3542e" },
  { name: "墨黑", hex: "#141414" },
  { name: "藏青", hex: "#2f6b8a" },
  { name: "琥珀", hex: "#b8860b" },
  { name: "翠绿", hex: "#2e7d5b" },
  { name: "银灰", hex: "#737373" },
];

const BG_PRESETS: { name: string; colors: Partial<SiteSettings> }[] = [
  {
    name: "Monochrome · Ember",
    colors: { bg_color1: "#141414", bg_color2: "#141414", bg_color3: "#2b2b2b", bg_color4: "#262626", bg_color5: "#3a3a3a", bg_color6: "#1c1c1c", bg_base: "#141414" },
  },
  {
    name: "Charcoal · Paper",
    colors: { bg_color1: "#f5f5f5", bg_color2: "#e8e8e8", bg_color3: "#d4d4d4", bg_color4: "#ffffff", bg_color5: "#c9c9c9", bg_color6: "#efefef", bg_base: "#f2f2f2" },
  },
  {
    name: "Ink Wash",
    colors: { bg_color1: "#1a1a1a", bg_color2: "#0d0d0d", bg_color3: "#2e2e2e", bg_color4: "#4a4a4a", bg_color5: "#1f1f1f", bg_color6: "#333333", bg_base: "#111111" },
  },
  {
    name: "Graphite",
    colors: { bg_color1: "#262626", bg_color2: "#171717", bg_color3: "#3f3f3f", bg_color4: "#2b2b2b", bg_color5: "#4d4d4d", bg_color6: "#1a1a1a", bg_base: "#202020" },
  },
  {
    name: "Porcelain",
    colors: { bg_color1: "#fafafa", bg_color2: "#f0f0f0", bg_color3: "#e0e0e0", bg_color4: "#d9d9d9", bg_color5: "#ececec", bg_color6: "#f7f7f7", bg_base: "#f5f5f5" },
  },
  {
    name: "Carbon",
    colors: { bg_color1: "#0d0d0d", bg_color2: "#1f1f1f", bg_color3: "#262626", bg_color4: "#000000", bg_color5: "#2b2b2b", bg_color6: "#141414", bg_base: "#0a0a0a" },
  },
  {
    name: "Orange · Navy",
    colors: { bg_color1: "#F15A22", bg_color2: "#0a0e27", bg_color3: "#F15A22", bg_color4: "#0a0e27", bg_color5: "#F15A22", bg_color6: "#0a0e27", bg_base: "#0a0e27", hero_gradient_size: "0.45", hero_gradient_count: "12.0", hero_speed: "1.5", hero_color1_weight: "0.5", hero_color2_weight: "1.8" },
  },
  {
    name: "Coral · Turquoise",
    colors: { bg_color1: "#FF6C50", bg_color2: "#40E0D0", bg_color3: "#FF6C50", bg_color4: "#40E0D0", bg_color5: "#FF6C50", bg_color6: "#40E0D0", bg_base: "#0a0e27", hero_gradient_size: "1.0", hero_gradient_count: "6.0", hero_speed: "1.2", hero_color1_weight: "1.0", hero_color2_weight: "1.0" },
  },
  {
    name: "Coral · Teal · Beige",
    colors: { bg_color1: "#F26633", bg_color2: "#2D6B6D", bg_color3: "#D1AF9C", bg_color4: "#F26633", bg_color5: "#2D6B6D", bg_color6: "#D1AF9C", bg_base: "#2D6B6D", hero_gradient_size: "1.0", hero_gradient_count: "6.0", hero_speed: "1.2", hero_color1_weight: "1.0", hero_color2_weight: "1.0" },
  },
  {
    name: "Orange · Dark Teal",
    colors: { bg_color1: "#F15A22", bg_color2: "#004238", bg_color3: "#F15A22", bg_color4: "#000000", bg_color5: "#F15A22", bg_color6: "#000000", bg_base: "#004238", hero_gradient_size: "0.45", hero_gradient_count: "12.0", hero_speed: "1.5", hero_color1_weight: "0.5", hero_color2_weight: "1.8" },
  },
];

function isDarkHex(hex?: string): boolean {
  if (!hex) return true;
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  if (!m) return true;
  const r = parseInt(m[1], 16) / 255;
  const g = parseInt(m[2], 16) / 255;
  const b = parseInt(m[3], 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.45;
}

function ParamSlider({
  label,
  min,
  max,
  step,
  value,
  displayValue,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: string;
  displayValue?: string;
  onChange: (v: string) => void;
}) {
  const num = parseFloat(value);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs text-on-surface-variant">{label}</Label>
        <span className="rounded-md bg-surface-container-low px-2 py-0.5 text-[11px] font-mono tabular-nums text-primary">
          {displayValue ?? value}
        </span>
      </div>
      <Slider
        minValue={min}
        maxValue={max}
        step={step}
        value={Number.isNaN(num) ? min : num}
        onChange={(v) => onChange(String(Array.isArray(v) ? v[0] : v))}
      >
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>
    </div>
  );
}

function ModuleHeader({
  index,
  title,
  action,
}: {
  index: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle/80 pb-3.5">
      <div className="flex items-baseline gap-2.5">
        <span
          className="text-[11px] tracking-[0.16em] text-outline tabular-nums"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {index}
        </span>
        <h3
          className="text-[17px] text-primary"
          style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
        >
          {title}
        </h3>
      </div>
      {action}
    </div>
  );
}

export default function SiteSettingsPanel({
  settings,
  savedSettings,
  saving,
  iconUploading,
  onChange,
  onSave,
  onRevert,
  onIconUpload,
  onIconDelete,
}: {
  settings: SiteSettings;
  savedSettings: SiteSettings;
  saving: boolean;
  iconUploading: boolean;
  onChange: (next: SiteSettings) => void;
  onSave: () => void;
  onRevert: () => void;
  onIconUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onIconDelete: () => void;
}) {
  const [section, setSection] = useState<SectionFilter>("all");
  const iconInputRef = useRef<HTMLInputElement>(null);

  const patch = (partial: Partial<SiteSettings>) => onChange({ ...settings, ...partial });
  const setToggle = (key: keyof SiteSettings, on: boolean) => patch({ [key]: on ? "true" : "false" });

  const changedCount = useMemo(() => {
    let n = 0;
    (Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[]).forEach((k) => {
      if ((settings[k] ?? "") !== (savedSettings[k] ?? "")) n += 1;
    });
    return n;
  }, [settings, savedSettings]);

  const show = (id: Exclude<SectionFilter, "all">) => section === "all" || section === id;
  const shaderEnabled = settings.show_hero_shader !== "false";
  const waterEnabled = settings.show_water_ripple !== "false";
  const heroDark = shaderEnabled && isDarkHex(settings.bg_base);

  const yearNow = new Date().getFullYear();
  const renderedCopyright = (settings.footer_copyright || DEFAULT_SETTINGS.footer_copyright).replace(
    /\{year\}/g,
    String(yearNow),
  );
  const autoplaySec = Number.parseInt(settings.hero_autoplay_sec || "7", 10);

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* 顶栏 + 解构子模块筛选 */}
      <header className="flex flex-col gap-4 border-b border-border-subtle pb-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span
              className="text-[11px] uppercase tracking-[0.18em] text-outline"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Site Configuration
            </span>
            <h2
              className="mt-0.5 text-2xl text-primary md:text-3xl"
              style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
            >
              站点设置
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {changedCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-tertiary/30 bg-tertiary/10 px-3 py-1 text-xs text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-tertiary" />
                {changedCount} 项未保存
              </span>
            )}
          </div>
        </div>

        {/* 模块导航胶囊 */}
        <div className="flex flex-wrap items-center gap-1.5">
          {SECTION_TABS.map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                  active
                    ? "text-white"
                    : "border border-border-subtle bg-surface text-on-surface-variant hover:border-primary/35 hover:text-primary"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="settings-section-pill"
                    transition={{ type: "spring", stiffness: 440, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-primary"
                  />
                )}
                <span aria-hidden className="relative z-10 material-symbols-outlined text-[15px]">
                  {tab.icon}
                </span>
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* 01 · 品牌与页脚 */}
      {show("identity") && (
        <Card className="gap-6 rounded-2xl border border-border-subtle bg-surface p-6 shadow-none">
          <ModuleHeader
            index="01"
            title="品牌与页脚"
            action={
              <Button
                size="sm"
                variant="ghost"
                onPress={() =>
                  patch({
                    site_title: DEFAULT_SETTINGS.site_title,
                    site_name: DEFAULT_SETTINGS.site_name,
                    site_tagline: DEFAULT_SETTINGS.site_tagline,
                    footer_title: DEFAULT_SETTINGS.footer_title,
                    footer_copyright: DEFAULT_SETTINGS.footer_copyright,
                    social_github: DEFAULT_SETTINGS.social_github,
                    social_instagram: DEFAULT_SETTINGS.social_instagram,
                    social_email: DEFAULT_SETTINGS.social_email,
                  })
                }
              >
                重置本组
              </Button>
            }
          />

          {/* 实时品牌与页脚微缩预览 */}
          <div className="rounded-xl border border-border-subtle bg-[#f8f7f3] overflow-hidden">
            <div className="flex items-center justify-between border-b border-border-subtle bg-white/85 px-4 py-2.5">
              <div className="flex items-center gap-3">
                <span
                  className="text-base text-primary pr-3 border-r border-primary/15"
                  style={{ fontFamily: "var(--font-sigma)" }}
                >
                  {settings.site_name || DEFAULT_SETTINGS.site_name}
                </span>
                <span className="text-[11px] font-mono text-outline truncate max-w-[260px]">
                  {settings.site_title || DEFAULT_SETTINGS.site_title}
                </span>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-outline">
                LIVE PREVIEW
              </span>
            </div>
            <div className="px-4 py-4 flex flex-col gap-2">
              <span
                className="text-[11px] tracking-[0.2em] text-primary uppercase"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {settings.footer_title || DEFAULT_SETTINGS.footer_title}
              </span>
              <p
                className="text-xs leading-5 text-on-surface-variant whitespace-pre-line max-w-md"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {(settings.site_tagline || DEFAULT_SETTINGS.site_tagline).replace(/\\n/g, "\n")}
              </p>
              {(settings.social_github || settings.social_instagram || settings.social_email) && (
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {settings.social_github && (
                    <span className="rounded-full border border-border-subtle bg-white px-2.5 py-0.5 text-[10px] text-primary">
                      GitHub ↗
                    </span>
                  )}
                  {settings.social_instagram && (
                    <span className="rounded-full border border-border-subtle bg-white px-2.5 py-0.5 text-[10px] text-primary">
                      Instagram ↗
                    </span>
                  )}
                  {settings.social_email && (
                    <span className="rounded-full border border-border-subtle bg-white px-2.5 py-0.5 text-[10px] text-primary">
                      {settings.social_email.replace(/^mailto:/i, "")}
                    </span>
                  )}
                </div>
              )}
              <span className="text-[10px] font-mono text-outline">{renderedCopyright}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField className="w-full" value={settings.site_name} onChange={(v) => patch({ site_name: v })}>
              <Label className="text-label-caps text-outline">导航栏品牌名</Label>
              <Input placeholder={DEFAULT_SETTINGS.site_name} />
            </TextField>
            <TextField className="w-full" value={settings.site_title} onChange={(v) => patch({ site_title: v })}>
              <Label className="text-label-caps text-outline">浏览器标签与 SEO 标题</Label>
              <Input placeholder={DEFAULT_SETTINGS.site_title} />
            </TextField>
            <TextField className="w-full" value={settings.footer_title} onChange={(v) => patch({ footer_title: v })}>
              <Label className="text-label-caps text-outline">页脚标题</Label>
              <Input placeholder={DEFAULT_SETTINGS.footer_title} />
            </TextField>
            <TextField className="w-full" value={settings.footer_copyright} onChange={(v) => patch({ footer_copyright: v })}>
              <Label className="text-label-caps text-outline">版权行（{"{year}"} 自动替换年份）</Label>
              <Input placeholder={DEFAULT_SETTINGS.footer_copyright} />
            </TextField>
          </div>

          <TextField className="w-full" value={settings.site_tagline} onChange={(v) => patch({ site_tagline: v })}>
            <Label className="text-label-caps text-outline">站点标语（页脚与分享摘要）</Label>
            <TextArea rows={2} placeholder={DEFAULT_SETTINGS.site_tagline} />
          </TextField>

          <div className="border-t border-border-subtle/70 pt-4">
            <p className="mb-3 text-label-caps text-outline">页脚外链与联系（留空自动隐藏）</p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <TextField className="w-full" value={settings.social_github} onChange={(v) => patch({ social_github: v })}>
                <Label className="text-xs text-outline">GitHub</Label>
                <Input placeholder="https://github.com/..." />
              </TextField>
              <TextField className="w-full" value={settings.social_instagram} onChange={(v) => patch({ social_instagram: v })}>
                <Label className="text-xs text-outline">Instagram / 社交主页</Label>
                <Input placeholder="https://instagram.com/..." />
              </TextField>
              <TextField className="w-full" value={settings.social_email} onChange={(v) => patch({ social_email: v })}>
                <Label className="text-xs text-outline">联系邮箱</Label>
                <Input placeholder="hello@example.com" />
              </TextField>
            </div>
          </div>
        </Card>
      )}

      {/* 02 · 首页 Hero 策展 */}
      {show("hero") && (
        <Card className="gap-6 rounded-2xl border border-border-subtle bg-surface p-6 shadow-none">
          <ModuleHeader
            index="02"
            title="首页 Hero 策展"
            action={
              <Button
                size="sm"
                variant="ghost"
                onPress={() =>
                  patch({
                    hero_title: DEFAULT_SETTINGS.hero_title,
                    hero_description: DEFAULT_SETTINGS.hero_description,
                    hero_icon: DEFAULT_SETTINGS.hero_icon,
                    hero_side_label: DEFAULT_SETTINGS.hero_side_label,
                    hero_side_brand: DEFAULT_SETTINGS.hero_side_brand,
                    hero_autoplay_sec: DEFAULT_SETTINGS.hero_autoplay_sec,
                    hero_deck_count: DEFAULT_SETTINGS.hero_deck_count,
                  })
                }
              >
                重置本组
              </Button>
            }
          />

          {/* 实时 Hero 视觉预览卡 */}
          <div
            className={`relative overflow-hidden rounded-xl border p-5 transition-colors ${
              heroDark ? "border-white/15 text-white" : "border-border-subtle text-primary"
            }`}
            style={{
              background: shaderEnabled
                ? `radial-gradient(circle at 20% 20%, ${settings.bg_color1}cc, transparent 55%), radial-gradient(circle at 80% 70%, ${settings.bg_color3}bb, transparent 55%), ${settings.bg_base}`
                : "#f8f7f3",
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2.5 max-w-lg">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full border overflow-hidden ${
                      heroDark ? "border-white/20 bg-white/10" : "border-primary/15 bg-white"
                    }`}
                  >
                    {settings.hero_icon_url ? (
                      <img src={settings.hero_icon_url} alt="" className="h-6 w-6 object-contain" />
                    ) : (
                      <span className="material-symbols-outlined text-[18px]">{settings.hero_icon || "photo_camera"}</span>
                    )}
                  </div>
                  <span className={`text-[10px] font-mono uppercase tracking-[0.2em] ${heroDark ? "text-white/65" : "text-outline"}`}>
                    {settings.hero_side_brand || DEFAULT_SETTINGS.hero_side_brand} · {settings.hero_side_label || DEFAULT_SETTINGS.hero_side_label}
                  </span>
                </div>
                <div
                  className="text-xl leading-tight whitespace-pre-line md:text-2xl"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {settings.hero_title || DEFAULT_SETTINGS.hero_title}
                </div>
                <p className={`text-xs leading-5 line-clamp-2 ${heroDark ? "text-white/70" : "text-on-surface-variant"}`}>
                  {settings.hero_description || DEFAULT_SETTINGS.hero_description}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-mono ${
                  heroDark ? "bg-white/10 text-white/75" : "bg-primary/[0.06] text-outline"
                }`}
              >
                {autoplaySec > 0 ? `${settings.hero_deck_count} 张 · ${autoplaySec}s` : `${settings.hero_deck_count} 张 · 手动`}
              </span>
            </div>
          </div>

          {/* 图标工作区：自定义上传 + 光学预设图标 */}
          <div className="rounded-xl border border-border-subtle/80 bg-surface-container-low/50 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border-subtle bg-surface overflow-hidden">
                  {settings.hero_icon_url ? (
                    <img src={settings.hero_icon_url} alt="自定义图标" className="h-8 w-8 object-contain" />
                  ) : (
                    <span className="material-symbols-outlined text-[22px] text-primary">
                      {settings.hero_icon || "photo_camera"}
                    </span>
                  )}
                </div>
                <div>
                  <div className="text-xs font-medium text-primary">品牌标志图标</div>
                  <div className="mt-0.5 text-[11px] text-outline">PNG / JPG / WebP，或点选下方光学图标</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  isDisabled={iconUploading}
                  onPress={() => iconInputRef.current?.click()}
                >
                  {iconUploading ? "上传中..." : "上传图片"}
                </Button>
                {settings.hero_icon_url && (
                  <Button size="sm" variant="danger-soft" onPress={onIconDelete}>
                    移除图片
                  </Button>
                )}
                <input
                  ref={iconInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={onIconUpload}
                  className="hidden"
                />
              </div>
            </div>

            {!settings.hero_icon_url && (
              <div className="flex flex-wrap gap-2">
                {HERO_ICON_PRESETS.map((ic) => {
                  const selected = settings.hero_icon === ic.id;
                  return (
                    <button
                      key={ic.id}
                      type="button"
                      onClick={() => patch({ hero_icon: ic.id })}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                        selected
                          ? "border-primary bg-primary text-white"
                          : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">{ic.id}</span>
                      {ic.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField className="w-full" value={settings.hero_title} onChange={(v) => patch({ hero_title: v })}>
              <Label className="text-label-caps text-outline">主标题（支持换行）</Label>
              <TextArea rows={3} placeholder={"Precision Capture.\nTimeless Frames."} />
            </TextField>
            <TextField className="w-full" value={settings.hero_description} onChange={(v) => patch({ hero_description: v })}>
              <Label className="text-label-caps text-outline">副描述</Label>
              <TextArea rows={3} />
            </TextField>
            <TextField className="w-full" value={settings.hero_side_label} onChange={(v) => patch({ hero_side_label: v })}>
              <Label className="text-label-caps text-outline">左侧竖栏标签</Label>
              <Input placeholder={DEFAULT_SETTINGS.hero_side_label} />
            </TextField>
            <TextField className="w-full" value={settings.hero_side_brand} onChange={(v) => patch({ hero_side_brand: v })}>
              <Label className="text-label-caps text-outline">左侧竖栏署名</Label>
              <Input placeholder={DEFAULT_SETTINGS.hero_side_brand} />
            </TextField>
          </div>

          <div className="grid grid-cols-1 gap-6 border-t border-border-subtle/70 pt-4 md:grid-cols-2">
            <ParamSlider
              label="精选画片轮播间隔（0 秒为关闭自动切换）"
              min={0}
              max={15}
              step={1}
              value={settings.hero_autoplay_sec}
              displayValue={autoplaySec <= 0 ? "手动" : `${autoplaySec}s`}
              onChange={(v) => patch({ hero_autoplay_sec: v })}
            />
            <ParamSlider
              label="精选轮播张数"
              min={1}
              max={8}
              step={1}
              value={settings.hero_deck_count}
              displayValue={`${settings.hero_deck_count} 张`}
              onChange={(v) => patch({ hero_deck_count: v })}
            />
          </div>
        </Card>
      )}

      {/* 03 · Hero 光斑着色器 */}
      {show("shader") && (
        <Card className="gap-6 rounded-2xl border border-border-subtle bg-surface p-6 shadow-none">
          <ModuleHeader
            index="03"
            title="Hero 光斑着色器"
            action={
              <div className="flex items-center gap-3">
                <Switch
                  isSelected={shaderEnabled}
                  onChange={(v) => setToggle("show_hero_shader", v)}
                >
                  <Switch.Content>
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                    <span className="text-xs text-primary">{shaderEnabled ? "已开启" : "已关闭"}</span>
                  </Switch.Content>
                </Switch>
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() =>
                    patch({
                      bg_color1: DEFAULT_SETTINGS.bg_color1,
                      bg_color2: DEFAULT_SETTINGS.bg_color2,
                      bg_color3: DEFAULT_SETTINGS.bg_color3,
                      bg_color4: DEFAULT_SETTINGS.bg_color4,
                      bg_color5: DEFAULT_SETTINGS.bg_color5,
                      bg_color6: DEFAULT_SETTINGS.bg_color6,
                      bg_base: DEFAULT_SETTINGS.bg_base,
                      hero_gradient_size: DEFAULT_SETTINGS.hero_gradient_size,
                      hero_gradient_count: DEFAULT_SETTINGS.hero_gradient_count,
                      hero_speed: DEFAULT_SETTINGS.hero_speed,
                      hero_color1_weight: DEFAULT_SETTINGS.hero_color1_weight,
                      hero_color2_weight: DEFAULT_SETTINGS.hero_color2_weight,
                    })
                  }
                >
                  重置本组
                </Button>
              </div>
            }
          />

          <div className={`space-y-6 transition-opacity duration-200 ${shaderEnabled ? "opacity-100" : "opacity-45 pointer-events-none"}`}>
            {/* 实时调色盘光带预览 */}
            <div
              className="h-12 w-full rounded-xl border border-border-subtle"
              style={{
                background: `linear-gradient(105deg, ${settings.bg_base}, ${settings.bg_color1}, ${settings.bg_color2}, ${settings.bg_color3}, ${settings.bg_color4}, ${settings.bg_color5}, ${settings.bg_color6})`,
              }}
            />

            {/* 配色预设 */}
            <div className="flex flex-wrap gap-2">
              {BG_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => patch(preset.colors)}
                  className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface-container-low/70 px-3 py-1.5 text-xs text-primary transition-colors hover:border-primary/45 hover:bg-surface cursor-pointer"
                >
                  <span className="flex -space-x-1">
                    {[preset.colors.bg_color1, preset.colors.bg_color2, preset.colors.bg_color3].map((c, i) => (
                      <span
                        key={i}
                        className="h-3.5 w-3.5 rounded-full border border-white/70"
                        style={{ background: c }}
                      />
                    ))}
                  </span>
                  {preset.name}
                </button>
              ))}
            </div>

            {/* 7 色色卡 */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              {(
                [
                  { key: "bg_base", label: "底色" },
                  { key: "bg_color1", label: "色 1" },
                  { key: "bg_color2", label: "色 2" },
                  { key: "bg_color3", label: "色 3" },
                  { key: "bg_color4", label: "色 4" },
                  { key: "bg_color5", label: "色 5" },
                  { key: "bg_color6", label: "色 6" },
                ] as const
              ).map((field) => (
                <label
                  key={field.key}
                  className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-container-low/60 p-2 cursor-pointer hover:border-primary/35 transition-colors"
                >
                  <input
                    type="color"
                    value={settings[field.key] || "#000000"}
                    onChange={(e) => patch({ [field.key]: e.target.value })}
                    className="h-7 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[10px] text-outline">{field.label}</div>
                    <div className="truncate text-[11px] font-mono uppercase text-primary">
                      {settings[field.key]}
                    </div>
                  </div>
                </label>
              ))}
            </div>

            {/* 着色器参数 */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              <ParamSlider label="渐变大小" min={0.2} max={1.5} step={0.05} value={settings.hero_gradient_size} onChange={(v) => patch({ hero_gradient_size: v })} />
              <ParamSlider label="渐变数量" min={2} max={14} step={1} value={settings.hero_gradient_count} onChange={(v) => patch({ hero_gradient_count: v })} />
              <ParamSlider label="流动速度" min={0.3} max={3.0} step={0.1} value={settings.hero_speed} onChange={(v) => patch({ hero_speed: v })} />
              <ParamSlider label="颜色 1 权重" min={0.1} max={3.0} step={0.1} value={settings.hero_color1_weight} onChange={(v) => patch({ hero_color1_weight: v })} />
              <ParamSlider label="颜色 2 权重" min={0.1} max={3.0} step={0.1} value={settings.hero_color2_weight} onChange={(v) => patch({ hero_color2_weight: v })} />
            </div>
          </div>
        </Card>
      )}

      {/* 04 · 页面水波纹背景 */}
      {show("water") && (
        <Card className="gap-6 rounded-2xl border border-border-subtle bg-surface p-6 shadow-none">
          <ModuleHeader
            index="04"
            title="页面水波纹背景"
            action={
              <div className="flex items-center gap-3">
                <Switch
                  isSelected={waterEnabled}
                  onChange={(v) => setToggle("show_water_ripple", v)}
                >
                  <Switch.Content>
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                    <span className="text-xs text-primary">{waterEnabled ? "已开启" : "已关闭"}</span>
                  </Switch.Content>
                </Switch>
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() =>
                    patch({
                      water_ink1: DEFAULT_SETTINGS.water_ink1,
                      water_ink2: DEFAULT_SETTINGS.water_ink2,
                      water_ink_top: DEFAULT_SETTINGS.water_ink_top,
                      water_strength: DEFAULT_SETTINGS.water_strength,
                    })
                  }
                >
                  重置本组
                </Button>
              </div>
            }
          />

          <div className={`space-y-5 transition-opacity duration-200 ${waterEnabled ? "opacity-100" : "opacity-45 pointer-events-none"}`}>
            {/* 墨韵氛围预设 + 宣纸晕染预览 */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 items-center">
              <div
                className="md:col-span-5 h-16 rounded-xl border border-border-subtle"
                style={{
                  background: `radial-gradient(ellipse at 30% 100%, ${settings.water_ink1}44, transparent 65%), radial-gradient(ellipse at 75% 95%, ${settings.water_ink2}38, transparent 60%), #f8f7f3`,
                }}
              />
              <div className="md:col-span-7 flex flex-wrap gap-2">
                {WATER_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() =>
                      patch({
                        water_ink1: p.ink1,
                        water_ink2: p.ink2,
                        water_ink_top: p.inkTop,
                        water_strength: p.strength,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface-container-low/70 px-3 py-1.5 text-xs text-primary transition-colors hover:border-primary/45 hover:bg-surface cursor-pointer"
                  >
                    <span className="flex -space-x-1">
                      <span className="h-3.5 w-3.5 rounded-full border border-white/70" style={{ background: p.ink1 }} />
                      <span className="h-3.5 w-3.5 rounded-full border border-white/70" style={{ background: p.ink2 }} />
                    </span>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {(
                [
                  { key: "water_ink1", label: "墨水主色" },
                  { key: "water_ink2", label: "墨水副色" },
                ] as const
              ).map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <span className="text-xs text-on-surface-variant">{field.label}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={settings[field.key]}
                      onChange={(e) => patch({ [field.key]: e.target.value })}
                      className="h-9 w-10 shrink-0 cursor-pointer rounded-lg border border-border-subtle bg-surface"
                    />
                    <TextField
                      className="flex-1"
                      value={settings[field.key]}
                      onChange={(v) => patch({ [field.key]: v })}
                    >
                      <Label className="sr-only">{field.label}</Label>
                      <Input />
                    </TextField>
                  </div>
                </div>
              ))}
              <ParamSlider
                label="墨水覆盖度"
                min={-0.5}
                max={0.5}
                step={0.01}
                value={settings.water_ink_top}
                onChange={(v) => patch({ water_ink_top: v })}
              />
              <ParamSlider
                label="涟漪强度"
                min={0.2}
                max={2.0}
                step={0.05}
                value={settings.water_strength}
                onChange={(v) => patch({ water_strength: v })}
              />
            </div>
          </div>
        </Card>
      )}

      {/* 05 · 站内功能开关 */}
      {show("features") && (
        <Card className="gap-5 rounded-2xl border border-border-subtle bg-surface p-6 shadow-none">
          <ModuleHeader
            index="05"
            title="功能与交互开关"
            action={
              <Button
                size="sm"
                variant="ghost"
                onPress={() =>
                  patch({
                    show_hero_decorations: DEFAULT_SETTINGS.show_hero_decorations,
                    allow_comments: DEFAULT_SETTINGS.allow_comments,
                    show_download_button: DEFAULT_SETTINGS.show_download_button,
                    show_frame_button: DEFAULT_SETTINGS.show_frame_button,
                    show_scroll_progress: DEFAULT_SETTINGS.show_scroll_progress,
                    scroll_progress_color: DEFAULT_SETTINGS.scroll_progress_color,
                  })
                }
              >
                重置本组
              </Button>
            }
          />

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {(
              [
                {
                  key: "show_hero_decorations",
                  icon: "straighten",
                  title: "HUD 光学装饰",
                  note: "首页、图库与地图页的准星、刻度尺与坐标读数",
                },
                {
                  key: "allow_comments",
                  icon: "forum",
                  title: "开放访客评论",
                  note: "关闭后隐藏前台评论框并拦截新评论提交",
                },
                {
                  key: "show_download_button",
                  icon: "download",
                  title: "原图查看 / 下载",
                  note: "控制照片详情页右上角的原图直链按钮",
                },
                {
                  key: "show_frame_button",
                  icon: "filter_frames",
                  title: "EXIF 展框生成",
                  note: "控制照片详情页的一键拍立得 / 画框装裱按钮",
                },
              ] as const
            ).map((item) => {
              const on = settings[item.key] !== "false";
              return (
                <div
                  key={item.key}
                  className={`flex items-start justify-between gap-4 rounded-xl border p-4 transition-colors ${
                    on ? "border-border-subtle bg-surface-container-low/45" : "border-border-subtle/60 bg-surface opacity-70"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface text-primary">
                      <span className="material-symbols-outlined text-[17px]">{item.icon}</span>
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-primary">{item.title}</div>
                      <div className="mt-0.5 text-xs text-outline">{item.note}</div>
                    </div>
                  </div>
                  <Switch
                    isSelected={on}
                    onChange={(v) => setToggle(item.key, v)}
                    aria-label={item.title}
                  >
                    <Switch.Content>
                      <Switch.Control>
                        <Switch.Thumb />
                      </Switch.Control>
                    </Switch.Content>
                  </Switch>
                </div>
              );
            })}
          </div>

          {/* 顶部滚动进度线颜色与开关 */}
          {(() => {
            const progressOn = settings.show_scroll_progress !== "false";
            const progressHex = settings.scroll_progress_color || DEFAULT_SETTINGS.scroll_progress_color;
            return (
              <div className="rounded-xl border border-border-subtle bg-surface-container-low/45 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface text-primary">
                      <span className="material-symbols-outlined text-[17px]">linear_scale</span>
                    </span>
                    <div>
                      <div className="text-sm font-medium text-primary">顶部滚动进度线</div>
                      <div className="mt-0.5 text-xs text-outline">导航栏底部的阅读进度细线，支持自定义颜色或隐藏</div>
                    </div>
                  </div>
                  <Switch
                    isSelected={progressOn}
                    onChange={(v) => setToggle("show_scroll_progress", v)}
                    aria-label="显示顶部滚动进度线"
                  >
                    <Switch.Content>
                      <Switch.Control>
                        <Switch.Thumb />
                      </Switch.Control>
                    </Switch.Content>
                  </Switch>
                </div>

                <div className={`space-y-3 transition-opacity ${progressOn ? "opacity-100" : "opacity-40 pointer-events-none"}`}>
                  {/* 实时微缩导航栏进度线预览 */}
                  <div className="relative overflow-hidden rounded-lg border border-border-subtle bg-white px-4 py-2.5">
                    <div className="flex items-center justify-between text-[11px] text-outline">
                      <span style={{ fontFamily: "var(--font-sigma)" }} className="text-primary">
                        {settings.site_name || DEFAULT_SETTINGS.site_name}
                      </span>
                      <span className="font-mono uppercase">{progressHex}</span>
                    </div>
                    <div
                      className="absolute bottom-0 left-0 h-[2px] w-[64%]"
                      style={{
                        background: `linear-gradient(90deg, color-mix(in srgb, ${progressHex} 32%, transparent) 0%, ${progressHex} 100%)`,
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {PROGRESS_COLOR_PRESETS.map((p) => {
                        const active = progressHex.toLowerCase() === p.hex.toLowerCase();
                        return (
                          <button
                            key={p.hex}
                            type="button"
                            onClick={() => patch({ scroll_progress_color: p.hex })}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                              active
                                ? "border-primary bg-primary text-white"
                                : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
                            }`}
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-white/60"
                              style={{ background: p.hex }}
                            />
                            {p.name}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(progressHex) ? progressHex : "#d3542e"}
                        onChange={(e) => patch({ scroll_progress_color: e.target.value })}
                        className="h-8 w-9 shrink-0 cursor-pointer rounded-md border border-border-subtle bg-surface"
                        aria-label="选择进度线颜色"
                      />
                      <TextField
                        className="w-28"
                        value={progressHex}
                        onChange={(v) => patch({ scroll_progress_color: v })}
                      >
                        <Label className="sr-only">进度线十六进制色值</Label>
                        <Input className="font-mono text-xs uppercase" />
                      </TextField>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </Card>
      )}

      {/* 底部吸附保存条 */}
      <div className="sticky bottom-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/15 bg-white/92 px-5 py-3 shadow-[0_12px_32px_rgba(20,20,20,0.10)] backdrop-blur-md">
        <div className="flex items-center gap-2 text-xs text-outline">
          <span
            className={`h-2 w-2 rounded-full ${changedCount > 0 ? "bg-tertiary" : "bg-emerald-500/70"}`}
          />
          <span>
            {changedCount > 0 ? `有 ${changedCount} 项未保存更改` : "配置已同步"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {changedCount > 0 && (
            <Button size="sm" variant="secondary" isDisabled={saving} onPress={onRevert}>
              放弃更改
            </Button>
          )}
          <Button isPending={saving} isDisabled={saving} onPress={onSave} className="px-6">
            {saving ? "保存中..." : "保存设置"}
          </Button>
        </div>
      </div>
    </div>
  );
}
