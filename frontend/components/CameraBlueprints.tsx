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
      <line x1={x1} y1="16" x2={x1} y2={yTop} />
      <line x1={x2} y1="16" x2={x2} y2={yTop} />
      <line
        x1={x1 + 1.5}
        y1="22"
        x2={x2 - 1.5}
        y2="22"
        markerStart={`url(#${arrowId})`}
        markerEnd={`url(#${arrowId})`}
      />
      <text x={midX} y="17.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO}>
        {widthMm}
      </text>

      <line x1={x2} y1={yTop} x2={x2 + 24} y2={yTop} />
      <line x1={x2} y1={yBottom} x2={x2 + 24} y2={yBottom} />
      <line
        x1={x2 + 18}
        y1={yTop + 1.5}
        x2={x2 + 18}
        y2={yBottom - 1.5}
        markerStart={`url(#${arrowId})`}
        markerEnd={`url(#${arrowId})`}
      />
      <text
        x={x2 + 23.5}
        y={midY}
        transform={`rotate(90 ${x2 + 23.5} ${midY})`}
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
 * 1. Sony 紧凑旁轴微单正视工程蓝图（α7C II / α6700）
 * 1:1 复刻平顶紧凑布局、深握把前置滚轮、顶部外凸模式转盘（α7C II）、6 螺钉 E 卡口与双肩三角背带扣。
 */
export function SonyCompactBodyBlueprint({
  variant = "a7c2",
  badge,
  showDimensions = false,
  className = "",
}: {
  variant?: "a7c2" | "a6700";
  badge?: string;
  showDimensions?: boolean;
  className?: string;
}) {
  const uid = useId();
  const arrId = `scb-${uid}`;
  const isFF = variant === "a7c2";
  const subBadge = (badge || (isFF ? "7C II" : "6700")).toUpperCase();

  return (
    <svg viewBox="0 0 360 250" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions
          arrowId={arrId}
          x1={46}
          x2={314}
          yTop={62}
          yBottom={208}
          widthMm={isFF ? "124.0" : "122.0"}
          heightMm={isFF ? "71.1" : "69.0"}
        />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 左侧肩部快门座与顶置模式转盘 */}
        <path d="M 54 62 L 60 55 H 96 L 102 62" strokeWidth="1.0" />
        <ellipse cx="78" cy="54.5" rx="11" ry="2.6" strokeWidth="0.95" />
        {isFF && <KnurledDial x={106} y={53} w={36} h={9} ribs={11} />}
        {/* 顶部热靴隐线 */}
        <rect x="166" y="59" width="44" height="3" strokeWidth="0.7" opacity="0.65" />

        {/* 左右三角背带扣 */}
        <path d="M 46 84 L 38 88 L 46 95" strokeWidth="0.85" />
        <path d="M 314 74 L 322 78 L 314 85" strokeWidth="0.85" />

        {/* 主机身矩形（紧致圆角） */}
        <rect x="46" y="62" width="268" height="146" rx="11" strokeWidth="1.35" />
        {/* 顶盖分模线 */}
        <line x1="46" y1="78" x2="314" y2="78" strokeWidth="0.55" opacity="0.5" />

        {/* 左侧蒙皮握把 + 嵌入式前滚轮 */}
        <path d="M 108 62 V 208" strokeWidth="0.9" />
        <path d="M 111 78 V 208" strokeWidth="0.45" opacity="0.45" />
        <KnurledDial x={59} y={71} w={36} h={7} ribs={10} />
        <rect x="54" y="92" width="46" height="106" rx="6" strokeWidth="0.55" strokeDasharray="2 2.5" opacity="0.45" />

        {/* AF 辅助灯 & 镜头释放键 */}
        <circle cx="122" cy="88" r="2.8" strokeWidth="0.7" />
        <path d="M 134 166 C 127 171, 128 180, 136 184 L 145 178" strokeWidth="0.95" />

        {/* SONY & α 型号铭文 */}
        <text x="122" y="75" fill="currentColor" stroke="none" fontSize="9.5" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          SONY
        </text>
        <text x="282" y="76" textAnchor="middle" fill="currentColor" stroke="none" fontSize="14" fontFamily={CAD_MONO}>
          α
        </text>
        <rect x="268" y="81" width="28" height="10" rx="1.5" strokeWidth="0.6" opacity="0.7" />
        <text x="282" y="88.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.4" fontFamily={CAD_MONO}>
          {subBadge}
        </text>

        {/* E-mount 卡口 + 传感器 */}
        <MountFlangeDetails
          cx={198}
          cy={138}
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

      <text x="180" y="232" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        SONY α{subBadge} · {isFF ? "36×24MM FF" : "23.5×15.6MM APS-C"}
      </text>
    </svg>
  );
}

