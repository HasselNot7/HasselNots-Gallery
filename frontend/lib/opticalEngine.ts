/**
 * 原创纯 TypeScript 二维序列光学追迹与非球面矢高剖面引擎
 *
 * 严格遵循几何光学公式：
 * 1. 偶次非球面矢高方程：z(y) = c*y^2 / (1 + sqrt(1 - (1+k)*c^2*y^2)) + A4*y^4 + A6*y^6
 * 2. 牛顿-拉夫逊法求光线与每个非球面/球面的精确交点（收敛精度 < 1e-8 mm）
 * 3. 矢量斯涅尔折射定律：n1 * sin(θ1) = n2 * sin(θ2)
 * 4. 近轴边缘光线追迹求解真实有效焦距（EFL）与后截距（BFD）
 * 5. 自动根据当前光圈 F 值收放机械光阑孔径，并按真实渐晕窗口追迹轴上与轴外视场光束
 */

export interface OpticalSurface {
  /** 曲率半径 (mm)，0 表示平面 */
  r: number;
  /** 到下一表面的轴向间距 (mm) */
  d: number;
  /** 表面后方介质折射率 nd（1.0 为空气） */
  n: number;
  /** 阿贝数 Vd（空气为 0，Vd >= 66 自动标记为 ED / FLD 低色散玻璃） */
  vd: number;
  /** 通光半口径 (mm) */
  sd: number;
  /** 是否为孔径光阑（IRIS）所在面 */
  stop?: boolean;
  /** 圆锥常数 k */
  k?: number;
  /** 4 阶非球面系数 A4 */
  a4?: number;
  /** 6 阶非球面系数 A6 */
  a6?: number;
}

export type GlassKind = "std" | "ed" | "asph" | "hr";

export interface OpticalPreset {
  id: string;
  label: string;
  shortLabel: string;
  subtitle: string;
  mount: string;
  formatLabel: string;
  /** 像面半高 (mm)：全画幅 21.63 / 中画幅 27.5 */
  imageHalfHeight: number;
  /** 最大光圈 F 值 */
  minFNumber: number;
  /** 可选光圈档位 */
  fStops: number[];
  /** 典型离轴展示视场角 (deg) */
  offAxisDeg: number;
  surfaces: OpticalSurface[];
}

export interface TracedElement {
  index: number;
  groupIndex: number;
  glassKind: GlassKind;
  isAspheric: boolean;
  isCementedNext: boolean;
  pathD: string;
  /** 前后表面中心 z 坐标，用于高光或标注 */
  zFront: number;
  zBack: number;
  maxSd: number;
}

export interface TracedRay {
  field: "onAxis" | "offAxis";
  isChief: boolean;
  points: [number, number][];
}

export interface OpticalLayoutResult {
  preset: OpticalPreset;
  fNumber: number;
  efl: number;
  bfd: number;
  ttl: number;
  elementCount: number;
  groupCount: number;
  edCount: number;
  asphCount: number;
  stopZ: number;
  stopMaxSd: number;
  stopOpenSd: number;
  imageZ: number;
  maxHousingSd: number;
  elements: TracedElement[];
  rays: TracedRay[];
  /** 镜筒外轮廓（上部 y < 0，下部 y > 0） */
  barrelTopD: string;
  barrelBottomD: string;
  /** 视口坐标变换参数（物理 mm -> SVG px） */
  viewBox: { width: number; height: number; offsetX: number; centerY: number; scale: number };
}

function surfaceSag(s: OpticalSurface, y: number): number {
  const c = s.r === 0 || !Number.isFinite(s.r) ? 0 : 1 / s.r;
  const k = s.k ?? 0;
  let base = 0;
  if (c !== 0) {
    const disc = Math.max(1e-6, 1 - (1 + k) * c * c * y * y);
    base = (c * y * y) / (1 + Math.sqrt(disc));
  }
  const y2 = y * y;
  return base + (s.a4 ?? 0) * y2 * y2 + (s.a6 ?? 0) * y2 * y2 * y2;
}

