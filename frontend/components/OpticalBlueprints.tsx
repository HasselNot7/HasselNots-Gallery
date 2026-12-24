import { useId } from "react";

const CAD_MONO = "'JetBrains Mono', ui-monospace, monospace";

/**
 * 1. 电影镜头正视工程蓝图（CineLensBlueprint）
 * 参考真实电影定焦镜头（Ø80 / M77×0.75 / 0.8-mod 对焦与光圈齿轮 / 焦距窗 / T 档刻字 / 卡口阶梯尺寸链）。
 * 全部使用 currentColor，深浅背景自动切换，任意缩放保持 1px 级 CAD 锐度。
 */
export function CineLensBlueprint({
  focal = "35",
  aperture = "T1.5",
  label = "OPTICAL",
  showDimensions = true,
  className = "",
}: {
  focal?: string;
  aperture?: string;
  label?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrowId = `cad-arr-${uid}`;
  // 0.8-mod 齿轮齿条：按余弦投影模拟圆柱面两侧变密的真实透视齿距
  const gearCount = 34;
  const focusTeeth = Array.from({ length: gearCount }, (_, i) => {
    const t = -1 + (2 * i) / (gearCount - 1);
    const x = 160 + Math.sin(t * (Math.PI / 2)) * 96;
    return Number(x.toFixed(1));
  });
  const irisTeeth = Array.from({ length: 30 }, (_, i) => {
    const t = -1 + (2 * i) / 29;
    const x = 160 + Math.sin(t * (Math.PI / 2)) * 87;
    return Number(x.toFixed(1));
  });

  const cleanFocal = focal.replace(/mm$/i, "").trim().slice(0, 7) || "35";
  const cleanAperture = aperture.trim().slice(0, 6) || "T1.5";
  const cleanLabel = label.trim().toUpperCase().slice(0, 12) || "OPTICAL";

  return (
    <svg
      viewBox="0 0 340 390"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <marker
          id={arrowId}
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

      {/* 顶部横向尺寸标注：Ø80 与 M77×0.75 */}
      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.6" opacity="0.72">
          {/* Ø80 */}
          <line x1="68" y1="22" x2="68" y2="74" />
          <line x1="252" y1="22" x2="252" y2="74" />
          <line
            x1="70"
            y1="28"
            x2="250"
            y2="28"
            markerStart={`url(#${arrowId})`}
            markerEnd={`url(#${arrowId})`}
          />
          <text
            x="160"
            y="23"
            textAnchor="middle"
            fill="currentColor"
            stroke="none"
            fontSize="8.5"
            fontFamily={CAD_MONO}
          >
            Ø80.0
          </text>

          {/* M77*0.75 */}
          <line x1="246" y1="45" x2="246" y2="74" />
          <line x1="158" y1="50" x2="244" y2="50" markerEnd={`url(#${arrowId})`} />
          <text
            x="202"
            y="45"
            textAnchor="middle"
            fill="currentColor"
            stroke="none"
            fontSize="7.5"
            fontFamily={CAD_MONO}
          >
            M77×0.75
          </text>
        </g>
      )}

      {/* 右侧纵向分段尺寸链：46.1 / 6.5 / 12.6 / 4.5 / 80.0 */}
      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.55" opacity="0.68">
          <line x1="252" y1="74" x2="314" y2="74" />
          <line x1="258" y1="186" x2="286" y2="186" />
          <line x1="258" y1="204" x2="286" y2="204" />
          <line x1="248" y1="238" x2="286" y2="238" />
          <line x1="248" y1="252" x2="286" y2="252" />
          <line x1="230" y1="282" x2="314" y2="282" />
          <line x1="212" y1="316" x2="294" y2="316" />

          {/* 分段线 */}
          <line x1="278" y1="76" x2="278" y2="184" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <line x1="278" y1="188" x2="278" y2="202" />
          <line x1="278" y1="206" x2="278" y2="236" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <line x1="278" y1="240" x2="278" y2="250" />
          <line x1="278" y1="254" x2="278" y2="280" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          {/* 总高 80 */}
          <line x1="306" y1="76" x2="306" y2="280" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          {/* 后组伸出 17.7 */}
          <line x1="288" y1="284" x2="288" y2="314" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />

          <g fill="currentColor" stroke="none" fontSize="7" fontFamily={CAD_MONO}>
            <text x="283" y="133" transform="rotate(90 283 133)" textAnchor="middle">46.1</text>
            <text x="283" y="196" transform="rotate(90 283 196)" textAnchor="middle">6.5</text>
            <text x="283" y="222" transform="rotate(90 283 222)" textAnchor="middle">12.6</text>
            <text x="283" y="267" transform="rotate(90 283 267)" textAnchor="middle">10.4</text>
            <text x="311" y="180" transform="rotate(90 311 180)" textAnchor="middle">80.0</text>
            <text x="293" y="300" transform="rotate(90 293 300)" textAnchor="middle">17.7</text>
          </g>

          {/* 左侧 68.0 标尺 */}
          <line x1="36" y1="102" x2="68" y2="102" />
          <line x1="36" y1="282" x2="90" y2="282" />
          <line x1="42" y1="104" x2="42" y2="280" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />
          <text x="37" y="192" transform="rotate(-90 37 192)" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7" fontFamily={CAD_MONO}>
            68.0
          </text>
        </g>
      )}

      {/* 镜头本体外轮廓与结构线 */}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 前镜筒主体 */}
        <path d="M 68 74 H 252 V 184 L 258 188 V 202 L 252 206 V 214 L 246 218 V 236 L 249 239 V 251 L 245 255 V 264 L 236 271 H 84 L 75 264 V 255 L 71 251 V 239 L 74 236 V 218 L 68 214 V 206 L 62 202 V 188 L 68 184 Z" strokeWidth="1.25" />

        {/* 前镜口倒角与滤镜槽线 */}
        <line x1="68" y1="84" x2="252" y2="84" strokeWidth="0.7" />
        <line x1="68" y1="90" x2="252" y2="90" strokeWidth="0.5" opacity="0.65" />
        <path d="M 240 74 L 252 84" strokeWidth="0.6" opacity="0.6" />

        {/* 镜筒雕刻铭文区 */}
        <text
          x="160"
          y="112"
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="7"
          letterSpacing="0.24em"
          fontFamily={CAD_MONO}
          opacity="0.72"
        >
          {cleanLabel}
        </text>
        <text
          x="160"
          y="134"
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="20"
          fontWeight="500"
          letterSpacing="0.06em"
          fontFamily={CAD_MONO}
        >
          {cleanFocal}
        </text>
        <text
          x="160"
          y="146"
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="7.5"
          letterSpacing="0.16em"
          fontFamily={CAD_MONO}
          opacity="0.75"
        >
          {cleanAperture}
        </text>

        {/* 梯形对焦刻度凹窗 */}
        <path d="M 104 154 H 216 L 226 172 H 94 Z" strokeWidth="0.8" />
        {/* 窗内距离刻线与基准三角 */}
        <g strokeWidth="0.6" opacity="0.82">
          {[112, 126, 140, 154, 168, 182, 196, 208].map((x, idx) => (
            <line key={x} x1={x} y1={172} x2={x} y2={idx % 2 === 0 ? 165 : 168} />
          ))}
          <polygon points="160,157 157,162 163,162" fill="currentColor" stroke="none" />
          <g fill="currentColor" stroke="none" fontSize="6" fontFamily={CAD_MONO} textAnchor="middle">
            <text x="112" y="163">0.5</text>
            <text x="140" y="163">1.0</text>
            <text x="168" y="163">3.0</text>
            <text x="196" y="163">∞</text>
          </g>
        </g>

        {/* 0.8-mod 对焦齿轮环 */}
        <line x1="62" y1="188" x2="258" y2="188" strokeWidth="0.9" />
        <line x1="62" y1="202" x2="258" y2="202" strokeWidth="0.9" />
        <g strokeWidth="0.65" opacity="0.85">
          {focusTeeth.map((x, idx) => (
            <line key={`f-${idx}`} x1={x} y1="188.5" x2={x} y2="201.5" />
          ))}
        </g>

        {/* 光圈 T 档刻度带 */}
        <line x1="74" y1="218" x2="246" y2="218" strokeWidth="0.7" />
        <line x1="74" y1="236" x2="246" y2="236" strokeWidth="0.7" />
        <g fill="currentColor" stroke="none" fontSize="6.5" fontFamily={CAD_MONO} textAnchor="middle" opacity="0.82">
          <text x="92" y="230">16</text>
          <text x="111" y="230">8</text>
          <text x="130" y="230">5.6</text>
          <text x="150" y="230">4</text>
          <text x="172" y="230">2.8</text>
          <text x="196" y="230">2</text>
          <text x="220" y="230">T</text>
        </g>
        <g strokeWidth="0.6" opacity="0.75">
          {[92, 111, 130, 150, 172, 196].map((x) => (
            <line key={`t-${x}`} x1={x} y1="218" x2={x} y2="222" />
          ))}
        </g>

        {/* 0.8-mod 光圈齿轮环 */}
        <line x1="71" y1="239" x2="249" y2="239" strokeWidth="0.85" />
        <line x1="71" y1="251" x2="249" y2="251" strokeWidth="0.85" />
        <g strokeWidth="0.6" opacity="0.85">
          {irisTeeth.map((x, idx) => (
            <line key={`i-${idx}`} x1={x} y1="239.5" x2={x} y2="250.5" />
          ))}
        </g>

        {/* 镜尾台阶与卡口法兰 */}
        <line x1="75" y1="264" x2="245" y2="264" strokeWidth="0.7" />
        <rect x="90" y="271" width="140" height="11" strokeWidth="1.0" />
        <rect x="98" y="282" width="124" height="22" strokeWidth="1.05" />
        {/* 卡口锁定钉细节 */}
        <line x1="118" y1="271" x2="118" y2="282" strokeWidth="0.6" opacity="0.65" />
        <line x1="202" y1="271" x2="202" y2="282" strokeWidth="0.6" opacity="0.65" />
        {/* 后镜组收窄护罩 */}
        <path d="M 98 304 L 116 318 H 204 L 222 304" strokeWidth="1.05" />
        <rect x="122" y="318" width="76" height="8" strokeWidth="0.95" />
      </g>

      {/* 底部横向直径尺寸链：Ø37.5 / Ø54.0 / Ø72.9 */}
      {showDimensions && (
        <g stroke="currentColor" strokeWidth="0.55" opacity="0.68">
          <line x1="122" y1="326" x2="122" y2="344" />
          <line x1="198" y1="326" x2="198" y2="344" />
          <line x1="124" y1="339" x2="196" y2="339" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />

          <line x1="98" y1="304" x2="98" y2="360" />
          <line x1="222" y1="304" x2="222" y2="360" />
          <line x1="100" y1="355" x2="220" y2="355" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />

          <line x1="75" y1="264" x2="75" y2="376" />
          <line x1="245" y1="264" x2="245" y2="376" />
          <line x1="77" y1="371" x2="243" y2="371" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`} />

          <g fill="currentColor" stroke="none" fontSize="7" fontFamily={CAD_MONO} textAnchor="middle">
            <text x="160" y="336">Ø37.5</text>
            <text x="160" y="352">Ø54.0</text>
            <text x="160" y="368">Ø72.9</text>
          </g>
        </g>
      )}
    </svg>
  );
}

/**
 * 2. 多片式镜头光学结构剖面蓝图（OpticalSectionBlueprint）
 * 经典双高斯 / Art 系列 11 片镜片剖面 + 45° ED 镜片剖面影线 + 中心光轴 + 光圈叶片 + 全画幅像面。
 */
export function OpticalSectionBlueprint({ className = "" }: { className?: string }) {
  const uid = useId();
  const hatchId = `ed-hatch-${uid}`;
  const arrId = `opt-arr-${uid}`;

  return (
    <svg
      viewBox="0 0 640 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <pattern id={hatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" strokeWidth="0.6" opacity="0.42" />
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

      {/* 光学中心轴线 */}
      <line
        x1="20"
        y1="130"
        x2="615"
        y2="130"
        stroke="currentColor"
        strokeWidth="0.65"
        strokeDasharray="14 4 2 4"
        opacity="0.55"
      />

      {/* 镜筒上下外廓剖面线 */}
      <g stroke="currentColor" strokeWidth="1" opacity="0.65">
        <path d="M 64 38 H 396 L 418 54 H 492 V 76 H 512" />
        <path d="M 64 222 H 396 L 418 206 H 492 V 184 H 512" />
        <line x1="64" y1="38" x2="64" y2="54" />
        <line x1="64" y1="222" x2="64" y2="206" />
        {/* 镜筒内壁阶梯 */}
        <path d="M 78 46 H 384 L 408 62 H 482" strokeWidth="0.6" opacity="0.55" />
        <path d="M 78 214 H 384 L 408 198 H 482" strokeWidth="0.6" opacity="0.55" />
      </g>

      {/* 入射与汇聚主光线 */}
      <g stroke="currentColor" strokeWidth="0.55" strokeDasharray="3 3" opacity="0.4">
        <polyline points="24,68 92,68 156,76 238,88 308,106 376,94 446,102 566,130" />
        <polyline points="24,192 92,192 156,184 238,172 308,154 376,166 446,158 566,130" />
      </g>

      {/* 光学镜片组（11 片精密剖面） */}
      <g stroke="currentColor" strokeWidth="1.1">
        {/* L1 大口径前组新月凸镜 */}
        <path d="M 88 52 Q 66 130 88 208 H 106 Q 88 130 106 52 Z" />
        {/* L2 负新月镜（ED 影线） */}
        <path d="M 122 58 Q 108 130 122 202 H 135 Q 146 130 135 58 Z" fill={`url(#${hatchId})`} />
        {/* L3 双凸镜 */}
        <path d="M 154 64 Q 140 130 154 196 H 174 Q 190 130 174 64 Z" />
        {/* L4+L5 胶合双合镜 */}
        <path d="M 198 70 Q 186 130 198 190 H 214 Q 204 130 214 70 Z" fill={`url(#${hatchId})`} />
        <path d="M 214 70 Q 204 130 214 190 H 236 Q 252 130 236 70 Z" />
        {/* L6 负弯月校正镜 */}
        <path d="M 258 78 Q 272 130 258 182 H 271 Q 282 130 271 78 Z" />

        {/* 中央光圈叶片（IRIS） */}
        <g strokeWidth="1.4">
          <line x1="308" y1="62" x2="308" y2="104" />
          <line x1="308" y1="156" x2="308" y2="198" />
          <line x1="303" y1="104" x2="313" y2="104" strokeWidth="1.1" />
          <line x1="303" y1="156" x2="313" y2="156" strokeWidth="1.1" />
        </g>

        {/* L7+L8 后组胶合双合镜 */}
        <path d="M 334 74 Q 320 130 334 186 H 352 Q 362 130 352 74 Z" />
        <path d="M 352 74 Q 362 130 352 186 H 366 Q 354 130 366 74 Z" fill={`url(#${hatchId})`} />
        {/* L9 双凸非球面 */}
        <path d="M 386 70 Q 370 130 386 190 H 408 Q 422 130 408 70 Z" />
        {/* L10 后组凹面镜 */}
        <path d="M 432 76 Q 442 130 432 184 H 445 Q 438 130 445 76 Z" fill={`url(#${hatchId})`} />
        {/* L11 靠近卡口平凸场曲校正镜 */}
        <path d="M 460 80 Q 450 130 460 180 H 474 V 80 Z" />
      </g>

      {/* 全画幅 CMOS 像面（36×24mm） */}
      <g stroke="currentColor">
        <line x1="566" y1="84" x2="566" y2="176" strokeWidth="1.8" />
        <line x1="572" y1="92" x2="572" y2="168" strokeWidth="0.6" opacity="0.55" />
        <text x="582" y="108" fill="currentColor" stroke="none" fontSize="7.5" fontFamily={CAD_MONO} opacity="0.72">
          IMAGE PLANE
        </text>
        <text x="582" y="120" fill="currentColor" stroke="none" fontSize="7" fontFamily={CAD_MONO} opacity="0.55">
          36×24MM
        </text>
      </g>

      {/* 底部工程标尺 */}
      <g stroke="currentColor" strokeWidth="0.55" opacity="0.65">
        <line x1="64" y1="226" x2="64" y2="248" />
        <line x1="492" y1="210" x2="492" y2="248" />
        <line x1="566" y1="180" x2="566" y2="248" />

        <line x1="66" y1="242" x2="490" y2="242" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />
        <line x1="494" y1="242" x2="564" y2="242" markerStart={`url(#${arrId})`} markerEnd={`url(#${arrId})`} />

        <text x="278" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.5" fontFamily={CAD_MONO}>
          11 ELEMENTS IN 9 GROUPS
        </text>
        <text x="529" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7" fontFamily={CAD_MONO}>
          FFD 18.0
        </text>
        <text x="308" y="28" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7" fontFamily={CAD_MONO}>
          IRIS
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

      {/* 机身外框与顶部结构 */}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶盖军舰部 / 热靴 / 拨盘 */}
        <rect x="64" y="54" width="32" height="10" rx="1.5" strokeWidth="0.9" />
        <rect x="104" y="56" width="22" height="8" rx="1" strokeWidth="0.8" />
        <rect x="156" y="48" width="48" height="16" rx="2" strokeWidth="1" />
        <rect x="166" y="53" width="28" height="6" strokeWidth="0.65" opacity="0.7" />
        <rect x="242" y="55" width="26" height="9" rx="1" strokeWidth="0.9" />
        <rect x="278" y="57" width="18" height="7" rx="1" strokeWidth="0.8" />

        {/* 主机身矩形（微圆角） */}
        <rect x="48" y="64" width="264" height="144" rx="10" strokeWidth="1.25" />
        {/* 顶盖分模线 */}
        <line x1="48" y1="88" x2="312" y2="88" strokeWidth="0.6" opacity="0.55" />
        {/* 手柄轮廓线 */}
        <path d="M 96 88 V 208" strokeWidth="0.7" opacity="0.55" />
        <rect x="60" y="96" width="24" height="102" rx="4" strokeWidth="0.6" strokeDasharray="2 2" opacity="0.45" />
        {/* 旁轴取景窗 / 对焦辅助灯 */}
        <rect x="266" y="70" width="24" height="12" rx="2" strokeWidth="0.8" />
        <circle cx="114" cy="104" r="4" strokeWidth="0.75" />

        {/* 镜头卡口同心圆 + 三爪 + 中心轴 */}
        <line x1="120" y1="142" x2="264" y2="142" strokeWidth="0.55" strokeDasharray="8 3 2 3" opacity="0.45" />
        <line x1="192" y1="74" x2="192" y2="210" strokeWidth="0.55" strokeDasharray="8 3 2 3" opacity="0.45" />
        <circle cx="192" cy="142" r="56" strokeWidth="1.2" />
        <circle cx="192" cy="142" r="49" strokeWidth="0.7" opacity="0.7" />
        <circle cx="192" cy="142" r="42" strokeWidth="0.85" />
        {/* 36×24 全画幅 CMOS 框 */}
        <rect x="165" y="124" width="54" height="36" strokeWidth="0.8" opacity="0.75" />
        <line x1="165" y1="124" x2="219" y2="160" strokeWidth="0.45" opacity="0.35" />
        <line x1="219" y1="124" x2="165" y2="160" strokeWidth="0.45" opacity="0.35" />
        {/* 卡口定位红点 */}
        <circle cx="192" cy="90" r="2.2" fill="currentColor" stroke="none" opacity="0.8" />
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