/**
 * 2. Sony 专业军舰部微单正视工程蓝图（α7R IV / α7R V / α7 IV / α1）
 * 1:1 复刻标志性梯形中置 EVF 军舰部、左肩模式转盘、深握把、α7R 徽标与 6 螺钉全画幅 E 卡口。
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
    <svg viewBox="0 0 360 256" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={42} x2={318} yTop={42} yBottom={214} widthMm="131.3" heightMm="96.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 梯形中置 EVF 军舰部 */}
        <path d="M 148 76 L 160 44 H 224 L 236 76" strokeWidth="1.35" />
        <path d="M 168 44 L 172 38 H 212 L 216 44" strokeWidth="0.95" />
        <line x1="154" y1="68" x2="230" y2="68" strokeWidth="0.55" opacity="0.55" />
        <text x="192" y="61" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.5" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          SONY
        </text>

        {/* 左肩拨盘组 + 倾斜快门座 + 模式大转盘 */}
        <KnurledDial x={50} y={67} w={20} h={6} ribs={6} />
        <path d="M 68 74 L 74 66 H 100 L 106 74" strokeWidth="1.0" />
        <ellipse cx="87" cy="66" rx="11" ry="2.8" strokeWidth="0.95" />
        <KnurledDial x={109} y={60} w={36} h={14} ribs={11} />
        <line x1="109" y1="67" x2="145" y2="67" strokeWidth="0.5" opacity="0.6" />

        {/* 双肩三角背带耳 */}
        <path d="M 42 86 L 33 90 L 42 98" strokeWidth="0.9" />
        <path d="M 318 86 L 327 90 L 318 98" strokeWidth="0.9" />

        {/* 主机身外轮廓 */}
        <path
          d="M 52 76 H 308 C 314 76, 318 80, 318 86 V 202 C 318 209, 312 214, 305 214 H 55 C 48 214, 42 209, 42 202 V 86 C 42 80, 46 76, 52 76 Z"
          strokeWidth="1.35"
        />

        {/* 深邃蒙皮握把 + 嵌入式前滚轮 + 红外接收窗 */}
        <path d="M 114 76 V 214" strokeWidth="0.95" />
        <KnurledDial x={62} y={84} w={36} h={7.5} ribs={10} />
        <rect x="76" y="114" width="7" height="15" rx="3.5" strokeWidth="0.8" />
        <rect x="52" y="102" width="52" height="100" rx="8" strokeWidth="0.55" strokeDasharray="2 2.5" opacity="0.42" />

        {/* AF 辅助灯 & 镜头释放键 */}
        <circle cx="132" cy="88" r="3.6" strokeWidth="0.8" />
        <circle cx="132" cy="88" r="1.6" strokeWidth="0.5" opacity="0.7" />
        <path d="M 134 174 C 127 179, 128 189, 136 193 L 146 186" strokeWidth="0.95" />

        {/* 右侧 α + 7R 徽标 */}
        <text x="285" y="102" textAnchor="middle" fill="currentColor" stroke="none" fontSize="15" fontFamily={CAD_MONO}>
          α
        </text>
        <rect x="270" y="108" width="30" height="11" rx="1.5" strokeWidth="0.65" opacity="0.75" />
        <text x="285" y="116" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.6" fontFamily={CAD_MONO}>
          {cleanBadge}
        </text>

        {/* E-mount 卡口 + 全画幅 CMOS */}
        <MountFlangeDetails
          cx={192}
          cy={146}
          outerR={56}
          innerR={43}
          screwCount={6}
          contactsPosition="bottom"
          sensorW={54}
          sensorH={36}
          mountLabel="E-mount"
          alignAngleDeg={-62}
        />
      </g>

      <text x="180" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        SONY α{cleanBadge} · 36×24MM FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 3. Fujifilm GFX100S II 中画幅微单正视工程蓝图
 * 1:1 复刻粗壮斜切中画幅军舰部、右肩模式大拨盘、超大 44×33mm 传感器与 G 卡口。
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
    <svg viewBox="0 0 360 258" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={40} x2={320} yTop={42} yBottom={216} widthMm="150.0" heightMm="104.2" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 斜切宽肩军舰部 */}
        <path d="M 142 74 L 160 44 H 232 L 250 74" strokeWidth="1.35" />
        <path d="M 174 44 L 178 39 H 214 L 218 44" strokeWidth="0.9" />
        <text x="196" y="64" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.8" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          FUJIFILM
        </text>

        {/* 左肩斜坡快门台 + 嵌入式前滚轮 */}
        <path d="M 52 74 L 62 60 H 104 L 112 74" strokeWidth="1.1" />
        <ellipse cx="84" cy="62" rx="11" ry="2.6" strokeWidth="0.95" />
        {/* 右肩模式转盘 */}
        <KnurledDial x={262} y={60} w={40} h={10} ribs={12} />
        <line x1="264" y1="70" x2="300" y2="70" strokeWidth="0.8" />

        {/* 左右圆环背带耳 */}
        <circle cx="35" cy="84" r="5" strokeWidth="0.85" />
        <circle cx="325" cy="84" r="5" strokeWidth="0.85" />

        {/* 敦实中画幅机身轮廓 */}
        <rect x="40" y="74" width="280" height="142" rx="10" strokeWidth="1.35" />
        <path d="M 114 74 V 216" strokeWidth="0.85" />
        <KnurledDial x={60} y={88} w={34} h={6.5} ribs={10} />
        <rect x="50" y="106" width="54" height="98" rx="7" strokeWidth="0.55" strokeDasharray="2 2.5" opacity="0.4" />

        {/* 左侧自定义圆钮 + 下方镜头释放键 + 右上 AF 辅助灯 */}
        <circle cx="122" cy="138" r="6.5" strokeWidth="0.95" />
        <circle cx="136" cy="184" r="6" strokeWidth="0.95" />
        <circle cx="295" cy="89" r="4.8" strokeWidth="0.9" />
        <circle cx="295" cy="89" r="2.2" strokeWidth="0.55" opacity="0.7" />

        {/* 超大 G-mount 卡口 + 44×33mm 中画幅传感器 */}
        <MountFlangeDetails
          cx={196}
          cy={146}
          outerR={63}
          innerR={50}
          screwCount={6}
          contactsPosition="bottom"
          sensorW={62}
          sensorH={46}
          alignAngleDeg={-152}
        />
      </g>

      <text x="180" y="240" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        FUJIFILM {cleanModel} · 44×33MM MEDIUM FORMAT
      </text>
    </svg>
  );
}

