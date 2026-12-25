import type { CSSProperties } from "react";
import {
  ApertureIrisBlueprint,
  CameraBodyBlueprint,
  CineLensBlueprint,
  OpticalSectionBlueprint,
} from "@/components/OpticalBlueprints";
import {
  SgImagePancakeBlueprint,
  SigmaArtPrimeBlueprint,
  SigmaArtZoomBlueprint,
  SigmaISeriesBlueprint,
  SigmaTelephotoZoomBlueprint,
  SonyPowerZoomBlueprint,
  ViltroxProPrimeBlueprint,
} from "@/components/LensBlueprints";
import {
  CityLandmarksBlueprint,
  parseLandmarkKeys,
  type FootprintsBlueprintMode,
} from "@/components/CityLandmarksBlueprint";

export type EquipmentBlueprintId =
  | "cine_dzofilm"
  | "sigma_iseries"
  | "sigma_art_prime"
  | "sigma_art_zoom"
  | "sigma_telephoto"
  | "viltrox_pro"
  | "sony_pz"
  | "sg_pancake"
  | "optical_section"
  | "aperture_iris"
  | "camera_body"
  | "none";

export interface EquipmentBlueprintMeta {
  id: EquipmentBlueprintId;
  name: string;
  subtitle: string;
  engraving: {
    brand?: boolean;
    focal?: boolean;
    aperture?: boolean;
  };
}

export interface HomeBlueprintsConfig {
  footprintsMode?: string;
  footprintsLandmarks?: string;
  equipmentBlueprint?: string;
  equipmentBrand?: string;
  equipmentFocal?: string;
  equipmentAperture?: string;
  opacity?: string;
}

export const EQUIPMENT_BLUEPRINT_CATALOG: EquipmentBlueprintMeta[] = [
  {
    id: "cine_dzofilm",
    name: "东正电影镜头",
    subtitle: "DZOFILM 完整尺寸链",
    engraving: { brand: true, focal: true, aperture: true },
  },
  {
    id: "sigma_iseries",
    name: "适马 I-Series",
    subtitle: "全金属滚花定焦",
    engraving: { focal: true, aperture: true },
  },
  {
    id: "sigma_art_prime",
    name: "适马 Art 定焦",
    subtitle: "大光圈定焦工程图",
    engraving: { focal: true, aperture: true },
  },
  {
    id: "sigma_art_zoom",
    name: "适马 Art 变焦",
    subtitle: "大三元标准变焦",
    engraving: { focal: true, aperture: true },
  },
  {
    id: "sigma_telephoto",
    name: "适马长焦变焦",
    subtitle: "望远变焦三脚架环",
    engraving: { focal: true, aperture: true },
  },
  {
    id: "viltrox_pro",
    name: "唯卓仕 Pro 定焦",
    subtitle: "大光圈自动定焦",
    engraving: { brand: true, focal: true, aperture: true },
  },
  {
    id: "sony_pz",
    name: "索尼电动变焦",
    subtitle: "紧凑型 PZ 变焦",
    engraving: { focal: true, aperture: true },
  },
  {
    id: "sg_pancake",
    name: "饼干手动定焦",
    subtitle: "超薄复古手动镜头",
    engraving: { focal: true, aperture: true },
  },
  {
    id: "optical_section",
    name: "光学镜组剖面",
    subtitle: "11 片 9 组光线路径",
    engraving: {},
  },
  {
    id: "aperture_iris",
    name: "九叶片光圈",
    subtitle: "镜口同心光圈正视",
    engraving: {},
  },
  {
    id: "camera_body",
    name: "全画幅机身",
    subtitle: "微单卡口正视蓝图",
    engraving: { brand: true },
  },
  {
    id: "none",
    name: "不显示蓝图",
    subtitle: "极简纯文字卡片",
    engraving: {},
  },
];

export function parseBlueprintOpacity(raw?: string): number {
  const n = Number.parseFloat(raw || "0.16");
  if (!Number.isFinite(n)) return 0.16;
  return Math.max(0.06, Math.min(0.35, n));
}

export function normalizeFootprintsMode(raw?: string): FootprintsBlueprintMode {
  if (raw === "custom" || raw === "world" || raw === "none") return raw;
  return "auto";
}

