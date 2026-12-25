import { useId } from "react";
import { getOpticalPreset, solveOpticalLayout } from "@/lib/opticalEngine";

const CAD_MONO = "'JetBrains Mono', ui-monospace, monospace";

/**
 * 1. 电影镜头正视工程蓝图（CineLensBlueprint）
 * 1:1 复刻真实电影定焦镜头（Ø80 / M77×0.75 局部剖视螺纹 / 竖排镂空铭文 / U 形凹槽对焦窗 /
 * 双排 3D 倒角 0.8-mod 齿轮 / 竖排 T 档刻线 / 卡口法兰细节 / 三款后组卡口变体与完整 CAD 尺寸链）。
 * 全部使用 currentColor，深浅背景自动适配，任意缩放保持 1px 级 CAD 锐度。
 */
export function CineLensBlueprint({
  focal = "45",
  aperture = "T2.1",
  label = "DZOFILM",
  showDimensions = true,
  variant = 1,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  label?: string;
  showDimensions?: boolean;
  variant?: 0 | 1 | 2;
  className?: string;
}) {
  const uid = useId();
  const arrowId = `cad-arr-${uid}`;
  const hatchId = `cad-hatch-${uid}`;
  const cx = 176;

  // 3D 倒角 0.8-mod 齿轮齿条：按圆柱面 sin(θ) 投影生成成对齿顶/齿谷与上下倒角线
  const buildGearTeeth = (count: number, radius: number, halfToothRad: number) =>
    Array.from({ length: count }, (_, i) => {
      const t = -1 + (2 * i) / (count - 1);
      const theta = t * (Math.PI * 0.475);
      const x1 = Number((cx + Math.sin(theta - halfToothRad) * radius).toFixed(1));
      const x2 = Number((cx + Math.sin(theta + halfToothRad) * radius).toFixed(1));
      const xm = Number((cx + Math.sin(theta) * radius).toFixed(1));
      return { x1, x2, xm };
    });

  const focusTeeth = buildGearTeeth(35, 108.5, 0.021);
  const irisTeeth = buildGearTeeth(33, 99.5, 0.022);

  // 对焦窗真实对数刻度（随 variant 细微变化，还原 32 / 45 / 75 实拍刻距）
  const focusMarks =
    variant === 2
      ? [
          { x: 122, text: "15'" },
          { x: 136, text: "20'" },
          { x: 149, text: "30'" },
          { x: 162, text: "60'" },
          { x: 176, text: "INF" },
        ]
      : [
          { x: 109, text: "9'" },
          { x: 121, text: "12'" },
          { x: 131, text: "15'" },
          { x: 141, text: "20'" },
          { x: 152, text: "30'" },
          { x: 164, text: "60'" },
          { x: 176, text: "INF" },
        ];

  // 光圈环真实对数 T 档刻线
  const tStopLabels = [
    { x: 96, text: "16" },
    { x: 103, text: "11" },
    { x: 111, text: "8" },
    { x: 121, text: "5.6" },
    { x: 134, text: "4" },
    { x: 152, text: "2.8" },
    { x: 174, text: "2.1" },
    { x: 194, text: "T" },
  ];
  const tStopTicks = [96, 101, 106, 111, 116, 121, 127, 134, 142, 152, 163, 174];

  const cleanFocal = focal.replace(/mm$/i, "").trim().slice(0, 6) || "45";
  const cleanAperture = aperture.trim().toUpperCase().slice(0, 6) || "T2.1";
  const cleanLabel = label.trim().toUpperCase().slice(0, 10) || "DZOFILM";
  const focalFontSize = cleanFocal.length >= 5 ? 15 : cleanFocal.length >= 3 ? 20 : 26;
  const labelFontSize = cleanLabel.length >= 8 ? 8 : 9.4;

  const showLeftDim = variant === 0 || variant === 2;
  const hasRearBoss = variant !== 2;
  const rearEndY = variant === 0 ? 339 : variant === 1 ? 336.5 : 330;
  const rearDimLabel = variant === 0 ? "21.215" : "20.281";
  const midDimLabel = variant === 1 ? "12.58" : "12.6";

  return (
    <svg
      viewBox={showDimensions ? "0 0 368 426" : "54 64 244 286"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <marker
          id={arrowId}
          viewBox="0 0 8 6"
          refX="7"
          refY="3"
          markerWidth="5.5"
          markerHeight="4.2"
          orient="auto-start-reverse"
        >
          <path d="M 0.5 1 L 7 3 L 0.5 5" fill="none" stroke="currentColor" strokeWidth="0.95" />
        </marker>
        <pattern id={hatchId} width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3.4" stroke="currentColor" strokeWidth="0.55" />
        </pattern>
      </defs>

      {/* ================= 顶部横向 CAD 尺寸：ø80 与 M77*0.75 ================= */}
      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.6" opacity="0.78">
          {/* ø80 */}
          <line x1="72" y1="22" x2="72" y2="76" />
          <line x1="280" y1="22" x2="280" y2="76" />
          <line
            x1="73.5"
            y1="28"
            x2="278.5"
            y2="28"
            markerStart={`url(#${arrowId})`}
            markerEnd={`url(#${arrowId})`}
          />
          <text
            x={cx}
            y="23"
            textAnchor="middle"
            fill="currentColor"
            stroke="none"
            fontSize="8.5"
            fontFamily={CAD_MONO}
          >
            ø80
          </text>

          {/* M77*0.75 引线指向右上角局部剖视螺纹 */}
          <line x1="276" y1="49" x2="276" y2="76" />
          <line x1="194" y1="54" x2="274.5" y2="54" markerEnd={`url(#${arrowId})`} />
          <text
            x="217"
            y="50"
            textAnchor="middle"
            fill="currentColor"
            stroke="none"
            fontSize="7.8"
            fontFamily={CAD_MONO}
          >
            M77*0.75
          </text>
        </g>
      )}

      {/* ================= 左右纵向 CAD 尺寸链 ================= */}
      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.58" opacity="0.75">
          {/* 左侧 68（定焦 32 / 75 款，自定位孔中心至卡口法兰面） */}
          {showLeftDim && (
            <>
              <line x1="34" y1="108" x2="72" y2="108" />
              <line x1="34" y1="284" x2="96" y2="284" />
              <line
                x1="40"
                y1="109.5"
                x2="40"
                y2="282.5"
                markerStart={`url(#${arrowId})`}
                markerEnd={`url(#${arrowId})`}
              />
              <text
                x="44.5"
                y="196"
                transform="rotate(90 44.5 196)"
                textAnchor="middle"
                fill="currentColor"
                stroke="none"
                fontSize="7.8"
                fontFamily={CAD_MONO}
              >
                68
              </text>
            </>
          )}

          {/* 右侧延伸基准线 */}
          <line x1="280" y1="76" x2="344" y2="76" />
          <line x1="285" y1="196" x2="314" y2="196" />
          <line x1="285" y1="213" x2="314" y2="213" />
          <line x1="276" y1="246" x2="314" y2="246" />
          <line x1="276" y1="258" x2="314" y2="258" />
          <line x1="257" y1="284" x2="344" y2="284" />
          <line x1="246" y1="311" x2="306" y2="311" />
          <line x1="229" y1="330" x2="322" y2="330" />
          {hasRearBoss && <line x1="224" y1={rearEndY} x2="338" y2={rearEndY} />}

          {/* 右侧分段尺寸线：46.1 / 6.5 / 12.6 / 4.5 */}
          <line x1="306" y1="77.5" x2="306" y2="194.5" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <line x1="306" y1="196" x2="306" y2="213" />
          <line x1="306" y1="214.5" x2="306" y2="244.5" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <line x1="306" y1="246" x2="306" y2="258" />

          {/* 外侧总高 80 */}
          <line x1="336" y1="77.5" x2="336" y2="282.5" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />

          {/* 后组伸出链：10.4 / 17.7 / 20.281 or 21.215 */}
          <line x1="298" y1="285.5" x2="298" y2="309.5" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <line x1="314" y1="285.5" x2="314" y2="328.5" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          {hasRearBoss && (
            <line
              x1="330"
              y1="285.5"
              x2="330"
              y2={rearEndY - 1.5}
              markerStart={`url(#${arrowId})`}
              markerEnd={`url(#${arrowId})`}
            />
          )}

          {/* 纵向旋转工程标号 */}
          <g fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
            <text x="311" y="136" transform="rotate(90 311 136)" textAnchor="middle">46.1</text>
            <text x="311" y="204.5" transform="rotate(90 311 204.5)" textAnchor="middle" fontSize="6.6">6.5</text>
            <text x="311" y="229.5" transform="rotate(90 311 229.5)" textAnchor="middle" fontSize="7">{midDimLabel}</text>
            <text x="311" y="252" transform="rotate(90 311 252)" textAnchor="middle" fontSize="6.4">4.5</text>
            <text x="341.5" y="180" transform="rotate(90 341.5 180)" textAnchor="middle" fontSize="7.8">80</text>
            <text x="302.5" y="297.5" transform="rotate(90 302.5 297.5)" textAnchor="middle" fontSize="6.6">10.4</text>
            <text x="318.5" y="307" transform="rotate(90 318.5 307)" textAnchor="middle" fontSize="6.8">17.7</text>
            {hasRearBoss && (
              <text x="334.5" y="311" transform="rotate(90 334.5 311)" textAnchor="middle" fontSize="6.6">
                {rearDimLabel}
              </text>
            )}
          </g>
        </g>
      )}

      {/* ================= 镜头本体精密工程线稿 ================= */}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 1. 前镜筒主体外轮廓（Ø80） */}
        <path d="M 72 76 H 280 V 196 H 72 Z" strokeWidth="1.45" />
        {/* 前口滤镜台肩双线 */}
        <line x1="72" y1="88" x2="280" y2="88" strokeWidth="0.9" />
        <line x1="72" y1="92" x2="275" y2="92" strokeWidth="0.55" opacity="0.72" />

        {/* 2. 右上角 M77×0.75 内螺纹局部剖视图（含 45° 金属剖面影线与细牙螺纹） */}
        <path
          d="M 262 76 C 264 81, 267 86, 273 89 L 279 93 V 76 Z"
          fill={`url(#${hatchId})`}
          strokeWidth="0.75"
        />
        <line x1="275.5" y1="76" x2="275.5" y2="90.5" strokeWidth="0.65" />
        <path
          d="M 275.5 78 L 277.2 79.2 L 275.5 80.4 L 277.2 81.6 L 275.5 82.8 L 277.2 84 L 275.5 85.2 L 277.2 86.4 L 275.5 87.6"
          strokeWidth="0.55"
        />

        {/* 3. 左侧柱面定位螺孔透视椭圆 */}
        <ellipse cx="74.8" cy="108" rx="2.4" ry="8.5" strokeWidth="0.9" />
        <ellipse cx="74.6" cy="108" rx="1.15" ry="4.4" strokeWidth="0.65" />

        {/* 4. 右侧柱面弧形微标 */}
        <g strokeWidth="0.72" opacity="0.88">
          <path d="M 275.5 113 L 280 111.8 V 124.2 L 275.5 123" />
          <path d="M 276.8 116 L 280 118 L 276.8 120" />
          <line x1="276" y1="127" x2="280" y2="126.2" />
          <line x1="276" y1="130.6" x2="280" y2="131.4" />
          <path d="M 276.4 127.5 L 279.2 128.8 L 276.4 130.1" />
        </g>

        {/* 5. 镜筒竖排镂空雕刻铭文（顺时针 90° 还原电影镜头横向装机视向） */}
        <g transform="rotate(90 176 121)">
          <text
            x="176"
            y="105.5"
            textAnchor="middle"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.72"
            fontSize={labelFontSize}
            letterSpacing="0.12em"
            fontFamily={CAD_MONO}
          >
            {cleanLabel}
          </text>
          <text
            x="176"
            y="130"
            textAnchor="middle"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.05"
            fontSize={focalFontSize}
            fontWeight="600"
            letterSpacing="0.06em"
            fontFamily={CAD_MONO}
          >
            {cleanFocal}
          </text>
          <text
            x="176"
            y="143.5"
            textAnchor="middle"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.68"
            fontSize="8.5"
            letterSpacing="0.1em"
            fontFamily={CAD_MONO}
          >
            {cleanAperture}
          </text>
        </g>

        {/* 6. 弧形倒角对焦刻度窗 + 底部居中 U 形基准凹槽 */}
        <path
          d="M 116 150 H 236 C 242 150, 246 154, 250 161 L 254 168 C 256 172, 254 176, 249 176 H 103 C 98 176, 96 172, 98 168 L 102 161 C 106 154, 110 150, 116 150 Z"
          strokeWidth="0.95"
        />
        {/* 凹窗内沿斜面倒角高光线 */}
        <path
          d="M 118 151.8 C 112 152.5, 108 156, 104 163 L 101 169 C 100 171.5, 101.5 173.8, 104 174.2"
          strokeWidth="0.45"
          opacity="0.6"
        />
        <path
          d="M 234 151.8 C 240 152.5, 244 156, 248 163 L 251 169 C 252 171.5, 250.5 173.8, 248 174.2"
          strokeWidth="0.45"
          opacity="0.6"
        />
        {/* 底部 U 形基准槽与 < 指向箭头 */}
        <path
          d="M 161 176 V 179.5 C 161 187, 167.5 190.5, 176 190.5 C 184.5 190.5, 191 187, 191 179.5 V 176"
          strokeWidth="0.85"
        />
        <path
          d="M 163.5 176 V 179 C 163.5 185, 168.5 188, 176 188 C 183.5 188, 188.5 185, 188.5 179 V 176"
          strokeWidth="0.45"
          opacity="0.55"
        />
        <path d="M 178.8 179.2 L 173.5 182.2 L 178.8 185.2" strokeWidth="0.9" />

        {/* 窗内竖排对焦英尺刻度与镂空胶囊刻线 */}
        <g fill="currentColor" stroke="none" fontFamily={CAD_MONO}>
          {focusMarks.map((m) => (
            <g key={m.text}>
              <text
                x={m.x}
                y="162"
                transform={`rotate(90 ${m.x} 162)`}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={m.text === "INF" ? "7.4" : "7.2"}
                fontWeight="500"
              >
                {m.text}
              </text>
              <rect
                x={m.x - 1.1}
                y="170.5"
                width="2.2"
                height="4.2"
                rx="0.7"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.6"
              />
            </g>
          ))}
          <text
            x="197"
            y="163"
            transform="rotate(90 197 163)"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="7.4"
          >
            ft
          </text>
        </g>

        {/* 7. 3D 倒角 0.8-mod 对焦齿轮环（Ø84.5，外凸于镜筒，带顶部/底部斜倒角与圆柱透视齿距） */}
        <path
          d="M 68 196 H 284 L 287.5 199 V 210 L 284 213 H 68 L 64.5 210 V 199 Z"
          strokeWidth="1.4"
        />
        <line x1="65" y1="199" x2="287" y2="199" strokeWidth="0.65" opacity="0.78" />
        <line x1="65" y1="210" x2="287" y2="210" strokeWidth="0.65" opacity="0.78" />
        <g strokeWidth="0.68" opacity="0.9">
          {focusTeeth.map((t, idx) => (
            <g key={`fg-${idx}`}>
              <line x1={t.x1} y1="199" x2={t.x1} y2="210" />
              <line x1={t.x2} y1="199" x2={t.x2} y2="210" />
              <line x1={t.xm} y1="196.2" x2={t.x1} y2="199" strokeWidth="0.48" opacity="0.72" />
              <line x1={t.xm} y1="212.8" x2={t.x1} y2="210" strokeWidth="0.48" opacity="0.72" />
            </g>
          ))}
        </g>

        {/* 8. 对焦齿轮下方收窄锥面（连接光圈环） */}
        <path d="M 73 213 L 80 223 H 272 L 279 213" strokeWidth="1.35" />
        <line x1="76" y1="218" x2="276" y2="218" strokeWidth="0.45" opacity="0.5" />
        {/* 居中基准红/白刻度线（对齐 T2.1） */}
        <line x1="174" y1="213" x2="174" y2="223" strokeWidth="0.7" opacity="0.85" />
        <line x1="176" y1="213" x2="176" y2="223" strokeWidth="0.45" opacity="0.55" />

        {/* 9. 光圈 T 档刻度环 */}
        <path d="M 80 223 H 272 V 246 H 80 Z" strokeWidth="1.35" />
        {/* 光圈对数细刻线 */}
        <g strokeWidth="0.65" opacity="0.85">
          {tStopTicks.map((x, idx) => (
            <rect
              key={`tt-${idx}`}
              x={x - 0.85}
              y="224.2"
              width="1.7"
              height={idx % 2 === 0 ? 3.8 : 2.6}
              rx="0.4"
              fill="none"
            />
          ))}
        </g>
        {/* 竖排 T 档刻度数字 */}
        <g fill="currentColor" stroke="none" fontFamily={CAD_MONO}>
          {tStopLabels.map((s) => (
            <text
              key={s.text}
              x={s.x}
              y="236.5"
              transform={`rotate(90 ${s.x} 236.5)`}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={s.text.length >= 3 ? "6.6" : "7.2"}
              fontWeight="500"
            >
              {s.text}
            </text>
          ))}
        </g>

        {/* 10. 3D 倒角 0.8-mod 光圈齿轮环 */}
        <path
          d="M 77 246 H 275 L 278.5 248.4 V 255.6 L 275 258 H 77 L 73.5 255.6 V 248.4 Z"
          strokeWidth="1.35"
        />
        <line x1="74" y1="248.4" x2="278" y2="248.4" strokeWidth="0.6" opacity="0.75" />
        <line x1="74" y1="255.6" x2="278" y2="255.6" strokeWidth="0.6" opacity="0.75" />
        <g strokeWidth="0.64" opacity="0.88">
          {irisTeeth.map((t, idx) => (
            <g key={`ig-${idx}`}>
              <line x1={t.x1} y1="248.4" x2={t.x1} y2="255.6" />
              <line x1={t.x2} y1="248.4" x2={t.x2} y2="255.6" />
              <line x1={t.xm} y1="246.2" x2={t.x1} y2="248.4" strokeWidth="0.45" opacity="0.68" />
              <line x1={t.xm} y1="257.8" x2={t.x1} y2="255.6" strokeWidth="0.45" opacity="0.68" />
            </g>
          ))}
        </g>

        {/* 11. 镜尾收窄台阶（Ø72.9）与 PL/EF 卡口法兰精密结构 */}
        <path d="M 81.2 258 L 87.5 270 H 264.5 L 270.8 258" strokeWidth="1.35" />
        <line x1="84" y1="264" x2="268" y2="264" strokeWidth="0.55" opacity="0.62" />
        {/* 法兰颈部 */}
        <rect x="97.5" y="270" width="157" height="9" strokeWidth="1.25" />
        {/* 卡口凸缘法兰盘 + 锁耳螺钉工程细节 */}
        <path d="M 94 279 H 258 L 259.5 281.5 L 257.5 284 H 94.5 L 92.5 281.5 Z" strokeWidth="1.35" />
        {/* 左右卡口定位凸耳与微虚线结构 */}
        <g strokeWidth="0.6" opacity="0.72">
          <path d="M 103 279 V 276.2 H 136 V 279" />
          <path d="M 216 279 V 276.2 H 249 V 279" />
          <rect x="115" y="274" width="3.5" height="2.2" />
          <rect x="233.5" y="274" width="3.5" height="2.2" />
          <line x1="98" y1="281.6" x2="254" y2="281.6" strokeDasharray="3 2.5" />
        </g>

        {/* 12. 后镜组护筒（Ø54）与斜锥收口 */}
        <rect x="105.8" y="284" width="140.4" height="27" strokeWidth="1.4" />
        <path d="M 105.8 311 L 122.8 330 H 229.2 L 246.2 311" strokeWidth="1.4" />

        {/* 后组突出镜框（Ø37.5，variant 0 为倒角款 21.215，variant 1 为平底款 20.281，variant 2 无突出） */}
        {variant === 0 && (
          <>
            <path d="M 127.2 330 V 335.5 L 130.5 339 H 221.5 L 224.8 335.5 V 330" strokeWidth="1.35" />
            <line x1="127.5" y1="335.5" x2="224.5" y2="335.5" strokeWidth="0.6" opacity="0.72" />
          </>
        )}
        {variant === 1 && (
          <rect x="127.2" y="330" width="97.6" height="6.5" strokeWidth="1.35" />
        )}
      </g>

      {/* ================= 底部横向直径尺寸链：ø37.5 / ø54 / ø72.9 ================= */}
      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.58" opacity="0.75">
          {hasRearBoss && (
            <>
              <line x1="127.2" y1={rearEndY} x2="127.2" y2="365" />
              <line x1="224.8" y1={rearEndY} x2="224.8" y2="365" />
              <line
                x1="128.7"
                y1="360"
                x2="223.3"
                y2="360"
                markerStart={`url(#${arrowId})`}
                markerEnd={`url(#${arrowId})`}
              />
              <text x={cx} y="356" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.6" fontFamily={CAD_MONO}>
                ø37.5
              </text>
            </>
          )}

          {/* ø54 */}
          <line x1="105.8" y1="311" x2="105.8" y2="387" />
          <line x1="246.2" y1="311" x2="246.2" y2="387" />
          <line
            x1="107.3"
            y1="382"
            x2="244.7"
            y2="382"
            markerStart={`url(#${arrowId})`}
            markerEnd={`url(#${arrowId})`}
          />
          <text x={cx} y="378" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.8" fontFamily={CAD_MONO}>
            ø54
          </text>

          {/* ø72.9 */}
          <line x1="81.2" y1="258" x2="81.2" y2="411" />
          <line x1="270.8" y1="258" x2="270.8" y2="411" />
          <line
            x1="82.7"
            y1="406"
            x2="269.3"
            y2="406"
            markerStart={`url(#${arrowId})`}
            markerEnd={`url(#${arrowId})`}
          />
          <text x={cx} y="402" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.8" fontFamily={CAD_MONO}>
            ø72.9
          </text>
        </g>
      )}
    </svg>
  );
}

