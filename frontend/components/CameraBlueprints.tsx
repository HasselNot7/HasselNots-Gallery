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
 * 专利工程正视图卡口总成（PatentMountFlange）：
 * - 外凸卡口筒身倒角 + 金属法兰盘 + 3 片 120° 机加工内卡爪（Bayonet Lugs）
 * - 暗箱矩形防反光遮光框（Mirror-box / Sensor Baffle）+ 精确画幅 CMOS 线框与微弱光学斜反射线
 * - 真实非对称螺钉排布、电子触点弧线、点状/佳能红条定位标，杜绝与卡口铭文重叠
 */
function PatentMountFlange({
  cx,
  cy,
  outerR,
  innerR,
  screwCount = 6,
  screwAngles,
  contactsPosition = "bottom",
  contactCount = 10,
  sensorW = 58,
  sensorH = 38.7,
  mountLabel = "",
  alignAngleDeg = -90,
  alignShape = "dot",
  showOuterBezel = false,
  outerAccentEmber = false,
  alignAccentEmber = false,
  lugBaseDeg = -30,
}: {
  cx: number;
  cy: number;
  outerR: number;
  innerR: number;
  screwCount?: number;
  screwAngles?: number[];
  contactsPosition?: "bottom" | "top" | "none";
  contactCount?: number;
  sensorW?: number;
  sensorH?: number;
  mountLabel?: string;
  alignAngleDeg?: number;
  alignShape?: "dot" | "bar";
  showOuterBezel?: boolean;
  outerAccentEmber?: boolean;
  alignAccentEmber?: boolean;
  lugBaseDeg?: number;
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

  const pinSpread = 84;
  const pinAngles = Array.from({ length: contactCount }, (_, i) =>
    -pinSpread / 2 + (contactCount > 1 ? (i * pinSpread) / (contactCount - 1) : 0),
  );
  const pinR = innerR - 4.3;
  const alignRad = (alignAngleDeg * Math.PI) / 180;
  const alignDist = outerR - 4.4;
  const alignX = Number((cx + Math.cos(alignRad) * alignDist).toFixed(1));
  const alignY = Number((cy + Math.sin(alignRad) * alignDist).toFixed(1));

  // 3 片内卡口锁定耳（120° 均布）
  const lugR1 = innerR;
  const lugR2 = innerR - 3.2;
  const lugs = [0, 120, 240].map((offset) => {
    const a1 = ((lugBaseDeg + offset - 15) * Math.PI) / 180;
    const a2 = ((lugBaseDeg + offset + 15) * Math.PI) / 180;
    const x1 = (cx + Math.cos(a1) * lugR1).toFixed(1);
    const y1 = (cy + Math.sin(a1) * lugR1).toFixed(1);
    const x2 = (cx + Math.cos(a1) * lugR2).toFixed(1);
    const y2 = (cy + Math.sin(a1) * lugR2).toFixed(1);
    const x3 = (cx + Math.cos(a2) * lugR2).toFixed(1);
    const y3 = (cy + Math.sin(a2) * lugR2).toFixed(1);
    const x4 = (cx + Math.cos(a2) * lugR1).toFixed(1);
    const y4 = (cy + Math.sin(a2) * lugR1).toFixed(1);
    return `M ${x1} ${y1} L ${x2} ${y2} A ${lugR2} ${lugR2} 0 0 1 ${x3} ${y3} L ${x4} ${y4}`;
  });

  // 暗箱遮光内框（比传感器略宽 4.5px）
  const baffleW = Math.min(sensorW + 9, innerR * 1.62);
  const baffleH = Math.min(sensorH + 8, innerR * 1.32);

  return (
    <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {/* ISO 128 中心光轴点划线 */}
      <line
        x1={cx - outerR - 9}
        y1={cy}
        x2={cx + outerR + 9}
        y2={cy}
        strokeWidth="0.38"
        strokeDasharray="7 3 1.2 3"
        opacity="0.3"
      />
      <line
        x1={cx}
        y1={cy - outerR - 9}
        x2={cx}
        y2={cy + outerR + 9}
        strokeWidth="0.38"
        strokeDasharray="7 3 1.2 3"
        opacity="0.3"
      />

      {/* 外凸卡口喉部护环（机身前凸台阶） */}
      {showOuterBezel && (
        <circle
          cx={cx}
          cy={cy}
          r={outerR + 3.8}
          stroke={outerAccentEmber ? "#d3542e" : "currentColor"}
          strokeWidth={outerAccentEmber ? "0.95" : "0.75"}
          opacity={outerAccentEmber ? 0.8 : 0.58}
        />
      )}
      {showOuterBezel && <circle cx={cx} cy={cy} r={outerR + 5.6} strokeWidth="0.4" opacity="0.3" />}

      {/* 金属法兰盘主轮廓 + 外倒角 + 内孔壁 */}
      <circle cx={cx} cy={cy} r={outerR} strokeWidth="1.25" />
      <circle cx={cx} cy={cy} r={outerR - 2.3} strokeWidth="0.45" opacity="0.46" />
      <circle cx={cx} cy={cy} r={innerR} strokeWidth="0.95" />
      <circle cx={cx} cy={cy} r={innerR - 3.2} strokeWidth="0.42" opacity="0.35" />

      {/* 3 片机加工卡口内锁爪 */}
      <g strokeWidth="0.6" opacity="0.58">
        {lugs.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>

      {/* 卡口定位标（圆点 或 佳能 RF 红短条） */}
      {alignShape === "bar" ? (
        <rect
          x={Number((alignX - 3.2).toFixed(1))}
          y={Number((alignY - 1.25).toFixed(1))}
          width="6.4"
          height="2.5"
          rx="0.8"
          fill={alignAccentEmber ? "#d3542e" : "currentColor"}
          stroke="none"
          opacity={alignAccentEmber ? 0.92 : 0.85}
        />
      ) : (
        <circle
          cx={alignX}
          cy={alignY}
          r="2.0"
          fill={alignAccentEmber ? "#d3542e" : "currentColor"}
          stroke="none"
          opacity={alignAccentEmber ? 0.92 : 0.85}
        />
      )}

      {/* 沉头十字螺钉 */}
      <g strokeWidth="0.5" opacity="0.72">
        {screws.map((s, idx) => (
          <g key={idx}>
            <circle cx={s.x} cy={s.y} r="2.15" />
            <line x1={s.x - 1.05} y1={s.y} x2={s.x + 1.05} y2={s.y} />
            <line x1={s.x} y1={s.y - 1.05} x2={s.x} y2={s.y + 1.05} />
          </g>
        ))}
      </g>

      {/* 电子触点台与触点弧 */}
      {contactsPosition !== "none" && (
        <g>
          <path
            d={
              contactsPosition === "top"
                ? `M ${(cx - pinR * 0.72).toFixed(1)} ${(cy - pinR * 0.69).toFixed(1)} A ${pinR} ${pinR} 0 0 1 ${(cx + pinR * 0.72).toFixed(1)} ${(cy - pinR * 0.69).toFixed(1)}`
                : `M ${(cx - pinR * 0.72).toFixed(1)} ${(cy + pinR * 0.69).toFixed(1)} A ${pinR} ${pinR} 0 0 0 ${(cx + pinR * 0.72).toFixed(1)} ${(cy + pinR * 0.69).toFixed(1)}`
            }
            strokeWidth="0.4"
            opacity="0.38"
          />
          <g opacity="0.82">
            {pinAngles.map((deg, idx) => {
              const baseDeg = contactsPosition === "top" ? -90 : 90;
              const rad = ((baseDeg + deg) * Math.PI) / 180;
              const x = Number((cx + Math.cos(rad) * pinR).toFixed(1));
              const y = Number((cy + Math.sin(rad) * pinR).toFixed(1));
              return <circle key={idx} cx={x} cy={y} r="1.05" fill="currentColor" stroke="none" />;
            })}
          </g>
        </g>
      )}

      {/* 暗箱矩形遮光内框 */}
      <rect
        x={Number((cx - baffleW / 2).toFixed(1))}
        y={Number((cy - baffleH / 2).toFixed(1))}
        width={Number(baffleW.toFixed(1))}
        height={Number(baffleH.toFixed(1))}
        rx="2.6"
        strokeWidth="0.52"
        opacity="0.48"
      />

      {/* CMOS 图像传感器框 + 低通滤镜镀膜斜反光线 */}
      <rect
        x={Number((cx - sensorW / 2).toFixed(1))}
        y={Number((cy - sensorH / 2).toFixed(1))}
        width={sensorW}
        height={sensorH}
        rx="1.2"
        strokeWidth="0.92"
        opacity="0.88"
      />
      <rect
        x={Number((cx - sensorW / 2 + 2.4).toFixed(1))}
        y={Number((cy - sensorH / 2 + 2.4).toFixed(1))}
        width={sensorW - 4.8}
        height={sensorH - 4.8}
        strokeWidth="0.4"
        opacity="0.42"
      />
      {/* 两条克制的光学玻璃镀膜反光斜线 */}
      <line
        x1={Number((cx - sensorW * 0.34).toFixed(1))}
        y1={Number((cy - sensorH * 0.36).toFixed(1))}
        x2={Number((cx - sensorW * 0.14).toFixed(1))}
        y2={Number((cy - sensorH * 0.04).toFixed(1))}
        strokeWidth="0.4"
        opacity="0.28"
      />
      <line
        x1={Number((cx - sensorW * 0.25).toFixed(1))}
        y1={Number((cy - sensorH * 0.36).toFixed(1))}
        x2={Number((cx - sensorW * 0.08).toFixed(1))}
        y2={Number((cy - sensorH * 0.1).toFixed(1))}
        strokeWidth="0.35"
        opacity="0.22"
      />

      {mountLabel && (
        <text
          x={cx}
          y={cy - outerR + 9.2}
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="5.2"
          letterSpacing="0.06em"
          fontFamily={CAD_MONO}
          opacity="0.74"
        >
          {mountLabel}
        </text>
      )}
    </g>
  );
}

/** 顶部总宽与右侧总高 ISO 128 尺寸标注链 */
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
    <g stroke="currentColor" strokeWidth="0.5" opacity="0.62">
      <line x1={x1} y1="12" x2={x1} y2={yTop} />
      <line x1={x2} y1="12" x2={x2} y2={yTop} />
      <line
        x1={x1 + 1.5}
        y1="18"
        x2={x2 - 1.5}
        y2="18"
        markerStart={`url(#${arrowId})`}
        markerEnd={`url(#${arrowId})`}
      />
      <text x={midX} y="14" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" fontFamily={CAD_MONO}>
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
        fontSize="7.0"
        fontFamily={CAD_MONO}
      >
        {heightMm}
      </text>
    </g>
  );
}

/**
 * 余弦透视滚花拨盘（CosineDial）：
 * 滚花竖纹按圆柱投影余弦分布（两侧密、中央疏），呈现真实机加工滚花转盘体积感。
 */
function CosineDial({
  x,
  y,
  w,
  h,
  ribs = 12,
  bevel = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  ribs?: number;
  bevel?: boolean;
}) {
  const lines = Array.from({ length: ribs }, (_, i) => {
    const t = (1 - Math.cos((Math.PI * (i + 1)) / (ribs + 1))) / 2;
    return Number((x + t * w).toFixed(1));
  });
  return (
    <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <rect x={x} y={y} width={w} height={h} rx="1.4" strokeWidth="0.92" />
      {bevel && (
        <>
          <line x1={x + 1.2} y1={y + 1.5} x2={x + w - 1.2} y2={y + 1.5} strokeWidth="0.4" opacity="0.45" />
          <line x1={x + 1.2} y1={y + h - 1.5} x2={x + w - 1.2} y2={y + h - 1.5} strokeWidth="0.4" opacity="0.45" />
        </>
      )}
      <g strokeWidth="0.42" opacity="0.72">
        {lines.map((rx, i) => (
          <line key={i} x1={rx} y1={y + (bevel ? 1.8 : 0.9)} x2={rx} y2={y + h - (bevel ? 1.8 : 0.9)} />
        ))}
      </g>
    </g>
  );
}