export function normalizeEquipmentBlueprintId(raw?: string): EquipmentBlueprintId {
  const v = (raw || "").trim() as EquipmentBlueprintId;
  if (EQUIPMENT_BLUEPRINT_CATALOG.some((item) => item.id === v)) return v;
  return "cine_dzofilm";
}

function buildOpacityVars(opacity: number): CSSProperties {
  const hoverOpacity = Math.min(0.45, Number((opacity + 0.09).toFixed(2)));
  return {
    "--bp-o": String(opacity),
    "--bp-ho": String(hoverOpacity),
  } as CSSProperties;
}

/**
 * 首页「足迹」索引卡片的城市地标工程蓝图（前台首页 + 后台实时预览共用）
 */
export function FootprintsCardBlueprint({
  cities = [],
  mode = "auto",
  landmarks = "",
  opacity = 0.16,
  compact = false,
}: {
  cities?: string[];
  mode?: string;
  landmarks?: string;
  opacity?: number;
  compact?: boolean;
}) {
  const normalizedMode = normalizeFootprintsMode(mode);
  if (normalizedMode === "none") return null;

  const selected = parseLandmarkKeys(landmarks);
  const posClass = compact
    ? "bottom-[46px] right-2 w-[235px]"
    : "bottom-[66px] right-1.5 w-[162px] sm:bottom-[58px] sm:right-4 sm:w-[278px] md:w-[292px]";

  return (
    <div
      style={buildOpacityVars(opacity)}
      className={`pointer-events-none absolute text-primary [opacity:var(--bp-o)] transition-all duration-700 ease-out group-hover:-translate-y-0.5 group-hover:[opacity:var(--bp-ho)] ${posClass}`}
    >
      <CityLandmarksBlueprint
        cities={cities}
        mode={normalizedMode}
        selectedLandmarks={selected}
        className="h-auto w-full"
      />
    </div>
  );
}

/**
 * 首页「器材」索引卡片的光学/镜头工程蓝图（前台首页 + 后台实时预览共用）
 */
