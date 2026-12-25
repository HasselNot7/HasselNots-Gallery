import { useId, type ReactNode } from "react";

const CAD_MONO = "'JetBrains Mono', ui-monospace, monospace";

type LandmarkKey =
  | "ulanqab"
  | "jinan"
  | "beijing"
  | "wuhan"
  | "nanjing"
  | "harbin"
  | "shanghai";

interface LandmarkSpec {
  key: LandmarkKey;
  code: string;
  heightLabel: string;
  /** Visual height priority for left-to-right ascending skyline balance */
  elevationOrder: number;
  width: number;
  topY: number;
  render: (cx: number, baseY: number) => ReactNode;
}

const CITY_MATCHERS: Array<{ key: LandmarkKey; patterns: RegExp[] }> = [
  { key: "beijing", patterns: [/beijing/i, /北京/] },
  { key: "jinan", patterns: [/jinan/i, /济南/] },
  { key: "wuhan", patterns: [/wuhan/i, /武汉/] },
  { key: "ulanqab", patterns: [/ulanqab/i, /wulanchabu/i, /乌兰察布/, /乌兰哈达/] },
  { key: "nanjing", patterns: [/nanjing/i, /南京/] },
  { key: "harbin", patterns: [/harbin/i, /哈尔滨/] },
  { key: "shanghai", patterns: [/shanghai/i, /上海/] },
];

/**
 * 乌兰察布 · 乌兰哈达火山（截顶火山锥等高线立面图）
 */
function renderUlanqab(cx: number, baseY: number) {
  return (
    <g key="ulanqab" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {/* 中心测量纵轴 */}
      <line
        x1={cx}
        y1={baseY - 62}
        x2={cx}
        y2={baseY + 4}
        strokeWidth="0.45"
        strokeDasharray="4 2 1 2"
        opacity="0.55"
      />

      {/* 火山锥外轮廓（左坡 -> 火山口凹缘 -> 右坡） */}
      <path
        d={`M ${cx - 44} ${baseY} C ${cx - 30} ${baseY - 4}, ${cx - 21} ${baseY - 22}, ${cx - 13.5} ${baseY - 44} Q ${cx} ${baseY - 39}, ${cx + 13.5} ${baseY - 44} C ${cx + 21} ${baseY - 22}, ${cx + 30} ${baseY - 4}, ${cx + 44} ${baseY}`}
        strokeWidth="1.2"
      />

      {/* 火山口椭圆形内缘透视线 */}
      <path
        d={`M ${cx - 13.5} ${baseY - 44} Q ${cx} ${baseY - 47.5}, ${cx + 13.5} ${baseY - 44}`}
        strokeWidth="0.7"
        strokeDasharray="2 1.6"
        opacity="0.8"
      />
      <path
        d={`M ${cx - 9.5} ${baseY - 42.6} Q ${cx} ${baseY - 40.2}, ${cx + 9.5} ${baseY - 42.6}`}
        strokeWidth="0.55"
        opacity="0.65"
      />

      {/* 等高线地层（Topographic contour strata） */}
      <path
        d={`M ${cx - 17.5} ${baseY - 34} Q ${cx} ${baseY - 30.5}, ${cx + 17.5} ${baseY - 34}`}
        strokeWidth="0.55"
        opacity="0.72"
      />
      <path
        d={`M ${cx - 23} ${baseY - 24} Q ${cx} ${baseY - 20.5}, ${cx + 23} ${baseY - 24}`}
        strokeWidth="0.55"
        opacity="0.68"
      />
      <path
        d={`M ${cx - 30} ${baseY - 14} Q ${cx} ${baseY - 10.5}, ${cx + 30} ${baseY - 14}`}
        strokeWidth="0.55"
        opacity="0.62"
      />
      <path
        d={`M ${cx - 37.5} ${baseY - 6} Q ${cx} ${baseY - 3.5}, ${cx + 37.5} ${baseY - 6}`}
        strokeWidth="0.45"
        opacity="0.5"
      />

      {/* 坡面地质地形影线 */}
      <g strokeWidth="0.42" opacity="0.5">
        <line x1={cx + 8} y1={baseY - 41} x2={cx + 13} y2={baseY - 29} />
        <line x1={cx + 12} y1={baseY - 40} x2={cx + 20} y2={baseY - 21} />
        <line x1={cx + 16} y1={baseY - 33} x2={cx + 27} y2={baseY - 12} />
        <line x1={cx + 21} y1={baseY - 24} x2={cx + 34} y2={baseY - 5} />
        <line x1={cx - 10} y1={baseY - 40} x2={cx - 15} y2={baseY - 28} />
        <line x1={cx - 16} y1={baseY - 31} x2={cx - 25} y2={baseY - 14} />
      </g>

      {/* 火山口基准十字准星 */}
      <g strokeWidth="0.55" opacity="0.78">
        <circle cx={cx} cy={baseY - 44} r="1.5" />
        <line x1={cx - 4.5} y1={baseY - 44} x2={cx + 4.5} y2={baseY - 44} />
      </g>
    </g>
  );
}

