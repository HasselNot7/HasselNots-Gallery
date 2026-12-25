"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { Button, Card, Input, Label, Slider, Switch, TextArea, TextField } from "@heroui/react";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/api-server";
import { OPTICAL_EASE } from "@/components/MotionPrimitives";
import {
  LANDMARK_CATALOG,
  parseLandmarkKeys,
  type LandmarkKey,
} from "@/components/CityLandmarksBlueprint";
import {
  EQUIPMENT_BLUEPRINT_CATALOG,
  EquipmentCardBlueprint,
  FootprintsCardBlueprint,
  normalizeEquipmentBlueprintId,
  normalizeFootprintsMode,
  parseBlueprintOpacity,
} from "@/components/HomeIndexBlueprints";

const ShaderHeroBackground = dynamic(() => import("@/components/ShaderHeroBackground"), {
  ssr: false,
});

type ModuleId = "identity" | "hero" | "shader" | "water" | "blueprints" | "features";
type SectionFilter = "all" | ModuleId;
type PresetCategory = "all" | "dark" | "light" | "film";

const ALL_MODULES: ModuleId[] = ["identity", "hero", "shader", "water", "blueprints", "features"];

const SECTION_TABS: { id: SectionFilter; label: string; icon: string }[] = [
  { id: "all", label: "全部", icon: "grid_view" },
  { id: "identity", label: "品牌与页脚", icon: "badge" },
  { id: "hero", label: "首页 Hero", icon: "view_carousel" },
  { id: "shader", label: "光斑着色器", icon: "gradient" },
  { id: "water", label: "水波背景", icon: "water" },
  { id: "blueprints", label: "索引蓝图", icon: "architecture" },
  { id: "features", label: "功能开关", icon: "tune" },
];