/**
 * 2. 真实物理光学结构剖面与斯涅尔光路追迹蓝图（OpticalSectionBlueprint）
 * 基于偶次非球面矢高方程 + 矢量斯涅尔光线追迹实时计算生成：
 * - 精准呈现球面/非球面（含无反后组海鸥翼非球面）、胶合双合镜、45° ED/FLD 低色散影线
 * - 实时按 F 值缩放机械光阑（IRIS）叶片并重算轴上 + 离轴多视场折射光路
 * - 兼容静态图纸（首页/登录页/后台预览）与交互光具座（器材页）
 */
export function OpticalSectionBlueprint({
  presetId = "art-35-14",
  fNumber,
  showOffAxis = true,
  accentRays = false,
  className = "",
}: {
  presetId?: string;
  fNumber?: number;
  showOffAxis?: boolean;
  accentRays?: boolean;
  className?: string;
}) {
  const uid = useId();
  const edHatchId = `ed-hatch-${uid}`;
  const asphHatchId = `asph-hatch-${uid}`;
  const arrId = `opt-arr-${uid}`;

  const preset = getOpticalPreset(presetId);
  const layout = solveOpticalLayout(preset, {
    fNumber: fNumber ?? preset.minFNumber,
    includeOffAxis: showOffAxis,
    width: 680,
    height: 280,
  });

  const { viewBox } = layout;
  const toX = (zMm: number) => Number((viewBox.offsetX + zMm * viewBox.scale).toFixed(2));
  const toY = (yMm: number) => Number((viewBox.centerY - yMm * viewBox.scale).toFixed(2));

  const stopX = toX(layout.stopZ);
  const stopOuterYTop = toY(layout.stopMaxSd * 1.48);
  const stopOuterYBot = toY(-layout.stopMaxSd * 1.48);
  const stopOpenYTop = toY(layout.stopOpenSd);
  const stopOpenYBot = toY(-layout.stopOpenSd);

  const imgX = toX(layout.imageZ);
  const imgHalfPx = Math.min(viewBox.height * 0.34, preset.imageHalfHeight * viewBox.scale);
  const imgYTop = Number((viewBox.centerY - imgHalfPx).toFixed(2));
  const imgYBot = Number((viewBox.centerY + imgHalfPx).toFixed(2));

  const firstGlassX = toX(Math.min(0, layout.elements[0]?.zFront ?? 0));
  const lastGlassX = toX(layout.elements[layout.elements.length - 1]?.zBack ?? layout.imageZ - layout.bfd);
  const dimY = viewBox.height - 16;

  return (
    <svg
      viewBox={`0 0 ${viewBox.width} ${viewBox.height}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        {/* ED / FLD / SLD 超低色散玻璃 45° 工程剖面影线 */}
        <pattern id={edHatchId} width="5.5" height="5.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5.5" stroke="currentColor" strokeWidth="0.65" opacity="0.45" />
        </pattern>
        {/* 非球面镜片细密点阵标识 */}
        <pattern id={asphHatchId} width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="0.55" fill="currentColor" opacity="0.28" />
        </pattern>
        <marker
          id={arrId}
          viewBox="0 0 6 6"
          refX="5"
          refY="3"
          markerWidth="4.5"
          markerHeight="4.5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 6 3 L 0 5" fill="none" stroke="currentColor" strokeWidth="0.9" />
        </marker>
      </defs>

      {/* 光学中心轴线（长短点划线） */}
      <line
        x1="14"
        y1={viewBox.centerY}
        x2={Math.min(viewBox.width - 14, imgX + 54)}
        y2={viewBox.centerY}
        stroke="currentColor"
        strokeWidth="0.6"
        strokeDasharray="14 4 2 4"
        opacity="0.42"
      />

      {/* 贴合镜组包络的镜筒剖面外廓 */}
      <g stroke="currentColor" strokeWidth="0.85" opacity="0.46" strokeLinecap="round" strokeLinejoin="round">
        <path d={layout.barrelTopD} />
        <path d={layout.barrelBottomD} />
      </g>

      {/* 斯涅尔定律实时追迹光路（先画光线，叠在镜片内部呈玻璃透射感） */}
      <g strokeLinecap="round" strokeLinejoin="round">
        {layout.rays.map((ray, idx) => {
          const ptsStr = ray.points.map(([x, y]) => `${x},${y}`).join(" ");
          const isOff = ray.field === "offAxis";
          const rayStroke = isOff && accentRays ? "#d3542e" : "currentColor";
          return (
            <polyline
              key={`ray-${idx}`}
              points={ptsStr}
              stroke={rayStroke}
              strokeWidth={ray.isChief ? (isOff ? "0.78" : "0.65") : isOff ? "0.62" : "0.68"}
              strokeDasharray={isOff && !accentRays ? "3.5 2.5" : undefined}
              opacity={
                isOff
                  ? accentRays
                    ? ray.isChief
                      ? 0.72
                      : 0.46
                    : 0.34
                  : accentRays
                    ? ray.isChief
                      ? 0.52
                      : 0.38
                    : 0.34
              }
            />
          );
        })}
      </g>

      {/* 真实矢高方程生成的光学镜片组 */}
      <g stroke="currentColor" strokeLinejoin="round">
        {layout.elements.map((el) => {
          const fill =
            el.glassKind === "ed"
              ? `url(#${edHatchId})`
              : el.glassKind === "asph"
                ? `url(#${asphHatchId})`
                : "currentColor";
          const fillOpacity =
            el.glassKind === "ed" || el.glassKind === "asph"
              ? 1
              : el.glassKind === "hr"
                ? 0.06
                : 0.024;
          return (
            <path
              key={`el-${el.index}`}
              d={el.pathD}
              fill={fill}
              fillOpacity={fillOpacity}
              strokeWidth={el.isAspheric ? "1.18" : "0.98"}
            />
          );
        })}
      </g>

      {/* 机械光阑（IRIS）：上下叶片随光圈 F 值实时开合 */}
      <g stroke="currentColor" strokeLinecap="round">
        <line x1={stopX} y1={stopOuterYTop} x2={stopX} y2={stopOpenYTop} strokeWidth="1.45" />
        <line x1={stopX} y1={stopOpenYBot} x2={stopX} y2={stopOuterYBot} strokeWidth="1.45" />
        <line x1={stopX - 4.5} y1={stopOpenYTop} x2={stopX + 4.5} y2={stopOpenYTop} strokeWidth="1.15" />
        <line x1={stopX - 4.5} y1={stopOpenYBot} x2={stopX + 4.5} y2={stopOpenYBot} strokeWidth="1.15" />
        <text
          x={stopX}
          y={Math.max(14, stopOuterYTop - 8)}
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="6.8"
          letterSpacing="0.1em"
          fontFamily={CAD_MONO}
          opacity="0.72"
        >
          IRIS f/{layout.fNumber}
        </text>
      </g>

      {/* 传感器像面（36×24MM 全画幅 / 44×33MM 中画幅） */}
      <g stroke="currentColor">
        <line x1={imgX} y1={imgYTop} x2={imgX} y2={imgYBot} strokeWidth="1.8" />
        <line x1={imgX + 5} y1={imgYTop + 6} x2={imgX + 5} y2={imgYBot - 6} strokeWidth="0.55" opacity="0.5" />
        <text
          x={imgX + 12}
          y={viewBox.centerY - 12}
          fill="currentColor"
          stroke="none"
          fontSize="7"
          letterSpacing="0.06em"
          fontFamily={CAD_MONO}
          opacity="0.76"
        >
          IMAGE PLANE
        </text>
        <text
          x={imgX + 12}
          y={viewBox.centerY}
          fill="currentColor"
          stroke="none"
          fontSize="6.6"
          letterSpacing="0.06em"
          fontFamily={CAD_MONO}
          opacity="0.58"
        >
          {preset.formatLabel}
        </text>
        <text
          x={imgX + 12}
          y={viewBox.centerY + 12}
          fill="currentColor"
          stroke="none"
          fontSize="6.4"
          fontFamily={CAD_MONO}
          opacity="0.5"
        >
          EFL {layout.efl.toFixed(1)}
        </text>
      </g>

      {/* 底部工程标尺链：镜组总长 + 后截距 BFD */}
      <g stroke="currentColor" strokeWidth="0.55" opacity="0.62">
        <line x1={firstGlassX} y1={dimY - 12} x2={firstGlassX} y2={dimY + 5} />
        <line x1={lastGlassX} y1={dimY - 12} x2={lastGlassX} y2={dimY + 5} />
        <line x1={imgX} y1={imgYBot + 4} x2={imgX} y2={dimY + 5} />

        <line
          x1={firstGlassX + 1.5}
          y1={dimY}
          x2={lastGlassX - 1.5}
          y2={dimY}
          markerStart={`url(#${arrId})`}
          markerEnd={`url(#${arrId})`}
        />
        <line
          x1={lastGlassX + 1.5}
          y1={dimY}
          x2={imgX - 1.5}
          y2={dimY}
          markerStart={`url(#${arrId})`}
          markerEnd={`url(#${arrId})`}
        />

        <text
          x={(firstGlassX + lastGlassX) / 2}
          y={dimY - 4.5}
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="7"
          letterSpacing="0.06em"
          fontFamily={CAD_MONO}
        >
          {layout.elementCount} ELEMENTS IN {layout.groupCount} GROUPS
        </text>
        <text
          x={(lastGlassX + imgX) / 2}
          y={dimY - 4.5}
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="6.6"
          fontFamily={CAD_MONO}
        >
          BFD {layout.bfd.toFixed(1)}
        </text>
      </g>
    </svg>
  );
}