/**
 * 4. Panasonic LUMIX S1R II / S5 II 全画幅 L 卡口工程蓝图
 * 1:1 复刻硬朗折面军舰部、双滚花顶转盘（右侧红环驱动转盘）、顶部触点 L 卡口与右下角前置 REC 键。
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
    <svg viewBox="0 0 360 258" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={42} x2={318} yTop={40} yBottom={216} widthMm="134.3" heightMm="102.3" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 硬朗折面军舰部 */}
        <path d="M 148 76 L 162 42 H 222 L 236 76" strokeWidth="1.35" />
        <path d="M 170 42 L 174 37 H 210 L 214 42" strokeWidth="0.9" />
        <line x1="154" y1="69" x2="230" y2="69" strokeWidth="0.55" opacity="0.55" />
        <text x="192" y="61.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          LUMIX
        </text>

        {/* 左肩倾斜快门 + 模式大转盘 */}
        <path d="M 52 76 L 62 66 H 98 L 106 76" strokeWidth="1.05" />
        <ellipse cx="80" cy="66" rx="11.5" ry="2.8" strokeWidth="0.95" />
        <KnurledDial x={109} y={56} w={36} h={13} ribs={11} />
        <rect x="122" y="53" width="10" height="3" strokeWidth="0.7" />

        {/* 右肩标志性驱动转盘（带双层装饰环） */}
        <KnurledDial x={242} y={56} w={42} h={11} ribs={13} />
        <rect x="244" y="67" width="38" height="4.5" strokeWidth="1.05" />
        <line x1="244" y1="69.2" x2="282" y2="69.2" strokeWidth="0.55" strokeDasharray="3 1.5" />

        {/* 主机身 */}
        <rect x="42" y="76" width="276" height="140" rx="10" strokeWidth="1.35" />
        <path d="M 110 76 V 216" strokeWidth="0.9" />
        <rect x="50" y="96" width="50" height="108" rx="6" strokeWidth="0.55" strokeDasharray="2 2.5" opacity="0.42" />

        {/* 卡口左侧双圆形键（释放键 + Fn 键） */}
        <circle cx="122" cy="128" r="6.8" strokeWidth="0.95" />
        <circle cx="126" cy="176" r="7.5" strokeWidth="0.95" />

        {/* 右侧型号徽标 + 前置大圆 REC 键 */}
        <rect x="266" y="100" width="34" height="12" rx="1.5" strokeWidth="0.65" opacity="0.78" />
        <text x="283" y="108.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.6" fontFamily={CAD_MONO}>
          {cleanBadge}
        </text>
        {showRecButton && (
          <g>
            <circle cx="286" cy="182" r="9.5" strokeWidth="1.05" />
            <circle cx="286" cy="182" r="6.2" strokeWidth="0.75" />
          </g>
        )}

        {/* L-mount 卡口（顶部电子触点 + 4 螺钉 + 7:30 红点） */}
        <MountFlangeDetails
          cx={192}
          cy={148}
          outerR={56}
          innerR={44}
          screwCount={4}
          contactsPosition="top"
          sensorW={54}
          sensorH={36}
          alignAngleDeg={136}
        />
      </g>

      <text x="180" y="240" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        LUMIX {cleanBadge} · L-MOUNT FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 5. Fujifilm X-E4 极简平顶旁轴微单正视工程蓝图
 * 复刻直角极简平板机身、顶部快门速度与曝光补偿双拨盘、纯净前脸与 X 卡口。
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
    <svg viewBox="0 0 360 250" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={48} x2={312} yTop={66} yBottom={206} widthMm="121.3" heightMm="72.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶部双机械拨盘（曝光补偿 + 快门速度）+ 快门钮 + 热靴 */}
        <KnurledDial x={62} y={56} w={22} h={10} ribs={7} />
        <rect x="92" y="59" width="12" height="7" rx="1" strokeWidth="0.9" />
        <line x1="98" y1="54" x2="98" y2="59" strokeWidth="1.2" />
        <KnurledDial x={112} y={55} w={34} h={11} ribs={11} />
        <rect x="174" y="61" width="38" height="5" strokeWidth="0.85" />

        {/* 极简矩形平顶机身 */}
        <rect x="48" y="66" width="264" height="140" rx="6" strokeWidth="1.35" />
        {/* 顶部金属银顶盖与饰皮分界双线 */}
        <line x1="48" y1="90" x2="312" y2="90" strokeWidth="0.9" />
        <line x1="48" y1="192" x2="312" y2="192" strokeWidth="0.65" opacity="0.65" />

        {/* 前置嵌入式小滚轮 + AF 辅助灯 + 镜头释放键 */}
        <KnurledDial x={70} y={96} w={22} h={5.5} ribs={7} />
        <circle cx="282" cy="100" r="3" strokeWidth="0.8" />
        <circle cx="128" cy="148" r="5" strokeWidth="0.85" />

        {/* FUJIFILM 与 X-E4 雕刻字样 */}
        <text x="278" y="82" textAnchor="end" fill="currentColor" stroke="none" fontSize="8.5" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          FUJIFILM
        </text>
        <text x="68" y="82" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.14em" fontFamily={CAD_MONO} opacity="0.82">
          {cleanModel}
        </text>

        {/* X-mount 卡口 + APS-C 传感器 */}
        <MountFlangeDetails
          cx={192}
          cy={142}
          outerR={52}
          innerR={40}
          screwCount={4}
          contactsPosition="bottom"
          sensorW={40}
          sensorH={27}
          alignAngleDeg={-90}
        />
      </g>

      <text x="180" y="232" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        FUJIFILM {cleanModel} · X-MOUNT APS-C
      </text>
    </svg>
  );
}

/**
 * 6. Sony NEX-7 经典 Tri-Navi 微单工程蓝图
 * 复刻棱角分明的镁合金平顶盒身、右肩高耸握把与标志性顶部三转盘轮廓。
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
        <BodyDimensions arrowId={arrId} x1={50} x2={310} yTop={66} yBottom={204} widthMm="120.0" heightMm="67.0" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶部内置弹出闪光灯线 + Tri-Navi 双控制转盘轮廓 */}
        <rect x="166" y="61" width="44" height="5" rx="1" strokeWidth="0.9" />
        <KnurledDial x={66} y={58} w={24} h={8} ribs={8} />
        <KnurledDial x={96} y={59} w={22} h={7} ribs={7} />

        {/* 主机身（偏平锐利工业折角） */}
        <path
          d="M 50 74 C 50 69, 54 66, 60 66 H 302 C 306 66, 310 70, 310 75 V 196 C 310 201, 306 204, 300 204 H 60 C 54 204, 50 200, 50 194 Z"
          strokeWidth="1.35"
        />
        {/* 突出立体握把分界 */}
        <path d="M 104 66 C 108 106, 108 164, 104 204" strokeWidth="0.95" />
        <line x1="50" y1="84" x2="310" y2="84" strokeWidth="0.55" opacity="0.5" />
        <rect x="57" y="96" width="38" height="96" rx="5" strokeWidth="0.55" strokeDasharray="2 2.5" opacity="0.42" />

        <text x="118" y="79" fill="currentColor" stroke="none" fontSize="9" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          SONY
        </text>
        <text x="294" y="79" textAnchor="end" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.12em" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>
        <circle cx="286" cy="96" r="2.8" strokeWidth="0.75" />
        <circle cx="132" cy="176" r="4.5" strokeWidth="0.8" />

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

      <text x="180" y="230" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        SONY {cleanModel} · TRI-NAVI APS-C
      </text>
    </svg>
  );
}