/** 相机热靴顶轨复用件 */
function HotshoeCap({ cx, y, w = 38, h = 4.5 }: { cx: number; y: number; w?: number; h?: number }) {
  const x = cx - w / 2;
  return (
    <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M ${x} ${y} L ${x + 2} ${y - h} H ${x + w - 2} L ${x + w} ${y}`} strokeWidth="0.88" />
      <line x1={x + 5} y1={y - h + 1.6} x2={x + w - 5} y2={y - h + 1.6} strokeWidth="0.42" opacity="0.52" />
    </g>
  );
}

/**
 * 1. Sony 紧凑平顶微单专利正视蓝图（α7C II / α6700 / ZV-E1）
 * 严格区分三款实机几何：
 * - α7C II：顶置外露模式盘 + U 型前指槽滚轮 + 双 mic 孔 + 橙环超大 E 卡口（占高 86%）
 * - α6700：无外露顶盘 + 更深前指槽 + APS-C 传感器
 * - ZV-E1：极简流线 Vlog 机身（无前拨轮！）+ 顶置内嵌三胶囊定向麦防风网 + W/T 变焦快门环 + 正面水平红 Tally 录制灯 + 顶天立地 E 卡口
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

  // ZV-E1 专用独立专利正视图（121.0 × 71.9mm）
  if (isZv) {
    const bx = 50;
    const bw = 260;
    const by = 60;
    const bh = 154;
    const br = bx + bw;
    const bb = by + bh;
    const mountCx = 197;
    const mountCy = by + bh / 2 + 2;
    const mountR = 67; // 60mm 外径占 71.9mm 机身高度 86%

    return (
      <svg viewBox="0 0 360 258" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
        <defs>
          <CadArrowDef id={arrId} />
        </defs>
        {showDimensions && (
          <BodyDimensions arrowId={arrId} x1={bx} x2={br} yTop={by} yBottom={bb} widthMm="121.0" heightMm="71.9" />
        )}

        <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          {/* 顶部左肩：倾斜快门座 + 标志性 W/T 变焦拨杆环 + 微露红色 REC 录像键 */}
          <path d={`M ${bx + 10} ${by + 3} C ${bx + 15} ${by - 4}, ${bx + 22} ${by - 6}, ${bx + 44} ${by - 6} C ${bx + 54} ${by - 6}, ${bx + 58} ${by - 2}, ${bx + 62} ${by}`} strokeWidth="1.05" />
          {/* 快门键与外圈 W/T 拨杆耳 */}
          <ellipse cx={bx + 34} cy={by - 6.5} rx="11.5" ry="2.6" strokeWidth="0.95" />
          <ellipse cx={bx + 34} cy={by - 7.5} rx="6.2" ry="1.4" strokeWidth="0.58" opacity="0.72" />
          <path d={`M ${bx + 20} ${by - 4} L ${bx + 14} ${by - 5.5} V ${by - 1.5}`} strokeWidth="0.85" />
          {/* 微露红色 REC 录像键 */}
          <rect x={bx + 62} y={by - 4.2} width="12" height="4.2" rx="1.6" stroke="#d3542e" strokeWidth="0.9" opacity="0.86" />

          {/* 顶部居中：内嵌式三胶囊定向麦克风防风网槽 + MI 热靴前沿 */}
          <path d={`M 148 ${by} L 151 ${by - 4.5} H 196 L 199 ${by}`} strokeWidth="0.92" />
          <g strokeWidth="0.4" opacity="0.58">
            {[155, 160, 165, 170, 175, 180, 185, 190].map((x) => (
              <line key={x} x1={x} y1={by - 3.6} x2={x} y2={by - 0.8} />
            ))}
          </g>
          <HotshoeCap cx={224} y={by} w={34} h={3.6} />

          {/* 极简背带孔耳（左侧三角金属环 + 右侧侧穿孔） */}
          <path d={`M ${bx} 88 L ${bx - 6.5} 91 C ${bx - 9} 92.5, ${bx - 9} 99.5, ${bx - 6.5} 101 L ${bx} 104`} strokeWidth="0.88" />
          <circle cx={bx - 4.8} cy="96" r="1.8" strokeWidth="0.55" />
          <path d={`M ${br} 78 L ${br + 6} 80.5 C ${br + 8.5} 82, ${br + 8.5} 88, ${br + 6} 89.5 L ${br} 92`} strokeWidth="0.88" />
          <circle cx={br + 4.6} cy="85" r="1.7" strokeWidth="0.55" />

          {/* 连续流线 ZV-E1 主外轮廓：左肩微低斜切 + 顶部卡口轻微隆起护唇 + 圆润握把底角 */}
          <path
            d={`M ${bx + 7} ${by + 3}
                C ${bx + 22} ${by + 2}, ${bx + 54} ${by + 1}, ${bx + 68} ${by}
                H 156 C 174 ${by - 2.2}, 220 ${by - 2.2}, 238 ${by}
                H ${br - 8} C ${br - 2.5} ${by}, ${br} ${by + 3}, ${br} ${by + 8}
                V ${bb - 9} C ${br} ${bb - 3}, ${br - 3.5} ${bb}, ${br - 9} ${bb}
                H ${bx + 68} C ${bx + 58} ${bb + 2}, ${bx + 20} ${bb + 2.2}, ${bx + 9} ${bb}
                C ${bx + 3} ${bb - 1}, ${bx} ${bb - 4.5}, ${bx} ${bb - 10}
                V ${by + 11} C ${bx} ${by + 5.5}, ${bx + 2.5} ${by + 3.2}, ${bx + 7} ${by + 3} Z`}
            strokeWidth="1.35"
          />

          {/* 左侧平滑弧面 Vlog 握把结构线（ZV-E1 正面无前拨轮！）：顶部指托折面 + 弧形立体高光线 + 内侧包边缝 */}
          <path
            d={`M ${bx + 64} ${by + 1} C ${bx + 67} ${by + 36}, ${bx + 67} ${bb - 34}, ${bx + 63} ${bb}`}
            strokeWidth="0.88"
          />
          <path
            d={`M ${bx + 2} ${by + 18} C ${bx + 22} ${by + 21.5}, ${bx + 46} ${by + 21.5}, ${bx + 65} ${by + 17.5}`}
            strokeWidth="0.65"
            opacity="0.6"
          />
          {/* 握把 3D 曲面高光轮廓线 */}
          <path
            d={`M ${bx + 15} ${by + 28} C ${bx + 12} ${by + 68}, ${bx + 12} ${bb - 44}, ${bx + 16} ${bb - 10}`}
            strokeWidth="0.45"
            strokeDasharray="4 2"
            opacity="0.38"
          />
          <path
            d={`M ${bx + 55} ${by + 28} C ${bx + 58} ${by + 68}, ${bx + 58} ${bb - 44}, ${bx + 54} ${bb - 10}`}
            strokeWidth="0.45"
            opacity="0.34"
          />

          {/* ZV-E1 标志性正面水平红 Tally 录像指示灯（位于握把与卡口左上之间） */}
          <rect
            x={bx + 72}
            y={by + 20}
            width="13.5"
            height="4.2"
            rx="2.1"
            stroke="#d3542e"
            strokeWidth="1.05"
            opacity="0.92"
          />
          <line x1={bx + 75} y1={by + 22.1} x2={bx + 82.5} y2={by + 22.1} stroke="#d3542e" strokeWidth="0.9" opacity="0.7" />

          {/* 7:30 泪滴形镜头释放键 */}
          <path
            d={`M ${mountCx - 60} ${mountCy + 30} C ${mountCx - 69} ${mountCy + 36}, ${mountCx - 67} ${mountCy + 49}, ${mountCx - 56} ${mountCy + 52} L ${mountCx - 46} ${mountCy + 44}`}
            strokeWidth="0.95"
          />
          <path
            d={`M ${mountCx - 58} ${mountCy + 35} C ${mountCx - 63} ${mountCy + 39}, ${mountCx - 61} ${mountCy + 46}, ${mountCx - 55} ${mountCy + 47}`}
            strokeWidth="0.42"
            opacity="0.45"
          />

          {/* 真实位置铭文：左上 SONY、右上 α + ZV-E1 */}
          <text x={bx + 73} y={by + 13.5} fill="currentColor" stroke="none" fontSize="9.2" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
            SONY
          </text>
          <text x={br - 21} y={by + 20} textAnchor="middle" fill="currentColor" stroke="none" fontSize="14.5" fontFamily={CAD_MONO}>
            α
          </text>
          <line x1={br - 34} y1={by + 25} x2={br - 8} y2={by + 25} strokeWidth="0.42" opacity="0.48" />
          <text x={br - 21} y={by + 35} textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontWeight="600" letterSpacing="0.06em" fontFamily={CAD_MONO}>
            {subBadge}
          </text>

          {/* 顶天立地的超大 E-mount 全画幅卡口（无 12 点螺钉冲突） */}
          <PatentMountFlange
            cx={mountCx}
            cy={mountCy}
            outerR={mountR}
            innerR={mountR - 14}
            screwAngles={[-132, -45, 0, 56, 124, 180]}
            contactsPosition="bottom"
            sensorW={62}
            sensorH={41.3}
            mountLabel="E-mount"
            alignAngleDeg={-58}
            showOuterBezel
          />
        </g>

        <text x="180" y="242" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.66">
          SONY {subBadge} · 36×24MM FULL FRAME VLOG
        </text>
      </svg>
    );
  }

  // α7C II & α6700 精密专利正视图（1:1 复刻 a7c2.webp & a6700.webp）
  const bx = 46;
  const bw = 268;
  const by = 58;
  const bh = variant === "a7c2" ? 154 : 152;
  const br = bx + bw;
  const bb = by + bh;
  const mountCx = 198;
  const mountCy = by + bh / 2 + 2;
  const mountR = isFF ? 66 : 64;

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
          widthMm={variant === "a7c2" ? "124.0" : "122.0"}
          heightMm={variant === "a7c2" ? "71.1" : "69.0"}
        />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 左肩微露后波轮 + 倾斜快门座 + 电源环 */}
        <CosineDial x={bx + 6} y={by - 3} w={16} h={5} ribs={6} />
        <path d={`M ${bx + 18} ${by + 2} L ${bx + 24} ${by - 6} H ${bx + 54} L ${bx + 61} ${by}`} strokeWidth="1.05" />
        <ellipse cx={bx + 39} cy={by - 6.5} rx="12" ry="2.7" strokeWidth="0.95" />
        <ellipse cx={bx + 39} cy={by - 7.5} rx="6.8" ry="1.5" strokeWidth="0.58" opacity="0.72" />
        {/* α7C II 标志性外露高滚花模式转盘（带下部挡圈） */}
        {variant === "a7c2" && (
          <g>
            <CosineDial x={bx + 62} y={by - 11} w={40} h={10} ribs={14} bevel />
            <line x1={bx + 64} y1={by - 1} x2={bx + 100} y2={by - 1} strokeWidth="0.7" />
          </g>
        )}

        {/* 顶盖中央微露热靴轨与立体声麦克风双长孔 */}
        <HotshoeCap cx={198} y={by} w={36} h={3.2} />
        <rect x="148" y={by + 3.5} width="8" height="2" rx="1" strokeWidth="0.55" opacity="0.65" />
        <rect x="240" y={by + 3.5} width="8" height="2" rx="1" strokeWidth="0.55" opacity="0.65" />

        {/* 左右金属背带耳环 */}
        <path d={`M ${bx} 82 L ${bx - 6.5} 84.5 C ${bx - 9.5} 86, ${bx - 9.5} 92.5, ${bx - 6.5} 94 L ${bx} 96.5`} strokeWidth="0.88" />
        <circle cx={bx - 5} cy="89.2" r="2.0" strokeWidth="0.55" />
        <path d={`M ${br} 70 L ${br + 6.5} 72.5 C ${br + 9.5} 74, ${br + 9.5} 80.5, ${br + 6.5} 82 L ${br} 84.5`} strokeWidth="0.88" />
        <circle cx={br + 5} cy="77.2" r="2.0" strokeWidth="0.55" />

        {/* 连续机身外轮廓（左肩阶梯台 + 顶盖卡口护沿微拱 + 底部握把弧线） */}
        <path
          d={`M ${bx + 7} ${by + 2.5} H ${bx + 63} L ${bx + 69} ${by}
              H 160 C 178 ${by - 2.2}, 218 ${by - 2.2}, 236 ${by}
              H ${br - 7} C ${br - 2.5} ${by}, ${br} ${by + 2.5}, ${br} ${by + 7}
              V ${bb - 8} C ${br} ${bb - 2.5}, ${br - 3} ${bb}, ${br - 8} ${bb}
              H ${bx + 70} C ${bx + 62} ${bb + 2.2}, ${bx + 18} ${bb + 2.2}, ${bx + 8} ${bb}
              C ${bx + 3} ${bb - 1}, ${bx} ${bb - 4}, ${bx} ${bb - 9}
              V ${by + 9} C ${bx} ${by + 4.5}, ${bx + 3} ${by + 2.5}, ${bx + 7} ${by + 2.5} Z`}
          strokeWidth="1.35"
        />

        {/* α7C II 双色金属顶盖水平分模缝（精确止于卡口外护环外沿） */}
        {variant === "a7c2" && (
          <>
            <line x1={bx + 69} y1={by + 24} x2={mountCx - mountR - 6} y2={by + 24} strokeWidth="0.52" opacity="0.5" />
            <line x1={mountCx + mountR + 6} y1={by + 24} x2={br} y2={by + 24} strokeWidth="0.52" opacity="0.5" />
          </>
        )}

        {/* 左侧立体深握把 + U 型内凹前拨轮槽 + 皮革包裹双缝线 + 曲面轮廓线 */}
        <path d={`M ${bx + 69} ${by} C ${bx + 71} ${by + 44}, ${bx + 71} ${bb - 38}, ${bx + 68} ${bb}`} strokeWidth="0.92" />
        <path d={`M ${bx} ${by + 12} H ${bx + 69}`} strokeWidth="0.62" opacity="0.62" />
        {/* 深 U 型前拨轮凹槽 */}
        <path
          d={`M ${bx + 11} ${by + 12} V ${by + 22} C ${bx + 11} ${by + 26}, ${bx + 58} ${by + 26}, ${bx + 58} ${by + 22} V ${by + 12}`}
          strokeWidth="0.72"
          opacity="0.75"
        />
        <CosineDial x={bx + 16} y={by + 13} w={37} h={8} ribs={13} />
        {/* 指槽下缘高光弧与皮革立体轮廓 */}
        <path d={`M ${bx + 2} ${by + 30} C ${bx + 22} ${by + 34}, ${bx + 49} ${by + 34}, ${bx + 69} ${by + 29}`} strokeWidth="0.72" opacity="0.6" />
        <path
          d={`M ${bx + 12} ${by + 36} C ${bx + 9} ${by + 74}, ${bx + 9} ${bb - 38}, ${bx + 13} ${bb - 9}`}
          strokeWidth="0.45"
          strokeDasharray="4 2"
          opacity="0.36"
        />
        <line x1={bx + 3} y1={bb - 7} x2={bx + 68} y2={bb - 7} strokeWidth="0.5" opacity="0.45" />

        {/* AF 辅助灯 & 7:30 泪滴形镜头释放键 */}
        <circle cx={bx + 79} cy={by + 30} r="3.0" strokeWidth="0.82" />
        <circle cx={bx + 79} cy={by + 30} r="1.2" strokeWidth="0.45" opacity="0.65" />
        <path
          d={`M ${mountCx - 59} ${mountCy + 28} C ${mountCx - 68} ${mountCy + 34}, ${mountCx - 66} ${mountCy + 47}, ${mountCx - 55} ${mountCy + 50} L ${mountCx - 46} ${mountCy + 42}`}
          strokeWidth="0.98"
        />
        <path
          d={`M ${mountCx - 57} ${mountCy + 33} C ${mountCx - 62} ${mountCy + 37}, ${mountCx - 60} ${mountCy + 44}, ${mountCx - 54} ${mountCy + 45}`}
          strokeWidth="0.42"
          opacity="0.45"
        />

        {/* SONY & 右上 α / 7C 标志 */}
        <text x={bx + 76} y={by + 16} fill="currentColor" stroke="none" fontSize="9.8" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          SONY
        </text>
        <text x={br - 24} y={by + 18} textAnchor="middle" fill="currentColor" stroke="none" fontSize="15" fontFamily={CAD_MONO}>
          α
        </text>
        {variant === "a7c2" && (
          <>
            <line x1={br - 36} y1={by + 22.5} x2={br - 12} y2={by + 22.5} strokeWidth="0.45" opacity="0.55" />
            <text x={br - 24} y={by + 33} textAnchor="middle" fill="currentColor" stroke="none" fontSize="8.5" fontWeight="600" fontFamily={CAD_MONO}>
              {subBadge}
            </text>
          </>
        )}

        {/* 占机身高度 86% 的超大 E-mount 卡口（全画幅带标志性橙金环） */}
        <PatentMountFlange
          cx={mountCx}
          cy={mountCy}
          outerR={mountR}
          innerR={mountR - 14}
          screwAngles={[-132, -45, 0, 56, 124, 180]}
          contactsPosition="bottom"
          sensorW={isFF ? 62 : 42}
          sensorH={isFF ? 41.3 : 28}
          mountLabel="E-mount"
          alignAngleDeg={-58}
          showOuterBezel
          outerAccentEmber={isFF}
        />
      </g>

      <text x="180" y="240" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.66">
        SONY α{subBadge} · {isFF ? "36×24MM FF" : "23.5×15.6MM APS-C"}
      </text>
    </svg>
  );
}

/**
 * 2. Sony 专业军舰部微单专利正视蓝图（α7R IV / α7R V / α7 IV / α1）
 * 1:1 复刻 a7r4.jpg & a7r5.webp：
 * 一体化折面梯形 EVF 军舰部及其向下外扩包裹卡口的双侧裙边、双层热靴帽、
 * 左肩后拨盘 + 倾斜快门座 + 高耸滚花模式转盘、U 型凹槽前拨轮 + 深握把竖排红外窗 + 橙金圈 E 卡口。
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
  const isR = cleanBadge.startsWith("7R");
  const shortFront = isR ? "7" : cleanBadge.slice(0, 4);

  return (
    <svg viewBox="0 0 360 264" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={52} x2={308} yTop={34} yBottom={224} widthMm="131.3" heightMm="96.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶部 MI 热靴帽 */}
        <HotshoeCap cx={191} y={42} w={48} h={7} />

        {/* 左肩后置拨盘 + 倾斜快门座 + 高耸双层滚花模式转盘 */}
        <CosineDial x={58} y={68} w={20} h={6} ribs={7} />
        <path d="M 75 76 L 81 66.5 H 105 L 111 76" strokeWidth="1.05" />
        <ellipse cx="93" cy="66.5" rx="11.5" ry="2.8" strokeWidth="0.95" />
        <ellipse cx="93" cy="65.6" rx="6.5" ry="1.5" strokeWidth="0.55" opacity="0.7" />
        <CosineDial x={112} y={56} w={37} h={14} ribs={14} bevel />
        <rect x="115" y="70" width="31" height="4" strokeWidth="0.7" />

        {/* 左右三角背带金属耳环 */}
        <path d="M 52 83 L 43 87 C 41 88.5, 41 94.5, 43 96 L 52 99" strokeWidth="0.9" />
        <circle cx="46" cy="91.5" r="2.2" strokeWidth="0.55" />
        <path d="M 308 83 L 317 87 C 319 88.5, 319 94.5, 317 96 L 308 99" strokeWidth="0.9" />
        <circle cx="314" cy="91.5" r="2.2" strokeWidth="0.55" />

        {/* 一体化连续外轮廓：梯形 EVF 军舰部流畅衔接左右双肩与圆角机身底缘 */}
        <path
          d="M 60 76 H 146 L 157 42 H 225 L 236 76 H 300
             C 305 76, 308 79.5, 308 86 V 212
             C 308 219.5, 302.5 224, 295 224 H 118
             C 110 225.5, 68 225.5, 60 224
             C 54.5 223, 52 219, 52 212 V 86
             C 52 79.5, 55 76, 60 76 Z"
          strokeWidth="1.35"
        />

        {/* 军舰部内部折面结构线与向下外扩包裹卡口的双侧裙边 */}
        <path d="M 150 69 H 232" strokeWidth="0.62" opacity="0.6" />
        <path d="M 146 76 L 136 96 M 236 76 L 246 96" strokeWidth="0.82" opacity="0.72" />
        <path d="M 154 50 L 146 76 M 228 50 L 236 76" strokeWidth="0.45" opacity="0.4" />
        <text x="191" y="61" textAnchor="middle" fill="currentColor" stroke="none" fontSize="11" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          SONY
        </text>

        {/* 深邃立体握把 + U 型前拨轮凹槽 + 竖排胶囊红外窗 + 3D 皮革轮廓 */}
        <path d="M 118 76 C 120 116, 120 184, 117 224" strokeWidth="0.95" />
        <line x1="52" y1="88" x2="119" y2="88" strokeWidth="0.58" opacity="0.55" />
        <path d="M 66 82 V 93 C 66 96.5, 108 96.5, 108 93 V 82" strokeWidth="0.7" opacity="0.72" />
        <CosineDial x={70} y={83} w={34} h={8} ribs={12} />
        <path d="M 54 102 C 74 106, 100 106, 119 101" strokeWidth="0.75" opacity="0.62" />
        {/* 握把红外接收窗 */}
        <rect x="81" y="114" width="7.2" height="16.5" rx="3.6" strokeWidth="0.88" />
        <rect x="82.8" y="116" width="3.6" height="12.5" rx="1.8" strokeWidth="0.42" opacity="0.55" />
        {/* 握把立体高光弧与底座分界 */}
        <path d="M 63 108 C 60 144, 60 184, 64 214" strokeWidth="0.45" strokeDasharray="4 2" opacity="0.36" />
        <line x1="55" y1="217" x2="117" y2="217" strokeWidth="0.52" opacity="0.48" />

        {/* AF 辅助灯 & 7:30 泪滴释放键 */}
        <circle cx="131" cy="88" r="3.6" strokeWidth="0.88" />
        <circle cx="131" cy="88" r="1.5" strokeWidth="0.48" opacity="0.68" />
        <path d="M 134 182 C 125 188, 127 200, 138 203 L 147 195" strokeWidth="0.98" />
        <path d="M 136 187 C 131 191, 133 197, 139 198" strokeWidth="0.42" opacity="0.45" />

        {/* 右上 α + 金属框 7R 铭牌（R 带 Ember 红） */}
        <text x="279" y="102" textAnchor="middle" fill="currentColor" stroke="none" fontSize="15.5" fontFamily={CAD_MONO}>
          α
        </text>
        <rect x="265" y="108" width="28" height="14" rx="2" strokeWidth="0.65" opacity="0.72" />
        {isR ? (
          <>
            <text x="275.5" y="118.2" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.2" fontWeight="600" fontFamily={CAD_MONO}>
              {shortFront}
            </text>
            <text x="283.5" y="118.2" textAnchor="middle" fill="#d3542e" stroke="none" fontSize="9.2" fontWeight="700" fontFamily={CAD_MONO}>
              R
            </text>
          </>
        ) : (
          <text x="279" y="118.2" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8.8" fontWeight="600" fontFamily={CAD_MONO}>
            {shortFront}
          </text>
        )}

        {/* 占主体高 85% 的橙金环全画幅 E-mount 卡口 */}
        <PatentMountFlange
          cx={191}
          cy={154}
          outerR={63}
          innerR={49}
          screwAngles={[-132, -45, 0, 56, 124, 180]}
          contactsPosition="bottom"
          sensorW={60}
          sensorH={40}
          mountLabel="E-mount"
          alignAngleDeg={-58}
          showOuterBezel
          outerAccentEmber
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.66">
        SONY α{cleanBadge} · 36×24MM FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 3. Fujifilm GFX100 II / GFX100S II 中画幅专利正视蓝图
 * 1:1 复刻 gfx1002.jpg：
 * 标志性斜切多面体左肩 + 倾斜圆快门座、宽肩折面梯形 EVF 军舰部、右肩单大模式拨盘与大圆同步/AF 灯、
 * 左侧圆 Fn 键 + 斜置 7:30 释放键槽、超大外凸台阶 G 卡口与 44×33mm 中画幅传感器。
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
        <BodyDimensions arrowId={arrId} x1={48} x2={312} yTop={36} yBottom={222} widthMm="150.0" heightMm="104.2" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶热靴微露 & 右肩单大滚花模式拨盘 */}
        <HotshoeCap cx={194} y={41} w={42} h={5} />
        <CosineDial x={256} y={53} w={44} h={10} ribs={14} bevel />
        <line x1="259" y1="63" x2="297" y2="63" strokeWidth="0.7" />

        {/* 左右圆环背带耳 */}
        <circle cx="42" cy="75" r="5.2" strokeWidth="0.92" />
        <circle cx="42" cy="75" r="2.2" strokeWidth="0.52" />
        <circle cx="318" cy="75" r="5.2" strokeWidth="0.92" />
        <circle cx="318" cy="75" r="2.2" strokeWidth="0.52" />

        {/* 连续一体中画幅外轮廓：左斜切快门肩 → 水平顶肩 → 折面梯形 EVF 军舰部 → 右肩阶梯 → 敦实机身 */}
        <path
          d="M 50 86 L 64 60 H 114 L 122 68 H 142 L 159 41 H 229 L 246 65 H 302
             C 308 65, 312 69, 312 76 V 212
             C 312 218.5, 307.5 222, 301 222 H 60
             C 53.5 222, 50 218, 50 211 Z"
          strokeWidth="1.35"
        />

        {/* 军舰部折面斜线与前额 FUJIFILM */}
        <path d="M 148 68 L 140 84 M 240 65 L 248 84" strokeWidth="0.72" opacity="0.62" />
        <line x1="152" y1="67" x2="236" y2="67" strokeWidth="0.52" opacity="0.5" />
        <text x="194" y="59.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.4" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          FUJIFILM
        </text>

        {/* 左斜切肩部倾斜圆快门座 + 电源拨杆 + 斜切折面线 */}
        <ellipse cx="90" cy="64" rx="14.5" ry="4.5" strokeWidth="0.98" />
        <ellipse cx="90" cy="63" rx="6.8" ry="2.2" strokeWidth="0.65" />
        <path d="M 50 86 L 68 83 H 116 L 122 68" strokeWidth="0.72" opacity="0.68" />
        {/* 标志性金属顶盖与蒙皮水平阶梯缝 + 嵌入式前滚轮 */}
        <line x1="50" y1="93" x2="132" y2="93" strokeWidth="0.75" opacity="0.68" />
        <line x1="258" y1="93" x2="312" y2="93" strokeWidth="0.75" opacity="0.68" />
        <CosineDial x={66} y={85} w={34} h={6.8} ribs={11} />
        {/* 立体握把曲线与底脚微凸 */}
        <path d="M 116 93 C 118 134, 117 184, 114 222" strokeWidth="0.78" opacity="0.6" />
        <path d="M 60 104 C 57 142, 57 182, 62 212" strokeWidth="0.45" strokeDasharray="4 2" opacity="0.34" />
        <line x1="53" y1="216" x2="309" y2="216" strokeWidth="0.52" opacity="0.46" />

        {/* 左侧圆 Fn 键 + 7:30 斜向凹槽释放键 + 右上大圆同步/AF 辅助灯 */}
        <circle cx="122" cy="142" r="7.2" strokeWidth="0.98" />
        <circle cx="122" cy="142" r="4.6" strokeWidth="0.48" opacity="0.55" />
        <path d="M 135 178 C 122 186, 121 202, 134 208 C 141 210, 148 205, 152 199" strokeWidth="0.88" opacity="0.75" />
        <circle cx="136" cy="195" r="5.6" strokeWidth="0.98" />
        <circle cx="288" cy="79" r="6.2" strokeWidth="0.95" />
        <circle cx="288" cy="79" r="3.2" strokeWidth="0.62" opacity="0.72" />

        {/* 超大外凸 G-mount 卡口 + 44×33mm 中画幅传感器 */}
        <PatentMountFlange
          cx={196}
          cy={148}
          outerR={70}
          innerR={56}
          screwAngles={[0, 60, 120, 180, 240, 300]}
          contactsPosition="bottom"
          contactCount={12}
          sensorW={68}
          sensorH={51}
          alignAngleDeg={-148}
          alignAccentEmber
          showOuterBezel
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.66">
        FUJIFILM {cleanModel} · 44×33MM MEDIUM FORMAT
      </text>
    </svg>
  );
}

/**
 * 4. Panasonic LUMIX S1R II / S5 II 专利正视蓝图
 * 1:1 复刻 S1R2.png & s52.png：
 * 硬朗折面军舰部（LUMIX 下方带标志性水平散热进气格栅缝）、左右双带锁高耸滚花大拨盘（右盘底红环）、
 * 左肩悬臂式前倾大快门台、右侧横缝背带耳、9:30 & 7:30 双圆键、L 卡口（顶部触点 + 5 螺钉 + 7:30 红点）、
 * S1R II 独有右下大红 REC 键（S5 II 干净饰皮无红键）。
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
  const hasMark2 = cleanBadge.endsWith(" II");
  const mainModel = hasMark2 ? cleanBadge.slice(0, -3) : cleanBadge;

  return (
    <svg viewBox="0 0 360 264" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={55} x2={305} yTop={32} yBottom={224} widthMm="134.3" heightMm="102.3" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶热靴帽 */}
        <HotshoeCap cx={191} y={38} w={42} h={5.5} />

        {/* 左模式大滚花转盘（带中心锁钮与底座挡圈） */}
        <rect x="123" y="48" width="12" height="4.5" rx="1" strokeWidth="0.78" />
        <CosineDial x={109} y={52.5} w={40} h={13.5} ribs={14} bevel />
        <line x1="112" y1="66" x2="146" y2="66" strokeWidth="0.7" />

        {/* 右驱动大滚花转盘（带中心锁钮 + 底部标志性 Ember 红圈） */}
        <rect x="253" y="48" width="12" height="4.5" rx="1" strokeWidth="0.78" />
        <CosineDial x={238} y={52.5} w={43} h={11.5} ribs={14} bevel />
        <rect x="240" y="64.5" width="39" height="4.8" rx="0.8" stroke="#d3542e" strokeWidth="1.2" opacity="0.9" />

        {/* 右侧松下标志性横缝背带耳 */}
        <path d="M 305 83 L 315 80.5 L 315 84.5 L 305 88" strokeWidth="0.95" />

        {/* 连续一体硬朗折面 LUMIX 外轮廓 */}
        <path
          d="M 55 86 C 55 77, 60 72, 68 70 H 104 L 111 75 H 146
             L 159 38 H 223 L 236 75 H 297
             C 302 75, 305 78.5, 305 84 V 214
             C 305 220, 300 224, 293 224 H 66
             C 59.5 224, 55 220, 55 213 Z"
          strokeWidth="1.35"
        />

        {/* 军舰部折面双翼 + LUMIX + 下方标志性水平散热格栅缝 */}
        <path d="M 152 66 H 230" strokeWidth="0.62" opacity="0.6" />
        <rect x="163" y="70" width="56" height="3.2" rx="1.4" strokeWidth="0.58" opacity="0.68" />
        <path d="M 146 75 L 136 96 M 236 75 L 246 96" strokeWidth="0.85" opacity="0.72" />
        <text x="191" y="59" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.8" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          LUMIX
        </text>

        {/* 左肩悬臂式前倾大快门与前拨盘环 + 握把过桥折面 */}
        <ellipse cx="86" cy="70" rx="15" ry="5.2" strokeWidth="1.05" />
        <ellipse cx="86" cy="69" rx="9.5" ry="3.2" strokeWidth="0.72" />
        <path d="M 55 88 C 72 93, 99 93, 115 88" strokeWidth="0.85" opacity="0.72" />
        <path d="M 55 96 C 72 100, 99 100, 115 95" strokeWidth="0.58" opacity="0.52" />
        <path d="M 115 75 C 117 116, 117 184, 114 224" strokeWidth="0.92" />
        <path d="M 65 104 C 62 142, 62 182, 66 214" strokeWidth="0.45" strokeDasharray="4 2" opacity="0.34" />
        <line x1="58" y1="217" x2="302" y2="217" strokeWidth="0.52" opacity="0.45" />

        {/* 卡口左侧双圆键（9:30 释放键 + 7:30 大 Fn 键带护圈） */}
        <circle cx="123" cy="129" r="7.0" strokeWidth="0.98" />
        <circle cx="123" cy="129" r="4.5" strokeWidth="0.45" opacity="0.5" />
        <circle cx="131" cy="186" r="10.2" strokeWidth="0.65" opacity="0.62" />
        <circle cx="131" cy="186" r="7.6" strokeWidth="1.02" />

        {/* 右上状态指示灯 + S1R II / S5 II 徽标 */}
        <circle cx="268" cy="84" r="1.8" strokeWidth="0.65" opacity="0.65" />
        <circle cx="282" cy="84" r="2.6" strokeWidth="0.78" />
        <rect x="259" y="94" width="38" height="13.5" rx="1.8" strokeWidth="0.65" opacity="0.75" />
        {hasMark2 ? (
          <>
            <text x="273" y="103.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" fontWeight="600" fontFamily={CAD_MONO}>
              {mainModel}
            </text>
            <text x="289" y="103.5" textAnchor="middle" fill="#d3542e" stroke="none" fontSize="7.2" fontWeight="700" fontFamily={CAD_MONO}>
              II
            </text>
          </>
        ) : (
          <text x="278" y="103.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" fontWeight="600" fontFamily={CAD_MONO}>
            {cleanBadge}
          </text>
        )}

        {/* S1R II 独有右下大红 REC 键 */}
        {showRecButton && (
          <g>
            <circle cx="282" cy="193" r="10.8" strokeWidth="0.98" />
            <circle cx="282" cy="193" r="7.2" stroke="#d3542e" strokeWidth="1.25" opacity="0.92" />
            <circle cx="282" cy="193" r="4.6" fill="#d3542e" stroke="none" opacity="0.18" />
          </g>
        )}

        {/* 占主体高 86% 的 L 卡口（顶部电子触点 + 5 错位螺钉 + 7:30 红点） */}
        <PatentMountFlange
          cx={191}
          cy={153}
          outerR={63}
          innerR={50}
          screwAngles={[-132, -62, 0, 52, 168]}
          contactsPosition="top"
          contactCount={10}
          sensorW={60}
          sensorH={40}
          alignAngleDeg={136}
          alignAccentEmber
          showOuterBezel
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.66">
        LUMIX {cleanBadge} · L-MOUNT FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 5. Fujifilm X-E4 极简机加工平板旁轴专利正视蓝图
 * 1:1 复刻 X-E4（121.3 × 72.9mm）：零凸起锐角直面机加工铝顶盖、顶/底精密双分模线、
 * 曝光补偿盘 + 螺纹快门键 + 快门速度盘 + 嵌入式热靴、占机身高度 83% 且微偏右的 X 卡口。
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
        {/* 顶盖机加工三件套 + 嵌入式热靴 */}
        <CosineDial x={64} y={48} w={23} h={10} ribs={9} bevel />
        <rect x="92" y="51" width="14" height="7" rx="1.2" strokeWidth="0.95" />
        <line x1="99" y1="45" x2="99" y2="51" strokeWidth="1.2" />
        <line x1="96.5" y1="45" x2="101.5" y2="45" strokeWidth="0.9" />
        <CosineDial x={112} y={46} w={37} h={12} ribs={13} bevel />
        <HotshoeCap cx={198} y={58} w={42} h={5} />

        {/* 左右极简侧穿背带孔 */}
        <rect x="48.5" y="75" width="3.5" height="13" rx="1.2" strokeWidth="0.82" />
        <rect x="308" y="75" width="3.5" height="13" rx="1.2" strokeWidth="0.82" />

        {/* 极简锐角 CNC 铝平板外廓（256 × 154） */}
        <rect x="52" y="58" width="256" height="154" rx="4.5" strokeWidth="1.35" />
        {/* 顶盖斜倒角高光线 + 金属顶盖与饰皮双分模线 + 底盖分模线 */}
        <line x1="56" y1="61.5" x2="304" y2="61.5" strokeWidth="0.42" opacity="0.4" />
        <line x1="52" y1="88" x2="140" y2="88" strokeWidth="0.88" />
        <line x1="258" y1="88" x2="308" y2="88" strokeWidth="0.88" />
        <line x1="52" y1="90.5" x2="138" y2="90.5" strokeWidth="0.38" opacity="0.42" />
        <line x1="260" y1="90.5" x2="308" y2="90.5" strokeWidth="0.38" opacity="0.42" />
        <line x1="52" y1="201" x2="308" y2="201" strokeWidth="0.72" opacity="0.65" />

        {/* 左前嵌入式小滚轮 + 右上 AF 辅助灯 + 8 点钟护圈释放钮 */}
        <rect x="64" y="95" width="26" height="8" rx="2" strokeWidth="0.52" opacity="0.55" />
        <CosineDial x={66} y={96} w={22} h={6} ribs={8} />
        <circle cx="284" cy="99" r="3.4" strokeWidth="0.85" />
        <circle cx="284" cy="99" r="1.4" strokeWidth="0.45" opacity="0.65" />
        <circle cx="122" cy="166" r="7.2" strokeWidth="0.58" opacity="0.55" />
        <circle cx="122" cy="166" r="4.8" strokeWidth="0.95" />

        {/* 顶盖铭文：左上 X-E4，右上 FUJIFILM */}
        <text x="68" y="77.5" fill="currentColor" stroke="none" fontSize="8.2" letterSpacing="0.14em" fontFamily={CAD_MONO} opacity="0.86">
          {cleanModel}
        </text>
        <text x="294" y="77.5" textAnchor="end" fill="currentColor" stroke="none" fontSize="9.2" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          FUJIFILM
        </text>

        {/* 占机身高度 83% 的超大 X-mount 卡口 */}
        <PatentMountFlange
          cx={199}
          cy={142}
          outerR={63}
          innerR={49}
          screwAngles={[45, 135, 225, 315]}
          contactsPosition="bottom"
          sensorW={43}
          sensorH={28.5}
          alignAngleDeg={-90}
          alignAccentEmber
          showOuterBezel
        />
      </g>

      <text x="180" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.66">
        FUJIFILM {cleanModel} · X-MOUNT APS-C
      </text>
    </svg>
  );
}

/**
 * 6. Sony NEX-7 经典 Tri-Navi 低矮镁合金微单专利正视蓝图
 * 1:1 复刻 120.0 × 67.0mm：极低矮楔形机身、前凸深弧厚握把、顶置内闪盖缝 + Tri-Navi 双金属转盘、
 * 顶底几乎突破机身的超大 E 卡口（88% 机身高度）。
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
        <BodyDimensions arrowId={arrId} x1={51} x2={309} yTop={60} yBottom={206} widthMm="120.0" heightMm="67.0" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶置内闪弹出盖 + Tri-Navi 双滚花转盘 + 斜快门 */}
        <path d="M 164 62 L 167 56.5 H 215 L 218 62" strokeWidth="0.92" />
        <line x1="170" y1="59" x2="212" y2="59" strokeWidth="0.42" opacity="0.5" />
        <CosineDial x={62} y={53} w={26} h={9} ribs={9} bevel />
        <CosineDial x={93} y={54.5} w={24} h={7.5} ribs={9} />

        {/* 左右侧背带穿耳 */}
        <path d="M 51 82 L 45 84.5 V 92.5 L 51 95" strokeWidth="0.85" />
        <path d="M 309 82 L 315 84.5 V 92.5 L 309 95" strokeWidth="0.85" />

        {/* 低矮锐角镁合金机身（顶底卡口位略微外拱包覆） */}
        <path
          d="M 51 70 C 51 64.5, 55 62, 61 62 H 158 C 176 59.5, 216 59.5, 234 62 H 302
             C 306.5 62, 309 65, 309 70 V 198
             C 309 203.5, 305 206, 299 206 H 112
             C 96 208.5, 68 208.5, 58 206 C 53 205, 51 201, 51 195 Z"
          strokeWidth="1.35"
        />
        {/* 标志性大幅前凸深握把曲面轮廓 + 斜切顶台 */}
        <path d="M 108 62 C 115 104, 115 164, 108 206" strokeWidth="1.0" />
        <path d="M 51 82 C 70 86, 94 86, 112 81" strokeWidth="0.72" opacity="0.68" />
        <path d="M 62 90 C 59 126, 59 166, 63 198" strokeWidth="0.45" strokeDasharray="4 2" opacity="0.36" />
        <line x1="258" y1="82" x2="309" y2="82" strokeWidth="0.52" opacity="0.5" />

        <text x="118" y="76" fill="currentColor" stroke="none" fontSize="9.2" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          SONY
        </text>
        <text x="296" y="76" textAnchor="end" fill="currentColor" stroke="none" fontSize="7.6" letterSpacing="0.1em" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>
        <circle cx="288" cy="96" r="2.8" strokeWidth="0.82" />
        <path d="M 134 176 C 126 181, 128 191, 137 194 L 145 187" strokeWidth="0.95" />

        {/* 占高 88% 的超大 E-mount 卡口 */}
        <PatentMountFlange
          cx={196}
          cy={135}
          outerR={64}
          innerR={50}
          screwAngles={[-132, -45, 0, 56, 124, 180]}
          contactsPosition="bottom"
          sensorW={42}
          sensorH={28}
          mountLabel="E-mount"
          alignAngleDeg={-58}
          showOuterBezel
        />
      </g>

      <text x="180" y="232" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.66">
        SONY {cleanModel} · TRI-NAVI APS-C
      </text>
    </svg>
  );
}

/**
 * 7. Xiaomi 15 徕卡三摄方阵影像手机背面专利正视蓝图
 * 官方真实尺寸：71.2 × 152.3mm（机身宽 122、高 261）。
 * 含 CNC 倒角边框、天线断口、火山口双阶徕卡 Deco、多环嵌套镜组与镀膜反光弧。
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
        {/* 外框 + 玻璃背板微倒角 + 天线注塑断口 */}
        <rect x="69" y="30" width="122" height="261" rx="20" strokeWidth="1.35" />
        <rect x="73" y="34" width="114" height="253" rx="16.5" strokeWidth="0.48" opacity="0.45" />
        <line x1="69" y1="62" x2="73" y2="62" strokeWidth="0.7" opacity="0.55" />
        <line x1="187" y1="62" x2="191" y2="62" strokeWidth="0.7" opacity="0.55" />
        <line x1="69" y1="258" x2="73" y2="258" strokeWidth="0.7" opacity="0.55" />
        <line x1="187" y1="258" x2="191" y2="258" strokeWidth="0.7" opacity="0.55" />
        {/* 侧键（音量连键 + 电源键） */}
        <rect x="191" y="84" width="2.2" height="32" rx="1" strokeWidth="0.9" />
        <rect x="191" y="126" width="2.2" height="17" rx="1" strokeWidth="0.9" />

        {/* 左上火山口双阶 LEICA 方形 Deco */}
        <rect x="77.5" y="39.5" width="66" height="66" rx="15.5" strokeWidth="0.52" opacity="0.48" />
        <rect x="80" y="42" width="61" height="61" rx="13.5" strokeWidth="1.2" />
        <rect x="83" y="45" width="55" height="55" rx="11" strokeWidth="0.5" opacity="0.55" />

        {[
          { cx: 97, cy: 59, r: 9.2 },
          { cx: 124, cy: 59, r: 9.2 },
          { cx: 97, cy: 86, r: 9.2 },
        ].map((l, idx) => (
          <g key={idx}>
            <circle cx={l.cx} cy={l.cy} r={l.r} strokeWidth="1.05" />
            <circle cx={l.cx} cy={l.cy} r={l.r - 2.6} strokeWidth="0.55" opacity="0.75" />
            <circle cx={l.cx} cy={l.cy} r={l.r - 5.2} strokeWidth="0.7" opacity="0.82" />
            <circle cx={l.cx} cy={l.cy} r="1.7" strokeWidth="0.5" opacity="0.65" />
            <path d={`M ${l.cx - 3.6} ${l.cy - 2.2} A 4.2 4.2 0 0 1 ${l.cx + 1.8} ${l.cy - 3.8}`} strokeWidth="0.42" opacity="0.5" />
          </g>
        ))}

        {/* 右下闪光灯 + 激光对焦传感器 + 居中 LEICA */}
        <circle cx="124" cy="86" r="5.2" strokeWidth="0.8" />
        <circle cx="124" cy="86" r="2.2" strokeWidth="0.55" opacity="0.72" />
        <circle cx="124" cy="74" r="1.2" fill="currentColor" stroke="none" opacity="0.6" />
        <text x="110.5" y="74.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.9" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.86">
          LEICA
        </text>
        <text x="130" y="116" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.4" letterSpacing="0.06em" fontFamily={CAD_MONO} opacity="0.58">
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
 * 8. Xiaomi 10 Ultra 潜望四摄旗舰手机背面专利正视蓝图
 * 官方真实尺寸：75.0 × 162.4mm（机身宽 120、高 260）。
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
        <rect x="74" y="34" width="112" height="252" rx="16" strokeWidth="0.48" opacity="0.45" />
        <rect x="190" y="84" width="2.2" height="32" rx="1" strokeWidth="0.9" />
        <rect x="190" y="126" width="2.2" height="17" rx="1" strokeWidth="0.9" />

        {/* 竖向双阶陶瓷矩阵 Deco */}
        <rect x="78.5" y="40.5" width="46" height="112" rx="12" strokeWidth="0.5" opacity="0.45" />
        <rect x="80.5" y="42.5" width="42" height="108" rx="10.5" strokeWidth="1.15" />

        {/* 顶部潜望 120× 棱镜银环模块 */}
        <rect x="87" y="48.5" width="29" height="22" rx="6" strokeWidth="1.05" />
        <rect x="93" y="53" width="17" height="13" rx="2.8" strokeWidth="0.75" />
        <rect x="97" y="56" width="9" height="7" rx="1.4" strokeWidth="0.48" opacity="0.72" />

        {[85, 110, 134].map((cy, idx) => (
          <g key={idx}>
            <circle cx="101.5" cy={cy} r="9.4" strokeWidth="1.0" />
            <circle cx="101.5" cy={cy} r="6.4" strokeWidth="0.58" opacity="0.78" />
            <circle cx="101.5" cy={cy} r="2.6" strokeWidth="0.55" opacity="0.72" />
            <path d={`M 98 ${cy - 3.6} A 4.4 4.4 0 0 1 103.5 ${cy - 4.2}`} strokeWidth="0.4" opacity="0.48" />
          </g>
        ))}

        {/* 右侧 120X 铭文、双色温灯、激光对焦条 */}
        <text x="129" y="59" fill="currentColor" stroke="none" fontSize="6.4" fontWeight="600" letterSpacing="0.08em" fontFamily={CAD_MONO} opacity="0.82">
          120X
        </text>
        <text x="129" y="67.5" fill="currentColor" stroke="none" fontSize="4.6" letterSpacing="0.04em" fontFamily={CAD_MONO} opacity="0.58">
          12-120MM
        </text>
        <circle cx="135" cy="86" r="4.2" strokeWidth="0.82" />
        <circle cx="135" cy="86" r="1.6" strokeWidth="0.45" opacity="0.65" />
        <rect x="133" y="99" width="4.2" height="14" rx="2.1" strokeWidth="0.75" opacity="0.75" />

        <text x="130" y="264" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.6" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.72">
          {cleanModel}
        </text>
      </g>
    </svg>
  );
}

/**
 * 9. LG G8 ThinQ 纯平无凸起横排三摄手机背面专利正视蓝图
 * 官方真实尺寸：71.8 × 151.9mm（机身宽 123、高 260）。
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
        <BodyDimensions arrowId={arrId} x1={68.5} x2={191.5} yTop={30} yBottom={290} widthMm="71.8" heightMm="151.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <rect x="68.5" y="30" width="123" height="260" rx="20" strokeWidth="1.35" />
        <rect x="72.5" y="34" width="115" height="252" rx="17" strokeWidth="0.48" opacity="0.45" />
        <rect x="66.5" y="80" width="2" height="20" rx="0.9" strokeWidth="0.85" />
        <rect x="66.5" y="106" width="2" height="20" rx="0.9" strokeWidth="0.85" />
        <rect x="191.5" y="96" width="2" height="19" rx="0.9" strokeWidth="0.85" />

        {/* 纯平玻璃内嵌横排三摄跑道框 */}
        <rect x="86" y="72" width="88" height="25" rx="12.5" strokeWidth="0.72" strokeDasharray="3.2 2" opacity="0.72" />
        {[101, 122, 143].map((cx, idx) => (
          <g key={idx}>
            <circle cx={cx} cy="84.5" r="7.4" strokeWidth="1.0" />
            <circle cx={cx} cy="84.5" r="4.2" strokeWidth="0.58" opacity="0.76" />
            <circle cx={cx} cy="84.5" r="1.6" strokeWidth="0.45" opacity="0.65" />
          </g>
        ))}
        <circle cx="161" cy="84.5" r="3.4" strokeWidth="0.8" />
        <circle cx="161" cy="84.5" r="1.2" strokeWidth="0.45" opacity="0.6" />

        {/* 经典中置后置指纹凹环 */}
        <circle cx="130" cy="118" r="10.2" strokeWidth="1.0" />
        <circle cx="130" cy="118" r="7.2" strokeWidth="0.48" opacity="0.58" />

        <text x="130" y="264" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.8" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.72">
          {cleanModel}
        </text>
      </g>
    </svg>
  );
}

/**
 * 10. Leica M11 经典黄铜旁轴专利正视蓝图
 * 1:1 复刻 139.0 × 80.0mm：
 * 标志性胶囊半圆弧两端、机加工黄铜顶盖/底盖双分模线、三联旁轴光学窗（带内部透镜框与竖纹采光窗）、
 * 左上经典红点 Leica 徽标、取景线框预览拨杆、护圈镜头释放键、无触点 M 卡口。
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
  const cleanModel = model.trim().toUpperCase().slice(0, 14) || "LEICA M11";

  return (
    <svg viewBox="0 0 360 258" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={44} x2={316} yTop={56} yBottom={212} widthMm="139.0" heightMm="80.0" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶盖精密拨盘：电源环快门 + 快门速度盘 + 热靴 + 右侧拔升式 ISO 拨盘 */}
        <rect x="85" y="48" width="14" height="8" rx="1.2" strokeWidth="0.95" />
        <line x1="92" y1="43" x2="92" y2="48" strokeWidth="1.2" />
        <line x1="89.5" y1="43" x2="94.5" y2="43" strokeWidth="0.85" />
        <CosineDial x={106} y={46} w={31} h={10} ribs={11} bevel />
        <HotshoeCap cx={191} y={56} w={38} h={5} />
        <CosineDial x={260} y={47} w={27} h={9} ribs={10} bevel />

        {/* 左右背带保护环与护垫 */}
        <circle cx="41.5" cy="86" r="4.2" strokeWidth="0.88" />
        <circle cx="41.5" cy="86" r="1.8" strokeWidth="0.5" />
        <circle cx="318.5" cy="86" r="4.2" strokeWidth="0.88" />
        <circle cx="318.5" cy="86" r="1.8" strokeWidth="0.5" />

        {/* 经典半圆胶囊两端机身（272 × 156） */}
        <rect x="44" y="56" width="272" height="156" rx="28" strokeWidth="1.35" />
        {/* 顶盖斜倒角线 + 黄铜顶盖分模线 + 经典可拆底盖分模线 */}
        <path d="M 64 59.5 H 296" strokeWidth="0.42" opacity="0.42" />
        <line x1="44" y1="98" x2="138" y2="98" strokeWidth="0.95" />
        <line x1="246" y1="98" x2="316" y2="98" strokeWidth="0.95" />
        <line x1="44" y1="100.5" x2="136" y2="100.5" strokeWidth="0.38" opacity="0.4" />
        <line x1="248" y1="100.5" x2="316" y2="100.5" strokeWidth="0.38" opacity="0.4" />
        <line x1="51" y1="199" x2="309" y2="199" strokeWidth="0.72" opacity="0.65" />

        {/* 三联旁轴光学窗（右大取景窗带反射斜线 / 中右竖纹采光窗 / 测距小方窗） */}
        <rect x="252" y="67" width="32" height="23" rx="3" strokeWidth="1.1" />
        <rect x="256.5" y="71.5" width="23" height="14" rx="1.2" strokeWidth="0.6" opacity="0.75" />
        <line x1="260" y1="73.5" x2="266" y2="83.5" strokeWidth="0.4" opacity="0.35" />
        <rect x="210" y="69.5" width="28" height="17" rx="2" strokeWidth="0.95" />
        <g strokeWidth="0.42" opacity="0.55">
          {[215, 219.5, 224, 228.5, 233].map((x) => (
            <line key={x} x1={x} y1="71.5" x2={x} y2="84.5" />
          ))}
        </g>
        <rect x="147" y="71" width="14" height="14" rx="1.8" strokeWidth="0.95" />
        <rect x="150" y="74" width="8" height="8" rx="1" strokeWidth="0.45" opacity="0.55" />

        {/* 左上经典圆形 Leica 红标 */}
        <circle cx="88" cy="78.5" r="9.5" stroke="#d3542e" strokeWidth="1.15" opacity="0.92" />
        <circle cx="88" cy="78.5" r="7.8" stroke="#d3542e" strokeWidth="0.42" opacity="0.5" />
        <text x="88" y="81.2" textAnchor="middle" fill="#d3542e" stroke="none" fontSize="5.2" fontWeight="600" fontFamily={CAD_MONO} opacity="0.92">
          Leica
        </text>

        {/* 经典取景线框预览拨杆 & 护圈镜头释放键 */}
        <circle cx="114" cy="113" r="3.6" strokeWidth="0.88" />
        <path d="M 114 116.6 V 136 L 122 142" strokeWidth="1.15" />
        <circle cx="122" cy="176" r="7.2" strokeWidth="0.75" opacity="0.68" />
        <circle cx="122" cy="176" r="4.4" strokeWidth="0.98" />

        {/* 占高 78% 的 M 卡口（4 螺钉 + 无触点 + 12 点红标） */}
        <PatentMountFlange
          cx={192}
          cy={148}
          outerR={60}
          innerR={47}
          screwAngles={[45, 135, 225, 315]}
          contactsPosition="none"
          sensorW={58}
          sensorH={38.7}
          alignAngleDeg={-90}
          alignAccentEmber
        />
      </g>

      <text x="180" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.66">
        {cleanModel} · RANGEFINDER 36×24MM
      </text>
    </svg>
  );
}

/**
 * 11. Hasselblad X2D 100C 北欧 CNC 铣削铝块中画幅专利正视蓝图
 * 1:1 复刻 148.5 × 106.0mm：斜切左握把与标志性橙环圆快门台、建筑感锐角梯形军舰部、
 * 极简斜切肩棱与拉丝面板、内嵌竖条自定义键、北欧 H 铭牌、超大 XCD 44×33mm 卡口。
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
        <BodyDimensions arrowId={arrId} x1={50} x2={310} yTop={36} yBottom={222} widthMm="148.5" heightMm="106.0" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶热靴槽微露 */}
        <HotshoeCap cx={193} y={37} w={36} h={3.5} />

        {/* 左右 CNC 凹嵌背带钉 */}
        <rect x="47" y="88" width="3" height="10" rx="1" strokeWidth="0.85" />
        <rect x="310" y="88" width="3" height="10" rx="1" strokeWidth="0.85" />

        {/* 一体化 CNC 铣削铝块连续外轮廓：斜切左肩台 → 锐角梯形军舰部 → 平直右肩 */}
        <path
          d="M 50 84 C 50 79, 53 75, 56 72 L 70 55 H 112 L 122 70 H 148
             L 160 37 H 226 L 238 70 H 302
             C 307 70, 310 74, 310 79 V 214
             C 310 219, 306 222, 300 222 H 60
             C 54 222, 50 218, 50 212 Z"
          strokeWidth="1.35"
        />

        {/* 军舰部建筑感折面线与 HASSELBLAD 铭文 */}
        <line x1="154" y1="67" x2="232" y2="67" strokeWidth="0.52" opacity="0.5" />
        <path d="M 148 70 L 142 84 M 238 70 L 244 84" strokeWidth="0.65" opacity="0.52" />
        <text x="193" y="57.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontWeight="600" letterSpacing="0.18em" fontFamily={CAD_MONO}>
          HASSELBLAD
        </text>

        {/* 左肩斜坡凹座 + 标志性橙圈大圆快门 */}
        <path d="M 54 78 H 114 L 122 70" strokeWidth="0.65" opacity="0.58" />
        <circle cx="88" cy="64" r="6.8" stroke="#d3542e" strokeWidth="1.15" opacity="0.9" />
        <circle cx="88" cy="64" r="3.4" strokeWidth="0.72" />

        {/* CNC 立体握把界线 + 嵌入式滚花前拨盘 + 握把侧长条自定义键 + 镜头释放钮 */}
        <path d="M 114 70 C 116 116, 116 184, 113 222" strokeWidth="0.88" />
        <CosineDial x={64} y={84} w={35} h={7} ribs={12} />
        <path d="M 52 96 C 72 99, 96 99, 114 95" strokeWidth="0.62" opacity="0.52" />
        <path d="M 62 104 C 59 142, 59 182, 63 212" strokeWidth="0.45" strokeDasharray="4 2" opacity="0.34" />
        <rect x="119" y="130" width="5.8" height="20" rx="2.8" strokeWidth="0.88" />
        <circle cx="128" cy="192" r="5.2" strokeWidth="0.92" />
        <line x1="54" y1="216" x2="306" y2="216" strokeWidth="0.48" opacity="0.45" />

        {/* 右上极简 H 徽标 */}
        <text x="286" y="100" textAnchor="middle" fill="currentColor" stroke="none" fontSize="12" fontWeight="600" fontFamily={CAD_MONO}>
          H
        </text>

        {/* 超大 XCD 中画幅卡口（44×33mm 传感器） */}
        <PatentMountFlange
          cx={194}
          cy={148}
          outerR={68}
          innerR={54}
          screwAngles={[0, 60, 120, 180, 240, 300]}
          contactsPosition="bottom"
          contactCount={10}
          sensorW={66}
          sensorH={49.5}
          alignAngleDeg={-90}
          alignAccentEmber
          showOuterBezel
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.66">
        HASSELBLAD {cleanModel} · 44×33MM
      </text>
    </svg>
  );
}

/**
 * 12. Canon EOS R6 Mark II / EOS R5 专利正视蓝图
 * 彻底重绘为真实佳能 EOS R 标志性「一体化流线溜肩轮廓」：
 * - 宽大柔顺穹顶五棱镜无缝滑落至左右圆润肩部（绝非平顶硬扣半圆！）
 * - 左侧经典前倾快门斜台 + 凹嵌横置主拨盘 + 饱满弧面握把包胶轮廓与指槽
 * - 右肩模式拨盘 + 拍照/录像拨杆台阶、右上经典双行 EOS / R6 II 铭牌
 * - 54mm 外凸 RF 大卡口（12 点标志性红色短横条定位标、4 螺钉、12 底部触点、左景深预览键、3 点钟曲面大椭圆释放键）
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
        <BodyDimensions arrowId={arrId} x1={48} x2={312} yTop={35} yBottom={223} widthMm="138.4" heightMm="98.4" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 多功能热靴盖微露于五棱镜穹顶 */}
        <HotshoeCap cx={190} y={40} w={36} h={4.5} />

        {/* 右肩滚花模式转盘（带中心锁钮）与外沿斜台 */}
        <rect x="262" y="59" width="11" height="3.5" rx="1" strokeWidth="0.72" />
        <CosineDial x={250} y={62.5} w={35} h={10.5} ribs={12} bevel />

        {/* 左侧斜肩上的倾斜快门键与 M-Fn 微露 */}
        <path d="M 67 69 C 72 61, 83 59, 98 60 C 107 60.5, 112 65, 116 71" strokeWidth="1.05" />
        <ellipse cx="89" cy="61.5" rx="12" ry="3.2" strokeWidth="0.95" />
        <ellipse cx="89" cy="60.6" rx="6.6" ry="1.7" strokeWidth="0.55" opacity="0.68" />

        {/* 左右内嵌佳能竖向背带穿孔耳 */}
        <path d="M 48 93 L 44.5 96 V 108 L 48 111" strokeWidth="0.88" />
        <path d="M 312 93 L 315.5 96 V 108 L 312 111" strokeWidth="0.88" />

        {/* 佳能标志性连续一体化流线溜肩外轮廓（无任何生硬折角！） */}
        <path
          d="M 48 104
             C 48 84, 52 73, 64 69
             C 78 65, 102 67, 118 71
             C 127 73, 134 69, 141 58
             C 150 44, 165 38.5, 190 38.5
             C 215 38.5, 230 44, 239 58
             C 246 69, 252 73, 266 73
             H 294
             C 305 73, 312 80, 312 92
             V 204
             C 312 216, 303 223, 289 223
             H 71
             C 56 223, 48 216, 48 203 Z"
          strokeWidth="1.35"
        />

        {/* 五棱镜穹顶流线腰线与两侧柔顺过渡裙弧 */}
        <path d="M 142 74 C 166 70, 214 70, 238 74" strokeWidth="0.58" opacity="0.55" />
        <path d="M 134 72 C 131 82, 128 92, 126 102" strokeWidth="0.68" opacity="0.55" />
        <path d="M 246 72 C 249 82, 252 92, 254 102" strokeWidth="0.68" opacity="0.55" />
        <text x="190" y="61" textAnchor="middle" fill="currentColor" stroke="none" fontSize="11.2" fontWeight="600" letterSpacing="0.1em" fontFamily={CAD_MONO}>
          Canon
        </text>

        {/* 佳能标志性圆润大握把：上沿曲面 + 凹嵌横置主拨盘 + S 形包胶贴合缝 + 立体高光线 */}
        <path d="M 114 71 C 119 108, 118 178, 110 223" strokeWidth="0.95" />
        <path d="M 52 84 C 72 80, 96 81, 115 86" strokeWidth="0.62" opacity="0.55" />
        <path d="M 65 78 C 76 76, 94 76, 104 78 V 89 C 94 91, 76 91, 65 89 Z" strokeWidth="0.68" opacity="0.68" />
        <CosineDial x={67} y={79.5} w={35} h={8} ribs={12} />
        {/* 握把食指凹槽弧线与 3D 曲面高光线 */}
        <path d="M 50 100 C 68 106, 98 106, 116 99" strokeWidth="0.72" opacity="0.58" />
        <path d="M 61 108 C 57 146, 58 184, 65 214" strokeWidth="0.45" strokeDasharray="4 2" opacity="0.36" />
        <path d="M 102 108 C 105 146, 104 184, 99 214" strokeWidth="0.4" opacity="0.3" />

        {/* 自拍/AF 辅助灯 + 7:30 景深预览键 + 3 点钟经典曲面大椭圆释放键 */}
        <circle cx="127" cy="88" r="2.7" strokeWidth="0.8" />
        <circle cx="129" cy="186" r="6.4" strokeWidth="0.92" />
        <circle cx="129" cy="186" r="3.8" strokeWidth="0.45" opacity="0.5" />
        <path d="M 262 138 C 266 138, 270 142, 270 151 C 270 160, 266 164, 262 164 C 259 164, 258 160, 258 151 C 258 142, 259 138, 262 138 Z" strokeWidth="0.98" />
        <line x1="264" y1="143" x2="264" y2="159" strokeWidth="0.48" opacity="0.52" />

        {/* 右上佳能经典双行 EOS / R6 II 铭牌 */}
        <text x="282" y="96" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.6" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.78">
          EOS
        </text>
        <text x="282" y="108" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.4" fontWeight="600" letterSpacing="0.06em" fontFamily={CAD_MONO}>
          {shortBadge}
        </text>

        {/* 54mm 大口径 RF 卡口（12 点标志性红色短横条 + 4 螺钉 + 12 底部触点） */}
        <PatentMountFlange
          cx={190}
          cy={152}
          outerR={64}
          innerR={50}
          screwAngles={[45, 135, 225, 315]}
          contactsPosition="bottom"
          contactCount={12}
          sensorW={60}
          sensorH={40}
          alignAngleDeg={-90}
          alignShape="bar"
          alignAccentEmber
          showOuterBezel
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.66">
        CANON {cleanModel} · RF MOUNT 54MM
      </text>
    </svg>
  );
}

/**
 * 13. Nikon Z8 / Z9 / Z6 III 专利正视蓝图
 * 1:1 复刻尼康 Z8（144.0 × 118.5mm）：
 * 高耸锐利折面五棱镜 + 热靴护盖、右肩四叶模式钮转盘、左肩斜坡快门 + 内凹副指令盘 + 经典尼康弯曲红标、
 * 卡口左缘 Fn1/Fn2 双长条自定义键、右侧大释放钮 + 对焦模式键、占主体高 87% 的 55mm 超大 Z 卡口。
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
  const cleanModel = model.replace(/^nikon\s+/i, "").trim().toUpperCase().slice(0, 8) || "Z8";

  return (
    <svg viewBox="0 0 360 268" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={52} x2={308} yTop={30} yBottom={230} widthMm="144.0" heightMm="118.5" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶部热靴轨 + 右肩高耸三叶/四叶控制转盘 */}
        <HotshoeCap cx={188} y={36} w={42} h={5.5} />
        <CosineDial x={248} y={62} w={39} h={13} ribs={13} bevel />
        <line x1="252" y1="60" x2="283" y2="60" strokeWidth="0.72" />

        {/* 左右金属背带三角耳 */}
        <path d="M 52 94 L 44 98 V 108 L 52 112" strokeWidth="0.88" />
        <path d="M 308 94 L 316 98 V 108 L 308 112" strokeWidth="0.88" />

        {/* 连续一体硬朗尼康 Z8 外轮廓：斜切左快门肩 → 高耸锐角五棱镜 → 平直右肩 */}
        <path
          d="M 52 90 C 52 82, 56 77, 63 75 L 72 64 H 108 L 116 77 H 146
             L 162 36 H 214 L 230 77 H 297
             C 304 77, 308 81, 308 88 V 218
             C 308 225, 303 230, 296 230 H 64
             C 56.5 230, 52 225, 52 218 Z"
          strokeWidth="1.35"
        />

        {/* 五棱镜硬朗折面与 Nikon 铭文 */}
        <path d="M 155 68 H 221" strokeWidth="0.58" opacity="0.55" />
        <path d="M 146 77 L 138 92 M 230 77 L 238 92" strokeWidth="0.72" opacity="0.6" />
        <text x="188" y="59" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.8" fontWeight="600" letterSpacing="0.1em" fontFamily={CAD_MONO}>
          Nikon
        </text>

        {/* 左肩倾斜快门与开关环 + 内凹横置副指令盘 */}
        <ellipse cx="90" cy="65" rx="12" ry="3.2" strokeWidth="0.95" />
        <path d="M 52 88 H 116" strokeWidth="0.6" opacity="0.55" />
        <CosineDial x={67} y={85} w={34} h={7} ribs={11} />
        <path d="M 116 77 C 119 120, 118 188, 114 230" strokeWidth="0.95" />

        {/* 尼康标志性优雅细长弧形红标（紧贴副指令盘下方，沿握把内缘流畅下收） */}
        <path
          d="M 76 101 C 86 100, 96 101, 105 103.5 C 103 112, 100 122, 97.5 130 C 96 121, 96 112, 95 107 C 89 105, 82 104, 76 101 Z"
          stroke="#d3542e"
          strokeWidth="1.1"
          fill="#d3542e"
          fillOpacity="0.14"
          opacity="0.92"
        />
        <path d="M 62 112 C 59 152, 59 190, 64 220" strokeWidth="0.45" strokeDasharray="4 2" opacity="0.35" />

        {/* 卡口左缘 Fn1 / Fn2 双长条指触键 + 右侧大释放钮 + 右下对焦模式键 */}
        <rect x="119" y="138" width="6.2" height="17" rx="2.6" strokeWidth="0.92" />
        <rect x="119" y="160" width="6.2" height="17" rx="2.6" strokeWidth="0.92" />
        <circle cx="261" cy="156" r="6.8" strokeWidth="0.98" />
        <circle cx="261" cy="156" r="4.0" strokeWidth="0.48" opacity="0.55" />
        <circle cx="277" cy="206" r="7.4" strokeWidth="0.95" />
        <circle cx="277" cy="206" r="4.4" strokeWidth="0.48" opacity="0.52" />

        {/* 右上 AF 辅助灯 & 型号铭文 */}
        <circle cx="256" cy="95" r="3.2" strokeWidth="0.82" />
        <text x="281" y="100" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.2" fontWeight="600" letterSpacing="0.06em" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>

        {/* 超大 55mm Z 卡口（顶部电子触点 + 4 螺钉 + 约 10 点白点） */}
        <PatentMountFlange
          cx={188}
          cy={158}
          outerR={66}
          innerR={52}
          screwAngles={[45, 135, 225, 315]}
          contactsPosition="top"
          contactCount={11}
          sensorW={60}
          sensorH={40}
          alignAngleDeg={-122}
          showOuterBezel
        />
      </g>

      <text x="180" y="250" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.66">
        NIKON {cleanModel} · Z-MOUNT 55MM
      </text>
    </svg>
  );
}

/**
 * 14. Ricoh GR III / GR IIIx 口袋街拍相机专利正视蓝图
 * 1:1 复刻 109.4 × 61.9mm：极简镁合金小机身、右侧微凸立体握把包胶、
 * 双阶可伸缩 18.3mm f/2.8 镜头筒 + 标志性双片自动镜头帘 + 环形弧面文字（零重叠！）。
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
  const arcId = `rgr-arc-${uid}`;
  const cleanModel = model.replace(/^ricoh\s+/i, "").trim().toUpperCase().slice(0, 10) || "GR III";
  const isX = cleanModel.includes("X");

  return (
    <svg viewBox="0 0 360 250" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
        <path id={arcId} d="M 157 136 A 40 40 0 0 1 237 136" />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={48} x2={312} yTop={62} yBottom={211} widthMm="109.4" heightMm="61.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 极简快门椭圆键 + 嵌入式模式盘 + 贴平热靴 */}
        <ellipse cx="83" cy="59.5" rx="12" ry="3.2" strokeWidth="1.0" />
        <CosineDial x={118} y={55.5} w={27} h={6.5} ribs={10} />
        <HotshoeCap cx={197} y={62} w={36} h={3.5} />

        {/* 镁合金口袋机身（264 × 149） */}
        <path
          d="M 58 62 H 302 C 308 62, 312 66.5, 312 72 V 201
             C 312 207, 308 211, 302 211 H 58
             C 52 211, 48 207, 48 201 V 72
             C 48 66.5, 52 62, 58 62 Z"
          strokeWidth="1.35"
        />
        {/* 左侧立体包胶握把分模线与微凹曲面 */}
        <path d="M 98 62 C 102 104, 102 168, 98 211" strokeWidth="0.92" />
        <path d="M 59 74 C 56 112, 56 160, 59 198" strokeWidth="0.45" strokeDasharray="4 2" opacity="0.34" />
        <line x1="296" y1="62" x2="296" y2="211" strokeWidth="0.52" opacity="0.42" />

        {/* 经典左下 GR 铭文 + 右上 RICOH 与 AF 辅助灯 */}
        <text x="73" y="192" textAnchor="middle" fill="currentColor" stroke="none" fontSize="11.5" fontWeight="600" letterSpacing="0.08em" fontFamily={CAD_MONO}>
          GR
        </text>
        <text x="285" y="81" textAnchor="end" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.82">
          RICOH
        </text>
        <circle cx="282" cy="96" r="3.4" strokeWidth="0.85" />

        {/* 多阶定焦镜筒（含可拆前饰环 + 内双片镜头护帘 + 环形弧面铭文，绝不穿透圆环！） */}
        <circle cx="197" cy="136" r="62" strokeWidth="1.3" />
        <circle cx="197" cy="136" r="56.5" strokeWidth="0.55" opacity="0.62" />
        <circle cx="197" cy="136" r="47" strokeWidth="1.05" />
        <circle cx="197" cy="136" r="32.5" strokeWidth="0.95" />
        <circle cx="197" cy="136" r="24" strokeWidth="0.62" opacity="0.65" />
        <circle cx="197" cy="136" r="14" strokeWidth="0.55" opacity="0.52" />
        {/* 前镜片镀膜斜反射线 */}
        <path d="M 186 127 A 14 14 0 0 1 203 123" strokeWidth="0.52" opacity="0.45" />
        {/* 环形弧面铭文 */}
        <text fill="currentColor" stroke="none" fontSize="5.0" letterSpacing="0.08em" fontFamily={CAD_MONO} opacity="0.8">
          <textPath href={`#${arcId}`} startOffset="50%" textAnchor="middle">
            {isX ? "GR LENS 26.1mm 1:2.8" : "GR LENS 18.3mm 1:2.8"}
          </textPath>
        </text>
      </g>

      <text x="180" y="234" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.66">
        RICOH {cleanModel} · {isX ? "40MM EQ. APS-C" : "28MM EQ. APS-C"}
      </text>
    </svg>
  );
}

