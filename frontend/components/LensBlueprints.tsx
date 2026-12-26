import { useId } from "react";
import { CineLensBlueprint } from "@/components/OpticalBlueprints";

const CAD_MONO = "'JetBrains Mono', ui-monospace, monospace";

/** 生成圆柱面 sin(θ) 透视分布的滚花/防滑纹坐标数组 */
function cylindricalRibs(center: number, radius: number, count: number, span = 0.485): number[] {
  return Array.from({ length: count }, (_, i) => {
    const t = -1 + (2 * i) / (count - 1);
    const theta = t * (Math.PI * span);
    return Number((center + Math.sin(theta) * radius).toFixed(1));
  });
}

/** 生成 3D 圆柱倒角齿条（成对齿脊线） */
function cylindricalGearTeeth(center: number, radius: number, count: number, halfToothRad = 0.017) {
  return Array.from({ length: count }, (_, i) => {
    const t = -1 + (2 * i) / (count - 1);
    const theta = t * (Math.PI * 0.475);
    return {
      x1: Number((center + Math.sin(theta - halfToothRad) * radius).toFixed(1)),
      x2: Number((center + Math.sin(theta + halfToothRad) * radius).toFixed(1)),
    };
  });
}

/** CAD 箭头 defs 复用片段 */
function CadArrowDef({ id }: { id: string }) {
  return (
    <marker
      id={id}
      viewBox="0 0 8 6"
      refX="7"
      refY="3"
      markerWidth="5.2"
      markerHeight="4"
      orient="auto-start-reverse"
    >
      <path d="M 0.5 1 L 7 3 L 0.5 5" fill="none" stroke="currentColor" strokeWidth="0.9" />
    </marker>
  );
}

/** 竖式镜尾不锈钢卡口与螺钉工程细节 */
function VerticalMountBase({ cx, y, width = 114 }: { cx: number; y: number; width?: number }) {
  const half = width / 2;
  const xL = cx - half;
  const xR = cx + half;
  return (
    <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {/* 卡口法兰垫圈 */}
      <path
        d={`M ${xL - 3} ${y} H ${xR + 3} L ${xR} ${y + 5} H ${xL} Z`}
        strokeWidth="1.05"
      />
      {/* 卡口金属主环 */}
      <path
        d={`M ${xL + 2} ${y + 5} H ${xR - 2} V ${y + 12} L ${xR - 5} ${y + 14.5} H ${xL + 5} L ${xL + 2} ${y + 12} Z`}
        strokeWidth="1.2"
      />
      {/* 左右小锁耳 */}
      <line x1={xL - 2} y1={y + 10.5} x2={xL + 2} y2={y + 10.5} strokeWidth="0.95" />
      <line x1={xR - 2} y1={y + 10.5} x2={xR + 2} y2={y + 10.5} strokeWidth="0.95" />
      {/* 十字螺钉与定位孔 */}
      <g strokeWidth="0.65" opacity="0.82">
        <circle cx={cx - half * 0.54} cy={y + 8.8} r="2.2" />
        <line x1={cx - half * 0.54 - 1.3} y1={y + 8.8} x2={cx - half * 0.54 + 1.3} y2={y + 8.8} />
        <line x1={cx - half * 0.54} y1={y + 7.5} x2={cx - half * 0.54} y2={y + 10.1} />

        <circle cx={cx} cy={y + 9} r="1.45" />

        <circle cx={cx + half * 0.54} cy={y + 8.8} r="2.2" />
        <line x1={cx + half * 0.54 - 1.3} y1={y + 8.8} x2={cx + half * 0.54 + 1.3} y2={y + 8.8} />
        <line x1={cx + half * 0.54} y1={y + 7.5} x2={cx + half * 0.54} y2={y + 10.1} />
      </g>
    </g>
  );
}

/**
 * 1. SIGMA I-Series Contemporary 定焦工程蓝图
 * 1:1 复刻 Sigma 50mm F2 DG DN | C（standard）与 Sigma 35mm F2 DG DN | C（compact）：
 * 全金属直筒滚花遮光罩（LH633-02B / LH636-02B）、精密金属滚花对焦环、标志性弧形收腰阶梯、
 * 外凸滚花光圈环（A 22..2 + 1/3 档刻线）、C 徽标、侧置 AF/MF 开关与金属卡口。
 */
