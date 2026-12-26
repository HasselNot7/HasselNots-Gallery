"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { Chip } from "@heroui/react";
import { EquipmentStat } from "@/lib/api-server";
import { useTheme } from "@/lib/theme";

const MONO = "'JetBrains Mono', 'Noto Serif SC', monospace";
const EMBER = "#d3542e";

/** 黑白灰高阶色板：浅色从墨黑到银灰，深色从象牙白到石墨灰 */
export function tone(index: number, count: number, isDark = false): string {
  if (isDark) {
    if (count <= 1) return "#f1f0ec";
    const lightness = 92 - (index * 54) / (count - 1);
    return `hsl(40 8% ${lightness.toFixed(1)}%)`;
  }
  if (count <= 1) return "#141414";
  const lightness = 10 + (index * 64) / (count - 1);
  return `hsl(0 0% ${lightness.toFixed(1)}%)`;
}

/** 挂载后才给目标值，让柱子/环形/曲线有一次丝滑入场 */
function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return mounted;
}

/** 极坐标转笛卡尔（0 弧度在正上方 12 点钟，顺时针递增） */
function polarPoint(cx: number, cy: number, r: number, angleRad: number): [number, number] {
  const a = angleRad - Math.PI / 2;
  return [Number((cx + r * Math.cos(a)).toFixed(2)), Number((cy + r * Math.sin(a)).toFixed(2))];
}

/**
 * 精确几何圆角环形扇区路径（与 ECharts borderRadius / D3 cornerRadius 同款解析相切圆角）：
 * - 常规扇区两端呈完整圆润胶囊端头（圆角半径 = 环厚 / 2）
 * - 极窄扇区（如仅 1–2 张照片的小品牌）自动按内弧弦长收敛圆角，绝不越界重叠邻区
 */
function roundedDonutArcPath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
  maxCornerRadius: number,
): string {
  const span = endAngle - startAngle;
  if (span >= Math.PI * 1.999) {
    // 单一品牌占 100% 时绘制完整闭合圆环
    return [
      `M ${cx} ${cy - outerR}`,
      `A ${outerR} ${outerR} 0 1 1 ${cx} ${cy + outerR}`,
      `A ${outerR} ${outerR} 0 1 1 ${cx} ${cy - outerR}`,
      `M ${cx} ${cy - innerR}`,
      `A ${innerR} ${innerR} 0 1 0 ${cx} ${cy + innerR}`,
      `A ${innerR} ${innerR} 0 1 0 ${cx} ${cy - innerR}`,
      "Z",
    ].join(" ");
  }

  const thickness = outerR - innerR;
  const sHalf = Math.min(span * 0.46, Math.PI / 2 - 0.01);
  const sinH = Math.sin(sHalf);
  const crFromSpan = sinH < 0.99 ? (innerR * sinH) / Math.max(1e-6, 1 - sinH) : maxCornerRadius;
  const cr = Math.max(0, Math.min(maxCornerRadius, thickness * 0.495, crFromSpan));

  if (cr < 0.25) {
    const [ox0, oy0] = polarPoint(cx, cy, outerR, startAngle);
    const [ox1, oy1] = polarPoint(cx, cy, outerR, endAngle);
    const [ix1, iy1] = polarPoint(cx, cy, innerR, endAngle);
    const [ix0, iy0] = polarPoint(cx, cy, innerR, startAngle);
    const large = span > Math.PI ? 1 : 0;
    return `M ${ox0} ${oy0} A ${outerR} ${outerR} 0 ${large} 1 ${ox1} ${oy1} L ${ix1} ${iy1} A ${innerR} ${innerR} 0 ${large} 0 ${ix0} ${iy0} Z`;
  }

  const rOutC = outerR - cr;
  const rInC = innerR + cr;
  const dOut = Math.asin(Math.min(0.999, cr / rOutC));
  const dIn = Math.asin(Math.min(0.999, cr / rInC));
  const rTanOut = rOutC * Math.cos(dOut);
  const rTanIn = rInC * Math.cos(dIn);

  const [pStartRadOutX, pStartRadOutY] = polarPoint(cx, cy, rTanOut, startAngle);
  const [pOuterStartX, pOuterStartY] = polarPoint(cx, cy, outerR, startAngle + dOut);
  const [pOuterEndX, pOuterEndY] = polarPoint(cx, cy, outerR, endAngle - dOut);
  const [pEndRadOutX, pEndRadOutY] = polarPoint(cx, cy, rTanOut, endAngle);
  const [pEndRadInX, pEndRadInY] = polarPoint(cx, cy, rTanIn, endAngle);
  const [pInnerEndX, pInnerEndY] = polarPoint(cx, cy, innerR, endAngle - dIn);
  const [pInnerStartX, pInnerStartY] = polarPoint(cx, cy, innerR, startAngle + dIn);
  const [pStartRadInX, pStartRadInY] = polarPoint(cx, cy, rTanIn, startAngle);

  const largeOuter = endAngle - startAngle - 2 * dOut > Math.PI ? 1 : 0;
  const largeInner = endAngle - startAngle - 2 * dIn > Math.PI ? 1 : 0;
  const crStr = cr.toFixed(2);

  return [
    `M ${pStartRadOutX} ${pStartRadOutY}`,
    `A ${crStr} ${crStr} 0 0 1 ${pOuterStartX} ${pOuterStartY}`,
    `A ${outerR} ${outerR} 0 ${largeOuter} 1 ${pOuterEndX} ${pOuterEndY}`,
    `A ${crStr} ${crStr} 0 0 1 ${pEndRadOutX} ${pEndRadOutY}`,
    `L ${pEndRadInX} ${pEndRadInY}`,
    `A ${crStr} ${crStr} 0 0 1 ${pInnerEndX} ${pInnerEndY}`,
    `A ${innerR} ${innerR} 0 ${largeInner} 0 ${pInnerStartX} ${pInnerStartY}`,
    `A ${crStr} ${crStr} 0 0 1 ${pStartRadInX} ${pStartRadInY}`,
    "Z",
  ].join(" ");
}