/**
 * 15. SIGMA fp / fp L 模块化极简全画幅电影微单专利正视蓝图
 * 1:1 复刻 112.6 × 69.9mm：精密 CNC 压铸铝方砖、两侧 1/4" 扩展螺孔凸台与多道散热鳍片槽、
 * 顶置 CINE | STILL 拨杆 + 快门滚轮 + 红色 REC 键微露、几乎顶天立地的 L 卡口。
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
        <BodyDimensions arrowId={arrId} x1={55} x2={305} yTop={54} yBottom={209} widthMm="112.6" heightMm="69.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶置拨轮 + 红圈 REC 键 + CINE/STILL 滑动开关 */}
        <CosineDial x={68} y={46} w={26} h={8} ribs={9} />
        <rect x="99" y="49" width="12" height="5" rx="1.4" stroke="#d3542e" strokeWidth="0.92" opacity="0.88" />
        <rect x="122" y="48.5" width="32" height="5.5" rx="1.8" strokeWidth="0.88" />
        <line x1="138" y1="48.5" x2="138" y2="54" strokeWidth="0.65" />
        <text x="138" y="44.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.0" letterSpacing="0.12em" fontFamily={CAD_MONO} opacity="0.78">
          CINE | STILL
        </text>

        {/* 左侧可拆扩展握把凸块 & 两侧 1/4"-20 电影附件螺纹孔座 */}
        <rect x="49" y="92" width="6" height="20" rx="1.5" strokeWidth="0.88" />
        <circle cx="52" cy="102" r="2.0" strokeWidth="0.55" />
        <rect x="46" y="117" width="9" height="82" rx="2.5" strokeWidth="1.05" />
        <rect x="305" y="92" width="6" height="20" rx="1.5" strokeWidth="0.88" />
        <circle cx="308" cy="102" r="2.0" strokeWidth="0.55" />

        {/* 极简硬朗 CNC 铝砖机身（250 × 155） */}
        <rect x="55" y="54" width="250" height="155" rx="4.5" strokeWidth="1.35" />
        <rect x="58.5" y="57.5" width="243" height="148" rx="2.5" strokeWidth="0.4" opacity="0.34" />

        {/* 标志性两侧散热鳍片水平刻槽 */}
        <g strokeWidth="0.68" opacity="0.62">
          {[78, 86, 94, 152, 160, 168, 176, 184, 192].map((y) => (
            <g key={y}>
              <line x1="55" y1={y} x2="67" y2={y} />
              <line x1="293" y1={y} x2="305" y2={y} />
            </g>
          ))}
        </g>

        <text x="69" y="71" fill="currentColor" stroke="none" fontSize="9.4" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          SIGMA
        </text>
        <text x="291" y="71" textAnchor="end" fill="currentColor" stroke="none" fontSize="8.2" letterSpacing="0.08em" fontFamily={CAD_MONO} opacity="0.85">
          {cleanModel.replace(/^SIGMA\s*/i, "") || "fp L"}
        </text>
        {/* 镜头释放键 */}
        <circle cx="114" cy="176" r="5.2" strokeWidth="0.9" />

        {/* 几乎顶天立地的 L-mount 卡口 */}
        <PatentMountFlange
          cx={182}
          cy={134}
          outerR={66}
          innerR={52}
          screwAngles={[-132, -62, 0, 52, 168]}
          contactsPosition="top"
          contactCount={10}
          sensorW={60}
          sensorH={40}
          alignAngleDeg={136}
          alignAccentEmber
          showOuterBezel
        />
      </g>

      <text x="180" y="236" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.66">
        {cleanModel} · L-MOUNT MODULAR FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 16. Fujifilm X-T5 复古三拨盘微单专利正视蓝图
 * 1:1 复刻 129.5 × 91.0mm：
 * 经典单反风格折面镁合金五棱镜 + 热靴、三颗双层复古滚花拨盘（EC / 快门速度 / ISO）+ 螺纹快门、
 * 左握把前指令盘 + 右下精致 S/C/M 对焦模式拨杆圆盘 + X-mount 卡口。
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
        <BodyDimensions arrowId={arrId} x1={52} x2={308} yTop={36} yBottom={216} widthMm="129.5" heightMm="91.0" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶部热靴帽 */}
        <HotshoeCap cx={190} y={40} w={36} h={4} />

        {/* 经典复古双层三拨盘（左：曝光补偿盘 + 螺纹快门 + 快门速度/测光盘；右：ISO/驱动盘） */}
        <CosineDial x={61} y={59} w={22} h={11} ribs={8} bevel />
        <rect x="88" y="61" width="13" height="9" rx="1.2" strokeWidth="0.95" />
        <line x1="94.5" y1="54.5" x2="94.5" y2="61" strokeWidth="1.2" />
        <line x1="92" y1="54.5" x2="97" y2="54.5" strokeWidth="0.88" />
        <CosineDial x={106} y={55} w={35} h={13} ribs={12} bevel />
        <rect x="109" y="68" width="29" height="4" strokeWidth="0.65" />
        <CosineDial x={245} y={55} w={36} h={13} ribs={12} bevel />
        <rect x="248" y="68" width="30" height="4" strokeWidth="0.65" />

        {/* 左右背带保护环 */}
        <circle cx="48" cy="86" r="3.6" strokeWidth="0.82" />
        <circle cx="312" cy="86" r="3.6" strokeWidth="0.82" />

        {/* 连续一体复古五棱镜 + 镁合金机身（256 × 144，总高 180） */}
        <path
          d="M 59 72 H 146 L 160 40 H 220 L 234 72 H 301
             C 305.5 72, 308 75.5, 308 80 V 208
             C 308 213, 304 216, 298 216 H 62
             C 56 216, 52 213, 52 208 V 80
             C 52 75.5, 54.5 72, 59 72 Z"
          strokeWidth="1.35"
        />

        {/* 五棱镜折面与 FUJIFILM 铭文 */}
        <line x1="152" y1="67" x2="228" y2="67" strokeWidth="0.52" opacity="0.52" />
        <text x="190" y="59" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.8" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          FUJIFILM
        </text>

        {/* 经典双色顶盖分模线 + 底盖线 + 立体握把 */}
        <line x1="52" y1="95" x2="136" y2="95" strokeWidth="0.88" />
        <line x1="244" y1="95" x2="308" y2="95" strokeWidth="0.88" />
        <line x1="52" y1="205" x2="308" y2="205" strokeWidth="0.68" opacity="0.62" />
        <path d="M 105 95 C 107 132, 107 174, 104 205" strokeWidth="0.88" />
        <path d="M 62 114 C 59 144, 59 174, 62 198" strokeWidth="0.45" strokeDasharray="4 2" opacity="0.34" />
        <CosineDial x={67} y={102} w={25} h={6.5} ribs={9} />

        {/* 8 点钟护圈释放键 + 右上同步盖与 X-T5 + 右下经典 S/C/M 对焦模式拨杆 */}
        <circle cx="118" cy="172" r="5.2" strokeWidth="0.95" />
        <circle cx="284" cy="112" r="5.6" strokeWidth="0.88" />
        <circle cx="284" cy="112" r="2.6" strokeWidth="0.52" opacity="0.65" />
        <text x="294" y="88" textAnchor="end" fill="currentColor" stroke="none" fontSize="8.2" fontWeight="600" letterSpacing="0.1em" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>
        {/* 精致 S/C/M 对焦选择圆盘与斜切指针拨耳 */}
        <g>
          <circle cx="282" cy="182" r="9.2" strokeWidth="0.88" />
          <circle cx="282" cy="182" r="5.2" strokeWidth="0.55" opacity="0.65" />
          <path d="M 288 175 L 294 169 L 296 171 L 290 177" strokeWidth="0.88" />
          <text x="270" y="176" textAnchor="end" fill="currentColor" stroke="none" fontSize="4.6" fontFamily={CAD_MONO} opacity="0.72">S</text>
          <text x="268" y="185" textAnchor="end" fill="currentColor" stroke="none" fontSize="4.6" fontFamily={CAD_MONO} opacity="0.72">C</text>
          <text x="271" y="194" textAnchor="end" fill="currentColor" stroke="none" fontSize="4.6" fontFamily={CAD_MONO} opacity="0.72">M</text>
        </g>

        <PatentMountFlange
          cx={190}
          cy={148}
          outerR={61}
          innerR={48}
          screwAngles={[45, 135, 225, 315]}
          contactsPosition="bottom"
          sensorW={43}
          sensorH={28.5}
          alignAngleDeg={-90}
          alignAccentEmber
          showOuterBezel
        />
      </g>

      <text x="180" y="242" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.66">
        FUJIFILM {cleanModel} · X-MOUNT APS-C
      </text>
    </svg>
  );
}