const LANDMARK_COMBO_PRESETS: { name: string; keys: LandmarkKey[] }[] = [
  { name: "默认四城", keys: ["ulanqab", "jinan", "beijing", "wuhan"] },
  { name: "京沪杭广", keys: ["beijing", "hangzhou", "shanghai", "guangzhou"] },
  { name: "古都巡礼", keys: ["beijing", "xian", "wuhan", "nanjing"] },
  { name: "北国风物", keys: ["ulanqab", "beijing", "harbin", "jinan"] },
  { name: "世界经典", keys: ["london", "paris", "tokyo", "newyork"] },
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

interface ShaderPreset {
  name: string;
  category: Exclude<PresetCategory, "all">;
  colors: Partial<SiteSettings>;
}

const BG_PRESETS: ShaderPreset[] = [
  // 暗调画廊
  {
    name: "适马墨黑",
    category: "dark",
    colors: { bg_color1: "#141414", bg_color2: "#141414", bg_color3: "#2b2b2b", bg_color4: "#262626", bg_color5: "#3a3a3a", bg_color6: "#1c1c1c", bg_base: "#141414", hero_gradient_size: "0.85", hero_gradient_count: "12.0", hero_speed: "1.1", hero_color1_weight: "1.0", hero_color2_weight: "1.3" },
  },
  {
    name: "深碳黑曜",
    category: "dark",
    colors: { bg_color1: "#0d0d0d", bg_color2: "#1f1f1f", bg_color3: "#262626", bg_color4: "#000000", bg_color5: "#2b2b2b", bg_color6: "#141414", bg_base: "#0a0a0a" },
  },
  {
    name: "石墨冷灰",
    category: "dark",
    colors: { bg_color1: "#262626", bg_color2: "#171717", bg_color3: "#3f3f3f", bg_color4: "#2b2b2b", bg_color5: "#4d4d4d", bg_color6: "#1a1a1a", bg_base: "#202020" },
  },
  {
    name: "水墨浓烟",
    category: "dark",
    colors: { bg_color1: "#1a1a1a", bg_color2: "#0d0d0d", bg_color3: "#2e2e2e", bg_color4: "#4a4a4a", bg_color5: "#1f1f1f", bg_color6: "#333333", bg_base: "#111111" },
  },
  {
    name: "子夜靛蓝",
    category: "dark",
    colors: { bg_color1: "#1b365d", bg_color2: "#0b132b", bg_color3: "#2c5385", bg_color4: "#111d3a", bg_color5: "#3a6ea5", bg_color6: "#090f21", bg_base: "#090d1a", hero_gradient_size: "0.8", hero_gradient_count: "10.0", hero_speed: "0.9" },
  },
  {
    name: "松林暗翠",
    category: "dark",
    colors: { bg_color1: "#14453d", bg_color2: "#091c18", bg_color3: "#246a5d", bg_color4: "#0e2b25", bg_color5: "#3d8b7a", bg_color6: "#081714", bg_base: "#081512", hero_gradient_size: "0.85", hero_gradient_count: "10.0", hero_speed: "0.8" },
  },
  {
    name: "暗夜酒红",
    category: "dark",
    colors: { bg_color1: "#6b1d2f", bg_color2: "#1c090e", bg_color3: "#8f2c42", bg_color4: "#2d0e17", bg_color5: "#a83e54", bg_color6: "#14070a", bg_base: "#14080b", hero_gradient_size: "0.8", hero_gradient_count: "10.0", hero_speed: "1.0" },
  },
  {
    name: "黑金徕卡",
    category: "dark",
    colors: { bg_color1: "#8f6928", bg_color2: "#14110b", bg_color3: "#b88a3b", bg_color4: "#241e12", bg_color5: "#6b4f1f", bg_color6: "#100d08", bg_base: "#100e0a", hero_gradient_size: "0.75", hero_gradient_count: "8.0", hero_speed: "0.9", hero_color1_weight: "0.9", hero_color2_weight: "1.4" },
  },

  // 浅色宣纸
  {
    name: "宣纸素白",
    category: "light",
    colors: { bg_color1: "#fafafa", bg_color2: "#f0f0f0", bg_color3: "#e0e0e0", bg_color4: "#d9d9d9", bg_color5: "#ececec", bg_color6: "#f7f7f7", bg_base: "#f5f5f5" },
  },
  {
    name: "碳素微灰",
    category: "light",
    colors: { bg_color1: "#f5f5f5", bg_color2: "#e8e8e8", bg_color3: "#d4d4d4", bg_color4: "#ffffff", bg_color5: "#c9c9c9", bg_color6: "#efefef", bg_base: "#f2f2f2" },
  },
  {
    name: "侘寂暖砂",
    category: "light",
    colors: { bg_color1: "#ede3d4", bg_color2: "#f6f1e8", bg_color3: "#d8c3a5", bg_color4: "#efe6d8", bg_color5: "#c9b08e", bg_color6: "#f4efe6", bg_base: "#f4efe6", hero_gradient_size: "0.9", hero_gradient_count: "8.0", hero_speed: "0.8" },
  },
  {
    name: "雪域微青",
    category: "light",
    colors: { bg_color1: "#dce7ec", bg_color2: "#f3f7f9", bg_color3: "#c3d7e0", bg_color4: "#e8f0f3", bg_color5: "#b1cad6", bg_color6: "#eff4f6", bg_base: "#f1f5f7", hero_gradient_size: "0.9", hero_gradient_count: "8.0", hero_speed: "0.8" },
  },
  {
    name: "樱雾淡粉",
    category: "light",
    colors: { bg_color1: "#f0dce1", bg_color2: "#faf4f5", bg_color3: "#e2c2cb", bg_color4: "#f4e6ea", bg_color5: "#d6aeb9", bg_color6: "#f7f0f2", bg_base: "#f7f1f2", hero_gradient_size: "0.85", hero_gradient_count: "8.0", hero_speed: "0.8" },
  },

  // 胶片电影
  {
    name: "青橙电影",
    category: "film",
    colors: { bg_color1: "#e85d2a", bg_color2: "#0d2b36", bg_color3: "#d94e1f", bg_color4: "#1c5a63", bg_color5: "#f08a4b", bg_color6: "#091b22", bg_base: "#0a1a22", hero_gradient_size: "0.65", hero_gradient_count: "10.0", hero_speed: "1.2", hero_color1_weight: "0.8", hero_color2_weight: "1.5" },
  },
  {
    name: "落日琥珀",
    category: "film",
    colors: { bg_color1: "#e85a24", bg_color2: "#26120c", bg_color3: "#f29f38", bg_color4: "#421d13", bg_color5: "#c93b1a", bg_color6: "#1a0c08", bg_base: "#1a0e0a", hero_gradient_size: "0.75", hero_gradient_count: "10.0", hero_speed: "1.1", hero_color1_weight: "0.9", hero_color2_weight: "1.3" },
  },
  {
    name: "富士蓝调",
    category: "film",
    colors: { bg_color1: "#335c81", bg_color2: "#0c1324", bg_color3: "#5c86a8", bg_color4: "#182842", bg_color5: "#8ab0c9", bg_color6: "#0d1629", bg_base: "#0c1324", hero_gradient_size: "0.85", hero_gradient_count: "8.0", hero_speed: "0.9", hero_color1_weight: "1.0", hero_color2_weight: "1.2" },
  },
  {
    name: "橙焰深海",
    category: "film",
    colors: { bg_color1: "#F15A22", bg_color2: "#0a0e27", bg_color3: "#F15A22", bg_color4: "#0a0e27", bg_color5: "#F15A22", bg_color6: "#0a0e27", bg_base: "#0a0e27", hero_gradient_size: "0.45", hero_gradient_count: "12.0", hero_speed: "1.5", hero_color1_weight: "0.5", hero_color2_weight: "1.8" },
  },
  {
    name: "珊瑚青碧",
    category: "film",
    colors: { bg_color1: "#FF6C50", bg_color2: "#40E0D0", bg_color3: "#FF6C50", bg_color4: "#40E0D0", bg_color5: "#FF6C50", bg_color6: "#40E0D0", bg_base: "#0a0e27", hero_gradient_size: "1.0", hero_gradient_count: "6.0", hero_speed: "1.2", hero_color1_weight: "1.0", hero_color2_weight: "1.0" },
  },
  {
    name: "陶土青瓷",
    category: "film",
    colors: { bg_color1: "#F26633", bg_color2: "#2D6B6D", bg_color3: "#D1AF9C", bg_color4: "#F26633", bg_color5: "#2D6B6D", bg_color6: "#D1AF9C", bg_base: "#2D6B6D", hero_gradient_size: "1.0", hero_gradient_count: "6.0", hero_speed: "1.2", hero_color1_weight: "1.0", hero_color2_weight: "1.0" },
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

/** 轻量调整十六进制亮度（delta 为 -1 ~ 1），用于「三色快配」自动推导和谐色阶 */
function shiftHex(hex: string, delta: number): string {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec((hex || "").trim());
  if (!m) return hex || "#141414";
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const adj = (ch: number) => (delta >= 0 ? clamp(ch + (255 - ch) * delta) : clamp(ch * (1 + delta)));
  const r = adj(parseInt(m[1], 16));
  const g = adj(parseInt(m[2], 16));
  const b = adj(parseInt(m[3], 16));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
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

/**
 * 可折叠设置模块卡片：折叠态在顶栏内嵌直观状态摘要，展开时顺滑展开内容区。
 */
function CollapsibleModule({
  index,
  title,
  summary,
  expanded,
  onToggle,
  headerRight,
  children,
}: {
  index: string;
  title: string;
  summary: React.ReactNode;
  expanded: boolean;
  onToggle: () => void;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="gap-0 overflow-hidden rounded-2xl border border-border-subtle bg-surface p-0 shadow-none transition-colors hover:border-primary/25">
      <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="group flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-lg"
        >
          <span
            className="shrink-0 text-[11px] tracking-[0.16em] text-outline tabular-nums"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {index}
          </span>
          <h3
            className="shrink-0 text-[16px] sm:text-[17px] text-primary"
            style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
          >
            {title}
          </h3>
          {!expanded && (
            <div className="hidden sm:flex min-w-0 items-center gap-2 pl-2 text-xs text-outline truncate">
              {summary}
            </div>
          )}
        </button>

        <div className="flex shrink-0 items-center gap-2">
          {headerRight}
          <button
            type="button"
            onClick={onToggle}
            aria-label={expanded ? `收起${title}` : `展开${title}`}
            className="flex h-8 w-8 items-center justify-center rounded-full text-outline transition-colors hover:bg-primary/[0.06] hover:text-primary cursor-pointer"
          >
            <span
              className={`material-symbols-outlined text-[20px] transition-transform duration-300 ${
                expanded ? "rotate-180" : ""
              }`}
            >
              expand_more
            </span>
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: OPTICAL_EASE }}
            className="overflow-hidden"
          >
            <div className="border-t border-border-subtle/75 px-5 py-5 sm:px-6 sm:py-6 space-y-6">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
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
  const [openMap, setOpenMap] = useState<Record<ModuleId, boolean>>({
    identity: true,
    hero: false,
    shader: false,
    water: false,
    blueprints: false,
    features: false,
  });
  const [presetCategory, setPresetCategory] = useState<PresetCategory>("all");
  const [blueprintCategory, setBlueprintCategory] = useState<"all" | "lens" | "camera" | "optical">("all");
  const [advancedColors, setAdvancedColors] = useState(false);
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

  const isExpanded = (id: ModuleId) => (section === id ? true : openMap[id]);
  const toggleModule = (id: ModuleId) => {
    if (section === id) {
      setSection("all");
      setOpenMap((prev) => ({ ...prev, [id]: false }));
      return;
    }
    setOpenMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allExpanded = ALL_MODULES.every((m) => openMap[m]);
  const toggleAll = () => {
    const nextVal = !allExpanded;
    setSection("all");
    setOpenMap({
      identity: nextVal,
      hero: nextVal,
      shader: nextVal,
      water: nextVal,
      blueprints: nextVal,
      features: nextVal,
    });
  };

  const handleSelectTab = (tab: SectionFilter) => {
    setSection(tab);
    if (tab !== "all") {
      setOpenMap((prev) => ({ ...prev, [tab]: true }));
    }
  };

  const show = (id: ModuleId) => section === "all" || section === id;
  const shaderEnabled = settings.show_hero_shader !== "false";
  const grainEnabled = settings.show_hero_grain !== "false";
  const waterEnabled = settings.show_water_ripple !== "false";
  const heroDark = shaderEnabled && isDarkHex(settings.bg_base);
  const yearNow = new Date().getFullYear();
  const renderedCopyright = (settings.footer_copyright || DEFAULT_SETTINGS.footer_copyright).replace(
    /\{year\}/g,
    String(yearNow),
  );
  const autoplaySec = Number.parseInt(settings.hero_autoplay_sec || "7", 10);

  const enabledFeaturesCount = [
    settings.show_hero_decorations !== "false",
    settings.allow_comments !== "false",
    settings.show_download_button !== "false",
    settings.show_frame_button !== "false",
    settings.show_scroll_progress !== "false",
  ].filter(Boolean).length;

  const filteredPresets =
    presetCategory === "all"
      ? BG_PRESETS
      : BG_PRESETS.filter((p) => p.category === presetCategory);

  // 三色快配：改动底色/主光色/辅光色时自动生成和谐的 6 色阶
  const applyTriad = (base: string, primary: string, secondary: string) => {
    patch({
      bg_base: base,
      bg_color1: primary,
      bg_color3: shiftHex(primary, 0.14),
      bg_color5: shiftHex(primary, -0.14),
      bg_color2: secondary,
      bg_color4: shiftHex(secondary, 0.14),
      bg_color6: shiftHex(secondary, -0.18),
    });
  };

  const generateMonochromeFromBase = () => {
    const dark = isDarkHex(settings.bg_base);
    const p = dark ? shiftHex(settings.bg_base, 0.16) : shiftHex(settings.bg_base, -0.08);
    const s = dark ? shiftHex(settings.bg_base, 0.08) : shiftHex(settings.bg_base, -0.16);
    applyTriad(settings.bg_base, p, s);
  };

  const pickRandomPreset = () => {
    const pool = filteredPresets.length > 0 ? filteredPresets : BG_PRESETS;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen) patch(chosen.colors);
  };

  const shaderLiveColors = useMemo(
    () => ({
      color1: settings.bg_color1,
      color2: settings.bg_color2,
      color3: settings.bg_color3,
      color4: settings.bg_color4,
      color5: settings.bg_color5,
      color6: settings.bg_color6,
      base: settings.bg_base,
      gradientSize: parseFloat(settings.hero_gradient_size) || 0.85,
      gradientCount: parseFloat(settings.hero_gradient_count) || 12,
      speed: parseFloat(settings.hero_speed) || 1.1,
      color1Weight: parseFloat(settings.hero_color1_weight) || 1.0,
      color2Weight: parseFloat(settings.hero_color2_weight) || 1.3,
      grainEnabled,
      grainIntensity: parseFloat(settings.hero_grain_intensity) || 0.018,
    }),
    [
      settings.bg_color1,
      settings.bg_color2,
      settings.bg_color3,
      settings.bg_color4,
      settings.bg_color5,
      settings.bg_color6,
      settings.bg_base,
      settings.hero_gradient_size,
      settings.hero_gradient_count,
      settings.hero_speed,
      settings.hero_color1_weight,
      settings.hero_color2_weight,
      grainEnabled,
      settings.hero_grain_intensity,
    ],
  );

  return (
    <div className="flex flex-col gap-4 pb-8">
      {/* 顶栏 + 模块筛选 + 全部展开/收起 */}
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
            {section === "all" && (
              <Button size="sm" variant="tertiary" onPress={toggleAll}>
                <span className="material-symbols-outlined text-[15px]">
                  {allExpanded ? "unfold_less" : "unfold_more"}
                </span>
                {allExpanded ? "全部收起" : "全部展开"}
              </Button>
            )}
          </div>
        </div>

        {/* 模块快捷导航胶囊 */}
        <div className="flex flex-wrap items-center gap-1.5">
          {SECTION_TABS.map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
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
        <CollapsibleModule
          index="01"
          title="品牌与页脚"
          expanded={isExpanded("identity")}
          onToggle={() => toggleModule("identity")}
          summary={
            <span className="truncate font-mono text-[11px]">
              {settings.site_name || DEFAULT_SETTINGS.site_name} · {settings.site_title || DEFAULT_SETTINGS.site_title}
            </span>
          }
          headerRight={
            isExpanded("identity") ? (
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
                重置
              </Button>
            ) : null
          }
        >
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
                PREVIEW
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
        </CollapsibleModule>
      )}

      {/* 02 · 首页 Hero 策展 */}
      {show("hero") && (
        <CollapsibleModule
          index="02"
          title="首页 Hero 策展"
          expanded={isExpanded("hero")}
          onToggle={() => toggleModule("hero")}
          summary={
            <span className="inline-flex items-center gap-2 font-mono text-[11px]">
              <span className="truncate max-w-[180px]">{settings.hero_title.replace(/\n/g, " ")}</span>
              <span>·</span>
              <span>{settings.hero_deck_count} 张 / {autoplaySec > 0 ? `${autoplaySec}s` : "手动"}</span>
            </span>
          }
          headerRight={
            isExpanded("hero") ? (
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
                重置
              </Button>
            ) : null
          }
        >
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
        </CollapsibleModule>
      )}

      {/* 03 · Hero 光斑着色器（实时 WebGL 预览 + 分类预设画廊 + 三色快配 + 胶片噪点开关） */}
      {show("shader") && (
        <CollapsibleModule
          index="03"
          title="Hero 光斑着色器"
          expanded={isExpanded("shader")}
          onToggle={() => toggleModule("shader")}
          summary={
            <div className="inline-flex items-center gap-2">
              <span className="flex -space-x-1">
                {[settings.bg_base, settings.bg_color1, settings.bg_color2, settings.bg_color3].map((c, i) => (
                  <span
                    key={i}
                    className="h-3.5 w-3.5 rounded-full border border-white/80 shadow-xs"
                    style={{ background: c }}
                  />
                ))}
              </span>
              <span className="font-mono text-[11px]">
                {shaderEnabled ? (grainEnabled ? "开启 · 含噪点" : "开启 · 纯净无噪点") : "已关闭"}
              </span>
            </div>
          }
          headerRight={
            <div className="flex items-center gap-2">
              <Switch
                isSelected={shaderEnabled}
                onChange={(v) => setToggle("show_hero_shader", v)}
                aria-label="开关 Hero 光斑着色器"
              >
                <Switch.Content>
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                </Switch.Content>
              </Switch>
              {isExpanded("shader") && (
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
                      show_hero_grain: DEFAULT_SETTINGS.show_hero_grain,
                      hero_grain_intensity: DEFAULT_SETTINGS.hero_grain_intensity,
                    })
                  }
                >
                  重置
                </Button>
              )}
            </div>
          }
        >
          <div className={`space-y-6 transition-opacity duration-200 ${shaderEnabled ? "opacity-100" : "opacity-45 pointer-events-none"}`}>
            {/* 实时交互式 WebGL 光斑预览窗 */}
            <div className="relative h-36 sm:h-40 w-full overflow-hidden rounded-xl border border-border-subtle">
              {shaderEnabled ? (
                <ShaderHeroBackground colors={shaderLiveColors} />
              ) : (
                <div className="h-full w-full bg-[#f5f4ef]" />
              )}
              <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-mono backdrop-blur-md ${
                      heroDark ? "bg-black/35 text-white/85" : "bg-white/75 text-primary"
                    }`}
                  >
                    LIVE SHADER · {heroDark ? "深底浅字" : "浅底深字"}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-mono backdrop-blur-md ${
                      heroDark ? "bg-black/35 text-white/80" : "bg-white/75 text-primary/80"
                    }`}
                  >
                    {grainEnabled ? `噪点 ${settings.hero_grain_intensity}` : "噪点已关"}
                  </span>
                </div>
                <div
                  className={`text-lg leading-tight ${heroDark ? "text-white" : "text-primary"}`}
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {settings.hero_title.split("\n")[0] || "Precision Capture."}
                </div>
              </div>
            </div>

            {/* 分类配色预设画廊（19 组精选摄影配色） */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center rounded-full border border-border-subtle bg-surface-container-low/60 p-0.5 text-xs">
                  {(
                    [
                      { id: "all", label: `全部 (${BG_PRESETS.length})` },
                      { id: "dark", label: "暗调画廊" },
                      { id: "light", label: "浅色宣纸" },
                      { id: "film", label: "胶片电影" },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setPresetCategory(cat.id)}
                      className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${
                        presetCategory === cat.id
                          ? "bg-primary text-white"
                          : "text-on-surface-variant hover:text-primary"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                <Button size="sm" variant="tertiary" onPress={pickRandomPreset}>
                  <span className="material-symbols-outlined text-[15px]">casino</span>
                  随机灵感
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {filteredPresets.map((preset) => {
                  const isCurrent =
                    preset.colors.bg_base?.toLowerCase() === settings.bg_base.toLowerCase() &&
                    preset.colors.bg_color1?.toLowerCase() === settings.bg_color1.toLowerCase();
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => patch(preset.colors)}
                      className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                        isCurrent
                          ? "border-primary ring-1 ring-primary/40 shadow-xs"
                          : "border-border-subtle hover:border-primary/45 hover:-translate-y-0.5"
                      }`}
                    >
                      <div
                        className="h-9 w-full"
                        style={{
                          background: `linear-gradient(115deg, ${preset.colors.bg_base} 0%, ${preset.colors.bg_color1} 38%, ${preset.colors.bg_color2} 70%, ${preset.colors.bg_color3} 100%)`,
                        }}
                      />
                      <div className="flex items-center justify-between gap-1 bg-surface px-2.5 py-1.5">
                        <span className="truncate text-[11px] font-medium text-primary">
                          {preset.name}
                        </span>
                        {isCurrent && (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-tertiary" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 三色快配 vs 7 色精细调节 */}
            <div className="rounded-xl border border-border-subtle/80 bg-surface-container-low/40 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-primary">自定义配色</span>
                  <div className="inline-flex items-center rounded-full border border-border-subtle bg-surface p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setAdvancedColors(false)}
                      className={`rounded-full px-2.5 py-0.5 transition-colors cursor-pointer ${
                        !advancedColors ? "bg-primary text-white" : "text-on-surface-variant hover:text-primary"
                      }`}
                    >
                      三色快配
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdvancedColors(true)}
                      className={`rounded-full px-2.5 py-0.5 transition-colors cursor-pointer ${
                        advancedColors ? "bg-primary text-white" : "text-on-surface-variant hover:text-primary"
                      }`}
                    >
                      7 色精调
                    </button>
                  </div>
                </div>
                {!advancedColors && (
                  <Button size="sm" variant="ghost" onPress={generateMonochromeFromBase}>
                    从底色生成同色系
                  </Button>
                )}
              </div>

              {!advancedColors ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(
                    [
                      {
                        label: "底色（决定深/浅字）",
                        value: settings.bg_base,
                        onPick: (v: string) => applyTriad(v, settings.bg_color1, settings.bg_color2),
                      },
                      {
                        label: "主光色（联动色 1/3/5）",
                        value: settings.bg_color1,
                        onPick: (v: string) => applyTriad(settings.bg_base, v, settings.bg_color2),
                      },
                      {
                        label: "辅光色（联动色 2/4/6）",
                        value: settings.bg_color2,
                        onPick: (v: string) => applyTriad(settings.bg_base, settings.bg_color1, v),
                      },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center gap-3 rounded-xl border border-border-subtle bg-surface p-2.5"
                    >
                      <input
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(item.value) ? item.value : "#141414"}
                        onChange={(e) => item.onPick(e.target.value)}
                        className="h-9 w-10 shrink-0 cursor-pointer rounded-lg border border-border-subtle bg-transparent p-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] text-outline truncate">{item.label}</div>
                        <input
                          type="text"
                          value={item.value}
                          onChange={(e) => item.onPick(e.target.value)}
                          className="mt-0.5 w-full bg-transparent font-mono text-xs uppercase text-primary outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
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
                      className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface p-2 cursor-pointer hover:border-primary/35 transition-colors"
                    >
                      <input
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(settings[field.key] || "") ? settings[field.key] : "#000000"}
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
              )}
            </div>

            {/* 胶片噪点（颗粒）开关与强度 */}
            <div className="rounded-xl border border-border-subtle/80 bg-surface-container-low/40 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface text-primary">
                    <span className="material-symbols-outlined text-[17px]">grain</span>
                  </span>
                  <div>
                    <div className="text-xs font-medium text-primary">光斑胶片噪点（Film Grain）</div>
                    <div className="text-[11px] text-outline">关闭后呈现极致顺滑的纯净渐变，开启则保留胶片颗粒质感</div>
                  </div>
                </div>
                <Switch
                  isSelected={grainEnabled}
                  onChange={(v) => setToggle("show_hero_grain", v)}
                  aria-label="开启光斑噪点"
                >
                  <Switch.Content>
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                  </Switch.Content>
                </Switch>
              </div>
              {grainEnabled && (
                <div className="max-w-sm pt-1">
                  <ParamSlider
                    label="噪点颗粒强度"
                    min={0.004}
                    max={0.06}
                    step={0.002}
                    value={settings.hero_grain_intensity}
                    onChange={(v) => patch({ hero_grain_intensity: v })}
                  />
                </div>
              )}
            </div>

            {/* 光斑形态与运动参数 */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              <ParamSlider label="渐变大小" min={0.2} max={1.5} step={0.05} value={settings.hero_gradient_size} onChange={(v) => patch({ hero_gradient_size: v })} />
              <ParamSlider label="渐变数量" min={2} max={14} step={1} value={settings.hero_gradient_count} onChange={(v) => patch({ hero_gradient_count: v })} />
              <ParamSlider label="流动速度" min={0.3} max={3.0} step={0.1} value={settings.hero_speed} onChange={(v) => patch({ hero_speed: v })} />
              <ParamSlider label="颜色 1 权重" min={0.1} max={3.0} step={0.1} value={settings.hero_color1_weight} onChange={(v) => patch({ hero_color1_weight: v })} />
              <ParamSlider label="颜色 2 权重" min={0.1} max={3.0} step={0.1} value={settings.hero_color2_weight} onChange={(v) => patch({ hero_color2_weight: v })} />
            </div>
          </div>
        </CollapsibleModule>
      )}

      {/* 04 · 页面水波纹背景 */}
      {show("water") && (
        <CollapsibleModule
          index="04"
          title="页面水波纹背景"
          expanded={isExpanded("water")}
          onToggle={() => toggleModule("water")}
          summary={
            <div className="inline-flex items-center gap-2">
              <span className="flex -space-x-1">
                <span className="h-3.5 w-3.5 rounded-full border border-white/80" style={{ background: settings.water_ink1 }} />
                <span className="h-3.5 w-3.5 rounded-full border border-white/80" style={{ background: settings.water_ink2 }} />
              </span>
              <span className="font-mono text-[11px]">{waterEnabled ? "已开启" : "已关闭"}</span>
            </div>
          }
          headerRight={
            <div className="flex items-center gap-2">
              <Switch
                isSelected={waterEnabled}
                onChange={(v) => setToggle("show_water_ripple", v)}
                aria-label="开关水波纹背景"
              >
                <Switch.Content>
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                </Switch.Content>
              </Switch>
              {isExpanded("water") && (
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
                  重置
                </Button>
              )}
            </div>
          }
        >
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
        </CollapsibleModule>
      )}

      {/* 05 · 首页索引蓝图 */}
      {show("blueprints") && (() => {
        const fpMode = normalizeFootprintsMode(settings.home_footprints_blueprint_mode);
        const selectedLandmarks = parseLandmarkKeys(settings.home_footprints_landmarks);
        const eqId = normalizeEquipmentBlueprintId(settings.home_equipment_blueprint);
        const eqMeta =
          EQUIPMENT_BLUEPRINT_CATALOG.find((item) => item.id === eqId) ||
          EQUIPMENT_BLUEPRINT_CATALOG[0];
        const bpOpacity = parseBlueprintOpacity(settings.home_blueprint_opacity);
        const cnLandmarks = LANDMARK_CATALOG.filter((l) => l.region === "cn");
        const worldLandmarks = LANDMARK_CATALOG.filter((l) => l.region === "world");

        const fpSummaryLabel =
          fpMode === "auto"
            ? "自动匹配"
            : fpMode === "world"
              ? "世界天际线"
              : fpMode === "none"
                ? "隐藏"
                : `自选 ${selectedLandmarks.length || 4} 座`;

        const toggleLandmark = (key: LandmarkKey) => {
          const exists = selectedLandmarks.includes(key);
          let next: LandmarkKey[];
          if (exists) {
            next = selectedLandmarks.filter((k) => k !== key);
          } else {
            next = selectedLandmarks.length >= 4 ? [...selectedLandmarks.slice(1), key] : [...selectedLandmarks, key];
          }
          patch({
            home_footprints_blueprint_mode: "custom",
            home_footprints_landmarks: next.join(","),
          });
        };

        const previewCities =
          fpMode === "world"
            ? ["London", "Paris", "Tokyo", "New York"]
            : fpMode === "custom" && selectedLandmarks.length > 0
              ? selectedLandmarks.map((k) => LANDMARK_CATALOG.find((c) => c.key === k)?.cityZh || k)
              : ["Beijing", "Jinan", "Wuhan", "Ulanqab"];

        return (
          <CollapsibleModule
            index="05"
            title="首页索引蓝图"
            expanded={isExpanded("blueprints")}
            onToggle={() => toggleModule("blueprints")}
            summary={
              <div className="inline-flex items-center gap-2 font-mono text-[11px]">
                <span>{fpSummaryLabel}</span>
                <span className="opacity-40">·</span>
                <span>{eqMeta.name}</span>
                <span className="opacity-40">·</span>
                <span>{Math.round(bpOpacity * 100)}%</span>
              </div>
            }
            headerRight={
              isExpanded("blueprints") ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() =>
                    patch({
                      home_footprints_blueprint_mode: DEFAULT_SETTINGS.home_footprints_blueprint_mode,
                      home_footprints_landmarks: DEFAULT_SETTINGS.home_footprints_landmarks,
                      home_equipment_blueprint: DEFAULT_SETTINGS.home_equipment_blueprint,
                      home_equipment_blueprint_brand: DEFAULT_SETTINGS.home_equipment_blueprint_brand,
                      home_equipment_blueprint_focal: DEFAULT_SETTINGS.home_equipment_blueprint_focal,
                      home_equipment_blueprint_aperture: DEFAULT_SETTINGS.home_equipment_blueprint_aperture,
                      home_blueprint_opacity: DEFAULT_SETTINGS.home_blueprint_opacity,
                    })
                  }
                >
                  重置
                </Button>
              ) : null
            }
          >
            {/* 实时双卡预览 */}
            <div className="rounded-xl border border-border-subtle bg-[#f8f7f3] p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between text-[11px] font-mono text-outline">
                <span>LIVE PREVIEW · 02 INDEX CARDS</span>
                <span>HOVER TO INSPECT</span>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="group relative flex min-h-[205px] flex-col justify-between overflow-hidden rounded-2xl border border-border-subtle bg-white p-5">
                  <FootprintsCardBlueprint
                    cities={previewCities}
                    mode={fpMode}
                    landmarks={settings.home_footprints_landmarks}
                    opacity={bpOpacity}
                    compact
                  />
                  <div className="relative z-10">
                    <div
                      className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-outline"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      <span>Footprints</span>
                      <span className="material-symbols-outlined text-[14px]">east</span>
                    </div>
                    <div
                      className="mt-3 text-3xl font-normal tabular-nums text-primary"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      21
                    </div>
                  </div>
                  <p className="relative z-10 mt-6 truncate text-xs text-on-surface-variant">
                    {previewCities.join(" · ")}
                  </p>
                </div>

                <div className="group relative flex min-h-[205px] flex-col justify-between overflow-hidden rounded-2xl border border-border-subtle bg-white p-5">
                  <EquipmentCardBlueprint
                    blueprintId={eqId}
                    brand={settings.home_equipment_blueprint_brand}
                    focal={settings.home_equipment_blueprint_focal}
                    aperture={settings.home_equipment_blueprint_aperture}
                    opacity={bpOpacity}
                    compact
                  />
                  <div className="relative z-10">
                    <div
                      className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-outline"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      <span>Equipment</span>
                      <span className="material-symbols-outlined text-[14px]">east</span>
                    </div>
                    <div
                      className="mt-3 text-3xl font-normal tabular-nums text-primary"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      32
                    </div>
                  </div>
                  <ul className="relative z-10 mt-6 space-y-0.5 text-[11px] font-mono text-on-surface-variant">
                    <li>ILCE-7CM2</li>
                    <li>X-E4</li>
                    <li>Xiaomi 15</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* 1. 足迹卡片地标配置 */}
            <div className="rounded-xl border border-border-subtle bg-surface-container-low/40 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-medium text-primary">足迹卡片 · 城市地标建筑立面</div>
                  <div className="mt-0.5 text-xs text-outline">
                    自动模式按照片热门城市从内置 14 座地标库匹配；也可自选最多 4 座地标或切换世界天际线
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    { id: "auto", label: "智能匹配", desc: "按照片城市自动生成" },
                    { id: "custom", label: "自选地标", desc: "从 14 座地标任选 1–4 座" },
                    { id: "world", label: "世界天际线", desc: "伦敦·巴黎·东京·纽约" },
                    { id: "none", label: "隐藏蓝图", desc: "极简纯文字卡片" },
                  ] as const
                ).map((item) => {
                  const active = fpMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => patch({ home_footprints_blueprint_mode: item.id })}
                      className={`rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer ${
                        active
                          ? "border-primary bg-primary text-white shadow-sm"
                          : "border-border-subtle bg-surface text-primary hover:border-primary/40"
                      }`}
                    >
                      <div className="text-xs font-medium">{item.label}</div>
                      <div className={`mt-0.5 text-[11px] ${active ? "text-white/75" : "text-outline"}`}>
                        {item.desc}
                      </div>
                    </button>
                  );
                })}
              </div>

              {fpMode === "custom" && (
                <div className="space-y-3 border-t border-border-subtle/70 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-outline">快速组合：</span>
                      {LANDMARK_COMBO_PRESETS.map((combo) => (
                        <button
                          key={combo.name}
                          type="button"
                          onClick={() => patch({ home_footprints_landmarks: combo.keys.join(",") })}
                          className="rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 text-[11px] text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
                        >
                          {combo.name}
                        </button>
                      ))}
                    </div>
                    <span className="font-mono text-[11px] text-outline">
                      已选 {selectedLandmarks.length} / 4
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-medium text-outline">中国地标（{cnLandmarks.length}）</div>
                    <div className="flex flex-wrap gap-1.5">
                      {cnLandmarks.map((item) => {
                        const active = selectedLandmarks.includes(item.key);
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => toggleLandmark(item.key)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                              active
                                ? "border-primary bg-primary text-white"
                                : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
                            }`}
                          >
                            <span className="font-medium">{item.cityZh}</span>
                            <span className={`text-[11px] ${active ? "text-white/75" : "text-outline"}`}>
                              {item.landmarkZh}
                            </span>
                            <span className={`font-mono text-[10px] ${active ? "text-white/60" : "text-outline/70"}`}>
                              {item.code}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-medium text-outline">世界地标（{worldLandmarks.length}）</div>
                    <div className="flex flex-wrap gap-1.5">
                      {worldLandmarks.map((item) => {
                        const active = selectedLandmarks.includes(item.key);
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => toggleLandmark(item.key)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                              active
                                ? "border-primary bg-primary text-white"
                                : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
                            }`}
                          >
                            <span className="font-medium">{item.cityZh}</span>
                            <span className={`text-[11px] ${active ? "text-white/75" : "text-outline"}`}>
                              {item.landmarkZh}
                            </span>
                            <span className={`font-mono text-[10px] ${active ? "text-white/60" : "text-outline/70"}`}>
                              {item.code}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. 器材卡片蓝图选择与铭文定制 */}
            <div className="rounded-xl border border-border-subtle bg-surface-container-low/40 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-medium text-primary">器材卡片 · 光学与机身工程蓝图</div>
                  <div className="mt-0.5 text-xs text-outline">
                    内置 {EQUIPMENT_BLUEPRINT_CATALOG.length - 1} 款电影镜头、摄影镜头、微单/中画幅/影像手机与光学图谱 CAD 蓝图
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1 rounded-full border border-border-subtle bg-surface p-0.5">
                  {(
                    [
                      { id: "all", label: `全部 (${EQUIPMENT_BLUEPRINT_CATALOG.length})` },
                      { id: "lens", label: `镜头 (${EQUIPMENT_BLUEPRINT_CATALOG.filter((i) => i.category === "lens").length})` },
                      { id: "camera", label: `机身/手机 (${EQUIPMENT_BLUEPRINT_CATALOG.filter((i) => i.category === "camera").length})` },
                      { id: "optical", label: "光学/隐藏" },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setBlueprintCategory(cat.id)}
                      className={`rounded-full px-2.5 py-1 text-[11px] transition-colors cursor-pointer ${
                        blueprintCategory === cat.id
                          ? "bg-primary text-white"
                          : "text-on-surface-variant hover:text-primary"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid max-h-[280px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-4">
                {(blueprintCategory === "all"
                  ? EQUIPMENT_BLUEPRINT_CATALOG
                  : EQUIPMENT_BLUEPRINT_CATALOG.filter((item) => item.category === blueprintCategory)
                ).map((item) => {
                  const active = eqId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => patch({ home_equipment_blueprint: item.id })}
                      className={`rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                        active
                          ? "border-primary bg-primary text-white shadow-sm"
                          : "border-border-subtle bg-surface text-primary hover:border-primary/40"
                      }`}
                    >
                      <div className="truncate text-xs font-medium">{item.name}</div>
                      <div className={`mt-0.5 truncate text-[11px] ${active ? "text-white/75" : "text-outline"}`}>
                        {item.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>

              {(eqMeta.engraving.brand || eqMeta.engraving.focal || eqMeta.engraving.aperture) && (
                <div className="grid grid-cols-1 gap-3 border-t border-border-subtle/70 pt-3 sm:grid-cols-3">
                  {eqMeta.engraving.brand && (
                    <TextField
                      value={settings.home_equipment_blueprint_brand}
                      onChange={(v) => patch({ home_equipment_blueprint_brand: v })}
                    >
                      <Label>{eqMeta.category === "camera" || eqId === "camera_body" ? "机身型号铭文" : "镜筒品牌铭文"}</Label>
                      <Input placeholder="DZOFILM" className="font-mono text-xs uppercase" />
                    </TextField>
                  )}
                  {eqMeta.engraving.focal && (
                    <TextField
                      value={settings.home_equipment_blueprint_focal}
                      onChange={(v) => patch({ home_equipment_blueprint_focal: v })}
                    >
                      <Label>焦段铭文</Label>
                      <Input placeholder="45" className="font-mono text-xs" />
                    </TextField>
                  )}
                  {eqMeta.engraving.aperture && (
                    <TextField
                      value={settings.home_equipment_blueprint_aperture}
                      onChange={(v) => patch({ home_equipment_blueprint_aperture: v })}
                    >
                      <Label>光圈 / T 档铭文</Label>
                      <Input placeholder="T2.1" className="font-mono text-xs" />
                    </TextField>
                  )}
                </div>
              )}
            </div>

            {/* 3. 统一线条浓度 */}
            <div className="rounded-xl border border-border-subtle bg-surface-container-low/40 p-4">
              <ParamSlider
                label="蓝图线条浓度（悬停自动加深）"
                min={0.06}
                max={0.35}
                step={0.01}
                value={settings.home_blueprint_opacity || DEFAULT_SETTINGS.home_blueprint_opacity}
                displayValue={`${Math.round(bpOpacity * 100)}%`}
                onChange={(v) => patch({ home_blueprint_opacity: v })}
              />
            </div>
          </CollapsibleModule>
        );
      })()}

      {/* 06 · 站内功能开关 */}
      {show("features") && (
        <CollapsibleModule
          index="06"
          title="功能与交互开关"
          expanded={isExpanded("features")}
          onToggle={() => toggleModule("features")}
          summary={
            <div className="inline-flex items-center gap-2 font-mono text-[11px]">
              <span>{enabledFeaturesCount} / 5 已开启</span>
              <span
                className="h-2.5 w-2.5 rounded-full border border-white/80"
                style={{ background: settings.scroll_progress_color || DEFAULT_SETTINGS.scroll_progress_color }}
              />
            </div>
          }
          headerRight={
            isExpanded("features") ? (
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
                重置
              </Button>
            ) : null
          }
        >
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
                  note: "控制照片详情页与灯箱的画框装裱按钮",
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
        </CollapsibleModule>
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