/**
 * 济南 · 泉城广场泉标（双翼扭转钢构“泉”字雕塑 + 悬珠）
 */
function renderJinan(cx: number, baseY: number) {
  return (
    <g key="jinan" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {/* 垂直对称轴 */}
      <line
        x1={cx}
        y1={baseY - 104}
        x2={cx}
        y2={baseY + 4}
        strokeWidth="0.45"
        strokeDasharray="4 2 1 2"
        opacity="0.55"
      />

      {/* 三级花岗岩阶梯基座 */}
      <rect x={cx - 17} y={baseY - 4.5} width="34" height="4.5" strokeWidth="1.05" />
      <rect x={cx - 13} y={baseY - 9} width="26" height="4.5" strokeWidth="0.95" />
      <path d={`M ${cx - 9.5} ${baseY - 9} L ${cx - 7.5} ${baseY - 14} H ${cx + 7.5} L ${cx + 9.5} ${baseY - 9}`} strokeWidth="0.9" />
      {/* 基座砌缝刻线 */}
      <g strokeWidth="0.45" opacity="0.6">
        <line x1={cx - 8} y1={baseY - 4.5} x2={cx - 8} y2={baseY} />
        <line x1={cx + 8} y1={baseY - 4.5} x2={cx + 8} y2={baseY} />
        <line x1={cx - 5} y1={baseY - 9} x2={cx - 5} y2={baseY - 4.5} />
        <line x1={cx + 5} y1={baseY - 9} x2={cx + 5} y2={baseY - 4.5} />
      </g>

      {/* 泉标左侧扭转飘带主翼 */}
      <path
        d={`M ${cx - 6.8} ${baseY - 14} C ${cx - 11} ${baseY - 32}, ${cx - 4.5} ${baseY - 48}, ${cx - 12.5} ${baseY - 68} C ${cx - 15.5} ${baseY - 76}, ${cx - 11.5} ${baseY - 87}, ${cx - 3.2} ${baseY - 92} C ${cx - 7.2} ${baseY - 82}, ${cx - 9.5} ${baseY - 72}, ${cx - 6.8} ${baseY - 63} C ${cx - 2.2} ${baseY - 49}, ${cx - 5.2} ${baseY - 31}, ${cx - 2.4} ${baseY - 14}`}
        strokeWidth="1.15"
      />
      {/* 泉标右侧扭转飘带主翼 */}
      <path
        d={`M ${cx + 6.8} ${baseY - 14} C ${cx + 11} ${baseY - 32}, ${cx + 4.5} ${baseY - 48}, ${cx + 12.5} ${baseY - 68} C ${cx + 15.5} ${baseY - 76}, ${cx + 11.5} ${baseY - 87}, ${cx + 3.2} ${baseY - 92} C ${cx + 7.2} ${baseY - 82}, ${cx + 9.5} ${baseY - 72}, ${cx + 6.8} ${baseY - 63} C ${cx + 2.2} ${baseY - 49}, ${cx + 5.2} ${baseY - 31}, ${cx + 2.4} ${baseY - 14}`}
        strokeWidth="1.15"
      />

      {/* 居中最高主峰脊线（构成“泉”字三峰意向） */}
      <path
        d={`M ${cx - 3.6} ${baseY - 56} C ${cx - 3.2} ${baseY - 72}, ${cx - 1.5} ${baseY - 86}, ${cx} ${baseY - 96} C ${cx + 1.5} ${baseY - 86}, ${cx + 3.2} ${baseY - 72}, ${cx + 3.6} ${baseY - 56}`}
        strokeWidth="0.95"
      />

      {/* 钢板折面棱线与横向焊缝细节 */}
      <g strokeWidth="0.48" opacity="0.65">
        <path d={`M ${cx - 4.8} ${baseY - 14} C ${cx - 7.8} ${baseY - 32}, ${cx - 3.5} ${baseY - 48}, ${cx - 9.6} ${baseY - 67}`} />
        <path d={`M ${cx + 4.8} ${baseY - 14} C ${cx + 7.8} ${baseY - 32}, ${cx + 3.5} ${baseY - 48}, ${cx + 9.6} ${baseY - 67}`} />
        <line x1={cx - 8.2} y1={baseY - 28} x2={cx - 3.5} y2={baseY - 28} />
        <line x1={cx + 3.5} y1={baseY - 28} x2={cx + 8.2} y2={baseY - 28} />
        <line x1={cx - 7.4} y1={baseY - 42} x2={cx - 3} y2={baseY - 42} />
        <line x1={cx + 3} y1={baseY - 42} x2={cx + 7.4} y2={baseY - 42} />
        <line x1={cx - 11.4} y1={baseY - 68} x2={cx - 6.8} y2={baseY - 68} />
        <line x1={cx + 6.8} y1={baseY - 68} x2={cx + 11.4} y2={baseY - 68} />
      </g>

      {/* 泉标内嵌明珠与同心几何基准圆 */}
      <circle cx={cx} cy={baseY - 69} r="4.3" strokeWidth="1.05" />
      <circle cx={cx} cy={baseY - 69} r="6.8" strokeWidth="0.45" strokeDasharray="1.8 1.5" opacity="0.7" />
      <line x1={cx - 4.3} y1={baseY - 69} x2={cx + 4.3} y2={baseY - 69} strokeWidth="0.45" opacity="0.65" />

      {/* 底部荷花喷泉基台波纹微饰 */}
      <path
        d={`M ${cx - 21} ${baseY} Q ${cx - 18} ${baseY - 2}, ${cx - 17} ${baseY}`}
        strokeWidth="0.55"
        opacity="0.6"
      />
      <path
        d={`M ${cx + 17} ${baseY} Q ${cx + 18} ${baseY - 2}, ${cx + 21} ${baseY}`}
        strokeWidth="0.55"
        opacity="0.6"
      />
    </g>
  );
}

