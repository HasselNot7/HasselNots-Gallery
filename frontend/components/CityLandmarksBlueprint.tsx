import { useId, type CSSProperties, type ReactNode } from "react";

const CAD_MONO = "'JetBrains Mono', ui-monospace, monospace";

export type LandmarkKey =
  | "ulanqab"
  | "jinan"
  | "beijing"
  | "wuhan"
  | "shanghai"
  | "nanjing"
  | "harbin"
  | "xian"
  | "hangzhou"
  | "guangzhou"
  | "tokyo"
  | "paris"
  | "london"
  | "newyork";

export type FootprintsBlueprintMode = "auto" | "custom" | "world" | "none";

export interface LandmarkCatalogItem {
  key: LandmarkKey;
  cityZh: string;
  landmarkZh: string;
  code: string;
  region: "cn" | "world";
}

interface LandmarkSpec extends LandmarkCatalogItem {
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
  { key: "shanghai", patterns: [/shanghai/i, /上海/] },
  { key: "nanjing", patterns: [/nanjing/i, /南京/] },
  { key: "harbin", patterns: [/harbin/i, /哈尔滨/] },
  { key: "xian", patterns: [/xi'?an/i, /西安/] },
  { key: "hangzhou", patterns: [/hangzhou/i, /杭州/] },
  { key: "guangzhou", patterns: [/guangzhou/i, /canton/i, /广州/] },
  { key: "tokyo", patterns: [/tokyo/i, /东京/] },
  { key: "paris", patterns: [/paris/i, /巴黎/] },
  { key: "london", patterns: [/london/i, /伦敦/] },
  { key: "newyork", patterns: [/new\s*york/i, /manhattan/i, /纽约/] },
];

/**
 * 乌兰察布 · 乌兰哈达火山（截顶火山锥等高线立面图）
 */
function renderUlanqab(cx: number, baseY: number) {
  return (
    <g key="ulanqab" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <line x1={cx} y1={baseY - 62} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      <path
        d={`M ${cx - 44} ${baseY} C ${cx - 30} ${baseY - 4}, ${cx - 21} ${baseY - 22}, ${cx - 13.5} ${baseY - 44} Q ${cx} ${baseY - 39}, ${cx + 13.5} ${baseY - 44} C ${cx + 21} ${baseY - 22}, ${cx + 30} ${baseY - 4}, ${cx + 44} ${baseY}`}
        strokeWidth="1.2"
      />
      <path d={`M ${cx - 13.5} ${baseY - 44} Q ${cx} ${baseY - 47.5}, ${cx + 13.5} ${baseY - 44}`} strokeWidth="0.7" strokeDasharray="2 1.6" opacity="0.8" />
      <path d={`M ${cx - 9.5} ${baseY - 42.6} Q ${cx} ${baseY - 40.2}, ${cx + 9.5} ${baseY - 42.6}`} strokeWidth="0.55" opacity="0.65" />
      <path d={`M ${cx - 17.5} ${baseY - 34} Q ${cx} ${baseY - 30.5}, ${cx + 17.5} ${baseY - 34}`} strokeWidth="0.55" opacity="0.72" />
      <path d={`M ${cx - 23} ${baseY - 24} Q ${cx} ${baseY - 20.5}, ${cx + 23} ${baseY - 24}`} strokeWidth="0.55" opacity="0.68" />
      <path d={`M ${cx - 30} ${baseY - 14} Q ${cx} ${baseY - 10.5}, ${cx + 30} ${baseY - 14}`} strokeWidth="0.55" opacity="0.62" />
      <path d={`M ${cx - 37.5} ${baseY - 6} Q ${cx} ${baseY - 3.5}, ${cx + 37.5} ${baseY - 6}`} strokeWidth="0.45" opacity="0.5" />
      <g strokeWidth="0.42" opacity="0.5">
        <line x1={cx + 8} y1={baseY - 41} x2={cx + 13} y2={baseY - 29} />
        <line x1={cx + 12} y1={baseY - 40} x2={cx + 20} y2={baseY - 21} />
        <line x1={cx + 16} y1={baseY - 33} x2={cx + 27} y2={baseY - 12} />
        <line x1={cx + 21} y1={baseY - 24} x2={cx + 34} y2={baseY - 5} />
        <line x1={cx - 10} y1={baseY - 40} x2={cx - 15} y2={baseY - 28} />
        <line x1={cx - 16} y1={baseY - 31} x2={cx - 25} y2={baseY - 14} />
      </g>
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
      <line x1={cx} y1={baseY - 104} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      <rect x={cx - 17} y={baseY - 4.5} width="34" height="4.5" strokeWidth="1.05" />
      <rect x={cx - 13} y={baseY - 9} width="26" height="4.5" strokeWidth="0.95" />
      <path d={`M ${cx - 9.5} ${baseY - 9} L ${cx - 7.5} ${baseY - 14} H ${cx + 7.5} L ${cx + 9.5} ${baseY - 9}`} strokeWidth="0.9" />
      <g strokeWidth="0.45" opacity="0.6">
        <line x1={cx - 8} y1={baseY - 4.5} x2={cx - 8} y2={baseY} />
        <line x1={cx + 8} y1={baseY - 4.5} x2={cx + 8} y2={baseY} />
        <line x1={cx - 5} y1={baseY - 9} x2={cx - 5} y2={baseY - 4.5} />
        <line x1={cx + 5} y1={baseY - 9} x2={cx + 5} y2={baseY - 4.5} />
      </g>
      <path
        d={`M ${cx - 6.8} ${baseY - 14} C ${cx - 11} ${baseY - 32}, ${cx - 4.5} ${baseY - 48}, ${cx - 12.5} ${baseY - 68} C ${cx - 15.5} ${baseY - 76}, ${cx - 11.5} ${baseY - 87}, ${cx - 3.2} ${baseY - 92} C ${cx - 7.2} ${baseY - 82}, ${cx - 9.5} ${baseY - 72}, ${cx - 6.8} ${baseY - 63} C ${cx - 2.2} ${baseY - 49}, ${cx - 5.2} ${baseY - 31}, ${cx - 2.4} ${baseY - 14}`}
        strokeWidth="1.15"
      />
      <path
        d={`M ${cx + 6.8} ${baseY - 14} C ${cx + 11} ${baseY - 32}, ${cx + 4.5} ${baseY - 48}, ${cx + 12.5} ${baseY - 68} C ${cx + 15.5} ${baseY - 76}, ${cx + 11.5} ${baseY - 87}, ${cx + 3.2} ${baseY - 92} C ${cx + 7.2} ${baseY - 82}, ${cx + 9.5} ${baseY - 72}, ${cx + 6.8} ${baseY - 63} C ${cx + 2.2} ${baseY - 49}, ${cx + 5.2} ${baseY - 31}, ${cx + 2.4} ${baseY - 14}`}
        strokeWidth="1.15"
      />
      <path
        d={`M ${cx - 3.6} ${baseY - 56} C ${cx - 3.2} ${baseY - 72}, ${cx - 1.5} ${baseY - 86}, ${cx} ${baseY - 96} C ${cx + 1.5} ${baseY - 86}, ${cx + 3.2} ${baseY - 72}, ${cx + 3.6} ${baseY - 56}`}
        strokeWidth="0.95"
      />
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
      <circle cx={cx} cy={baseY - 69} r="4.3" strokeWidth="1.05" />
      <circle cx={cx} cy={baseY - 69} r="6.8" strokeWidth="0.45" strokeDasharray="1.8 1.5" opacity="0.7" />
      <line x1={cx - 4.3} y1={baseY - 69} x2={cx + 4.3} y2={baseY - 69} strokeWidth="0.45" opacity="0.65" />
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
      <line x1={cx} y1={baseY - 114} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      <rect x={cx - 46} y={baseY - 7} width="92" height="7" strokeWidth="1.1" />
      <line x1={cx - 47.5} y1={baseY - 7} x2={cx + 47.5} y2={baseY - 7} strokeWidth="0.8" />
      <rect x={cx - 39} y={baseY - 14} width="78" height="7" strokeWidth="1.05" />
      <line x1={cx - 40.5} y1={baseY - 14} x2={cx + 40.5} y2={baseY - 14} strokeWidth="0.8" />
      <rect x={cx - 32} y={baseY - 21} width="64" height="7" strokeWidth="1.05" />
      <line x1={cx - 33.5} y1={baseY - 21} x2={cx + 33.5} y2={baseY - 21} strokeWidth="0.8" />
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
      <path d={`M ${cx - 8} ${baseY} L ${cx - 6} ${baseY - 21} H ${cx + 6} L ${cx + 8} ${baseY}`} strokeWidth="0.9" fill="none" />
      <g strokeWidth="0.48" opacity="0.72">
        <line x1={cx - 7.3} y1={baseY - 4} x2={cx + 7.3} y2={baseY - 4} />
        <line x1={cx - 6.8} y1={baseY - 8.5} x2={cx + 6.8} y2={baseY - 8.5} />
        <line x1={cx - 6.4} y1={baseY - 13} x2={cx + 6.4} y2={baseY - 13} />
        <line x1={cx - 6.1} y1={baseY - 17.2} x2={cx + 6.1} y2={baseY - 17.2} />
      </g>
      <rect x={cx - 24} y={baseY - 38} width="48" height="17" strokeWidth="1.05" />
      <line x1={cx - 24} y1={baseY - 34.5} x2={cx + 24} y2={baseY - 34.5} strokeWidth="0.65" opacity="0.75" />
      <g strokeWidth="0.65" opacity="0.82">
        {pillarXs.map((dx) => (
          <line key={`p-${dx}`} x1={cx + dx} y1={baseY - 38} x2={cx + dx} y2={baseY - 21} />
        ))}
      </g>
      <rect x={cx - 3.5} y={baseY - 32} width="7" height="11" strokeWidth="0.75" />
      <path
        d={`M ${cx - 36} ${baseY - 38.5} Q ${cx - 27} ${baseY - 41.5}, ${cx - 21} ${baseY - 50} H ${cx + 21} Q ${cx + 27} ${baseY - 41.5}, ${cx + 36} ${baseY - 38.5} L ${cx + 32} ${baseY - 37} H ${cx - 32} Z`}
        strokeWidth="1.15"
      />
      <g strokeWidth="0.45" opacity="0.65">
        {[-16, -10, -4, 4, 10, 16].map((dx) => (
          <line key={`r1-${dx}`} x1={cx + dx} y1={baseY - 50} x2={cx + dx * 1.45} y2={baseY - 37.5} />
        ))}
      </g>
      <rect x={cx - 19} y={baseY - 56.5} width="38" height="6.5" strokeWidth="0.95" />
      <g strokeWidth="0.5" opacity="0.7">
        {[-13, -7, 0, 7, 13].map((dx) => (
          <line key={`m2-${dx}`} x1={cx + dx} y1={baseY - 56.5} x2={cx + dx} y2={baseY - 50} />
        ))}
      </g>
      <path
        d={`M ${cx - 28.5} ${baseY - 57} Q ${cx - 21} ${baseY - 60}, ${cx - 15} ${baseY - 68.5} H ${cx + 15} Q ${cx + 21} ${baseY - 60}, ${cx + 28.5} ${baseY - 57} L ${cx + 24.5} ${baseY - 55.5} H ${cx - 24.5} Z`}
        strokeWidth="1.15"
      />
      <g strokeWidth="0.45" opacity="0.65">
        {[-11, -5.5, 0, 5.5, 11].map((dx) => (
          <line key={`r2-${dx}`} x1={cx + dx} y1={baseY - 68.5} x2={cx + dx * 1.45} y2={baseY - 56} />
        ))}
      </g>
      <rect x={cx - 13} y={baseY - 74.5} width="26" height="6" strokeWidth="0.9" />
      <g strokeWidth="0.48" opacity="0.68">
        {[-8, -3, 3, 8].map((dx) => (
          <line key={`m3-${dx}`} x1={cx + dx} y1={baseY - 74.5} x2={cx + dx} y2={baseY - 68.5} />
        ))}
      </g>
      <path
        d={`M ${cx - 21} ${baseY - 75} Q ${cx - 11} ${baseY - 79.5}, ${cx} ${baseY - 96} Q ${cx + 11} ${baseY - 79.5}, ${cx + 21} ${baseY - 75} L ${cx + 17.5} ${baseY - 73.5} H ${cx - 17.5} Z`}
        strokeWidth="1.2"
      />
      <g strokeWidth="0.45" opacity="0.65">
        {[-12.5, -6.5, 6.5, 12.5].map((dx) => (
          <path key={`r3-${dx}`} d={`M ${cx} ${baseY - 96} Q ${cx + dx * 0.55} ${baseY - 82}, ${cx + dx} ${baseY - 74}`} />
        ))}
      </g>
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
      <line x1={cx} y1={baseY - 124} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      <path d={`M ${cx - 32} ${baseY} L ${cx - 28.5} ${baseY - 14} H ${cx + 28.5} L ${cx + 32} ${baseY} Z`} strokeWidth="1.15" />
      <line x1={cx - 30} y1={baseY - 11.5} x2={cx + 30} y2={baseY - 11.5} strokeWidth="0.65" opacity="0.72" />
      <path d={`M ${cx - 4.5} ${baseY} V ${baseY - 7.5} A 4.5 4.5 0 0 1 ${cx + 4.5} ${baseY - 7.5} V ${baseY}`} strokeWidth="0.85" />
      <g strokeWidth="0.42" opacity="0.55">
        <line x1={cx - 30.8} y1={baseY - 4.5} x2={cx - 5.5} y2={baseY - 4.5} />
        <line x1={cx + 5.5} y1={baseY - 4.5} x2={cx + 30.8} y2={baseY - 4.5} />
        <line x1={cx - 29.8} y1={baseY - 8.5} x2={cx - 5.5} y2={baseY - 8.5} />
        <line x1={cx + 5.5} y1={baseY - 8.5} x2={cx + 29.8} y2={baseY - 8.5} />
      </g>
      {tiers.map((t, idx) => {
        const yRoofBase = t.yBottom - t.h + 3.5;
        const yRoofTop = t.yBottom - t.h - 2.5;
        const cols = Math.max(3, 5 - idx);
        const colStep = (t.drumHalf * 1.65) / cols;
        return (
          <g key={`wh-t-${idx}`}>
            <rect x={cx - t.drumHalf} y={yRoofBase} width={t.drumHalf * 2} height={t.yBottom - yRoofBase} strokeWidth="0.95" />
            <line x1={cx - t.drumHalf} y1={t.yBottom - 3.2} x2={cx + t.drumHalf} y2={t.yBottom - 3.2} strokeWidth="0.5" opacity="0.68" />
            <g strokeWidth="0.52" opacity="0.72">
              {Array.from({ length: cols + 1 }, (_, i) => {
                const x = cx - (t.drumHalf * 1.65) / 2 + i * colStep;
                return <line key={i} x1={x} y1={yRoofBase} x2={x} y2={t.yBottom} />;
              })}
            </g>
            <path
              d={`M ${cx - t.eaveHalf} ${yRoofBase - 1} Q ${cx - t.topHalf - 3} ${yRoofBase + 0.5}, ${cx - t.topHalf} ${yRoofTop} H ${cx + t.topHalf} Q ${cx + t.topHalf + 3} ${yRoofBase + 0.5}, ${cx + t.eaveHalf} ${yRoofBase - 1} L ${cx + t.eaveHalf - 3.5} ${yRoofBase + 1} H ${cx - t.eaveHalf + 3.5} Z`}
              strokeWidth="1.15"
            />
            {t.gable && (
              <path
                d={`M ${cx - t.topHalf * 0.62} ${yRoofBase + 0.5} L ${cx} ${yRoofTop - 3.2} L ${cx + t.topHalf * 0.62} ${yRoofBase + 0.5}`}
                strokeWidth="0.82"
              />
            )}
          </g>
        );
      })}
      <rect x={cx - 9.5} y={baseY - 87} width="19" height="9" strokeWidth="0.95" />
      <g strokeWidth="0.5" opacity="0.72">
        <line x1={cx - 4.5} y1={baseY - 87} x2={cx - 4.5} y2={baseY - 78} />
        <line x1={cx} y1={baseY - 87} x2={cx} y2={baseY - 78} />
        <line x1={cx + 4.5} y1={baseY - 87} x2={cx + 4.5} y2={baseY - 78} />
      </g>
      <path
        d={`M ${cx - 16.5} ${baseY - 88} Q ${cx - 8} ${baseY - 91}, ${cx} ${baseY - 108} Q ${cx + 8} ${baseY - 91}, ${cx + 16.5} ${baseY - 88} L ${cx + 13} ${baseY - 86.2} H ${cx - 13} Z`}
        strokeWidth="1.2"
      />
      <g strokeWidth="0.45" opacity="0.62">
        <path d={`M ${cx} ${baseY - 108} Q ${cx - 4.5} ${baseY - 94}, ${cx - 8.5} ${baseY - 86.5}`} />
        <path d={`M ${cx} ${baseY - 108} Q ${cx + 4.5} ${baseY - 94}, ${cx + 8.5} ${baseY - 86.5}`} />
      </g>
      <circle cx={cx} cy={baseY - 110.5} r="2.1" strokeWidth="0.9" />
      <circle cx={cx} cy={baseY - 114} r="1.4" strokeWidth="0.8" />
      <line x1={cx} y1={baseY - 115.4} x2={cx} y2={baseY - 120} strokeWidth="1.0" />
    </g>
  );
}

/**
 * 南京 · 紫峰大厦
 */
function renderNanjing(cx: number, baseY: number) {
  return (
    <g key="nanjing" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <line x1={cx} y1={baseY - 122} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      <path
        d={`M ${cx - 14} ${baseY} V ${baseY - 58} L ${cx - 9} ${baseY - 64} V ${baseY - 92} L ${cx - 4} ${baseY - 99} H ${cx + 5} V ${baseY - 76} L ${cx + 10} ${baseY - 70} V ${baseY - 38} L ${cx + 14} ${baseY - 32} V ${baseY} Z`}
        strokeWidth="1.15"
      />
      <line x1={cx - 3.5} y1={baseY} x2={cx - 3.5} y2={baseY - 99} strokeWidth="0.85" />
      <line x1={cx + 5} y1={baseY} x2={cx + 5} y2={baseY - 76} strokeWidth="0.7" opacity="0.78" />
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
      <line x1={cx + 0.5} y1={baseY - 99} x2={cx + 0.5} y2={baseY - 118} strokeWidth="1.1" />
      <line x1={cx - 3} y1={baseY - 104} x2={cx + 4} y2={baseY - 104} strokeWidth="0.7" />
    </g>
  );
}

/**
 * 哈尔滨 · 圣索菲亚教堂
 */
function renderHarbin(cx: number, baseY: number) {
  return (
    <g key="harbin" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <line x1={cx} y1={baseY - 110} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      <rect x={cx - 28} y={baseY - 40} width="56" height="40" strokeWidth="1.1" />
      <line x1={cx - 29.5} y1={baseY - 40} x2={cx + 29.5} y2={baseY - 40} strokeWidth="0.85" />
      {[-16, 0, 16].map((dx) => (
        <path
          key={dx}
          d={`M ${cx + dx - 4.5} ${baseY} V ${baseY - 18} A 4.5 4.5 0 0 1 ${cx + dx + 4.5} ${baseY - 18} V ${baseY}`}
          strokeWidth="0.75"
        />
      ))}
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
      <rect x={cx - 11} y={baseY - 64} width="22" height="24" strokeWidth="1.05" />
      <path
        d={`M ${cx - 13} ${baseY - 64} C ${cx - 17} ${baseY - 77}, ${cx - 6} ${baseY - 87}, ${cx} ${baseY - 98} C ${cx + 6} ${baseY - 87}, ${cx + 17} ${baseY - 77}, ${cx + 13} ${baseY - 64} Z`}
        strokeWidth="1.2"
      />
      <path d={`M ${cx} ${baseY - 98} C ${cx - 6} ${baseY - 83}, ${cx - 7} ${baseY - 72}, ${cx - 5.5} ${baseY - 64}`} strokeWidth="0.5" opacity="0.65" />
      <path d={`M ${cx} ${baseY - 98} C ${cx + 6} ${baseY - 83}, ${cx + 7} ${baseY - 72}, ${cx + 5.5} ${baseY - 64}`} strokeWidth="0.5" opacity="0.65" />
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
      <line x1={cx} y1={baseY - 124} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      <line x1={cx - 19} y1={baseY} x2={cx - 6} y2={baseY - 34} strokeWidth="1.15" />
      <line x1={cx + 19} y1={baseY} x2={cx + 6} y2={baseY - 34} strokeWidth="1.15" />
      <line x1={cx - 5} y1={baseY} x2={cx - 4} y2={baseY - 72} strokeWidth="0.95" />
      <line x1={cx + 5} y1={baseY} x2={cx + 4} y2={baseY - 72} strokeWidth="0.95" />
      <circle cx={cx} cy={baseY - 34} r="10.5" strokeWidth="1.15" />
      <ellipse cx={cx} cy={baseY - 34} rx="10.5" ry="3.2" strokeWidth="0.5" opacity="0.65" />
      <circle cx={cx} cy={baseY - 73} r="8" strokeWidth="1.15" />
      <ellipse cx={cx} cy={baseY - 73} rx="8" ry="2.5" strokeWidth="0.5" opacity="0.65" />
      <circle cx={cx} cy={baseY - 94} r="3.4" strokeWidth="0.95" />
      <line x1={cx} y1={baseY - 81} x2={cx} y2={baseY - 120} strokeWidth="1.1" />
    </g>
  );
}

/**
 * 西安 · 大雁塔（七层楼阁式方形砖塔 + 叠涩出檐 + 券门）
 */
function renderXian(cx: number, baseY: number) {
  const levels = [
    { y: baseY - 8, h: 16, half: 21 },
    { y: baseY - 24, h: 14, half: 18.5 },
    { y: baseY - 38, h: 13, half: 16 },
    { y: baseY - 51, h: 12, half: 13.8 },
    { y: baseY - 63, h: 11, half: 11.8 },
    { y: baseY - 74, h: 10, half: 10 },
    { y: baseY - 84, h: 9.5, half: 8.2 },
  ];
  return (
    <g key="xian" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <line x1={cx} y1={baseY - 112} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      {/* 方形台基 */}
      <rect x={cx - 28} y={baseY - 8} width="56" height="8" strokeWidth="1.15" />
      <line x1={cx - 29.5} y1={baseY - 8} x2={cx + 29.5} y2={baseY - 8} strokeWidth="0.8" />
      {levels.map((lv, idx) => (
        <g key={`xa-${idx}`}>
          <rect x={cx - lv.half} y={lv.y - lv.h} width={lv.half * 2} height={lv.h} strokeWidth="1.0" />
          {/* 叠涩出檐双线 */}
          <line x1={cx - lv.half - 2.6} y1={lv.y - lv.h} x2={cx + lv.half + 2.6} y2={lv.y - lv.h} strokeWidth="1.05" />
          <line x1={cx - lv.half - 1.5} y1={lv.y - lv.h + 1.8} x2={cx + lv.half + 1.5} y2={lv.y - lv.h + 1.8} strokeWidth="0.55" opacity="0.7" />
          {/* 居中券门 */}
          <path
            d={`M ${cx - 2.4} ${lv.y} V ${lv.y - lv.h * 0.48} A 2.4 2.4 0 0 1 ${cx + 2.4} ${lv.y - lv.h * 0.48} V ${lv.y}`}
            strokeWidth="0.65"
            opacity="0.82"
          />
          {/* 两侧倚柱 */}
          <line x1={cx - lv.half * 0.55} y1={lv.y - lv.h + 2} x2={cx - lv.half * 0.55} y2={lv.y} strokeWidth="0.45" opacity="0.55" />
          <line x1={cx + lv.half * 0.55} y1={lv.y - lv.h + 2} x2={cx + lv.half * 0.55} y2={lv.y} strokeWidth="0.45" opacity="0.55" />
        </g>
      ))}
      {/* 攒尖塔刹 */}
      <path d={`M ${cx - 10} ${baseY - 93.5} L ${cx} ${baseY - 102} L ${cx + 10} ${baseY - 93.5} Z`} strokeWidth="1.05" />
      <circle cx={cx} cy={baseY - 104} r="1.7" strokeWidth="0.85" />
      <line x1={cx} y1={baseY - 105.7} x2={cx} y2={baseY - 109.5} strokeWidth="0.95" />
    </g>
  );
}

/**
 * 杭州 · 雷峰塔（八角五层江南飞檐塔 + 塔刹）
 */
function renderHangzhou(cx: number, baseY: number) {
  const tiers = [
    { y: baseY - 11, h: 13.5, half: 19, eave: 26 },
    { y: baseY - 27, h: 12.5, half: 16.5, eave: 23 },
    { y: baseY - 42, h: 11.5, half: 14, eave: 20 },
    { y: baseY - 56, h: 10.5, half: 11.8, eave: 17.5 },
    { y: baseY - 69, h: 10, half: 9.8, eave: 15 },
  ];
  return (
    <g key="hangzhou" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <line x1={cx} y1={baseY - 116} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      <path d={`M ${cx - 27} ${baseY} L ${cx - 24} ${baseY - 11} H ${cx + 24} L ${cx + 27} ${baseY} Z`} strokeWidth="1.15" />
      {tiers.map((t, idx) => (
        <g key={`hz-${idx}`}>
          <rect x={cx - t.half} y={t.y - t.h} width={t.half * 2} height={t.h} strokeWidth="0.95" />
          <line x1={cx - t.half * 0.45} y1={t.y - t.h} x2={cx - t.half * 0.45} y2={t.y} strokeWidth="0.5" opacity="0.65" />
          <line x1={cx + t.half * 0.45} y1={t.y - t.h} x2={cx + t.half * 0.45} y2={t.y} strokeWidth="0.5" opacity="0.65" />
          <path
            d={`M ${cx - t.eave} ${t.y - t.h - 1} Q ${cx - t.half} ${t.y - t.h - 1.5}, ${cx - t.half + 2} ${t.y - t.h - 5} H ${cx + t.half - 2} Q ${cx + t.half} ${t.y - t.h - 1.5}, ${cx + t.eave} ${t.y - t.h - 1} L ${cx + t.eave - 3} ${t.y - t.h + 0.8} H ${cx - t.eave + 3} Z`}
            strokeWidth="1.1"
          />
        </g>
      ))}
      <path d={`M ${cx - 12} ${baseY - 84} Q ${cx - 5} ${baseY - 89}, ${cx} ${baseY - 101} Q ${cx + 5} ${baseY - 89}, ${cx + 12} ${baseY - 84} Z`} strokeWidth="1.15" />
      <line x1={cx} y1={baseY - 101} x2={cx} y2={baseY - 114} strokeWidth="1.05" />
      <circle cx={cx} cy={baseY - 106} r="1.5" strokeWidth="0.8" />
    </g>
  );
}

/**
 * 广州 · 广州塔（双曲收腰钢网斜交格构“小蛮腰” + 天线桅杆）
 */
function renderGuangzhou(cx: number, baseY: number) {
  const levels = [0, 14, 28, 42, 56, 70, 84, 96];
  const halfAt = (dy: number) => {
    const t = dy / 96;
    return 15.5 - Math.sin(t * Math.PI * 0.96) * 8.2 + (t > 0.6 ? (t - 0.6) * 4.5 : 0);
  };
  return (
    <g key="guangzhou" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <line x1={cx} y1={baseY - 124} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      {/* 左右双曲外轮廓 */}
      <path
        d={`M ${cx - halfAt(0)} ${baseY} C ${cx - 11} ${baseY - 30}, ${cx - 6.5} ${baseY - 58}, ${cx - halfAt(96)} ${baseY - 96}`}
        strokeWidth="1.2"
      />
      <path
        d={`M ${cx + halfAt(0)} ${baseY} C ${cx + 11} ${baseY - 30}, ${cx + 6.5} ${baseY - 58}, ${cx + halfAt(96)} ${baseY - 96}`}
        strokeWidth="1.2"
      />
      {/* 顶底椭圆环台 */}
      <line x1={cx - halfAt(96) - 1} y1={baseY - 96} x2={cx + halfAt(96) + 1} y2={baseY - 96} strokeWidth="1.1" />
      {/* 水平环梁 + 斜交钢网 */}
      <g strokeWidth="0.52" opacity="0.72">
        {levels.slice(0, -1).map((dy, i) => {
          const dy2 = levels[i + 1];
          const w1 = halfAt(dy);
          const w2 = halfAt(dy2);
          return (
            <g key={`gz-${i}`}>
              <line x1={cx - w2} y1={baseY - dy2} x2={cx + w2} y2={baseY - dy2} />
              <line x1={cx - w1} y1={baseY - dy} x2={cx + w2} y2={baseY - dy2} />
              <line x1={cx + w1} y1={baseY - dy} x2={cx - w2} y2={baseY - dy2} />
            </g>
          );
        })}
      </g>
      {/* 发射桅杆天线 */}
      <line x1={cx} y1={baseY - 96} x2={cx} y2={baseY - 122} strokeWidth="1.1" />
      <line x1={cx - 4.5} y1={baseY - 102} x2={cx + 4.5} y2={baseY - 102} strokeWidth="0.75" />
      <line x1={cx - 2.5} y1={baseY - 111} x2={cx + 2.5} y2={baseY - 111} strokeWidth="0.65" />
    </g>
  );
}

/**
 * 东京 · 东京塔（双层观景台 + 抛物线钢构铁塔）
 */
function renderTokyo(cx: number, baseY: number) {
  return (
    <g key="tokyo" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <line x1={cx} y1={baseY - 124} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      {/* 抛物线塔腿外廓 */}
      <path d={`M ${cx - 24} ${baseY} Q ${cx - 10} ${baseY - 38}, ${cx - 3.5} ${baseY - 96}`} strokeWidth="1.2" />
      <path d={`M ${cx + 24} ${baseY} Q ${cx + 10} ${baseY - 38}, ${cx + 3.5} ${baseY - 96}`} strokeWidth="1.2" />
      {/* 底部半圆拱 */}
      <path d={`M ${cx - 16} ${baseY} Q ${cx} ${baseY - 17}, ${cx + 16} ${baseY}`} strokeWidth="0.95" />
      {/* 主观景台 (150m) 与特别观景台 (250m) */}
      <rect x={cx - 12.5} y={baseY - 46} width="25" height="6" strokeWidth="1.1" />
      <rect x={cx - 6.5} y={baseY - 76} width="13" height="5" strokeWidth="1.0" />
      {/* 钢构交叉桁架 */}
      <g strokeWidth="0.5" opacity="0.68">
        <line x1={cx - 18} y1={baseY - 14} x2={cx + 14} y2={baseY - 30} />
        <line x1={cx + 18} y1={baseY - 14} x2={cx - 14} y2={baseY - 30} />
        <line x1={cx - 13} y1={baseY - 30} x2={cx + 10} y2={baseY - 40} />
        <line x1={cx + 13} y1={baseY - 30} x2={cx - 10} y2={baseY - 40} />
        <line x1={cx - 8.5} y1={baseY - 46} x2={cx + 6.5} y2={baseY - 60} />
        <line x1={cx + 8.5} y1={baseY - 46} x2={cx - 6.5} y2={baseY - 60} />
        <line x1={cx - 6.5} y1={baseY - 60} x2={cx + 5} y2={baseY - 71} />
        <line x1={cx + 6.5} y1={baseY - 60} x2={cx - 5} y2={baseY - 71} />
      </g>
      <line x1={cx} y1={baseY - 96} x2={cx} y2={baseY - 121} strokeWidth="1.15" />
    </g>
  );
}

/**
 * 巴黎 · 埃菲尔铁塔
 */
function renderParis(cx: number, baseY: number) {
  return (
    <g key="paris" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <line x1={cx} y1={baseY - 124} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      {/* 四腿弧线外廓与内缘 */}
      <path d={`M ${cx - 25} ${baseY} C ${cx - 18} ${baseY - 20}, ${cx - 9} ${baseY - 52}, ${cx - 3} ${baseY - 105}`} strokeWidth="1.2" />
      <path d={`M ${cx + 25} ${baseY} C ${cx + 18} ${baseY - 20}, ${cx + 9} ${baseY - 52}, ${cx + 3} ${baseY - 105}`} strokeWidth="1.2" />
      <path d={`M ${cx - 15} ${baseY} C ${cx - 11} ${baseY - 15}, ${cx - 6} ${baseY - 40}, ${cx - 2.2} ${baseY - 82}`} strokeWidth="0.7" opacity="0.72" />
      <path d={`M ${cx + 15} ${baseY} C ${cx + 11} ${baseY - 15}, ${cx + 6} ${baseY - 40}, ${cx + 2.2} ${baseY - 82}`} strokeWidth="0.7" opacity="0.72" />
      {/* 标志性底部装饰半圆拱 */}
      <path d={`M ${cx - 15} ${baseY - 3} A 15 11 0 0 1 ${cx + 15} ${baseY - 3}`} strokeWidth="1.0" />
      {/* 第一、二层观景平台 */}
      <rect x={cx - 19} y={baseY - 26} width="38" height="4" strokeWidth="1.05" />
      <rect x={cx - 12} y={baseY - 52} width="24" height="3.8" strokeWidth="1.0" />
      {/* 桁架交叉线 */}
      <g strokeWidth="0.48" opacity="0.65">
        <line x1={cx - 14} y1={baseY - 26} x2={cx + 10} y2={baseY - 48} />
        <line x1={cx + 14} y1={baseY - 26} x2={cx - 10} y2={baseY - 48} />
        <line x1={cx - 8} y1={baseY - 52} x2={cx + 5} y2={baseY - 76} />
        <line x1={cx + 8} y1={baseY - 52} x2={cx - 5} y2={baseY - 76} />
        <line x1={cx - 5} y1={baseY - 76} x2={cx + 3.2} y2={baseY - 98} />
        <line x1={cx + 5} y1={baseY - 76} x2={cx - 3.2} y2={baseY - 98} />
      </g>
      {/* 顶层圆亭与天线 */}
      <rect x={cx - 4.5} y={baseY - 109} width="9" height="4" strokeWidth="0.95" />
      <line x1={cx} y1={baseY - 109} x2={cx} y2={baseY - 121} strokeWidth="1.05" />
    </g>
  );
}

/**
 * 伦敦 · 大本钟（伊丽莎白塔：哥特竖向肋柱 + 钟盘 + 尖顶）
 */
function renderLondon(cx: number, baseY: number) {
  return (
    <g key="london" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <line x1={cx} y1={baseY - 114} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      {/* 塔身 */}
      <rect x={cx - 11} y={baseY - 62} width="22" height="62" strokeWidth="1.15" />
      <g strokeWidth="0.48" opacity="0.62">
        <line x1={cx - 6.5} y1={baseY - 62} x2={cx - 6.5} y2={baseY} />
        <line x1={cx - 2.2} y1={baseY - 62} x2={cx - 2.2} y2={baseY} />
        <line x1={cx + 2.2} y1={baseY - 62} x2={cx + 2.2} y2={baseY} />
        <line x1={cx + 6.5} y1={baseY - 62} x2={cx + 6.5} y2={baseY} />
        <line x1={cx - 11} y1={baseY - 22} x2={cx + 11} y2={baseY - 22} />
        <line x1={cx - 11} y1={baseY - 42} x2={cx + 11} y2={baseY - 42} />
      </g>
      {/* 钟楼表盘室（微外挑） */}
      <rect x={cx - 13} y={baseY - 82} width="26" height="20" strokeWidth="1.2" />
      <circle cx={cx} cy={baseY - 72} r="6.8" strokeWidth="1.05" />
      <circle cx={cx} cy={baseY - 72} r="4.8" strokeWidth="0.45" strokeDasharray="1.5 1.5" opacity="0.7" />
      {/* 时针与分针 */}
      <line x1={cx} y1={baseY - 72} x2={cx} y2={baseY - 76.2} strokeWidth="0.85" />
      <line x1={cx} y1={baseY - 72} x2={cx + 3.2} y2={baseY - 70.5} strokeWidth="0.85" />
      {/* 钟塔阁楼与哥特陡尖顶 */}
      <rect x={cx - 9.5} y={baseY - 91} width="19" height="9" strokeWidth="0.95" />
      <path d={`M ${cx - 11.5} ${baseY - 91} L ${cx} ${baseY - 109} L ${cx + 11.5} ${baseY - 91} Z`} strokeWidth="1.15" />
      <line x1={cx} y1={baseY - 109} x2={cx} y2={baseY - 113} strokeWidth="0.95" />
    </g>
  );
}

/**
 * 纽约 · 帝国大厦（Art Deco 阶梯收分塔身 + 锚泊桅杆）
 */
function renderNewYork(cx: number, baseY: number) {
  return (
    <g key="newyork" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <line x1={cx} y1={baseY - 124} x2={cx} y2={baseY + 4} strokeWidth="0.45" strokeDasharray="4 2 1 2" opacity="0.55" />
      {/* 底部裙楼与三级 Art Deco 收分 */}
      <rect x={cx - 21} y={baseY - 16} width="42" height="16" strokeWidth="1.15" />
      <rect x={cx - 15} y={baseY - 68} width="30" height="52" strokeWidth="1.15" />
      <rect x={cx - 10.5} y={baseY - 84} width="21" height="16" strokeWidth="1.05" />
      <rect x={cx - 6.5} y={baseY - 95} width="13" height="11" strokeWidth="1.0" />
      {/* 经典竖向石材肋柱 */}
      <g strokeWidth="0.48" opacity="0.65">
        {[-10, -5, 0, 5, 10].map((dx) => (
          <line key={dx} x1={cx + dx} y1={baseY - 68} x2={cx + dx} y2={baseY - 16} />
        ))}
        <line x1={cx - 5} y1={baseY - 84} x2={cx - 5} y2={baseY - 68} />
        <line x1={cx + 5} y1={baseY - 84} x2={cx + 5} y2={baseY - 68} />
      </g>
      {/* 顶层观景台与高耸避雷针 */}
      <path d={`M ${cx - 4.2} ${baseY - 95} L ${cx - 2.6} ${baseY - 106} H ${cx + 2.6} L ${cx + 4.2} ${baseY - 95}`} strokeWidth="0.95" />
      <line x1={cx} y1={baseY - 106} x2={cx} y2={baseY - 122} strokeWidth="1.15" />
    </g>
  );
}

const LANDMARK_LIBRARY: Record<LandmarkKey, LandmarkSpec> = {
  ulanqab: {
    key: "ulanqab",
    cityZh: "乌兰察布",
    landmarkZh: "乌兰哈达火山",
    code: "UCB",
    region: "cn",
    heightLabel: "EL.1600",
    elevationOrder: 1,
    width: 88,
    topY: 100,
    render: renderUlanqab,
  },
  jinan: {
    key: "jinan",
    cityZh: "济南",
    landmarkZh: "泉城广场泉标",
    code: "TNA",
    region: "cn",
    heightLabel: "38.1",
    elevationOrder: 2,
    width: 44,
    topY: 52,
    render: renderJinan,
  },
  beijing: {
    key: "beijing",
    cityZh: "北京",
    landmarkZh: "天坛祈年殿",
    code: "PEK",
    region: "cn",
    heightLabel: "38.0",
    elevationOrder: 3,
    width: 96,
    topY: 41,
    render: renderBeijing,
  },
  harbin: {
    key: "harbin",
    cityZh: "哈尔滨",
    landmarkZh: "圣索菲亚教堂",
    code: "HRB",
    region: "cn",
    heightLabel: "53.3",
    elevationOrder: 3,
    width: 62,
    topY: 41,
    render: renderHarbin,
  },
  xian: {
    key: "xian",
    cityZh: "西安",
    landmarkZh: "大雁塔",
    code: "XIY",
    region: "cn",
    heightLabel: "64.5",
    elevationOrder: 3,
    width: 58,
    topY: 40,
    render: renderXian,
  },
  hangzhou: {
    key: "hangzhou",
    cityZh: "杭州",
    landmarkZh: "雷峰塔",
    code: "HGH",
    region: "cn",
    heightLabel: "71.7",
    elevationOrder: 3,
    width: 56,
    topY: 36,
    render: renderHangzhou,
  },
  wuhan: {
    key: "wuhan",
    cityZh: "武汉",
    landmarkZh: "黄鹤楼",
    code: "WUH",
    region: "cn",
    heightLabel: "51.4",
    elevationOrder: 4,
    width: 68,
    topY: 28,
    render: renderWuhan,
  },
  nanjing: {
    key: "nanjing",
    cityZh: "南京",
    landmarkZh: "紫峰大厦",
    code: "NKG",
    region: "cn",
    heightLabel: "450",
    elevationOrder: 4,
    width: 38,
    topY: 30,
    render: renderNanjing,
  },
  shanghai: {
    key: "shanghai",
    cityZh: "上海",
    landmarkZh: "东方明珠",
    code: "SHA",
    region: "cn",
    heightLabel: "468",
    elevationOrder: 4,
    width: 46,
    topY: 28,
    render: renderShanghai,
  },
  guangzhou: {
    key: "guangzhou",
    cityZh: "广州",
    landmarkZh: "广州塔",
    code: "CAN",
    region: "cn",
    heightLabel: "600",
    elevationOrder: 4,
    width: 42,
    topY: 26,
    render: renderGuangzhou,
  },
  london: {
    key: "london",
    cityZh: "伦敦",
    landmarkZh: "大本钟",
    code: "LON",
    region: "world",
    heightLabel: "96.0",
    elevationOrder: 2,
    width: 38,
    topY: 36,
    render: renderLondon,
  },
  paris: {
    key: "paris",
    cityZh: "巴黎",
    landmarkZh: "埃菲尔铁塔",
    code: "PAR",
    region: "world",
    heightLabel: "330",
    elevationOrder: 3,
    width: 56,
    topY: 28,
    render: renderParis,
  },
  tokyo: {
    key: "tokyo",
    cityZh: "东京",
    landmarkZh: "东京塔",
    code: "TYO",
    region: "world",
    heightLabel: "333",
    elevationOrder: 3,
    width: 54,
    topY: 28,
    render: renderTokyo,
  },
  newyork: {
    key: "newyork",
    cityZh: "纽约",
    landmarkZh: "帝国大厦",
    code: "NYC",
    region: "world",
    heightLabel: "443",
    elevationOrder: 4,
    width: 48,
    topY: 26,
    render: renderNewYork,
  },
};

export const LANDMARK_CATALOG: LandmarkCatalogItem[] = [
  "beijing",
  "wuhan",
  "jinan",
  "ulanqab",
  "shanghai",
  "nanjing",
  "harbin",
  "xian",
  "hangzhou",
  "guangzhou",
  "tokyo",
  "paris",
  "london",
  "newyork",
].map((k) => {
  const s = LANDMARK_LIBRARY[k as LandmarkKey];
  return {
    key: s.key,
    cityZh: s.cityZh,
    landmarkZh: s.landmarkZh,
    code: s.code,
    region: s.region,
  };
});

const DEFAULT_KEYS: LandmarkKey[] = ["ulanqab", "jinan", "beijing", "wuhan"];
const WORLD_KEYS: LandmarkKey[] = ["london", "paris", "tokyo", "newyork"];

export function parseLandmarkKeys(raw?: string): LandmarkKey[] {
  if (!raw) return [];
  const valid = new Set<string>(Object.keys(LANDMARK_LIBRARY));
  const out: LandmarkKey[] = [];
  for (const part of raw.split(",")) {
    const k = part.trim().toLowerCase();
    if (valid.has(k) && !out.includes(k as LandmarkKey)) {
      out.push(k as LandmarkKey);
    }
    if (out.length >= 4) break;
  }
  return out;
}

function resolveLandmarks(
  cities: string[],
  mode: FootprintsBlueprintMode,
  selectedLandmarks?: string[],
): LandmarkSpec[] {
  if (mode === "none") return [];

  if (mode === "world") {
    return WORLD_KEYS.map((key) => LANDMARK_LIBRARY[key]).sort(
      (a, b) => a.elevationOrder - b.elevationOrder,
    );
  }

  if (mode === "custom" && selectedLandmarks && selectedLandmarks.length > 0) {
    const valid = selectedLandmarks
      .map((k) => k.trim().toLowerCase() as LandmarkKey)
      .filter((k) => Boolean(LANDMARK_LIBRARY[k]))
      .slice(0, 4);
    if (valid.length > 0) {
      return valid
        .map((key) => LANDMARK_LIBRARY[key])
        .sort((a, b) => a.elevationOrder - b.elevationOrder);
    }
  }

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

  return matched
    .map((key) => LANDMARK_LIBRARY[key])
    .sort((a, b) => a.elevationOrder - b.elevationOrder);
}

/**
 * 城市地标建筑立面工程蓝图（CityLandmarksBlueprint）
 * 支持四种配置模式：
 * - auto：自动匹配照片热门城市地标
 * - custom：管理员自选 1–4 座地标组合
 * - world：世界经典城市地标天际线
 * - none：隐藏蓝图
 */
export function CityLandmarksBlueprint({
  cities = [],
  mode = "auto",
  selectedLandmarks,
  className = "",
  style,
}: {
  cities?: string[];
  mode?: FootprintsBlueprintMode;
  selectedLandmarks?: string[];
  className?: string;
  style?: CSSProperties;
}) {
  const uid = useId();
  const arrowId = `city-cad-arr-${uid}`;
  const baseY = 152;
  const specs = resolveLandmarks(cities, mode, selectedLandmarks);

  if (specs.length === 0) return null;

  // 在 [22, 336] 区间内均衡排布所选地标（1~4 座均右对齐舒展分布，避让卡片左上角数字）
  const totalWidth = specs.reduce((acc, s) => acc + s.width, 0);
  const maxSpan = 310;
  const gap =
    specs.length > 1 ? Math.max(8, Math.min(28, (maxSpan - totalWidth) / (specs.length - 1))) : 0;
  const groupWidth = totalWidth + gap * Math.max(0, specs.length - 1);
  const startOffset = Math.max(22, 336 - groupWidth);

  const positioned = specs.reduce<Array<{ spec: LandmarkSpec; cx: number; nextX: number }>>(
    (acc, spec) => {
      const startX = acc.length === 0 ? startOffset : acc[acc.length - 1].nextX;
      const cx = Number((startX + spec.width / 2).toFixed(1));
      return [...acc, { spec, cx, nextX: startX + spec.width + gap }];
    },
    [],
  );

  const tallest = positioned.reduce(
    (best, cur) => (cur.spec.topY < best.spec.topY ? cur : best),
    positioned[positioned.length - 1],
  );
  const dimX = 362;

  return (
    <svg
      viewBox="0 0 388 176"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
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
        <g strokeWidth="0.42" opacity="0.45">
          {Array.from({ length: 42 }, (_, i) => {
            const x = 22 + i * 8;
            return <line key={i} x1={x} y1={baseY} x2={x - 2.6} y2={baseY + 3.2} />;
          })}
        </g>
      </g>

      {/* 地标顶部微缩标高与城市代码 */}
      <g fill="currentColor" stroke="none" fontFamily={CAD_MONO} textAnchor="middle">
        {positioned.map(({ spec, cx }) => (
          <g key={`lbl-${spec.key}`}>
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

      {/* 右侧建筑最高标高 CAD 尺寸链 */}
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
