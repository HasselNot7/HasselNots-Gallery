import type { CSSProperties } from "react";
import {
  ApertureIrisBlueprint,
  CameraBodyBlueprint,
  CineLensBlueprint,
  OpticalSectionBlueprint,
} from "@/components/OpticalBlueprints";
import {
  CanonRFRedRingBlueprint,
  FujinonGFPrimeBlueprint,
  FujinonGFZoomBlueprint,
  LeicaSummiluxMBlueprint,
  MinoltaVintageZoomBlueprint,
  NikonZSRingBlueprint,
  NiSiAthenaCineBlueprint,
  SgImagePancakeBlueprint,
  Sigma2870ContempBlueprint,
  Sigma85ArtBlueprint,
  SigmaArtPrimeBlueprint,
  SigmaArtZoomBlueprint,
  SigmaISeriesBlueprint,
  SigmaTelephotoZoomBlueprint,
  SonyBlackTelephotoBlueprint,
  SonyGMTelephotoBlueprint,
  SonyPowerZoomBlueprint,
  TamronDiIIIBlueprint,
  TTArtisanCompactAFBlueprint,
  ViltroxProPrimeBlueprint,
  ZeissOtusBlueprint,
} from "@/components/LensBlueprints";
import {
  CanonRBodyBlueprint,
  FujiGfxBodyBlueprint,
  FujiRangefinderBlueprint,
  FujiX100CompactBlueprint,
  FujiXTClassicBlueprint,
  HasselbladXBodyBlueprint,
  IPhoneProTripleBlueprint,
  LeicaMRangefinderBlueprint,
  LgFlushPhoneBlueprint,
  LumixSBodyBlueprint,
  NikonZBodyBlueprint,
  NikonZfRetroBlueprint,
  RicohGRCompactBlueprint,
  SigmaFpModularBlueprint,
  SonyAlphaPrismBlueprint,
  SonyCompactBodyBlueprint,
  SonyNexRangefinderBlueprint,
  XiaomiSquareLeicaBlueprint,
  XiaomiUltraPeriscopeBlueprint,
} from "@/components/CameraBlueprints";
import {
  CityLandmarksBlueprint,
  parseLandmarkKeys,
  type FootprintsBlueprintMode,
} from "@/components/CityLandmarksBlueprint";

export type EquipmentBlueprintCategory = "lens" | "camera" | "optical";

export type EquipmentBlueprintId =
  | "cine_dzofilm"
  | "nisi_athena"
  | "sigma_iseries"
  | "sigma_art_prime"
  | "sigma_85_art"
  | "sigma_art_zoom"
  | "sigma_2870_c"
  | "sigma_telephoto"
  | "sony_gm_tele"
  | "sony_black_tele"
  | "sony_pz"
  | "fuji_gf_prime"
  | "fuji_gf_zoom"
  | "viltrox_pro"
  | "ttartisan_af"
  | "sg_pancake"
  | "minolta_vintage"
  | "leica_summilux"
  | "canon_rf_l"
  | "nikon_z_s"
  | "zeiss_otus"
  | "tamron_g2"
  | "sony_a7c2"
  | "sony_a6700"
  | "sony_a7r"
  | "sony_nex7"
  | "fuji_gfx"
  | "fuji_xe4"
  | "fuji_xt5"
  | "fuji_x100"
  | "lumix_s1r2"
  | "leica_m11"
  | "hasselblad_x2d"
  | "canon_r5"
  | "nikon_z8"
  | "nikon_zf"
  | "ricoh_gr"
  | "sigma_fp"
  | "xiaomi_15"
  | "xiaomi_10u"
  | "iphone_pro"
  | "lg_g8"
  | "optical_section"
  | "aperture_iris"
  | "camera_body"
  | "none";

