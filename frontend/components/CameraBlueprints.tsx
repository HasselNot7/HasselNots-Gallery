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

/** 相机卡口 4/6 颗法兰螺钉 + 底部或顶部电子触点弧线复用件 */
function MountFlangeDetails({
  cx,
  cy,
  outerR,
  innerR,
  screwCount = 6,
  contactsPosition = "bottom",
  sensorW = 54,
  sensorH = 36,
  mountLabel = "",
  alignAngleDeg = -90,
}: {
  cx: number;
  cy: number;
  outerR: number;
  innerR: number;
  screwCount?: number;
  contactsPosition?: "bottom" | "top" | "none";
  sensorW?: number;
  sensorH?: number;
  mountLabel?: string;
  alignAngleDeg?: number;
}) {
  const screwR = (outerR + innerR) / 2;
  const screws = Array.from({ length: screwCount }, (_, i) => {
    const deg = (i * 360) / screwCount + (screwCount === 4 ? 45 : 30);
    const rad = (deg * Math.PI) / 180;
    return {
      x: Number((cx + Math.cos(rad) * screwR).toFixed(1)),
      y: Number((cy + Math.sin(rad) * screwR).toFixed(1)),
    };
  });

  const pinAngles = [-42, -32, -22, -12, -4, 4, 12, 22, 32, 42];
  const pinR = innerR - 4.2;
  const alignRad = (alignAngleDeg * Math.PI) / 180;
  const alignX = Number((cx + Math.cos(alignRad) * (outerR - 3.5)).toFixed(1));
  const alignY = Number((cy + Math.sin(alignRad) * (outerR - 3.5)).toFixed(1));

  return (
    <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {/* 中心十字光轴 */}
      <line
        x1={cx - outerR - 14}
        y1={cy}
        x2={cx + outerR + 14}
        y2={cy}
        strokeWidth="0.48"
        strokeDasharray="7 3 1.5 3"
        opacity="0.42"
      />
      <line
        x1={cx}
        y1={cy - outerR - 12}
        x2={cx}
        y2={cy + outerR + 12}
        strokeWidth="0.48"
        strokeDasharray="7 3 1.5 3"
        opacity="0.42"
      />

      {/* 卡口外环 / 法兰环 / 内口径 */}
      <circle cx={cx} cy={cy} r={outerR} strokeWidth="1.25" />
      <circle cx={cx} cy={cy} r={outerR - 3} strokeWidth="0.55" opacity="0.55" />
      <circle cx={cx} cy={cy} r={innerR} strokeWidth="0.9" />

      {/* 卡口定位点 */}
      <circle cx={alignX} cy={alignY} r="2" fill="currentColor" stroke="none" opacity="0.82" />

      {/* 卡口法兰螺钉 */}
      <g strokeWidth="0.55" opacity="0.72">
        {screws.map((s, idx) => (
          <g key={idx}>
            <circle cx={s.x} cy={s.y} r="2.1" />
            <line x1={s.x - 1.1} y1={s.y} x2={s.x + 1.1} y2={s.y} />
            <line x1={s.x} y1={s.y - 1.1} x2={s.x} y2={s.y + 1.1} />
          </g>
        ))}
      </g>

      {/* 电子触点弧线 */}
      {contactsPosition !== "none" && (
        <g strokeWidth="0.55" opacity="0.78">
          {pinAngles.map((deg, idx) => {
            const baseDeg = contactsPosition === "top" ? -90 : 90;
            const rad = ((baseDeg + deg) * Math.PI) / 180;
            const x = Number((cx + Math.cos(rad) * pinR).toFixed(1));
            const y = Number((cy + Math.sin(rad) * pinR).toFixed(1));
            return <circle key={idx} cx={x} cy={y} r="1.05" fill="currentColor" stroke="none" />;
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
        strokeWidth="0.9"
        opacity="0.82"
      />
      <rect
        x={cx - sensorW / 2 + 2.5}
        y={cy - sensorH / 2 + 2.5}
        width={sensorW - 5}
        height={sensorH - 5}
        strokeWidth="0.45"
        opacity="0.45"
      />
      <line
        x1={cx - sensorW / 2}
        y1={cy - sensorH / 2}
        x2={cx + sensorW / 2}
        y2={cy + sensorH / 2}
        strokeWidth="0.4"
        opacity="0.32"
      />
      <line
        x1={cx + sensorW / 2}
        y1={cy - sensorH / 2}
        x2={cx - sensorW / 2}
        y2={cy + sensorH / 2}
        strokeWidth="0.4"
        opacity="0.32"
      />

      {mountLabel && (
        <text
          x={cx}
          y={cy - outerR + 9.5}
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="5.4"
          letterSpacing="0.08em"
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
    <g stroke="currentColor" strokeWidth="0.55" opacity="0.68">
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
      <g strokeWidth="0.45" opacity="0.68">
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
 * 官方真实尺寸：α7C II 124.0×71.1mm (1.74)、α6700 122.0×69.0mm (1.77)、ZV-E1 121.0×71.9mm (1.68)。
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
  const subBadge = (badge || (isZv ? "ZV-E1" : variant === "a7c2" ? "7C II" : "6700")).toUpperCase();

  const bodyX = isZv ? 49 : 46;
  const bodyW = isZv ? 262 : 268;
  const bodyY = 58;
  const bodyH = isZv ? 156 : variant === "a7c2" ? 154 : 152;
  const bodyBottom = bodyY + bodyH;
  const bodyRight = bodyX + bodyW;
  const widthMm = isZv ? "121.0" : variant === "a7c2" ? "124.0" : "122.0";
  const heightMm = isZv ? "71.9" : variant === "a7c2" ? "71.1" : "69.0";

  return (
    <svg viewBox="0 0 360 256" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions
          arrowId={arrId}
          x1={bodyX}
          x2={bodyRight}
          yTop={bodyY}
          yBottom={bodyBottom}
          widthMm={widthMm}
          heightMm={heightMm}
        />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 左侧肩部快门座与顶置模式转盘 / ZV-E1 三胶囊麦克风网罩 */}
        <path d={`M ${bodyX + 8} ${bodyY} L ${bodyX + 14} ${bodyY - 7} H ${bodyX + 48} L ${bodyX + 54} ${bodyY}`} strokeWidth="1.0" />
        <ellipse cx={bodyX + 31} cy={bodyY - 7.5} rx="11" ry="2.6" strokeWidth="0.95" />
        {variant === "a7c2" && <KnurledDial x={bodyX + 60} y={bodyY - 9} w={36} h={9} ribs={11} />}
        {isZv ? (
          <g>
            {/* ZV-E1 标志性顶部三胶囊定向麦克风格栅 */}
            <rect x="164" y={bodyY - 6} width="54" height="6" rx="2.5" strokeWidth="0.95" />
            <g strokeWidth="0.45" opacity="0.65">
              {[171, 177, 183, 189, 195, 201, 207, 212].map((x) => (
                <line key={x} x1={x} y1={bodyY - 5} x2={x} y2={bodyY - 1} />
              ))}
            </g>
          </g>
        ) : (
          <rect x="166" y={bodyY - 3} width="44" height="3" strokeWidth="0.7" opacity="0.65" />
        )}

        {/* 左右三角背带扣 */}
        <path d={`M ${bodyX} 82 L ${bodyX - 8} 86 L ${bodyX} 93`} strokeWidth="0.85" />
        <path d={`M ${bodyRight} 72 L ${bodyRight + 8} 76 L ${bodyRight} 83`} strokeWidth="0.85" />

        {/* 主机身矩形（精准实测比例） */}
        <rect x={bodyX} y={bodyY} width={bodyW} height={bodyH} rx="11" strokeWidth="1.35" />
        <line x1={bodyX} y1={bodyY + 16} x2={bodyRight} y2={bodyY + 16} strokeWidth="0.55" opacity="0.5" />

        {/* 左侧蒙皮握把 + 嵌入式前滚轮 */}
        <path d={`M ${bodyX + 62} ${bodyY} V ${bodyBottom}`} strokeWidth="0.9" />
        <path d={`M ${bodyX + 65} ${bodyY + 16} V ${bodyBottom}`} strokeWidth="0.45" opacity="0.45" />
        {!isZv && <KnurledDial x={bodyX + 13} y={bodyY + 9} w={36} h={7} ribs={10} />}
        <rect x={bodyX + 8} y={bodyY + 30} width="46" height={bodyH - 42} rx="6" strokeWidth="0.55" strokeDasharray="2 2.5" opacity="0.45" />

        {/* AF 辅助灯 / 录制指示灯 & 镜头释放键 */}
        <circle cx={bodyX + 76} cy={bodyY + 26} r="2.8" strokeWidth="0.7" />
        <path d={`M 134 ${bodyBottom - 40} C 127 ${bodyBottom - 35}, 128 ${bodyBottom - 26}, 136 ${bodyBottom - 22} L 145 ${bodyBottom - 28}`} strokeWidth="0.95" />

        {/* SONY & 型号铭文 */}
        <text x={bodyX + 76} y={bodyY + 13} fill="currentColor" stroke="none" fontSize="9.5" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          SONY
        </text>
        {isZv ? (
          <g>
            <rect x={bodyRight - 46} y={bodyY + 23} width="34" height="12" rx="1.8" strokeWidth="0.7" opacity="0.78" />
            <text x={bodyRight - 29} y={bodyY + 31.5} textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.6" fontWeight="600" fontFamily={CAD_MONO}>
              {subBadge}
            </text>
          </g>
        ) : (
          <g>
            <text x={bodyRight - 32} y={bodyY + 14} textAnchor="middle" fill="currentColor" stroke="none" fontSize="14" fontFamily={CAD_MONO}>
              α
            </text>
            <rect x={bodyRight - 46} y={bodyY + 20} width="28" height="10" rx="1.5" strokeWidth="0.6" opacity="0.7" />
            <text x={bodyRight - 32} y={bodyY + 27.5} textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.4" fontFamily={CAD_MONO}>
              {subBadge}
            </text>
          </g>
        )}

        {/* E-mount 卡口 + 传感器 */}
        <MountFlangeDetails
          cx={198}
          cy={bodyY + bodyH / 2 + 2}
          outerR={56}
          innerR={43}
          screwCount={6}
          contactsPosition="bottom"
          sensorW={isFF ? 54 : 38}
          sensorH={isFF ? 36 : 25}
          mountLabel="E-mount"
          alignAngleDeg={-62}
        />
      </g>

      <text x="180" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        SONY {isZv ? subBadge : `α${subBadge}`} · {isFF ? "36×24MM FF" : "23.5×15.6MM APS-C"}
      </text>
    </svg>
  );
}

/**
 * 2. Sony 专业军舰部微单正视工程蓝图（α7R IV / α7R V / α7 IV / α1）
 * 官方真实尺寸：131.3 × 96.9mm（宽高比 1.36）。机身宽 256、总高 188（精确 1.36！）。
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

  return (
    <svg viewBox="0 0 360 264" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={52} x2={308} yTop={36} yBottom={224} widthMm="131.3" heightMm="96.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 梯形中置 EVF 军舰部 */}
        <path d="M 148 76 L 160 40 H 224 L 236 76" strokeWidth="1.35" />
        <path d="M 168 40 L 172 36 H 212 L 216 40" strokeWidth="0.95" />
        <line x1="154" y1="68" x2="230" y2="68" strokeWidth="0.55" opacity="0.55" />
        <text x="192" y="59" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.2" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          SONY
        </text>

        {/* 左肩拨盘组 + 倾斜快门座 + 模式大转盘 */}
        <KnurledDial x={58} y={67} w={18} h={6} ribs={6} />
        <path d="M 75 74 L 81 66 H 105 L 111 74" strokeWidth="1.0" />
        <ellipse cx="93" cy="66" rx="10.5" ry="2.6" strokeWidth="0.95" />
        <KnurledDial x={113} y={60} w={33} h={14} ribs={10} />
        <line x1="113" y1="67" x2="146" y2="67" strokeWidth="0.5" opacity="0.6" />

        {/* 双肩三角背带耳 */}
        <path d="M 52 88 L 43 92 L 52 100" strokeWidth="0.9" />
        <path d="M 308 88 L 317 92 L 308 100" strokeWidth="0.9" />

        {/* 主机身外轮廓（宽 256 × 主体高 148，总高 188） */}
        <path
          d="M 62 76 H 298 C 304 76, 308 80, 308 86 V 212 C 308 219, 302 224, 295 224 H 65 C 58 224, 52 219, 52 212 V 86 C 52 80, 56 76, 62 76 Z"
          strokeWidth="1.35"
        />

        {/* 深邃蒙皮握把 + 嵌入式前滚轮 + 红外接收窗 */}
        <path d="M 118 76 V 224" strokeWidth="0.95" />
        <KnurledDial x={69} y={84} w={34} h={7.5} ribs={10} />
        <rect x="82" y="116" width="7" height="16" rx="3.5" strokeWidth="0.8" />
        <rect x="61" y="102" width="48" height="110" rx="8" strokeWidth="0.55" strokeDasharray="2 2.5" opacity="0.42" />

        {/* AF 辅助灯 & 镜头释放键 */}
        <circle cx="133" cy="90" r="3.4" strokeWidth="0.8" />
        <circle cx="133" cy="90" r="1.5" strokeWidth="0.5" opacity="0.7" />
        <path d="M 134 182 C 127 187, 128 197, 136 201 L 146 194" strokeWidth="0.95" />

        {/* 右侧 α + 7R 徽标 */}
        <text x="278" y="104" textAnchor="middle" fill="currentColor" stroke="none" fontSize="14.5" fontFamily={CAD_MONO}>
          α
        </text>
        <rect x="263" y="110" width="30" height="11" rx="1.5" strokeWidth="0.65" opacity="0.75" />
        <text x="278" y="118" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.4" fontFamily={CAD_MONO}>
          {cleanBadge}
        </text>

        {/* E-mount 卡口 + 全画幅 CMOS */}
        <MountFlangeDetails
          cx={190}
          cy={152}
          outerR={55}
          innerR={42}
          screwCount={6}
          contactsPosition="bottom"
          sensorW={54}
          sensorH={36}
          mountLabel="E-mount"
          alignAngleDeg={-62}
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
 * 官方真实尺寸：150.0 × 104.2mm（宽高比 1.44）。机身宽 266、总高 184（精确 1.45！）。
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
  const cleanModel = model.trim().toUpperCase().slice(0, 14) || "GFX100S II";

  return (
    <svg viewBox="0 0 360 264" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={47} x2={313} yTop={38} yBottom={222} widthMm="150.0" heightMm="104.2" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 斜切宽肩军舰部 */}
        <path d="M 142 74 L 160 42 H 230 L 248 74" strokeWidth="1.35" />
        <path d="M 173 42 L 177 38 H 213 L 217 42" strokeWidth="0.9" />
        <text x="195" y="63" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.6" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          FUJIFILM
        </text>

        {/* 左肩斜坡快门台 + 右肩模式转盘 */}
        <path d="M 58 74 L 68 60 H 108 L 116 74" strokeWidth="1.1" />
        <ellipse cx="88" cy="62" rx="11" ry="2.6" strokeWidth="0.95" />
        <KnurledDial x={256} y={60} w={38} h={10} ribs={11} />
        <line x1="258" y1="70" x2="292" y2="70" strokeWidth="0.8" />

        {/* 左右圆环背带耳 */}
        <circle cx="42" cy="86" r="4.8" strokeWidth="0.85" />
        <circle cx="318" cy="86" r="4.8" strokeWidth="0.85" />

        {/* 敦实中画幅机身轮廓（266 × 148，总高 184） */}
        <rect x="47" y="74" width="266" height="148" rx="10" strokeWidth="1.35" />
        <path d="M 116 74 V 222" strokeWidth="0.85" />
        <KnurledDial x={65} y={88} w={34} h={6.5} ribs={10} />
        <rect x="56" y="106" width="51" height="104" rx="7" strokeWidth="0.55" strokeDasharray="2 2.5" opacity="0.4" />

        {/* 左侧自定义圆钮 + 下方镜头释放键 + 右上 AF 辅助灯 */}
        <circle cx="125" cy="140" r="6.2" strokeWidth="0.95" />
        <circle cx="138" cy="190" r="5.8" strokeWidth="0.95" />
        <circle cx="290" cy="90" r="4.6" strokeWidth="0.9" />
        <circle cx="290" cy="90" r="2.1" strokeWidth="0.55" opacity="0.7" />

        {/* 超大 G-mount 卡口 + 44×33mm 中画幅传感器 */}
        <MountFlangeDetails
          cx={195}
          cy={149}
          outerR={62}
          innerR={49}
          screwCount={6}
          contactsPosition="bottom"
          sensorW={62}
          sensorH={46}
          alignAngleDeg={-152}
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
 * 官方真实尺寸：134.3 × 102.3mm（宽高比 1.31）。机身宽 250、总高 190（精确 1.32！）。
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
        {/* 硬朗折面军舰部 */}
        <path d="M 148 74 L 162 39 H 220 L 234 74" strokeWidth="1.35" />
        <path d="M 170 39 L 174 34 H 208 L 212 39" strokeWidth="0.9" />
        <line x1="154" y1="67" x2="228" y2="67" strokeWidth="0.55" opacity="0.55" />
        <text x="191" y="59" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.8" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          LUMIX
        </text>

        {/* 左肩倾斜快门 + 模式大转盘 */}
        <path d="M 62 74 L 71 64 H 104 L 111 74" strokeWidth="1.05" />
        <ellipse cx="88" cy="64" rx="10.5" ry="2.6" strokeWidth="0.95" />
        <KnurledDial x={113} y={54} w={33} h={13} ribs={10} />
        <rect x="125" y="51" width="9" height="3" strokeWidth="0.7" />

        {/* 右肩标志性驱动转盘（带双层装饰环） */}
        <KnurledDial x={238} y={54} w={38} h={11} ribs={12} />
        <rect x="240" y="65" width="34" height="4.5" strokeWidth="1.05" />
        <line x1="240" y1="67.2" x2="274" y2="67.2" strokeWidth="0.55" strokeDasharray="3 1.5" />

        {/* 主机身（宽 250 × 主体高 150，总高 190） */}
        <rect x="55" y="74" width="250" height="150" rx="10" strokeWidth="1.35" />
        <path d="M 116 74 V 224" strokeWidth="0.9" />
        <rect x="63" y="96" width="44" height="114" rx="6" strokeWidth="0.55" strokeDasharray="2 2.5" opacity="0.42" />

        {/* 卡口左侧双圆形键（释放键 + Fn 键） */}
        <circle cx="127" cy="130" r="6.4" strokeWidth="0.95" />
        <circle cx="131" cy="182" r="7.0" strokeWidth="0.95" />

        {/* 右侧型号徽标 + 前置大圆 REC 键 */}
        <rect x="260" y="98" width="34" height="12" rx="1.5" strokeWidth="0.65" opacity="0.78" />
        <text x="277" y="106.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.4" fontFamily={CAD_MONO}>
          {cleanBadge}
        </text>
        {showRecButton && (
          <g>
            <circle cx="279" cy="190" r="9.2" strokeWidth="1.05" />
            <circle cx="279" cy="190" r="6.0" strokeWidth="0.75" />
          </g>
        )}

        {/* L-mount 卡口（顶部电子触点 + 4 螺钉 + 7:30 红点） */}
        <MountFlangeDetails
          cx={191}
          cy={150}
          outerR={55}
          innerR={43}
          screwCount={4}
          contactsPosition="top"
          sensorW={54}
          sensorH={36}
          alignAngleDeg={136}
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        LUMIX {cleanBadge} · L-MOUNT FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 5. Fujifilm X-E4 极简平顶旁轴微单正视工程蓝图
 * 官方真实尺寸：121.3 × 72.9mm（宽高比 1.66）。机身宽 256、高 154（精确 1.66！）。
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
  const cleanModel = model.trim().toUpperCase().slice(0, 10) || "X-E4";

  return (
    <svg viewBox="0 0 360 256" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={52} x2={308} yTop={58} yBottom={212} widthMm="121.3" heightMm="72.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶部双机械拨盘（曝光补偿 + 快门速度）+ 快门钮 + 热靴 */}
        <KnurledDial x={66} y={48} w={22} h={10} ribs={7} />
        <rect x="96" y="51" width="12" height="7" rx="1" strokeWidth="0.9" />
        <line x1="102" y1="46" x2="102" y2="51" strokeWidth="1.2" />
        <KnurledDial x={115} y={47} w={33} h={11} ribs={10} />
        <rect x="174" y="53" width="38" height="5" strokeWidth="0.85" />

        {/* 极简矩形平顶机身（256 × 154） */}
        <rect x="52" y="58" width="256" height="154" rx="6" strokeWidth="1.35" />
        <line x1="52" y1="84" x2="308" y2="84" strokeWidth="0.9" />
        <line x1="52" y1="197" x2="308" y2="197" strokeWidth="0.65" opacity="0.65" />

        {/* 前置嵌入式小滚轮 + AF 辅助灯 + 镜头释放键 */}
        <KnurledDial x={72} y={91} w={22} h={5.5} ribs={7} />
        <circle cx="280" cy="95" r="3" strokeWidth="0.8" />
        <circle cx="129" cy="148" r="5" strokeWidth="0.85" />

        {/* FUJIFILM 与 X-E4 雕刻字样 */}
        <text x="284" y="75" textAnchor="end" fill="currentColor" stroke="none" fontSize="8.5" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          FUJIFILM
        </text>
        <text x="70" y="75" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.14em" fontFamily={CAD_MONO} opacity="0.82">
          {cleanModel}
        </text>

        {/* X-mount 卡口 + APS-C 传感器 */}
        <MountFlangeDetails
          cx={192}
          cy={141}
          outerR={52}
          innerR={40}
          screwCount={4}
          contactsPosition="bottom"
          sensorW={40}
          sensorH={27}
          alignAngleDeg={-90}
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
 * 官方真实尺寸：120.0 × 67.0mm（宽高比 1.79）。机身宽 258、高 144（精确 1.79！）。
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
        <rect x="166" y="57" width="44" height="5" rx="1" strokeWidth="0.9" />
        <KnurledDial x={67} y={54} w={24} h={8} ribs={8} />
        <KnurledDial x={97} y={55} w={22} h={7} ribs={7} />

        {/* 主机身（258 × 144） */}
        <path
          d="M 51 70 C 51 65, 55 62, 61 62 H 301 C 305 62, 309 66, 309 71 V 198 C 309 203, 305 206, 299 206 H 61 C 55 206, 51 202, 51 196 Z"
          strokeWidth="1.35"
        />
        <path d="M 105 62 C 109 104, 109 164, 105 206" strokeWidth="0.95" />
        <line x1="51" y1="81" x2="309" y2="81" strokeWidth="0.55" opacity="0.5" />
        <rect x="58" y="93" width="38" height="101" rx="5" strokeWidth="0.55" strokeDasharray="2 2.5" opacity="0.42" />

        <text x="118" y="75.5" fill="currentColor" stroke="none" fontSize="9" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          SONY
        </text>
        <text x="293" y="75.5" textAnchor="end" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.12em" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>
        <circle cx="285" cy="94" r="2.8" strokeWidth="0.75" />
        <circle cx="132" cy="178" r="4.5" strokeWidth="0.8" />

        <MountFlangeDetails
          cx={194}
          cy={138}
          outerR={54}
          innerR={42}
          screwCount={6}
          contactsPosition="bottom"
          sensorW={38}
          sensorH={25}
          mountLabel="E-mount"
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
 * 官方真实尺寸：71.2 × 152.3mm（高宽比 2.14）。机身宽 122、高 261（精确 2.14！）。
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
        {/* 手机背面圆角直边轮廓（122 × 261）+ 侧边音量/电源键 */}
        <rect x="69" y="30" width="122" height="261" rx="20" strokeWidth="1.35" />
        <rect x="73" y="34" width="114" height="253" rx="17" strokeWidth="0.45" opacity="0.4" />
        <line x1="192.5" y1="86" x2="192.5" y2="116" strokeWidth="1.3" />
        <line x1="192.5" y1="128" x2="192.5" y2="144" strokeWidth="1.3" />

        {/* 左上角圆角方形 LEICA 三摄 Deco */}
        <rect x="80" y="42" width="60" height="60" rx="13" strokeWidth="1.15" />
        <rect x="83" y="45" width="54" height="54" rx="10.5" strokeWidth="0.45" opacity="0.55" />

        {[
          { cx: 96.5, cy: 58.5, r: 8.6 },
          { cx: 123.5, cy: 58.5, r: 8.6 },
          { cx: 96.5, cy: 85.5, r: 8.6 },
        ].map((l, idx) => (
          <g key={idx}>
            <circle cx={l.cx} cy={l.cy} r={l.r} strokeWidth="1.05" />
            <circle cx={l.cx} cy={l.cy} r={l.r - 3.1} strokeWidth="0.65" opacity="0.8" />
            <circle cx={l.cx} cy={l.cy} r="2.0" strokeWidth="0.5" opacity="0.65" />
          </g>
        ))}

        {/* 右下角激光对焦 + 闪光灯格 */}
        <circle cx="123.5" cy="85.5" r="4.6" strokeWidth="0.75" strokeDasharray="1.8 1.4" />
        <circle cx="123.5" cy="85.5" r="1.6" strokeWidth="0.6" />
        <text x="110" y="74" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.0" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.82">
          LEICA
        </text>
        <text x="130" y="114" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.6" letterSpacing="0.06em" fontFamily={CAD_MONO} opacity="0.6">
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
 * 官方真实尺寸：75.0 × 162.4mm（高宽比 2.17）。机身宽 120、高 260（精确 2.17！）。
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

        {/* 竖向大矩阵四摄模组 */}
        <rect x="80" y="42" width="42" height="108" rx="11" strokeWidth="1.15" />
        {/* 顶部 120X 银框方形潜望长焦镜组 */}
        <rect x="83.5" y="46" width="35" height="26" rx="6.5" strokeWidth="0.95" />
        <rect x="92.5" y="52.5" width="17" height="13" rx="2.4" strokeWidth="0.95" />
        <circle cx="101" cy="59" r="3.2" strokeWidth="0.6" />
        <text x="129" y="60" fill="currentColor" stroke="none" fontSize="6.2" fontWeight="600" letterSpacing="0.08em" fontFamily={CAD_MONO}>
          120X
        </text>
        <text x="129" y="68" fill="currentColor" stroke="none" fontSize="4.5" fontFamily={CAD_MONO} opacity="0.65">
          12-120MM
        </text>

        {/* 下方三颗竖排光学镜头 */}
        {[88, 111, 134].map((cy, idx) => (
          <g key={idx}>
            <circle cx="101" cy={cy} r="8.4" strokeWidth="1.05" />
            <circle cx="101" cy={cy} r="5.0" strokeWidth="0.6" opacity="0.78" />
            <circle cx="101" cy={cy} r="1.9" strokeWidth="0.45" opacity="0.6" />
          </g>
        ))}

        {/* 侧旁双色温闪光灯与传感器 */}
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
 * 官方真实尺寸：71.8 × 151.9mm（高宽比 2.12）。机身宽 122、高 258（精确 2.12！）。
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

        {/* 标志性纯平横向三摄玻璃内嵌条（零凸起虚线框） */}
        <rect x="90" y="66" width="80" height="22" rx="11" strokeWidth="0.85" strokeDasharray="3 2" opacity="0.7" />
        {[105, 124, 143].map((cx, idx) => (
          <g key={idx}>
            <circle cx={cx} cy="77" r="6.4" strokeWidth="1.0" />
            <circle cx={cx} cy="77" r="3.2" strokeWidth="0.6" opacity="0.75" />
          </g>
        ))}
        <circle cx="159" cy="77" r="2.8" strokeWidth="0.75" />

        {/* 居中圆形后置指纹识别键 */}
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
 * 10. Leica M11 / M-System 旁轴经典工程蓝图（开源扩充）
 * 官方真实尺寸：139.0 × 80.0mm（宽高比 1.74）。机身宽 272、高 156（精确 1.74！）。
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
    <svg viewBox="0 0 360 256" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={44} x2={316} yTop={56} yBottom={212} widthMm="139.0" heightMm="80.0" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶盖拨盘：ISO / 快门 / 热靴 */}
        <KnurledDial x={68} y={47} w={26} h={9} ribs={8} />
        <rect x="100" y="49" width="12" height="7" rx="1" strokeWidth="0.9" />
        <line x1="106" y1="44" x2="106" y2="49" strokeWidth="1.2" />
        <KnurledDial x={118} y={47} w={28} h={9} ribs={9} />
        <rect x="174" y="51" width="36" height="5" strokeWidth="0.85" />
        <KnurledDial x={262} y={48} w={26} h={8} ribs={8} />

        {/* 经典半圆胶囊两端 M 机身（272 × 156） */}
        <rect x="44" y="56" width="272" height="156" rx="22" strokeWidth="1.35" />
        <line x1="44" y1="94" x2="316" y2="94" strokeWidth="0.95" />
        <line x1="46" y1="198" x2="314" y2="198" strokeWidth="0.7" opacity="0.65" />

        {/* 标志性三联旁轴光学窗（取景窗 / 采光窗 / 测距窗） */}
        <rect x="250" y="67" width="26" height="18" rx="2.5" strokeWidth="1.05" />
        <rect x="254" y="70" width="18" height="12" strokeWidth="0.55" opacity="0.65" />
        <rect x="214" y="69" width="24" height="14" rx="1.5" strokeWidth="0.95" />
        <rect x="148" y="70" width="12" height="12" rx="1.5" strokeWidth="0.9" />

        {/* 标志性圆形小红点徽标 */}
        <circle cx="90" cy="75" r="8.5" strokeWidth="1.0" />
        <text x="90" y="77.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.4" fontFamily={CAD_MONO}>
          M
        </text>

        {/* 取景线框拨杆 & 镜头释放键 */}
        <path d="M 116 112 V 134 L 124 138" strokeWidth="1.05" />
        <circle cx="116" cy="112" r="2.8" strokeWidth="0.8" />
        <circle cx="129" cy="168" r="5" strokeWidth="0.85" />

        <MountFlangeDetails
          cx={192}
          cy={148}
          outerR={52}
          innerR={40}
          screwCount={4}
          contactsPosition="none"
          sensorW={52}
          sensorH={35}
          alignAngleDeg={-90}
        />
      </g>

      <text x="180" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.68">
        {cleanModel} · RANGEFINDER 36×24MM
      </text>
    </svg>
  );
}

/**
 * 11. Hasselblad X2D 100C 北欧雕塑感中画幅机身工程蓝图（开源扩充）
 * 官方真实尺寸：148.5 × 106.0mm（宽高比 1.40）。机身宽 260、总高 185（精确 1.41！）。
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
        {/* 极简北欧平直梯形 EVF */}
        <path d="M 150 72 L 161 37 H 225 L 236 72" strokeWidth="1.3" />
        <text x="193" y="59" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.6" fontWeight="600" letterSpacing="0.18em" fontFamily={CAD_MONO}>
          HASSELBLAD
        </text>

        {/* 左肩斜坡快门（标志性圆钮）+ 右肩极简模式旋钮 */}
        <path d="M 56 72 L 70 57 H 108 L 118 72" strokeWidth="1.1" />
        <circle cx="86" cy="65" r="5.8" strokeWidth="1.0" />
        <circle cx="86" cy="65" r="2.5" strokeWidth="0.65" />
        <KnurledDial x={256} y={60} w={36} h={12} ribs={10} />

        {/* CNC 铣削铝块外轮廓（宽 260 × 主体高 150，总高 185） */}
        <path
          d="M 56 72 H 304 C 308 72, 310 75, 310 80 V 214 C 310 219, 306 222, 300 222 H 60 C 54 222, 50 218, 50 212 V 80 C 50 75, 52 72, 56 72 Z"
          strokeWidth="1.35"
        />
        <path d="M 114 72 V 222" strokeWidth="0.8" />
        <KnurledDial x={64} y={84} w={34} h={6} ribs={9} />

        {/* 哈苏 H 标微刻 */}
        <text x="285" y="102" textAnchor="middle" fill="currentColor" stroke="none" fontSize="11" fontWeight="600" fontFamily={CAD_MONO}>
          H
        </text>

        <MountFlangeDetails
          cx={193}
          cy={149}
          outerR={60}
          innerR={48}
          screwCount={6}
          contactsPosition="bottom"
          sensorW={60}
          sensorH={45}
          alignAngleDeg={-90}
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.68">
        HASSELBLAD {cleanModel} · 44×33MM
      </text>
    </svg>
  );
}

/**
 * 12. Canon EOS R 系列全画幅机身工程蓝图（开源扩充）
 * 官方真实尺寸：EOS R5 138.5×97.5mm / EOS R6 II 138.4×98.4mm（宽高比 1.42）。机身宽 262、总高 185（精确 1.42！）。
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
        <path d="M 136 78 C 146 44, 166 37, 190 37 C 214 37, 234 44, 244 78" strokeWidth="1.35" />
        <text x="190" y="62" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.2" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          Canon
        </text>

        {/* 流线圆润机身（宽 262 × 主体高 144，总高 185） */}
        <path
          d="M 59 78 H 301 C 307 78, 311 84, 311 92 V 208 C 311 217, 303 222, 293 222 H 67 C 57 222, 49 217, 49 208 V 92 C 49 84, 53 78, 59 78 Z"
          strokeWidth="1.35"
        />
        <path d="M 116 78 C 120 118, 118 180, 114 222" strokeWidth="0.9" />
        <KnurledDial x={68} y={85} w={30} h={6.5} ribs={9} />
        <circle cx="85" cy="70" r="5" strokeWidth="0.9" />
        <text x="278" y="104" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8.4" fontWeight="600" letterSpacing="0.1em" fontFamily={CAD_MONO}>
          {shortBadge}
        </text>
        <circle cx="134" cy="188" r="5.5" strokeWidth="0.85" />

        {/* 54mm 大口径 RF 卡口 */}
        <MountFlangeDetails
          cx={190}
          cy={152}
          outerR={58}
          innerR={46}
          screwCount={4}
          contactsPosition="bottom"
          sensorW={54}
          sensorH={36}
          alignAngleDeg={-90}
        />
      </g>

      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        CANON {cleanModel} · RF-MOUNT 54MM
      </text>
    </svg>
  );
}