/**
 * 光学镜头光圈环风格的交互式环形图：
 * 外圈带 36 格精密分度刻度，每段圆环两端带解析相切圆角，悬停任意扇区或图例行时联动高亮并切换中心读数。
 */
export function DonutChart({ data, unit = "张" }: { data: EquipmentStat[]; unit?: string }) {
  const entries = data.filter((d) => d.count > 0);
  const total = entries.reduce((sum, d) => sum + d.count, 0);
  const mounted = useMounted();
  const { isDark } = useTheme();
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  if (!total) return null;

  const size = 196;
  const cx = size / 2;
  const cy = size / 2;
  const thickness = 16;
  const radius = 68;
  const innerR = radius - thickness / 2;
  const outerR = radius + thickness / 2;
  const tickOuter = 88;
  const basePadRad = entries.length > 1 ? 3.4 / radius : 0;

  const segments = entries.map((d, i) => {
    const beforeFrac = entries.slice(0, i).reduce((sum, x) => sum + x.count, 0) / total;
    const frac = d.count / total;
    const rawStart = beforeFrac * Math.PI * 2;
    const rawSpan = frac * Math.PI * 2;
    const effPad = entries.length > 1 ? Math.min(basePadRad, rawSpan * 0.34) : 0;
    const startAngle = rawStart + effPad / 2;
    const endAngle = rawStart + rawSpan - effPad / 2;
    return {
      index: i,
      key: d.name,
      count: d.count,
      pct: Math.round((d.count / total) * 100),
      path: roundedDonutArcPath(cx, cy, innerR, outerR, startAngle, endAngle, thickness / 2),
      activePath: roundedDonutArcPath(cx, cy, innerR - 1, outerR + 2, startAngle, endAngle, (thickness + 3) / 2),
      color: tone(i, entries.length, isDark),
    };
  });

  const active = activeIdx !== null ? segments[activeIdx] : null;
  const ticks = Array.from({ length: 36 }, (_, i) => i * 10);

  return (
    <div className="flex items-center gap-7 max-md:flex-col max-md:gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={`占比环形图，共 ${total} ${unit}`}
        >
          {/* 外圈光学精密刻度环 */}
          <g aria-hidden="true">
            {ticks.map((deg, idx) => {
              const isMajor = idx % 3 === 0;
              const rad = ((deg - 90) * Math.PI) / 180;
              const r1 = tickOuter - (isMajor ? 5 : 2.5);
              const r2 = tickOuter;
              return (
                <line
                  key={deg}
                  x1={cx + Math.cos(rad) * r1}
                  y1={cy + Math.sin(rad) * r1}
                  x2={cx + Math.cos(rad) * r2}
                  y2={cy + Math.sin(rad) * r2}
                  stroke="currentColor"
                  strokeWidth={isMajor ? 1.1 : 0.7}
                  className={isMajor ? "text-primary/25" : "text-primary/12"}
                />
              );
            })}
          </g>

          {/* 内圈细线轨道 */}
          <circle
            cx={cx}
            cy={cy}
            r={radius - thickness / 2 - 5}
            fill="none"
            stroke="currentColor"
            strokeWidth={0.75}
            strokeDasharray="2 3"
            className="text-primary/15"
          />

          {/* 底层灰轨 */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={thickness}
            className="text-primary/[0.04]"
          />

          {/* 圆角端头数据扇区 */}
          <g
            style={{
              transformOrigin: `${cx}px ${cy}px`,
              transform: mounted ? "scale(1) rotate(0deg)" : "scale(0.92) rotate(-14deg)",
              opacity: mounted ? 1 : 0,
              transition: "transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms ease-out",
            }}
          >
            {segments.map((s) => {
              const isFocused = activeIdx === s.index;
              const dimmed = activeIdx !== null && !isFocused;
              return (
                <path
                  key={s.key}
                  d={isFocused ? s.activePath : s.path}
                  fill={isFocused ? EMBER : s.color}
                  fillRule="evenodd"
                  opacity={dimmed ? 0.28 : 1}
                  className="cursor-pointer transition-all duration-300 ease-out"
                  onMouseEnter={() => setActiveIdx(s.index)}
                  onMouseLeave={() => setActiveIdx(null)}
                  onClick={() => setActiveIdx((cur) => (cur === s.index ? null : s.index))}
                />
              );
            })}
          </g>

          {/* 中心实时读数 */}
          <text
            x={cx}
            y={cy - 4}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-primary tabular-nums"
            style={{ fontFamily: MONO, fontSize: active ? 24 : 26, fontWeight: 500 }}
          >
            {active ? `${active.pct}%` : total}
          </text>
          <text
            x={cx}
            y={cy + 18}
            textAnchor="middle"
            dominantBaseline="central"
            className={active ? "fill-primary/80" : "fill-outline"}
            style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.08em" }}
          >
            {active
              ? (active.key.length > 10 ? `${active.key.slice(0, 9)}…` : active.key)
              : unit.toUpperCase()}
          </text>
        </svg>
      </div>

      {/* 右侧精密图例列表（带细微比例条与双向悬停高亮） */}
      <ul className="w-full flex-1 space-y-2.5">
        {segments.map((s) => {
          const isFocused = activeIdx === s.index;
          const dimmed = activeIdx !== null && !isFocused;
          return (
            <li
              key={s.key}
              onMouseEnter={() => setActiveIdx(s.index)}
              onMouseLeave={() => setActiveIdx(null)}
              onClick={() => setActiveIdx((cur) => (cur === s.index ? null : s.index))}
              className={`group cursor-pointer rounded-lg px-2 py-1.5 sm:py-1 transition-all duration-200 ${
                isFocused ? "bg-primary/[0.04]" : ""
              } ${dimmed ? "opacity-45" : "opacity-100"}`}
            >
              <div className="flex items-center gap-2.5 text-[13px]">
                <span
                  className="h-2 w-2 shrink-0 rounded-full transition-colors duration-200"
                  style={{ background: isFocused ? EMBER : s.color }}
                />
                <span className="min-w-0 flex-1 truncate font-medium text-primary" title={s.key}>
                  {s.key}
                </span>
                <span className="shrink-0 text-[11px] tabular-nums text-on-surface-variant" style={{ fontFamily: MONO }}>
                  {s.count}
                </span>
                <span className="w-9 shrink-0 text-right text-[11px] tabular-nums text-outline" style={{ fontFamily: MONO }}>
                  {s.pct}%
                </span>
              </div>
              <div className="mt-1.5 h-[2px] w-full overflow-hidden rounded-full bg-primary/[0.06]">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: mounted ? `${Math.max(s.pct, 2)}%` : "0%",
                    background: isFocused ? EMBER : s.color,
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * 精密直方柱图：
 * 水平虚线参考网格 + 峰值 Ember 顶标 + 悬停聚焦并显示顶部实时读数。
 */
export function ColumnChart({
  data,
  height = 164,
  unit = "张",
}: {
  data: EquipmentStat[];
  height?: number;
  unit?: string;
}) {
  const max = Math.max(...data.map((d) => d.count), 1);
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const peakIdx = data.reduce((best, d, i) => (d.count > (data[best]?.count ?? -1) ? i : best), 0);
  const mounted = useMounted();
  const { isDark } = useTheme();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const focusedIdx = hoveredIdx ?? (data[peakIdx]?.count > 0 ? peakIdx : null);
  const focused = focusedIdx !== null ? data[focusedIdx] : null;
  const focusedPct = focused && total > 0 ? Math.round((focused.count / total) * 100) : 0;

  return (
    <div className="flex flex-col">
      {/* 顶部微型精密读数条：默认标出峰值档，悬停时实时跟随 */}
      <div className="mb-3 flex h-5 items-center justify-between gap-2 text-[11px]" style={{ fontFamily: MONO }}>
        {focused && focused.count > 0 ? (
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: hoveredIdx !== null || focusedIdx === peakIdx ? EMBER : (isDark ? "#f1f0ec" : "#141414") }}
            />
            <span className="truncate font-medium text-primary">{focused.name}</span>
            <span className="text-outline">·</span>
            <span className="tabular-nums text-primary">{focused.count} {unit}</span>
            <span className="tabular-nums text-outline">({focusedPct}%)</span>
          </div>
        ) : (
          <span />
        )}
        <span className="shrink-0 text-[10px] uppercase tracking-wider text-outline/75">
          {hoveredIdx !== null ? "SELECTED" : "PEAK"}
        </span>
      </div>

      {/* 柱状绘图区 + 横轴标签：窄屏 9 档柱图支持平滑横滑，避免刻度挤成单字竖排 */}
      <div className="-mx-1 overflow-x-auto px-1 pb-1 sm:mx-0 sm:overflow-visible sm:px-0 sm:pb-0" style={{ scrollbarWidth: "none" }}>
        <div className={data.length >= 7 ? "min-w-[410px] sm:min-w-0" : ""}>
          <div className="relative" style={{ height }}>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-between">
              {[0, 1, 2, 3].map((line) => (
                <div
                  key={line}
                  className={line === 3 ? "border-b border-primary/15" : "border-b border-dashed border-primary/[0.08]"}
                />
              ))}
            </div>

            <div className="relative z-10 flex h-full items-end gap-1.5 md:gap-2.5">
              {data.map((d, i) => {
                const ratio = d.count / max;
                const isPeak = i === peakIdx && d.count > 0;
                const isHovered = hoveredIdx === i;
                const dimmed = hoveredIdx !== null && !isHovered;
                const pctHeight = d.count > 0 ? Math.max(ratio * 100, 3) : 0;

                return (
                  <div
                    key={d.name}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={() => setHoveredIdx((cur) => (cur === i ? null : i))}
                    className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end cursor-pointer"
                  >
                    <span
                      className={`mb-1 text-[10px] tabular-nums transition-all duration-200 ${
                        isHovered || isPeak
                          ? "font-semibold text-primary opacity-100"
                          : "text-outline opacity-75 group-hover:opacity-100"
                      }`}
                      style={{ fontFamily: MONO, minHeight: 14 }}
                    >
                      {d.count > 0 ? d.count : ""}
                    </span>

                    <div
                      className="relative w-full max-w-[34px] overflow-hidden rounded-t-[5px] transition-all duration-500 ease-out"
                      style={{
                        height: mounted ? `${pctHeight}%` : "0%",
                        opacity: dimmed ? 0.25 : 1,
                        background: isDark
                          ? isHovered
                            ? "linear-gradient(180deg, #f5f4f0 0%, #a8a7b2 100%)"
                            : isPeak
                              ? "linear-gradient(180deg, #efeee9 0%, #9b9aa5 100%)"
                              : `linear-gradient(180deg, rgba(241,240,236,${(0.30 + 0.50 * ratio).toFixed(2)}) 0%, rgba(241,240,236,${(0.12 + 0.24 * ratio).toFixed(2)}) 100%)`
                          : isHovered
                            ? "linear-gradient(180deg, #141414 0%, #3d3d3d 100%)"
                            : isPeak
                              ? "linear-gradient(180deg, #141414 0%, #444444 100%)"
                              : `linear-gradient(180deg, rgba(20,20,20,${(0.32 + 0.52 * ratio).toFixed(2)}) 0%, rgba(20,20,20,${(0.14 + 0.26 * ratio).toFixed(2)}) 100%)`,
                      }}
                    >
                      {(isPeak || isHovered) && d.count > 0 && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 top-0 h-[2.5px]"
                          style={{ background: EMBER }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 横轴刻度标签 */}
          <div className="mt-2 flex gap-1.5 md:gap-2.5">
            {data.map((d, i) => {
              const isHighlighted = hoveredIdx === i || (hoveredIdx === null && i === peakIdx && d.count > 0);
              return (
                <span
                  key={d.name}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => setHoveredIdx((cur) => (cur === i ? null : i))}
                  className={`min-w-0 flex-1 break-words text-center text-[9.5px] leading-tight transition-colors cursor-pointer md:text-[10px] ${
                    isHighlighted ? "font-semibold text-primary" : "text-outline"
                  }`}
                  style={{ fontFamily: MONO }}
                  title={d.name}
                >
                  {d.name}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 逐年产出平滑面积曲线图（替代重复的柱图，更有刊物与仪器质感）
 */
export function AreaTrendChart({
  data,
  height = 178,
  unit = "张",
}: {
  data: EquipmentStat[];
  height?: number;
  unit?: string;
}) {
  const gradId = useId();
  const mounted = useMounted();
  const { isDark } = useTheme();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const ink = isDark ? "#f1f0ec" : "#141414";
  const dotBg = isDark ? "#18181b" : "#ffffff";

  if (data.length === 0) return null;
  if (data.length === 1) return <ColumnChart data={data} height={height} unit={unit} />;

  const max = Math.max(...data.map((d) => d.count), 1);
  const peakIdx = data.reduce((best, d, i) => (d.count > (data[best]?.count ?? -1) ? i : best), 0);
  const W = 440;
  const H = 148;
  const padX = 24;
  const padTop = 18;
  const padBottom = 10;
  const plotW = W - padX * 2;
  const plotH = H - padTop - padBottom;

  const pts = data.map((d, i) => {
    const x = padX + (plotW * i) / (data.length - 1);
    const y = padTop + plotH * (1 - d.count / max);
    return { x, y, ...d, index: i };
  });

  // 平滑三次贝塞尔（Catmull-Rom 转 Cubic Bezier，带防过冲钳位）
  const linePath = pts.reduce((acc, p, i) => {
    if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    const prev = pts[i - 1];
    const cx = (prev.x + p.x) / 2;
    return `${acc} C ${cx.toFixed(1)} ${prev.y.toFixed(1)}, ${cx.toFixed(1)} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }, "");

  const baselineY = padTop + plotH;
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`;

  const focusedIdx = hoveredIdx ?? peakIdx;
  const focused = pts[focusedIdx];

  return (
    <div className="flex flex-col">
      <div className="mb-2 flex h-5 items-center justify-between gap-2 text-[11px]" style={{ fontFamily: MONO }}>
        {focused && (
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: EMBER }} />
            <span className="font-medium text-primary">{focused.name}</span>
            <span className="text-outline">·</span>
            <span className="tabular-nums text-primary">{focused.count} {unit}</span>
          </div>
        )}
        <span className="text-[10px] uppercase tracking-wider text-outline/75">
          {hoveredIdx !== null ? "SELECTED" : "PEAK YEAR"}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full overflow-visible"
        style={{ height }}
        role="img"
        aria-label="逐年出片趋势图"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={ink} stopOpacity={isDark ? "0.24" : "0.18"} />
            <stop offset="100%" stopColor={ink} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* 参考横线 */}
        {[0, 0.33, 0.66, 1].map((frac, idx) => {
          const y = padTop + plotH * frac;
          return (
            <line
              key={idx}
              x1={padX}
              y1={y}
              x2={W - padX}
              y2={y}
              stroke="currentColor"
              strokeDasharray={idx === 3 ? undefined : "3 4"}
              className={idx === 3 ? "text-primary/15" : "text-primary/[0.08]"}
              strokeWidth={1}
            />
          );
        })}

        {/* 悬停垂线 */}
        {focused && (
          <line
            x1={focused.x}
            y1={padTop}
            x2={focused.x}
            y2={baselineY}
            stroke={EMBER}
            strokeOpacity={0.35}
            strokeDasharray="2 3"
            strokeWidth={1}
          />
        )}

        {/* 面积与主曲线 */}
        <path
          d={areaPath}
          fill={`url(#${gradId})`}
          style={{
            opacity: mounted ? 1 : 0,
            transition: "opacity 700ms ease-out",
          }}
        />
        <path
          d={linePath}
          fill="none"
          stroke={ink}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            opacity: mounted ? 1 : 0,
            transition: "opacity 500ms ease-out",
          }}
        />

        {/* 数据点与大面积悬停命中列 */}
        {pts.map((p) => {
          const active = p.index === focusedIdx;
          const hitW = plotW / data.length;
          return (
            <g
              key={p.name}
              className="cursor-default"
              onMouseEnter={() => setHoveredIdx(p.index)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <rect
                x={p.x - hitW / 2}
                y={0}
                width={hitW}
                height={H}
                fill="transparent"
              />
              {active && (
                <circle cx={p.x} cy={p.y} r={7} fill={EMBER} opacity={0.14} />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={active ? 3.8 : 2.6}
                fill={active ? EMBER : dotBg}
                stroke={active ? EMBER : ink}
                strokeWidth={1.6}
                className="transition-all duration-200"
              />
              <text
                x={p.x}
                y={Math.max(p.y - 10, 10)}
                textAnchor="middle"
                className={active ? "fill-primary font-semibold" : "fill-outline"}
                style={{ fontFamily: MONO, fontSize: 10 }}
              >
                {p.count}
              </text>
            </g>
          );
        })}
      </svg>

      {/* 年份横轴 */}
      <div className="mt-1 flex justify-between px-3">
        {pts.map((p) => (
          <span
            key={p.name}
            onMouseEnter={() => setHoveredIdx(p.index)}
            onMouseLeave={() => setHoveredIdx(null)}
            className={`text-[10px] tabular-nums transition-colors cursor-default ${
              p.index === focusedIdx ? "font-semibold text-primary" : "text-outline"
            }`}
            style={{ fontFamily: MONO }}
          >
            {p.name}
          </span>
        ))}
      </div>
    </div>
  );
}

/** 器材卡里的小趋势线：渐变面积 + 末月正圆高光点 */
export function Sparkline({ series }: { series: number[] }) {
  const gradId = useId();
  const max = Math.max(...series, 1);
  const step = series.length > 1 ? 100 / (series.length - 1) : 0;
  const coords = series.map((v, i) => ({
    x: i * step,
    y: 26 - (v / max) * 21,
  }));
  const points = coords.map((c) => `${c.x.toFixed(2)},${c.y.toFixed(2)}`).join(" ");
  const lastPt = coords[coords.length - 1];
  const last = series[series.length - 1] ?? 0;
  const total = series.reduce((sum, v) => sum + v, 0);

  return (
    <div
      className="flex items-center gap-3"
      title={`近 12 个月共出片 ${total} 张，最近一月 ${last} 张`}
    >
      <div className="relative h-7 flex-1">
        <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--theme-primary)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--theme-primary)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line x1="0" y1="28" x2="100" y2="28" stroke="currentColor" strokeWidth="0.6" vectorEffect="non-scaling-stroke" className="text-primary/10" />
          <polygon points={`0,28 ${points} 100,28`} fill={`url(#${gradId})`} />
          <polyline
            points={points}
            fill="none"
            strokeWidth="1.35"
            vectorEffect="non-scaling-stroke"
            className="stroke-primary"
            opacity="0.78"
          />
        </svg>
        {/* 用 HTML 正圆节点代替 SVG circle：preserveAspectRatio="none" 会把 SVG 圆横向拉扁 */}
        {lastPt && last > 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 h-1.5 w-1.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-tertiary"
            style={{ top: `${(lastPt.y / 30) * 100}%` }}
          />
        )}
      </div>
      <span className="text-metadata-sm shrink-0 tabular-nums text-outline" style={{ fontFamily: MONO }}>
        近一年 {total} 张
      </span>
    </div>
  );
}

export interface RankedBarItem {
  name: string;
  count: number;
  share?: number;
  href?: string;
}

/** 精密排行条：带序号、占比与点击反查图库联动 */
export function BarRows({ items, max }: { items: RankedBarItem[]; max?: number }) {
  const peak = max ?? Math.max(...items.map((i) => i.count), 1);
  const mounted = useMounted();
  const { isDark } = useTheme();

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const pct = (item.count / peak) * 100;
        const isTop = idx === 0;
        const inner = (
          <div className="group flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex min-w-0 items-baseline gap-2.5">
                <span
                  className={`w-5 shrink-0 text-[10px] tabular-nums ${isTop ? "font-semibold" : "text-outline"}`}
                  style={{ fontFamily: MONO, color: isTop ? EMBER : undefined }}
                >
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span
                  className="truncate text-[13px] font-medium text-primary transition-colors group-hover:text-tertiary"
                  title={item.name}
                >
                  {item.name}
                </span>
              </div>
              <div className="flex shrink-0 items-baseline gap-2 text-[11px] tabular-nums" style={{ fontFamily: MONO }}>
                <span className="text-primary">{item.count}</span>
                {item.share !== undefined && (
                  <span className="w-9 text-right text-outline">{item.share}%</span>
                )}
              </div>
            </div>
            <div className="ml-7 h-[4px] overflow-hidden rounded-full bg-primary/[0.06]">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: mounted ? `${Math.max(pct, 2)}%` : "0%",
                  background: isDark
                    ? isTop
                      ? `linear-gradient(90deg, #f1f0ec 0%, ${EMBER} 100%)`
                      : "linear-gradient(90deg, rgba(241,240,236,0.85) 0%, rgba(241,240,236,0.38) 100%)"
                    : isTop
                      ? `linear-gradient(90deg, #141414 0%, ${EMBER} 100%)`
                      : "linear-gradient(90deg, rgba(20,20,20,0.85) 0%, rgba(20,20,20,0.45) 100%)",
                }}
              />
            </div>
          </div>
        );

        return item.href ? (
          <Link key={`${item.name}-${idx}`} href={item.href} className="block rounded-lg py-0.5 transition-opacity hover:opacity-95">
            {inner}
          </Link>
        ) : (
          <div key={`${item.name}-${idx}`} className="py-0.5">
            {inner}
          </div>
        );
      })}
    </div>
  );
}

export function SectionTitle({
  index,
  children,
  aside,
}: {
  index?: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <div
      className="mb-6 flex items-baseline justify-between gap-4 border-b border-border-subtle pb-3"
      style={{ fontFamily: "var(--font-display)" }}
    >
      <div className="flex items-baseline gap-3">
        {index && (
          <span className="text-xs tracking-[0.18em] text-outline">{index}</span>
        )}
        <h2 className="text-xl tracking-[0.02em] text-primary md:text-2xl font-normal">
          {children}
        </h2>
      </div>
      {aside ? (
        <span className="shrink-0 text-xs tracking-[0.12em] text-outline">{aside}</span>
      ) : null}
    </div>
  );
}

export function BrandChip({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <Chip size="sm" variant="soft">
      <Chip.Label>{children}</Chip.Label>
    </Chip>
  );
}