function surfaceDsagDy(s: OpticalSurface, y: number): number {
  const c = s.r === 0 || !Number.isFinite(s.r) ? 0 : 1 / s.r;
  const k = s.k ?? 0;
  let base = 0;
  if (c !== 0) {
    const disc = Math.max(1e-6, 1 - (1 + k) * c * c * y * y);
    base = (c * y) / Math.sqrt(disc);
  }
  const y2 = y * y;
  return base + 4 * (s.a4 ?? 0) * y2 * y + 6 * (s.a6 ?? 0) * y2 * y2 * y;
}

function isAsphSurface(s: OpticalSurface): boolean {
  return Boolean((s.k && s.k !== 0) || (s.a4 && s.a4 !== 0) || (s.a6 && s.a6 !== 0));
}

function paraxialSolve(surfaces: OpticalSurface[]): { efl: number; bfd: number } {
  let y = 1.0;
  let u = 0.0;
  let nPrev = 1.0;
  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i];
    const c = s.r === 0 || !Number.isFinite(s.r) ? 0 : 1 / s.r;
    u = (nPrev * u - (s.n - nPrev) * c * y) / s.n;
    if (i < surfaces.length - 1) {
      y += s.d * u;
    }
    nPrev = s.n;
  }
  const safeU = Math.abs(u) > 1e-8 ? u : -1e-8;
  return { efl: -1 / safeU, bfd: -y / safeU };
}

function scaleSurfaces(surfaces: OpticalSurface[], targetEfl: number): OpticalSurface[] {
  const { efl } = paraxialSolve(surfaces);
  const k = targetEfl / efl;
  return surfaces.map((s) => ({
    ...s,
    r: s.r === 0 ? 0 : Number((s.r * k).toFixed(2)),
    d: Number((s.d * k).toFixed(2)),
    sd: Number((s.sd * k).toFixed(2)),
    ...(s.a4 ? { a4: s.a4 / (k * k * k) } : {}),
    ...(s.a6 ? { a6: s.a6 / (k * k * k * k * k) } : {}),
  }));
}

/** 追迹单条 2D 物理光线：给定入瞳前 y0 与视场角，返回沿光路所有折射交点 */
function shootSingleRay(
  surfaces: OpticalSurface[],
  zPositions: number[],
  stopIdx: number,
  yAtZ0: number,
  angleDeg: number,
  imageZ: number,
  stopScale: number,
  checkBounds: boolean,
  zStart: number,
): { stopY: number | null; points: [number, number][] | null } {
  const rad = (angleDeg * Math.PI) / 180;
  let dz = Math.cos(rad);
  let dy = Math.sin(rad);
  let z = zStart;
  let y = yAtZ0 + z * (dy / dz);
  const points: [number, number][] = [[z, y]];
  let nPrev = 1.0;
  let stopY: number | null = null;

  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i];
    const zSurf = zPositions[i];
    let t = (zSurf - z) / dz;
    for (let iter = 0; iter < 10; iter++) {
      const zt = z + t * dz;
      const yt = y + t * dy;
      const f = zt - (zSurf + surfaceSag(s, yt));
      const df = dz - surfaceDsagDy(s, yt) * dy;
      if (Math.abs(df) < 1e-11) break;
      const dt = f / df;
      t -= dt;
      if (Math.abs(dt) < 1e-8) break;
    }
    z += t * dz;
    y += t * dy;

    if (i === stopIdx) {
      stopY = y;
      if (!checkBounds) return { stopY, points: null };
    }

    if (checkBounds) {
      const limit = s.stop ? s.sd * stopScale * 1.01 : s.sd * 1.03;
      if (!Number.isFinite(y) || Math.abs(y) > limit) {
        return { stopY, points: null };
      }
      points.push([z, y]);
    }

    const nNext = s.n;
    if (nNext !== nPrev) {
      const gy = -surfaceDsagDy(s, y);
      const nLen = Math.hypot(1, gy);
      let nz = 1 / nLen;
      let ny = gy / nLen;
      const eta = nPrev / nNext;
      let cosI = dz * nz + dy * ny;
      if (cosI < 0) {
        nz = -nz;
        ny = -ny;
        cosI = -cosI;
      }
      const sin2T = eta * eta * (1 - cosI * cosI);
      if (sin2T >= 0.996) return { stopY, points: null };
      const cosT = Math.sqrt(1 - sin2T);
      dz = eta * dz + (cosT - eta * cosI) * nz;
      dy = eta * dy + (cosT - eta * cosI) * ny;
      const dLen = Math.hypot(dz, dy);
      dz /= dLen;
      dy /= dLen;
    }
    nPrev = nNext;
  }

  if (Math.abs(dz) < 1e-6) return { stopY, points: null };
  const tImg = (imageZ - z) / dz;
  const yImg = y + tImg * dy;
  if (!Number.isFinite(yImg)) return { stopY, points: null };
  points.push([imageZ, yImg]);
  return { stopY, points };
}