export interface EquipmentBlueprintMeta {
  id: EquipmentBlueprintId;
  category: EquipmentBlueprintCategory;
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
  // 电影与摄影镜头
  { id: "cine_dzofilm", category: "lens", name: "东正电影镜头", subtitle: "DZOFILM 完整尺寸链", engraving: { brand: true, focal: true, aperture: true } },
  { id: "nisi_athena", category: "lens", name: "NiSi Athena", subtitle: "电影定焦 + 后插滤镜", engraving: { focal: true, aperture: true } },
  { id: "sigma_iseries", category: "lens", name: "适马 I-Series", subtitle: "35/50mm F2 全金属定焦", engraving: { focal: true, aperture: true } },
  { id: "sigma_art_prime", category: "lens", name: "适马 35 Art II", subtitle: "35mm F1.4 DG II 莲花罩", engraving: { focal: true, aperture: true } },
  { id: "sigma_85_art", category: "lens", name: "适马 85 Art", subtitle: "85mm F1.4 直筒大遮光罩", engraving: { focal: true, aperture: true } },
  { id: "sigma_art_zoom", category: "lens", name: "适马 24-70 Art II", subtitle: "大三元 / 17-40 变焦", engraving: { focal: true, aperture: true } },
  { id: "sigma_2870_c", category: "lens", name: "适马 28-70 C", subtitle: "轻量化 F2.8 无光圈环", engraving: { focal: true, aperture: true } },
  { id: "sigma_telephoto", category: "lens", name: "适马长焦变焦", subtitle: "Sports 望远三脚架环", engraving: { focal: true, aperture: true } },
  { id: "sony_gm_tele", category: "lens", name: "索尼 GM 白炮", subtitle: "100-400 GM 悬臂脚座", engraving: { focal: true, aperture: true } },
  { id: "sony_black_tele", category: "lens", name: "索尼黑筒长焦", subtitle: "100-400 F5.6-8 OSS", engraving: { focal: true, aperture: true } },
  { id: "sony_pz", category: "lens", name: "索尼电动变焦", subtitle: "E PZ 18-105 G", engraving: { focal: true, aperture: true } },
  { id: "fuji_gf_prime", category: "lens", name: "富士 GF 定焦", subtitle: "中画幅 GF80 F1.7", engraving: { focal: true, aperture: true } },
  { id: "fuji_gf_zoom", category: "lens", name: "富士 GF 变焦", subtitle: "中画幅 GF45-100 F4", engraving: { focal: true, aperture: true } },
  { id: "viltrox_pro", category: "lens", name: "唯卓仕 Pro", subtitle: "大光圈自动定焦", engraving: { brand: true, focal: true, aperture: true } },
  { id: "ttartisan_af", category: "lens", name: "铭匠 AF 定焦", subtitle: "AF 35mm F1.8 II", engraving: { focal: true, aperture: true } },
  { id: "sg_pancake", category: "lens", name: "深光饼干头", subtitle: "SG 25/1.8 超薄手动", engraving: { focal: true, aperture: true } },
  { id: "minolta_vintage", category: "lens", name: "美能达复古长焦", subtitle: "AF 100-300 距离窗", engraving: { focal: true, aperture: true } },
  { id: "leica_summilux", category: "lens", name: "徕卡 Summilux", subtitle: "M 旁轴月牙拨柄", engraving: { focal: true, aperture: true } },
  { id: "canon_rf_l", category: "lens", name: "佳能 RF 红圈", subtitle: "RF L 菱形控制环", engraving: { focal: true, aperture: true } },
  { id: "nikon_z_s", category: "lens", name: "尼康 Z S-Line", subtitle: "NIKKOR Z OLED 小屏", engraving: { focal: true, aperture: true } },
  { id: "zeiss_otus", category: "lens", name: "蔡司 Otus", subtitle: "雕塑流线手动定焦", engraving: { focal: true, aperture: true } },
  { id: "tamron_g2", category: "lens", name: "腾龙 G2 变焦", subtitle: "Di III VXD 辉耀环", engraving: { focal: true, aperture: true } },