/**
 * 北京 · 天坛祈年殿（三层汉白玉须弥座 + 柱廊 + 三重檐攒尖顶 + 鎏金宝顶）
 */
function renderBeijing(cx: number, baseY: number) {
  const tier1RailXs = [-43, -38, -33, -28, -23, -18, -13, 13, 18, 23, 28, 33, 38, 43];
  const tier2RailXs = [-36, -31, -26, -21, -16, -11, 11, 16, 21, 26, 31, 36];
  const tier3RailXs = [-29, -24, -19, -14, -9.5, 9.5, 14, 19, 24, 29];
  const pillarXs = [-21, -14.5, -8, -3.5, 3.5, 8, 14.5, 21];

  return (
    <g key="beijing" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {/* 中轴线 */}
      <line
        x1={cx}
        y1={baseY - 114}
        x2={cx}
        y2={baseY + 4}
        strokeWidth="0.45"
        strokeDasharray="4 2 1 2"
        opacity="0.55"
      />

      {/* 三层汉白玉须弥座台基 */}
      {/* 第一层台基 */}
      <rect x={cx - 46} y={baseY - 7} width="92" height="7" strokeWidth="1.1" />
      <line x1={cx - 47.5} y1={baseY - 7} x2={cx + 47.5} y2={baseY - 7} strokeWidth="0.8" />
      {/* 第二层台基 */}
      <rect x={cx - 39} y={baseY - 14} width="78" height="7" strokeWidth="1.05" />
      <line x1={cx - 40.5} y1={baseY - 14} x2={cx + 40.5} y2={baseY - 14} strokeWidth="0.8" />
      {/* 第三层台基 */}
      <rect x={cx - 32} y={baseY - 21} width="64" height="7" strokeWidth="1.05" />
      <line x1={cx - 33.5} y1={baseY - 21} x2={cx + 33.5} y2={baseY - 21} strokeWidth="0.8" />

      {/* 汉白玉望柱栏杆刻线 */}
      <g strokeWidth="0.5" opacity="0.65">
        {tier1RailXs.map((dx) => (
          <line key={`t1-${dx}`} x1={cx + dx} y1={baseY - 7} x2={cx + dx} y2={baseY} />
        ))}
        {tier2RailXs.map((dx) => (
          <line key={`t2-${dx}`} x1={cx + dx} y1={baseY - 14} x2={cx + dx} y2={baseY - 7} />
        ))}
        {tier3RailXs.map((dx) => (
          <line key={`t3-${dx}`} x1={cx + dx} y1={baseY - 21} x2={cx + dx} y2={baseY - 14} />
        ))}
      </g>

      {/* 御路丹陛台阶 */}
      <path d={`M ${cx - 8} ${baseY} L ${cx - 6} ${baseY - 21} H ${cx + 6} L ${cx + 8} ${baseY}`} strokeWidth="0.9" fill="none" />
      <g strokeWidth="0.48" opacity="0.72">
        <line x1={cx - 7.3} y1={baseY - 4} x2={cx + 7.3} y2={baseY - 4} />
        <line x1={cx - 6.8} y1={baseY - 8.5} x2={cx + 6.8} y2={baseY - 8.5} />
        <line x1={cx - 6.4} y1={baseY - 13} x2={cx + 6.4} y2={baseY - 13} />
        <line x1={cx - 6.1} y1={baseY - 17.2} x2={cx + 6.1} y2={baseY - 17.2} />
      </g>

      {/* 大殿主柱廊与隔扇门窗 */}
      <rect x={cx - 24} y={baseY - 38} width="48" height="17" strokeWidth="1.05" />
      <line x1={cx - 24} y1={baseY - 34.5} x2={cx + 24} y2={baseY - 34.5} strokeWidth="0.65" opacity="0.75" />
      <g strokeWidth="0.65" opacity="0.82">
        {pillarXs.map((dx) => (
          <line key={`p-${dx}`} x1={cx + dx} y1={baseY - 38} x2={cx + dx} y2={baseY - 21} />
        ))}
      </g>
      {/* 中央大殿门洞 */}
      <rect x={cx - 3.5} y={baseY - 32} width="7" height="11" strokeWidth="0.75" />

      {/* 第一重檐（下檐） */}
      <path
        d={`M ${cx - 36} ${baseY - 38.5} Q ${cx - 27} ${baseY - 41.5}, ${cx - 21} ${baseY - 50} H ${cx + 21} Q ${cx + 27} ${baseY - 41.5}, ${cx + 36} ${baseY - 38.5} L ${cx + 32} ${baseY - 37} H ${cx - 32} Z`}
        strokeWidth="1.15"
      />
      {/* 下檐瓦垄线 */}
      <g strokeWidth="0.45" opacity="0.65">
        {[-16, -10, -4, 4, 10, 16].map((dx) => (
          <line
            key={`r1-${dx}`}
            x1={cx + dx}
            y1={baseY - 50}
            x2={cx + dx * 1.45}
            y2={baseY - 37.5}
          />
        ))}
      </g>

      {/* 二层退台与斗拱额枋 */}
      <rect x={cx - 19} y={baseY - 56.5} width="38" height="6.5" strokeWidth="0.95" />
      <g strokeWidth="0.5" opacity="0.7">
        {[-13, -7, 0, 7, 13].map((dx) => (
          <line key={`m2-${dx}`} x1={cx + dx} y1={baseY - 56.5} x2={cx + dx} y2={baseY - 50} />
        ))}
      </g>

      {/* 第二重檐（中檐） */}
      <path
        d={`M ${cx - 28.5} ${baseY - 57} Q ${cx - 21} ${baseY - 60}, ${cx - 15} ${baseY - 68.5} H ${cx + 15} Q ${cx + 21} ${baseY - 60}, ${cx + 28.5} ${baseY - 57} L ${cx + 24.5} ${baseY - 55.5} H ${cx - 24.5} Z`}
        strokeWidth="1.15"
      />
      <g strokeWidth="0.45" opacity="0.65">
        {[-11, -5.5, 0, 5.5, 11].map((dx) => (
          <line
            key={`r2-${dx}`}
            x1={cx + dx}
            y1={baseY - 68.5}
            x2={cx + dx * 1.45}
            y2={baseY - 56}
          />
        ))}
      </g>

      {/* 三层退台 */}
      <rect x={cx - 13} y={baseY - 74.5} width="26" height="6" strokeWidth="0.9" />
      <g strokeWidth="0.48" opacity="0.68">
        {[-8, -3, 3, 8].map((dx) => (
          <line key={`m3-${dx}`} x1={cx + dx} y1={baseY - 74.5} x2={cx + dx} y2={baseY - 68.5} />
        ))}
      </g>

      {/* 第三重檐（攒尖圆锥主顶） */}
      <path
        d={`M ${cx - 21} ${baseY - 75} Q ${cx - 11} ${baseY - 79.5}, ${cx} ${baseY - 96} Q ${cx + 11} ${baseY - 79.5}, ${cx + 21} ${baseY - 75} L ${cx + 17.5} ${baseY - 73.5} H ${cx - 17.5} Z`}
        strokeWidth="1.2"
      />
      {/* 攒尖顶放射瓦垄线 */}
      <g strokeWidth="0.45" opacity="0.65">
        {[-12.5, -6.5, 6.5, 12.5].map((dx) => (
          <path
            key={`r3-${dx}`}
            d={`M ${cx} ${baseY - 96} Q ${cx + dx * 0.55} ${baseY - 82}, ${cx + dx} ${baseY - 74}`}
          />
        ))}
      </g>

      {/* 鎏金宝顶 */}
      <line x1={cx - 3.5} y1={baseY - 96.5} x2={cx + 3.5} y2={baseY - 96.5} strokeWidth="0.85" />
      <circle cx={cx} cy={baseY - 99.5} r="2.2" strokeWidth="0.95" />
      <line x1={cx} y1={baseY - 101.7} x2={cx} y2={baseY - 107} strokeWidth="1.05" />
    </g>
  );
}