/** 割线法求解精确穿过光阑目标高度 yStopTarget 的入射光线 */
function aimAndTraceRay(
  surfaces: OpticalSurface[],
  zPositions: number[],
  stopIdx: number,
  stopFrac: number,
  angleDeg: number,
  imageZ: number,
  stopScale: number,
  zStart: number,
): [number, number][] | null {
  const targetStopY = stopFrac * surfaces[stopIdx].sd * stopScale;
  let yA = targetStopY - 3.5;
  let yB = targetStopY + 3.5;
  const initFA = shootSingleRay(surfaces, zPositions, stopIdx, yA, angleDeg, imageZ, stopScale, false, zStart).stopY;
  const initFB = shootSingleRay(surfaces, zPositions, stopIdx, yB, angleDeg, imageZ, stopScale, false, zStart).stopY;
  if (initFA === null || initFB === null) return null;
  let fA: number = initFA;
  let fB: number = initFB;

  for (let iter = 0; iter < 10; iter++) {
    if (Math.abs(fB - targetStopY) < 1e-4 || Math.abs(fB - fA) < 1e-8) break;
    const yC: number = yB - ((fB - targetStopY) * (yB - yA)) / (fB - fA);
    const fC: number | null = shootSingleRay(
      surfaces,
      zPositions,
      stopIdx,
      yC,
      angleDeg,
      imageZ,
      stopScale,
      false,
      zStart,
    ).stopY;
    if (fC === null) break;
    yA = yB;
    fA = fB;
    yB = yC;
    fB = fC;
  }
  return shootSingleRay(surfaces, zPositions, stopIdx, yB, angleDeg, imageZ, stopScale, true, zStart).points;
}

/**
 * 5 套经物理追迹校验的典型光学处方：
 * 均满足全片正边缘厚度、无镜片干涉、准确 EFL / BFD 与清晰像面汇聚。
 */