  // 相机机身与影像手机
  { id: "sony_a7c2", category: "camera", name: "Sony α7C II", subtitle: "紧凑平顶全画幅", engraving: { brand: true } },
  { id: "sony_a6700", category: "camera", name: "Sony α6700", subtitle: "旗舰 APS-C 微单", engraving: { brand: true } },
  { id: "sony_a7r", category: "camera", name: "Sony α7R V", subtitle: "军舰部高像素微单", engraving: { brand: true } },
  { id: "sony_nex7", category: "camera", name: "Sony NEX-7", subtitle: "经典 Tri-Navi 微单", engraving: { brand: true } },
  { id: "fuji_gfx", category: "camera", name: "富士 GFX100S II", subtitle: "44×33 中画幅机身", engraving: { brand: true } },
  { id: "fuji_xe4", category: "camera", name: "富士 X-E4", subtitle: "极简平顶旁轴微单", engraving: { brand: true } },
  { id: "fuji_xt5", category: "camera", name: "富士 X-T5", subtitle: "经典三拨盘复古机身", engraving: { brand: true } },
  { id: "fuji_x100", category: "camera", name: "富士 X100VI", subtitle: "混合旁轴固定定焦", engraving: { brand: true } },
  { id: "lumix_s1r2", category: "camera", name: "LUMIX S1R II", subtitle: "L 卡口双转盘机身", engraving: { brand: true } },
  { id: "leica_m11", category: "camera", name: "Leica M11", subtitle: "经典三窗旁轴机身", engraving: { brand: true } },
  { id: "hasselblad_x2d", category: "camera", name: "哈苏 X2D 100C", subtitle: "北欧铝块中画幅", engraving: { brand: true } },
  { id: "canon_r5", category: "camera", name: "Canon EOS R5", subtitle: "流线五棱镜 RF 机身", engraving: { brand: true } },
  { id: "nikon_z8", category: "camera", name: "Nikon Z8", subtitle: "55mm 大卡口旗舰", engraving: { brand: true } },
  { id: "nikon_zf", category: "camera", name: "Nikon Zf", subtitle: "FM2 复古黄铜拨盘", engraving: { brand: true } },
  { id: "ricoh_gr", category: "camera", name: "理光 GR III", subtitle: "口袋街拍卡片机", engraving: { brand: true } },
  { id: "sigma_fp", category: "camera", name: "Sigma fp L", subtitle: "模块化全画幅方块", engraving: { brand: true } },
  { id: "xiaomi_15", category: "camera", name: "Xiaomi 15", subtitle: "徕卡三摄方阵手机", engraving: { brand: true } },
  { id: "xiaomi_10u", category: "camera", name: "Xiaomi 10 Ultra", subtitle: "120X 潜望四摄旗舰", engraving: { brand: true } },
  { id: "iphone_pro", category: "camera", name: "iPhone Pro", subtitle: "三摄高原影像手机", engraving: { brand: true } },
  { id: "lg_g8", category: "camera", name: "LG G8 ThinQ", subtitle: "纯平横排三摄手机", engraving: { brand: true } },