/**
 * 7. Xiaomi 15 徕卡三摄方阵影像手机背面工程蓝图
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
        <BodyDimensions arrowId={arrId} x1={62} x2={198} yTop={36} yBottom={286} widthMm="71.2" heightMm="152.3" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 手机背面圆角直边轮廓 + 侧边音量/电源键 */}
        <rect x="62" y="36" width="136" height="250" rx="22" strokeWidth="1.35" />
        <rect x="66" y="40" width="128" height="242" rx="18.5" strokeWidth="0.45" opacity="0.4" />
        <line x1="199.5" y1="88" x2="199.5" y2="118" strokeWidth="1.3" />
        <line x1="199.5" y1="130" x2="199.5" y2="146" strokeWidth="1.3" />

        {/* 左上角圆角方形 LEICA 三摄 Deco */}
        <rect x="74" y="49" width="66" height="66" rx="14" strokeWidth="1.15" />
        <rect x="77" y="52" width="60" height="60" rx="11.5" strokeWidth="0.45" opacity="0.55" />

        {/* 三颗光学镜头（主摄 / 超广角 / 浮动长焦）+ 居中十字对焦轴 */}
        {[
          { cx: 92, cy: 67, r: 9.5 },
          { cx: 122, cy: 67, r: 9.5 },
          { cx: 92, cy: 97, r: 9.5 },
        ].map((l, idx) => (
          <g key={idx}>
            <circle cx={l.cx} cy={l.cy} r={l.r} strokeWidth="1.05" />
            <circle cx={l.cx} cy={l.cy} r={l.r - 3.4} strokeWidth="0.65" opacity="0.8" />
            <circle cx={l.cx} cy={l.cy} r="2.2" strokeWidth="0.5" opacity="0.65" />
          </g>
        ))}

        {/* 右下角激光对焦 + 闪光灯格 */}
        <circle cx="122" cy="97" r="5" strokeWidth="0.75" strokeDasharray="1.8 1.4" />
        <circle cx="122" cy="97" r="1.8" strokeWidth="0.6" />
        <text x="107" y="84.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.82">
          LEICA
        </text>
        <text x="107" y="124" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.8" letterSpacing="0.08em" fontFamily={CAD_MONO} opacity="0.6">
          VARIO-SUMMILUX 1:1.62-2.2
        </text>

        {/* 底部品牌竖排微标 */}
        <text x="130" y="256" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.22em" fontFamily={CAD_MONO} opacity="0.72">
          {cleanModel}
        </text>
      </g>
    </svg>
  );
}

/**
 * 8. Xiaomi 10 Ultra 潜望四摄旗舰手机背面工程蓝图
 * 复刻标志性竖排大矩阵模组 + 顶部银框 120X 方形潜望长焦窗口 + 三颗竖排主摄。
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
        <BodyDimensions arrowId={arrId} x1={62} x2={198} yTop={34} yBottom={288} widthMm="75.0" heightMm="162.4" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <rect x="62" y="34" width="136" height="254" rx="20" strokeWidth="1.35" />
        <rect x="66" y="38" width="128" height="246" rx="17" strokeWidth="0.45" opacity="0.4" />
        <line x1="199.5" y1="88" x2="199.5" y2="118" strokeWidth="1.3" />
        <line x1="199.5" y1="130" x2="199.5" y2="146" strokeWidth="1.3" />

        {/* 竖向大矩阵四摄模组 */}
        <rect x="74" y="46" width="46" height="114" rx="12" strokeWidth="1.15" />
        {/* 顶部 120X 银框方形潜望长焦镜组 */}
        <rect x="78" y="50" width="38" height="28" rx="7" strokeWidth="0.95" />
        <rect x="88" y="57" width="18" height="14" rx="2.5" strokeWidth="0.95" />
        <circle cx="97" cy="64" r="3.4" strokeWidth="0.6" />
        <text x="128" y="65" fill="currentColor" stroke="none" fontSize="6.4" fontWeight="600" letterSpacing="0.08em" fontFamily={CAD_MONO}>
          120X
        </text>
        <text x="128" y="73" fill="currentColor" stroke="none" fontSize="4.6" fontFamily={CAD_MONO} opacity="0.65">
          12-120MM
        </text>

        {/* 下方三颗竖排光学镜头 */}
        {[94, 118, 142].map((cy, idx) => (
          <g key={idx}>
            <circle cx="97" cy={cy} r="9" strokeWidth="1.05" />
            <circle cx="97" cy={cy} r="5.4" strokeWidth="0.6" opacity="0.78" />
            <circle cx="97" cy={cy} r="2" strokeWidth="0.45" opacity="0.6" />
          </g>
        ))}

        {/* 侧旁双色温闪光灯与传感器 */}
        <circle cx="132" cy="94" r="3.2" strokeWidth="0.75" />
        <rect x="130" y="106" width="4" height="14" rx="2" strokeWidth="0.65" opacity="0.65" />

        <text x="130" y="258" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.8" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.72">
          {cleanModel}
        </text>
      </g>
    </svg>
  );
}

/**
 * 9. LG G8 ThinQ 纯平横排三摄手机背面工程蓝图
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
        <BodyDimensions arrowId={arrId} x1={64} x2={196} yTop={36} yBottom={286} widthMm="71.8" heightMm="151.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <rect x="64" y="36" width="132" height="250" rx="21" strokeWidth="1.35" />
        <rect x="68" y="40" width="124" height="242" rx="18" strokeWidth="0.45" opacity="0.38" />

        {/* 标志性纯平横向三摄玻璃内嵌条（零凸起虚线框） */}
        <rect x="88" y="70" width="84" height="24" rx="12" strokeWidth="0.85" strokeDasharray="3 2" opacity="0.7" />
        {[104, 124, 144].map((cx, idx) => (
          <g key={idx}>
            <circle cx={cx} cy="82" r="6.8" strokeWidth="1.0" />
            <circle cx={cx} cy="82" r="3.4" strokeWidth="0.6" opacity="0.75" />
          </g>
        ))}
        <circle cx="161" cy="82" r="3" strokeWidth="0.75" />

        {/* 居中圆形后置指纹识别键 */}
        <circle cx="130" cy="118" r="10.5" strokeWidth="1.05" />
        <circle cx="130" cy="118" r="7.5" strokeWidth="0.5" opacity="0.6" />

        <text x="130" y="246" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.75">
          {cleanModel}
        </text>
      </g>
    </svg>
  );
}