/**
 * 武汉 · 黄鹤楼（五层重檐飞阁 + 四面歇山抱厦 + 葫芦宝顶）
 */
function renderWuhan(cx: number, baseY: number) {
  const tiers = [
    { yBottom: baseY - 14, h: 14, drumHalf: 23, eaveHalf: 32.5, topHalf: 21, gable: false },
    { yBottom: baseY - 30, h: 14, drumHalf: 19, eaveHalf: 27.5, topHalf: 17.5, gable: true },
    { yBottom: baseY - 46, h: 13.5, drumHalf: 15.5, eaveHalf: 23.5, topHalf: 14, gable: true },
    { yBottom: baseY - 62, h: 13, drumHalf: 12.5, eaveHalf: 19.5, topHalf: 11, gable: true },
  ];

  return (
    <g key="wuhan" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {/* 中轴线 */}
      <line
        x1={cx}
        y1={baseY - 124}
        x2={cx}
        y2={baseY + 4}
        strokeWidth="0.45"
        strokeDasharray="4 2 1 2"
        opacity="0.55"
      />

      {/* 石砌城台基座（微收分） */}
      <path
        d={`M ${cx - 32} ${baseY} L ${cx - 28.5} ${baseY - 14} H ${cx + 28.5} L ${cx + 32} ${baseY} Z`}
        strokeWidth="1.15"
      />
      <line x1={cx - 30} y1={baseY - 11.5} x2={cx + 30} y2={baseY - 11.5} strokeWidth="0.65" opacity="0.72" />
      {/* 券门洞 */}
      <path
        d={`M ${cx - 4.5} ${baseY} V ${baseY - 7.5} A 4.5 4.5 0 0 1 ${cx + 4.5} ${baseY - 7.5} V ${baseY}`}
        strokeWidth="0.85"
      />
      {/* 石台水平砌筑线 */}
      <g strokeWidth="0.42" opacity="0.55">
        <line x1={cx - 30.8} y1={baseY - 4.5} x2={cx - 5.5} y2={baseY - 4.5} />
        <line x1={cx + 5.5} y1={baseY - 4.5} x2={cx + 30.8} y2={baseY - 4.5} />
        <line x1={cx - 29.8} y1={baseY - 8.5} x2={cx - 5.5} y2={baseY - 8.5} />
        <line x1={cx + 5.5} y1={baseY - 8.5} x2={cx + 29.8} y2={baseY - 8.5} />
      </g>

      {/* 一至四层楼身与飞檐翘角 */}
      {tiers.map((t, idx) => {
        const yRoofBase = t.yBottom - t.h + 3.5;
        const yRoofTop = t.yBottom - t.h - 2.5;
        const cols = Math.max(3, 5 - idx);
        const colStep = (t.drumHalf * 1.65) / cols;
        return (
          <g key={`wh-t-${idx}`}>
            {/* 回廊柱身 */}
            <rect
              x={cx - t.drumHalf}
              y={yRoofBase}
              width={t.drumHalf * 2}
              height={t.yBottom - yRoofBase}
              strokeWidth="0.95"
            />
            {/* 护栏横线 */}
            <line
              x1={cx - t.drumHalf}
              y1={t.yBottom - 3.2}
              x2={cx + t.drumHalf}
              y2={t.yBottom - 3.2}
              strokeWidth="0.5"
              opacity="0.68"
            />
            {/* 柱廊竖线 */}
            <g strokeWidth="0.52" opacity="0.72">
              {Array.from({ length: cols + 1 }, (_, i) => {
                const x = cx - (t.drumHalf * 1.65) / 2 + i * colStep;
                return <line key={i} x1={x} y1={yRoofBase} x2={x} y2={t.yBottom} />;
              })}
            </g>

            {/* 飞檐翘角主屋面 */}
            <path
              d={`M ${cx - t.eaveHalf} ${yRoofBase - 1} Q ${cx - t.topHalf - 3} ${yRoofBase + 0.5}, ${cx - t.topHalf} ${yRoofTop} H ${cx + t.topHalf} Q ${cx + t.topHalf + 3} ${yRoofBase + 0.5}, ${cx + t.eaveHalf} ${yRoofBase - 1} L ${cx + t.eaveHalf - 3.5} ${yRoofBase + 1} H ${cx - t.eaveHalf + 3.5} Z`}
              strokeWidth="1.15"
            />

            {/* 黄鹤楼标志性居中歇山抱厦小翼 */}
            {t.gable && (
              <path
                d={`M ${cx - t.topHalf * 0.62} ${yRoofBase + 0.5} L ${cx} ${yRoofTop - 3.2} L ${cx + t.topHalf * 0.62} ${yRoofBase + 0.5}`}
                strokeWidth="0.82"
              />
            )}
          </g>
        );
      })}

      {/* 五层顶阁与攒尖高顶 */}
      <rect x={cx - 9.5} y={baseY - 87} width="19" height="9" strokeWidth="0.95" />
      <g strokeWidth="0.5" opacity="0.72">
        <line x1={cx - 4.5} y1={baseY - 87} x2={cx - 4.5} y2={baseY - 78} />
        <line x1={cx} y1={baseY - 87} x2={cx} y2={baseY - 78} />
        <line x1={cx + 4.5} y1={baseY - 87} x2={cx + 4.5} y2={baseY - 78} />
      </g>
      {/* 顶层飞檐攒尖顶 */}
      <path
        d={`M ${cx - 16.5} ${baseY - 88} Q ${cx - 8} ${baseY - 91}, ${cx} ${baseY - 108} Q ${cx + 8} ${baseY - 91}, ${cx + 16.5} ${baseY - 88} L ${cx + 13} ${baseY - 86.2} H ${cx - 13} Z`}
        strokeWidth="1.2"
      />
      <g strokeWidth="0.45" opacity="0.62">
        <path d={`M ${cx} ${baseY - 108} Q ${cx - 4.5} ${baseY - 94}, ${cx - 8.5} ${baseY - 86.5}`} />
        <path d={`M ${cx} ${baseY - 108} Q ${cx + 4.5} ${baseY - 94}, ${cx + 8.5} ${baseY - 86.5}`} />
      </g>

      {/* 铜制葫芦宝顶 */}
      <circle cx={cx} cy={baseY - 110.5} r="2.1" strokeWidth="0.9" />
      <circle cx={cx} cy={baseY - 114} r="1.4" strokeWidth="0.8" />
      <line x1={cx} y1={baseY - 115.4} x2={cx} y2={baseY - 120} strokeWidth="1.0" />
    </g>
  );
}