  // 光学结构与通用
  { id: "optical_section", category: "optical", name: "光学镜组剖面", subtitle: "11 片 9 组光线路径", engraving: {} },
  { id: "aperture_iris", category: "optical", name: "九叶片光圈", subtitle: "镜口同心光圈正视", engraving: {} },
  { id: "camera_body", category: "optical", name: "通用全画幅机身", subtitle: "极简微单卡口蓝图", engraving: { brand: true } },
  { id: "none", category: "optical", name: "不显示蓝图", subtitle: "极简纯文字卡片", engraving: {} },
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
 * 首页「器材」索引卡片的光学 / 镜头 / 机身工程蓝图（前台首页 + 后台实时预览共用）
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
  const tallLensPos = compact
    ? "-bottom-4 right-1 h-[162px]"
    : "-bottom-5 -right-3 h-[156px] sm:-bottom-4 sm:right-3 sm:h-[214px]";
  const shortLensPos = compact
    ? "bottom-1 right-2 h-[142px]"
    : "bottom-0 -right-2 h-[138px] sm:bottom-2 sm:right-4 sm:h-[186px]";
  const cameraPos = compact
    ? "bottom-2 right-2 w-[178px]"
    : "bottom-3 -right-3 w-[154px] sm:bottom-4 sm:right-3 sm:w-[224px]";
  const phonePos = compact
    ? "-bottom-4 right-2 h-[164px]"
    : "-bottom-5 -right-2 h-[156px] sm:-bottom-4 sm:right-4 sm:h-[208px]";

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
          <CineLensBlueprint label={cleanBrand} focal={cleanFocal} aperture={cleanAperture} variant={1} showDimensions className="h-full w-auto" />
        </div>
      );
    case "nisi_athena":
      return <div style={opacityStyle} className={`${baseWrapper} ${shortLensPos}`}><NiSiAthenaCineBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "sigma_iseries":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><SigmaISeriesBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "sigma_art_prime":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><SigmaArtPrimeBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "sigma_85_art":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><Sigma85ArtBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "sigma_art_zoom":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><SigmaArtZoomBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "sigma_2870_c":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><Sigma2870ContempBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "sigma_telephoto":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><SigmaTelephotoZoomBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "sony_gm_tele":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><SonyGMTelephotoBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "sony_black_tele":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><SonyBlackTelephotoBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "sony_pz":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><SonyPowerZoomBlueprint modelHint={`${focalMm} ${cleanAperture}`} showDimensions className="h-full w-auto" /></div>;
    case "fuji_gf_prime":
      return <div style={opacityStyle} className={`${baseWrapper} ${shortLensPos}`}><FujinonGFPrimeBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "fuji_gf_zoom":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><FujinonGFZoomBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "viltrox_pro":
      return (
        <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}>
          <ViltroxProPrimeBlueprint
            brandText={cleanBrand}
            modelCode={`AF ${cleanFocal.replace(/mm$/i, "")}/${cleanAperture.replace(/^[fFtT]\/?/, "")} PRO`}
            maxAperture={cleanAperture.replace(/^[fFtT]\/?/, "")}
            showDimensions
            className="h-full w-auto"
          />
        </div>
      );
    case "ttartisan_af":
      return <div style={opacityStyle} className={`${baseWrapper} ${shortLensPos}`}><TTArtisanCompactAFBlueprint focal={cleanFocal} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "sg_pancake":
      return <div style={opacityStyle} className={`${baseWrapper} ${shortLensPos}`}><SgImagePancakeBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "minolta_vintage":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><MinoltaVintageZoomBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "leica_summilux":
      return <div style={opacityStyle} className={`${baseWrapper} ${shortLensPos}`}><LeicaSummiluxMBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "canon_rf_l":
      return <div style={opacityStyle} className={`${baseWrapper} ${shortLensPos}`}><CanonRFRedRingBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "nikon_z_s":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><NikonZSRingBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "zeiss_otus":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><ZeissOtusBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;
    case "tamron_g2":
      return <div style={opacityStyle} className={`${baseWrapper} ${tallLensPos}`}><TamronDiIIIBlueprint focal={focalMm} aperture={cleanAperture} showDimensions className="h-full w-auto" /></div>;

    // 相机机身与影像手机
    case "sony_a7c2":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><SonyCompactBodyBlueprint variant="a7c2" badge={cleanBrand === "DZOFILM" ? "7C II" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "sony_a6700":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><SonyCompactBodyBlueprint variant="a6700" badge={cleanBrand === "DZOFILM" ? "6700" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "sony_a7r":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><SonyAlphaPrismBlueprint badge={cleanBrand === "DZOFILM" ? "7R V" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "sony_nex7":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><SonyNexRangefinderBlueprint model={cleanBrand === "DZOFILM" ? "NEX-7" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "fuji_gfx":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><FujiGfxBodyBlueprint model={cleanBrand === "DZOFILM" ? "GFX100S II" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "fuji_xe4":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><FujiRangefinderBlueprint model={cleanBrand === "DZOFILM" ? "X-E4" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "fuji_xt5":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><FujiXTClassicBlueprint model={cleanBrand === "DZOFILM" ? "X-T5" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "fuji_x100":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><FujiX100CompactBlueprint model={cleanBrand === "DZOFILM" ? "X100VI" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "lumix_s1r2":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><LumixSBodyBlueprint badge={cleanBrand === "DZOFILM" ? "S1R II" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "leica_m11":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><LeicaMRangefinderBlueprint model={cleanBrand === "DZOFILM" ? "LEICA M11" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "hasselblad_x2d":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><HasselbladXBodyBlueprint model={cleanBrand === "DZOFILM" ? "X2D 100C" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "canon_r5":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><CanonRBodyBlueprint model={cleanBrand === "DZOFILM" ? "EOS R5" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "nikon_z8":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><NikonZBodyBlueprint model={cleanBrand === "DZOFILM" ? "Z8" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "nikon_zf":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><NikonZfRetroBlueprint model={cleanBrand === "DZOFILM" ? "Zf" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "ricoh_gr":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><RicohGRCompactBlueprint model={cleanBrand === "DZOFILM" ? "GR III" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "sigma_fp":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><SigmaFpModularBlueprint model={cleanBrand === "DZOFILM" ? "SIGMA fp L" : cleanBrand} showDimensions className="h-auto w-full" /></div>;
    case "xiaomi_15":
      return <div style={opacityStyle} className={`${baseWrapper} ${phonePos}`}><XiaomiSquareLeicaBlueprint model={cleanBrand === "DZOFILM" ? "XIAOMI 15" : cleanBrand} showDimensions className="h-full w-auto" /></div>;
    case "xiaomi_10u":
      return <div style={opacityStyle} className={`${baseWrapper} ${phonePos}`}><XiaomiUltraPeriscopeBlueprint model={cleanBrand === "DZOFILM" ? "XIAOMI 10 ULTRA" : cleanBrand} showDimensions className="h-full w-auto" /></div>;
    case "iphone_pro":
      return <div style={opacityStyle} className={`${baseWrapper} ${phonePos}`}><IPhoneProTripleBlueprint model={cleanBrand === "DZOFILM" ? "IPHONE 16 PRO" : cleanBrand} showDimensions className="h-full w-auto" /></div>;
    case "lg_g8":
      return <div style={opacityStyle} className={`${baseWrapper} ${phonePos}`}><LgFlushPhoneBlueprint model={cleanBrand === "DZOFILM" ? "LG G8 THINQ" : cleanBrand} showDimensions className="h-full w-auto" /></div>;

    // 光学结构与通用
    case "optical_section":
      return (
        <div
          style={opacityStyle}
          className={`${baseWrapper} ${
            compact ? "bottom-5 right-2 w-[210px]" : "bottom-8 -right-4 w-[178px] sm:bottom-8 sm:right-3 sm:w-[258px]"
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
            compact ? "-bottom-6 -right-6 h-36 w-36" : "-bottom-8 -right-8 h-36 w-36 sm:-bottom-8 sm:-right-8 sm:h-48 sm:w-48"
          }`}
        >
          <ApertureIrisBlueprint className="h-full w-full" />
        </div>
      );
    case "camera_body":
      return <div style={opacityStyle} className={`${baseWrapper} ${cameraPos}`}><CameraBodyBlueprint model={cleanBrand} className="h-auto w-full" /></div>;
  }
}