/**
 * 10. Leica M11 / M-System 旁轴经典工程蓝图（开源扩充）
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
    <svg viewBox="0 0 360 250" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={40} x2={320} yTop={62} yBottom={208} widthMm="139.0" heightMm="80.0" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶盖拨盘：ISO / 快门 / 热靴 */}
        <KnurledDial x={66} y={53} w={26} h={9} ribs={8} />
        <rect x="98" y="55" width="12" height="7" rx="1" strokeWidth="0.9" />
        <line x1="104" y1="50" x2="104" y2="55" strokeWidth="1.2" />
        <KnurledDial x={116} y={53} w={28} h={9} ribs={9} />
        <rect x="174" y="57" width="36" height="5" strokeWidth="0.85" />
        <KnurledDial x={264} y={54} w={26} h={8} ribs={8} />

        {/* 经典半圆胶囊两端 M 机身 */}
        <rect x="40" y="62" width="280" height="146" rx="22" strokeWidth="1.35" />
        {/* 顶盖黄铜分模线与底盖接缝 */}
        <line x1="40" y1="98" x2="320" y2="98" strokeWidth="0.95" />
        <line x1="42" y1="194" x2="318" y2="194" strokeWidth="0.7" opacity="0.65" />

        {/* 标志性三联旁轴光学窗（取景窗 / 采光窗 / 测距窗） */}
        <rect x="252" y="72" width="26" height="18" rx="2.5" strokeWidth="1.05" />
        <rect x="256" y="75" width="18" height="12" strokeWidth="0.55" opacity="0.65" />
        <rect x="216" y="74" width="24" height="14" rx="1.5" strokeWidth="0.95" />
        <rect x="148" y="75" width="12" height="12" rx="1.5" strokeWidth="0.9" />

        {/* 标志性圆形小红点徽标 */}
        <circle cx="88" cy="80" r="8.5" strokeWidth="1.0" />
        <text x="88" y="82.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5.4" fontFamily={CAD_MONO}>
          M
        </text>

        {/* 取景线框拨杆 & 镜头释放键 */}
        <path d="M 114 114 V 136 L 122 140" strokeWidth="1.05" />
        <circle cx="114" cy="114" r="2.8" strokeWidth="0.8" />
        <circle cx="128" cy="166" r="5" strokeWidth="0.85" />

        {/* M-mount 卡口（4 螺钉 + 无底触点改为 6-bit 编码点） */}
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

      <text x="180" y="232" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.68">
        {cleanModel} · RANGEFINDER 36×24MM
      </text>
    </svg>
  );
}

/**
 * 11. Hasselblad X2D 100C 北欧雕塑感中画幅机身工程蓝图（开源扩充）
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
  const cleanModel = model.trim().toUpperCase().slice(0, 12) || "X2D 100C";

  return (
    <svg viewBox="0 0 360 256" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={42} x2={318} yTop={44} yBottom={214} widthMm="148.5" heightMm="106.0" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 极简北欧平直梯形 EVF */}
        <path d="M 152 74 L 162 46 H 228 L 238 74" strokeWidth="1.3" />
        <text x="195" y="64" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.8" fontWeight="600" letterSpacing="0.2em" fontFamily={CAD_MONO}>
          HASSELBLAD
        </text>

        {/* 左肩斜坡快门（标志性圆钮）+ 右肩极简模式旋钮 */}
        <path d="M 48 74 L 64 58 H 104 L 114 74" strokeWidth="1.1" />
        <circle cx="80" cy="66" r="6" strokeWidth="1.0" />
        <circle cx="80" cy="66" r="2.6" strokeWidth="0.65" />
        <KnurledDial x={262} y={62} w={36} h={12} ribs={10} />

        {/* CNC 铣削铝块外轮廓 */}
        <path
          d="M 48 74 H 312 C 316 74, 318 77, 318 82 V 206 C 318 211, 314 214, 308 214 H 52 C 46 214, 42 210, 42 204 V 82 C 42 77, 44 74, 48 74 Z"
          strokeWidth="1.35"
        />
        <path d="M 108 74 V 214" strokeWidth="0.8" />
        <KnurledDial x={58} y={84} w={34} h={6} ribs={9} />

        {/* 哈苏 H 标微刻 */}
        <text x="292" y="102" textAnchor="middle" fill="currentColor" stroke="none" fontSize="11" fontWeight="600" fontFamily={CAD_MONO}>
          H
        </text>

        {/* XCD 中画幅卡口 + 44×33 传感器 */}
        <MountFlangeDetails
          cx={195}
          cy={146}
          outerR={60}
          innerR={48}
          screwCount={6}
          contactsPosition="bottom"
          sensorW={60}
          sensorH={45}
          alignAngleDeg={-90}
        />
      </g>

      <text x="180" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.68">
        HASSELBLAD {cleanModel} · 44×33MM
      </text>
    </svg>
  );
}

/**
 * 12. Canon EOS R 系列全画幅机身工程蓝图（开源扩充）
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
  const cleanModel = model.trim().toUpperCase().slice(0, 12) || "EOS R5";

  return (
    <svg viewBox="0 0 360 256" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={42} x2={318} yTop={42} yBottom={214} widthMm="138.5" heightMm="97.5" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 标志性流线弧顶五棱镜 */}
        <path d="M 136 78 C 146 46, 166 40, 192 40 C 218 40, 238 46, 248 78" strokeWidth="1.35" />
        <text x="192" y="64" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.5" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          Canon
        </text>

        {/* 流线圆润机身 */}
        <path
          d="M 52 78 H 308 C 314 78, 318 84, 318 92 V 200 C 318 209, 310 214, 300 214 H 60 C 50 214, 42 209, 42 200 V 92 C 42 84, 46 78, 52 78 Z"
          strokeWidth="1.35"
        />
        <path d="M 112 78 C 116 116, 114 176, 110 214" strokeWidth="0.9" />
        <KnurledDial x={62} y={84} w={30} h={6.5} ribs={9} />
        <circle cx="80" cy="70" r="5" strokeWidth="0.9" />
        <text x="284" y="102" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8.5" letterSpacing="0.12em" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>
        <circle cx="132" cy="182" r="5.5" strokeWidth="0.85" />

        {/* 54mm 大口径 RF 卡口 */}
        <MountFlangeDetails
          cx={192}
          cy={148}
          outerR={58}
          innerR={46}
          screwCount={4}
          contactsPosition="bottom"
          sensorW={54}
          sensorH={36}
          alignAngleDeg={-90}
        />
      </g>

      <text x="180" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        CANON {cleanModel} · RF-MOUNT 54MM
      </text>
    </svg>
  );
}