/**
 * 南京 · 紫峰大厦（错落阶梯塔身 + 斜交玻璃幕墙格网 + 桅杆天线）
 */
function renderNanjing(cx: number, baseY: number) {
  return (
    <g key="nanjing" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <line
        x1={cx}
        y1={baseY - 122}
        x2={cx}
        y2={baseY + 4}
        strokeWidth="0.45"
        strokeDasharray="4 2 1 2"
        opacity="0.55"
      />
      {/* 主塔阶梯轮廓 */}
      <path
        d={`M ${cx - 14} ${baseY} V ${baseY - 58} L ${cx - 9} ${baseY - 64} V ${baseY - 92} L ${cx - 4} ${baseY - 99} H ${cx + 5} V ${baseY - 76} L ${cx + 10} ${baseY - 70} V ${baseY - 38} L ${cx + 14} ${baseY - 32} V ${baseY} Z`}
        strokeWidth="1.15"
      />
      {/* 竖向棱线 */}
      <line x1={cx - 3.5} y1={baseY} x2={cx - 3.5} y2={baseY - 99} strokeWidth="0.85" />
      <line x1={cx + 5} y1={baseY} x2={cx + 5} y2={baseY - 76} strokeWidth="0.7" opacity="0.78" />
      {/* 玻璃幕墙横向层线与斜交纹理 */}
      <g strokeWidth="0.45" opacity="0.62">
        {[12, 24, 36, 48, 60, 72, 84].map((dy) => (
          <line
            key={dy}
            x1={cx - (dy > 62 ? 9 : 14)}
            y1={baseY - dy}
            x2={cx + (dy > 72 ? 5 : dy > 36 ? 10 : 14)}
            y2={baseY - dy}
          />
        ))}
      </g>
      {/* 顶部天线桅杆 */}
      <line x1={cx + 0.5} y1={baseY - 99} x2={cx + 0.5} y2={baseY - 118} strokeWidth="1.1" />
      <line x1={cx - 3} y1={baseY - 104} x2={cx + 4} y2={baseY - 104} strokeWidth="0.7" />
    </g>
  );
}

