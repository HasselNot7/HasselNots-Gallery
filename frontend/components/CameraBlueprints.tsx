import { useId } from "react";
import { CameraBodyBlueprint } from "@/components/OpticalBlueprints";

const CAD_MONO = "'JetBrains Mono', ui-monospace, monospace";

function CadArrowDef({ id }: { id: string }) {
  return (
    <marker
      id={id}
      viewBox="0 0 8 6"
      refX="7"
      refY="3"
      markerWidth="5"
      markerHeight="3.8"
      orient="auto-start-reverse"
    >
      <path d="M 0.5 1 L 7 3 L 0.5 5" fill="none" stroke="currentColor" strokeWidth="0.9" />
    </marker>
  );
}

/**
 * 真实比例金属卡口复用件：
 * 包含外装饰环、不锈钢法兰盘、内口径倒角、4/6 颗沉头螺钉、卡口电子触点弧线、定位点与精确画幅 CMOS 线框。
 */
function MountFlangeDetails({
  cx,
  cy,
  outerR,
  innerR,
  screwCount = 6,
  screwAngles,
  contactsPosition = "bottom",
  sensorW = 58,
  sensorH = 38.7,
  mountLabel = "",
  alignAngleDeg = -90,
  showOuterAccentRing = false,
  alignAccentEmber = false,
}: {
  cx: number;
  cy: number;
  outerR: number;
  innerR: number;
  screwCount?: number;
  screwAngles?: number[];
  contactsPosition?: "bottom" | "top" | "none";
  sensorW?: number;
  sensorH?: number;
  mountLabel?: string;
  alignAngleDeg?: number;
  showOuterAccentRing?: boolean;
  alignAccentEmber?: boolean;
}) {
  const screwR = (outerR + innerR) / 2;
  const angles =
    screwAngles ??
    Array.from({ length: screwCount }, (_, i) => (i * 360) / screwCount + (screwCount === 4 ? 45 : 30));

  const screws = angles.map((deg) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: Number((cx + Math.cos(rad) * screwR).toFixed(1)),
      y: Number((cy + Math.sin(rad) * screwR).toFixed(1)),
    };
  });

  const pinAngles = [-42, -33, -24, -15, -6, 3, 12, 21, 30, 39];
  const pinR = innerR - 4.4;
  const alignRad = (alignAngleDeg * Math.PI) / 180;
  const alignX = Number((cx + Math.cos(alignRad) * (outerR - 4.5)).toFixed(1));
  const alignY = Number((cy + Math.sin(alignRad) * (outerR - 4.5)).toFixed(1));

  return (
    <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {/* 细微中心光轴基准十字 */}
      <line
        x1={cx - outerR - 8}
        y1={cy}
        x2={cx + outerR + 8}
        y2={cy}
        strokeWidth="0.42"
        strokeDasharray="6 3 1.2 3"
        opacity="0.34"
      />
      <line
        x1={cx}
        y1={cy - outerR - 8}
        x2={cx}
        y2={cy + outerR + 8}
        strokeWidth="0.42"
        strokeDasharray="6 3 1.2 3"
        opacity="0.34"
      />

      {/* 卡口外装饰圈（如 Sony 橙金环 / 金属阶梯外沿） */}
      {showOuterAccentRing && <circle cx={cx} cy={cy} r={outerR + 3.2} strokeWidth="0.7" opacity="0.6" />}
      <circle cx={cx} cy={cy} r={outerR} strokeWidth="1.3" />
      <circle cx={cx} cy={cy} r={outerR - 2.8} strokeWidth="0.5" opacity="0.5" />
      <circle cx={cx} cy={cy} r={innerR} strokeWidth="0.95" />
      {/* 暗箱内壁阶梯线 */}
      <circle cx={cx} cy={cy} r={innerR - 2.6} strokeWidth="0.45" opacity="0.42" />

      {/* 卡口定位点 */}
      <circle
        cx={alignX}
        cy={alignY}
        r="2.1"
        fill={alignAccentEmber ? "#d3542e" : "currentColor"}
        stroke="none"
        opacity={alignAccentEmber ? 0.9 : 0.85}
      />

      {/* 卡口法兰螺钉 */}
      <g strokeWidth="0.55" opacity="0.74">
        {screws.map((s, idx) => (
          <g key={idx}>
            <circle cx={s.x} cy={s.y} r="2.2" />
            <line x1={s.x - 1.1} y1={s.y} x2={s.x + 1.1} y2={s.y} />
            <line x1={s.x} y1={s.y - 1.1} x2={s.x} y2={s.y + 1.1} />
          </g>
        ))}
      </g>

      {/* 电子触点弧线 */}
      {contactsPosition !== "none" && (
        <g strokeWidth="0.55" opacity="0.82">
          {pinAngles.map((deg, idx) => {
            const baseDeg = contactsPosition === "top" ? -90 : 90;
            const rad = ((baseDeg + deg) * Math.PI) / 180;
            const x = Number((cx + Math.cos(rad) * pinR).toFixed(1));
            const y = Number((cy + Math.sin(rad) * pinR).toFixed(1));
            return <circle key={idx} cx={x} cy={y} r="1.15" fill="currentColor" stroke="none" />;
          })}
        </g>
      )}

      {/* 传感器画幅线框 */}
      <rect
        x={cx - sensorW / 2}
        y={cy - sensorH / 2}
        width={sensorW}
        height={sensorH}
        rx="1.5"
        strokeWidth="0.95"
        opacity="0.86"
      />
      <rect
        x={cx - sensorW / 2 + 2.6}
        y={cy - sensorH / 2 + 2.6}
        width={sensorW - 5.2}
        height={sensorH - 5.2}
        strokeWidth="0.45"
        opacity="0.45"
      />
      <line
        x1={cx - sensorW / 2}
        y1={cy - sensorH / 2}
        x2={cx + sensorW / 2}
        y2={cy + sensorH / 2}
        strokeWidth="0.38"
        opacity="0.28"
      />
      <line
        x1={cx + sensorW / 2}
        y1={cy - sensorH / 2}
        x2={cx - sensorW / 2}
        y2={cy + sensorH / 2}
        strokeWidth="0.38"
        opacity="0.28"
      />

      {mountLabel && (
        <text
          x={cx}
          y={cy - outerR + 10}
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="5.4"
          letterSpacing="0.06em"
          fontFamily={CAD_MONO}
          opacity="0.72"
        >
          {mountLabel}
        </text>
      )}
    </g>
  );
}

/** 顶部总宽与右侧总高 CAD 尺寸链 */
function BodyDimensions({
  arrowId,
  x1,
  x2,
  yTop,
  yBottom,
  widthMm,
  heightMm,
}: {
  arrowId: string;
  x1: number;
  x2: number;
  yTop: number;
  yBottom: number;
  widthMm: string;
  heightMm: string;
}) {
  const midX = (x1 + x2) / 2;
  const midY = (yTop + yBottom) / 2;
  return (
    <g stroke="currentColor" strokeWidth="0.55" opacity="0.65">
      <line x1={x1} y1="14" x2={x1} y2={yTop} />
      <line x1={x2} y1="14" x2={x2} y2={yTop} />
      <line
        x1={x1 + 1.5}
        y1="20"
        x2={x2 - 1.5}
        y2="20"
        markerStart={`url(#${arrowId})`}
        markerEnd={`url(#${arrowId})`}
      />
      <text x={midX} y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
        {widthMm}
      </text>

      <line x1={x2} y1={yTop} x2={x2 + 22} y2={yTop} />
      <line x1={x2} y1={yBottom} x2={x2 + 22} y2={yBottom} />
      <line
        x1={x2 + 16}
        y1={yTop + 1.5}
        x2={x2 + 16}
        y2={yBottom - 1.5}
        markerStart={`url(#${arrowId})`}
        markerEnd={`url(#${arrowId})`}
      />
      <text
        x={x2 + 21.5}
        y={midY}
        transform={`rotate(90 ${x2 + 21.5} ${midY})`}
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
        fontSize="7.2"
        fontFamily={CAD_MONO}
      >
        {heightMm}
      </text>
    </g>
  );
}

/** 通用横向滚花拨盘 */
function KnurledDial({ x, y, w, h, ribs = 9 }: { x: number; y: number; w: number; h: number; ribs?: number }) {
  const step = w / (ribs + 1);
  return (
    <g stroke="currentColor" strokeLinecap="round">
      <rect x={x} y={y} width={w} height={h} rx="1.2" strokeWidth="0.95" />
      <g strokeWidth="0.45" opacity="0.72">
        {Array.from({ length: ribs }, (_, i) => {
          const rx = Number((x + (i + 1) * step).toFixed(1));
          return <line key={i} x1={rx} y1={y + 1} x2={rx} y2={y + h - 1} />;
        })}
      </g>
    </g>
  );
}

/**
 * 1. Sony 紧凑平顶微单正视工程蓝图（α7C II / α6700 / ZV-E1）
 * 1:1 复刻真实照片 a7c2.webp / a6700.webp：
 * 超大 E 卡口占机身高度 86%（顶缘紧贴顶盖、底缘紧贴底板）、左握把阶梯肩线 + 指槽凹线 + 前滚轮、
 * α7C II 外露顶置模式拨盘、α6700 无外露模式盘且仅右上 α、ZV-E1 顶置三胶囊定向麦。
 */