/**
 * 3. 九叶片光圈与镜口正视工程蓝图（ApertureIrisBlueprint）
 * 同心光学外环 + 9 片几何计算光圈叶片 + 销轴孔 + 直径引线。
 */
export function ApertureIrisBlueprint({ className = "" }: { className?: string }) {
  const cx = 130;
  const cy = 130;
  const blades = 9;
  const innerR = 34;
  const outerR = 76;

  const bladeLines = Array.from({ length: blades }, (_, i) => {
    const a1 = (i * 2 * Math.PI) / blades;
    const a2 = a1 + 0.92;
    const x1 = cx + Math.cos(a1) * innerR;
    const y1 = cy + Math.sin(a1) * innerR;
    const x2 = cx + Math.cos(a2) * outerR;
    const y2 = cy + Math.sin(a2) * outerR;
    const pinX = cx + Math.cos(a1 + 0.36) * 86;
    const pinY = cy + Math.sin(a1 + 0.36) * 86;
    return { x1, y1, x2, y2, pinX, pinY };
  });

  const ticks = Array.from({ length: 36 }, (_, i) => {
    const rad = (i * 10 * Math.PI) / 180;
    const r1 = i % 3 === 0 ? 96 : 99;
    const r2 = 104;
    return {
      x1: cx + Math.cos(rad) * r1,
      y1: cy + Math.sin(rad) * r1,
      x2: cx + Math.cos(rad) * r2,
      y2: cy + Math.sin(rad) * r2,
      major: i % 3 === 0,
    };
  });

  return (
    <svg
      viewBox="0 0 260 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* 中心十字轴 */}
      <g stroke="currentColor" strokeWidth="0.55" strokeDasharray="8 4 2 4" opacity="0.45">
        <line x1="12" y1={cy} x2="248" y2={cy} />
        <line x1={cx} y1="12" x2={cx} y2="248" />
      </g>

      {/* 同心镜筒外环 */}
      <g stroke="currentColor">
        <circle cx={cx} cy={cy} r="108" strokeWidth="1.2" />
        <circle cx={cx} cy={cy} r="104" strokeWidth="0.6" opacity="0.55" />
        <circle cx={cx} cy={cy} r="94" strokeWidth="0.7" opacity="0.6" />
        <circle cx={cx} cy={cy} r={outerR} strokeWidth="1" />
        <circle cx={cx} cy={cy} r={innerR} strokeWidth="0.95" strokeDasharray="3 2" opacity="0.7" />
      </g>

      {/* 外环精密分度 */}
      <g stroke="currentColor">
        {ticks.map((t, i) => (
          <line
            key={i}
            x1={t.x1.toFixed(1)}
            y1={t.y1.toFixed(1)}
            x2={t.x2.toFixed(1)}
            y2={t.y2.toFixed(1)}
            strokeWidth={t.major ? 0.9 : 0.5}
            opacity={t.major ? 0.65 : 0.35}
          />
        ))}
      </g>

      {/* 9 片光圈叶片切线与销孔 */}
      <g stroke="currentColor">
        {bladeLines.map((b, i) => (
          <g key={i}>
            <line
              x1={b.x1.toFixed(1)}
              y1={b.y1.toFixed(1)}
              x2={b.x2.toFixed(1)}
              y2={b.y2.toFixed(1)}
              strokeWidth="0.95"
              opacity="0.85"
            />
            <circle cx={b.pinX.toFixed(1)} cy={b.pinY.toFixed(1)} r="2.2" strokeWidth="0.7" opacity="0.55" />
          </g>
        ))}
      </g>

      {/* 直径标注引线 */}
      <g stroke="currentColor" strokeWidth="0.6" opacity="0.65">
        <line x1="205" y1="54" x2="226" y2="33" />
        <line x1="226" y1="33" x2="254" y2="33" />
        <text x="252" y="29" textAnchor="end" fill="currentColor" stroke="none" fontSize="7" fontFamily={CAD_MONO}>
          Ø80.0
        </text>
      </g>
    </svg>
  );
}