/**
 * 13. Nikon Z 系列全画幅机身工程蓝图（开源扩充）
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
  const cleanModel = model.trim().toUpperCase().slice(0, 10) || "Z8";

  return (
    <svg viewBox="0 0 360 256" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={40} x2={320} yTop={40} yBottom={214} widthMm="144.0" heightMm="118.5" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 锐利梯形尼康军舰部 */}
        <path d="M 142 76 L 158 42 H 226 L 242 76" strokeWidth="1.35" />
        <text x="192" y="63" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10.5" fontWeight="600" letterSpacing="0.12em" fontFamily={CAD_MONO}>
          Nikon
        </text>
        <KnurledDial x={252} y={59} w={36} h={11} ribs={11} />
        <path d="M 56 76 L 66 64 H 100 L 108 76" strokeWidth="1.05" />

        <rect x="40" y="76" width="280" height="138" rx="9" strokeWidth="1.35" />
        <path d="M 110 76 V 214" strokeWidth="0.9" />
        {/* 标志性尼康红三角斜杠 */}
        <path d="M 74 96 L 88 102 L 84 114 L 74 106 Z" strokeWidth="0.95" />
        {/* 双 Fn 前置功能键 */}
        <rect x="116" y="136" width="8" height="12" rx="2" strokeWidth="0.8" />
        <rect x="116" y="154" width="8" height="12" rx="2" strokeWidth="0.8" />

        <text x="288" y="102" textAnchor="middle" fill="currentColor" stroke="none" fontSize="11" fontWeight="600" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>

        {/* 超大 55mm Z-mount 卡口 */}
        <MountFlangeDetails
          cx={192}
          cy={148}
          outerR={60}
          innerR={48}
          screwCount={4}
          contactsPosition="top"
          sensorW={54}
          sensorH={36}
          alignAngleDeg={-120}
        />
      </g>

      <text x="180" y="238" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        NIKON {cleanModel} · Z-MOUNT 55MM
      </text>
    </svg>
  );
}

/**
 * 14. Ricoh GR III 口袋街拍卡片机工程蓝图（开源扩充）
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
  const cleanModel = model.trim().toUpperCase().slice(0, 10) || "GR III";

  return (
    <svg viewBox="0 0 360 250" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={58} x2={302} yTop={68} yBottom={202} widthMm="109.4" heightMm="61.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 极简平顶 + 顶部模式拨盘 + 椭圆快门 */}
        <ellipse cx="94" cy="65" rx="12" ry="3" strokeWidth="0.95" />
        <KnurledDial x={122} y={60} w={26} h={8} ribs={8} />
        <rect x="172" y="64" width="32" height="4" strokeWidth="0.8" />

        {/* 口袋镁合金主体 */}
        <rect x="58" y="68" width="244" height="134" rx="10" strokeWidth="1.35" />
        <path d="M 104 68 V 202" strokeWidth="0.8" opacity="0.7" />
        <rect x="64" y="84" width="34" height="106" rx="5" strokeWidth="0.55" strokeDasharray="2 2.5" opacity="0.4" />
        <text x="81" y="186" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.5" fontWeight="600" letterSpacing="0.08em" fontFamily={CAD_MONO}>
          GR
        </text>
        <text x="284" y="84" textAnchor="end" fill="currentColor" stroke="none" fontSize="7" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.75">
          RICOH
        </text>

        {/* 标志性三层同心伸缩定焦镜筒 + 叶片镜头盖线 */}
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
    <svg viewBox="0 0 360 250" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={52} x2={308} yTop={66} yBottom={204} widthMm="112.6" heightMm="69.9" />
      )}

      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 顶部 CINE | STILL 拨钮 + 快门 + 散热槽 */}
        <rect x="74" y="59" width="22" height="7" rx="1.5" strokeWidth="0.9" />
        <rect x="110" y="61" width="32" height="5" rx="1" strokeWidth="0.85" />
        <text x="126" y="57" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5" fontFamily={CAD_MONO} opacity="0.72">
          CINE | STILL
        </text>

        {/* 纯粹机械切削矩形方块 */}
        <rect x="52" y="66" width="256" height="138" rx="4" strokeWidth="1.35" />
        {/* 两侧标志性散热格栅散热片 */}
        <g strokeWidth="0.75" opacity="0.75">
          {[82, 92, 102, 112, 122, 132, 142, 152, 162, 172, 182].map((y) => (
            <g key={y}>
              <line x1="52" y1={y} x2="64" y2={y} />
              <line x1="296" y1={y} x2="308" y2={y} />
            </g>
          ))}
        </g>

        <text x="80" y="84" fill="currentColor" stroke="none" fontSize="8.5" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          SIGMA
        </text>
        <text x="282" y="84" textAnchor="end" fill="currentColor" stroke="none" fontSize="7.4" fontFamily={CAD_MONO} opacity="0.82">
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

      <text x="180" y="230" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.68">
        {cleanModel} · L-MOUNT MODULAR FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 16. Fujifilm X-T5 复古中置取景器三拨盘工程蓝图（开源扩充）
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
  const cleanModel = model.trim().toUpperCase().slice(0, 10) || "X-T5";

  return (
    <svg viewBox="0 0 360 256" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={46} x2={314} yTop={44} yBottom={212} widthMm="129.5" heightMm="91.0" />
      )}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 148 76 L 164 46 H 220 L 236 76" strokeWidth="1.3" />
        <text x="192" y="65" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.2" fontWeight="600" letterSpacing="0.16em" fontFamily={CAD_MONO}>
          FUJIFILM
        </text>
        <KnurledDial x={56} y={62} w={22} h={10} ribs={7} />
        <rect x="84" y="64" width="12" height="8" rx="1" strokeWidth="0.9" />
        <line x1="90" y1="58" x2="90" y2="64" strokeWidth="1.2" />
        <KnurledDial x={102} y={59} w={34} h={13} ribs={11} />
        <KnurledDial x={250} y={59} w={34} h={13} ribs={11} />

        <rect x="46" y="76" width="268" height="136" rx="8" strokeWidth="1.35" />
        <line x1="46" y1="96" x2="314" y2="96" strokeWidth="0.85" />
        <path d="M 104 96 V 212" strokeWidth="0.8" opacity="0.7" />
        <KnurledDial x={62} y={102} w={24} h={6} ribs={8} />
        <circle cx="288" cy="178" r="9" strokeWidth="0.95" />
        <line x1="288" y1="169" x2="294" y2="164" strokeWidth="1.1" />
        <text x="294" y="90" textAnchor="end" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>

        <MountFlangeDetails
          cx={192}
          cy={148}
          outerR={52}
          innerR={40}
          screwCount={4}
          contactsPosition="bottom"
          sensorW={40}
          sensorH={27}
        />
      </g>
      <text x="180" y="236" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        FUJIFILM {cleanModel} · X-MOUNT APS-C
      </text>
    </svg>
  );
}