/**
 * 哈尔滨 · 圣索菲亚教堂（拜占庭洋葱头大穹顶 + 两侧小穹顶 + 砖拱立面）
 */
function renderHarbin(cx: number, baseY: number) {
  return (
    <g key="harbin" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <line
        x1={cx}
        y1={baseY - 110}
        x2={cx}
        y2={baseY + 4}
        strokeWidth="0.45"
        strokeDasharray="4 2 1 2"
        opacity="0.55"
      />
      {/* 教堂主体立面 */}
      <rect x={cx - 28} y={baseY - 40} width="56" height="40" strokeWidth="1.1" />
      <line x1={cx - 29.5} y1={baseY - 40} x2={cx + 29.5} y2={baseY - 40} strokeWidth="0.85" />
      {/* 三连圆拱窗与入口 */}
      {[-16, 0, 16].map((dx) => (
        <path
          key={dx}
          d={`M ${cx + dx - 4.5} ${baseY} V ${baseY - 18} A 4.5 4.5 0 0 1 ${cx + dx + 4.5} ${baseY - 18} V ${baseY}`}
          strokeWidth="0.75"
        />
      ))}
      {/* 两侧小钟楼穹顶 */}
      {[-18, 18].map((dx) => (
        <g key={`cup-${dx}`}>
          <rect x={cx + dx - 5.5} y={baseY - 56} width="11" height="16" strokeWidth="0.9" />
          <path
            d={`M ${cx + dx - 6.5} ${baseY - 56} C ${cx + dx - 8.5} ${baseY - 63}, ${cx + dx - 3} ${baseY - 68}, ${cx + dx} ${baseY - 74} C ${cx + dx + 3} ${baseY - 68}, ${cx + dx + 8.5} ${baseY - 63}, ${cx + dx + 6.5} ${baseY - 56} Z`}
            strokeWidth="1.0"
          />
          <line x1={cx + dx} y1={baseY - 74} x2={cx + dx} y2={baseY - 80} strokeWidth="0.8" />
        </g>
      ))}
      {/* 中央八角鼓座 + 巨大洋葱头帐篷主顶 */}
      <rect x={cx - 11} y={baseY - 64} width="22" height="24" strokeWidth="1.05" />
      <path
        d={`M ${cx - 13} ${baseY - 64} C ${cx - 17} ${baseY - 77}, ${cx - 6} ${baseY - 87}, ${cx} ${baseY - 98} C ${cx + 6} ${baseY - 87}, ${cx + 17} ${baseY - 77}, ${cx + 13} ${baseY - 64} Z`}
        strokeWidth="1.2"
      />
      {/* 穹顶肋线 */}
      <path d={`M ${cx} ${baseY - 98} C ${cx - 6} ${baseY - 83}, ${cx - 7} ${baseY - 72}, ${cx - 5.5} ${baseY - 64}`} strokeWidth="0.5" opacity="0.65" />
      <path d={`M ${cx} ${baseY - 98} C ${cx + 6} ${baseY - 83}, ${cx + 7} ${baseY - 72}, ${cx + 5.5} ${baseY - 64}`} strokeWidth="0.5" opacity="0.65" />
      {/* 顶部十字架 */}
      <line x1={cx} y1={baseY - 98} x2={cx} y2={baseY - 107} strokeWidth="0.95" />
      <line x1={cx - 3} y1={baseY - 103.5} x2={cx + 3} y2={baseY - 103.5} strokeWidth="0.85" />
    </g>
  );
}