export function SonyCompactBodyBlueprint({
  variant = "a7c2",
  badge,
  showDimensions = false,
  className = "",
}: {
  variant?: "a7c2" | "a6700" | "zve1";
  badge?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `scb-${uid}`;
  const isFF = variant === "a7c2" || variant === "zve1";
  const isZv = variant === "zve1";
  const subBadge = (badge || (isZv ? "ZV-E1" : variant === "a7c2" ? "7C" : "6700")).toUpperCase();

  const bx = isZv ? 49 : 46;
  const bw = isZv ? 262 : 268;
  const by = 58;
  const bh = isZv ? 156 : variant === "a7c2" ? 154 : 152;
  const br = bx + bw;
  const bb = by + bh;
  const mountCx = 198;
  const mountCy = by + bh / 2 + 1;
  const mountR = isFF ? 65 : 63;

  return (
    <svg viewBox="0 0 360 258" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions
          arrowId={arrId}
          x1={bx}
          x2={br}
          yTop={by}
          yBottom={bb}
          widthMm={isZv ? "121.0" : variant === "a7c2" ? "124.0" : "122.0"}
          heightMm={isZv ? "71.9" : variant === "a7c2" ? "71.1" : "69.0"}
        />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 左肩倾斜快门座 + 电源拨杆 + 模式转盘（α7C II 外露 / ZV-E1 三胶囊麦） */}
        <path d={`M ${bx + 12} ${by + 2} L ${bx + 20} ${by - 6} H ${bx + 52} L ${bx + 59} ${by}`} strokeWidth="1.0" />
        <ellipse cx={bx + 36} cy={by - 6.5} rx="12" ry="2.8" strokeWidth="1.0" />
        <ellipse cx={bx + 36} cy={by - 7.5} rx="7" ry="1.6" strokeWidth="0.6" opacity="0.7" />
        {variant === "a7c2" && <KnurledDial x={bx + 59} y={by - 10} w={39} h={10} ribs={12} />}
        {isZv && (
          <g>
            <rect x="160" y={by - 7} width="62" height="7" rx="3" strokeWidth="1.0" />
            <g strokeWidth="0.45" opacity="0.65">
              {[168, 174, 180, 186, 192, 198, 204, 210, 215].map((x) => (
                <line key={x} x1={x} y1={by - 5.5} x2={x} y2={by - 1.5} />
              ))}
            </g>
          </g>
        )}

        {/* 左右金属背带耳环 */}
        <path d={`M ${bx} 82 H ${bx - 6} C ${bx - 10} 82, ${bx - 10} 92, ${bx - 6} 92 H ${bx}`} strokeWidth="0.9" />
        <circle cx={bx - 5.5} cy="87" r="2" strokeWidth="0.6" />
        <path d={`M ${br} 70 H ${br + 6} C ${br + 10} 70, ${br + 10} 80, ${br + 6} 80 H ${br}`} strokeWidth="0.9" />
        <circle cx={br + 5.5} cy="75" r="2" strokeWidth="0.6" />

        {/* 主机身外轮廓（左肩略低阶梯 + 底部握把弧线） */}
        <path
          d={`M ${bx + 7} ${by + 2} H ${bx + 62} L ${bx + 68} ${by} H ${br - 6} C ${br - 2} ${by}, ${br} ${by + 2.5}, ${br} ${by + 6} V ${bb - 7} C ${br} ${bb - 2.5}, ${br - 3} ${bb}, ${br - 8} ${bb} H ${bx + 68} C ${bx + 62} ${bb + 1.5}, ${bx + 18} ${bb + 1.5}, ${bx + 8} ${bb} C ${bx + 3} ${bb - 1}, ${bx} ${bb - 4}, ${bx} ${bb - 9} V ${by + 9} C ${bx} ${by + 4.5}, ${bx + 3} ${by + 2}, ${bx + 7} ${by + 2} Z`}
          strokeWidth="1.35"
        />

        {/* 左侧立体握把分模线 + 前拨轮凹槽 + 顶部指槽横线 */}
        <path d={`M ${bx + 68} ${by} V ${bb}`} strokeWidth="0.9" />
        <path d={`M ${bx} ${by + 16} H ${bx + 68}`} strokeWidth="0.65" opacity="0.65" />
        {!isZv && (
          <>
            <KnurledDial x={bx + 16} y={by + 13} w={36} h={7.5} ribs={11} />
            <path d={`M ${bx + 2} ${by + 27} C ${bx + 22} ${by + 29}, ${bx + 48} ${by + 29}, ${bx + 68} ${by + 26}`} strokeWidth="0.7" opacity="0.6" />
          </>
        )}

        {/* AF 辅助灯 & 7:30 泪滴形镜头释放键 */}
        <circle cx={bx + 78} cy={by + 27} r="2.8" strokeWidth="0.8" />
        <path
          d={`M ${mountCx - 58} ${mountCy + 28} C ${mountCx - 66} ${mountCy + 34}, ${mountCx - 64} ${mountCy + 46}, ${mountCx - 54} ${mountCy + 49} L ${mountCx - 45} ${mountCy + 42}`}
          strokeWidth="1.0"
        />

        {/* SONY & 型号铭文（严格对应实拍位置） */}
        <text x={bx + 76} y={by + 15} fill="currentColor" stroke="none" fontSize="10" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          SONY
        </text>
        {isZv ? (
          <text x={br - 26} y={by + 18} textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontWeight="600" letterSpacing="0.06em" fontFamily={CAD_MONO}>
            {subBadge}
          </text>
        ) : (
          <>
            <text x={br - 26} y={by + 17} textAnchor="middle" fill="currentColor" stroke="none" fontSize="15" fontFamily={CAD_MONO}>
              α
            </text>
            {variant === "a7c2" && (
              <>
                <line x1={br - 38} y1={by + 21} x2={br - 14} y2={by + 21} strokeWidth="0.45" opacity="0.55" />
                <text x={br - 26} y={by + 31} textAnchor="middle" fill="currentColor" stroke="none" fontSize="8.5" fontWeight="600" fontFamily={CAD_MONO}>
                  {subBadge}
                </text>
              </>
            )}
          </>
        )}

        {/* 占机身高度 86% 的超大 E 卡口 */}
        <MountFlangeDetails
          cx={mountCx}
          cy={mountCy}
          outerR={mountR}
          innerR={mountR - 14}
          screwCount={6}
          contactsPosition="bottom"
          sensorW={isFF ? 62 : 42}
          sensorH={isFF ? 41.3 : 28}
          mountLabel="E-mount"
          alignAngleDeg={-48}
          showOuterAccentRing={isFF}
        />
      </g>

      <text x="180" y="240" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        SONY {isZv ? subBadge : `α${subBadge}`} · {isFF ? "36×24MM FF" : "23.5×15.6MM APS-C"}
      </text>
    </svg>
  );
}

/**
 * 2. Sony 专业军舰部微单正视工程蓝图（α7R IV / α7R V / α7 IV / α1）
 * 1:1 复刻真实照片 a7r5.webp：
 * 高耸梯形 EVF 军舰部及其向下包裹卡口的裙边、左肩倾斜快门台与高耸滚花模式转盘、
 * 深邃立体握把（含中段红外窗）、占主体高 84% 的大 E 卡口与右上 α / 7R 标志。
 */