/**
 * 17. Fujifilm X100VI 固定镜头旁轴街拍机工程蓝图（开源扩充）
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
  const cleanModel = model.trim().toUpperCase().slice(0, 10) || "X100VI";

  return (
    <svg viewBox="0 0 360 250" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={48} x2={312} yTop={64} yBottom={204} widthMm="128.0" heightMm="74.8" />
      )}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <KnurledDial x={62} y={56} w={22} h={8} ribs={7} />
        <rect x="92" y="57" width="12" height="7" rx="1" strokeWidth="0.9" />
        <line x1="98" y1="52" x2="98" y2="57" strokeWidth="1.2" />
        <KnurledDial x={112} y={54} w={34} h={10} ribs={11} />
        <rect x="174" y="60" width="36" height="4" strokeWidth="0.8" />

        <rect x="48" y="64" width="264" height="140" rx="11" strokeWidth="1.35" />
        <line x1="48" y1="96" x2="312" y2="96" strokeWidth="0.9" />
        <line x1="48" y1="190" x2="312" y2="190" strokeWidth="0.65" opacity="0.65" />

        <rect x="256" y="72" width="28" height="18" rx="3" strokeWidth="1.05" />
        <rect x="261" y="76" width="18" height="10" strokeWidth="0.55" opacity="0.7" />
        <path d="M 118 112 V 134 L 126 138" strokeWidth="1.05" />
        <circle cx="118" cy="112" r="2.8" strokeWidth="0.8" />
        <rect x="218" y="75" width="22" height="11" rx="2" strokeWidth="0.85" />

        <circle cx="192" cy="144" r="50" strokeWidth="1.3" />
        <circle cx="192" cy="144" r="44" strokeWidth="0.7" strokeDasharray="2 2" opacity="0.75" />
        <circle cx="192" cy="144" r="34" strokeWidth="1.0" />
        <circle cx="192" cy="144" r="22" strokeWidth="0.85" />
        <circle cx="192" cy="144" r="11" strokeWidth="0.6" opacity="0.72" />
        <text x="192" y="118" textAnchor="middle" fill="currentColor" stroke="none" fontSize="4.8" fontFamily={CAD_MONO} opacity="0.78">
          SUPER EBC FUJINON 23mm 1:2
        </text>
      </g>
      <text x="180" y="230" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.18em" fontFamily={CAD_MONO} opacity="0.68">
        FUJIFILM {cleanModel} · HYBRID OVF/EVF
      </text>
    </svg>
  );
}

/**
 * 18. Nikon Zf 复古黄铜拨盘全画幅机身工程蓝图（开源扩充）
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
  const cleanModel = model.trim().slice(0, 8) || "Zf";

  return (
    <svg viewBox="0 0 360 256" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <CadArrowDef id={arrId} />
      </defs>
      {showDimensions && (
        <BodyDimensions arrowId={arrId} x1={40} x2={320} yTop={44} yBottom={212} widthMm="144.0" heightMm="103.0" />
      )}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 148 76 L 164 46 H 220 L 236 76" strokeWidth="1.3" />
        <text x="192" y="65" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10" fontWeight="600" letterSpacing="0.14em" fontFamily={CAD_MONO}>
          Nikon
        </text>
        <KnurledDial x={54} y={62} w={22} h={10} ribs={7} />
        <KnurledDial x={102} y={58} w={34} h={14} ribs={11} />
        <KnurledDial x={250} y={58} w={36} h={14} ribs={12} />

        <rect x="40" y="76" width="280" height="136" rx="7" strokeWidth="1.35" />
        <line x1="40" y1="98" x2="320" y2="98" strokeWidth="0.9" />
        <line x1="40" y1="198" x2="320" y2="198" strokeWidth="0.65" opacity="0.65" />
        <text x="64" y="91" fill="currentColor" stroke="none" fontSize="9.5" fontWeight="600" fontFamily={CAD_MONO}>
          {cleanModel}
        </text>

        <MountFlangeDetails
          cx={192}
          cy={148}
          outerR={58}
          innerR={46}
          screwCount={4}
          contactsPosition="top"
          sensorW={54}
          sensorH={36}
          alignAngleDeg={-120}
        />
      </g>
      <text x="180" y="236" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.68">
        NIKON {cleanModel.toUpperCase()} · HERITAGE FULL FRAME
      </text>
    </svg>
  );
}

/**
 * 19. iPhone Pro 三摄三角阵影像手机背面工程蓝图（开源扩充）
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
        <BodyDimensions arrowId={arrId} x1={62} x2={198} yTop={36} yBottom={286} widthMm="71.5" heightMm="149.6" />
      )}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <rect x="62" y="36" width="136" height="250" rx="24" strokeWidth="1.35" />
        <rect x="66" y="40" width="128" height="242" rx="20.5" strokeWidth="0.45" opacity="0.4" />
        <line x1="60.5" y1="84" x2="60.5" y2="96" strokeWidth="1.2" />
        <line x1="60.5" y1="106" x2="60.5" y2="124" strokeWidth="1.2" />
        <line x1="60.5" y1="132" x2="60.5" y2="150" strokeWidth="1.2" />
        <line x1="199.5" y1="104" x2="199.5" y2="132" strokeWidth="1.2" />

        <rect x="74" y="48" width="66" height="68" rx="16" strokeWidth="1.15" />
        {[
          { cx: 92, cy: 66 },
          { cx: 92, cy: 98 },
          { cx: 122, cy: 82 },
        ].map((l, idx) => (
          <g key={idx}>
            <circle cx={l.cx} cy={l.cy} r="10.5" strokeWidth="1.1" />
            <circle cx={l.cx} cy={l.cy} r="6.8" strokeWidth="0.65" opacity="0.78" />
            <circle cx={l.cx} cy={l.cy} r="2.6" strokeWidth="0.5" opacity="0.62" />
          </g>
        ))}
        <circle cx="122" cy="60" r="3.8" strokeWidth="0.8" />
        <circle cx="122" cy="104" r="3.8" strokeWidth="0.8" />
        <circle cx="130" cy="166" r="24" strokeWidth="0.55" strokeDasharray="3 2.5" opacity="0.42" />
        <line x1="130" y1="195" x2="130" y2="207" strokeWidth="0.7" opacity="0.45" />

        <text x="130" y="258" textAnchor="middle" fill="currentColor" stroke="none" fontSize="6.8" letterSpacing="0.16em" fontFamily={CAD_MONO} opacity="0.72">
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

  // 1. Sony α7C / α7C II / α7CR
  if (full.includes("7cm2") || full.includes("7c") || full.includes("a7c")) {
    const badge = full.includes("m2") || full.includes("ii") ? "7C II" : full.includes("cr") ? "7CR" : "7C";
    return <SonyCompactBodyBlueprint variant="a7c2" badge={badge} showDimensions={showDimensions} className={className} />;
  }

  // 2. Sony α6700 / α6600 / α6400 / α6000 系列
  if (full.includes("6700") || full.includes("6600") || full.includes("6400") || full.includes("6100") || full.includes("6000")) {
    const num = full.match(/(6\d00)/)?.[1] || "6700";
    return <SonyCompactBodyBlueprint variant="a6700" badge={num} showDimensions={showDimensions} className={className} />;
  }

  // 3. Sony NEX 系列
  if (full.includes("nex")) {
    const num = full.match(/nex-?(\w+)/i)?.[1]?.toUpperCase() || "7";
    return <SonyNexRangefinderBlueprint model={`NEX-${num}`} showDimensions={showDimensions} className={className} />;
  }

  // 4. Sony α7R / α7 / α9 / α1 军舰部微单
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

  // 5. Fujifilm GFX 中画幅
  if (full.includes("gfx")) {
    const clean = label.replace(/fujifilm/i, "").trim() || model.trim() || "GFX100S II";
    return <FujiGfxBodyBlueprint model={clean} showDimensions={showDimensions} className={className} />;
  }

  // 6. Fujifilm X100 混合旁轴定焦
  if (full.includes("x100")) {
    return <FujiX100CompactBlueprint model={model.trim() || "X100VI"} showDimensions={showDimensions} className={className} />;
  }

  // 7. Fujifilm X-T 复古三拨盘
  if (full.includes("x-t")) {
    return <FujiXTClassicBlueprint model={model.trim() || "X-T5"} showDimensions={showDimensions} className={className} />;
  }

  // 8. Fujifilm X-E / X-Pro / X-M 旁轴系列
  if (full.includes("fujifilm") || full.includes("x-e") || full.includes("x-pro") || full.includes("x-m")) {
    const clean = model.trim() || "X-E4";
    return <FujiRangefinderBlueprint model={clean} showDimensions={showDimensions} className={className} />;
  }

  // 9. Panasonic LUMIX S 系列（S1R II / S5 II）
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

  // 10. Apple iPhone Pro
  if (full.includes("iphone") || full.includes("apple")) {
    return <IPhoneProTripleBlueprint model={label || model || "IPHONE 16 PRO"} showDimensions={showDimensions} className={className} />;
  }

  // 11. Xiaomi 10 Ultra / 潜望 Ultra 系列
  if (full.includes("m2007j1sc") || (full.includes("xiaomi") && full.includes("ultra")) || full.includes("10 ultra")) {
    return <XiaomiUltraPeriscopeBlueprint model={label || model || "XIAOMI 10 ULTRA"} showDimensions={showDimensions} className={className} />;
  }

  // 12. Xiaomi 15 / 14 / 13 徕卡方阵手机
  if (full.includes("xiaomi") || full.includes("redmi") || full.includes("mi ")) {
    return <XiaomiSquareLeicaBlueprint model={label || model || "XIAOMI 15"} showDimensions={showDimensions} className={className} />;
  }

  // 13. LG G8 ThinQ 纯平横排三摄手机
  if (full.includes("lm-g820") || full.includes("lg g8") || full.includes("thinq") || /\blg\b/.test(full)) {
    return <LgFlushPhoneBlueprint model={label || "LG G8 THINQ"} showDimensions={showDimensions} className={className} />;
  }

  // 14. Leica M / Q
  if (full.includes("leica")) {
    return <LeicaMRangefinderBlueprint model={model || "LEICA M11"} showDimensions={showDimensions} className={className} />;
  }

  // 15. Hasselblad X2D / X1D
  if (full.includes("hasselblad") || full.includes("x2d") || full.includes("x1d")) {
    return <HasselbladXBodyBlueprint model={model || "X2D 100C"} showDimensions={showDimensions} className={className} />;
  }

  // 16. Canon EOS R
  if (full.includes("canon") || full.includes("eos")) {
    return <CanonRBodyBlueprint model={model || "EOS R5"} showDimensions={showDimensions} className={className} />;
  }

  // 17. Nikon Zf / Zfc 复古系列
  if (/\bzf[c]?\b/.test(full) || full.includes("nikon zf")) {
    return <NikonZfRetroBlueprint model={full.includes("zfc") ? "Zfc" : "Zf"} showDimensions={showDimensions} className={className} />;
  }

  // 18. Nikon Z
  if (full.includes("nikon") || /\bz[0-9]\b/.test(full)) {
    return <NikonZBodyBlueprint model={model || "Z8"} showDimensions={showDimensions} className={className} />;
  }

  // 19. Ricoh GR
  if (full.includes("ricoh") || /\bgr\s*(iii|3|ii|2|x)/i.test(full)) {
    return <RicohGRCompactBlueprint model={model || "GR III"} showDimensions={showDimensions} className={className} />;
  }

  // 20. Sigma fp
  if (full.includes("sigma") && full.includes("fp")) {
    return <SigmaFpModularBlueprint model={model || "SIGMA fp L"} showDimensions={showDimensions} className={className} />;
  }

  return <CameraBodyBlueprint model={model || brand || "FULL FRAME"} className={className} />;
}