/**
 * 上海 · 东方明珠广播电视塔
 */
function renderShanghai(cx: number, baseY: number) {
  return (
    <g key="shanghai" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <line
        x1={cx}
        y1={baseY - 124}
        x2={cx}
        y2={baseY + 4}
        strokeWidth="0.45"
        strokeDasharray="4 2 1 2"
        opacity="0.55"
      />
      {/* 三斜撑底座 */}
      <line x1={cx - 19} y1={baseY} x2={cx - 6} y2={baseY - 34} strokeWidth="1.15" />
      <line x1={cx + 19} y1={baseY} x2={cx + 6} y2={baseY - 34} strokeWidth="1.15" />
      <line x1={cx - 5} y1={baseY} x2={cx - 4} y2={baseY - 72} strokeWidth="0.95" />
      <line x1={cx + 5} y1={baseY} x2={cx + 4} y2={baseY - 72} strokeWidth="0.95" />
      {/* 下球体与上球体 */}
      <circle cx={cx} cy={baseY - 34} r="10.5" strokeWidth="1.15" />
      <ellipse cx={cx} cy={baseY - 34} rx="10.5" ry="3.2" strokeWidth="0.5" opacity="0.65" />
      <circle cx={cx} cy={baseY - 73} r="8" strokeWidth="1.15" />
      <ellipse cx={cx} cy={baseY - 73} rx="8" ry="2.5" strokeWidth="0.5" opacity="0.65" />
      {/* 太空舱与发射天线 */}
      <circle cx={cx} cy={baseY - 94} r="3.4" strokeWidth="0.95" />
      <line x1={cx} y1={baseY - 81} x2={cx} y2={baseY - 120} strokeWidth="1.1" />
    </g>
  );
}

const LANDMARK_LIBRARY: Record<LandmarkKey, LandmarkSpec> = {
  ulanqab: {
    key: "ulanqab",
    code: "UCB",
    heightLabel: "EL.1600",
    elevationOrder: 1,
    width: 88,
    topY: 100,
    render: renderUlanqab,
  },
  jinan: {
    key: "jinan",
    code: "TNA",
    heightLabel: "38.1",
    elevationOrder: 2,
    width: 44,
    topY: 52,
    render: renderJinan,
  },
  beijing: {
    key: "beijing",
    code: "PEK",
    heightLabel: "38.0",
    elevationOrder: 3,
    width: 96,
    topY: 41,
    render: renderBeijing,
  },
  harbin: {
    key: "harbin",
    code: "HRB",
    heightLabel: "53.3",
    elevationOrder: 3,
    width: 62,
    topY: 41,
    render: renderHarbin,
  },
  wuhan: {
    key: "wuhan",
    code: "WUH",
    heightLabel: "51.4",
    elevationOrder: 4,
    width: 68,
    topY: 28,
    render: renderWuhan,
  },
  nanjing: {
    key: "nanjing",
    code: "NKG",
    heightLabel: "450",
    elevationOrder: 4,
    width: 38,
    topY: 30,
    render: renderNanjing,
  },
  shanghai: {
    key: "shanghai",
    code: "SHA",
    heightLabel: "468",
    elevationOrder: 4,
    width: 46,
    topY: 28,
    render: renderShanghai,
  },
};

const DEFAULT_KEYS: LandmarkKey[] = ["ulanqab", "jinan", "beijing", "wuhan"];

function resolveLandmarks(cities: string[]): LandmarkSpec[] {
  const matched: LandmarkKey[] = [];
  for (const city of cities) {
    for (const matcher of CITY_MATCHERS) {
      if (matcher.patterns.some((p) => p.test(city)) && !matched.includes(matcher.key)) {
        matched.push(matcher.key);
        break;
      }
    }
    if (matched.length >= 4) break;
  }

  for (const fallback of DEFAULT_KEYS) {
    if (matched.length >= 4) break;
    if (!matched.includes(fallback)) matched.push(fallback);
  }

  // 按建筑立面视觉高度自左向右递增排列，自然避让卡片左上角大号数字
  return matched
    .map((key) => LANDMARK_LIBRARY[key])
    .sort((a, b) => a.elevationOrder - b.elevationOrder);
}

/**
 * 城市地标建筑立面工程蓝图（CityLandmarksBlueprint）
 * 呼应适马 / 东正精密 CAD 制图语言：±0.00 基准地平线、建筑对称中心轴、
 * 标高尺寸链与微缩三字机场/城市坐标注记，纯 currentColor 矢量化绘制。
 */