/**
 * 13. Nikon Z 系列全画幅机身工程蓝图（开源扩充）
 * 官方真实尺寸：Z8 144.0 × 118.5mm（宽高比 1.22）。机身宽 244、总高 200（精确 1.22！）。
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
        <path d="M 144 74 L 160 30 H 222 L 238 74" strokeWidth="1.35" />
        <text x="191" y="57" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.2" fontWeight="600" letterSpacing="0.12em" fontFamily={CAD_MONO}>
          Nikon
        </text>
        <KnurledDial x={246} y={56} w={34} h={12} ribs={10} />
        <path d="M 70 74 L 79 61 H 110 L 118 74" strokeWidth="1.05" />

        {/* 高大威猛的 Z8 机身轮廓（宽 244 × 主体高 156，总高 200） */}
        <rect x="58" y="74" width="244" height="156" rx="9" strokeWidth="1.35" />
        <path d="M 120 74 V 230" strokeWidth="0.9" />
        {/* 标志性尼康红三角斜杠 */}
        <path d="M 86 96 L 100 102 L 96 114 L 86 106 Z" strokeWidth="0.95" />
        {/* 双 Fn 前置功能键 */}
        <rect x="125" y="142" width="8" height="12" rx="2" strokeWidth="0.8" />
        <rect x="125" y="160" width="8" height="12" rx="2" strokeWidth="0.8" />

        <text x="275" y="102" textAnchor="middle" fill="currentColor" stroke="none" fontSize="11" fontWeight="600" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>

        {/* 超大 55mm Z-mount 卡口 */}
        <MountFlangeDetails
          cx={191}
          cy={155}
          outerR={58}
          innerR={46}
          screwCount={4}
          contactsPosition="top"
          sensorW={54}
          sensorH={36}
          alignAngleDeg={-120}
        />
      </g>

      <text x="180" y="252" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        NIKON {cleanModel} · Z-MOUNT 55MM
      </text>
    </svg>
  );
}