export function EquipmentCardBlueprint({
  blueprintId = "cine_dzofilm",
  brand = "DZOFILM",
  focal = "45",
  aperture = "T2.1",
  opacity = 0.16,
  compact = false,
}: {
  blueprintId?: string;
  brand?: string;
  focal?: string;
  aperture?: string;
  opacity?: number;
  compact?: boolean;
}) {
  const id = normalizeEquipmentBlueprintId(blueprintId);
  if (id === "none") return null;

  const cleanBrand = brand.trim() || "DZOFILM";
  const cleanFocal = focal.trim() || "45";
  const cleanAperture = aperture.trim() || "T2.1";
  const focalMm = /mm$/i.test(cleanFocal) ? cleanFocal : `${cleanFocal}mm`;

  const opacityStyle = buildOpacityVars(opacity);
  const hoverMotion =
    id === "aperture_iris"
      ? "group-hover:rotate-12 group-hover:[opacity:var(--bp-ho)]"
      : "group-hover:-translate-y-1 group-hover:[opacity:var(--bp-ho)]";

  const baseWrapper = `pointer-events-none absolute text-primary [opacity:var(--bp-o)] transition-all duration-700 ease-out ${hoverMotion}`;

  switch (id) {
    case "cine_dzofilm":
      return (
        <div
          style={opacityStyle}
          className={`${baseWrapper} ${
            compact
              ? "-bottom-5 -right-1 h-[168px]"
              : "-bottom-6 -right-6 h-[164px] sm:-bottom-5 sm:right-1.5 sm:h-[222px]"
          }`}
        >
          <CineLensBlueprint
            label={cleanBrand}
            focal={cleanFocal}
            aperture={cleanAperture}
            variant={1}
            showDimensions
            className="h-full w-auto"
          />
        </div>
      );
    case "sigma_iseries":
      return (
        <div
          style={opacityStyle}
          className={`${baseWrapper} ${
            compact
              ? "-bottom-4 right-1 h-[160px]"
              : "-bottom-5 -right-3 h-[156px] sm:-bottom-4 sm:right-3 sm:h-[212px]"
          }`}
        >
          <SigmaISeriesBlueprint
            focal={focalMm}
            aperture={cleanAperture}
            showDimensions
            className="h-full w-auto"
          />
        </div>
      );
    case "sigma_art_prime":
      return (
        <div
          style={opacityStyle}
          className={`${baseWrapper} ${
            compact
              ? "-bottom-4 right-1 h-[160px]"
              : "-bottom-5 -right-3 h-[156px] sm:-bottom-4 sm:right-3 sm:h-[212px]"
          }`}
        >
          <SigmaArtPrimeBlueprint
            focal={focalMm}
            aperture={cleanAperture}
            showDimensions
            className="h-full w-auto"
          />
        </div>
      );
    case "sigma_art_zoom":
      return (
        <div
          style={opacityStyle}
          className={`${baseWrapper} ${
            compact
              ? "-bottom-4 right-1 h-[162px]"
              : "-bottom-5 -right-3 h-[156px] sm:-bottom-4 sm:right-3 sm:h-[214px]"
          }`}
        >
          <SigmaArtZoomBlueprint
            focal={focalMm}
            aperture={cleanAperture}
            showDimensions
            className="h-full w-auto"
          />
        </div>
      );
    case "sigma_telephoto":
      return (
        <div
          style={opacityStyle}
          className={`${baseWrapper} ${
            compact
              ? "-bottom-4 right-1 h-[164px]"
              : "-bottom-5 -right-3 h-[158px] sm:-bottom-4 sm:right-3 sm:h-[216px]"
          }`}
        >
          <SigmaTelephotoZoomBlueprint
            focal={focalMm}
            aperture={cleanAperture}
            showDimensions
            className="h-full w-auto"
          />
        </div>
      );
    case "viltrox_pro":
      return (
        <div
          style={opacityStyle}
          className={`${baseWrapper} ${
            compact
              ? "-bottom-4 right-1 h-[160px]"
              : "-bottom-5 -right-3 h-[156px] sm:-bottom-4 sm:right-3 sm:h-[212px]"
          }`}
        >
          <ViltroxProPrimeBlueprint
            brandText={cleanBrand}
            modelCode={`AF ${cleanFocal.replace(/mm$/i, "")}/${cleanAperture.replace(/^[fFtT]\/?/, "")} PRO`}
            maxAperture={cleanAperture.replace(/^[fFtT]\/?/, "")}
            showDimensions
            className="h-full w-auto"
          />
        </div>
      );
    case "sony_pz":
      return (
        <div
          style={opacityStyle}
          className={`${baseWrapper} ${
            compact
              ? "-bottom-3 right-1 h-[150px]"
              : "-bottom-4 -right-2 h-[148px] sm:-bottom-3 sm:right-3 sm:h-[196px]"
          }`}
        >
          <SonyPowerZoomBlueprint
            modelHint={`${focalMm} ${cleanAperture}`}
            showDimensions
            className="h-full w-auto"
          />
        </div>
      );
    case "sg_pancake":
      return (
        <div
          style={opacityStyle}
          className={`${baseWrapper} ${
            compact
              ? "bottom-2 right-2 h-[126px]"
              : "bottom-1 -right-2 h-[124px] sm:bottom-3 sm:right-4 sm:h-[168px]"
          }`}
        >
          <SgImagePancakeBlueprint
            focal={focalMm}
            aperture={cleanAperture}
            showDimensions
            className="h-full w-auto"
          />
        </div>
      );
    case "optical_section":
      return (
        <div
          style={opacityStyle}
          className={`${baseWrapper} ${
            compact
              ? "bottom-5 right-2 w-[210px]"
              : "bottom-8 -right-4 w-[178px] sm:bottom-8 sm:right-3 sm:w-[258px]"
          }`}
        >
          <OpticalSectionBlueprint className="h-auto w-full" />
        </div>
      );
    case "aperture_iris":
      return (
        <div
          style={opacityStyle}
          className={`${baseWrapper} ${
            compact
              ? "-bottom-6 -right-6 h-36 w-36"
              : "-bottom-8 -right-8 h-36 w-36 sm:-bottom-8 sm:-right-8 sm:h-48 sm:w-48"
          }`}
        >
          <ApertureIrisBlueprint className="h-full w-full" />
        </div>
      );
    case "camera_body":
      return (
        <div
          style={opacityStyle}
          className={`${baseWrapper} ${
            compact
              ? "bottom-3 right-2 w-[172px]"
              : "bottom-4 -right-3 w-[156px] sm:bottom-5 sm:right-3 sm:w-[218px]"
          }`}
        >
          <CameraBodyBlueprint model={cleanBrand} className="h-auto w-full" />
        </div>
      );
  }
}
