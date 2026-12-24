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

  const apStops = [
    { x: cx + 14, t: "22" },
    { x: cx + 25, t: "16" },
    { x: cx + 36, t: "11" },
    { x: cx + 46, t: "8" },
    { x: cx + 56, t: "5.6" },
    { x: cx + 66, t: "4" },
    { x: cx + 74.5, t: "2.8" },
  ];

  const focalXs = [cx, cx + 24, cx + 47, cx + 69];
  const specText = `${focal} ${aperture} ${suffix} ${filterSize}`.replace(/\s+/g, " ").trim();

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
            120.2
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

        {/* 焦段刻度环（24 35 50 70） */}
        <rect x={cx - 80} y="231" width="160" height="16" strokeWidth="1.2" />
        <line x1={cx} y1="229" x2={cx} y2="233.5" strokeWidth="1.05" />
        <g fill="currentColor" stroke="none" fontFamily={CAD_MONO} fontSize="7.4" textAnchor="middle">
          {focalMarks.slice(0, 4).map((m, i) => (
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

        {/* 6. 后镜筒（铭文 + 下部开关块） */}
        <rect x="317" y="59" width="44" height="106" strokeWidth="1.3" />
        <text x="348" y="112" transform="rotate(-90 348 112)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.4" fontFamily={CAD_MONO}>
          {specText}
        </text>
        <text x="348" y="72" transform="rotate(-90 348 72)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.4" fontWeight="600" letterSpacing="0.06em" fontFamily={CAD_MONO}>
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
 * 1:1 复刻 Sony E PZ 18-105mm F4 G OSS：
 * 左侧外扩前镜筒唇边、双段极细密金属纹对焦/变焦环、标志性凹槽 G 徽标、
 * T / W POWER ZOOM 菱格纹电动推杆开关、阶梯后筒与 E-mount 标识。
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

  const frontRingYs = cylindricalRibs(cy, 74, 46);
  const zoomRingYs = cylindricalRibs(cy, 75, 48);

  return (
    <svg
      viewBox={showDimensions ? "0 0 448 264" : "30 34 388 188"}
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
          <line x1="42" y1="16" x2="42" y2="48" />
          <line x1="398" y1="16" x2="398" y2="82" />
          <line x1="43.5" y1="22" x2="396.5" y2="22" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <text x="220" y="18" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontFamily={CAD_MONO}>
            110.0 · Ø72 POWER ZOOM G
          </text>

          <line x1="16" y1="48" x2="44" y2="48" />
          <line x1="16" y1="208" x2="44" y2="208" />
          <line x1="22" y1="49.5" x2="22" y2="206.5" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <text x="17" y="128" transform="rotate(-90 17 128)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.6" fontFamily={CAD_MONO}>
            ø78
          </text>
        </g>
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 1. 外扩前镜口（左）与阶梯倒角 */}
        <path
          d="M 44 50 H 54 L 56 48 H 89 L 106 58 V 198 L 89 208 H 56 L 54 206 H 44 C 41 190, 41 66, 44 50 Z"
          strokeWidth="1.45"
        />
        <line x1="51" y1="50" x2="51" y2="206" strokeWidth="0.7" opacity="0.75" />
        <line x1="58" y1="48.5" x2="58" y2="207.5" strokeWidth="0.65" opacity="0.65" />
        <line x1="89" y1="48.5" x2="89" y2="207.5" strokeWidth="0.6" opacity="0.55" />

        {/* 2. 前细纹对焦环 */}
        <path
          d="M 108 54 H 153 L 156 57 V 199 L 153 202 H 108 L 106 198 V 58 Z"
          strokeWidth="1.35"
        />
        <g strokeWidth="0.45" opacity="0.68">
          {frontRingYs.map((y, i) => (
            <line key={`sf-${i}`} x1="108.5" y1={y} x2="153.5" y2={y} />
          ))}
        </g>

        {/* 环间细凹槽 */}
        <rect x="156" y="58" width="5" height="140" strokeWidth="0.9" />

        {/* 3. 中部宽细纹变焦环 */}
        <path
          d="M 163 53 H 222 L 226 56 V 200 L 222 203 H 163 L 161 199 V 57 Z"
          strokeWidth="1.35"
        />
        <g strokeWidth="0.45" opacity="0.68">
          {zoomRingYs.map((y, i) => (
            <line key={`sz-${i}`} x1="163.5" y1={y} x2="222.5" y2={y} />
          ))}
        </g>

        {/* 4. 标志性 G 徽标 + T/W POWER ZOOM 电动推杆主体段 */}
        <path
          d="M 226 56 H 314 L 333 65 V 191 L 314 200 H 226 Z"
          strokeWidth="1.4"
        />
        <line x1="314" y1="56.5" x2="314" y2="199.5" strokeWidth="0.55" opacity="0.5" />

        {/* 标志性凹槽 G 徽标 */}
        <rect x="257" y="80" width="33" height="15" rx="4.5" strokeWidth="1.15" />
        <rect x="259.5" y="82.2" width="28" height="10.6" rx="3" strokeWidth="0.6" opacity="0.7" />
        <path
          d="M 281 84.5 H 269 C 266.5 84.5, 265 85.8, 265 87.5 C 265 89.2, 266.5 90.5, 269 90.5 H 280 V 87.8 H 273.5"
          strokeWidth="1.35"
        />

        {/* T / W POWER ZOOM 电动推杆滑槽 */}
        <rect x="257" y="102" width="35" height="54" rx="6" strokeWidth="1.05" />
        <rect x="261.5" y="106" width="26" height="46" rx="3.5" strokeWidth="0.75" />
        {/* 菱格滚花滑块本体 */}
        <rect
          x="263.5"
          y="112"
          width="22"
          height="34"
          rx="2.5"
          fill={`url(#${gripHatchId})`}
          strokeWidth="1.05"
        />
        {/* T / W 标注与 POWER ZOOM */}
        <g fill="currentColor" stroke="none" fontFamily={CAD_MONO} textAnchor="middle">
          <text x="247" y="114" fontSize="8.2" fontWeight="600">T</text>
          <text x="247" y="148" fontSize="8.2" fontWeight="600">W</text>
          <text x="274.5" y="165" fontSize="5.4" letterSpacing="0.06em">POWER</text>
          <text x="274.5" y="171.5" fontSize="5.4" letterSpacing="0.06em">ZOOM</text>
        </g>

        {/* 5. 后镜颈 + E-mount 标识 + 白点 + 金属卡口 */}
        <path
          d="M 333 65 H 374 L 380 71 V 185 L 374 191 H 333"
          strokeWidth="1.4"
        />
        <line x1="374" y1="65.5" x2="374" y2="190.5" strokeWidth="0.6" opacity="0.6" />
        <circle cx="366" cy="128" r="3.4" fill="currentColor" stroke="none" />
        <text
          x="366"
          y="153"
          transform="rotate(-90 366 153)"
          textAnchor="middle"
          dominantBaseline="central"
          fill="currentColor"
          stroke="none"
          fontSize="6.4"
          letterSpacing="0.06em"
          fontFamily={CAD_MONO}
        >
          {modelHint}
        </text>

        {/* 不锈钢 E-mount 卡口（右侧竖向） */}
        <path d="M 380 82 H 394 L 398 86 V 170 L 394 174 H 380" strokeWidth="1.35" />
        <line x1="388" y1="82.5" x2="388" y2="173.5" strokeWidth="0.7" opacity="0.75" />
        <path d="M 398 92 H 401.5 V 104 H 398" strokeWidth="1.0" />
        <path d="M 398 152 H 401.5 V 164 H 398" strokeWidth="1.0" />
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
 * 智能镜头蓝图分发器（LensBlueprint）：
 * 按品牌、型号、焦段自动匹配最贴合的真实物理 CAD 蓝图，并把具体焦段/光圈/型号刻进线稿。
 */
export function LensBlueprint({
  brand = "",
  model = "",
  focal = "",
  aperture = "",
  showDimensions = false,
  variant = 1,
  className = "",
}: {
  brand?: string;
  model?: string;
  focal?: string;
  aperture?: string;
  showDimensions?: boolean;
  variant?: 0 | 1 | 2;
  className?: string;
}) {
  const b = brand.toLowerCase();
  const m = model.toLowerCase();
  const f = focal.toLowerCase();
  const full = `${b} ${m} ${f}`;

  const cleanFocal = focal.trim() || (m.match(/(\d+(?:-\d+)?)\s*mm/i)?.[1] ? `${m.match(/(\d+(?:-\d+)?)\s*mm/i)?.[1]}mm` : "35mm");
  const cleanApRatio = aperture
    ? aperture.replace(/^f/i, "1:").replace(/^t/i, "T")
    : m.match(/f\/?(\d+(?:\.\d+)?)/i)?.[1]
      ? `1:${m.match(/f\/?(\d+(?:\.\d+)?)/i)?.[1]}`
      : "1:2";

  // 1. 电影镜头 / 变形宽银幕镜头（DZOFILM / T-stop / Anamorphic / Cine）
  if (full.includes("dzofilm") || full.includes("anamorphic") || full.includes("cine") || /\bt\d/.test(full)) {
    return (
      <CineLensBlueprint
        focal={cleanFocal.replace(/mm$/i, "")}
        aperture={aperture || "T2.1"}
        label={brand || "DZOFILM"}
        showDimensions={showDimensions}
        variant={variant}
        className={className}
      />
    );
  }

  // 2. Sony Power Zoom G（E PZ 18-105mm F4 G 等）
  if (full.includes("pz ") || full.includes("power zoom") || (b.includes("sony") && full.includes("18-105"))) {
    return (
      <SonyPowerZoomBlueprint
        modelHint="E-mount"
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 3. 长焦大炮变焦（70-200 / 100-400 / 100-300 / Sports）
  if (
    full.includes("70-200") ||
    full.includes("100-400") ||
    full.includes("100-300") ||
    full.includes("sports")
  ) {
    const filter = full.includes("100-400") ? "ø77" : full.includes("100-300") ? "ø55" : "ø77";
    return (
      <SigmaTelephotoZoomBlueprint
        focal={cleanFocal}
        aperture={cleanApRatio}
        filterSize={filter}
        brandText={(brand || "SIGMA").toUpperCase()}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 4. Sigma I-Series Contemporary 定焦（35mm F2 / 50mm F2 / 24mm F2 / 65mm F2 等）
  if (b.includes("sigma") && full.includes("contemporary") && !cleanFocal.includes("-")) {
    const isCompact = full.includes("35") || full.includes("24") || full.includes("20") || full.includes("45");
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

  // 5. SG-image 深光超薄金属饼干头（SG 25/1.8 XF 等）
  if (b.includes("sg-image") || m.includes("sg 25") || m.includes("sg-image")) {
    return (
      <SgImagePancakeBlueprint
        focal={cleanFocal}
        aperture={aperture || "F1.8"}
        brandText="SG-image"
        minFocus="0.3m-∞"
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 6. Viltrox Pro / 无罩粗筒金属大光圈定焦（Viltrox 27/1.2 E、35/1.4 Pro FE、TTArtisan、GF80）
  if (
    b.includes("viltrox") ||
    b.includes("ttartisan") ||
    full.includes("gf80")
  ) {
    const isViltrox = b.includes("viltrox");
    const focalNum = cleanFocal.replace(/mm$/i, "");
    const apNum = aperture.replace(/^[ft]/i, "") || "1.2";
    const mountTag = full.includes("fe") ? "FE" : full.includes("xf") || full.includes(" x") ? "X" : full.includes("gf") ? "GF" : "E";
    const code = isViltrox
      ? `AF ${focalNum}/${apNum} ${mountTag}`
      : `${focalNum}mm F${apNum} ${mountTag}`;
    return (
      <ViltroxProPrimeBlueprint
        modelCode={code}
        brandText={(brand || "VILTROX").toUpperCase().slice(0, 9)}
        showProBadge={isViltrox}
        maxAperture={apNum}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 6. 标准/广角变焦（Sigma 24-70 / 28-70 / 17-40 / Fujifilm GF45-100 等带 - 的变焦镜头）
  if (cleanFocal.includes("-") || full.includes("zoom")) {
    const isContemp = full.includes("contemporary") || full.includes("28-70");
    const filter = full.includes("24-70") ? "ø82" : full.includes("28-70") ? "ø67" : full.includes("17-40") ? "ø67" : "ø82";
    const marks = full.includes("28-70")
      ? ["28", "35", "50", "70"]
      : full.includes("17-40")
        ? ["17", "24", "35", "40"]
        : full.includes("45-100")
          ? ["45", "55", "70", "100"]
          : ["24", "35", "50", "70"];
    const suffix = full.includes("ii") ? "DG DN II" : full.includes("dc") ? "DC" : full.includes("gf") ? "R LM OIS" : "DG DN";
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

  // 7. Sigma Art 大光圈定焦（35mm F1.4 / 85mm F1.4 等）及其他现代定焦
  const filter = full.includes("85") ? "ø77" : "ø67";
  const suffix = full.includes("ii") ? "DG II" : "DG DN";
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