/**
 * 14. Ricoh GR III 口袋街拍卡片机工程蓝图（开源扩充）
 * 官方真实尺寸：109.4 × 61.9mm（宽高比 1.77）。机身宽 244、高 138（精确 1.77！）。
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
        <ellipse cx="94" cy="63" rx="12" ry="3" strokeWidth="0.95" />
        <KnurledDial x={122} y={58} w={26} h={8} ribs={8} />
        <rect x="172" y="62" width="32" height="4" strokeWidth="0.8" />

        <rect x="58" y="66" width="244" height="138" rx="10" strokeWidth="1.35" />
        <path d="M 104 66 V 204" strokeWidth="0.8" opacity="0.7" />
        <rect x="64" y="83" width="34" height="108" rx="5" strokeWidth="0.55" strokeDasharray="2 2.5" opacity="0.4" />
        <text x="81" y="188" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.5" fontWeight="600" letterSpacing="0.08em" fontFamily={CAD_MONO}>
          GR
        </text>
        <text x="284" y="83" textAnchor="end" fill="currentColor" stroke="none" fontSize="7" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.75">
          RICOH
        </text>

        <circle cx="196" cy="136" r="52" strokeWidth="1.3" />
        <circle cx="196" cy="136" r="46" strokeWidth="0.75" opacity="0.75" />
        <circle cx="196" cy="136" r="36" strokeWidth="1.0" />
        <circle cx="196" cy="136" r="24" strokeWidth="0.85" />
        <circle cx="196" cy="136" r="14" strokeWidth="0.65" opacity="0.75" />
        <line x1="136" y1="136" x2="256" y2="136" strokeWidth="0.45" strokeDasharray="6 3 1.5 3" opacity="0.42" />
        <line x1="196" y1="76" x2="196" y2="196" strokeWidth="0.45" strokeDasharray="6 3 1.5 3" opacity="0.42" />
        <text x="196" y="109" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.2" fontFamily={CAD_MONO} opacity="0.72">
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
 * 15. Sigma fp / fp L 极简模块化电影全画幅方块机身工程蓝图（开源扩充）
 * 官方真实尺寸：112.6 × 69.9mm（宽高比 1.61）。机身宽 244、高 152（精确 1.61！）。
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
    <svg viewBox="0 0 360 256" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={58} x2={302} yTop={58} yBottom={210} widthMm="112.6" heightMm="69.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <rect x="78" y="51" width="22" height="7" rx="1.5" strokeWidth="0.9" />
        <rect x="112" y="53" width="32" height="5" rx="1" strokeWidth="0.85" />
        <text x="128" y="49" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5" fontFamily={CAD_MONO} opacity="0.72">
          CINE | STILL
        </text>

        {/* 纯粹机械切削矩形方块（244 × 152） */}
        <rect x="58" y="58" width="244" height="152" rx="4" strokeWidth="1.35" />
        <g strokeWidth="0.75" opacity="0.75">
          {[76, 86, 96, 106, 116, 126, 136, 146, 156, 166, 176, 186].map((y) => (
            <g key={y}>
              <line x1="58" y1={y} x2="70" y2={y} />
              <line x1="290" y1={y} x2="302" y2={y} />
            </g>
          ))}
        </g>

        <text x="84" y="76" fill="currentColor" stroke="none" fontSize="8.5" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          SIGMA
        </text>
        <text x="278" y="76" textAnchor="end" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO} opacity="0.82">
          fp L
        </text>

        <MountFlangeDetails
          cx={180}
          cy={138}
          outerR={54}
          innerR={42}
          screwCount={4}
          contactsPosition="top"
          sensorW={52}
          sensorH={35}
          alignAngleDeg={135}
        />
      </g>

      <text x="180" y="236" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.68">
        {cleanModel} · L-MOUNT MODULAR FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 16. Fujifilm X-T5 复古中置取景器三拨盘工程蓝图（开源扩充）
 * 官方真实尺寸：129.5 × 91.0mm（宽高比 1.42）。机身宽 260、总高 182（精确 1.43！）。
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
    <svg viewBox="0 0 360 262" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={50} x2={310} yTop={38} yBottom={220} widthMm="129.5" heightMm="91.0" />
      )}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 148 74 L 164 38 H 220 L 236 74" strokeWidth="1.3" />
        <text x="192" y="61" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.2" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          FUJIFILM
        </text>
        <KnurledDial x={60} y={60} w={22} h={10} ribs={7} />
        <rect x="88" y="62" width="12" height="8" rx="1" strokeWidth="0.9" />
        <line x1="94" y1="56" x2="94" y2="62" strokeWidth="1.2" />
        <KnurledDial x={106} y={57} w={33} h={13} ribs={10} />
        <KnurledDial x={248} y={57} w={33} h={13} ribs={10} />

        <rect x="50" y="74" width="260" height="146" rx="8" strokeWidth="1.35" />
        <line x1="50" y1="95" x2="310" y2="95" strokeWidth="0.85" />
        <path d="M 106 95 V 220" strokeWidth="0.8" opacity="0.7" />
        <KnurledDial x={66} y={102} w={24} h={6} ribs={8} />
        <circle cx="284" cy="184" r="9" strokeWidth="0.95" />
        <line x1="284" y1="175" x2="290" y2="170" strokeWidth="1.1" />
        <text x="292" y="88.5" textAnchor="end" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>

        <MountFlangeDetails
          cx={192}
          cy={152}
          outerR={52}
          innerR={40}
          screwCount={4}
          contactsPosition="bottom"
          sensorW={40}
          sensorH={27}
        />
      </g>
      <text x="180" y="244" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        FUJIFILM {cleanModel} · X-MOUNT APS-C
      </text>
    </svg>
  );
}