export function SonyAlphaPrismBlueprint({
  badge = "7R V",
  showDimensions = false,
  className = "",
}: {
  badge?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `sap-${uid}`;
  const cleanBadge = badge.trim().toUpperCase().slice(0, 8) || "7R V";
  const shortFront = cleanBadge.startsWith("7R") ? "7R" : cleanBadge.slice(0, 4);

  return (
    <svg viewBox="0 0 360 264" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={52} x2={308} yTop={36} yBottom={224} widthMm="131.3" heightMm="96.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 梯形 EVF 军舰部（底部裙边自然过渡至卡口上方） */}
        <path d="M 142 78 L 154 44 H 228 L 240 78" strokeWidth="1.35" />
        <path d="M 164 44 L 167 36 H 215 L 218 44" strokeWidth="1.0" />
        <line x1="147" y1="71" x2="235" y2="71" strokeWidth="0.6" opacity="0.58" />
        {/* 军舰部下裙边斜线 */}
        <path d="M 142 78 L 136 92 M 240 78 L 246 92" strokeWidth="0.8" opacity="0.68" />
        <text x="191" y="62" textAnchor="middle" fill="currentColor" stroke="none" fontSize="11" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          SONY
        </text>

        {/* 左肩滚花小拨盘 + 倾斜快门座 + 高耸大模式转盘 */}
        <KnurledDial x={58} y={69} w={20} h={6} ribs={6} />
        <path d="M 76 76 L 82 67 H 105 L 111 76" strokeWidth="1.0" />
        <ellipse cx="93.5" cy="67" rx="11" ry="2.7" strokeWidth="1.0" />
        <KnurledDial x={112} y={58} w={36} h={16} ribs={12} />
        <line x1="112" y1="68" x2="148" y2="68" strokeWidth="0.55" opacity="0.62" />

        {/* 左右金属背带三角扣 */}
        <path d="M 52 84 L 44 88 L 44 95 L 52 98" strokeWidth="0.9" />
        <path d="M 308 84 L 316 88 L 316 95 L 308 98" strokeWidth="0.9" />

        {/* 主机身外轮廓（256 × 148，总高 188） */}
        <path
          d="M 60 78 H 300 C 305 78, 308 81, 308 87 V 213 C 308 220, 303 224, 296 224 H 64 C 57 224, 52 220, 52 213 V 87 C 52 81, 55 78, 60 78 Z"
          strokeWidth="1.35"
        />

        {/* 深邃立体握把 + 嵌入式前滚轮 + 指槽线 + 红外窗 */}
        <path d="M 118 78 V 224" strokeWidth="0.95" />
        <KnurledDial x={70} y={84} w={34} h={7.5} ribs={10} />
        <path d="M 54 98 C 72 101, 98 101, 118 97" strokeWidth="0.7" opacity="0.6" />
        <rect x="82" y="114" width="6.5" height="16" rx="3.2" strokeWidth="0.85" />

        {/* AF 辅助灯 & 7:30 泪滴释放键 */}
        <circle cx="131" cy="88" r="3.4" strokeWidth="0.85" />
        <circle cx="131" cy="88" r="1.4" strokeWidth="0.5" opacity="0.7" />
        <path d="M 134 182 C 126 188, 128 199, 138 202 L 147 195" strokeWidth="1.0" />

        {/* 右上标志性 α / 7R */}
        <text x="279" y="103" textAnchor="middle" fill="currentColor" stroke="none" fontSize="15.5" fontFamily={CAD_MONO}>
          α
        </text>
        <line x1="266" y1="108" x2="292" y2="108" strokeWidth="0.45" opacity="0.55" />
        <text x="279" y="120" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.5" fontWeight="600" letterSpacing="0.06em" fontFamily={CAD_MONO}>
          {shortFront}
        </text>

        {/* 占主体高 85% 的大口径 E 卡口 + 全画幅 CMOS */}
        <MountFlangeDetails
          cx={191}
          cy={154}
          outerR={63}
          innerR={49}
          screwCount={6}
          contactsPosition="bottom"
          sensorW={60}
          sensorH={40}
          mountLabel="E-mount"
          alignAngleDeg={-48}
          showOuterAccentRing
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        SONY α{cleanBadge} · 36×24MM FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 3. Fujifilm GFX100S II 中画幅微单正视工程蓝图
 * 1:1 复刻真实照片 gfx1002.jpg：
 * 斜切左肩快门台、顶盖水平阶梯缝、占主体高 90% 且向上嵌入军舰部的超大 G 卡口与 44×33mm 传感器、
 * 右肩单大模式拨盘与右上圆环 AF 辅助灯、左圆 Fn 键 + 7:30 释放键。
 */
export function FujiGfxBodyBlueprint({
  model = "GFX100S II",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `gfx-${uid}`;
  const cleanModel = model.replace(/^fujifilm\s+/i, "").trim().toUpperCase().slice(0, 14) || "GFX100S II";

  return (
    <svg viewBox="0 0 360 264" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={47} x2={313} yTop={38} yBottom={222} widthMm="150.0" heightMm="104.2" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 宽肩梯形军舰部 */}
        <path d="M 140 72 L 158 42 H 228 L 246 72" strokeWidth="1.35" />
        <path d="M 170 42 L 174 38 H 212 L 216 42" strokeWidth="0.9" />
        <text x="193" y="61" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.5" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          FUJIFILM
        </text>

        {/* 斜切左肩 + 倾斜圆快门 + 右肩单模式大拨盘 */}
        <path d="M 52 84 L 66 61 H 116 L 122 72" strokeWidth="1.2" />
        <ellipse cx="90" cy="64" rx="14" ry="4.2" strokeWidth="1.0" />
        <circle cx="90" cy="64" r="5.5" strokeWidth="0.75" />
        <KnurledDial x={256} y={55} w={42} h={10} ribs={13} />
        <line x1="258" y1="65" x2="296" y2="65" strokeWidth="0.85" />

        {/* 左右圆环背带耳 */}
        <circle cx="42" cy="76" r="5" strokeWidth="0.9" />
        <circle cx="42" cy="76" r="2.2" strokeWidth="0.55" />
        <circle cx="318" cy="76" r="5" strokeWidth="0.9" />
        <circle cx="318" cy="76" r="2.2" strokeWidth="0.55" />

        {/* 中画幅敦实机身外廓（266 × 150，总高 184） */}
        <path
          d="M 52 84 V 214 C 52 219, 56 222, 62 222 H 303 C 309 222, 313 218, 313 212 V 76 C 313 70, 309 66, 302 66 H 246"
          strokeWidth="1.35"
        />
        <line x1="122" y1="72" x2="140" y2="72" strokeWidth="1.2" />
        {/* 标志性上沿水平分模阶梯缝 + 嵌入式前滚轮 */}
        <line x1="52" y1="92" x2="136" y2="92" strokeWidth="0.7" opacity="0.65" />
        <line x1="254" y1="92" x2="313" y2="92" strokeWidth="0.7" opacity="0.65" />
        <KnurledDial x={66} y={85} w={34} h={6} ribs={10} />
        <path d="M 116 92 V 222" strokeWidth="0.65" opacity="0.45" />

        {/* 左侧圆 Fn 键 + 7:30 泪滴释放键 + 右上圆环 AF 辅助灯 */}
        <circle cx="122" cy="142" r="6.8" strokeWidth="1.0" />
        <path d="M 134 185 C 124 191, 126 203, 136 206 L 146 198" strokeWidth="1.0" />
        <circle cx="288" cy="80" r="5.4" strokeWidth="0.95" />
        <circle cx="288" cy="80" r="2.6" strokeWidth="0.65" opacity="0.75" />

        {/* 占主体高 92% 且向上顶进军舰部的超大 G 卡口 + 44×33mm 中画幅传感器 */}
        <MountFlangeDetails
          cx={196}
          cy={148}
          outerR={70}
          innerR={56}
          screwCount={6}
          screwAngles={[0, 60, 120, 180, 240, 300]}
          contactsPosition="bottom"
          sensorW={68}
          sensorH={51}
          alignAngleDeg={-150}
          alignAccentEmber
          showOuterAccentRing
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        FUJIFILM {cleanModel} · 44×33MM MEDIUM FORMAT
      </text>
    </svg>
  );
}

/**
 * 4. Panasonic LUMIX S1R II / S5 II 全画幅 L 卡口工程蓝图
 * 1:1 复刻真实照片 S1R2.png：
 * 硬朗折面 LUMIX 军舰部、左右双菱格大转盘（右盘底带标志性红圈）、左握把斜置大快门、
 * 占主体高 86% 的 L 卡口（顶部触点 + 4 错位螺钉 + 7:30 红点）、左下双圆键、右下大红 REC 键。
 */
export function LumixSBodyBlueprint({
  badge = "S1R II",
  showRecButton = true,
  showDimensions = false,
  className = "",
}: {
  badge?: string;
  showRecButton?: boolean;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `lmx-${uid}`;
  const cleanBadge = badge.trim().toUpperCase().slice(0, 8) || "S1R II";

  return (
    <svg viewBox="0 0 360 264" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={55} x2={305} yTop={34} yBottom={224} widthMm="134.3" heightMm="102.3" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 硬朗折面 LUMIX 军舰部 */}
        <path d="M 146 76 L 160 40 H 222 L 236 76" strokeWidth="1.35" />
        <path d="M 168 40 L 172 34 H 210 L 214 40" strokeWidth="0.95" />
        <line x1="152" y1="68" x2="230" y2="68" strokeWidth="0.6" opacity="0.58" />
        <path d="M 146 76 L 138 92 M 236 76 L 244 92" strokeWidth="0.75" opacity="0.6" />
        <text x="191" y="60" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.8" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          LUMIX
        </text>

        {/* 左肩倾斜圆快门 + 左侧滚花大模式盘 */}
        <path d="M 60 76 L 68 66 H 104 L 111 76" strokeWidth="1.1" />
        <ellipse cx="86" cy="67" rx="13" ry="4" strokeWidth="1.0" />
        <ellipse cx="86" cy="66" rx="8.5" ry="2.5" strokeWidth="0.7" opacity="0.72" />
        <KnurledDial x={112} y={55} w={36} h={14} ribs={12} />
        <rect x="125" y="51" width="10" height="4" strokeWidth="0.75" />

        {/* 右肩驱动大转盘（底部红环 + 顶锁钮） */}
        <KnurledDial x={238} y={55} w={42} h={11} ribs={13} />
        <rect x="253" y="51" width="12" height="4" strokeWidth="0.75" />
        <rect x="240" y="66" width="38" height="4.5" stroke="#d3542e" strokeWidth="1.2" opacity="0.88" />

        {/* 主机身（宽 250 × 主体高 148，总高 190） */}
        <path
          d="M 62 76 H 298 C 302 76, 305 79, 305 84 V 214 C 305 220, 300 224, 294 224 H 66 C 60 224, 55 220, 55 214 V 84 C 55 79, 58 76, 62 76 Z"
          strokeWidth="1.35"
        />
        {/* 立体握把分界 + 顶部过渡折面 */}
        <path d="M 114 76 V 224" strokeWidth="0.9" />
        <path d="M 56 96 C 72 99, 98 99, 114 95" strokeWidth="0.65" opacity="0.55" />

        {/* 卡口左侧双圆键（Fn 键 + 大释放键） */}
        <circle cx="123" cy="129" r="6.8" strokeWidth="1.0" />
        <circle cx="129" cy="186" r="8.2" strokeWidth="1.0" />

        {/* 右上 S1R II 徽标 + 指示灯 + 右下大圆红 REC 键 */}
        <circle cx="281" cy="86" r="2.4" strokeWidth="0.7" />
        <rect x="260" y="96" width="36" height="12" rx="1.5" strokeWidth="0.65" opacity="0.75" />
        <text x="278" y="104.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.6" fontWeight="600" fontFamily={CAD_MONO}>
          {cleanBadge}
        </text>
        {showRecButton && (
          <g>
            <circle cx="282" cy="193" r="10.2" strokeWidth="1.05" />
            <circle cx="282" cy="193" r="6.6" stroke="#d3542e" strokeWidth="1.15" opacity="0.9" />
          </g>
        )}

        {/* 占主体高 86% 的 L 卡口（顶部触点 + 4 错位螺钉 + 7:30 红点） */}
        <MountFlangeDetails
          cx={191}
          cy={153}
          outerR={63}
          innerR={50}
          screwAngles={[-132, -62, 52, 168]}
          contactsPosition="top"
          sensorW={60}
          sensorH={40}
          alignAngleDeg={136}
          alignAccentEmber
          showOuterAccentRing
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        LUMIX {cleanBadge} · L-MOUNT FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 5. Fujifilm X-E4 极简平板旁轴微单正视工程蓝图
 * 1:1 复刻真实 X-E4（121.3 × 72.9mm）：
 * 零凸起极简直角扁平前脸、顶/底金属双分模线、占机身高度 82% 且微偏右的超大 X 卡口、
 * 左顶曝光补偿盘 + 螺纹快门 + 大快门速度盘、左前嵌入式小竖滚轮、AF 灯、左上 X-E4 与右上 FUJIFILM。
 */
export function FujiRangefinderBlueprint({
  model = "X-E4",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `fxe-${uid}`;
  const cleanModel = model.replace(/^fujifilm\s+/i, "").trim().toUpperCase().slice(0, 10) || "X-E4";

  return (
    <svg viewBox="0 0 360 258" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={52} x2={308} yTop={58} yBottom={212} widthMm="121.3" heightMm="72.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶盖三件套（面对机身左侧 = 拍摄者右手）：曝光补偿拨盘 + 螺纹快门开关 + 大快门速度盘 + 热靴 */}
        <KnurledDial x={64} y={48} w={22} h={10} ribs={8} />
        <rect x="92" y="51" width="14" height="7" rx="1" strokeWidth="0.95" />
        <line x1="99" y1="45" x2="99" y2="51" strokeWidth="1.25" />
        <KnurledDial x={112} y={46} w={36} h={12} ribs={12} />
        <rect x="176" y="53" width="42" height="5" strokeWidth="0.9" />

        {/* 左右极简穿孔式背带耳 */}
        <rect x="49" y="76" width="3" height="12" rx="1" strokeWidth="0.8" />
        <rect x="308" y="76" width="3" height="12" rx="1" strokeWidth="0.8" />

        {/* 极简直角平板机身（256 × 154，零凸起握把） */}
        <rect x="52" y="58" width="256" height="154" rx="4.5" strokeWidth="1.35" />
        {/* 顶金属盖与饰皮分模线（X 卡口直接穿过此线） + 底盖分模线 */}
        <line x1="52" y1="88" x2="146" y2="88" strokeWidth="0.85" />
        <line x1="252" y1="88" x2="308" y2="88" strokeWidth="0.85" />
        <line x1="52" y1="202" x2="308" y2="202" strokeWidth="0.65" opacity="0.62" />

        {/* 左前嵌入式小滚轮 + 右上 AF 辅助灯 + 8 点钟镜头释放圆钮 */}
        <KnurledDial x={66} y={96} w={22} h={5.5} ribs={7} />
        <circle cx="284" cy="99" r="3.2" strokeWidth="0.85" />
        <circle cx="122" cy="166" r="5.5" strokeWidth="0.95" />

        {/* 顶部金属盖铭文：左上 X-E4，右上 FUJIFILM */}
        <text x="68" y="77" fill="currentColor" stroke="none" fontSize="8" letterSpacing="0.14em" fontFamily={CAD_MONO} opacity="0.85">
          {cleanModel}
        </text>
        <text x="294" y="77" textAnchor="end" fill="currentColor" stroke="none" fontSize="9.2" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          FUJIFILM
        </text>

        {/* 占机身高度 83% 且微偏右的超大 X-mount 卡口 */}
        <MountFlangeDetails
          cx={199}
          cy={142}
          outerR={63}
          innerR={49}
          screwCount={4}
          contactsPosition="bottom"
          sensorW={43}
          sensorH={28.5}
          alignAngleDeg={-90}
          alignAccentEmber
          showOuterAccentRing
        />
      </g>

      <text x="180" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        FUJIFILM {cleanModel} · X-MOUNT APS-C
      </text>
    </svg>
  );
}

/**
 * 6. Sony NEX-7 经典 Tri-Navi 微单工程蓝图
 * 1:1 复刻 120.0 × 67.0mm 棱角分明低矮机身：
 * 顶底几乎齐平卡口的超大 E 卡口（占高 87%）、左肩大幅外凸立体厚握把、Tri-Navi 双金属转盘与内闪顶盖缝。
 */
export function SonyNexRangefinderBlueprint({
  model = "NEX-7",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `nex-${uid}`;
  const cleanModel = model.trim().toUpperCase().slice(0, 10) || "NEX-7";

  return (
    <svg viewBox="0 0 360 250" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={51} x2={309} yTop={62} yBottom={206} widthMm="120.0" heightMm="67.0" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶部内置弹出闪光灯线 + Tri-Navi 双控制转盘轮廓 */}
        <rect x="166" y="57" width="48" height="5" rx="1" strokeWidth="0.9" />
        <KnurledDial x={66} y={54} w={25} h={8} ribs={8} />
        <KnurledDial x={97} y={55} w={23} h={7} ribs={7} />

        {/* 低矮锐角镁合金机身（258 × 144） */}
        <path
          d="M 51 70 C 51 65, 55 62, 61 62 H 302 C 306 62, 309 65, 309 70 V 198 C 309 203, 305 206, 299 206 H 61 C 55 206, 51 202, 51 196 Z"
          strokeWidth="1.35"
        />
        {/* 标志性厚实大握把分界 + 顶部斜快门台线 */}
        <path d="M 109 62 C 114 104, 114 164, 109 206" strokeWidth="1.0" />
        <path d="M 51 82 H 112" strokeWidth="0.7" opacity="0.65" />
        <line x1="258" y1="82" x2="309" y2="82" strokeWidth="0.55" opacity="0.5" />

        <text x="119" y="76" fill="currentColor" stroke="none" fontSize="9.2" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          SONY
        </text>
        <text x="296" y="76" textAnchor="end" fill="currentColor" stroke="none" fontSize="7.6" letterSpacing="0.1em" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>
        <circle cx="288" cy="95" r="2.8" strokeWidth="0.8" />
        <path d="M 134 176 C 127 181, 128 190, 136 193 L 144 187" strokeWidth="0.95" />

        {/* 顶天立地的超大 E 卡口（占机身高度 88%） */}
        <MountFlangeDetails
          cx={196}
          cy={136}
          outerR={63}
          innerR={49}
          screwCount={6}
          contactsPosition="bottom"
          sensorW={42}
          sensorH={28}
          mountLabel="E-mount"
          alignAngleDeg={-48}
        />
      </g>

      <text x="180" y="232" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        SONY {cleanModel} · TRI-NAVI APS-C
      </text>
    </svg>
  );
}

/**
 * 7. Xiaomi 15 徕卡三摄方阵影像手机背面工程蓝图
 * 官方真实尺寸：71.2 × 152.3mm（高宽比 2.14）。机身宽 122、高 261。
 */
export function XiaomiSquareLeicaBlueprint({
  model = "XIAOMI 15",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `xm15-${uid}`;
  const cleanModel = model.trim().toUpperCase().slice(0, 14) || "XIAOMI 15";

  return (
    <svg viewBox="0 0 260 320" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={69} x2={191} yTop={30} yBottom={291} widthMm="71.2" heightMm="152.3" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <rect x="69" y="30" width="122" height="261" rx="20" strokeWidth="1.35" />
        <rect x="73" y="34" width="114" height="253" rx="17" strokeWidth="0.45" opacity="0.4" />
        <line x1="192.5" y1="86" x2="192.5" y2="116" strokeWidth="1.3" />
        <line x1="192.5" y1="128" x2="192.5" y2="144" strokeWidth="1.3" />

        {/* 左上角圆角火山口方形 LEICA 三摄 Deco */}
        <rect x="79" y="41" width="62" height="62" rx="14" strokeWidth="1.2" />
        <rect x="82.5" y="44.5" width="55" height="55" rx="11" strokeWidth="0.5" opacity="0.55" />

        {[
          { cx: 96.5, cy: 58.5, r: 9.0 },
          { cx: 123.5, cy: 58.5, r: 9.0 },
          { cx: 96.5, cy: 85.5, r: 9.0 },
        ].map((l, idx) => (
          <g key={idx}>
            <circle cx={l.cx} cy={l.cy} r={l.r} strokeWidth="1.05" />
            <circle cx={l.cx} cy={l.cy} r={l.r - 3.2} strokeWidth="0.65" opacity="0.8" />
            <circle cx={l.cx} cy={l.cy} r="2.1" strokeWidth="0.5" opacity="0.65" />
          </g>
        ))}

        {/* 右下角胶囊闪光灯 + 居中 LEICA 标 */}
        <circle cx="123.5" cy="85.5" r="4.6" strokeWidth="0.75" strokeDasharray="1.8 1.4" />
        <circle cx="123.5" cy="85.5" r="1.6" strokeWidth="0.6" />
        <text x="110" y="74" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.0" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.84">
          LEICA
        </text>
        <text x="130" y="114" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.5" letterSpacing="0.06em" fontFamily={CAD_MONO} opacity="0.6">
          VARIO-SUMMILUX 1:1.62-2.2
        </text>

        <text x="130" y="264" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.2em" fontFamily={CAD_MONO} opacity="0.72">
          {cleanModel}
        </text>
      </g>
    </svg>
  );
}

/**
 * 8. Xiaomi 10 Ultra 潜望四摄旗舰手机背面工程蓝图
 * 官方真实尺寸：75.0 × 162.4mm（高宽比 2.17）。机身宽 120、高 260。
 */
export function XiaomiUltraPeriscopeBlueprint({
  model = "XIAOMI 10 ULTRA",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `xm10u-${uid}`;
  const cleanModel = model.trim().toUpperCase().slice(0, 16) || "XIAOMI 10 ULTRA";

  return (
    <svg viewBox="0 0 260 320" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={70} x2={190} yTop={30} yBottom={290} widthMm="75.0" heightMm="162.4" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <rect x="70" y="30" width="120" height="260" rx="19" strokeWidth="1.35" />
        <rect x="74" y="34" width="112" height="252" rx="16" strokeWidth="0.45" opacity="0.4" />
        <line x1="191.5" y1="86" x2="191.5" y2="116" strokeWidth="1.3" />
        <line x1="191.5" y1="128" x2="191.5" y2="144" strokeWidth="1.3" />

        <rect x="80" y="42" width="42" height="108" rx="11" strokeWidth="1.15" />
        <rect x="83.5" y="46" width="35" height="26" rx="6.5" strokeWidth="0.95" />
        <rect x="92.5" y="52.5" width="17" height="13" rx="2.4" strokeWidth="0.95" />
        <circle cx="101" cy="59" r="3.2" strokeWidth="0.6" />
        <text x="129" y="60" fill="currentColor" stroke="none" fontSize="6.2" fontWeight="600" letterSpacing="0.08em" fontFamily={CAD_MONO}>
          120X
        </text>
        <text x="129" y="68" fill="currentColor" stroke="none" fontSize="4.5" fontFamily={CAD_MONO} opacity="0.65">
          12-120MM
        </text>

        {[88, 111, 134].map((cy, idx) => (
          <g key={idx}>
            <circle cx="101" cy={cy} r="8.4" strokeWidth="1.05" />
            <circle cx="101" cy={cy} r="5.0" strokeWidth="0.6" opacity="0.78" />
            <circle cx="101" cy={cy} r="1.9" strokeWidth="0.45" opacity="0.6" />
          </g>
        ))}

        <circle cx="133" cy="88" r="3.0" strokeWidth="0.75" />
        <rect x="131" y="100" width="4" height="13" rx="2" strokeWidth="0.65" opacity="0.65" />

        <text x="130" y="264" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.4" letterSpacing="0.14em" fontFamily={CAD_MONO} opacity="0.72">
          {cleanModel}
        </text>
      </g>
    </svg>
  );
}

/**
 * 9. LG G8 ThinQ 纯平横排三摄手机背面工程蓝图
 * 官方真实尺寸：71.8 × 151.9mm（高宽比 2.12）。机身宽 122、高 258。
 */
export function LgFlushPhoneBlueprint({
  model = "LG G8 THINQ",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `lgg8-${uid}`;
  const cleanModel = model.trim().toUpperCase().slice(0, 14) || "LG G8 THINQ";

  return (
    <svg viewBox="0 0 260 320" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={69} x2={191} yTop={31} yBottom={289} widthMm="71.8" heightMm="151.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <rect x="69" y="31" width="122" height="258" rx="19" strokeWidth="1.35" />
        <rect x="73" y="35" width="114" height="250" rx="16.5" strokeWidth="0.45" opacity="0.38" />

        <rect x="90" y="66" width="80" height="22" rx="11" strokeWidth="0.85" strokeDasharray="3 2" opacity="0.7" />
        {[105, 124, 143].map((cx, idx) => (
          <g key={idx}>
            <circle cx={cx} cy="77" r="6.4" strokeWidth="1.0" />
            <circle cx={cx} cy="77" r="3.2" strokeWidth="0.6" opacity="0.75" />
          </g>
        ))}
        <circle cx="159" cy="77" r="2.8" strokeWidth="0.75" />

        <circle cx="130" cy="112" r="10.0" strokeWidth="1.05" />
        <circle cx="130" cy="112" r="7.0" strokeWidth="0.5" opacity="0.6" />

        <text x="130" y="256" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.75">
          {cleanModel}
        </text>
      </g>
    </svg>
  );
}

/**
 * 10. Leica M11 经典旁轴工程蓝图
 * 1:1 复刻 139.0 × 80.0mm 半圆胶囊两端黄铜顶盖旁轴：
 * 大尺寸取景窗 + 棱纹采光窗 + 方形测距窗、左上圆形小红点、取景线框预览拨杆、
 * 占高 76% 的 M 卡口（含护圈释放键）、左顶 ISO/快门双转盘。
 */
export function LeicaMRangefinderBlueprint({
  model = "LEICA M11",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `lcm-${uid}`;
  const cleanModel = model.trim().toUpperCase().slice(0, 12) || "LEICA M11";

  return (
    <svg viewBox="0 0 360 258" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={44} x2={316} yTop={56} yBottom={212} widthMm="139.0" heightMm="80.0" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶盖拨盘：左侧快门/速度盘 + 热靴 + 右侧 ISO 拔升盘 */}
        <rect x="86" y="48" width="12" height="8" rx="1" strokeWidth="0.95" />
        <line x1="92" y1="43" x2="92" y2="48" strokeWidth="1.25" />
        <KnurledDial x={106} y={46} w={30} h={10} ribs={10} />
        <rect x="172" y="51" width="38" height="5" strokeWidth="0.85" />
        <KnurledDial x={262} y={47} w={26} h={9} ribs={9} />

        {/* 左右背带保护环 */}
        <circle cx="42" cy="86" r="4" strokeWidth="0.85" />
        <circle cx="318" cy="86" r="4" strokeWidth="0.85" />

        {/* 经典胶囊半圆弧两端 M 机身（272 × 156） */}
        <rect x="44" y="56" width="272" height="156" rx="28" strokeWidth="1.35" />
        {/* 顶盖黄铜分模线（M 卡口穿过中段） + 底盖折线 */}
        <line x1="44" y1="98" x2="140" y2="98" strokeWidth="0.95" />
        <line x1="244" y1="98" x2="316" y2="98" strokeWidth="0.95" />
        <line x1="50" y1="200" x2="310" y2="200" strokeWidth="0.65" opacity="0.6" />

        {/* 标志性三联旁轴光学窗（右大取景窗 / 中右条纹采光窗 / 测距小方窗） */}
        <rect x="254" y="68" width="30" height="22" rx="2.5" strokeWidth="1.1" />
        <rect x="258.5" y="72" width="21" height="14" strokeWidth="0.55" opacity="0.68" />
        <rect x="212" y="70" width="28" height="16" rx="1.5" strokeWidth="0.95" />
        <g strokeWidth="0.45" opacity="0.55">
          {[217, 222, 227, 232, 236].map((x) => (
            <line key={x} x1={x} y1="71.5" x2={x} y2="84.5" />
          ))}
        </g>
        <rect x="148" y="72" width="13" height="13" rx="1.5" strokeWidth="0.95" />

        {/* 标志性左上圆形红点徽标 */}
        <circle cx="88" cy="79" r="9" stroke="#d3542e" strokeWidth="1.1" opacity="0.9" />
        <text x="88" y="81.5" textAnchor="middle" fill="#d3542e" stroke="none" fontSize="5.2" fontWeight="600" fontFamily={CAD_MONO} opacity="0.9">
          Leica
        </text>

        {/* 经典取景线框预览拨杆 & 护圈镜头释放键 */}
        <path d="M 114 114 V 136 L 122 141" strokeWidth="1.1" />
        <circle cx="114" cy="114" r="3" strokeWidth="0.85" />
        <circle cx="122" cy="176" r="6.8" strokeWidth="0.8" opacity="0.7" />
        <circle cx="122" cy="176" r="4.2" strokeWidth="0.95" />

        {/* 占高 78% 的 M 卡口（4 螺钉 + 无触点） */}
        <MountFlangeDetails
          cx={192}
          cy={148}
          outerR={60}
          innerR={47}
          screwCount={4}
          contactsPosition="none"
          sensorW={58}
          sensorH={38.7}
          alignAngleDeg={-90}
          alignAccentEmber
        />
      </g>

      <text x="180" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.68">
        {cleanModel} · RANGEFINDER 36×24MM
      </text>
    </svg>
  );
}

/**
 * 11. Hasselblad X2D 100C 北欧 CNC 铝块中画幅机身工程蓝图
 * 1:1 复刻 148.5 × 106.0mm：斜坡左握把与标志性橙环圆快门、极简梯形军舰部、
 * 占高 88% 的 XCD 中画幅卡口与 44×33mm 大传感器、内嵌自定义键与北欧 H 微标。
 */
export function HasselbladXBodyBlueprint({
  model = "X2D 100C",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `hbl-${uid}`;
  const cleanModel = model.replace(/^hasselblad\s+/i, "").trim().toUpperCase().slice(0, 12) || "X2D 100C";

  return (
    <svg viewBox="0 0 360 264" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={50} x2={310} yTop={37} yBottom={222} widthMm="148.5" heightMm="106.0" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 极简锐角北欧军舰部 */}
        <path d="M 148 72 L 160 37 H 226 L 238 72" strokeWidth="1.35" />
        <text x="193" y="59" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontWeight="600" letterSpacing="0.18em" fontFamily={CAD_MONO}>
          HASSELBLAD
        </text>

        {/* 左肩斜坡快门台（标志性大圆橙圈快门） */}
        <path d="M 54 78 L 70 57 H 112 L 122 72" strokeWidth="1.15" />
        <circle cx="88" cy="66" r="6.4" stroke="#d3542e" strokeWidth="1.1" opacity="0.88" />
        <circle cx="88" cy="66" r="2.8" strokeWidth="0.7" />

        {/* CNC 铣削铝块外轮廓（宽 260 × 主体高 150，总高 185） */}
        <path
          d="M 54 78 L 62 72 H 302 C 307 72, 310 75, 310 80 V 214 C 310 219, 306 222, 300 222 H 60 C 54 222, 50 218, 50 212 V 84 C 50 81, 52 79, 54 78 Z"
          strokeWidth="1.35"
        />
        <path d="M 114 72 V 222" strokeWidth="0.85" />
        <KnurledDial x={64} y={84} w={34} h={6.5} ribs={10} />
        {/* 握把侧长条自定义键 */}
        <rect x="119" y="132" width="5.5" height="18" rx="2.5" strokeWidth="0.85" />
        <circle cx="128" cy="192" r="4.8" strokeWidth="0.85" />

        {/* 右上极简 H 徽标 */}
        <text x="286" y="100" textAnchor="middle" fill="currentColor" stroke="none" fontSize="11.5" fontWeight="600" fontFamily={CAD_MONO}>
          H
        </text>

        {/* 超大 XCD 中画幅卡口（占主体高 90%） */}
        <MountFlangeDetails
          cx={194}
          cy={148}
          outerR={68}
          innerR={54}
          screwCount={6}
          contactsPosition="bottom"
          sensorW={66}
          sensorH={49.5}
          alignAngleDeg={-90}
          alignAccentEmber
          showOuterAccentRing
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.68">
        HASSELBLAD {cleanModel} · 44×33MM
      </text>
    </svg>
  );
}

/**
 * 12. Canon EOS R 系列全画幅机身工程蓝图（EOS R5 / R6 II）
 * 1:1 复刻 138.5 × 97.5mm：流线型弧顶五棱镜、圆润左握把 + 横置前拨盘 + 斜快门、
 * 占主体高 86% 的 54mm 大 RF 卡口（红条定位标）、左景深预览键、右侧（3 点钟）经典大椭圆释放键。
 */
export function CanonRBodyBlueprint({
  model = "EOS R5",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `cnr-${uid}`;
  const cleanModel =
    model
      .replace(/^canon\s+/i, "")
      .replace(/\br6m2\b/i, "R6 II")
      .replace(/\br5m2\b/i, "R5 II")
      .trim()
      .toUpperCase()
      .slice(0, 12) || "EOS R5";
  const shortBadge = cleanModel.replace(/^EOS\s+/i, "");

  return (
    <svg viewBox="0 0 360 264" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={49} x2={311} yTop={37} yBottom={222} widthMm="138.5" heightMm="97.5" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 标志性流线弧顶五棱镜 */}
        <path d="M 134 78 C 144 43, 165 37, 190 37 C 215 37, 236 43, 246 78" strokeWidth="1.35" />
        <text x="190" y="61" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.8" fontWeight="600" letterSpacing="0.12em" fontFamily={CAD_MONO}>
          Canon
        </text>
        {/* 右肩模式转盘微露 */}
        <KnurledDial x={252} y={67} w={30} h={9} ribs={9} />

        {/* 流线圆润机身（宽 262 × 主体高 144，总高 185） */}
        <path
          d="M 59 78 H 301 C 307 78, 311 84, 311 92 V 208 C 311 217, 303 222, 293 222 H 67 C 57 222, 49 217, 49 208 V 92 C 49 84, 53 78, 59 78 Z"
          strokeWidth="1.35"
        />
        {/* 流线圆弧握把分界 + 顶部横置前主拨盘 + 倾斜快门 */}
        <path d="M 114 78 C 118 118, 116 180, 112 222" strokeWidth="0.95" />
        <path d="M 62 78 L 70 67 H 102 L 109 78" strokeWidth="1.0" />
        <ellipse cx="86" cy="67" rx="10" ry="2.6" strokeWidth="0.95" />
        <KnurledDial x={68} y={85} w={30} h={6.5} ribs={9} />

        {/* 左下景深预览键 + 右侧（3 点钟）佳能经典镜头释放大键 */}
        <circle cx="128" cy="186" r="5.5" strokeWidth="0.9" />
        <rect x="259" y="138" width="9" height="24" rx="4.5" strokeWidth="1.0" />

        <text x="282" y="102" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8.8" fontWeight="600" letterSpacing="0.08em" fontFamily={CAD_MONO}>
          {shortBadge}
        </text>

        {/* 占主体高 87% 的 54mm 大口径 RF 卡口 */}
        <MountFlangeDetails
          cx={190}
          cy={152}
          outerR={63}
          innerR={50}
          screwCount={4}
          contactsPosition="bottom"
          sensorW={60}
          sensorH={40}
          alignAngleDeg={-90}
          alignAccentEmber
          showOuterAccentRing
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        CANON {cleanModel} · RF-MOUNT 54MM
      </text>
    </svg>
  );
}

/**
 * 13. Nikon Z 系列全画幅机身工程蓝图（Z8）
 * 1:1 复刻 144.0 × 118.5mm 威猛高大机身：
 * 锐利梯形军舰部、左握把红斜杠标 + 嵌入式前副指令盘、竖排 Fn1/Fn2 双键、
 * 占高 82% 的 55mm 超大 Z 卡口（顶触点）、右下角对焦模式圆钮与右侧释放键。
 */
export function NikonZBodyBlueprint({
  model = "Z8",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `nkz-${uid}`;
  const cleanModel = model.replace(/^nikon\s+/i, "").trim().toUpperCase().slice(0, 10) || "Z8";

  return (
    <svg viewBox="0 0 360 270" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={58} x2={302} yTop={30} yBottom={230} widthMm="144.0" heightMm="118.5" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 锐利高耸梯形尼康军舰部 */}
        <path d="M 142 74 L 158 30 H 224 L 240 74" strokeWidth="1.35" />
        <text x="191" y="56" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.8" fontWeight="600" letterSpacing="0.1em" fontFamily={CAD_MONO}>
          Nikon
        </text>
        <KnurledDial x={246} y={55} w={36} h={13} ribs={11} />
        <path d="M 68 74 L 78 60 H 112 L 120 74" strokeWidth="1.1" />
        <ellipse cx="95" cy="61" rx="11" ry="2.8" strokeWidth="0.95" />

        {/* 高大威猛 Z8 机身轮廓（宽 244 × 主体高 156，总高 200） */}
        <rect x="58" y="74" width="244" height="156" rx="9" strokeWidth="1.35" />
        <path d="M 118 74 V 230" strokeWidth="0.95" />
        <KnurledDial x={72} y={83} w={30} h={7} ribs={9} />
        {/* 标志性尼康红三角斜杠 */}
        <path d="M 80 99 L 97 104 L 91 118 L 80 109 Z" stroke="#d3542e" strokeWidth="1.1" opacity="0.9" />
        {/* 竖排 Fn1 / Fn2 双前置功能键 */}
        <rect x="122" y="138" width="7.5" height="13" rx="2" strokeWidth="0.85" />
        <rect x="122" y="156" width="7.5" height="13" rx="2" strokeWidth="0.85" />

        {/* 右上 Z 8 标 + AF 灯 + 右侧镜头释放键 + 右下对焦模式圆键 */}
        <text x="276" y="100" textAnchor="middle" fill="currentColor" stroke="none" fontSize="12" fontWeight="600" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>
        <circle cx="256" cy="94" r="3" strokeWidth="0.8" />
        <circle cx="262" cy="148" r="6" strokeWidth="0.95" />
        <circle cx="268" cy="204" r="7" strokeWidth="0.95" />

        {/* 占高 84% 的超大 55mm Z-mount 卡口 */}
        <MountFlangeDetails
          cx={191}
          cy={155}
          outerR={65}
          innerR={52}
          screwCount={4}
          contactsPosition="top"
          sensorW={60}
          sensorH={40}
          alignAngleDeg={-120}
          showOuterAccentRing
        />
      </g>

      <text x="180" y="252" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        NIKON {cleanModel} · Z-MOUNT 55MM
      </text>
    </svg>
  );
}

/**
 * 14. Ricoh GR III 口袋街拍卡片机工程蓝图
 * 1:1 复刻 109.4 × 61.9mm：全平顶极简轮廓、左不对称橡胶深握把 + GR 徽标、
 * 占机身高度 86% 的三段同心伸缩 18.3mm f/2.8 镜筒（含叶片镜头盖中缝）。
 */
export function RicohGRCompactBlueprint({
  model = "GR III",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `rgr-${uid}`;
  const cleanModel = model.replace(/^ricoh\s+/i, "").trim().toUpperCase().slice(0, 10) || "GR III";

  return (
    <svg viewBox="0 0 360 250" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={58} x2={302} yTop={66} yBottom={204} widthMm="109.4" heightMm="61.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="94" cy="63" rx="13" ry="3" strokeWidth="0.95" />
        <KnurledDial x={122} y={59} w={26} h={7} ribs={8} />
        <rect x="172" y="62" width="34" height="4" strokeWidth="0.8" />

        {/* 口袋镁合金主体（244 × 138） */}
        <rect x="58" y="66" width="244" height="138" rx="10" strokeWidth="1.35" />
        {/* 左侧不对称橡胶握把轮廓 */}
        <path d="M 105 66 V 204" strokeWidth="0.95" />
        <path d="M 109 78 V 192" strokeWidth="0.45" opacity="0.45" />
        <text x="82" y="186" textAnchor="middle" fill="currentColor" stroke="none" fontSize="11" fontWeight="600" letterSpacing="0.06em" fontFamily={CAD_MONO}>
          GR
        </text>
        <text x="288" y="83" textAnchor="end" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.78">
          RICOH
        </text>
        <circle cx="282" cy="96" r="3" strokeWidth="0.8" />

        {/* 占高 86% 的超大伸缩定焦镜筒 + 镜头盖叶片中缝 */}
        <circle cx="196" cy="136" r="59" strokeWidth="1.35" />
        <circle cx="196" cy="136" r="53" strokeWidth="0.75" opacity="0.75" />
        <circle cx="196" cy="136" r="42" strokeWidth="1.05" />
        <circle cx="196" cy="136" r="28" strokeWidth="0.9" />
        <circle cx="196" cy="136" r="16" strokeWidth="0.7" opacity="0.78" />
        <line x1="168" y1="136" x2="224" y2="136" strokeWidth="0.65" opacity="0.6" />
        <text x="196" y="104" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.4" fontFamily={CAD_MONO} opacity="0.74">
          GR LENS 18.3mm 1:2.8
        </text>
      </g>

      <text x="180" y="230" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.68">
        RICOH {cleanModel} · 28MM EQ. APS-C
      </text>
    </svg>
  );
}

/**
 * 15. Sigma fp / fp L 极简模块化全画幅方块机身工程蓝图
 * 1:1 复刻 112.6 × 69.9mm 纯粹几何铝块：
 * 零握把直角方块、两侧刚性长方螺孔耳与散热格栅、占高 88% 极具反差感的超大 L 卡口、
 * 左顶 CINE | STILL 拨钮与极简 SIGMA / fp L 激光雕刻。
 */
export function SigmaFpModularBlueprint({
  model = "SIGMA fp L",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `sfp-${uid}`;
  const cleanModel = model.trim().toUpperCase().slice(0, 12) || "SIGMA fp L";

  return (
    <svg viewBox="0 0 360 258" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={58} x2={302} yTop={58} yBottom={210} widthMm="112.6" heightMm="69.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <rect x="76" y="51" width="24" height="7" rx="1.5" strokeWidth="0.95" />
        <rect x="112" y="53" width="32" height="5" rx="1" strokeWidth="0.85" />
        <text x="128" y="48.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.2" fontFamily={CAD_MONO} opacity="0.74">
          CINE | STILL
        </text>

        {/* 两侧标志性模块螺孔刚性耳座 */}
        <rect x="49" y="102" width="9" height="44" rx="2" strokeWidth="1.05" />
        <circle cx="53.5" cy="124" r="2.2" strokeWidth="0.7" />
        <rect x="302" y="102" width="9" height="44" rx="2" strokeWidth="1.05" />
        <circle cx="306.5" cy="124" r="2.2" strokeWidth="0.7" />

        {/* 纯粹机械切削矩形方块（244 × 152） */}
        <rect x="58" y="58" width="244" height="152" rx="3.5" strokeWidth="1.35" />
        <g strokeWidth="0.75" opacity="0.72">
          {[72, 82, 92, 158, 168, 178, 188, 198].map((y) => (
            <g key={y}>
              <line x1="58" y1={y} x2="70" y2={y} />
              <line x1="290" y1={y} x2="302" y2={y} />
            </g>
          ))}
        </g>

        <text x="78" y="75" fill="currentColor" stroke="none" fontSize="8.8" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          SIGMA
        </text>
        <text x="284" y="75" textAnchor="end" fill="currentColor" stroke="none" fontSize="7.6" fontFamily={CAD_MONO} opacity="0.84">
          fp L
        </text>

        {/* 占满机身 88% 高度的超大 L 卡口 */}
        <MountFlangeDetails
          cx={180}
          cy={136}
          outerR={65}
          innerR={52}
          screwAngles={[-132, -62, 52, 168]}
          contactsPosition="top"
          sensorW={60}
          sensorH={40}
          alignAngleDeg={136}
          alignAccentEmber
          showOuterAccentRing
        />
      </g>

      <text x="180" y="236" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.68">
        {cleanModel} · L-MOUNT MODULAR FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 16. Fujifilm X-T5 复古中置取景器三拨盘工程蓝图
 * 1:1 复刻 129.5 × 91.0mm：经典胶片单反尖顶五棱镜、双肩三层机械拨盘（含底层测光/驱动拨杆）、
 * 左立握把与前拨盘、占高 84% 的大 X 卡口、标志性右下 S/C/M 对焦模式旋钮与右上闪光同步口。
 */
export function FujiXTClassicBlueprint({
  model = "X-T5",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `fxt-${uid}`;
  const cleanModel = model.replace(/^fujifilm\s+/i, "").trim().toUpperCase().slice(0, 10) || "X-T5";

  return (
    <svg viewBox="0 0 360 264" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={50} x2={310} yTop={38} yBottom={220} widthMm="129.5" heightMm="91.0" />
      )}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 经典斜角单反军舰部 */}
        <path d="M 146 74 L 164 38 H 220 L 238 74" strokeWidth="1.35" />
        <line x1="154" y1="67" x2="230" y2="67" strokeWidth="0.55" opacity="0.55" />
        <text x="192" y="60" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.6" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          FUJIFILM
        </text>
        {/* 左肩曝光补偿 + 螺纹快门 + 双层快门速度盘；右肩双层 ISO 盘 */}
        <KnurledDial x={58} y={60} w={22} h={10} ribs={7} />
        <rect x="86" y="62" width="12" height="8" rx="1" strokeWidth="0.95" />
        <line x1="92" y1="56" x2="92" y2="62" strokeWidth="1.25" />
        <KnurledDial x={104} y={54} w={35} h={14} ribs={11} />
        <rect x="106" y="68" width="31" height="6" strokeWidth="0.85" />
        <KnurledDial x={246} y={54} w={35} h={14} ribs={11} />
        <rect x="248" y="68" width="31" height="6" strokeWidth="0.85" />

        <rect x="50" y="74" width="260" height="146" rx="7" strokeWidth="1.35" />
        <line x1="50" y1="95" x2="140" y2="95" strokeWidth="0.85" />
        <line x1="244" y1="95" x2="310" y2="95" strokeWidth="0.85" />
        <path d="M 106 95 V 220" strokeWidth="0.85" opacity="0.72" />
        <KnurledDial x={66} y={102} w={26} h={6.5} ribs={8} />
        {/* 标志性右下 S/C/M 对焦拨盘 + 右上同步端子盖 */}
        <circle cx="284" cy="186" r="10" strokeWidth="1.0" />
        <line x1="284" y1="176" x2="291" y2="170" strokeWidth="1.2" />
        <circle cx="288" cy="112" r="5" strokeWidth="0.85" />
        <circle cx="122" cy="176" r="5" strokeWidth="0.9" />

        <text x="296" y="88.5" textAnchor="end" fill="currentColor" stroke="none" fontSize="7.6" letterSpacing="0.12em" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>

        <MountFlangeDetails
          cx={192}
          cy={152}
          outerR={61}
          innerR={48}
          screwCount={4}
          contactsPosition="bottom"
          sensorW={43}
          sensorH={28.5}
          alignAngleDeg={-90}
          alignAccentEmber
          showOuterAccentRing
        />
      </g>
      <text x="180" y="244" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        FUJIFILM {cleanModel} · X-MOUNT APS-C
      </text>
    </svg>
  );
}

/**
 * 17. Fujifilm X100VI 固定镜头旁轴街拍机工程蓝图
 * 1:1 复刻 128.0 × 74.8mm：右上混合 OVF/EVF 取景大窗 + 内置闪光灯窗 + 标志性前 OVF 拨杆、
 * 占高 82% 的固定 23mm f/2 镜筒（含光圈环滚花耳）、顶盖三件套。
 */
export function FujiX100CompactBlueprint({
  model = "X100VI",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `fx100-${uid}`;
  const cleanModel = model.replace(/^fujifilm\s+/i, "").trim().toUpperCase().slice(0, 10) || "X100VI";

  return (
    <svg viewBox="0 0 360 258" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={48} x2={312} yTop={58} yBottom={212} widthMm="128.0" heightMm="74.8" />
      )}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <KnurledDial x={62} y={49} w={22} h={9} ribs={7} />
        <rect x="92" y="51" width="12" height="7" rx="1" strokeWidth="0.95" />
        <line x1="98" y1="45" x2="98" y2="51" strokeWidth="1.25" />
        <KnurledDial x={112} y={47} w={34} h={11} ribs={11} />
        <rect x="174" y="53" width="36" height="5" strokeWidth="0.85" />

        <rect x="48" y="58" width="264" height="154" rx="10" strokeWidth="1.35" />
        <line x1="48" y1="95" x2="134" y2="95" strokeWidth="0.9" />
        <line x1="250" y1="95" x2="312" y2="95" strokeWidth="0.9" />
        <line x1="48" y1="200" x2="312" y2="200" strokeWidth="0.65" opacity="0.62" />

        {/* 右上混合 OVF 取景窗 + 闪光灯窗 + AF 灯 + 经典 OVF 切换拨杆 */}
        <rect x="256" y="66" width="32" height="22" rx="3" strokeWidth="1.1" />
        <rect x="262" y="71" width="20" height="12" strokeWidth="0.6" opacity="0.72" />
        <rect x="220" y="71" width="24" height="11" rx="2" strokeWidth="0.9" />
        <circle cx="118" cy="76" r="3" strokeWidth="0.8" />
        <path d="M 118 110 V 134 L 126 139" strokeWidth="1.15" />
        <circle cx="118" cy="110" r="3.4" strokeWidth="0.85" />

        {/* 占高 82% 的固定 23mm F2 镜筒（含两侧光圈拨耳） */}
        <circle cx="192" cy="146" r="60" strokeWidth="1.35" />
        <rect x="128" y="139" width="4" height="14" rx="1.5" strokeWidth="0.9" />
        <rect x="252" y="139" width="4" height="14" rx="1.5" strokeWidth="0.9" />
        <circle cx="192" cy="146" r="53" strokeWidth="0.75" strokeDasharray="2 2" opacity="0.72" />
        <circle cx="192" cy="146" r="40" strokeWidth="1.05" />
        <circle cx="192" cy="146" r="26" strokeWidth="0.9" />
        <circle cx="192" cy="146" r="13" strokeWidth="0.65" opacity="0.72" />
        <text x="192" y="114" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.0" fontFamily={CAD_MONO} opacity="0.78">
          SUPER EBC FUJINON 23mm 1:2
        </text>
      </g>
      <text x="180" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.68">
        FUJIFILM {cleanModel} · HYBRID OVF/EVF
      </text>
    </svg>
  );
}

/**
 * 18. Nikon Zf 复古 FM2 风格全画幅机身工程蓝图
 * 1:1 复刻 144.0 × 103.0mm：更窄更尖的经典 FM2 三角五棱镜、三颗高耸黄铜滚花拨盘、
 * 极简平脸微凸握把条 + 小竖前拨盘 + 小圆 Fn 键 + 占高 85% 的超大 55mm Z 卡口。
 */
export function NikonZfRetroBlueprint({
  model = "Zf",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `nzf-${uid}`;
  const cleanModel = model.replace(/^nikon\s+/i, "").trim().slice(0, 8) || "Zf";

  return (
    <svg viewBox="0 0 360 264" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={49} x2={311} yTop={36} yBottom={223} widthMm="144.0" heightMm="103.0" />
      )}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* FM2 经典更尖锐的复古五棱镜 */}
        <path d="M 150 74 L 168 36 H 216 L 234 74" strokeWidth="1.35" />
        <line x1="158" y1="67" x2="226" y2="67" strokeWidth="0.55" opacity="0.55" />
        <text x="192" y="60" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.2" fontWeight="600" letterSpacing="0.12em" fontFamily={CAD_MONO}>
          Nikon
        </text>
        {/* 三颗高耸黄铜拨盘（左曝光补偿 + 快门 + 快门速度盘；右 ISO 盘） */}
        <KnurledDial x={56} y={59} w={22} h={11} ribs={7} />
        <rect x="84" y="61" width="12" height="9" rx="1" strokeWidth="0.95" />
        <line x1="90" y1="55" x2="90" y2="61" strokeWidth="1.25" />
        <KnurledDial x={102} y={54} w={36} h={16} ribs={12} />
        <KnurledDial x={246} y={54} w={36} h={16} ribs={12} />

        <rect x="49" y="74" width="262" height="149" rx="6" strokeWidth="1.35" />
        <line x1="49" y1="97" x2="136" y2="97" strokeWidth="0.9" />
        <line x1="248" y1="97" x2="311" y2="97" strokeWidth="0.9" />
        <line x1="49" y1="211" x2="311" y2="211" strokeWidth="0.65" opacity="0.62" />
        {/* 轻薄微凸握把线 + 低调前指令盘 + 小圆 Fn 键 */}
        <path d="M 96 97 V 211" strokeWidth="0.7" opacity="0.55" />
        <KnurledDial x={66} y={103} w={22} h={5.5} ribs={7} />
        <circle cx="118" cy="186" r="5" strokeWidth="0.9" />
        <circle cx="264" cy="148" r="5.5" strokeWidth="0.9" />

        <text x="70" y="90" fill="currentColor" stroke="none" fontSize="9.8" fontWeight="600" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>

        <MountFlangeDetails
          cx={192}
          cy={154}
          outerR={63}
          innerR={50}
          screwCount={4}
          contactsPosition="top"
          sensorW={60}
          sensorH={40}
          alignAngleDeg={-120}
          showOuterAccentRing
        />
      </g>
      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        NIKON {cleanModel.toUpperCase()} · HERITAGE FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 19. iPhone Pro 三摄三角阵影像手机背面工程蓝图
 * 官方真实尺寸：71.5 × 149.6mm（高宽比 2.09）。机身宽 124、高 259。
 */
export function IPhoneProTripleBlueprint({
  model = "IPHONE 16 PRO",
  showDimensions = false,
  className = "",
}: {
  model?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `iph-${uid}`;
  const cleanModel = model.trim().toUpperCase().slice(0, 16) || "IPHONE 16 PRO";

  return (
    <svg viewBox="0 0 260 320" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={68} x2={192} yTop={30} yBottom={289} widthMm="71.5" heightMm="149.6" />
      )}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <rect x="68" y="30" width="124" height="259" rx="22" strokeWidth="1.35" />
        <rect x="72" y="34" width="116" height="251" rx="18.5" strokeWidth="0.45" opacity="0.4" />
        <line x1="66.5" y1="80" x2="66.5" y2="92" strokeWidth="1.2" />
        <line x1="66.5" y1="102" x2="66.5" y2="120" strokeWidth="1.2" />
        <line x1="66.5" y1="128" x2="66.5" y2="146" strokeWidth="1.2" />
        <line x1="193.5" y1="100" x2="193.5" y2="128" strokeWidth="1.2" />

        <rect x="79" y="42" width="60" height="62" rx="14.5" strokeWidth="1.15" />
        {[
          { cx: 95.5, cy: 58.5 },
          { cx: 95.5, cy: 87.5 },
          { cx: 122.5, cy: 73 },
        ].map((l, idx) => (
          <g key={idx}>
            <circle cx={l.cx} cy={l.cy} r="9.6" strokeWidth="1.1" />
            <circle cx={l.cx} cy={l.cy} r="6.2" strokeWidth="0.65" opacity="0.78" />
            <circle cx={l.cx} cy={l.cy} r="2.4" strokeWidth="0.5" opacity="0.62" />
          </g>
        ))}
        <circle cx="122.5" cy="53" r="3.4" strokeWidth="0.8" />
        <circle cx="122.5" cy="93" r="3.4" strokeWidth="0.8" />
        <circle cx="130" cy="166" r="22" strokeWidth="0.55" strokeDasharray="3 2.5" opacity="0.42" />
        <line x1="130" y1="193" x2="130" y2="205" strokeWidth="0.7" opacity="0.45" />

        <text x="130" y="264" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.6" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.72">
          {cleanModel}
        </text>
      </g>
    </svg>
  );
}

/**
 * 智能机身 / 手机蓝图分发器（CameraBlueprint）：
 * 按品牌与型号自动匹配对应真实机型的正视 / 背视工程蓝图。
 */
export function CameraBlueprint({
  brand = "",
  model = "",
  label = "",
  showDimensions = false,
  className = "",
}: {
  brand?: string;
  model?: string;
  label?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const full = `${brand} ${model} ${label}`.toLowerCase();

  // 1. Sony ZV-E1 / ZV-E10 平顶全画幅 / APS-C Vlog 微单
  if (full.includes("zv-e") || full.includes("zve1")) {
    const badge = full.includes("e10") ? "ZV-E10" : "ZV-E1";
    return <SonyCompactBodyBlueprint variant="zve1" badge={badge} showDimensions={showDimensions} className={className} />;
  }

  // 2. Sony α7C / α7C II / α7CR
  if (full.includes("7cm2") || full.includes("7c") || full.includes("a7c")) {
    const badge = full.includes("m2") || full.includes("ii") ? "7C" : full.includes("cr") ? "7CR" : "7C";
    return <SonyCompactBodyBlueprint variant="a7c2" badge={badge} showDimensions={showDimensions} className={className} />;
  }

  // 3. Sony α6700 / α6600 / α6400 / α6000 系列
  if (full.includes("6700") || full.includes("6600") || full.includes("6400") || full.includes("6100") || full.includes("6000")) {
    const num = full.match(/(6\d00)/)?.[1] || "6700";
    return <SonyCompactBodyBlueprint variant="a6700" badge={num} showDimensions={showDimensions} className={className} />;
  }

  // 4. Sony NEX 系列
  if (full.includes("nex")) {
    const num = full.match(/nex-?(\w+)/i)?.[1]?.toUpperCase() || "7";
    return <SonyNexRangefinderBlueprint model={`NEX-${num}`} showDimensions={showDimensions} className={className} />;
  }

  // 5. Sony α7R / α7 / α9 / α1 军舰部微单
  if (full.includes("sony") || full.includes("ilce-") || full.includes("a7r") || full.includes("a7m")) {
    const badge = full.includes("7rm5") || full.includes("7r v")
      ? "7R V"
      : full.includes("7rm4") || full.includes("7r iv")
        ? "7R IV"
        : full.includes("7m4") || full.includes("7 iv")
          ? "7 IV"
          : full.includes("ilce-1")
            ? "α1"
            : "7R";
    return <SonyAlphaPrismBlueprint badge={badge} showDimensions={showDimensions} className={className} />;
  }

  // 6. Fujifilm GFX 中画幅
  if (full.includes("gfx")) {
    const clean = label.replace(/fujifilm/i, "").trim() || model.trim() || "GFX100S II";
    return <FujiGfxBodyBlueprint model={clean} showDimensions={showDimensions} className={className} />;
  }

  // 7. Fujifilm X100 混合旁轴定焦
  if (full.includes("x100")) {
    return <FujiX100CompactBlueprint model={model.trim() || "X100VI"} showDimensions={showDimensions} className={className} />;
  }

  // 8. Fujifilm X-T 复古三拨盘
  if (full.includes("x-t")) {
    return <FujiXTClassicBlueprint model={model.trim() || "X-T5"} showDimensions={showDimensions} className={className} />;
  }

  // 9. Fujifilm X-E / X-Pro / X-M 旁轴系列
  if (full.includes("fujifilm") || full.includes("x-e") || full.includes("x-pro") || full.includes("x-m")) {
    const clean = model.trim() || "X-E4";
    return <FujiRangefinderBlueprint model={clean} showDimensions={showDimensions} className={className} />;
  }

  // 10. Panasonic LUMIX S 系列（S1R II / S5 II）
  if (full.includes("lumix") || full.includes("panasonic") || full.includes("dc-s1") || full.includes("dc-s5")) {
    const isS1R = full.includes("s1r") || full.includes("s1");
    const badge = full.includes("s1rm2") || full.includes("s1r mark ii")
      ? "S1R II"
      : full.includes("s5m2") || full.includes("s5 mark ii")
        ? "S5 II"
        : isS1R
          ? "S1R"
          : "S5";
    return (
      <LumixSBodyBlueprint
        badge={badge}
        showRecButton={isS1R || full.includes("s5m2x")}
        showDimensions={showDimensions}
        className={className}
      />
    );
  }

  // 11. Apple iPhone Pro
  if (full.includes("iphone") || full.includes("apple")) {
    return <IPhoneProTripleBlueprint model={label || model || "IPHONE 16 PRO"} showDimensions={showDimensions} className={className} />;
  }

  // 12. Xiaomi 10 Ultra / 潜望 Ultra 系列
  if (full.includes("m2007j1sc") || (full.includes("xiaomi") && full.includes("ultra")) || full.includes("10 ultra")) {
    return <XiaomiUltraPeriscopeBlueprint model={label || model || "XIAOMI 10 ULTRA"} showDimensions={showDimensions} className={className} />;
  }

  // 13. Xiaomi 15 / 14 / 13 徕卡方阵手机
  if (full.includes("xiaomi") || full.includes("redmi") || full.includes("mi ")) {
    return <XiaomiSquareLeicaBlueprint model={label || model || "XIAOMI 15"} showDimensions={showDimensions} className={className} />;
  }

  // 14. LG G8 ThinQ 纯平横排三摄手机
  if (full.includes("lm-g820") || full.includes("lg g8") || full.includes("thinq") || /\blg\b/.test(full)) {
    return <LgFlushPhoneBlueprint model={label || "LG G8 THINQ"} showDimensions={showDimensions} className={className} />;
  }

  // 15. Leica M / Q
  if (full.includes("leica")) {
    return <LeicaMRangefinderBlueprint model={model || "LEICA M11"} showDimensions={showDimensions} className={className} />;
  }

  // 16. Hasselblad X2D / X1D
  if (full.includes("hasselblad") || full.includes("x2d") || full.includes("x1d")) {
    return <HasselbladXBodyBlueprint model={model || "X2D 100C"} showDimensions={showDimensions} className={className} />;
  }

  // 17. Canon EOS R
  if (full.includes("canon") || full.includes("eos")) {
    return <CanonRBodyBlueprint model={model || "EOS R5"} showDimensions={showDimensions} className={className} />;
  }

  // 18. Nikon Zf / Zfc 复古系列
  if (/\bzf[c]?\b/.test(full) || full.includes("nikon zf")) {
    return <NikonZfRetroBlueprint model={full.includes("zfc") ? "Zfc" : "Zf"} showDimensions={showDimensions} className={className} />;
  }

  // 19. Nikon Z
  if (full.includes("nikon") || /\bz[0-9]\b/.test(full)) {
    return <NikonZBodyBlueprint model={model || "Z8"} showDimensions={showDimensions} className={className} />;
  }

  // 20. Ricoh GR
  if (full.includes("ricoh") || /\bgr\s*(iii|3|ii|2|x)/i.test(full)) {
    return <RicohGRCompactBlueprint model={model || "GR III"} showDimensions={showDimensions} className={className} />;
  }

  // 21. Sigma fp
  if (full.includes("sigma") && full.includes("fp")) {
    return <SigmaFpModularBlueprint model={model || "SIGMA fp L"} showDimensions={showDimensions} className={className} />;
  }

  return <CameraBodyBlueprint model={model || brand || "FULL FRAME"} className={className} />;
}