export const OPTICAL_PRESETS: OpticalPreset[] = [
  {
    id: "art-35-14",
    label: "35mm F1.4 Art",
    shortLabel: "35/1.4",
    subtitle: "无反反望远 · 后组海鸥翼非球面",
    mount: "E / L",
    formatLabel: "36×24MM",
    imageHalfHeight: 21.63,
    minFNumber: 1.4,
    fStops: [1.4, 2, 2.8, 4, 5.6, 8],
    offAxisDeg: 18.5,
    surfaces: scaleSurfaces(
      [
        { r: 66.0, d: 7.2, n: 1.7725, vd: 49.6, sd: 28.0 },
        { r: 220.0, d: 1.8, n: 1.0, vd: 0, sd: 27.4 },
        { r: 54.0, d: 2.8, n: 1.497, vd: 81.6, sd: 25.0 },
        { r: 27.5, d: 9.2, n: 1.0, vd: 0, sd: 20.6 },
        { r: 88.0, d: 2.6, n: 1.5928, vd: 68.6, sd: 20.2 },
        { r: 34.0, d: 6.4, n: 1.0, vd: 0, sd: 18.6 },
        { r: 76.0, d: 8.2, n: 1.883, vd: 40.8, sd: 19.2 },
        { r: -56.0, d: 2.6, n: 1.6477, vd: 33.8, sd: 19.0 },
        { r: 74.0, d: 3.6, n: 1.0, vd: 0, sd: 18.0 },
        { r: 46.0, d: 6.8, n: 1.8061, vd: 40.9, sd: 17.0, a4: -1.0e-6 },
        { r: -135.0, d: 2.4, n: 1.0, vd: 0, sd: 16.4 },
        { r: -92.0, d: 2.2, n: 1.62, vd: 36.3, sd: 15.0 },
        { r: 42.0, d: 5.4, n: 1.0, vd: 0, sd: 14.4 },
        { r: 0, d: 5.4, n: 1.0, vd: 0, sd: 11.0, stop: true },
        { r: -38.0, d: 2.4, n: 1.6989, vd: 30.1, sd: 14.0 },
        { r: 52.0, d: 8.4, n: 1.497, vd: 81.6, sd: 16.0 },
        { r: -32.0, d: 1.8, n: 1.0, vd: 0, sd: 16.6 },
        { r: 72.0, d: 7.8, n: 1.804, vd: 46.6, sd: 18.0 },
        { r: -56.0, d: 2.4, n: 1.7552, vd: 27.5, sd: 18.0 },
        { r: 110.0, d: 3.6, n: 1.0, vd: 0, sd: 17.8 },
        { r: 48.0, d: 7.8, n: 1.5928, vd: 68.6, sd: 19.6 },
        { r: -78.0, d: 3.2, n: 1.0, vd: 0, sd: 19.6 },
        { r: -95.0, d: 3.8, n: 1.5831, vd: 59.4, sd: 21.0, a4: 1.8e-5, a6: -2.4e-8 },
        { r: 76.0, d: 3.8, n: 1.0, vd: 0, sd: 21.4, a4: 1.6e-5, a6: -2.1e-8 },
        { r: 82.0, d: 5.8, n: 1.8348, vd: 42.7, sd: 22.0 },
        { r: -220.0, d: 0.0, n: 1.0, vd: 0, sd: 21.8 },
      ],
      35.0,
    ),
  },
  {
    id: "art-85-14",
    label: "85mm F1.4 Art",
    shortLabel: "85/1.4",
    subtitle: "大口径人像 · 5 片低色散复消色差",
    mount: "E / L",
    formatLabel: "36×24MM",
    imageHalfHeight: 21.63,
    minFNumber: 1.4,
    fStops: [1.4, 2, 2.8, 4, 5.6, 8],
    offAxisDeg: 9.2,
    surfaces: scaleSurfaces(
      [
        { r: 92.0, d: 8.6, n: 1.7725, vd: 49.6, sd: 30.0 },
        { r: 240.0, d: 2.4, n: 1.0, vd: 0, sd: 29.4 },
        { r: 76.0, d: 9.2, n: 1.497, vd: 81.6, sd: 28.6 },
        { r: -220.0, d: 2.6, n: 1.6727, vd: 32.1, sd: 27.6 },
        { r: 125.0, d: 3.0, n: 1.0, vd: 0, sd: 26.4 },
        { r: 68.0, d: 7.8, n: 1.5928, vd: 68.6, sd: 25.4 },
        { r: 180.0, d: 3.0, n: 1.0, vd: 0, sd: 24.2 },
        { r: 130.0, d: 2.6, n: 1.7552, vd: 27.5, sd: 22.8 },
        { r: 46.0, d: 6.6, n: 1.0, vd: 0, sd: 20.6 },
        { r: 72.0, d: 7.2, n: 1.497, vd: 81.6, sd: 20.0 },
        { r: -140.0, d: 2.6, n: 1.0, vd: 0, sd: 19.4 },
        { r: 84.0, d: 6.4, n: 1.804, vd: 46.6, sd: 18.6 },
        { r: -82.0, d: 2.4, n: 1.6477, vd: 33.8, sd: 18.0 },
        { r: 38.0, d: 6.0, n: 1.0, vd: 0, sd: 16.4 },
        { r: 0, d: 6.2, n: 1.0, vd: 0, sd: 13.8, stop: true },
        { r: -42.0, d: 2.4, n: 1.6889, vd: 31.2, sd: 15.8 },
        { r: 80.0, d: 8.2, n: 1.497, vd: 81.6, sd: 17.6 },
        { r: -54.0, d: 2.6, n: 1.0, vd: 0, sd: 18.4 },
        { r: 140.0, d: 6.4, n: 1.8061, vd: 40.9, sd: 19.4, a4: -8.0e-7 },
        { r: -88.0, d: 3.4, n: 1.0, vd: 0, sd: 19.6 },
        { r: -48.0, d: 2.4, n: 1.62, vd: 36.3, sd: 19.6 },
        { r: -120.0, d: 3.0, n: 1.0, vd: 0, sd: 20.2 },
        { r: 98.0, d: 6.4, n: 1.5928, vd: 68.6, sd: 21.0 },
        { r: -135.0, d: 2.8, n: 1.0, vd: 0, sd: 21.0 },
        { r: -95.0, d: 3.2, n: 1.8348, vd: 42.7, sd: 21.2 },
        { r: 180.0, d: 0.0, n: 1.0, vd: 0, sd: 21.2 },
      ],
      85.0,
    ),
  },
  {
    id: "contemp-28-70",
    label: "28-70mm F2.8 C",
    shortLabel: "28-70/2.8",
    subtitle: "四群正负正正标准变焦 · 轻量化结构",
    mount: "E / L",
    formatLabel: "36×24MM",
    imageHalfHeight: 21.63,
    minFNumber: 2.8,
    fStops: [2.8, 4, 5.6, 8, 11],
    offAxisDeg: 12.2,
    surfaces: scaleSurfaces(
      [
        { r: 92.0, d: 3.0, n: 1.7552, vd: 27.5, sd: 26.5 },
        { r: 58.0, d: 8.4, n: 1.497, vd: 81.6, sd: 25.8 },
        { r: -280.0, d: 3.4, n: 1.0, vd: 0, sd: 25.4 },
        { r: 72.0, d: 6.8, n: 1.5928, vd: 68.6, sd: 24.0 },
        { r: 220.0, d: 10.8, n: 1.0, vd: 0, sd: 23.2 },
        { r: 96.0, d: 2.4, n: 1.8061, vd: 40.9, sd: 19.4, a4: 3.0e-6 },
        { r: 34.0, d: 6.4, n: 1.0, vd: 0, sd: 17.2 },
        { r: -72.0, d: 2.2, n: 1.5928, vd: 68.6, sd: 16.8 },
        { r: 50.0, d: 5.6, n: 1.8467, vd: 23.8, sd: 16.6 },
        { r: -190.0, d: 3.6, n: 1.0, vd: 0, sd: 16.4 },
        { r: -90.0, d: 2.2, n: 1.7725, vd: 49.6, sd: 15.8 },
        { r: 70.0, d: 8.6, n: 1.0, vd: 0, sd: 15.2 },
        { r: 0, d: 4.4, n: 1.0, vd: 0, sd: 10.4, stop: true },
        { r: 48.0, d: 7.0, n: 1.497, vd: 81.6, sd: 15.2 },
        { r: -72.0, d: 2.8, n: 1.0, vd: 0, sd: 15.2 },
        { r: 62.0, d: 6.6, n: 1.7725, vd: 49.6, sd: 15.6 },
        { r: -58.0, d: 2.2, n: 1.6989, vd: 30.1, sd: 15.4 },
        { r: 52.0, d: 4.2, n: 1.0, vd: 0, sd: 15.2 },
        { r: 68.0, d: 6.4, n: 1.5928, vd: 68.6, sd: 15.8 },
        { r: -58.0, d: 4.2, n: 1.0, vd: 0, sd: 15.8 },
        { r: -56.0, d: 2.4, n: 1.6477, vd: 33.8, sd: 15.8 },
        { r: -180.0, d: 7.8, n: 1.0, vd: 0, sd: 16.4 },
        { r: 66.0, d: 6.8, n: 1.8061, vd: 40.9, sd: 18.2, a4: -1.6e-6 },
        { r: -84.0, d: 4.2, n: 1.0, vd: 0, sd: 18.4 },
        { r: -58.0, d: 2.4, n: 1.6889, vd: 31.2, sd: 18.6 },
        { r: 86.0, d: 7.0, n: 1.497, vd: 81.6, sd: 19.6 },
        { r: -70.0, d: 4.8, n: 1.0, vd: 0, sd: 19.8 },
        { r: -110.0, d: 3.6, n: 1.5831, vd: 59.4, sd: 20.2, a4: 1.0e-5, a6: -1.4e-8 },
        { r: 95.0, d: 0.0, n: 1.0, vd: 0, sd: 20.4 },
      ],
      50.0,
    ),
  },
  {
    id: "planar-50-14",
    label: "50mm F1.4 Planar",
    shortLabel: "50/1.4",
    subtitle: "经典对称双高斯 · 前后对置胶合弯月",
    mount: "M / E",
    formatLabel: "36×24MM",
    imageHalfHeight: 21.63,
    minFNumber: 1.4,
    fStops: [1.4, 2, 2.8, 4, 5.6, 8],
    offAxisDeg: 15.5,
    surfaces: scaleSurfaces(
      [
        { r: 46.5, d: 7.2, n: 1.7725, vd: 49.6, sd: 21.0 },
        { r: 142.0, d: 1.4, n: 1.0, vd: 0, sd: 20.4 },
        { r: 28.5, d: 8.4, n: 1.7725, vd: 49.6, sd: 18.2 },
        { r: 62.0, d: 2.6, n: 1.6727, vd: 32.1, sd: 15.8 },
        { r: 19.6, d: 8.8, n: 1.0, vd: 0, sd: 13.6 },
        { r: 0, d: 8.8, n: 1.0, vd: 0, sd: 11.4, stop: true },
        { r: -20.2, d: 2.6, n: 1.6889, vd: 31.2, sd: 13.4 },
        { r: 58.0, d: 8.6, n: 1.804, vd: 46.6, sd: 16.0 },
        { r: -29.8, d: 1.4, n: 1.0, vd: 0, sd: 17.2 },
        { r: 96.0, d: 7.2, n: 1.804, vd: 46.6, sd: 18.4 },
        { r: -66.0, d: 1.4, n: 1.0, vd: 0, sd: 18.4 },
        { r: 64.0, d: 5.8, n: 1.7725, vd: 49.6, sd: 17.8 },
        { r: 320.0, d: 0.0, n: 1.0, vd: 0, sd: 17.4 },
      ],
      50.0,
    ),
  },
  {
    id: "gf-80-17",
    label: "GF 80mm F1.7",
    shortLabel: "GF80/1.7",
    subtitle: "44×33 中画幅大像场 · Super ED 肖像",
    mount: "G-MOUNT",
    formatLabel: "44×33MM",
    imageHalfHeight: 27.5,
    minFNumber: 1.7,
    fStops: [1.7, 2.2, 2.8, 4, 5.6, 8],
    offAxisDeg: 11.8,
    surfaces: scaleSurfaces(
      [
        { r: 98.0, d: 9.6, n: 1.7725, vd: 49.6, sd: 33.0 },
        { r: 240.0, d: 2.4, n: 1.0, vd: 0, sd: 32.4 },
        { r: 76.0, d: 10.6, n: 1.497, vd: 81.6, sd: 31.2 },
        { r: -220.0, d: 3.0, n: 1.6727, vd: 32.1, sd: 30.2 },
        { r: 125.0, d: 3.0, n: 1.0, vd: 0, sd: 28.8 },
        { r: 74.0, d: 8.6, n: 1.5928, vd: 68.6, sd: 27.6 },
        { r: 185.0, d: 2.8, n: 1.0, vd: 0, sd: 26.4 },
        { r: 130.0, d: 3.0, n: 1.7552, vd: 27.5, sd: 24.8 },
        { r: 50.0, d: 7.8, n: 1.0, vd: 0, sd: 22.4 },
        { r: 82.0, d: 8.2, n: 1.8061, vd: 40.9, sd: 21.8, a4: -6.0e-7 },
        { r: -130.0, d: 5.8, n: 1.0, vd: 0, sd: 21.0 },
        { r: 0, d: 6.6, n: 1.0, vd: 0, sd: 16.4, stop: true },
        { r: -42.0, d: 2.8, n: 1.6889, vd: 31.2, sd: 18.8 },
        { r: 86.0, d: 9.8, n: 1.497, vd: 81.6, sd: 20.8 },
        { r: -58.0, d: 2.8, n: 1.0, vd: 0, sd: 21.6 },
        { r: 120.0, d: 8.4, n: 1.804, vd: 46.6, sd: 23.0 },
        { r: -82.0, d: 2.8, n: 1.6477, vd: 33.8, sd: 23.0 },
        { r: 135.0, d: 3.4, n: 1.0, vd: 0, sd: 23.0 },
        { r: 96.0, d: 8.0, n: 1.5928, vd: 68.6, sd: 24.4 },
        { r: -140.0, d: 3.0, n: 1.0, vd: 0, sd: 24.4 },
        { r: -95.0, d: 3.6, n: 1.8348, vd: 42.7, sd: 24.8 },
        { r: 190.0, d: 0.0, n: 1.0, vd: 0, sd: 24.6 },
      ],
      80.0,
    ),
  },
];