/**
 * 17. Fujifilm X100VI 固定镜头混合旁轴街拍机专利正视蓝图
 * 1:1 复刻 128.0 × 74.8mm：
 * 右上大混合 OVF/EVF 取景窗（含内光学折射窗框）+ 矩形闪光灯窗 + 经典正面 OVF 拨杆（带中心 Fn 键）、
 * 固定 23mm F2 镜筒（含两侧光圈拨耳 + 环形弧面 SUPER EBC FUJINON 23mm 1:2 铭文，零重叠！）。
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
  const arcId = `fx100-arc-${uid}`;
  const cleanModel = model.replace(/^fujifilm\s+/i, "").trim().toUpperCase().slice(0, 10) || "X100VI";

  return (
    <svg viewBox="0 0 360 258" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
        <path id={arcId} d="M 157 146 A 35 35 0 0 1 227 146" />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={48} x2={312} yTop={58} yBottom={212} widthMm="128.0" heightMm="74.8" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 复古三件套顶盖拨盘 + 热靴 */}
        <CosineDial x={62} y={49} w={22} h={9} ribs={8} bevel />
        <rect x="91" y="51" width="13" height="7" rx="1.2" strokeWidth="0.95" />
        <line x1="97.5" y1="45" x2="97.5" y2="51" strokeWidth="1.2" />
        <line x1="95" y1="45" x2="100" y2="45" strokeWidth="0.85" />
        <CosineDial x={111} y={47} w={35} h={11} ribs={12} bevel />
        <HotshoeCap cx={192} y={58} w={36} h={4.8} />

        {/* 左右背带环 */}
        <circle cx="44.5" cy="84" r="3.5" strokeWidth="0.82" />
        <circle cx="315.5" cy="84" r="3.5" strokeWidth="0.82" />

        {/* 经典旁轴机身（264 × 154） */}
        <rect x="48" y="58" width="264" height="154" rx="10" strokeWidth="1.35" />
        <line x1="54" y1="61.5" x2="306" y2="61.5" strokeWidth="0.4" opacity="0.38" />
        <line x1="48" y1="95" x2="132" y2="95" strokeWidth="0.92" />
        <line x1="252" y1="95" x2="312" y2="95" strokeWidth="0.92" />
        <line x1="48" y1="200" x2="312" y2="200" strokeWidth="0.68" opacity="0.62" />
        <path d="M 96 95 C 98 132, 98 172, 95 200" strokeWidth="0.68" opacity="0.48" />

        {/* 右上混合 OVF/EVF 大取景窗 + 矩形闪光灯窗 + AF 辅助灯 + 经典 OVF 拨杆 */}
        <rect x="255" y="65.5" width="33" height="23" rx="3.2" strokeWidth="1.12" />
        <rect x="260.5" y="70" width="22" height="14" rx="1.4" strokeWidth="0.62" opacity="0.76" />
        <line x1="264" y1="72" x2="270" y2="82" strokeWidth="0.4" opacity="0.35" />
        <rect x="219" y="70.5" width="24" height="12" rx="2.2" strokeWidth="0.92" />
        <line x1="223" y1="76.5" x2="239" y2="76.5" strokeWidth="0.45" opacity="0.52" />
        <circle cx="118" cy="76" r="3.2" strokeWidth="0.82" />
        {/* 经典混合取景器切换拨杆（带中心 Fn 键） */}
        <circle cx="118" cy="112" r="4.8" strokeWidth="0.92" />
        <circle cx="118" cy="112" r="2.2" strokeWidth="0.52" opacity="0.65" />
        <path d="M 118 116.8 V 134 L 126 140" strokeWidth="1.2" />

        {/* 固定 23mm F2 镜筒（含两侧光圈滚花耳 + 环形弧面铭文，绝不穿透圆环！） */}
        <circle cx="192" cy="146" r="60" strokeWidth="1.35" />
        <rect x="127.5" y="138" width="4.5" height="16" rx="1.6" strokeWidth="0.92" />
        <rect x="252" y="138" width="4.5" height="16" rx="1.6" strokeWidth="0.92" />
        <circle cx="192" cy="146" r="53.5" strokeWidth="0.72" strokeDasharray="2 2" opacity="0.7" />
        <circle cx="192" cy="146" r="42" strokeWidth="1.05" />
        <circle cx="192" cy="146" r="28" strokeWidth="0.92" />
        <circle cx="192" cy="146" r="17" strokeWidth="0.65" opacity="0.7" />
        <circle cx="192" cy="146" r="9.5" strokeWidth="0.48" opacity="0.48" />
        <path d="M 183 139 A 12 12 0 0 1 198 135" strokeWidth="0.5" opacity="0.45" />
        <text fill="currentColor" stroke="none" fontSize="4.8" letterSpacing="0.06em" fontFamily={CAD_MONO} opacity="0.82">
          <textPath href={`#${arcId}`} startOffset="50%" textAnchor="middle">
            SUPER EBC FUJINON 23mm 1:2
          </textPath>
        </text>
      </g>

      <text x="180" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.66">
        FUJIFILM {cleanModel} · HYBRID OVF/EVF
      </text>
    </svg>
  );
}