export function CityLandmarksBlueprint({
  cities = [],
  className = "",
}: {
  cities?: string[];
  className?: string;
}) {
  const uid = useId();
  const arrowId = `city-cad-arr-${uid}`;
  const baseY = 152;
  const specs = resolveLandmarks(cities);

  // 根据 4 座地标的实际轮廓宽度，在 [22, 326] 区间内均衡排布中心点
  const totalWidth = specs.reduce((acc, s) => acc + s.width, 0);
  const availWidth = 304;
  const gap = specs.length > 1 ? Math.max(8, (availWidth - totalWidth) / (specs.length - 1)) : 0;
  const positioned = specs.reduce<Array<{ spec: LandmarkSpec; cx: number; nextX: number }>>(
    (acc, spec) => {
      const startX = acc.length === 0 ? 22 : acc[acc.length - 1].nextX;
      const cx = Number((startX + spec.width / 2).toFixed(1));
      return [...acc, { spec, cx, nextX: startX + spec.width + gap }];
    },
    [],
  );

  const tallest = positioned[positioned.length - 1];
  const dimX = 362;

  return (
    <svg
      viewBox="0 0 388 176"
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
          markerWidth="5.2"
          markerHeight="4"
          orient="auto-start-reverse"
        >
          <path d="M 0.5 1 L 7 3 L 0.5 5" fill="none" stroke="currentColor" strokeWidth="0.95" />
        </marker>
      </defs>

      {/* 极细建筑制图基准网格标尺线 */}
      <g stroke="currentColor" strokeWidth="0.38" opacity="0.32" strokeDasharray="2 3">
        <line x1="16" y1={baseY - 44} x2="352" y2={baseY - 44} />
        <line x1="112" y1={baseY - 96} x2="352" y2={baseY - 96} />
      </g>

      {/* 各城市标志性地标建筑立面 */}
      {positioned.map(({ spec, cx }) => spec.render(cx, baseY))}

      {/* ±0.00 统一工程地平基准线 */}
      <g stroke="currentColor">
        <line x1="10" y1={baseY} x2="372" y2={baseY} strokeWidth="1.05" />
        {/* 左侧地坪标高倒三角符号 */}
        <path d={`M 14 ${baseY - 4.5} L 18.5 ${baseY - 4.5} L 16.25 ${baseY} Z`} strokeWidth="0.7" />
        <text
          x="10"
          y={baseY + 12.5}
          fill="currentColor"
          stroke="none"
          fontSize="6.4"
          fontFamily={CAD_MONO}
          opacity="0.72"
        >
          ±0.00
        </text>
        {/* 地平线下细斜线剖面阴影 */}
        <g strokeWidth="0.42" opacity="0.45">
          {Array.from({ length: 42 }, (_, i) => {
            const x = 22 + i * 8;
            return <line key={i} x1={x} y1={baseY} x2={x - 2.6} y2={baseY + 3.2} />;
          })}
        </g>
      </g>

      {/* 每座地标顶部微缩标高注记与地平线下城市代码 */}
      <g fill="currentColor" stroke="none" fontFamily={CAD_MONO} textAnchor="middle">
        {positioned.map(({ spec, cx }) => (
          <g key={`lbl-${spec.key}`}>
            {/* 地标顶高引线刻点 */}
            <line
              x1={cx - 6}
              y1={spec.topY - 6}
              x2={cx + 6}
              y2={spec.topY - 6}
              stroke="currentColor"
              strokeWidth="0.48"
              opacity="0.58"
            />
            <text x={cx} y={spec.topY - 9} fontSize="6.2" opacity="0.76" letterSpacing="0.06em">
              {spec.heightLabel}
            </text>
            <text x={cx} y={baseY + 13} fontSize="6.8" opacity="0.82" letterSpacing="0.14em">
              {spec.code}
            </text>
          </g>
        ))}
      </g>

      {/* 右侧建筑总标高 CAD 尺寸链（与 CineLensBlueprint 右侧纵向尺寸链视觉呼应） */}
      {tallest && (
        <g stroke="currentColor" strokeWidth="0.55" opacity="0.72">
          <line x1={tallest.cx + 16} y1={tallest.spec.topY} x2={dimX + 6} y2={tallest.spec.topY} />
          <line
            x1={dimX}
            y1={tallest.spec.topY + 1.5}
            x2={dimX}
            y2={baseY - 1.5}
            markerStart={`url(#${arrowId})`}
            markerEnd={`url(#${arrowId})`}
          />
          <text
            x={dimX + 7}
            y={(tallest.spec.topY + baseY) / 2}
            transform={`rotate(90 ${dimX + 7} ${(tallest.spec.topY + baseY) / 2})`}
            textAnchor="middle"
            fill="currentColor"
            stroke="none"
            fontSize="6.8"
            fontFamily={CAD_MONO}
          >
            ELEV. {tallest.spec.heightLabel}M
          </text>
        </g>
      )}
    </svg>
  );
}