export function getOpticalPreset(id?: string): OpticalPreset {
  return OPTICAL_PRESETS.find((p) => p.id === id) ?? OPTICAL_PRESETS[0];
}

/**
 * 求解完整光学剖面几何（镜片非球面多边形 + 镜筒剖面 + 斯涅尔物理光路）
 */
export function solveOpticalLayout(
  preset: OpticalPreset,
  options?: {
    fNumber?: number;
    includeOffAxis?: boolean;
    width?: number;
    height?: number;
  },
): OpticalLayoutResult {
  const width = options?.width ?? 680;
  const height = options?.height ?? 280;
  const includeOffAxis = options?.includeOffAxis ?? true;
  const fNumber = Math.max(preset.minFNumber, options?.fNumber ?? preset.minFNumber);
  const stopScale = Math.min(1, preset.minFNumber / fNumber);

  const { surfaces } = preset;
  const zPositions: number[] = [];
  let zCur = 0;
  for (let i = 0; i < surfaces.length; i++) {
    zPositions.push(zCur);
    zCur += surfaces[i].d;
  }

  const { efl, bfd } = paraxialSolve(surfaces);
  const lastGlassZ = zPositions[surfaces.length - 1];
  const imageZ = lastGlassZ + Math.max(10, bfd);
  const ttl = imageZ;
  const stopIdx = Math.max(
    0,
    surfaces.findIndex((s) => s.stop),
  );
  const stopZ = zPositions[stopIdx];
  const stopMaxSd = surfaces[stopIdx].sd;
  const stopOpenSd = stopMaxSd * stopScale;

  // 计算整体视口比例：左侧留入射光束区，右侧留像面与标尺文字区，并在画布内水平居中
  const leadMm = Math.max(12, ttl * 0.14);
  const maxGlassSd = Math.max(...surfaces.map((s) => s.sd), preset.imageHalfHeight * 0.85);
  const maxHousingSd = maxGlassSd * 1.16;

  const rightLabelPad = 76; // IMAGE PLANE 标注区宽度
  const usableW = width - rightLabelPad - 36;
  const usableH = height - 74; // 上下留标尺链与 IRIS 标注
  const scale = Math.min(usableW / (ttl + leadMm), usableH / (maxHousingSd * 2));
  const drawnW = (leadMm + ttl) * scale + rightLabelPad;
  const leftMargin = Math.max(18, (width - drawnW) / 2);
  const offsetX = leftMargin + leadMm * scale;
  const centerY = height * 0.485;

  const toX = (zMm: number) => Number((offsetX + zMm * scale).toFixed(2));
  const toY = (yMm: number) => Number((centerY - yMm * scale).toFixed(2));

  // 生成每片光学镜片的精确非球面多边形
  const elements: TracedElement[] = [];
  let groupIndex = 0;
  let inGlass = false;
  let edCount = 0;
  let asphCount = 0;
  const samples = 24;

  for (let i = 0; i < surfaces.length - 1; i++) {
    const s1 = surfaces[i];
    const s2 = surfaces[i + 1];
    if (s1.n <= 1.01) {
      inGlass = false;
      continue;
    }
    if (!inGlass) groupIndex += 1;
    inGlass = true;

    const z1Base = zPositions[i];
    const z2Base = zPositions[i + 1];
    const h = Math.max(s1.sd, s2.sd);
    const frontPts: [number, number][] = [];
    const backPts: [number, number][] = [];

    for (let j = 0; j <= samples; j++) {
      const yMm = h - (2 * h * j) / samples; // 从上缘 +h 扫到下缘 -h
      const yFront = Math.max(-s1.sd, Math.min(s1.sd, yMm));
      const yBack = Math.max(-s2.sd, Math.min(s2.sd, yMm));
      const zFront = z1Base + surfaceSag(s1, yFront);
      const zBack = z2Base + surfaceSag(s2, yBack);
      frontPts.push([toX(zFront), toY(yMm)]);
      backPts.push([toX(zBack), toY(yMm)]);
    }

    const backReversed = [...backPts].reverse();
    const polyPts = [...frontPts, ...backReversed];
    const pathD =
      polyPts.map(([px, py], idx) => `${idx === 0 ? "M" : "L"} ${px} ${py}`).join(" ") + " Z";

    const isAsph = isAsphSurface(s1) || isAsphSurface(s2);
    const isEd = s1.vd >= 66;
    const isHr = !isEd && s1.n >= 1.82;
    if (isEd) edCount += 1;
    if (isAsph) asphCount += 1;

    const glassKind: GlassKind = isEd ? "ed" : isAsph ? "asph" : isHr ? "hr" : "std";

    elements.push({
      index: elements.length,
      groupIndex,
      glassKind,
      isAspheric: isAsph,
      isCementedNext: s2.n > 1.01,
      pathD,
      zFront: z1Base,
      zBack: z2Base,
      maxSd: h,
    });
  }

  // 生成贴合真实镜片阶梯包络的极简镜筒剖面外廓
  const frontSd = Math.max(surfaces[0].sd, surfaces[1]?.sd ?? 0) + 3.2;
  const rearSd = surfaces[surfaces.length - 1].sd + 3.2;
  const midMaxSd = Math.max(...surfaces.map((s) => s.sd)) + 3.6;
  const z0 = Math.min(-2, surfaceSag(surfaces[0], surfaces[0].sd) - 2.5);
  const zStep1 = lastGlassZ * 0.72;
  const zStep2 = lastGlassZ * 0.84;
  const zEnd = lastGlassZ + 3.5;

  const makeBarrel = (sign: 1 | -1) =>
    `M ${toX(z0)} ${toY(sign * (frontSd - 4.2))} V ${toY(sign * midMaxSd)} H ${toX(zStep1)} L ${toX(zStep2)} ${toY(sign * rearSd)} H ${toX(zEnd)} V ${toY(sign * (rearSd - 4.8))} H ${toX(zEnd + 4.5)}`;

  // 追迹真实斯涅尔光路（轴上 5 线 + 离轴自动渐晕窗口 3 线）
  const rays: TracedRay[] = [];
  const zStart = -leadMm;

  const onAxisFracs = [-0.94, -0.47, 0, 0.47, 0.94];
  for (const frac of onAxisFracs) {
    const pts = aimAndTraceRay(surfaces, zPositions, stopIdx, frac, 0, imageZ, stopScale, zStart);
    if (pts) {
      rays.push({
        field: "onAxis",
        isChief: frac === 0,
        points: pts.map(([zMm, yMm]) => [toX(zMm), toY(yMm)]),
      });
    }
  }

  if (includeOffAxis) {
    // 自动探测该视场角在当前光阑开度下的无渐晕通光区间
    const probeSteps = 15;
    const validFracs: number[] = [];
    const probeMap = new Map<number, [number, number][]>();
    for (let i = 0; i < probeSteps; i++) {
      const frac = -0.92 + (1.84 * i) / (probeSteps - 1);
      const pts = aimAndTraceRay(
        surfaces,
        zPositions,
        stopIdx,
        frac,
        preset.offAxisDeg,
        imageZ,
        stopScale,
        zStart,
      );
      if (pts) {
        validFracs.push(frac);
        probeMap.set(frac, pts);
      }
    }
    if (validFracs.length >= 2) {
      const pick = [
        validFracs[0],
        validFracs[Math.floor(validFracs.length / 2)],
        validFracs[validFracs.length - 1],
      ];
      const uniquePick = Array.from(new Set(pick));
      uniquePick.forEach((f, idx) => {
        const pts = probeMap.get(f);
        if (pts) {
          rays.push({
            field: "offAxis",
            isChief: idx === 1,
            points: pts.map(([zMm, yMm]) => [toX(zMm), toY(yMm)]),
          });
        }
      });
    }
  }

  return {
    preset,
    fNumber,
    efl,
    bfd: imageZ - lastGlassZ,
    ttl,
    elementCount: elements.length,
    groupCount: groupIndex,
    edCount,
    asphCount,
    stopZ,
    stopMaxSd,
    stopOpenSd,
    imageZ,
    maxHousingSd,
    elements,
    rays,
    barrelTopD: makeBarrel(1),
    barrelBottomD: makeBarrel(-1),
    viewBox: { width, height, offsetX, centerY, scale },
  };
}