/**
 * 4. 全画幅微单/旁轴机身正视工程蓝图（CameraBodyBlueprint）
 * 紧凑机身轮廓 + 顶部拨盘 + 卡口三爪 + 全画幅 CMOS 框线 + 外廓尺寸标注。
 */
export function CameraBodyBlueprint({
  model = "FULL FRAME",
  className = "",
}: {
  model?: string;
  className?: string;
}) {
  const uid = useId();
  const arrId = `cam-arr-${uid}`;
  const cleanModel = model.trim().toUpperCase().slice(0, 16) || "FULL FRAME";

  return (
    <svg
      viewBox="0 0 360 250"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <marker
          id={arrId}
          viewBox="0 0 6 6"
          refX="5"
          refY="3"
          markerWidth="4.5"
          markerHeight="4.5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 6 3 L 0 5" fill="none" stroke="currentColor" strokeWidth="0.9" />
        </marker>
      </defs>

      {/* 顶部总宽标注 */}
      <g stroke="currentColor" strokeWidth="0.55" opacity="0.65">
        <line x1="48" y1="22" x2="48" y2="66" />
        <line x1="312" y1="22" x2="312" y2="66" />
        <line x1="50" y1="28" x2="310" y2="28" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
        <text x="180" y="23" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontFamily={CAD_MONO}>
          124.0
        </text>
      </g>

      {/* 右侧总高标注 */}
      <g stroke="currentColor" strokeWidth="0.55" opacity="0.65">
        <line x1="312" y1="64" x2="338" y2="64" />
        <line x1="312" y1="208" x2="338" y2="208" />
        <line x1="332" y1="66" x2="332" y2="206" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
        <text x="337" y="136" transform="rotate(90 337 136)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.5" fontFamily={CAD_MONO}>
          71.1
        </text>
      </g>

      {/* 机身外框与顶部结构（专利正视工程图） */}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶盖滚花拨盘 + 螺纹快门 + 热靴轨 */}
        <rect x="64" y="54" width="32" height="10" rx="1.5" strokeWidth="0.92" />
        <g strokeWidth="0.42" opacity="0.65">
          {[68, 72, 76.5, 80, 83.5, 88, 92].map((x) => (
            <line key={x} x1={x} y1="55" x2={x} y2="63" />
          ))}
        </g>
        <rect x="103" y="56" width="16" height="8" rx="1.2" strokeWidth="0.88" />
        <line x1="111" y1="50" x2="111" y2="56" strokeWidth="1.15" />
        <line x1="108.5" y1="50" x2="113.5" y2="50" strokeWidth="0.85" />
        <path d="M 164 64 L 168 53 H 216 L 220 64" strokeWidth="0.95" />
        <rect x="174" y="57" width="36" height="4" rx="0.8" strokeWidth="0.55" opacity="0.65" />
        <rect x="242" y="54" width="28" height="10" rx="1.5" strokeWidth="0.92" />
        <g strokeWidth="0.42" opacity="0.65">
          {[246, 250, 254, 258, 262, 266].map((x) => (
            <line key={x} x1={x} y1="55" x2={x} y2="63" />
          ))}
        </g>

        {/* 左右背带环 */}
        <circle cx="44.5" cy="88" r="3.4" strokeWidth="0.8" />
        <circle cx="315.5" cy="88" r="3.4" strokeWidth="0.8" />

        {/* 主机身连续外轮廓（带左握把微凸弧线与顶底倒角） */}
        <path
          d="M 58 64 H 302 C 308 64, 312 68.5, 312 74 V 198 C 312 204, 307.5 208, 301 208 H 104 C 92 210, 66 210, 56 208 C 51 206.5, 48 202.5, 48 197 V 74 C 48 68.5, 52 64, 58 64 Z"
          strokeWidth="1.35"
        />
        {/* 顶盖双分模线与底盖分模线 */}
        <line x1="48" y1="90" x2="136" y2="90" strokeWidth="0.85" />
        <line x1="248" y1="90" x2="312" y2="90" strokeWidth="0.85" />
        <line x1="50" y1="199" x2="310" y2="199" strokeWidth="0.62" opacity="0.58" />
        {/* 立体握把轮廓线 + 前指令滚轮 + 3D 曲面高光虚线 */}
        <path d="M 102 64 C 105 108, 105 166, 101 208" strokeWidth="0.9" />
        <rect x="64" y="96" width="26" height="6.5" rx="1.4" strokeWidth="0.78" />
        <path d="M 59 112 C 56 144, 56 174, 60 198" strokeWidth="0.45" strokeDasharray="4 2" opacity="0.36" />
        {/* 旁轴取景窗 / 对焦辅助灯 / 镜头释放钮 */}
        <rect x="266" y="70" width="26" height="14" rx="2" strokeWidth="0.9" />
        <rect x="271" y="74" width="16" height="6" rx="1" strokeWidth="0.48" opacity="0.6" />
        <circle cx="116" cy="104" r="3.4" strokeWidth="0.82" />
        <circle cx="122" cy="174" r="5.6" strokeWidth="0.9" />

        {/* 精密镜头卡口同心圆 + 暗箱遮光框 + 4 沉头螺钉 + 全画幅 CMOS */}
        <line x1="120" y1="142" x2="264" y2="142" strokeWidth="0.4" strokeDasharray="8 3 1.5 3" opacity="0.34" />
        <line x1="192" y1="74" x2="192" y2="210" strokeWidth="0.4" strokeDasharray="8 3 1.5 3" opacity="0.34" />
        <circle cx="192" cy="142" r="59.5" strokeWidth="0.65" opacity="0.52" />
        <circle cx="192" cy="142" r="56" strokeWidth="1.25" />
        <circle cx="192" cy="142" r="44" strokeWidth="0.95" />
        <circle cx="192" cy="142" r="40.5" strokeWidth="0.45" opacity="0.42" />
        {[45, 135, 225, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const sx = Number((192 + Math.cos(rad) * 50).toFixed(1));
          const sy = Number((142 + Math.sin(rad) * 50).toFixed(1));
          return <circle key={deg} cx={sx} cy={sy} r="2" strokeWidth="0.55" opacity="0.72" />;
        })}
        {/* 暗箱遮光内框 + 36×24 全画幅 CMOS */}
        <rect x="160" y="120" width="64" height="44" rx="2.5" strokeWidth="0.5" opacity="0.46" />
        <rect x="165" y="124" width="54" height="36" rx="1.2" strokeWidth="0.92" opacity="0.86" />
        <rect x="167.4" y="126.4" width="49.2" height="31.2" strokeWidth="0.4" opacity="0.4" />
        <line x1="173" y1="129" x2="184" y2="142" strokeWidth="0.42" opacity="0.3" />
        {/* 卡口定位红点 */}
        <circle cx="192" cy="90" r="2.2" fill="#d3542e" stroke="none" opacity="0.88" />
      </g>

      {/* 底部型号规格标刻 */}
      <text
        x="180"
        y="230"
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
        fontSize="7.5"
        letterSpacing="0.18em"
        fontFamily={CAD_MONO}
        opacity="0.65"
      >
        {cleanModel} · 36×24MM
      </text>
    </svg>
  );
}