/**
 * 18. Nikon Zf 复古 FM2 风格全画幅机身专利正视蓝图
 * 1:1 复刻 144.0 × 103.0mm：尖锐经典 FM2 折面五棱镜、三颗高耸黄铜滚花拨盘（EC / 快门速度 / ISO）、
 * 极简微凸饰皮握把条 + 小竖前拨盘 + 小圆 Fn 键 + 55mm 超大 Z 卡口。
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
        <BodyDimensions arrowId={arrId} x1={49} x2={311} yTop={34} yBottom={223} widthMm="144.0" heightMm="103.0" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶热靴帽 */}
        <HotshoeCap cx={192} y={37} w={36} h={4} />

        {/* 三颗高耸黄铜拨盘（左 EC + 螺纹快门 + 快门速度盘；右 ISO 盘） */}
        <CosineDial x={56} y={59} w={22} h={11} ribs={8} bevel />
        <rect x="84" y="61" width="12" height="9" rx="1.2" strokeWidth="0.95" />
        <line x1="90" y1="54.5" x2="90" y2="61" strokeWidth="1.2" />
        <line x1="87.5" y1="54.5" x2="92.5" y2="54.5" strokeWidth="0.88" />
        <CosineDial x={102} y={54} w={36} h={16} ribs={13} bevel />
        <CosineDial x={246} y={54} w={37} h={16} ribs={13} bevel />

        {/* 左右背带环 */}
        <circle cx="45.5" cy="90" r="3.6" strokeWidth="0.85" />
        <circle cx="314.5" cy="90" r="3.6" strokeWidth="0.85" />

        {/* 连续一体 FM2 经典锐利折面五棱镜 + 机身轮廓 */}
        <path
          d="M 55 74 H 150 L 168 37 H 216 L 234 74 H 305
             C 308.5 74, 311 77, 311 81 V 216
             C 311 220.5, 307.5 223, 303 223 H 57
             C 52.5 223, 49 220.5, 49 216 V 81
             C 49 77, 51.5 74, 55 74 Z"
          strokeWidth="1.35"
        />

        {/* 五棱镜棱脊折线与 Nikon 复古斜标 */}
        <line x1="158" y1="67" x2="226" y2="67" strokeWidth="0.52" opacity="0.55" />
        <path d="M 168 37 L 176 74 M 216 37 L 208 74" strokeWidth="0.42" opacity="0.34" />
        <text x="192" y="59.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.2" fontWeight="600" letterSpacing="0.12em" fontFamily={CAD_MONO}>
          Nikon
        </text>

        {/* 黄铜顶盖分模线 + 底盖线 + 轻薄微凸握把条 + 前指令盘 + 小圆 Fn 键 + 释放钮 */}
        <line x1="49" y1="97" x2="136" y2="97" strokeWidth="0.92" />
        <line x1="248" y1="97" x2="311" y2="97" strokeWidth="0.92" />
        <line x1="49" y1="211" x2="311" y2="211" strokeWidth="0.68" opacity="0.62" />
        <path d="M 96 97 V 211" strokeWidth="0.72" opacity="0.58" />
        <path d="M 60 118 V 202" strokeWidth="0.42" strokeDasharray="4 2" opacity="0.32" />
        <CosineDial x={66} y={103} w={22} h={6} ribs={8} />
        <circle cx="118" cy="186" r="5.2" strokeWidth="0.92" />
        <circle cx="264" cy="148" r="5.8" strokeWidth="0.92" />
        <circle cx="264" cy="148" r="3.2" strokeWidth="0.45" opacity="0.52" />

        <text x="70" y="90" fill="currentColor" stroke="none" fontSize="9.8" fontWeight="600" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>

        <PatentMountFlange
          cx={192}
          cy={154}
          outerR={63}
          innerR={50}
          screwAngles={[45, 135, 225, 315]}
          contactsPosition="top"
          contactCount={11}
          sensorW={60}
          sensorH={40}
          alignAngleDeg={-122}
          showOuterBezel
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.2" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.66">
        NIKON {cleanModel.toUpperCase()} · HERITAGE FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 19. iPhone Pro 三摄三角阵影像手机背面专利正视蓝图
 * 官方真实尺寸：71.5 × 149.6mm（机身宽 124、高 259）。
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
        {/* 钛金属直边中框 + 背板微倒角 + 天线断口 + 侧键（含 Camera Control 凹槽） */}
        <rect x="68" y="30" width="124" height="259" rx="22" strokeWidth="1.35" />
        <rect x="72" y="34" width="116" height="251" rx="18.5" strokeWidth="0.48" opacity="0.45" />
        <line x1="68" y1="60" x2="72" y2="60" strokeWidth="0.7" opacity="0.55" />
        <line x1="188" y1="60" x2="192" y2="60" strokeWidth="0.7" opacity="0.55" />
        <line x1="68" y1="258" x2="72" y2="258" strokeWidth="0.7" opacity="0.55" />
        <line x1="188" y1="258" x2="192" y2="258" strokeWidth="0.7" opacity="0.55" />
        <rect x="65.8" y="74" width="2.2" height="12" rx="1" strokeWidth="0.85" />
        <rect x="65.8" y="96" width="2.2" height="22" rx="1" strokeWidth="0.85" />
        <rect x="65.8" y="124" width="2.2" height="22" rx="1" strokeWidth="0.85" />
        <rect x="192" y="98" width="2.2" height="32" rx="1" strokeWidth="0.85" />
        <rect x="191.5" y="182" width="1.8" height="22" rx="0.9" strokeWidth="0.7" opacity="0.72" />

        {/* 左上三摄双阶玻璃岛 */}
        <rect x="76" y="38.5" width="66" height="68" rx="16.5" strokeWidth="0.5" opacity="0.45" />
        <rect x="78" y="40.5" width="62" height="64" rx="14.5" strokeWidth="1.15" />

        {[
          { cx: 95, cy: 57.5 },
          { cx: 95, cy: 87.5 },
          { cx: 122.5, cy: 72.5 },
        ].map((l, idx) => (
          <g key={idx}>
            <circle cx={l.cx} cy={l.cy} r="10.8" strokeWidth="1.05" />
            <circle cx={l.cx} cy={l.cy} r="8.2" strokeWidth="0.55" opacity="0.75" />
            <circle cx={l.cx} cy={l.cy} r="5.0" strokeWidth="0.72" opacity="0.82" />
            <circle cx={l.cx} cy={l.cy} r="1.8" strokeWidth="0.5" opacity="0.65" />
            <path d={`M ${l.cx - 4.2} ${l.cy - 2.6} A 4.8 4.8 0 0 1 ${l.cx + 2.0} ${l.cy - 4.4}`} strokeWidth="0.42" opacity="0.5" />
          </g>
        ))}

        {/* True Tone 闪光灯 + LiDAR 激光雷达 + 后置降噪麦 */}
        <circle cx="122.5" cy="53" r="3.6" strokeWidth="0.82" />
        <circle cx="122.5" cy="53" r="1.6" strokeWidth="0.45" opacity="0.6" />
        <circle cx="122.5" cy="92.5" r="3.8" strokeWidth="0.85" />
        <circle cx="122.5" cy="92.5" r="2.0" strokeWidth="0.45" opacity="0.55" />
        <circle cx="131.5" cy="87.5" r="1.2" fill="currentColor" stroke="none" opacity="0.68" />

        {/* MagSafe 磁吸环虚线 */}
        <circle cx="130" cy="166" r="23" strokeWidth="0.52" strokeDasharray="3.2 2.4" opacity="0.4" />
        <circle cx="130" cy="166" r="18" strokeWidth="0.38" strokeDasharray="3.2 2.4" opacity="0.28" />
        <line x1="130" y1="194" x2="130" y2="207" strokeWidth="0.85" opacity="0.42" />

        <text x="130" y="264" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.6" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.72">
          {cleanModel}
        </text>
      </g>
    </svg>
  );
}

/**
 * 智能机身 / 手机蓝图分发器（CameraBlueprint）：
 * 按品牌与型号自动匹配对应真实机型的正视 / 背视专利工程蓝图。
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