export function SigmaISeriesBlueprint({
  focal = "50mm",
  aperture = "1:2",
  filterSize = "ø58",
  hoodCode,
  minFocus,
  compact = false,
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  filterSize?: string;
  hoodCode?: string;
  minFocus?: string;
  compact?: boolean;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrowId = `sis-arr-${uid}`;
  const cx = 176;

  // 35mm F2 比 50mm F2 略紧凑（遮光罩与对焦环略短）
  const hoodH = compact ? 92 : 102;
  const focusH = compact ? 36 : 42;
  const waistH = compact ? 34 : 36;
  const apertureH = 22;
  const lowerH = compact ? 48 : 54;

  const yHoodTop = 58;
  const yHoodRibBot = yHoodTop + hoodH - 18;
  const yHoodBot = yHoodTop + hoodH;
  const yFocusTop = yHoodBot + 6;
  const yFocusBot = yFocusTop + focusH;
  const yWaistBot = yFocusBot + waistH;
  const yApTop = yWaistBot + 5;
  const yApBot = yApTop + apertureH;
  const yLowerTop = yApBot + 10;
  const yLowerBot = yLowerTop + lowerH;
  const yMount = yLowerBot + 10;

  const hoodRibs = cylindricalRibs(cx, 95, 52);
  const focusRibs = cylindricalRibs(cx, 84, 46);
  // 光圈环左侧滚花仅覆盖左半弧面（A 标记左侧）
  const apKnurlTeeth = cylindricalGearTeeth(cx, 85.5, 42, 0.014).filter((t) => t.x2 < cx - 12);

  const resolvedHood = hoodCode || (compact ? "LH636-02B" : "LH633-02B");
  const resolvedMinFocus = minFocus || (compact ? "0.27M/0.89FEET-∞" : "0.45M/1.48FEET-∞");
  const specText = `${focal} ${aperture} DG ${filterSize}`;
  const apStops = [
    { x: cx + 17, t: "22" },
    { x: cx + 29, t: "16" },
    { x: cx + 41, t: "11" },
    { x: cx + 52, t: "8" },
    { x: cx + 62, t: "5.6" },
    { x: cx + 72, t: "4" },
    { x: cx + 80.5, t: "2.8" },
  ];

  return (
    <svg
      viewBox={showDimensions ? "0 0 356 410" : "58 46 236 336"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrowId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.58" opacity="0.72">
          <line x1={cx - 98} y1="22" x2={cx - 98} y2={yHoodTop} />
          <line x1={cx + 98} y1="22" x2={cx + 98} y2={yHoodTop} />
          <line
            x1={cx - 96.5}
            y1="28"
            x2={cx + 96.5}
            y2="28"
            markerStart={`url(#${arrowId})`}
            markerEnd={`url(#${arrowId})`}
          />
          <text x={cx} y="23" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontFamily={CAD_MONO}>
            {filterSize.toUpperCase()} · I-SERIES
          </text>

          <line x1={cx + 98} y1={yHoodTop} x2="322" y2={yHoodTop} />
          <line x1={cx + 76} y1={yMount} x2="322" y2={yMount} />
          <line
            x1="314"
            y1={yHoodTop + 1.5}
            x2="314"
            y2={yMount - 1.5}
            markerStart={`url(#${arrowId})`}
            markerEnd={`url(#${arrowId})`}
          />
          <text
            x="320"
            y={(yHoodTop + yMount) / 2}
            transform={`rotate(90 320 ${(yHoodTop + yMount) / 2})`}
            textAnchor="middle"
            fill="currentColor"
            stroke="none"
            fontSize="7.6"
            fontFamily={CAD_MONO}
          >
            {compact ? "67.4" : "70.0"}
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 1. 全金属圆柱形滚花遮光罩 */}
        <path
          d={`M ${cx - 96} ${yHoodTop} H ${cx + 96} L ${cx + 98} ${yHoodTop + 2.5} V ${yHoodBot - 2} L ${cx + 96} ${yHoodBot} H ${cx - 96} L ${cx - 98} ${yHoodBot - 2} V ${yHoodTop + 2.5} Z`}
          strokeWidth="1.4"
        />
        {/* 遮光罩精密竖向滚花 */}
        <line x1={cx - 98} y1={yHoodRibBot} x2={cx + 98} y2={yHoodRibBot} strokeWidth="0.85" />
        <g strokeWidth="0.58" opacity="0.72">
          {hoodRibs.map((x, i) => (
            <line key={`hr-${i}`} x1={x} y1={yHoodTop + 1.5} x2={x} y2={yHoodRibBot - 0.5} />
          ))}
        </g>
        {/* 遮光罩下沿光面带：居中定位白条 + 右侧型号码 */}
        <rect x={cx - 5.5} y={yHoodRibBot + 7} width="11" height="2" rx="1" fill="currentColor" stroke="none" />
        <text
          x={cx + 89}
          y={yHoodRibBot + 11.5}
          textAnchor="end"
          fill="currentColor"
          stroke="none"
          fontSize="5.8"
          fontFamily={CAD_MONO}
          opacity="0.8"
        >
          {resolvedHood}
        </text>

        {/* 罩镜接缝缩颈 + 对齐微线 */}
        <rect x={cx - 80} y={yHoodBot} width="160" height="6" strokeWidth="1.05" />
        <rect x={cx - 4.5} y={yHoodBot + 2} width="9" height="1.6" rx="0.8" fill="currentColor" stroke="none" opacity="0.7" />

        {/* 2. 金属滚花对焦环 */}
        <path
          d={`M ${cx - 84} ${yFocusTop} H ${cx + 84} L ${cx + 87} ${yFocusTop + 2.5} V ${yFocusBot - 2.5} L ${cx + 84} ${yFocusBot} H ${cx - 84} L ${cx - 87} ${yFocusBot - 2.5} V ${yFocusTop + 2.5} Z`}
          strokeWidth="1.35"
        />
        <g strokeWidth="0.6" opacity="0.76">
          {focusRibs.map((x, i) => (
            <line key={`fr-${i}`} x1={x} y1={yFocusTop + 2} x2={x} y2={yFocusBot - 2} />
          ))}
        </g>

        {/* 3. I-Series 标志性弧形切削收腰段 */}
        <path
          d={`M ${cx - 82} ${yFocusBot} H ${cx + 82} V ${yFocusBot + 8} L ${cx + 80} ${yFocusBot + 10} V ${yWaistBot} H ${cx - 80} V ${yFocusBot + 10} L ${cx - 82} ${yFocusBot + 8} Z`}
          strokeWidth="1.25"
        />
        <line x1={cx - 82} y1={yFocusBot + 8} x2={cx + 82} y2={yFocusBot + 8} strokeWidth="0.65" opacity="0.68" />
        {/* 标志性斜弧切面曲线（从左中平滑过渡至右下） */}
        <path
          d={`M ${cx - 80} ${yFocusBot + 18} H ${cx + 28} C ${cx + 42} ${yFocusBot + 18}, ${cx + 48} ${yFocusBot + 24}, ${cx + 56} ${yWaistBot}`}
          strokeWidth="0.95"
        />
        <path
          d={`M ${cx - 80} ${yFocusBot + 20.5} H ${cx + 26} C ${cx + 39} ${yFocusBot + 20.5}, ${cx + 45} ${yFocusBot + 26}, ${cx + 52} ${yWaistBot}`}
          strokeWidth="0.45"
          opacity="0.55"
        />
        <text
          x={cx - 76}
          y={yWaistBot - 4}
          fill="currentColor"
          stroke="none"
          fontSize="5.2"
          fontFamily={CAD_MONO}
          opacity="0.75"
        >
          {resolvedMinFocus}
        </text>

        {/* 光圈环上方细收槽 */}
        <rect x={cx - 77} y={yWaistBot} width="154" height="5" strokeWidth="0.95" />

        {/* 4. 外凸金属滚花光圈环（左侧齿纹 + 右侧 A 22..2 刻度） */}
        <path
          d={`M ${cx - 86} ${yApTop} H ${cx + 86} L ${cx + 88} ${yApTop + 2} V ${yApBot - 2} L ${cx + 86} ${yApBot} H ${cx - 86} L ${cx - 88} ${yApBot - 2} V ${yApTop + 2} Z`}
          strokeWidth="1.35"
        />
        {/* 左侧光圈滚花齿 */}
        <g strokeWidth="0.6" opacity="0.82">
          {apKnurlTeeth.map((t, i) => (
            <g key={`ak-${i}`}>
              <line x1={t.x1} y1={yApTop + 1.5} x2={t.x1} y2={yApBot - 1.5} />
              <line x1={t.x2} y1={yApTop + 1.5} x2={t.x2} y2={yApBot - 1.5} />
            </g>
          ))}
        </g>
        {/* 滚花与光面刻度分界斜肩 */}
        <line x1={cx - 12} y1={yApTop} x2={cx - 12} y2={yApBot} strokeWidth="0.75" opacity="0.8" />
        {/* A 档与中心基准竖线 */}
        <text x={cx} y={yApTop + 12.5} textAnchor="middle" fill="currentColor" stroke="none" fontSize="8.2" fontWeight="600" fontFamily={CAD_MONO}>
          A
        </text>
        <line x1={cx} y1={yApTop + 15.5} x2={cx} y2={yApBot + 6} strokeWidth="1.05" />
        {/* 光圈数值与 1/3 档刻线 */}
        <g fill="currentColor" stroke="none" fontFamily={CAD_MONO} textAnchor="middle">
          {apStops.map((s) => (
            <g key={s.t}>
              <text x={s.x} y={yApTop + 11.8} fontSize={s.t.length >= 3 ? "5.2" : "6.2"}>
                {s.t}
              </text>
              <line x1={s.x} y1={yApTop + 14.5} x2={s.x} y2={yApBot - 1.5} stroke="currentColor" strokeWidth="0.7" />
            </g>
          ))}
          {[cx + 21, cx + 25, cx + 33, cx + 37, cx + 45, cx + 48.5, cx + 55.5, cx + 58.5, cx + 65.5, cx + 68.5, cx + 76].map(
            (tx, i) => (
              <line key={`at-${i}`} x1={tx} y1={yApTop + 16.5} x2={tx} y2={yApBot - 1.5} stroke="currentColor" strokeWidth="0.48" opacity="0.75" />
            ),
          )}
        </g>

        {/* 光圈环下方过渡台阶 */}
        <path
          d={`M ${cx - 82} ${yApBot} H ${cx + 82} V ${yApBot + 7} L ${cx + 76} ${yLowerTop} H ${cx - 76} L ${cx - 82} ${yApBot + 7} Z`}
          strokeWidth="1.15"
        />

        {/* 5. 下镜筒主体（C 徽标 + 左侧开关 + 镜头规格铭文 + SIGMA） */}
        <path
          d={`M ${cx - 76} ${yLowerTop} H ${cx + 76} V ${yLowerBot} H ${cx - 76} Z`}
          strokeWidth="1.35"
        />
        {/* 左侧外凸 AF/MF 推钮轮廓 */}
        <path
          d={`M ${cx - 76} ${yLowerTop + 13} H ${cx - 80.5} C ${cx - 82} ${yLowerTop + 13}, ${cx - 82} ${yLowerTop + 31}, ${cx - 80.5} ${yLowerTop + 31} H ${cx - 76}`}
          strokeWidth="1.1"
        />
        {/* Contemporary 圆形 C 徽标 */}
        <ellipse cx={cx - 56} cy={yLowerTop + 26} rx="6.2" ry="7.8" strokeWidth="1.05" />
        <text
          x={cx - 56}
          y={yLowerTop + 28.8}
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="8.5"
          fontWeight="600"
          fontFamily={CAD_MONO}
        >
          C
        </text>
        {/* 底部居中规格铭文与右下 SIGMA */}
        <text
          x={cx}
          y={yLowerBot - 9}
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="7.8"
          letterSpacing="0.04em"
          fontFamily={CAD_MONO}
        >
          {specText}
        </text>
        <text
          x={cx + 71}
          y={yLowerTop + 11}
          textAnchor="end"
          fill="currentColor"
          stroke="none"
          fontSize="4.8"
          fontFamily={CAD_MONO}
          opacity="0.62"
        >
          99914339
        </text>
        <text
          x={cx + 71}
          y={yLowerBot - 9}
          textAnchor="end"
          fill="currentColor"
          stroke="none"
          fontSize="7.4"
          fontWeight="600"
          letterSpacing="0.08em"
          fontFamily={CAD_MONO}
        >
          SIGMA
        </text>

        {/* 尾环台阶 + 不锈钢卡口 */}
        <path
          d={`M ${cx - 78} ${yLowerBot} H ${cx + 78} V ${yLowerBot + 6} L ${cx + 73} ${yMount} H ${cx - 73} L ${cx - 78} ${yLowerBot + 6} Z`}
          strokeWidth="1.2"
        />
        <VerticalMountBase cx={cx} y={yMount} width={118} />
      </g>
    </svg>
  );
}

/**
 * 2. SIGMA Art 定焦工程蓝图
 * 1:1 复刻 Sigma 35mm F1.4 DG II | Art / 85mm F1.4 DG DN | Art：
 * 经典花瓣形遮光罩（含腰部防滑细纹带）、宽大橡胶竖纹对焦环、AF/MF 开关 + A 徽标 +
 * 居中圆形 AFL 对焦锁定键、半滚花半刻度光圈环（A 16..1.4）与收窄尾筒。
 */
export function SigmaArtPrimeBlueprint({
  focal = "35mm",
  aperture = "1:1.4",
  suffix = "DG II",
  filterSize = "ø67",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  suffix?: string;
  filterSize?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrowId = `sap-arr-${uid}`;
  const cx = 176;

  const hoodBandRibs = cylindricalRibs(cx, 97.5, 58);
  const focusRibs = cylindricalRibs(cx, 83, 50);
  const apLeftRibs = cylindricalRibs(cx, 81.5, 44).filter((x) => x < cx - 20);
  const rightGripRibs = cylindricalRibs(cx, 80.5, 44).filter((x) => x > cx + 56);

  const apStops = [
    { x: cx + 14, t: "16" },
    { x: cx + 25, t: "11" },
    { x: cx + 36, t: "8" },
    { x: cx + 47, t: "5.6" },
    { x: cx + 58, t: "4" },
    { x: cx + 68, t: "2.8" },
    { x: cx + 76.5, t: "2" },
  ];

  const specText = `${focal} ${aperture} ${suffix} ${filterSize}`.replace(/\s+/g, " ").trim();

  return (
    <svg
      viewBox={showDimensions ? "0 0 356 426" : "58 24 236 374"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrowId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.58" opacity="0.72">
          <line x1={cx - 99} y1="12" x2={cx - 99} y2="62" />
          <line x1={cx + 99} y1="12" x2={cx + 99} y2="62" />
          <line x1={cx - 97.5} y1="18" x2={cx + 97.5} y2="18" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <text x={cx} y="14" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontFamily={CAD_MONO}>
            {filterSize.toUpperCase()} · ART PRIME
          </text>

          <line x1={cx + 99} y1="38" x2="322" y2="38" />
          <line x1={cx + 72} y1="364" x2="322" y2="364" />
          <line x1="314" y1="39.5" x2="314" y2="362.5" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <text x="320" y="201" transform="rotate(90 320 201)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.6" fontFamily={CAD_MONO}>
            109.5
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 1. 经典花瓣形遮光罩 */}
        <path
          d={`M ${cx - 99} 62 C ${cx - 93} 62, ${cx - 88} 78, ${cx - 79} 78 C ${cx - 69} 78, ${cx - 61} 38, ${cx - 42} 38 H ${cx + 42} C ${cx + 61} 38, ${cx + 69} 78, ${cx + 79} 78 C ${cx + 88} 78, ${cx + 93} 62, ${cx + 99} 62 V 146 L ${cx + 95} 150 H ${cx - 95} L ${cx - 99} 146 Z`}
          strokeWidth="1.4"
        />
        {/* 遮光罩花瓣顶部双缘高光线 */}
        <path
          d={`M ${cx - 99} 64 C ${cx - 92} 66, ${cx - 86} 81, ${cx - 78} 81 C ${cx - 67} 81, ${cx - 59} 41, ${cx - 41} 41 H ${cx + 41} C ${cx + 59} 41, ${cx + 67} 81, ${cx + 78} 81 C ${cx + 86} 81, ${cx + 92} 66, ${cx + 99} 64`}
          strokeWidth="0.5"
          opacity="0.55"
        />
        {/* 遮光罩腰部细纹防滑带 */}
        <line x1={cx - 99} y1="103" x2={cx + 99} y2="103" strokeWidth="0.75" />
        <line x1={cx - 99} y1="113" x2={cx + 99} y2="113" strokeWidth="0.75" />
        <g strokeWidth="0.5" opacity="0.68">
          {hoodBandRibs.map((x, i) => (
            <line key={`hb-${i}`} x1={x} y1="103.5" x2={x} y2="112.5" />
          ))}
        </g>
        {/* 遮光罩下沿对齐短杠与右侧锁止钮 */}
        <rect x={cx - 5.5} y="138" width="11" height="2" rx="1" fill="currentColor" stroke="none" />
        <path d={`M ${cx + 99} 124 H ${cx + 101.5} V 140 H ${cx + 99}`} strokeWidth="0.95" />

        {/* 罩下颈部过渡 */}
        <rect x={cx - 84} y="150" width="168" height="7" strokeWidth="1.05" />

        {/* 2. 宽大橡胶竖纹对焦环 */}
        <path
          d={`M ${cx - 84} 157 H ${cx + 84} L ${cx + 86} 160 V 218 L ${cx + 84} 221 H ${cx - 84} L ${cx - 86} 218 V 160 Z`}
          strokeWidth="1.35"
        />
        <g strokeWidth="0.58" opacity="0.72">
          {focusRibs.map((x, i) => (
            <line key={`af-${i}`} x1={x} y1="158.5" x2={x} y2="219.5" />
          ))}
        </g>

        {/* 对焦环下方过渡亮环 */}
        <rect x={cx - 82} y="221" width="164" height="16" strokeWidth="1.2" />

        {/* 3. 中部功能控制段（左 AF/MF 开关 + Art A 徽标 + 居中大圆 AFL 键 + 右侧细纹区） */}
        <rect x={cx - 82} y="237" width="164" height="48" strokeWidth="1.35" />

        {/* 左侧 FOCUS AF/MF 凹槽滑块 */}
        <rect x={cx - 80} y="246" width="15" height="30" rx="3" strokeWidth="0.95" />
        <rect x={cx - 78} y="249" width="8" height="24" rx="2" strokeWidth="0.7" />
        <rect x={cx - 77} y="253" width="6" height="8" rx="1" fill="currentColor" stroke="none" opacity="0.72" />
        <g fill="currentColor" stroke="none" fontFamily={CAD_MONO} fontSize="4.6" textAnchor="middle">
          <text x={cx - 60} y="261" transform={`rotate(90 ${cx - 60} 261)`}>FOCUS</text>
          <text x={cx - 65} y="261" transform={`rotate(90 ${cx - 65} 261)`} fontSize="4">AF·MF</text>
        </g>

        {/* Art 圆形 A 徽标 */}
        <circle cx={cx - 46} cy="261" r="8.2" strokeWidth="1.05" />
        <text
          x={cx - 46}
          y="261"
          transform={`rotate(90 ${cx - 46} 261)`}
          textAnchor="middle"
          dominantBaseline="central"
          fill="currentColor"
          stroke="none"
          fontSize="10.5"
          fontWeight="600"
          fontFamily={CAD_MONO}
        >
          A
        </text>

        {/* 居中圆形 AFL 对焦锁定按钮（双圆斜面凹槽） */}
        <circle cx={cx} cy="261" r="15.5" strokeWidth="0.8" opacity="0.7" />
        <circle cx={cx} cy="261" r="12.2" strokeWidth="1.25" />

        {/* 右侧防滑握持细纹区 */}
        <line x1={cx + 56} y1="237" x2={cx + 56} y2="285" strokeWidth="0.6" opacity="0.65" />
        <g strokeWidth="0.5" opacity="0.65">
          {rightGripRibs.map((x, i) => (
            <line key={`rg-${i}`} x1={x} y1="238" x2={x} y2="284" />
          ))}
        </g>

        {/* 4. 光圈环（左侧滚花 + 中央 A + 右侧 16..1.4） */}
        <path
          d={`M ${cx - 84} 285 H ${cx + 84} V 307 L ${cx + 80} 310 H ${cx - 80} L ${cx - 84} 307 Z`}
          strokeWidth="1.35"
        />
        <g strokeWidth="0.58" opacity="0.78">
          {apLeftRibs.map((x, i) => (
            <line key={`al-${i}`} x1={x} y1="286" x2={x} y2="306.5" />
          ))}
        </g>
        <line x1={cx - 20} y1="285" x2={cx - 20} y2="309" strokeWidth="0.7" opacity="0.75" />
        {/* 居中基准竖线 + A */}
        <line x1={cx} y1="281" x2={cx} y2="291" strokeWidth="1.05" />
        <text x={cx} y="301.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontWeight="600" fontFamily={CAD_MONO}>
          A
        </text>
        {/* 16..1.4 刻度 */}
        <g fill="currentColor" stroke="none" fontFamily={CAD_MONO} textAnchor="middle">
          {apStops.map((s) => (
            <g key={s.t}>
              <line x1={s.x} y1="286" x2={s.x} y2="291.5" stroke="currentColor" strokeWidth="0.68" />
              <text x={s.x} y="301" fontSize={s.t.length >= 3 ? "5.2" : "6.2"}>
                {s.t}
              </text>
            </g>
          ))}
          {[cx + 18, cx + 21.5, cx + 29, cx + 32.5, cx + 40, cx + 43.5, cx + 51, cx + 54.5, cx + 61.5, cx + 64.5, cx + 72.5].map(
            (tx, i) => (
              <line key={`spt-${i}`} x1={tx} y1="286" x2={tx} y2="289.2" stroke="currentColor" strokeWidth="0.46" opacity="0.75" />
            ),
          )}
        </g>

        {/* 5. 镜尾收窄锥面 + 铭文柱面 + 卡口 */}
        <path
          d={`M ${cx - 80} 310 L ${cx - 72} 327 V 358 L ${cx - 69} 364 H ${cx + 69} L ${cx + 72} 358 V 327 L ${cx + 80} 310`}
          strokeWidth="1.35"
        />
        <line x1={cx - 72} y1="327" x2={cx + 72} y2="327" strokeWidth="0.55" opacity="0.5" />
        <text x={cx - 4} y="352" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
          {specText}
        </text>
        <text x={cx + 66} y="352" textAnchor="end" fill="currentColor" stroke="none" fontSize="7.2" fontWeight="600" letterSpacing="0.08em" fontFamily={CAD_MONO}>
          SIGMA
        </text>

        <VerticalMountBase cx={cx} y={364} width={114} />
      </g>
    </svg>
  );
}

/**
 * 3. SIGMA Art / Contemporary 标准变焦工程蓝图
 * 1:1 复刻 Sigma 24-70mm F2.8 DG DN II | Art / 28-70mm F2.8 DG DN | C：
 * 大口径外扩花瓣形遮光罩（双对齐短杠）、上变焦环、AF/MF + AFL 键 + 焦段刻度环（24 35 50 70）、
 * 下对焦环、A/C 徽标 + 铭文带、光圈环与显著收窄的后镜颈。
 */
export function SigmaArtZoomBlueprint({
  focal = "24-70mm",
  aperture = "1:2.8",
  series = "A",
  suffix = "DG DN II",
  filterSize = "ø82",
  brandText = "SIGMA",
  focalMarks = ["24", "35", "50", "70"],
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  series?: "A" | "C";
  suffix?: string;
  filterSize?: string;
  brandText?: string;
  focalMarks?: string[];
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrowId = `saz-arr-${uid}`;
  const cx = 176;

  const hoodRibs = cylindricalRibs(cx, 108, 62);
  const zoomRibs = cylindricalRibs(cx, 81, 48);
  const focusRibs = cylindricalRibs(cx, 80, 48);
  const apLeftRibs = cylindricalRibs(cx, 78.5, 42).filter((x) => x < cx - 18);

  const maxApNum = aperture.replace(/^1:/, "").replace(/^[fFtT]\/?/, "").trim() || "2.8";
  const apStops =
    maxApNum === "1.8"
      ? [
          { x: cx + 11, t: "16" },
          { x: cx + 21, t: "11" },
          { x: cx + 31, t: "8" },
          { x: cx + 41, t: "5.6" },
          { x: cx + 51.5, t: "4" },
          { x: cx + 61.5, t: "2.8" },
          { x: cx + 73, t: "1.8" },
        ]
      : [
          { x: cx + 14, t: "22" },
          { x: cx + 25, t: "16" },
          { x: cx + 36, t: "11" },
          { x: cx + 46, t: "8" },
          { x: cx + 56, t: "5.6" },
          { x: cx + 66, t: "4" },
          { x: cx + 74.5, t: "2.8" },
        ];

  const visibleMarks = focalMarks.slice(0, 6);
  const focalXs =
    visibleMarks.length <= 4
      ? [cx, cx + 24, cx + 47, cx + 69]
      : visibleMarks.map((_, i) =>
          Number((cx - 4 + (i * 75) / Math.max(visibleMarks.length - 1, 1)).toFixed(1)),
        );
  const specText = `${focal} ${aperture} ${suffix} ${filterSize}`.replace(/\s+/g, " ").trim();
  const lengthMm = focal.startsWith("17-40") ? "115.9" : "120.2";

  return (
    <svg
      viewBox={showDimensions ? "0 0 364 446" : "50 22 252 396"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrowId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.58" opacity="0.72">
          <line x1={cx - 110} y1="12" x2={cx - 110} y2="68" />
          <line x1={cx + 110} y1="12" x2={cx + 110} y2="68" />
          <line x1={cx - 108.5} y1="18" x2={cx + 108.5} y2="18" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <text x={cx} y="14" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontFamily={CAD_MONO}>
            {filterSize.toUpperCase()} · {series === "A" ? "ART ZOOM" : "CONTEMPORARY"}
          </text>

          <line x1={cx + 110} y1="36" x2="332" y2="36" />
          <line x1={cx + 66} y1="384" x2="332" y2="384" />
          <line x1="324" y1="37.5" x2="324" y2="382.5" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <text x="330" y="210" transform="rotate(90 330 210)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.6" fontFamily={CAD_MONO}>
            {lengthMm}
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 1. 大口径外扩花瓣遮光罩 */}
        <path
          d={`M ${cx - 110} 70 C ${cx - 103} 70, ${cx - 98} 86, ${cx - 90} 86 C ${cx - 80} 86, ${cx - 67} 36, ${cx - 42} 36 H ${cx + 42} C ${cx + 67} 36, ${cx + 80} 86, ${cx + 90} 86 C ${cx + 98} 86, ${cx + 103} 70, ${cx + 110} 70 V 96 L ${cx + 104} 131 L ${cx + 92} 135 V 144 L ${cx + 81} 150 H ${cx - 81} L ${cx - 92} 144 V 135 L ${cx - 104} 131 L ${cx - 110} 96 Z`}
          strokeWidth="1.4"
        />
        {/* 遮光罩细纹防滑带 */}
        <line x1={cx - 110} y1="91" x2={cx + 110} y2="91" strokeWidth="0.7" />
        <line x1={cx - 110} y1="98" x2={cx + 110} y2="98" strokeWidth="0.7" />
        <g strokeWidth="0.48" opacity="0.65">
          {hoodRibs.map((x, i) => (
            <line key={`zr-${i}`} x1={x} y1="91.5" x2={x} y2="97.5" />
          ))}
        </g>
        <line x1={cx - 92} y1="135" x2={cx + 92} y2="135" strokeWidth="0.7" opacity="0.72" />
        {/* 标志性双对齐短杠 */}
        <rect x={cx - 5} y="120" width="10" height="1.8" rx="0.9" fill="currentColor" stroke="none" />
        <rect x={cx - 5} y="138" width="10" height="1.8" rx="0.9" fill="currentColor" stroke="none" opacity="0.82" />

        {/* 2. 上变焦橡胶环 */}
        <path
          d={`M ${cx - 81} 153 H ${cx + 81} L ${cx + 83} 156 V 188 L ${cx + 81} 191 H ${cx - 81} L ${cx - 83} 188 V 156 Z`}
          strokeWidth="1.35"
        />
        <g strokeWidth="0.56" opacity="0.74">
          {zoomRibs.map((x, i) => (
            <line key={`zm-${i}`} x1={x} y1="154.5" x2={x} y2="189.5" />
          ))}
        </g>

        {/* 3. 中部控制区（AF/MF 开关 + 圆形 AFL 键 + 焦段刻度带 24 35 50 70） */}
        <rect x={cx - 80} y="191" width="160" height="40" strokeWidth="1.25" />
        <line x1={cx - 80} y1="199" x2={cx + 80} y2="199" strokeWidth="0.55" opacity="0.5" />

        {/* 左侧 FOCUS AF/MF 开关 */}
        <rect x={cx - 78} y="201" width="14" height="26" rx="2.5" strokeWidth="0.9" />
        <rect x={cx - 76} y="204" width="7" height="20" rx="1.5" strokeWidth="0.65" />
        <rect x={cx - 75} y="206" width="5" height="7" rx="1" fill="currentColor" stroke="none" opacity="0.72" />
        <text x={cx - 60} y="214" transform={`rotate(90 ${cx - 60} 214)`} textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.5" fontFamily={CAD_MONO}>
          FOCUS
        </text>

        {/* 居中圆形 AFL 按钮 */}
        <circle cx={cx} cy="214" r="13.2" strokeWidth="0.75" opacity="0.68" />
        <circle cx={cx} cy="214" r="10.4" strokeWidth="1.2" />

        {/* 焦段刻度环（动态适配 24 35 50 70 或 17 20 24 28 35 40） */}
        <rect x={cx - 80} y="231" width="160" height="16" strokeWidth="1.2" />
        <line x1={focalXs[0]} y1="229" x2={focalXs[0]} y2="233.5" strokeWidth="1.05" />
        <g fill="currentColor" stroke="none" fontFamily={CAD_MONO} fontSize={visibleMarks.length > 4 ? "6.2" : "7.4"} textAnchor="middle">
          {visibleMarks.map((m, i) => (
            <text key={m} x={focalXs[i]} y="242.5">
              {m}
            </text>
          ))}
        </g>

        {/* 4. 下对焦橡胶环 */}
        <path
          d={`M ${cx - 80} 247 H ${cx + 80} L ${cx + 82} 249.5 V 278.5 L ${cx + 80} 281 H ${cx - 80} L ${cx - 82} 278.5 V 249.5 Z`}
          strokeWidth="1.35"
        />
        <g strokeWidth="0.56" opacity="0.74">
          {focusRibs.map((x, i) => (
            <line key={`zf-${i}`} x1={x} y1="248.5" x2={x} y2="279.5" />
          ))}
        </g>

        {/* 5. 规格铭文环（A/C 徽标 + 24-70mm 1:2.8 DG DN II ø82 + SIGMA） */}
        <rect x={cx - 79} y="281" width="158" height="30" strokeWidth="1.25" />
        <circle cx={cx - 64} cy="296.5" r="6.2" strokeWidth="1.0" />
        <text
          x={cx - 64}
          y="296.5"
          transform={`rotate(90 ${cx - 64} 296.5)`}
          textAnchor="middle"
          dominantBaseline="central"
          fill="currentColor"
          stroke="none"
          fontSize="8.2"
          fontWeight="600"
          fontFamily={CAD_MONO}
        >
          {series}
        </text>
        <text x={cx - 2} y="305.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.1" fontFamily={CAD_MONO}>
          {specText}
        </text>
        <text x={cx + 75} y="305.5" textAnchor="end" fill="currentColor" stroke="none" fontSize="6.2" fontWeight="600" letterSpacing="0.06em" fontFamily={CAD_MONO}>
          {brandText}
        </text>

        {/* 6. 光圈环（A 22..2.8） */}
        <path
          d={`M ${cx - 80} 311 H ${cx + 80} V 329 L ${cx + 77} 332 H ${cx - 77} L ${cx - 80} 329 Z`}
          strokeWidth="1.3"
        />
        <g strokeWidth="0.56" opacity="0.78">
          {apLeftRibs.map((x, i) => (
            <line key={`za-${i}`} x1={x} y1="312" x2={x} y2="328.5" />
          ))}
        </g>
        <line x1={cx - 18} y1="311" x2={cx - 18} y2="331" strokeWidth="0.68" opacity="0.75" />
        <line x1={cx} y1="308" x2={cx} y2="316" strokeWidth="1.0" />
        <text x={cx} y="325.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontWeight="600" fontFamily={CAD_MONO}>
          A
        </text>
        <g fill="currentColor" stroke="none" fontFamily={CAD_MONO} textAnchor="middle">
          {apStops.map((s) => (
            <g key={s.t}>
              <line x1={s.x} y1="312" x2={s.x} y2="316.5" stroke="currentColor" strokeWidth="0.62" />
              <text x={s.x} y="325.5" fontSize={s.t.length >= 3 ? "4.8" : "5.8"}>
                {s.t}
              </text>
            </g>
          ))}
        </g>

        {/* 7. 显著收窄的后镜颈 + 卡口 */}
        <path
          d={`M ${cx - 77} 332 L ${cx - 67} 352 V 379 L ${cx - 63} 384 H ${cx + 63} L ${cx + 67} 379 V 352 L ${cx + 77} 332`}
          strokeWidth="1.35"
        />
        <line x1={cx - 67} y1="352" x2={cx + 67} y2="352" strokeWidth="0.55" opacity="0.55" />
        <VerticalMountBase cx={cx} y={384} width={108} />
      </g>
    </svg>
  );
}

/**
 * 4. VILTROX Pro 定焦工程蓝图
 * 1:1 复刻 Viltrox AF 27mm F1.2 Pro E / AF 35mm F1.4 Pro FE：
 * 粗壮无遮光罩全金属前筒（带滤镜双阶梯与居中竖杠）、超宽密纹金属对焦环、左侧 AF/MF 开关 +
 * 标志性竖排 Pro 铭牌 + 居中 AF 27/1.2 E + 右侧竖排 VILTROX、光圈环（A 16..1.2）+ 外凸滚花齿环、
 * 锥形尾筒与密封圈线。
 */
export function ViltroxProPrimeBlueprint({
  modelCode = "AF 27/1.2 E",
  brandText = "VILTROX",
  showProBadge = true,
  maxAperture = "1.2",
  showDimensions = false,
  className = "",
}: {
  modelCode?: string;
  brandText?: string;
  showProBadge?: boolean;
  maxAperture?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrowId = `vlt-arr-${uid}`;
  const cx = 176;

  const focusRibs = cylindricalRibs(cx, 102, 62);
  const apKnurlTeeth = cylindricalGearTeeth(cx, 96, 48, 0.014);

  const cleanMaxAp = maxAperture.replace(/^[ft]/i, "").trim() || "1.2";
  const apStops = [
    { x: cx - 72, t: "A", accent: true },
    { x: cx - 56, t: "16" },
    { x: cx - 39, t: "11" },
    { x: cx - 21, t: "8" },
    { x: cx, t: "5.6" },
    { x: cx + 21, t: "4" },
    { x: cx + 41, t: "2.8" },
    { x: cx + 59, t: "2" },
    { x: cx + 76, t: cleanMaxAp },
  ];

  return (
    <svg
      viewBox={showDimensions ? "0 0 360 390" : "52 42 248 318"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrowId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.58" opacity="0.72">
          <line x1={cx - 108} y1="16" x2={cx - 108} y2="66" />
          <line x1={cx + 108} y1="16" x2={cx + 108} y2="66" />
          <line x1={cx - 106.5} y1="22" x2={cx + 106.5} y2="22" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <text x={cx} y="18" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontFamily={CAD_MONO}>
            Ø82 · {brandText} PRO
          </text>

          <line x1={cx + 108} y1="54" x2="328" y2="54" />
          <line x1={cx + 76} y1="336" x2="328" y2="336" />
          <line x1="320" y1="55.5" x2="320" y2="334.5" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <text x="326" y="195" transform="rotate(90 326 195)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.6" fontFamily={CAD_MONO}>
            92.0
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 1. 前镜口滤镜环与阶梯外唇 */}
        <path d={`M ${cx - 93} 54 H ${cx + 93} V 64 H ${cx - 93} Z`} strokeWidth="1.25" />
        <line x1={cx - 88} y1="58" x2={cx + 88} y2="58" strokeWidth="0.55" opacity="0.6" />
        {/* 前外凸遮光罩卡口唇 + 居中竖向对齐杠 */}
        <path
          d={`M ${cx - 106} 64 H ${cx + 106} L ${cx + 109} 67.5 V 74 L ${cx + 105} 78 H ${cx - 105} L ${cx - 109} 74 V 67.5 Z`}
          strokeWidth="1.4"
        />
        <rect x={cx - 1} y="70" width="2" height="7" rx="0.8" fill="currentColor" stroke="none" />
        {/* 前筒双台阶过渡 */}
        <path d={`M ${cx - 105} 78 V 93 L ${cx - 102} 99 H ${cx + 102} L ${cx + 105} 93 V 78`} strokeWidth="1.25" />
        <line x1={cx - 105} y1="88" x2={cx + 105} y2="88" strokeWidth="0.65" opacity="0.65" />
        <line x1={cx - 103} y1="95" x2={cx + 103} y2="95" strokeWidth="0.55" opacity="0.55" />

        {/* 2. 超宽密纹全金属对焦环 */}
        <path
          d={`M ${cx - 102} 102 H ${cx + 102} L ${cx + 104} 105 V 176 L ${cx + 102} 179 H ${cx - 102} L ${cx - 104} 176 V 105 Z`}
          strokeWidth="1.4"
        />
        <g strokeWidth="0.55" opacity="0.72">
          {focusRibs.map((x, i) => (
            <line key={`vf-${i}`} x1={x} y1="103.5" x2={x} y2="177.5" />
          ))}
        </g>

        {/* 3. 中部铭文与 Pro 铭牌段 */}
        <path
          d={`M ${cx - 101} 179 H ${cx + 101} V 235 L ${cx + 96} 241 H ${cx - 96} L ${cx - 101} 235 Z`}
          strokeWidth="1.35"
        />
        <line x1={cx - 101} y1="187" x2={cx + 101} y2="187" strokeWidth="0.6" opacity="0.55" />

        {/* 左侧 AF/MF 凸起推钮 */}
        <path d={`M ${cx - 101} 195 H ${cx - 91} V 227 H ${cx - 101}`} strokeWidth="0.95" />
        <path d={`M ${cx - 101} 202 C ${cx - 104.5} 205, ${cx - 104.5} 217, ${cx - 101} 220`} strokeWidth="1.05" />
        <line x1={cx - 99} y1="206" x2={cx - 93} y2="206" strokeWidth="0.7" />
        <line x1={cx - 99} y1="211" x2={cx - 93} y2="211" strokeWidth="0.7" />
        <line x1={cx - 99} y1="216" x2={cx - 93} y2="216" strokeWidth="0.7" />

        {/* 竖排圆角矩形 Pro 铭牌 */}
        {showProBadge && (
          <g>
            <rect x={cx - 80} y="196" width="12.5" height="32" rx="3" strokeWidth="1.05" />
            <text
              x={cx - 73.7}
              y="212"
              transform={`rotate(90 ${cx - 73.7} 212)`}
              textAnchor="middle"
              dominantBaseline="central"
              fill="currentColor"
              stroke="none"
              fontSize="8.8"
              fontWeight="600"
              letterSpacing="0.06em"
              fontFamily={CAD_MONO}
            >
              Pro
            </text>
          </g>
        )}

        {/* 居中宽字距规格铭文 */}
        <text
          x={cx}
          y="217"
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="10.2"
          fontWeight="600"
          letterSpacing="0.14em"
          fontFamily={CAD_MONO}
        >
          {modelCode}
        </text>

        {/* 右侧逆时针竖排品牌铭文 */}
        <text
          x={cx + 76}
          y="212"
          transform={`rotate(-90 ${cx + 76} 212)`}
          textAnchor="middle"
          dominantBaseline="central"
          fill="currentColor"
          stroke="none"
          fontSize="7.4"
          fontWeight="600"
          letterSpacing="0.14em"
          fontFamily={CAD_MONO}
        >
          {brandText}
        </text>

        {/* 4. 光圈刻度环（居中基准杠 + A 16 11 8 5.6 4 2.8 2 1.2） */}
        <path
          d={`M ${cx - 96} 241 H ${cx + 96} V 263 H ${cx - 96} Z`}
          strokeWidth="1.3"
        />
        <rect x={cx - 1} y="238" width="2" height="6.5" rx="0.8" fill="currentColor" stroke="none" />
        <g fill="currentColor" stroke="none" fontFamily={CAD_MONO} textAnchor="middle">
          {apStops.map((s) => (
            <g key={s.t}>
              <line
                x1={s.x}
                y1="243.5"
                x2={s.x}
                y2="249"
                stroke={s.accent ? "#d3542e" : "currentColor"}
                strokeWidth={s.accent ? "1.0" : "0.72"}
              />
              <text
                x={s.x}
                y="258.5"
                fill={s.accent ? "#d3542e" : "currentColor"}
                fontSize={s.t.length >= 3 ? "6.6" : "7.4"}
                fontWeight={s.accent ? "700" : "500"}
              >
                {s.t}
              </text>
            </g>
          ))}
          {[-47, -30, -10.5, 10.5, 31, 50, 67.5].map((dx, i) => (
            <line
              key={`vt-${i}`}
              x1={cx + dx}
              y1="244"
              x2={cx + dx}
              y2="247.5"
              stroke="currentColor"
              strokeWidth="0.5"
              opacity="0.72"
            />
          ))}
        </g>

        {/* 5. 光圈下方滚花拨环 */}
        <path
          d={`M ${cx - 97} 263 H ${cx + 97} L ${cx + 98.5} 265.5 V 278.5 L ${cx + 95} 282 H ${cx - 95} L ${cx - 98.5} 278.5 V 265.5 Z`}
          strokeWidth="1.35"
        />
        <g strokeWidth="0.58" opacity="0.82">
          {apKnurlTeeth.map((t, i) => (
            <g key={`vk-${i}`}>
              <line x1={t.x1} y1="264.5" x2={t.x1} y2="280.5" />
              <line x1={t.x2} y1="264.5" x2={t.x2} y2="280.5" />
            </g>
          ))}
        </g>

        {/* 6. 锥形尾筒 + 密封红圈线 + 金属卡口 */}
        <path
          d={`M ${cx - 94} 282 V 293 L ${cx - 82} 317 V 332 L ${cx - 76} 336 H ${cx + 76} L ${cx + 82} 332 V 317 L ${cx + 94} 293 V 282`}
          strokeWidth="1.35"
        />
        <line x1={cx - 82} y1="317" x2={cx + 82} y2="317" strokeWidth="0.55" opacity="0.5" />
        {/* 尾口防尘防滴红色密封圈细线 */}
        <line x1={cx - 76} y1="334.5" x2={cx + 76} y2="334.5" stroke="#d3542e" strokeWidth="1.1" opacity="0.75" />
        <VerticalMountBase cx={cx} y={336} width={118} />
      </g>
    </svg>
  );
}

/**
 * 5. SIGMA Sports 长焦变焦工程蓝图（横向构图）
 * 1:1 复刻 Sigma 70-200mm F2.8 DG DN OS | Sports：
 * 大尺寸圆筒遮光罩、流线型曲线收腰变焦环（70 100 135 170）、AFL 按钮 + S 徽标、
 * 宽对焦环、细光圈环（A 22..2.8）、FOCUS 开关盒、可拆卸脚架环与 L 形阿卡云台脚 + 顶部锁紧旋钮。
 */
export function SigmaTelephotoZoomBlueprint({
  focal = "70-200mm",
  aperture = "1:2.8",
  filterSize = "ø77",
  brandText = "SIGMA",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  filterSize?: string;
  brandText?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrowId = `stz-arr-${uid}`;
  const cy = 112;

  const zoomRibYs = cylindricalRibs(cy, 53, 30);
  const focusRibYs = cylindricalRibs(cy, 52, 32);
  const apRibYs = cylindricalRibs(cy, 52.5, 28);
  const knobRibXs = cylindricalRibs(374, 14, 14);

  const focalMarks = [
    { y: cy + 2, t: "70" },
    { y: cy - 16, t: "100" },
    { y: cy - 33, t: "135" },
    { y: cy - 46, t: "170" },
  ];
  const apStops = [
    { y: cy + 2, t: "A" },
    { y: cy - 10, t: "22" },
    { y: cy - 19, t: "16" },
    { y: cy - 27, t: "11" },
    { y: cy - 34, t: "8" },
    { y: cy - 41, t: "5.6" },
    { y: cy - 47, t: "4" },
  ];

  const specText = `${focal} ${aperture} DG DN ${filterSize}`;

  return (
    <svg
      viewBox={showDimensions ? "0 0 540 278" : "24 38 486 206"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrowId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.58" opacity="0.72">
          <line x1="36" y1="18" x2="36" y2="54" />
          <line x1="490" y1="18" x2="490" y2="78" />
          <line x1="37.5" y1="24" x2="488.5" y2="24" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <text x="263" y="19" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontFamily={CAD_MONO}>
            205.0 · {filterSize.toUpperCase()} SPORTS TELEPHOTO
          </text>

          <line x1="16" y1="48" x2="152" y2="48" />
          <line x1="16" y1="176" x2="152" y2="176" />
          <line x1="22" y1="49.5" x2="22" y2="174.5" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <text x="17" y="112" transform="rotate(-90 17 112)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.6" fontFamily={CAD_MONO}>
            ø90.6
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 1. 大尺寸圆筒形长焦遮光罩 */}
        <path
          d="M 41 48 H 153 L 156 52 V 172 L 153 176 H 41 C 36 160, 36 64, 41 48 Z"
          strokeWidth="1.45"
        />
        <line x1="48" y1="48.5" x2="48" y2="175.5" strokeWidth="0.55" opacity="0.5" />
        <line x1="145" y1="48.5" x2="145" y2="175.5" strokeWidth="0.55" opacity="0.5" />

        {/* 2. 流线型波浪轮廓变焦环 */}
        <path
          d="M 156 54 H 176 C 186 54, 194 59, 204 59 H 206 V 165 H 204 C 194 165, 186 170, 176 170 H 156 Z"
          strokeWidth="1.35"
        />
        {/* 弯曲橡胶变焦纹路 */}
        <g strokeWidth="0.55" opacity="0.72">
          {zoomRibYs.map((y, i) => (
            <path
              key={`tz-${i}`}
              d={`M 157.5 ${y} H 177 C 185 ${y}, 193 ${y + (cy - y) * 0.08}, 204.5 ${y + (cy - y) * 0.08}`}
            />
          ))}
        </g>

        {/* 3. 焦段刻度环 + AFL 键 + S Sports 徽标 */}
        <rect x="206" y="59" width="44" height="106" strokeWidth="1.3" />
        <line x1="219" y1="59" x2="219" y2="165" strokeWidth="0.65" opacity="0.65" />
        <line x1="215" y1={cy} x2="221" y2={cy} strokeWidth="1.0" />
        <g fill="currentColor" stroke="none" fontFamily={CAD_MONO} fontSize="6.4" textAnchor="middle">
          {focalMarks.map((m) => (
            <text key={m.t} x="212" y={m.y} transform={`rotate(-90 212 ${m.y})`} dominantBaseline="central">
              {m.t}
            </text>
          ))}
        </g>

        {/* 圆形 AFL 键 */}
        <circle cx="234" cy={cy} r="10.5" strokeWidth="0.75" opacity="0.7" />
        <circle cx="234" cy={cy} r="8.2" strokeWidth="1.15" />

        {/* Sports 圆形 S 徽标 */}
        <circle cx="234" cy="150" r="6" strokeWidth="0.95" />
        <text x="234" y="150" transform="rotate(-90 234 150)" textAnchor="middle" dominantBaseline="central" fill="currentColor" stroke="none" fontSize="7.4" fontWeight="600" fontFamily={CAD_MONO}>
          S
        </text>

        {/* 4. 对焦橡胶环 */}
        <rect x="250" y="58" width="38" height="108" strokeWidth="1.35" />
        <g strokeWidth="0.55" opacity="0.74">
          {focusRibYs.map((y, i) => (
            <line key={`tf-${i}`} x1="251.5" y1={y} x2="286.5" y2={y} />
          ))}
        </g>

        {/* 5. 窄滚花光圈环 + 刻度 */}
        <rect x="288" y="59" width="29" height="106" strokeWidth="1.25" />
        <line x1="305" y1="59" x2="305" y2="165" strokeWidth="0.65" opacity="0.7" />
        <g strokeWidth="0.55" opacity="0.78">
          {apRibYs.map((y, i) => (
            <line key={`ta-${i}`} x1="292" y1={y} x2="304" y2={y} />
          ))}
        </g>
        <g fill="currentColor" stroke="none" fontFamily={CAD_MONO} fontSize="5.4" textAnchor="middle">
          {apStops.map((s) => (
            <text key={s.t} x="311.5" y={s.y} transform={`rotate(-90 311.5 ${s.y})`} dominantBaseline="central">
              {s.t}
            </text>
          ))}
        </g>
        <line x1="316" y1={cy} x2="322" y2={cy} strokeWidth="1.0" />

        {/* 6. 后镜筒（铭文 + 下部开关块，双列竖排零重叠） */}
        <rect x="317" y="59" width="44" height="106" strokeWidth="1.3" />
        <text x="334" y="100" transform="rotate(-90 334 100)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.0" fontFamily={CAD_MONO} opacity="0.85">
          {specText}
        </text>
        <text x="350" y="100" transform="rotate(-90 350 100)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.4" fontWeight="600" letterSpacing="0.08em" fontFamily={CAD_MONO}>
          {brandText}
        </text>

        {/* 底部突出 FOCUS AF/MF + 限位开关盒 */}
        <rect x="323" y="143" width="33" height="24" rx="4" strokeWidth="1.1" />
        <text x="339.5" y="151.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.6" fontFamily={CAD_MONO}>
          FOCUS
        </text>
        <rect x="328" y="154" width="23" height="7" rx="1.5" strokeWidth="0.7" />
        <rect x="342" y="155" width="6" height="5" rx="0.8" fill="currentColor" stroke="none" opacity="0.75" />

        {/* 7. 脚架环 + 顶部锁紧滚花旋钮 + 标志性 L 形阿卡云台脚 */}
        <path
          d="M 361 57 H 416 L 421 62 V 162 L 416 167 H 361 Z"
          strokeWidth="1.35"
        />
        <line x1="399" y1="57" x2="399" y2="167" strokeWidth="0.65" opacity="0.6" />
        {/* 旋转双对齐线 */}
        <line x1="391" y1={cy} x2="397" y2={cy} strokeWidth="1.15" />
        <line x1="406" y1={cy} x2="412" y2={cy} strokeWidth="1.15" />

        {/* 顶部锁紧滚花大旋钮 */}
        <path
          d="M 360 57 V 53 C 360 47, 388 47, 388 53 V 57"
          strokeWidth="1.3"
        />
        <ellipse cx="374" cy="52" rx="13.5" ry="4.5" strokeWidth="0.9" />
        <g strokeWidth="0.5" opacity="0.75">
          {knobRibXs.map((x, i) => (
            <line key={`kn-${i}`} x1={x} y1="53.5" x2={x} y2="57" />
          ))}
        </g>

        {/* L 形阿卡云台脚（向前延伸） */}
        <path
          d="M 366 167 V 176 L 348 197 H 276 C 271 197, 270 203, 273 206 L 270 212 C 270 215, 273 217, 277 217 H 352 C 358 217, 362 214, 367 207 L 385 186 H 399 C 403 186, 405 183, 405 178 V 167"
          strokeWidth="1.45"
        />
        {/* 阿卡燕尾槽内沿线条与安全螺孔 */}
        <path
          d="M 274 205 H 348 C 353 205, 357 202, 362 196 L 381 176 H 399"
          strokeWidth="0.7"
          opacity="0.72"
        />
        <circle cx="312" cy="205" r="1.5" fill="currentColor" stroke="none" opacity="0.75" />

        {/* 8. 后镜筒收窄与金属卡口（右侧） */}
        <path
          d="M 421 63 L 456 76 H 482 L 486 80 V 144 L 482 148 H 456 L 421 161"
          strokeWidth="1.4"
        />
        <line x1="456" y1="76" x2="456" y2="148" strokeWidth="0.55" opacity="0.55" />
        {/* 金属卡口法兰（右侧竖向） */}
        <path d="M 486 83 H 491 V 141 H 486" strokeWidth="1.2" />
        <path d="M 491 86 H 496 L 498 89 V 135 L 496 138 H 491" strokeWidth="1.25" />
        <circle cx="493.5" cy="96" r="1.6" strokeWidth="0.65" />
        <circle cx="493.5" cy="112" r="1.3" strokeWidth="0.65" />
        <circle cx="493.5" cy="128" r="1.6" strokeWidth="0.65" />
      </g>
    </svg>
  );
}

/**
 * 6. SONY G 电动变焦工程蓝图（横向构图）
 * 官方真实尺寸：ø78.0 × 110.0mm（长径比 1.41，实拍图 sony 18-105 pz.png 约 1.49）。
 * 镜筒高度 156、总长 236（含卡口长径比 1.51，纯镜筒 1.42），精准还原敦实粗壮的电动变焦筒身。
 */
export function SonyPowerZoomBlueprint({
  modelHint = "E-mount",
  showDimensions = false,
  className = "",
}: {
  modelHint?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrowId = `spz-arr-${uid}`;
  const gripHatchId = `spz-grip-${uid}`;
  const cy = 128;

  const frontRingYs = cylindricalRibs(cy, 72, 44);
  const zoomRingYs = cylindricalRibs(cy, 73, 46);

  return (
    <svg
      viewBox={showDimensions ? "0 0 384 256" : "60 36 270 184"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrowId} />
        <pattern id={gripHatchId} width="3.8" height="3.8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3.8" stroke="currentColor" strokeWidth="0.55" />
          <line x1="0" y1="0" x2="3.8" y2="0" stroke="currentColor" strokeWidth="0.55" />
        </pattern>
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.58" opacity="0.72">
          <line x1="76" y1="16" x2="76" y2="50" />
          <line x1="312" y1="16" x2="312" y2="82" />
          <line x1="77.5" y1="22" x2="310.5" y2="22" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <text x="194" y="18" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.6" fontFamily={CAD_MONO}>
            110.0 · Ø72 POWER ZOOM G
          </text>

          <line x1="46" y1="50" x2="78" y2="50" />
          <line x1="46" y1="206" x2="78" y2="206" />
          <line x1="52" y1="51.5" x2="52" y2="204.5" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <text x="46" y="128" transform="rotate(-90 46 128)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø78.0
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 1. 外扩前镜口（左）与阶梯倒角 */}
        <path
          d="M 78 52 H 85 L 87 50 H 108 L 118 59 V 197 L 108 206 H 87 L 85 204 H 78 C 75.5 188, 75.5 68, 78 52 Z"
          strokeWidth="1.4"
        />
        <line x1="83.5" y1="52" x2="83.5" y2="204" strokeWidth="0.65" opacity="0.72" />
        <line x1="89" y1="50.5" x2="89" y2="205.5" strokeWidth="0.6" opacity="0.62" />
        <line x1="108" y1="50.5" x2="108" y2="205.5" strokeWidth="0.55" opacity="0.52" />

        {/* 2. 前细纹对焦环 */}
        <path
          d="M 120 56 H 148 L 150 59 V 197 L 148 200 H 120 L 118 197 V 59 Z"
          strokeWidth="1.35"
        />
        <g strokeWidth="0.45" opacity="0.68">
          {frontRingYs.map((y, i) => (
            <line key={`sf-${i}`} x1="120.5" y1={y} x2="148.5" y2={y} />
          ))}
        </g>

        {/* 环间细凹槽 */}
        <rect x="150" y="59" width="4" height="138" strokeWidth="0.85" />

        {/* 3. 中部宽细纹变焦环 */}
        <path
          d="M 156 55 H 196 L 199 58 V 198 L 196 201 H 156 L 154 197 V 59 Z"
          strokeWidth="1.35"
        />
        <g strokeWidth="0.45" opacity="0.68">
          {zoomRingYs.map((y, i) => (
            <line key={`sz-${i}`} x1="156.5" y1={y} x2="196.5" y2={y} />
          ))}
        </g>

        {/* 4. 标志性 G 徽标 + T/W POWER ZOOM 电动推杆主体段 */}
        <path
          d="M 199 58 H 256 L 268 67 V 189 L 256 198 H 199 Z"
          strokeWidth="1.4"
        />
        <line x1="256" y1="58.5" x2="256" y2="197.5" strokeWidth="0.55" opacity="0.5" />

        {/* 标志性凹槽 G 徽标 */}
        <rect x="219" y="80" width="29" height="14" rx="4" strokeWidth="1.15" />
        <rect x="221.5" y="82" width="24" height="10" rx="2.6" strokeWidth="0.55" opacity="0.7" />
        <path
          d="M 240 84.5 H 230 C 227.8 84.5, 226.5 85.7, 226.5 87.2 C 226.5 88.7, 227.8 89.8, 230 89.8 H 239 V 87.4 H 233.5"
          strokeWidth="1.25"
        />

        {/* T / W POWER ZOOM 电动推杆滑槽 */}
        <rect x="219" y="102" width="31" height="52" rx="5.5" strokeWidth="1.05" />
        <rect x="223" y="106" width="23" height="44" rx="3" strokeWidth="0.75" />
        {/* 菱格滚花滑块本体 */}
        <rect
          x="225"
          y="112"
          width="19"
          height="32"
          rx="2.2"
          fill={`url(#${gripHatchId})`}
          strokeWidth="1.0"
        />
        {/* T / W 标注与 POWER ZOOM */}
        <g fill="currentColor" stroke="none" fontFamily={CAD_MONO} textAnchor="middle">
          <text x="211" y="114" fontSize="7.6" fontWeight="600">T</text>
          <text x="211" y="148" fontSize="7.6" fontWeight="600">W</text>
          <text x="234.5" y="164" fontSize="5.0" letterSpacing="0.06em">POWER</text>
          <text x="234.5" y="170.5" fontSize="5.0" letterSpacing="0.06em">ZOOM</text>
        </g>

        {/* 5. 后镜颈 + E-mount 标识 + 白点 + 金属卡口 */}
        <path
          d="M 268 67 H 294 L 298 73 V 183 L 294 189 H 268"
          strokeWidth="1.4"
        />
        <line x1="294" y1="67.5" x2="294" y2="188.5" strokeWidth="0.6" opacity="0.6" />
        <circle cx="286" cy="128" r="3.0" fill="currentColor" stroke="none" />
        <text
          x="286"
          y="153"
          transform="rotate(-90 286 153)"
          textAnchor="middle"
          dominantBaseline="central"
          fill="currentColor"
          stroke="none"
          fontSize="5.8"
          letterSpacing="0.05em"
          fontFamily={CAD_MONO}
        >
          {modelHint}
        </text>

        {/* 不锈钢 E-mount 卡口（右侧竖向） */}
        <path d="M 298 83 H 309 L 312 87 V 169 L 309 173 H 298" strokeWidth="1.3" />
        <line x1="304.5" y1="83.5" x2="304.5" y2="172.5" strokeWidth="0.65" opacity="0.75" />
        <path d="M 312 93 H 315 V 104 H 312" strokeWidth="0.95" />
        <path d="M 312 152 H 315 V 163 H 312" strokeWidth="0.95" />
      </g>
    </svg>
  );
}

/**
 * 7. SG-image 25mm F1.8 AF 金属饼干头工程蓝图（SgImagePancakeBlueprint）
 * 1:1 复刻深光 25mm F1.8 AF 银色超薄饼干定焦：
 * 扁平超薄轮廓（宽矮 2:1 比例）、前口卡槽与顶部居中红点、全宽精密竖纹金属滚花对焦环、
 * 阶梯斜收下镜筒（25mm F1.8 AF ▮ SG-image  0.3m-∞）与紧凑金属卡口。
 */
export function SgImagePancakeBlueprint({
  focal = "25mm",
  aperture = "F1.8",
  brandText = "SG-image",
  minFocus = "0.3m-∞",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  brandText?: string;
  minFocus?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrowId = `sgp-arr-${uid}`;
  const cx = 180;

  const focusRibs = cylindricalRibs(cx, 110, 66);
  const specLeft = `${focal} ${aperture} AF`;

  return (
    <svg
      viewBox={showDimensions ? "0 0 368 256" : "52 60 256 154"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrowId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.58" opacity="0.72">
          <line x1={cx - 112} y1="22" x2={cx - 112} y2="96" />
          <line x1={cx + 112} y1="22" x2={cx + 112} y2="96" />
          <line
            x1={cx - 110.5}
            y1="28"
            x2={cx + 110.5}
            y2="28"
            markerStart={`url(#${arrowId})`}
            markerEnd={`url(#${arrowId})`}
          />
          <text x={cx} y="23" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontFamily={CAD_MONO}>
            Ø63 · PANCAKE AF
          </text>

          <line x1={cx + 112} y1="74" x2="334" y2="74" />
          <line x1={cx + 76} y1="186" x2="334" y2="186" />
          <line
            x1="326"
            y1="75.5"
            x2="326"
            y2="184.5"
            markerStart={`url(#${arrowId})`}
            markerEnd={`url(#${arrowId})`}
          />
          <text
            x="332"
            y="130"
            transform="rotate(90 332 130)"
            textAnchor="middle"
            fill="currentColor"
            stroke="none"
            fontSize="7.6"
            fontFamily={CAD_MONO}
          >
            32.0
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 1. 前镜口卡口唇与遮光罩微槽 */}
        <path
          d={`M ${cx - 93} 74 H ${cx + 93} L ${cx + 96} 77 V 84 H ${cx - 96} V 77 Z`}
          strokeWidth="1.25"
        />
        <line x1={cx - 88} y1="77.5" x2={cx + 88} y2="77.5" strokeWidth="0.55" opacity="0.6" />
        {/* 左右微小前口卡槽缺口 */}
        <line x1={cx - 96} y1="80.5" x2={cx - 72} y2="80.5" strokeWidth="0.7" opacity="0.7" />
        <line x1={cx + 72} y1="80.5" x2={cx + 96} y2="80.5" strokeWidth="0.7" opacity="0.7" />

        {/* 2. 上肩斜面倒角 + 标志性居中红点 */}
        <path
          d={`M ${cx - 96} 84 L ${cx - 110} 92 V 104 H ${cx + 110} V 92 L ${cx + 96} 84`}
          strokeWidth="1.35"
        />
        <line x1={cx - 110} y1="92" x2={cx + 110} y2="92" strokeWidth="0.65" opacity="0.62" />
        {/* 标志性居中 Ember 红点 */}
        <circle cx={cx} cy="97.5" r="2.6" fill="#d3542e" stroke="none" />

        {/* 3. 全宽金属精密竖纹滚花对焦环（上下双倒角） */}
        <path
          d={`M ${cx - 110} 104 H ${cx + 110} L ${cx + 112.5} 107.5 V 144.5 L ${cx + 110} 148 H ${cx - 110} L ${cx - 112.5} 144.5 V 107.5 Z`}
          strokeWidth="1.4"
        />
        <line x1={cx - 112} y1="107.5" x2={cx + 112} y2="107.5" strokeWidth="0.55" opacity="0.68" />
        <line x1={cx - 112} y1="144.5" x2={cx + 112} y2="144.5" strokeWidth="0.55" opacity="0.68" />
        <g strokeWidth="0.56" opacity="0.76">
          {focusRibs.map((x, i) => (
            <line key={`pr-${i}`} x1={x} y1="107.8" x2={x} y2="144.2" />
          ))}
        </g>

        {/* 滚花下方过渡斜面肩 */}
        <path
          d={`M ${cx - 110} 148 L ${cx - 103} 156 H ${cx + 103} L ${cx + 110} 148`}
          strokeWidth="1.25"
        />

        {/* 4. 下镜筒铭文环：25mm F1.8 AF ▮ SG-image   0.3m-∞ */}
        <path
          d={`M ${cx - 103} 156 H ${cx + 103} L ${cx + 98} 182 L ${cx + 93} 186 H ${cx - 93} L ${cx - 98} 182 Z`}
          strokeWidth="1.4"
        />
        <line x1={cx - 98} y1="182" x2={cx + 98} y2="182" strokeWidth="0.55" opacity="0.55" />

        {/* 居中竖向黑胶囊分隔条 */}
        <rect x={cx - 1.7} y="164.5" width="3.4" height="11" rx="1.6" fill="currentColor" stroke="none" />

        {/* 左侧焦段光圈 + 右侧 SG-image + 最右对焦距离 */}
        <text
          x={cx - 7}
          y="173"
          textAnchor="end"
          fill="currentColor"
          stroke="none"
          fontSize="9.6"
          fontWeight="500"
          letterSpacing="0.02em"
          fontFamily={CAD_MONO}
        >
          {specLeft}
        </text>
        <text
          x={cx + 7}
          y="173"
          textAnchor="start"
          fill="currentColor"
          stroke="none"
          fontSize="9.6"
          fontWeight="500"
          letterSpacing="0.02em"
          fontFamily={CAD_MONO}
        >
          {brandText}
        </text>
        <text
          x={cx + 87}
          y="173"
          textAnchor="end"
          fill="currentColor"
          stroke="none"
          fontSize="6.4"
          fontFamily={CAD_MONO}
          opacity="0.82"
        >
          {minFocus}
        </text>

        {/* 5. 紧凑金属卡口底环 */}
        <path
          d={`M ${cx - 75} 186 H ${cx + 75} V 192 H ${cx - 75} Z`}
          strokeWidth="1.15"
        />
        <path
          d={`M ${cx - 72} 192 H ${cx + 72} V 200 L ${cx + 68} 202.5 H ${cx - 68} L ${cx - 72} 200 Z`}
          strokeWidth="1.3"
        />
        {/* 卡口两侧微小锁耳 */}
        <line x1={cx - 76} y1="197.5" x2={cx - 72} y2="197.5" strokeWidth="1.05" />
        <line x1={cx + 72} y1="197.5" x2={cx + 76} y2="197.5" strokeWidth="1.05" />
        <g strokeWidth="0.65" opacity="0.78">
          <rect x={cx - 56} y="195.5" width="3.5" height="3" rx="0.5" fill="currentColor" stroke="none" opacity="0.65" />
          <rect x={cx + 52.5} y="195.5" width="3.5" height="3" rx="0.5" fill="currentColor" stroke="none" opacity="0.65" />
        </g>
      </g>
    </svg>
  );
}

/**
 * 8. Sony G Master 望远白炮专利正视蓝图（FE 100-400mm F4.5-5.6 GM OSS）
 * 1:1 复刻 sony 100-400gm.png（ø93.9 × 205.0mm）：
 * 阶梯防撞黑前口 + 密纹变焦/对焦双橡胶大环 + 标志性橙红底 G Master 徽牌与三向对焦保持键 +
 * 滚花 SMOOTH/TIGHT 变焦阻尼环 + 多联控制开关槽 + 可拆式前倾脚架环与锁紧旋钮 + 锥形尾筒。
 */
export function SonyGMTelephotoBlueprint({
  focal = "100-400mm",
  aperture = "F4.5-5.6",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `sgm-${uid}`;
  const cx = 148;
  const frontRibs = cylindricalRibs(cx, 69, 48, 0.48);
  const rearRibs = cylindricalRibs(cx, 67, 46, 0.48);
  const torqueRibs = cylindricalRibs(cx, 65, 36, 0.475);

  return (
    <svg
      viewBox={showDimensions ? "0 0 338 398" : "58 26 218 342"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="76" y1="14" x2="76" y2="40" />
          <line x1="220" y1="14" x2="220" y2="40" />
          <line x1="77.5" y1="20" x2="218.5" y2="20" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø93.9 · ø77 G MASTER
          </text>
          <line x1="220" y1="40" x2="312" y2="40" />
          <line x1="196" y1="354" x2="312" y2="354" />
          <line x1="304" y1="41.5" x2="304" y2="352.5" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="310" y="197" transform="rotate(90 310 197)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            205.0
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* ISO 128 中心光轴 */}
        <line x1={cx} y1="32" x2={cx} y2="360" strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* 前口防撞黑圈 + 遮光罩卡口阶梯唇 */}
        <path d="M 83 37 H 213 L 216 41 H 80 Z" strokeWidth="1.05" />
        <path d="M 80 41 H 216 L 220 46 V 60 L 218 63 H 78 L 76 60 V 46 Z" strokeWidth="1.35" />
        <line x1="76" y1="50" x2="220" y2="50" strokeWidth="0.6" opacity="0.68" />
        <line x1="76" y1="56" x2="220" y2="56" strokeWidth="0.42" opacity="0.45" />

        {/* 前宽幅变焦橡胶环（斜倒角肩 + 高密余弦防滑棱） */}
        <path d="M 78 63 H 218 L 220 66 V 104 L 218 107 H 78 L 76 104 V 66 Z" strokeWidth="1.3" />
        <g strokeWidth="0.52" opacity="0.78">
          {frontRibs.map((x, i) => (
            <line key={`f-${i}`} x1={x} y1="65.5" x2={x} y2="104.5" />
          ))}
        </g>

        {/* 中部白漆装饰段 + 标志性橙红底 G Master 徽牌 + 两侧凹嵌对焦保持键 */}
        <rect x="78" y="107" width="140" height="33" strokeWidth="1.25" />
        <line x1="78" y1="112" x2="218" y2="112" strokeWidth="0.42" opacity="0.42" />
        <line x1="78" y1="135" x2="218" y2="135" strokeWidth="0.42" opacity="0.42" />
        <rect x="136" y="115" width="24" height="17" rx="3.2" stroke="#d3542e" strokeWidth="1.25" fill="#d3542e" fillOpacity="0.1" />
        <text x={cx} y="127.5" textAnchor="middle" fill="#d3542e" stroke="none" fontSize="11" fontWeight="700" fontFamily={CAD_MONO}>
          G
        </text>
        <circle cx="96" cy="123.5" r="6.2" strokeWidth="0.62" opacity="0.6" />
        <circle cx="96" cy="123.5" r="4.0" strokeWidth="0.95" />
        <circle cx="200" cy="123.5" r="6.2" strokeWidth="0.62" opacity="0.6" />
        <circle cx="200" cy="123.5" r="4.0" strokeWidth="0.95" />

        {/* 后宽幅对焦橡胶环 */}
        <path d="M 80 140 H 216 L 218 143 V 194 L 216 197 H 80 L 78 194 V 143 Z" strokeWidth="1.3" />
        <g strokeWidth="0.52" opacity="0.78">
          {rearRibs.map((x, i) => (
            <line key={`r-${i}`} x1={x} y1="142.5" x2={x} y2="194.5" />
          ))}
        </g>

        {/* 变焦阻尼环（微滚花带 + SMOOTH ── TIGHT 刻度箭头） */}
        <rect x="82" y="197" width="132" height="23" strokeWidth="1.15" />
        <line x1="82" y1="205" x2="214" y2="205" strokeWidth="0.55" opacity="0.6" />
        <g strokeWidth="0.4" opacity="0.58">
          {torqueRibs.map((x, i) => (
            <line key={`tq-${i}`} x1={x} y1="198" x2={x} y2="204" />
          ))}
        </g>
        <text x="108" y="215.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.0" letterSpacing="0.06em" fontFamily={CAD_MONO} opacity="0.82">
          SMOOTH
        </text>
        <line x1="126" y1="213.8" x2="170" y2="213.8" strokeWidth="0.52" opacity="0.65" />
        <line x1={cx} y1="210.5" x2={cx} y2="217" strokeWidth="0.95" />
        <text x="188" y="215.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.0" letterSpacing="0.06em" fontFamily={CAD_MONO} opacity="0.82">
          TIGHT
        </text>

        {/* SONY 铭文与控制开关控制台（左侧内凹 AF/MF · OSS 开关组） */}
        <rect x="84" y="220" width="128" height="44" strokeWidth="1.25" />
        <rect x="88" y="226" width="14" height="32" rx="2.2" strokeWidth="0.78" opacity="0.78" />
        <rect x="91" y="230" width="8" height="7" rx="1.2" strokeWidth="0.68" />
        <rect x="91" y="244" width="8" height="7" rx="1.2" strokeWidth="0.68" />
        <text x={cx + 9} y="239.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.8" fontWeight="600" letterSpacing="0.18em" fontFamily={CAD_MONO}>
          SONY
        </text>
        <text x={cx + 9} y="254" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.9" letterSpacing="0.03em" fontFamily={CAD_MONO} opacity="0.8">
          FE {focal} {aperture} GM OSS
        </text>

        {/* 可旋转三脚架环（含 90° 定位点 + 锁紧翼形旋钮 + 雕塑流线前倾阿卡脚座） */}
        <rect x="84" y="264" width="128" height="24" strokeWidth="1.25" />
        <line x1="84" y1="270" x2="212" y2="270" strokeWidth="0.45" opacity="0.48" />
        <line x1="84" y1="282" x2="212" y2="282" strokeWidth="0.45" opacity="0.48" />
        <circle cx={cx} cy="276" r="1.5" fill="#d3542e" stroke="none" opacity="0.82" />
        {/* 雕塑流线脚座（贴合实拍 sony 100-400gm.png 的折角悬臂 + 锁紧大旋钮） */}
        <path
          d="M 212 266 H 231 C 236 266, 239 269.5, 239 275 V 289 L 254 294 C 258 295.5, 260 293, 260 288 V 225 C 260 221, 257 219, 253 219 H 246 V 274 L 234 282 H 212"
          strokeWidth="1.2"
        />
        <path d="M 246 226 H 260 M 246 270 H 260" strokeWidth="0.52" opacity="0.55" />
        <rect x="223" y="270" width="12" height="10" rx="2.5" strokeWidth="0.82" />
        <circle cx="229" cy="275" r="2.2" strokeWidth="0.55" />

        {/* 锥形白漆镜尾收口 + 防尘密封线 + E 卡口 */}
        <path d="M 84 288 L 102 320 H 194 L 212 288" strokeWidth="1.28" />
        <line x1="92" y1="304" x2="204" y2="304" strokeWidth="0.45" opacity="0.45" />
        <rect x="102" y="320" width="92" height="20" strokeWidth="1.2" />
        <circle cx={cx} cy="330" r="2.2" fill="currentColor" stroke="none" opacity="0.8" />
        <VerticalMountBase cx={cx} y={340} width={96} />
      </g>
    </svg>
  );
}

/**
 * 9. Sony 黑筒望远变焦专利正视蓝图（FE 100-400mm F5.6-8 OSS）
 * 1:1 复刻 sony 100-400.webp（ø78.2 × 164.5mm）：
 * 阶梯前口 + 双高密余弦防滑环 + 居中双环对焦保持圆钮 + 100/200/300/400 焦段刻环 +
 * 双排凹槽滑块开关板（∞-3m / FULL · AF/MF 与 OSS ON/OFF）+ 锥形尾筒与 E-mount 铭文。
 */
export function SonyBlackTelephotoBlueprint({
  focal = "100-400mm",
  aperture = "F5.6-8",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `sbt-${uid}`;
  const cx = 148;
  const frontRibs = cylindricalRibs(cx, 66, 46, 0.48);
  const zoomRibs = cylindricalRibs(cx, 67, 48, 0.48);

  return (
    <svg
      viewBox={showDimensions ? "0 0 314 374" : "64 26 168 320"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="79" y1="14" x2="79" y2="40" />
          <line x1="217" y1="14" x2="217" y2="40" />
          <line x1="80.5" y1="20" x2="215.5" y2="20" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø78.2 · E-MOUNT TELE
          </text>
          <line x1="217" y1="40" x2="288" y2="40" />
          <line x1="196" y1="330" x2="288" y2="330" />
          <line x1="280" y1="41.5" x2="280" y2="328.5" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="286" y="185" transform="rotate(90 286 185)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            164.5
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <line x1={cx} y1="32" x2={cx} y2="336" strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* 前口遮光罩卡口双阶梯 */}
        <path d="M 86 38 H 210 L 213 42 H 83 Z" strokeWidth="1.05" />
        <path d="M 83 42 H 213 L 216 47 V 56 H 80 V 47 Z" strokeWidth="1.32" />
        <line x1="80" y1="50" x2="216" y2="50" strokeWidth="0.52" opacity="0.55" />

        {/* 前宽对焦环（斜倒角肩 + 高密余弦防滑棱） */}
        <path d="M 80 56 H 216 L 218 59 V 97 L 216 100 H 80 L 78 97 V 59 Z" strokeWidth="1.28" />
        <g strokeWidth="0.5" opacity="0.78">
          {frontRibs.map((x, i) => (
            <line key={`f-${i}`} x1={x} y1="58.5" x2={x} y2="97.5" />
          ))}
        </g>

        {/* 居中凹嵌双环对焦保持圆钮段 */}
        <rect x="80" y="100" width="136" height="34" strokeWidth="1.25" />
        <line x1="80" y1="105" x2="216" y2="105" strokeWidth="0.42" opacity="0.42" />
        <circle cx={cx} cy="117" r="11.2" strokeWidth="0.65" opacity="0.62" />
        <circle cx={cx} cy="117" r="8.2" strokeWidth="1.12" />
        <circle cx={cx} cy="117" r="5.2" strokeWidth="0.48" opacity="0.55" />

        {/* 超宽主变焦橡胶环 */}
        <path d="M 79 134 H 217 L 219 137 V 207 L 217 210 H 79 L 77 207 V 137 Z" strokeWidth="1.32" />
        <g strokeWidth="0.52" opacity="0.8">
          {zoomRibs.map((x, i) => (
            <line key={`z-${i}`} x1={x} y1="136.5" x2={x} y2="207.5" />
          ))}
        </g>

        {/* 焦段刻环 100 200 300 400 + 基准刻线 */}
        <rect x="81" y="210" width="134" height="16" strokeWidth="1.12" />
        <line x1="104" y1="210" x2="104" y2="213.5" strokeWidth="0.85" />
        <g fill="currentColor" stroke="none" fontSize="6.2" fontFamily={CAD_MONO} textAnchor="middle">
          <text x="104" y="221.5">100</text>
          <text x="133" y="221.5">200</text>
          <text x="163" y="221.5">300</text>
          <text x="192" y="221.5">400</text>
        </g>

        {/* 双排凹槽滑块开关板：AF/MF（含 ∞-3m / FULL 括号线）+ OSS ON/OFF */}
        <rect x="81" y="226" width="134" height="54" strokeWidth="1.25" />
        <text x={cx} y="235.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.8" fontFamily={CAD_MONO} opacity="0.75">
          ∞-3m · FULL
        </text>
        <rect x="128" y="238.5" width="40" height="11" rx="2.5" strokeWidth="0.92" />
        <rect x="130.5" y="240.5" width="14" height="7" rx="1.4" strokeWidth="0.82" />
        <line x1="134.5" y1="241.8" x2="134.5" y2="246.2" strokeWidth="0.45" opacity="0.68" />
        <line x1="137.5" y1="241.8" x2="137.5" y2="246.2" strokeWidth="0.45" opacity="0.68" />
        <line x1="140.5" y1="241.8" x2="140.5" y2="246.2" strokeWidth="0.45" opacity="0.68" />
        <text x="122" y="246.5" textAnchor="end" fill="currentColor" stroke="none" fontSize="5.4" fontFamily={CAD_MONO}>AF</text>
        <text x="174" y="246.5" textAnchor="start" fill="currentColor" stroke="none" fontSize="5.4" fontFamily={CAD_MONO}>MF</text>

        <text x={cx} y="260.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.2" fontFamily={CAD_MONO}>OSS</text>
        <rect x="128" y="263.5" width="40" height="11" rx="2.5" strokeWidth="0.92" />
        <rect x="130.5" y="265.5" width="14" height="7" rx="1.4" strokeWidth="0.82" />
        <line x1="134.5" y1="266.8" x2="134.5" y2="271.2" strokeWidth="0.45" opacity="0.68" />
        <line x1="137.5" y1="266.8" x2="137.5" y2="271.2" strokeWidth="0.45" opacity="0.68" />
        <line x1="140.5" y1="266.8" x2="140.5" y2="271.2" strokeWidth="0.45" opacity="0.68" />
        <text x="122" y="271.5" textAnchor="end" fill="currentColor" stroke="none" fontSize="5.2" fontFamily={CAD_MONO}>ON</text>
        <text x="174" y="271.5" textAnchor="start" fill="currentColor" stroke="none" fontSize="5.2" fontFamily={CAD_MONO}>OFF</text>

        {/* 斜收镜尾 + E-mount 铭文 + 白色安装点 */}
        <path d="M 81 280 L 98 298 H 198 L 215 280" strokeWidth="1.25" />
        <rect x="98" y="298" width="100" height="18" strokeWidth="1.18" />
        <text x={cx} y="309.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.0" letterSpacing="0.04em" fontFamily={CAD_MONO} opacity="0.78">
          E-mount · {focal} {aperture}
        </text>
        <VerticalMountBase cx={cx} y={316} width={96} />
      </g>
    </svg>
  );
}

/**
 * 10. Fujifilm GF 45-100mm F4 R LM OIS WR 中画幅变焦专利正视蓝图
 * 1:1 复刻 gf45-100.webp（ø93.0 × 144.5mm）：
 * 双阶中画幅前遮光罩卡口唇 + 高密余弦对焦/变焦大环 + 焦段刻环 + 标志性红 A / C 锁机械光圈环 +
 * 凹槽 OFF/OIS/ON 滑块 + 金属 GF FUJINON 徽牌 + 锥形尾筒。
 */
export function FujinonGFZoomBlueprint({
  focal = "45-100mm",
  aperture = "1:4",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `fgz-${uid}`;
  const cx = 148;
  const focusRibs = cylindricalRibs(cx, 74, 48, 0.48);
  const zoomRibs = cylindricalRibs(cx, 78, 52, 0.48);
  const apRibs = cylindricalRibs(cx, 71, 44, 0.475);

  return (
    <svg
      viewBox={showDimensions ? "0 0 320 330" : "56 26 184 278"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="68" y1="14" x2="68" y2="40" />
          <line x1="228" y1="14" x2="228" y2="40" />
          <line x1="69.5" y1="20" x2="226.5" y2="20" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø93.0 · ø82 GF ZOOM
          </text>
          <line x1="228" y1="40" x2="296" y2="40" />
          <line x1="202" y1="288" x2="296" y2="288" />
          <line x1="288" y1="41.5" x2="288" y2="286.5" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="294" y="164" transform="rotate(90 294 164)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            144.5
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <line x1={cx} y1="32" x2={cx} y2="296" strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* 中画幅前口双阶遮光罩卡口与斜肩铭文环 */}
        <path d="M 80 38 H 216 L 220 43 H 76 Z" strokeWidth="1.05" />
        <path d="M 76 43 H 220 L 228 50 V 62 H 68 V 50 Z" strokeWidth="1.35" />
        <text x={cx} y="57.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.2" letterSpacing="0.06em" fontFamily={CAD_MONO} opacity="0.82">
          FUJINON GF {focal} {aperture} R LM OIS WR
        </text>

        {/* 前对焦细密环 */}
        <path d="M 70 62 H 226 L 228 65 V 85 L 226 88 H 70 L 68 85 V 65 Z" strokeWidth="1.25" />
        <g strokeWidth="0.48" opacity="0.78">
          {focusRibs.map((x, i) => (
            <line key={`f-${i}`} x1={x} y1="64.5" x2={x} y2="85.5" />
          ))}
        </g>
        <line x1="72" y1="90.5" x2="224" y2="90.5" strokeWidth="0.55" opacity="0.55" />

        {/* 超大中画幅变焦橡胶环 */}
        <path d="M 68 92 H 228 L 230 95 V 151 L 228 154 H 68 L 66 151 V 95 Z" strokeWidth="1.32" />
        <g strokeWidth="0.52" opacity="0.8">
          {zoomRibs.map((x, i) => (
            <line key={`z-${i}`} x1={x} y1="94.5" x2={x} y2="151.5" />
          ))}
        </g>

        {/* 焦段刻环 45 60 80 100 */}
        <rect x="74" y="154" width="148" height="16" strokeWidth="1.15" />
        <line x1="104" y1="154" x2="104" y2="157.5" strokeWidth="0.9" />
        <g fill="currentColor" stroke="none" fontSize="6.4" fontFamily={CAD_MONO} textAnchor="middle">
          <text x="104" y="165.5">45</text>
          <text x="133" y="165.5">60</text>
          <text x="163" y="165.5">80</text>
          <text x="192" y="165.5">100</text>
        </g>

        {/* 富士标志性机械光圈环（C + Ember 红 A + 32 16 8 5.6 4 + 1/3 档刻点 + 滚花带） */}
        <rect x="76" y="170" width="144" height="29" strokeWidth="1.2" />
        <line x1={cx} y1="168" x2={cx} y2="173" strokeWidth="0.95" />
        <g fill="currentColor" stroke="none" fontSize="5.8" fontFamily={CAD_MONO} textAnchor="middle">
          <text x="93" y="180.5">C</text>
          <text x="110" y="180.5" fill="#d3542e" fontWeight="700">A</text>
          <text x="129" y="180.5">32</text>
          <text x="148" y="180.5">16</text>
          <text x="166" y="180.5">8</text>
          <text x="184" y="180.5">5.6</text>
          <text x="202" y="180.5">4</text>
        </g>
        <g strokeWidth="0.46" opacity="0.76">
          {apRibs.map((x, i) => (
            <line key={`a-${i}`} x1={x} y1="184.5" x2={x} y2="196.5" />
          ))}
        </g>

        {/* 镜尾凹槽 OIS 开关 + GF FUJINON 金属徽牌 + 红安装点 */}
        <rect x="78" y="199" width="140" height="49" strokeWidth="1.25" />
        <rect x="92" y="209" width="44" height="22" rx="3.2" strokeWidth="0.88" />
        <text x="114" y="217" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.6" fontFamily={CAD_MONO}>OFF · OIS · ON</text>
        <rect x="106" y="220" width="16" height="7" rx="1.4" strokeWidth="0.78" />
        <line x1="111" y1="221.5" x2="111" y2="225.5" strokeWidth="0.45" opacity="0.65" />
        <line x1="114" y1="221.5" x2="114" y2="225.5" strokeWidth="0.45" opacity="0.65" />
        <line x1="117" y1="221.5" x2="117" y2="225.5" strokeWidth="0.45" opacity="0.65" />

        <rect x="166" y="210" width="32" height="19" rx="2.4" strokeWidth="0.95" />
        <line x1="169" y1="222.5" x2="195" y2="222.5" strokeWidth="0.45" opacity="0.55" />
        <text x="182" y="220" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontWeight="700" fontFamily={CAD_MONO}>GF</text>
        <text x="182" y="227" textAnchor="middle" fill="currentColor" stroke="none" fontSize="3.8" letterSpacing="0.08em" fontFamily={CAD_MONO}>FUJINON</text>

        <path d="M 78 248 L 94 274 H 202 L 218 248" strokeWidth="1.28" />
        <circle cx={cx} cy="264" r="2.0" fill="#d3542e" stroke="none" opacity="0.86" />
        <VerticalMountBase cx={cx} y={274} width={110} />
      </g>
    </svg>
  );
}

/**
 * 11. Fujifilm GF 80mm F1.7 R WR 中画幅大光圈人像定焦专利正视蓝图
 * 1:1 复刻 gf80.jpg（ø94.7 × 99.2mm）：
 * 粗壮大口径双阶前遮光罩唇 + 超宽密纹对焦环 + 标志性内凹腰线 + 左侧光圈锁钮与红 A 机械光圈环 +
 * 紧凑弧面尾筒 + GF 金属徽牌 + 80 刻字与红安装点。
 */
export function FujinonGFPrimeBlueprint({
  focal = "80mm",
  aperture = "1:1.7",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `fgp-${uid}`;
  const cx = 148;
  const focusRibs = cylindricalRibs(cx, 83, 54, 0.48);
  const apRibs = cylindricalRibs(cx, 75, 46, 0.475);

  return (
    <svg
      viewBox={showDimensions ? "0 0 322 284" : "50 26 196 232"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="62" y1="14" x2="62" y2="42" />
          <line x1="234" y1="14" x2="234" y2="42" />
          <line x1="63.5" y1="20" x2="232.5" y2="20" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø94.7 · ø77 GF PRIME
          </text>
          <line x1="234" y1="42" x2="298" y2="42" />
          <line x1="208" y1="244" x2="298" y2="244" />
          <line x1="290" y1="43.5" x2="290" y2="242.5" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="296" y="143" transform="rotate(90 296 143)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            99.2
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <line x1={cx} y1="32" x2={cx} y2="252" strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* 粗壮大口径双阶遮光罩卡口与斜肩铭文 */}
        <path d="M 80 38 H 216 L 220 43 H 76 Z" strokeWidth="1.05" />
        <path d="M 76 43 H 220 L 234 56 V 68 H 62 V 56 Z" strokeWidth="1.35" />
        <line x1={cx} y1="44" x2={cx} y2="49" strokeWidth="0.9" />
        <text x={cx} y="60.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.4" letterSpacing="0.06em" fontFamily={CAD_MONO} opacity="0.82">
          FUJINON GF {focal} {aperture} R WR ø77
        </text>

        {/* 超宽直纹高密对焦环 */}
        <path d="M 62 68 H 234 L 236 71 V 133 L 234 136 H 62 L 60 133 V 71 Z" strokeWidth="1.32" />
        <g strokeWidth="0.52" opacity="0.82">
          {focusRibs.map((x, i) => (
            <line key={`f-${i}`} x1={x} y1="70.5" x2={x} y2="133.5" />
          ))}
        </g>

        {/* 雕塑凹腰过渡 + 左侧光圈锁钮 + 机械光圈环 */}
        <path d="M 62 136 C 65 142, 68 146, 70 148 H 226 C 228 146, 231 142, 234 136" strokeWidth="1.18" />
        <path d="M 70 154 H 66 V 172 H 70" strokeWidth="0.95" />
        <rect x="70" y="148" width="156" height="34" strokeWidth="1.25" />
        <line x1={cx} y1="145.5" x2={cx} y2="151" strokeWidth="1.0" />
        <g fill="currentColor" stroke="none" fontSize="6.0" fontFamily={CAD_MONO} textAnchor="middle">
          <text x="86" y="160.5" fill="#d3542e" fontWeight="700">A</text>
          <text x="106" y="160.5">16</text>
          <text x="126" y="160.5">11</text>
          <text x="148" y="160.5">5.6</text>
          <text x="169" y="160.5">4</text>
          <text x="189" y="160.5">2.8</text>
          <text x="210" y="160.5">1.7</text>
        </g>
        <g strokeWidth="0.48" opacity="0.76">
          {apRibs.map((x, i) => (
            <line key={`a-${i}`} x1={x} y1="165" x2={x} y2="180" />
          ))}
        </g>

        {/* 紧凑流线下筒 + GF 徽牌 + 80 刻字 + 红安装点 */}
        <path d="M 70 182 C 74 202, 81 218, 88 230 H 208 C 215 218, 222 202, 226 182" strokeWidth="1.28" />
        <rect x="94" y="194" width="30" height="18" rx="2.2" strokeWidth="0.95" />
        <line x1="97" y1="206" x2="121" y2="206" strokeWidth="0.45" opacity="0.55" />
        <text x="109" y="203.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontWeight="700" fontFamily={CAD_MONO}>GF</text>
        <text x="109" y="210.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="3.8" letterSpacing="0.06em" fontFamily={CAD_MONO}>FUJINON</text>
        <text x={cx} y="218" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8.4" fontWeight="600" fontFamily={CAD_MONO}>
          {focal.replace(/mm$/i, "")}
        </text>
        <circle cx={cx} cy="225" r="2.0" fill="#d3542e" stroke="none" opacity="0.88" />
        <VerticalMountBase cx={cx} y={230} width={112} />
      </g>
    </svg>
  );
}

/**
 * 12. 铭匠 TTArtisan AF 35mm F1.8 II 紧凑全金属定焦专利正视蓝图
 * 1:1 复刻 铭匠 AF35IIDP.webp（ø60.0 × 49.0mm）：
 * 顶部双遮光罩卡耳与红对位短杠 + 精密直壁斜肩 + 超密直纹金属对焦环 + 光洁阳极筒身 + 底部短竖基准线。
 */
export function TTArtisanCompactAFBlueprint({
  focal = "35",
  aperture = "1.8",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `tta-${uid}`;
  const cx = 148;
  const ribs = cylindricalRibs(cx, 75, 52, 0.48);
  const cleanFocal = focal.replace(/mm$/i, "").trim() || "35";
  const cleanAp = aperture.replace(/^[fFtT]\/?/, "").replace(/^1:/, "").trim() || "1.8";

  return (
    <svg
      viewBox={showDimensions ? "0 0 314 228" : "58 32 180 168"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="70" y1="18" x2="70" y2="54" />
          <line x1="226" y1="18" x2="226" y2="54" />
          <line x1="71.5" y1="24" x2="224.5" y2="24" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="19.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø60.0 · ø52 COMPACT AF
          </text>
          <line x1="226" y1="45" x2="288" y2="45" />
          <line x1="210" y1="186" x2="288" y2="186" />
          <line x1="280" y1="46.5" x2="280" y2="184.5" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="286" y="115.5" transform="rotate(90 286 115.5)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            49.0
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <line x1={cx} y1="38" x2={cx} y2="192" strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* 顶部遮光罩双卡耳与居中红短对位线 */}
        <path d="M 86 45 H 210 L 214 49 H 82 Z" strokeWidth="1.05" />
        <line x1="82" y1="49" x2="78" y2="49" strokeWidth="1.15" />
        <line x1="214" y1="49" x2="218" y2="49" strokeWidth="1.15" />
        <path d="M 76 52 H 220 L 226 59 V 68 H 70 V 59 Z" strokeWidth="1.32" />
        <line x1={cx} y1="53.5" x2={cx} y2="58.5" stroke="#d3542e" strokeWidth="1.25" opacity="0.9" />
        <line x1="72" y1="62" x2="224" y2="62" strokeWidth="0.45" opacity="0.5" />

        {/* 上半部高密金属直纹对焦环 */}
        <path d="M 70 68 H 226 L 228 70.5 V 109.5 L 226 112 H 70 L 68 109.5 V 70.5 Z" strokeWidth="1.3" />
        <g strokeWidth="0.5" opacity="0.82">
          {ribs.map((x, i) => (
            <line key={`t-${i}`} x1={x} y1="70.5" x2={x} y2="109.5" />
          ))}
        </g>

        {/* 光洁阳极氧化下桶身 + 居中 AF 1.8/35 刻字 + 锥形尾颈 + 红短对齐线 */}
        <path d="M 70 112 H 226 V 146 L 210 172 H 86 L 70 146 Z" strokeWidth="1.32" />
        <line x1="72" y1="146" x2="224" y2="146" strokeWidth="0.52" opacity="0.48" />
        <text x={cx} y="135" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.2" fontWeight="600" letterSpacing="0.08em" fontFamily={CAD_MONO}>
          AF {cleanAp}/{cleanFocal}
        </text>
        <line x1={cx} y1="154" x2={cx} y2="164" stroke="#d3542e" strokeWidth="1.25" opacity="0.88" />

        <VerticalMountBase cx={cx} y={172} width={104} />
      </g>
    </svg>
  );
}

/**
 * 13. Minolta AF Zoom 100-300mm 经典胶片望远变焦专利正视蓝图
 * 1:1 复刻 美能达100-300.webp（ø73.5 × 101.5mm）：
 * 窄前端对焦环 + 玻璃景深距离窗（m/ft 双刻度 + 红 IR 线）+ 经典五道条纹旭日徽标 + 椭圆形对焦保持键 +
 * 标志性斜向螺旋粗橡胶变焦棱纹 + 100/135/200/300 焦段环 + 后锯齿握圈与红 A 卡口圆点。
 */
export function MinoltaVintageZoomBlueprint({
  focal = "100-300mm",
  aperture = "4.5-5.6",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `mnl-${uid}`;
  const clipId = `mnl-clip-${uid}`;
  const cx = 148;
  const rearSerrations = cylindricalRibs(cx, 66, 36, 0.475);

  return (
    <svg
      viewBox={showDimensions ? "0 0 318 298" : "60 26 176 248"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
        <clipPath id={clipId}>
          <rect x="75" y="130" width="146" height="68" />
        </clipPath>
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="74" y1="14" x2="74" y2="42" />
          <line x1="222" y1="14" x2="222" y2="42" />
          <line x1="75.5" y1="20" x2="220.5" y2="20" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø73.5 · ø55 A-MOUNT
          </text>
          <line x1="222" y1="42" x2="292" y2="42" />
          <line x1="204" y1="260" x2="292" y2="260" />
          <line x1="284" y1="43.5" x2="284" y2="258.5" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="290" y="151" transform="rotate(90 290 151)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            101.5
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <line x1={cx} y1="34" x2={cx} y2="266" strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* 前端窄对焦环与滤镜斜阶 */}
        <path d="M 80 42 H 216 L 220 48 V 66 H 76 V 48 Z" strokeWidth="1.32" />
        <line x1="76" y1="53" x2="220" y2="53" strokeWidth="0.62" opacity="0.7" />
        <line x1="76" y1="59" x2="220" y2="59" strokeWidth="0.45" opacity="0.5" />

        {/* 对焦距离窗 + 经典五纹旭日 MINOLTA 徽标 + 椭圆形凹嵌对焦保持键 */}
        <rect x="76" y="66" width="144" height="62" strokeWidth="1.25" />
        <rect x="108" y="72" width="80" height="19" rx="3.2" strokeWidth="1.05" />
        <rect x="111" y="74.5" width="74" height="14" rx="2" strokeWidth="0.45" opacity="0.5" />
        <line x1="112" y1="81.5" x2="184" y2="81.5" strokeWidth="0.45" opacity="0.62" />
        <line x1={cx} y1="73" x2={cx} y2="76.5" stroke="#d3542e" strokeWidth="0.85" />
        <text x="122" y="79.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.0" fontFamily={CAD_MONO}>1.5</text>
        <text x="148" y="79.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.0" fontFamily={CAD_MONO}>5</text>
        <text x="174" y="79.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.6" fontFamily={CAD_MONO}>∞</text>
        <text x="148" y="88" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.2" fontFamily={CAD_MONO} opacity="0.72">m / ft</text>

        {/* 经典五纹旭日徽标 */}
        <circle cx="110" cy="107" r="8.5" strokeWidth="0.92" />
        {[102.5, 105, 107.5, 110, 112.5].map((y) => (
          <line key={y} x1="102.5" y1={y} x2="117.5" y2={y} strokeWidth="0.55" opacity="0.82" />
        ))}
        <text x="110" y="123" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.6" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          MINOLTA
        </text>
        {/* 椭圆形凹嵌对焦保持键 */}
        <rect x="170" y="101" width="24" height="13" rx="6.5" strokeWidth="0.98" />
        <rect x="173.5" y="103.5" width="17" height="8" rx="4" strokeWidth="0.55" opacity="0.68" />
        <circle cx="182" cy="107.5" r="1.8" strokeWidth="0.6" />

        {/* 美能达标志性斜向螺旋宽棱橡胶变焦环（实拍核心辨识特征！） */}
        <path d="M 74 128 H 222 L 224 131 V 197 L 222 200 H 74 L 72 197 V 131 Z" strokeWidth="1.3" />
        <g clipPath={`url(#${clipId})`} strokeWidth="0.95" opacity="0.74">
          {Array.from({ length: 16 }, (_, i) => {
            const xTop = 58 + i * 13;
            return (
              <g key={`diag-${i}`}>
                <line x1={xTop} y1="128" x2={xTop + 26} y2="200" />
                <line x1={xTop + 4.5} y1="128" x2={xTop + 30.5} y2="200" strokeWidth="0.4" opacity="0.48" />
              </g>
            );
          })}
        </g>

        {/* 焦段刻环 100 135 200 300 */}
        <rect x="76" y="200" width="144" height="16" strokeWidth="1.15" />
        <g fill="currentColor" stroke="none" fontSize="6.2" fontFamily={CAD_MONO} textAnchor="middle">
          <text x="102" y="211.5">100</text>
          <text x="132" y="211.5">135</text>
          <text x="164" y="211.5">200</text>
          <text x="194" y="211.5">300</text>
        </g>

        {/* 尾部锯齿微握圈 + 红 A 卡口圆点 */}
        <path d="M 76 216 L 92 246 H 204 L 220 216" strokeWidth="1.25" />
        <g strokeWidth="0.45" opacity="0.55">
          {rearSerrations.map((x, i) => (
            <line key={`rs-${i}`} x1={x} y1="217" x2={x} y2="222" />
          ))}
        </g>
        <text x={cx} y="233.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.4" fontFamily={CAD_MONO} opacity="0.78">
          AF {focal} 1:{aperture}
        </text>
        <circle cx={cx} cy="241" r="2.3" fill="#d3542e" stroke="none" opacity="0.9" />
        <VerticalMountBase cx={cx} y={246} width={104} />
      </g>
    </svg>
  );
}

/**
 * 14. NiSi Athena Prime 电影定焦专利正视蓝图（35mm T1.9）
 * ø80.0 × 81.3mm：标准 ø80 电影前口 + 300° 荧光对焦标尺 + 双排 0.8-MOD 外凸锯齿电影齿轮环 +
 * 后置可锁 Drop-In 插入式滤镜托架 + 精密金属卡口。
 */
export function NiSiAthenaCineBlueprint({
  focal = "35mm",
  aperture = "T1.9",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `nsa-${uid}`;
  const cx = 148;
  const focusGears = cylindricalGearTeeth(cx, 79, 41, 0.016);
  const irisGears = cylindricalGearTeeth(cx, 75, 39, 0.016);

  return (
    <svg
      viewBox={showDimensions ? "0 0 322 262" : "54 26 192 210"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="68" y1="14" x2="68" y2="40" />
          <line x1="228" y1="14" x2="228" y2="40" />
          <line x1="69.5" y1="20" x2="226.5" y2="20" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø80.0 · M77 CINE PRIME
          </text>
          <line x1="228" y1="40" x2="296" y2="40" />
          <line x1="212" y1="220" x2="296" y2="220" />
          <line x1="288" y1="41.5" x2="288" y2="218.5" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="294" y="130" transform="rotate(90 294 130)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            81.3
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <line x1={cx} y1="32" x2={cx} y2="226" strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* ø80 标准电影前口 + 防眩光内倒角线 + NiSi ATHENA 铭文段 */}
        <rect x="68" y="40" width="160" height="54" strokeWidth="1.35" />
        <line x1="68" y1="47" x2="228" y2="47" strokeWidth="0.65" opacity="0.72" />
        <line x1="68" y1="51" x2="228" y2="51" strokeWidth="0.4" opacity="0.45" />
        <text x={cx} y="64" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.6" letterSpacing="0.2em" fontFamily={CAD_MONO}>
          NiSi ATHENA
        </text>
        <text x={cx} y="81.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="12.5" fontWeight="600" letterSpacing="0.06em" fontFamily={CAD_MONO}>
          {focal} {aperture}
        </text>

        {/* 300° 荧光对焦刻度带 + 刻度短线 + 基准三角标 */}
        <rect x="68" y="94" width="160" height="20" strokeWidth="1.15" />
        <polygon points={`${cx - 2.6},94 ${cx + 2.6},94 ${cx},97.5`} fill="#d3542e" stroke="none" opacity="0.9" />
        <g fill="currentColor" stroke="none" fontSize="5.8" fontFamily={CAD_MONO} textAnchor="middle">
          {[
            { x: 86, t: "0.3" },
            { x: 110, t: "0.5" },
            { x: 134, t: "1" },
            { x: 158, t: "2" },
            { x: 182, t: "5" },
            { x: 208, t: "∞" },
          ].map((m) => (
            <g key={m.t}>
              <line x1={m.x} y1="109.5" x2={m.x} y2="114" stroke="currentColor" strokeWidth="0.65" />
              <text x={m.x} y="106.5">{m.t}</text>
            </g>
          ))}
        </g>

        {/* 0.8-MOD 外凸对焦齿轮环（两侧齿廓锯齿耳 + 圆柱齿脊） */}
        <path
          d="M 66 114 H 230 L 234 117 V 131 L 230 134 H 66 L 62 131 V 117 Z"
          strokeWidth="1.32"
        />
        <g strokeWidth="0.52" opacity="0.84">
          {focusGears.map((g, i) => (
            <g key={`fg-${i}`}>
              <line x1={g.x1} y1="116.5" x2={g.x1} y2="131.5" />
              <line x1={g.x2} y1="116.5" x2={g.x2} y2="131.5" />
            </g>
          ))}
        </g>

        {/* T 档光圈刻环 + 0.8-MOD 光圈齿轮环 */}
        <rect x="72" y="134" width="152" height="22" strokeWidth="1.18" />
        <g fill="currentColor" stroke="none" fontSize="5.8" fontFamily={CAD_MONO} textAnchor="middle">
          {[
            { x: 90, t: "22" },
            { x: 112, t: "11" },
            { x: 134, t: "5.6" },
            { x: 156, t: "4" },
            { x: 178, t: "2.8" },
            { x: 204, t: aperture },
          ].map((m) => (
            <g key={m.t}>
              <line x1={m.x} y1="151.5" x2={m.x} y2="156" stroke="currentColor" strokeWidth="0.62" />
              <text x={m.x} y="147.5">{m.t}</text>
            </g>
          ))}
        </g>
        <path
          d="M 70 156 H 226 L 230 158.5 V 168.5 L 226 171 H 70 L 66 168.5 V 158.5 Z"
          strokeWidth="1.28"
        />
        <g strokeWidth="0.5" opacity="0.84">
          {irisGears.map((g, i) => (
            <g key={`ig-${i}`}>
              <line x1={g.x1} y1="158" x2={g.x1} y2="169" />
              <line x1={g.x2} y1="158" x2={g.x2} y2="169" />
            </g>
          ))}
        </g>

        {/* 后置可锁 Drop-In 插入式滤镜托架（带拉手滚花与锁定拨扣） */}
        <path d="M 74 171 L 84 206 H 212 L 222 171" strokeWidth="1.25" />
        <rect x="180" y="177" width="35" height="23" rx="3" strokeWidth="1.05" />
        <rect x="184" y="181" width="14" height="15" rx="1.8" strokeWidth="0.55" opacity="0.62" />
        <g strokeWidth="0.65" opacity="0.82">
          {[181, 185, 189, 193, 197].map((y) => (
            <line key={y} x1="206" y1={y} x2="213" y2={y} />
          ))}
        </g>
        <text x="131" y="191.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.2" letterSpacing="0.08em" fontFamily={CAD_MONO} opacity="0.76">
          DROP-IN FILTER
        </text>

        <VerticalMountBase cx={cx} y={206} width={104} />
      </g>
    </svg>
  );
}

/**
 * 15. Leica Summilux-M 50mm f/1.4 ASPH 经典旁轴手动定焦专利正视蓝图
 * ø58.6 × 59.3mm：内置可拉出金属遮光罩 + 精密滚花半档机械光圈环 + 经典扇形超焦距景深标尺（带 f 档刻字）+
 * 凹弧月牙对焦指柄（经典 M 镜标志！）+ 红点 Leica 安装标 + 精密 M 卡口。
 */
export function LeicaSummiluxMBlueprint({
  focal = "50mm",
  aperture = "1:1.4",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `lsm-${uid}`;
  const cx = 148;
  const hoodLipRibs = cylindricalRibs(cx, 66, 44, 0.475);
  const apRibs = cylindricalRibs(cx, 68, 46, 0.475);
  const focusRibs = cylindricalRibs(cx, 71, 48, 0.475);

  return (
    <svg
      viewBox={showDimensions ? "0 0 314 248" : "58 30 180 188"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="76" y1="16" x2="76" y2="48" />
          <line x1="220" y1="16" x2="220" y2="48" />
          <line x1="77.5" y1="22" x2="218.5" y2="22" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="17.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø58.6 · E46 M-MOUNT
          </text>
          <line x1="220" y1="44" x2="288" y2="44" />
          <line x1="202" y1="206" x2="288" y2="206" />
          <line x1="280" y1="45.5" x2="280" y2="204.5" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="286" y="125" transform="rotate(90 286 125)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            59.3
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <line x1={cx} y1="36" x2={cx} y2="214" strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* 内置拉出式金属遮光罩（含顶缘微滚花防滑带） */}
        <path d="M 84 44 H 212 L 216 48 V 76 H 80 V 48 Z" strokeWidth="1.32" />
        <line x1="80" y1="56" x2="216" y2="56" strokeWidth="0.58" opacity="0.68" />
        <g strokeWidth="0.4" opacity="0.58">
          {hoodLipRibs.map((x, i) => (
            <line key={`hl-${i}`} x1={x} y1="49" x2={x} y2="55" />
          ))}
        </g>
        <text x={cx} y="69" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.8" fontWeight="600" letterSpacing="0.1em" fontFamily={CAD_MONO}>
          SUMMILUX-M {focal} {aperture}
        </text>

        {/* 精密半档机械光圈环 */}
        <path d="M 78 76 H 218 L 220 79 V 99 L 218 102 H 78 L 76 99 V 79 Z" strokeWidth="1.25" />
        <g fill="currentColor" stroke="none" fontSize="5.8" fontFamily={CAD_MONO} textAnchor="middle">
          <text x="95" y="87">1.4</text>
          <text x="115" y="87">2</text>
          <text x="135" y="87">2.8</text>
          <text x="157" y="87">4</text>
          <text x="178" y="87">8</text>
          <text x="199" y="87">16</text>
        </g>
        <g strokeWidth="0.48" opacity="0.76">
          {apRibs.map((x, i) => (
            <line key={`a-${i}`} x1={x} y1="90.5" x2={x} y2="100" />
          ))}
        </g>

        {/* 经典扇形超焦距景深标尺（带红基准菱形与对称 f 值） */}
        <rect x="80" y="102" width="136" height="30" strokeWidth="1.18" />
        <polygon points={`${cx},104 ${cx + 2.4},107.5 ${cx},111 ${cx - 2.4},107.5`} fill="#d3542e" stroke="none" opacity="0.9" />
        <g strokeWidth="0.58" opacity="0.78">
          <line x1={cx} y1="112" x2={cx} y2="128" />
          <line x1={cx - 10} y1="128" x2={cx - 19} y2="110" />
          <line x1={cx + 10} y1="128" x2={cx + 19} y2="110" />
          <line x1={cx - 20} y1="128" x2={cx - 38} y2="110" />
          <line x1={cx + 20} y1="128" x2={cx + 38} y2="110" />
          <line x1={cx - 30} y1="128" x2={cx - 54} y2="110" />
          <line x1={cx + 30} y1="128" x2={cx + 54} y2="110" />
        </g>
        <g fill="currentColor" stroke="none" fontSize="4.4" fontFamily={CAD_MONO} textAnchor="middle" opacity="0.78">
          <text x={cx - 54} y="108.5">16</text>
          <text x={cx - 38} y="108.5">8</text>
          <text x={cx - 19} y="108.5">4</text>
          <text x={cx + 19} y="108.5">4</text>
          <text x={cx + 38} y="108.5">8</text>
          <text x={cx + 54} y="108.5">16</text>
        </g>

        {/* 滚花对焦环 + 经典 CNC 凹弧月牙对焦指柄（指柄区自动避让滚花，透明底适配任意明暗背景） */}
        <path d="M 76 132 H 220 L 222 135 V 161 L 220 164 H 76 L 74 161 V 135 Z" strokeWidth="1.28" />
        <g strokeWidth="0.5" opacity="0.78">
          {focusRibs.map((x, i) => {
            if (x > 132 && x < 164) {
              return <line key={`f-${i}`} x1={x} y1="134.5" x2={x} y2="140" />;
            }
            return <line key={`f-${i}`} x1={x} y1="134.5" x2={x} y2="161.5" />;
          })}
        </g>
        {/* 立体月牙指柄（纯透明描边 + 凹面手指鞍） */}
        <path
          d="M 131 153 C 134 164, 162 164, 165 153 L 160 140 H 136 Z"
          strokeWidth="1.2"
        />
        <path d="M 137 151 C 141 157, 155 157, 159 151" strokeWidth="0.58" opacity="0.65" />

        {/* 锥形黄铜尾筒 + 标志性 Leica 红色安装圆点 + M 卡口 */}
        <path d="M 80 164 L 94 192 H 202 L 216 164" strokeWidth="1.25" />
        <circle cx={cx} cy="179" r="3.0" fill="#d3542e" stroke="none" opacity="0.92" />
        <VerticalMountBase cx={cx} y={192} width={104} />
      </g>
    </svg>
  );
}

/**
 * 16. Canon RF 红圈 L 系列专业镜头专利正视蓝图（RF 24-70mm F2.8L IS USM / RF 50mm F1.2L USM）
 * ø89.8 × 108.0mm：前口标志性菱形交叉滚花 Control Ring + 醒目 Ember 红色 L 圈 +
 * 宽密纹橡胶变焦/对焦环 + 佳能内凹三联开关槽（AF/MF · STABILIZER · LOCK）+ 银色尾环与红色 RF 短横条定位标。
 */
export function CanonRFRedRingBlueprint({
  focal = "50mm",
  aperture = "F1.2L",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `crf-${uid}`;
  const clipId = `crf-diamond-${uid}`;
  const cx = 148;
  const focusRibs = cylindricalRibs(cx, 79, 52, 0.48);
  const isZoom = focal.includes("-");

  return (
    <svg
      viewBox={showDimensions ? "0 0 320 294" : "52 26 192 242"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
        <clipPath id={clipId}>
          <rect x="69" y="48.5" width="158" height="16.5" />
        </clipPath>
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="66" y1="14" x2="66" y2="42" />
          <line x1="230" y1="14" x2="230" y2="42" />
          <line x1="67.5" y1="20" x2="228.5" y2="20" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø89.8 · ø77 RF L-SERIES
          </text>
          <line x1="230" y1="42" x2="296" y2="42" />
          <line x1="208" y1="252" x2="296" y2="252" />
          <line x1="288" y1="43.5" x2="288" y2="250.5" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="294" y="147" transform="rotate(90 294 147)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            108.0
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <line x1={cx} y1="32" x2={cx} y2="260" strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* 前遮光罩卡口阶梯 + 标志性菱形交叉滚花 Control Ring */}
        <path d="M 76 39 H 220 L 224 44 H 72 Z" strokeWidth="1.05" />
        <path d="M 72 44 H 224 L 228 48.5 V 65.5 H 68 V 48.5 Z" strokeWidth="1.32" />
        <g clipPath={`url(#${clipId})`} strokeWidth="0.42" opacity="0.65">
          {Array.from({ length: 24 }, (_, i) => {
            const x = 62 + i * 7.5;
            return (
              <g key={`dm-${i}`}>
                <line x1={x} y1="48" x2={x + 12} y2="66" />
                <line x1={x + 12} y1="48" x2={x} y2="66" />
              </g>
            );
          })}
        </g>

        {/* 佳能标志性 Ember 红色 L 圈 */}
        <rect x="68" y="65.5" width="160" height="7" strokeWidth="1.15" />
        <line x1="69.5" y1="69" x2="226.5" y2="69" stroke="#d3542e" strokeWidth="2.0" opacity="0.88" />

        {/* 宽密纹橡胶对焦 / 变焦大环 */}
        <path d="M 66 75 H 230 L 232 78 V 141 L 230 144 H 66 L 64 141 V 78 Z" strokeWidth="1.32" />
        <g strokeWidth="0.52" opacity="0.8">
          {focusRibs.map((x, i) => (
            <line key={`f-${i}`} x1={x} y1="77.5" x2={x} y2="141.5" />
          ))}
        </g>

        {/* 铭文段 + 佳能内凹控制开关组（AF/MF + STABILIZER ON/OFF） */}
        <rect x="70" y="144" width="156" height="58" strokeWidth="1.25" />
        {isZoom && (
          <g fill="currentColor" stroke="none" fontSize="5.4" fontFamily={CAD_MONO} textAnchor="middle" opacity="0.8">
            <text x="108" y="153">24</text>
            <text x="135" y="153">35</text>
            <text x="162" y="153">50</text>
            <text x="188" y="153">70</text>
          </g>
        )}
        <text x={cx + 6} y="168" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.2" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          CANON RF
        </text>
        <text x={cx + 6} y="182" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.4" letterSpacing="0.05em" fontFamily={CAD_MONO} opacity="0.82">
          {focal} {aperture} {isZoom ? "IS USM" : "USM"}
        </text>

        {/* 左侧内凹开关组 */}
        <rect x="76" y="158" width="22" height="36" rx="3" strokeWidth="0.82" opacity="0.8" />
        <rect x="79.5" y="162" width="15" height="9" rx="1.6" strokeWidth="0.72" />
        <rect x="81" y="163.5" width="6" height="6" rx="1" strokeWidth="0.62" />
        <rect x="79.5" y="178" width="15" height="9" rx="1.6" strokeWidth="0.72" />
        <rect x="81" y="179.5" width="6" height="6" rx="1" strokeWidth="0.62" />

        {/* 银色装饰环 + 佳能标志性 RF 红色短横条定位标 */}
        <path d="M 70 202 L 88 238 H 208 L 226 202" strokeWidth="1.28" />
        <line x1="82" y1="226" x2="214" y2="226" strokeWidth="0.62" opacity="0.62" />
        <rect x={cx - 4} y="230.5" width="8" height="2.4" rx="0.8" fill="#d3542e" stroke="none" opacity="0.92" />
        <VerticalMountBase cx={cx} y={238} width={116} />
      </g>
    </svg>
  );
}

/**
 * 17. Nikon NIKKOR Z S-Line 带 OLED 信息屏专业镜头专利正视蓝图（Z 24-70mm f/2.8 S / Z 50mm f/1.2 S）
 * ø89.5 × 150.0mm：双阶前口 + 高密余弦对焦/变焦环 + 标志性凹嵌 OLED 参数屏（含 DISP 键）+
 * 凹嵌 L-Fn 圆形功能键 + A/M 开关 + 后置自定义控制环 + S-Line 银质装饰环与 55mm 超大 Z 卡口。
 */
export function NikonZSRingBlueprint({
  focal = "50mm",
  aperture = "f/1.2 S",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `nks-${uid}`;
  const cx = 148;
  const focusRibs = cylindricalRibs(cx, 73, 50, 0.48);
  const ctrlRibs = cylindricalRibs(cx, 69, 44, 0.475);
  const cleanAp = aperture.trim().toUpperCase().endsWith("S") ? aperture.trim().toUpperCase() : `${aperture.trim().toUpperCase()} S`;

  return (
    <svg
      viewBox={showDimensions ? "0 0 320 348" : "58 26 180 296"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="72" y1="14" x2="72" y2="40" />
          <line x1="224" y1="14" x2="224" y2="40" />
          <line x1="73.5" y1="20" x2="222.5" y2="20" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø89.5 · ø82 S-LINE
          </text>
          <line x1="224" y1="40" x2="294" y2="40" />
          <line x1="208" y1="306" x2="294" y2="306" />
          <line x1="286" y1="41.5" x2="286" y2="304.5" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="292" y="173" transform="rotate(90 292 173)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            150.0
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <line x1={cx} y1="32" x2={cx} y2="314" strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* 前遮光罩卡口双阶梯 */}
        <path d="M 80 37 H 216 L 220 42 H 76 Z" strokeWidth="1.05" />
        <path d="M 76 42 H 220 L 224 48 V 68 H 72 V 48 Z" strokeWidth="1.32" />
        <line x1="72" y1="56" x2="224" y2="56" strokeWidth="0.52" opacity="0.58" />

        {/* 宽对焦 / 变焦高密防滑环 */}
        <path d="M 72 68 H 224 L 226 71 V 135 L 224 138 H 72 L 70 135 V 71 Z" strokeWidth="1.32" />
        <g strokeWidth="0.5" opacity="0.8">
          {focusRibs.map((x, i) => (
            <line key={`f-${i}`} x1={x} y1="70.5" x2={x} y2="135.5" />
          ))}
        </g>

        {/* OLED 信息显示窗 + DISP 按钮 + L-Fn 圆形按钮 + S-Line 铭牌 */}
        <rect x="74" y="138" width="148" height="72" strokeWidth="1.25" />
        <rect x="114" y="148" width="68" height="28" rx="4.2" strokeWidth="1.12" />
        <rect x="117.5" y="151.5" width="61" height="21" rx="2.4" strokeWidth="0.48" opacity="0.55" />
        <text x={cx} y="161.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" fontWeight="600" fontFamily={CAD_MONO}>
          {cleanAp}
        </text>
        <text x={cx} y="169.8" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.8" fontFamily={CAD_MONO} opacity="0.72">
          0.45m ──|── ∞
        </text>
        {/* DISP 独立小键 */}
        <rect x="188" y="156" width="16" height="10" rx="2.5" strokeWidth="0.82" />
        <text x="196" y="162.8" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.0" fontFamily={CAD_MONO} opacity="0.78">
          DISP
        </text>
        {/* 左侧凹嵌 L-Fn 圆形键 & A/M 滑块 */}
        <circle cx="92" cy="191" r="6.8" strokeWidth="0.62" opacity="0.6" />
        <circle cx="92" cy="191" r="4.4" strokeWidth="0.98" />
        <rect x="85" y="155" width="14" height="16" rx="2" strokeWidth="0.75" opacity="0.75" />
        <line x1="87.5" y1="163" x2="96.5" y2="163" strokeWidth="0.6" />

        <text x={cx} y="194" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.6" letterSpacing="0.1em" fontFamily={CAD_MONO}>
          NIKKOR Z {focal}
        </text>
        <text x="204" y="196" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.2" fontWeight="700" fontFamily={CAD_MONO}>
          S
        </text>

        {/* 后置自定义滚花控制环 + S-Line 银质双装饰环 + 超大 55mm Z 卡口 */}
        <path d="M 76 210 H 220 L 222 213 V 235 L 220 238 H 76 L 74 235 V 213 Z" strokeWidth="1.25" />
        <g strokeWidth="0.48" opacity="0.78">
          {ctrlRibs.map((x, i) => (
            <line key={`c-${i}`} x1={x} y1="212.5" x2={x} y2="235.5" />
          ))}
        </g>
        <path d="M 76 238 L 88 292 H 208 L 220 238" strokeWidth="1.28" />
        <line x1="84" y1="274" x2="212" y2="274" strokeWidth="0.68" opacity="0.68" />
        <line x1="85.5" y1="279" x2="210.5" y2="279" strokeWidth="0.45" opacity="0.5" />
        <circle cx={cx} cy="285.5" r="2.1" fill="currentColor" stroke="none" opacity="0.8" />
        <VerticalMountBase cx={cx} y={292} width={118} />
      </g>
    </svg>
  );
}

/**
 * 18. ZEISS Otus 55mm f/1.4 雕塑一体化全金属镜头专利正视蓝图
 * ø92.4 × 141.0mm：流线喇叭口一体化遮光罩 + 标志性无棱平滑凹弧橡胶对焦环 +
 * 清晰对称景深标尺 + 蔡司标志性弧底盾形徽章 + 蓝/红对位标与金属卡口。
 */
export function ZeissOtusBlueprint({
  focal = "55mm",
  aperture = "1.4",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `zis-${uid}`;
  const cx = 148;

  return (
    <svg
      viewBox={showDimensions ? "0 0 320 332" : "56 26 184 280"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="70" y1="14" x2="70" y2="42" />
          <line x1="226" y1="14" x2="226" y2="42" />
          <line x1="71.5" y1="20" x2="224.5" y2="20" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø92.4 · ø77 APO DISTAGON
          </text>
          <line x1="226" y1="42" x2="296" y2="42" />
          <line x1="198" y1="290" x2="296" y2="290" />
          <line x1="288" y1="43.5" x2="288" y2="288.5" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="294" y="166" transform="rotate(90 294 166)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            141.0
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <line x1={cx} y1="34" x2={cx} y2="298" strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* 蔡司一体化雕塑喇叭形遮光罩（含前口倒角高光线与 3D 圆柱轮廓线） */}
        <path d="M 70 42 Q 148 39, 226 42 C 224 64, 219 84, 212 102 H 84 C 77 84, 72 64, 70 42 Z" strokeWidth="1.35" />
        <line x1="72" y1="48" x2="224" y2="48" strokeWidth="0.45" opacity="0.52" />
        <line x1="76" y1="80" x2="220" y2="80" strokeWidth="0.62" opacity="0.68" />
        <path d="M 88 45 C 90 64, 93 82, 97 100" strokeWidth="0.4" strokeDasharray="4 2" opacity="0.32" />
        <path d="M 208 45 C 206 64, 203 82, 199 100" strokeWidth="0.4" strokeDasharray="4 2" opacity="0.32" />

        {/* 标志性极简哑光无纹橡胶对焦大环（带上下微台阶槽与 3D 曲面高光） */}
        <path d="M 84 102 H 212 C 217 130, 217 164, 210 188 H 86 C 79 164, 79 130, 84 102 Z" strokeWidth="1.3" />
        <line x1="83" y1="110" x2="213" y2="110" strokeWidth="0.52" opacity="0.55" />
        <line x1="85" y1="180" x2="211" y2="180" strokeWidth="0.52" opacity="0.55" />
        <path d="M 96 114 C 93 136, 93 156, 97 176" strokeWidth="0.42" strokeDasharray="4 2" opacity="0.32" />

        {/* 对焦距离标尺 + 景深刻度 + 经典弧底盾形 ZEISS 徽标 */}
        <path d="M 86 188 H 210 L 198 276 H 98 Z" strokeWidth="1.28" />
        <g fill="currentColor" stroke="none" fontSize="5.6" fontFamily={CAD_MONO} textAnchor="middle">
          {[
            { x: 102, t: "0.5" },
            { x: 121, t: "0.7" },
            { x: 138, t: "1" },
            { x: 158, t: "2" },
            { x: 176, t: "5" },
            { x: 192, t: "∞" },
          ].map((m) => (
            <g key={m.t}>
              <line x1={m.x} y1="205.5" x2={m.x} y2="209.5" stroke="currentColor" strokeWidth="0.6" />
              <text x={m.x} y="202.5">{m.t}</text>
            </g>
          ))}
        </g>
        <line x1="94" y1="210" x2="202" y2="210" strokeWidth="0.58" opacity="0.68" />
        <polygon points={`${cx - 2.4},210 ${cx + 2.4},210 ${cx},213.5`} fill="#d3542e" stroke="none" opacity="0.88" />
        {/* 蔡司经典弧底盾形徽章 */}
        <path
          d="M 132 221 H 164 V 238 C 164 244, 156 248, 148 249.5 C 140 248, 132 244, 132 238 Z"
          strokeWidth="1.05"
        />
        <text x={cx} y="236.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.8" fontWeight="700" letterSpacing="0.08em" fontFamily={CAD_MONO}>
          ZEISS
        </text>
        <text x={cx} y="263.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.4" fontFamily={CAD_MONO} opacity="0.82">
          Otus {aperture}/{focal}
        </text>
        <line x1="97" y1="269.5" x2="199" y2="269.5" strokeWidth="0.5" opacity="0.52" />
        <VerticalMountBase cx={cx} y={276} width={100} />
      </g>
    </svg>
  );
}

/**
 * 19. Tamron Di III VXD G2 标准/中长焦变焦专利正视蓝图（28-75mm G2 A063 / 70-180mm G2 A065）
 * 阶梯遮光罩卡口 + 宽密纹橡胶变焦环 + 焦段刻环 + 凹嵌 Focus Set 键 / CUSTOM 1-2-3 开关 / USB-C 调参口 +
 * 窄对焦环 + 流线收腰亮漆筒身 + 标志性腾龙辉耀金属环（Luminous Brand Ring）。
 */
export function TamronDiIIIBlueprint({
  focal = "28-75mm",
  aperture = "F2.8",
  telephoto = false,
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  telephoto?: boolean;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `tmr-${uid}`;
  const cx = 148;
  const zoomRibs = cylindricalRibs(cx, 69, 48, 0.48);
  const focusRibs = cylindricalRibs(cx, 65, 44, 0.475);
  const ext = telephoto ? 36 : 0;
  const zoomH = 68 + (telephoto ? 22 : 0);
  const midY = 60 + zoomH;
  const focusY = midY + 32;
  const tailY = focusY + 34;
  const mountY = tailY + 68 + (telephoto ? 14 : 0);
  const marks = telephoto ? ["70", "100", "135", "180"] : ["28", "35", "50", "75"];

  return (
    <svg
      viewBox={showDimensions ? `0 0 318 ${316 + ext}` : `60 26 176 ${266 + ext}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="76" y1="14" x2="76" y2="42" />
          <line x1="220" y1="14" x2="220" y2="42" />
          <line x1="77.5" y1="20" x2="218.5" y2="20" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            {telephoto ? "ø81.0 · ø67 G2 TELE" : "ø75.8 · ø67 VXD G2"}
          </text>
          <line x1="220" y1="42" x2="292" y2="42" />
          <line x1="204" y1={mountY + 14} x2="292" y2={mountY + 14} />
          <line x1="284" y1="43.5" x2="284" y2={mountY + 12.5} markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="290" y={Number(((42 + mountY + 14) / 2).toFixed(1))} transform={`rotate(90 290 ${Number(((42 + mountY + 14) / 2).toFixed(1))})`} textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            {telephoto ? "149.0" : "117.6"}
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <line x1={cx} y1="32" x2={cx} y2={mountY + 20} strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* 前遮光罩卡口阶梯 */}
        <path d="M 84 39 H 212 L 216 44 H 80 Z" strokeWidth="1.05" />
        <path d="M 80 44 H 216 L 220 50 V 60 H 76 V 50 Z" strokeWidth="1.32" />
        <line x1="76" y1="53" x2="220" y2="53" strokeWidth="0.48" opacity="0.52" />

        {/* 宽密纹橡胶变焦环 */}
        <path d={`M 76 60 H 220 L 222 63 V ${60 + zoomH - 3} L 220 ${60 + zoomH} H 76 L 74 ${60 + zoomH - 3} V 63 Z`} strokeWidth="1.32" />
        <g strokeWidth="0.5" opacity="0.8">
          {zoomRibs.map((x, i) => (
            <line key={`z-${i}`} x1={x} y1="62.5" x2={x} y2={60 + zoomH - 2.5} />
          ))}
        </g>

        {/* 焦段刻度带 + Focus Set 圆键 + USB-C 调参口 */}
        <rect x="78" y={midY} width="140" height="32" strokeWidth="1.2" />
        <g fill="currentColor" stroke="none" fontSize="5.8" fontFamily={CAD_MONO} textAnchor="middle">
          {marks.map((m, idx) => (
            <text key={m} x={102 + idx * 30.5} y={midY + 10.5}>{m}</text>
          ))}
        </g>
        <line x1="78" y1={midY + 14} x2="218" y2={midY + 14} strokeWidth="0.45" opacity="0.52" />
        <text x={cx + 3} y={midY + 25.5} textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.4" fontFamily={CAD_MONO} opacity="0.84">
          {focal} {aperture} Di III VXD
        </text>
        <circle cx="90" cy={midY + 23} r="4.2" strokeWidth="0.85" />
        <circle cx="90" cy={midY + 23} r="2.1" strokeWidth="0.45" opacity="0.55" />
        {/* USB-C 连接口轮廓 */}
        <rect x="200" y={midY + 20.5} width="10" height="4.8" rx="2.4" strokeWidth="0.72" opacity="0.72" />

        {/* 窄对焦环 */}
        <path d={`M 80 ${focusY} H 216 L 218 ${focusY + 2.5} V ${tailY - 2.5} L 216 ${tailY} H 80 L 78 ${tailY - 2.5} V ${focusY + 2.5} Z`} strokeWidth="1.25" />
        <g strokeWidth="0.48" opacity="0.78">
          {focusRibs.map((x, i) => (
            <line key={`f-${i}`} x1={x} y1={focusY + 2.5} x2={x} y2={tailY - 2.5} />
          ))}
        </g>

        {/* 腾龙标志性雕塑收腰筒身 + 双阶辉耀金属品牌环（Luminous Brand Ring） */}
        <path
          d={`M 80 ${tailY} C 83 ${tailY + 26}, 88 ${mountY - 20}, 92 ${mountY} H 204 C 208 ${mountY - 20}, 213 ${tailY + 26}, 216 ${tailY}`}
          strokeWidth="1.28"
        />
        <text x={cx} y={tailY + (telephoto ? 43 : 37)} textAnchor="middle" fill="currentColor" stroke="none" fontSize="8.2" fontWeight="600" letterSpacing="0.18em" fontFamily={CAD_MONO}>
          TAMRON
        </text>
        <rect x="91" y={mountY - 11.5} width="114" height="11.5" strokeWidth="1.2" />
        <line x1="91" y1={mountY - 7.5} x2="205" y2={mountY - 7.5} strokeWidth="0.52" opacity="0.65" />
        <line x1="91" y1={mountY - 3.8} x2="205" y2={mountY - 3.8} strokeWidth="0.52" opacity="0.65" />
        <VerticalMountBase cx={cx} y={mountY} width={104} />
      </g>
    </svg>
  );
}

/**
 * 20. Sigma 85mm F1.4 DG DN | Art 专利正视蓝图（1:1 复刻 sigma 85 1.4.png）
 * ø82.8 × 96.1mm：高大直筒带微弧顶沿遮光罩 + 高密滚花遮光罩腰带 + 粗壮余弦对焦环 +
 * 显著收窄下筒（左侧 AF/MF 拨块 + 圆形 A 标 + SIGMA 铭文）+ 1/3 档刻线光圈环 + 亮黑弧收尾筒。
 */
export function Sigma85ArtBlueprint({
  focal = "85mm",
  aperture = "1:1.4",
  filterSize = "ø77",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  filterSize?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `sg85-${uid}`;
  const cx = 148;
  const hoodBandRibs = cylindricalRibs(cx, 85, 58, 0.485);
  const focusRibs = cylindricalRibs(cx, 70, 50, 0.48);
  const apRibs = cylindricalRibs(cx, 62, 42, 0.475);

  return (
    <svg
      viewBox={showDimensions ? "0 0 326 346" : "46 22 204 298"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="60" y1="14" x2="60" y2="40" />
          <line x1="236" y1="14" x2="236" y2="40" />
          <line x1="61.5" y1="20" x2="234.5" y2="20" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø82.8 · {filterSize.toUpperCase()} ART PRIME
          </text>
          <line x1="236" y1="40" x2="300" y2="40" />
          <line x1="202" y1="306" x2="300" y2="306" />
          <line x1="292" y1="41.5" x2="292" y2="304.5" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="298" y="173" transform="rotate(90 298 173)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            96.1
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <line x1={cx} y1="32" x2={cx} y2="314" strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* 标志性直筒高大圆形遮光罩（含顶沿厚度线 + 高密滚花带 + 对齐白杠） */}
        <path d="M 60 40 Q 148 37, 236 40 V 104 L 228 134 H 68 L 60 104 Z" strokeWidth="1.38" />
        <path d="M 64 43 Q 148 40.5, 232 43" strokeWidth="0.45" opacity="0.45" />
        <line x1="60" y1="90" x2="236" y2="90" strokeWidth="0.65" opacity="0.72" />
        <line x1="60" y1="104" x2="236" y2="104" strokeWidth="0.75" opacity="0.78" />
        <g strokeWidth="0.44" opacity="0.76">
          {hoodBandRibs.map((x, i) => (
            <line key={`hb-${i}`} x1={x} y1="91.5" x2={x} y2="102.5" />
          ))}
        </g>
        <rect x={cx - 4.5} y="124" width="9" height="1.8" rx="0.9" fill="currentColor" stroke="none" />

        {/* 粗壮直纹对焦橡胶大环 */}
        <path d="M 75 134 H 221 L 223 137 V 179 L 221 182 H 75 L 73 179 V 137 Z" strokeWidth="1.32" />
        <g strokeWidth="0.52" opacity="0.82">
          {focusRibs.map((x, i) => (
            <line key={`f-${i}`} x1={x} y1="136.5" x2={x} y2="179.5" />
          ))}
        </g>

        {/* 大幅收窄下筒身 + 左侧 AF/MF 开关盒 + 右侧 LOCK 拨耳 + 圆形 A 标 + 铭文 */}
        <path d="M 75 182 L 83 192 H 213 L 221 182" strokeWidth="1.22" />
        <rect x="83" y="192" width="130" height="40" strokeWidth="1.28" />
        <path d="M 83 199 H 77.5 V 222 H 83" strokeWidth="1.05" />
        <rect x="79.5" y="203" width="5.5" height="9" rx="1.2" strokeWidth="0.72" />
        <path d="M 213 206 H 216 V 218 H 213" strokeWidth="0.92" />
        <circle cx="101" cy="211" r="5.8" strokeWidth="0.98" />
        <text x="101" y="213.4" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.6" fontWeight="600" fontFamily={CAD_MONO}>
          A
        </text>
        <text x="148" y="226.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.1" letterSpacing="0.02em" fontFamily={CAD_MONO}>
          {focal} {aperture} DG DN {filterSize}
        </text>
        <text x="208" y="214" textAnchor="end" fill="currentColor" stroke="none" fontSize="5.6" fontWeight="600" letterSpacing="0.08em" fontFamily={CAD_MONO}>
          SIGMA
        </text>

        {/* 底部滚花光圈环（左滚花 + 右 A 16 11 8 5.6 4 2.8 1.4 与刻度线） */}
        <path d="M 83 232 H 213 V 253.5 L 210 256 H 86 L 83 253.5 Z" strokeWidth="1.25" />
        <line x1={cx} y1="229" x2={cx} y2="235.5" strokeWidth="1.05" />
        <g strokeWidth="0.48" opacity="0.8">
          {apRibs.filter((x) => x < 136).map((x, i) => (
            <line key={`a-${i}`} x1={x} y1="234" x2={x} y2="253" />
          ))}
        </g>
        <line x1="136.5" y1="232" x2="136.5" y2="256" strokeWidth="0.6" opacity="0.72" />
        <g fill="currentColor" stroke="none" fontSize="5.1" fontFamily={CAD_MONO} textAnchor="middle">
          {[
            { x: 148, t: "A" },
            { x: 162, t: "16" },
            { x: 173, t: "11" },
            { x: 183, t: "8" },
            { x: 193, t: "4" },
            { x: 204, t: "1.4" },
          ].map((s) => (
            <g key={s.t}>
              {s.t !== "A" && <line x1={s.x} y1="233" x2={s.x} y2="237" stroke="currentColor" strokeWidth="0.58" />}
              <text x={s.x} y="247" fontWeight={s.t === "A" ? "600" : undefined}>{s.t}</text>
            </g>
          ))}
        </g>

        {/* 亮黑弧形收尾筒 + 金属卡口 */}
        <path d="M 86 256 C 90 264, 94 268, 94 274 V 292 H 202 V 274 C 202 268, 206 264, 210 256" strokeWidth="1.28" />
        <line x1="94" y1="274" x2="202" y2="274" strokeWidth="0.48" opacity="0.5" />
        <VerticalMountBase cx={cx} y={292} width={96} />
      </g>
    </svg>
  );
}

/**
 * 21. Sigma 28-70mm F2.8 DG DN | Contemporary 专利正视蓝图（1:1 复刻 sigma 28-70.png）
 * ø72.2 × 103.5mm：紧凑莲花遮光罩（含内壁厚度弧 + 高密滚花圈 + 双白对齐短杠）+
 * 上对焦环 + 纯净 C 标铭文段（28 35 50 70 焦段刻环）+ 下宽幅变焦大环 + 无光圈环流畅尾筒。
 */
export function Sigma2870ContempBlueprint({
  focal = "28-70mm",
  aperture = "1:2.8",
  filterSize = "ø67",
  showDimensions = false,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  filterSize?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `sg2870-${uid}`;
  const cx = 148;
  const hoodCollarRibs = cylindricalRibs(cx, 83, 56, 0.485);
  const focusRibs = cylindricalRibs(cx, 68, 48, 0.48);
  const zoomRibs = cylindricalRibs(cx, 68, 48, 0.48);

  return (
    <svg
      viewBox={showDimensions ? "0 0 326 368" : "48 22 200 320"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CadArrowDef id={arrId} />
      </defs>

      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.52" opacity="0.68">
          <line x1="62" y1="14" x2="62" y2="62" />
          <line x1="234" y1="14" x2="234" y2="62" />
          <line x1="63.5" y1="20" x2="232.5" y2="20" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x={cx} y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            ø72.2 · {filterSize.toUpperCase()} CONTEMPORARY
          </text>
          <line x1="234" y1="36" x2="300" y2="36" />
          <line x1="210" y1="326" x2="300" y2="326" />
          <line x1="292" y1="37.5" x2="292" y2="324.5" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
          <text x="298" y="181" transform="rotate(90 298 181)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            103.5
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <line x1={cx} y1="30" x2={cx} y2="334" strokeWidth="0.36" strokeDasharray="8 3 1.2 3" opacity="0.24" />

        {/* 紧凑莲花遮光罩（含高密滚花带 + 双白对齐短杠） */}
        <path
          d="M 62 66 L 68 71 C 76 76, 82 71, 89 56 C 96 42, 105 36, 118 36 H 178 C 191 36, 200 42, 207 56 C 214 71, 220 76, 228 71 L 234 66 V 96 L 225 112 H 71 L 62 96 Z"
          strokeWidth="1.38"
        />
        <line x1="62" y1="82" x2="234" y2="82" strokeWidth="0.65" opacity="0.72" />
        <line x1="62" y1="91" x2="234" y2="91" strokeWidth="0.65" opacity="0.72" />
        <g strokeWidth="0.44" opacity="0.74">
          {hoodCollarRibs.map((x, i) => (
            <line key={`hc-${i}`} x1={x} y1="83.5" x2={x} y2="89.5" />
          ))}
        </g>
        <rect x={cx - 4.5} y="102" width="9" height="1.8" rx="0.9" fill="currentColor" stroke="none" />
        <path d="M 71 112 L 78 122 H 218 L 225 112" strokeWidth="1.12" />
        <rect x={cx - 4.5} y="116" width="9" height="1.8" rx="0.9" fill="currentColor" stroke="none" opacity="0.82" />

        {/* 上段窄幅对焦橡胶环 */}
        <path d="M 77 125 H 219 L 221 128 V 152 L 219 155 H 77 L 75 152 V 128 Z" strokeWidth="1.28" />
        <g strokeWidth="0.5" opacity="0.82">
          {focusRibs.map((x, i) => (
            <line key={`f-${i}`} x1={x} y1="127.5" x2={x} y2="152.5" />
          ))}
        </g>

        {/* 中段纯净筒身：C 标、SIGMA、规格铭文与 28 35 50 70 焦段刻环 */}
        <rect x="78" y="155" width="140" height="54" strokeWidth="1.25" />
        <line x1="78" y1="163.5" x2="218" y2="163.5" strokeWidth="0.48" opacity="0.45" />
        <circle cx="96" cy="177" r="5.8" strokeWidth="0.98" />
        <text x="96" y="179.4" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.6" fontWeight="600" fontFamily={CAD_MONO}>
          C
        </text>
        <text x="210" y="179" textAnchor="end" fill="currentColor" stroke="none" fontSize="5.8" fontWeight="600" letterSpacing="0.08em" fontFamily={CAD_MONO}>
          SIGMA
        </text>
        <text x={cx} y="191.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.2" letterSpacing="0.02em" fontFamily={CAD_MONO}>
          {focal} {aperture} DG DN {filterSize}
        </text>
        <line x1="78" y1="196" x2="218" y2="196" strokeWidth="0.5" opacity="0.55" />
        <line x1="144" y1="193.5" x2="144" y2="197.5" strokeWidth="1.05" />
        <g fill="currentColor" stroke="none" fontSize="6.2" fontFamily={CAD_MONO} textAnchor="middle">
          <text x="144" y="205.5">28</text>
          <text x="164" y="205.5">35</text>
          <text x="187" y="205.5">50</text>
          <text x="208" y="205.5">70</text>
        </g>

        {/* 下段宽幅变焦橡胶大环 */}
        <path d="M 77 209 H 219 L 221 212 V 256 L 219 259 H 77 L 75 256 V 212 Z" strokeWidth="1.32" />
        <g strokeWidth="0.52" opacity="0.82">
          {zoomRibs.map((x, i) => (
            <line key={`z-${i}`} x1={x} y1="211.5" x2={x} y2="256.5" />
          ))}
        </g>

        {/* 光洁无光圈环尾筒 + 金属卡口 */}
        <path d="M 79 259 V 280 L 86 292 V 312 H 210 V 292 L 217 280 V 259" strokeWidth="1.28" />
        <line x1="79" y1="278" x2="217" y2="278" strokeWidth="0.5" opacity="0.55" />
        <VerticalMountBase cx={cx} y={312} width={104} />
      </g>
    </svg>
  );
}

/**
 * 智能镜头蓝图分发器（LensBlueprint）：
 * 优先从镜头型号字符串解析真实焦段/最大光圈与品牌（避免照片详情页传入单张实拍焦段如 28mm 或 f/8 导致变焦头被误判为定焦）。
 */
export function LensBlueprint({
  brand = "",
  model = "",
  focal = "",
  aperture = "",
  showDimensions = false,
  variant = 1,
  orientation = "auto",
  horizontalSize = "sm",
  className = "",
}: {
  brand?: string;
  model?: string;
  focal?: string;
  aperture?: string;
  showDimensions?: boolean;
  variant?: 0 | 1 | 2;
  /** "horizontal" 会把竖构图镜头顺时针旋转 90° 横放（卡口在左、前组在右），适合扁长信息卡片 */
  orientation?: "auto" | "horizontal";
  horizontalSize?: "sm" | "md";
  className?: string;
}) {
  const b = brand.toLowerCase();
  const m = model.toLowerCase();
  const f = focal.toLowerCase();
  const full = `${b} ${m} ${f}`;

  // 3 款原生横向绘制的镜头：Sony PZ 16-50 / Sigma 70-200 Sports / SG-image 饼干头
  // 注：DZOFILM CineLensBlueprint 为竖构图（viewBox 244×286），horizontal 模式下需与其余竖构图镜头一同旋转 90°
  const isNativeHorizontal =
    ((b.includes("sony") || /\be\s+pz\b/.test(m)) &&
      (m.includes("pz 16-50") || m.includes("16-50") || full.includes("power zoom") || m.includes("e pz"))) ||
    m.includes("70-200") ||
    m.includes("sports") ||
    b.includes("sg-image") ||
    m.includes("sg 25") ||
    m.includes("sg-image");

  if (orientation === "horizontal" && !isNativeHorizontal) {
    return (
      <div className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}>
        <LensBlueprint
          brand={brand}
          model={model}
          focal={focal}
          aperture={aperture}
          showDimensions={showDimensions}
          variant={variant}
          orientation="auto"
          className={
            horizontalSize === "md"
              ? "absolute h-[228px] w-[76px] rotate-90"
              : "absolute h-[176px] w-[58px] rotate-90"
          }
        />
      </div>
    );
  }

  // 优先从 model 提取镜头本身标称焦段（如 "28-70mm F2.8" -> "28-70mm"），避免实拍焦段 "28mm" 覆盖变焦区间
  const modelFocalMatch =
    m.match(/(\d+(?:\.\d+)?-\d+(?:\.\d+)?)\s*mm/i) ||
    m.match(/(\d+(?:\.\d+)?)\s*mm/i) ||
    m.match(/\b(\d{2,3})\/(\d+(?:\.\d+)?)/i);
  const modelFocal = modelFocalMatch ? `${modelFocalMatch[1]}mm` : "";
  const cleanFocal = modelFocal || focal.trim() || "35mm";
  const isZoom = cleanFocal.includes("-") || /\b\d{2,3}-\d{2,3}\b/.test(m) || full.includes("zoom");

  // 优先从 model 提取镜头标称最大光圈（避免实拍光圈 f/8 覆盖 F1.4 / F2.8）
  const modelApMatch =
    m.match(/\b(t\d+(?:\.\d+)?)/i) ||
    m.match(/(?:\b|mm)f\/?(\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?)/i) ||
    m.match(/\b1:(\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?)/i) ||
    m.match(/\b\d{2,3}\/(\d+(?:\.\d+)?)/i);
  const rawMaxAp = modelApMatch ? modelApMatch[1] : aperture.trim();
  const cleanApRatio = rawMaxAp
    ? /^t/i.test(rawMaxAp)
      ? rawMaxAp.toUpperCase()
      : `1:${rawMaxAp.replace(/^[fF]\/?/, "").replace(/^1:/, "")}`
    : "1:2";
  const cleanApF = rawMaxAp
    ? /^t/i.test(rawMaxAp)
      ? rawMaxAp.toUpperCase()
      : `F${rawMaxAp.replace(/^[fF]\/?/, "").replace(/^1:/, "")}`
    : "F2";

  const isSigma =
    b.includes("sigma") ||
    full.includes("dg dn") ||
    full.includes("dg ii") ||
    full.includes("dc | art") ||
    full.includes("contemporary") ||
    full.includes("sports");
  const isSony =
    b.includes("sony") ||
    /\bfe\s+\d/.test(m) ||
    /\be\s+pz\b/.test(m) ||
    full.includes("oss") ||
    /\bgm\b/.test(m);

  // 1. NiSi Athena 电影定焦
  if (full.includes("nisi") || full.includes("athena")) {
    const fNum = m.match(/(\d{2,3})/)?.[1] || cleanFocal.replace(/mm$/i, "");
    return (
      <NiSiAthenaCineBlueprint
        focal={`${fNum}mm`}
        aperture={rawMaxAp && /^t/i.test(rawMaxAp) ? rawMaxAp.toUpperCase() : "T1.9"}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 2. 东正 DZOFILM / 变形宽银幕电影头
  if (full.includes("dzofilm") || full.includes("anamorphic") || full.includes("cine") || /\bt\d/.test(m)) {
    return (
      <CineLensBlueprint
        focal={cleanFocal.replace(/mm$/i, "")}
        aperture={rawMaxAp && /^t/i.test(rawMaxAp) ? rawMaxAp.toUpperCase() : "T2.1"}
        label={brand || "DZOFILM"}
        showDimensions={showDimensions}
        variant={variant}
        className={className}
      />
    );
  }

  // 3. Canon RF L 红圈镜头
  if (b.includes("canon") || /\brf\s*\d/.test(m)) {
    return (
      <CanonRFRedRingBlueprint
        focal={cleanFocal}
        aperture={cleanApF}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 4. Nikon NIKKOR Z S-Line
  if (b.includes("nikon") || full.includes("nikkor z")) {
    return (
      <NikonZSRingBlueprint
        focal={cleanFocal}
        aperture={cleanApF}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 5. ZEISS Otus / Batis / Milvus
  if (b.includes("zeiss") || full.includes("otus") || full.includes("batis") || full.includes("milvus")) {
    return (
      <ZeissOtusBlueprint
        focal={cleanFocal}
        aperture={rawMaxAp.replace(/^[fF]\/?/, "") || "1.4"}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 6. Tamron Di III VXD（含 E 28-75mm F2.8 A063 / E 70-180mm F2.8 A056 等 EXIF 无品牌词的型号码）
  if (
    b.includes("tamron") ||
    full.includes("tamron") ||
    /\b(a0\d{2}|b0\d{2})\b/.test(m) ||
    m.includes("28-75") ||
    m.includes("70-180") ||
    m.includes("35-150")
  ) {
    const isTele = m.includes("70-180") || m.includes("a056") || m.includes("150-500") || m.includes("50-400");
    return (
      <TamronDiIIIBlueprint
        focal={cleanFocal}
        aperture={cleanApF}
        telephoto={isTele}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 7. Sony FE 100-400mm GM 白炮（或 70-200 GM）
  if (isSony && (m.includes("100-400") || m.includes("70-200")) && /\bgm\b/.test(m)) {
    return (
      <SonyGMTelephotoBlueprint
        focal={cleanFocal}
        aperture={cleanApF}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 8. Sony FE 100-400mm F5.6-8 黑筒望远变焦
  if (isSony && (m.includes("100-400") || m.includes("200-600") || m.includes("70-300"))) {
    return (
      <SonyBlackTelephotoBlueprint
        focal={cleanFocal}
        aperture={cleanApF}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 9. Sony Power Zoom G（E PZ 18-105mm F4 G 等）
  if (m.includes("pz ") || m.includes("power zoom") || (isSony && m.includes("18-105"))) {
    return (
      <SonyPowerZoomBlueprint
        modelHint="E-mount"
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 10. Minolta 经典胶片时代望远变焦（100-300 等）
  if (b.includes("minolta") || m.includes("minolta")) {
    return (
      <MinoltaVintageZoomBlueprint
        focal={cleanFocal}
        aperture={rawMaxAp.replace(/^[fF]\/?/, "") || "4.5-5.6"}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 11. Fujifilm GF 中画幅变焦（GF 45-100mm F4 等）
  if ((b.includes("fuji") || m.includes("gf")) && (m.includes("45-100") || (m.includes("gf") && isZoom))) {
    return (
      <FujinonGFZoomBlueprint
        focal={cleanFocal}
        aperture={cleanApRatio}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 12. Fujifilm GF 中画幅大光圈定焦（GF 80mm F1.7 等）
  if (m.includes("gf80") || m.includes("gf 80") || (b.includes("fuji") && m.includes("gf"))) {
    return (
      <FujinonGFPrimeBlueprint
        focal={cleanFocal}
        aperture={cleanApRatio}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 13. Leica M 旁轴手动定焦
  if (b.includes("leica") || m.includes("summilux") || m.includes("summicron")) {
    return (
      <LeicaSummiluxMBlueprint
        focal={cleanFocal}
        aperture={cleanApRatio}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 14. Sigma 70-200mm F2.8 Sports 长焦大炮
  if (m.includes("70-200") || m.includes("sports")) {
    return (
      <SigmaTelephotoZoomBlueprint
        focal={cleanFocal}
        aperture={cleanApRatio}
        filterSize="ø77"
        brandText={(brand || "SIGMA").toUpperCase()}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 15. Sigma 28-70mm F2.8 DG DN | Contemporary（专属轻量化无光圈环变焦蓝图）
  if (m.includes("28-70")) {
    return (
      <Sigma2870ContempBlueprint
        focal={cleanFocal}
        aperture={cleanApRatio}
        filterSize="ø67"
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 16. Sigma 85mm F1.4 DG DN | Art（专属直筒高大遮光罩 + 收腰筒身蓝图）
  if (m.includes("85mm") || m.includes("85 ")) {
    return (
      <Sigma85ArtBlueprint
        focal={cleanFocal}
        aperture={cleanApRatio}
        filterSize="ø77"
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 17. Sigma I-Series Contemporary 定焦（仅匹配非变焦的 35mm F2 / 50mm F2 / 24mm F2 / 65mm F2）
  if (isSigma && m.includes("contemporary") && !isZoom) {
    const isCompact = m.includes("35") || m.includes("24") || m.includes("20") || m.includes("45");
    return (
      <SigmaISeriesBlueprint
        focal={cleanFocal}
        aperture={cleanApRatio}
        filterSize="ø58"
        compact={isCompact}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 18. SG-image 深光超薄金属饼干头（SG 25/1.8 XF 等）
  if (b.includes("sg-image") || m.includes("sg 25") || m.includes("sg-image")) {
    return (
      <SgImagePancakeBlueprint
        focal={cleanFocal}
        aperture={cleanApF}
        brandText="SG-image"
        minFocus="0.3m-∞"
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 19. 铭匠 TTArtisan 紧凑自动定焦（AF 35mm F1.8 II 等）
  if (b.includes("ttartisan") || m.includes("ttartisan")) {
    return (
      <TTArtisanCompactAFBlueprint
        focal={cleanFocal}
        aperture={rawMaxAp || "1.8"}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 20. Viltrox Pro 大光圈金属定焦（27/1.2 E、35/1.4 Pro FE）
  if (b.includes("viltrox") || m.includes("viltrox")) {
    const focalNum = cleanFocal.replace(/mm$/i, "");
    const apNum = rawMaxAp.replace(/^[ft]/i, "") || "1.2";
    const mountTag = m.includes("fe") ? "FE" : m.includes("xf") || m.includes(" x") ? "X" : "E";
    return (
      <ViltroxProPrimeBlueprint
        modelCode={`AF ${focalNum}/${apNum} ${mountTag}`}
        brandText="VILTROX"
        showProBadge
        maxAperture={apNum}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 21. Sigma Art 变焦（24-70mm F2.8 DG DN II | Art、17-40mm F1.8 DC | Art 等）
  if (isZoom) {
    const isContemp = m.includes("contemporary");
    const filter = m.includes("24-70") ? "ø82" : m.includes("17-40") ? "ø67" : "ø82";
    const marks = m.includes("17-40")
      ? ["17", "20", "24", "28", "35", "40"]
      : ["24", "35", "50", "70"];
    const suffix = m.includes("ii") ? "DG DN II" : m.includes("dc") ? "DC" : "DG DN";
    return (
      <SigmaArtZoomBlueprint
        focal={cleanFocal}
        aperture={cleanApRatio}
        series={isContemp ? "C" : "A"}
        suffix={suffix}
        filterSize={filter}
        brandText={(brand || "SIGMA").toUpperCase().slice(0, 8)}
        focalMarks={marks}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 22. Sigma 35mm F1.4 DG II | Art 及其他现代定焦
  const filter = m.includes("85") ? "ø77" : "ø67";
  const suffix = m.includes("ii") ? "DG II" : "DG DN";
  return (
    <SigmaArtPrimeBlueprint
      focal={cleanFocal}
      aperture={cleanApRatio}
      suffix={suffix}
      filterSize={filter}
      showDimensions={showDimensions}
      className={className}
    />
  );
}