/**
 * 17. Fujifilm X100VI 固定镜头旁轴街拍机工程蓝图（开源扩充）
 * 官方真实尺寸：128.0 × 74.8mm（宽高比 1.71）。机身宽 264、高 154（精确 1.71！）。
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
    <svg viewBox="0 0 360 256" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={48} x2={312} yTop={58} yBottom={212} widthMm="128.0" heightMm="74.8" />
      )}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <KnurledDial x={62} y={50} w={22} h={8} ribs={7} />
        <rect x="92" y="51" width="12" height="7" rx="1" strokeWidth="0.9" />
        <line x1="98" y1="46" x2="98" y2="51" strokeWidth="1.2" />
        <KnurledDial x={112} y={48} w={34} h={10} ribs={11} />
        <rect x="174" y="54" width="36" height="4" strokeWidth="0.8" />

        <rect x="48" y="58" width="264" height="154" rx="11" strokeWidth="1.35" />
        <line x1="48" y1="92" x2="312" y2="92" strokeWidth="0.9" />
        <line x1="48" y1="196" x2="312" y2="196" strokeWidth="0.65" opacity="0.65" />

        <rect x="256" y="67" width="28" height="18" rx="3" strokeWidth="1.05" />
        <rect x="261" y="71" width="18" height="10" strokeWidth="0.55" opacity="0.7" />
        <path d="M 118 110 V 132 L 126 136" strokeWidth="1.05" />
        <circle cx="118" cy="110" r="2.8" strokeWidth="0.8" />
        <rect x="218" y="70" width="22" height="11" rx="2" strokeWidth="0.85" />

        <circle cx="192" cy="146" r="50" strokeWidth="1.3" />
        <circle cx="192" cy="146" r="44" strokeWidth="0.7" strokeDasharray="2 2" opacity="0.75" />
        <circle cx="192" cy="146" r="34" strokeWidth="1.0" />
        <circle cx="192" cy="146" r="22" strokeWidth="0.85" />
        <circle cx="192" cy="146" r="11" strokeWidth="0.6" opacity="0.72" />
        <text x="192" y="120" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.8" fontFamily={CAD_MONO} opacity="0.78">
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
 * 18. Nikon Zf 复古黄铜拨盘全画幅机身工程蓝图（开源扩充）
 * 官方真实尺寸：144.0 × 103.0mm（宽高比 1.40）。机身宽 262、总高 187（精确 1.40！）。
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
        <path d="M 148 74 L 164 36 H 220 L 236 74" strokeWidth="1.3" />
        <text x="192" y="60" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          Nikon
        </text>
        <KnurledDial x={58} y={60} w={22} h={10} ribs={7} />
        <KnurledDial x={104} y={56} w={34} h={14} ribs={11} />
        <KnurledDial x={246} y={56} w={34} h={14} ribs={11} />

        <rect x="49" y="74" width="262" height="149" rx="7" strokeWidth="1.35" />
        <line x1="49" y1="97" x2="311" y2="97" strokeWidth="0.9" />
        <line x1="49" y1="208" x2="311" y2="208" strokeWidth="0.65" opacity="0.65" />
        <text x="72" y="90" fill="currentColor" stroke="none" fontSize="9.5" fontWeight="600" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>

        <MountFlangeDetails
          cx={192}
          cy={154}
          outerR={58}
          innerR={46}
          screwCount={4}
          contactsPosition="top"
          sensorW={54}
          sensorH={36}
          alignAngleDeg={-120}
        />
      </g>
      <text x="180" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        NIKON {cleanModel.toUpperCase()} · HERITAGE FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 19. iPhone Pro 三摄三角阵影像手机背面工程蓝图（开源扩充）
 * 官方真实尺寸：71.5 × 149.6mm（高宽比 2.09）。机身宽 124、高 259（精确 2.09！）。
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

  // 1. Sony ZV-E1 / ZV-E10 平顶全画幅 / APS-C Vlog 微单（无军舰部，顶置三胶囊麦）
  if (full.includes("zv-e") || full.includes("zve1")) {
    const badge = full.includes("e10") ? "ZV-E10" : "ZV-E1";
    return <SonyCompactBodyBlueprint variant="zve1" badge={badge} showDimensions={showDimensions} className={className} />;
  }

  // 2. Sony α7C / α7C II / α7CR
  if (full.includes("7cm2") || full.includes("7c") || full.includes("a7c")) {
    const badge = full.includes("m2") || full.includes("ii") ? "7C II" : full.includes("cr") ? "7CR" : "7C";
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
