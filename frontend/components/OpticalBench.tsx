"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { OpticalSectionBlueprint } from "@/components/OpticalBlueprints";
import { OPTICAL_PRESETS, getOpticalPreset, solveOpticalLayout } from "@/lib/opticalEngine";

/**
 * 器材页极简交互光学结构台（OpticalBench）：
 * 支持一键切换 5 种真实物理光学架构，并实时拨动光圈 F 档收缩机械光阑与斯涅尔折射光束。
 */
export default function OpticalBench({
  defaultPresetId,
  className = "",
}: {
  defaultPresetId?: string;
  className?: string;
}) {
  const [presetId, setPresetId] = useState<string>(() => getOpticalPreset(defaultPresetId).id);
  const [fStopIndex, setFStopIndex] = useState<number>(0);
  const [showOffAxis, setShowOffAxis] = useState<boolean>(true);

  const preset = getOpticalPreset(presetId);
  const activeFNumber = preset.fStops[Math.min(fStopIndex, preset.fStops.length - 1)] ?? preset.minFNumber;

  const summary = useMemo(
    () =>
      solveOpticalLayout(preset, {
        fNumber: activeFNumber,
        includeOffAxis: showOffAxis,
      }),
    [preset, activeFNumber, showOffAxis],
  );

  const handleSelectPreset = (id: string) => {
    setPresetId(id);
    setFStopIndex(0);
  };

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {/* 顶栏：镜头结构切换胶囊 + 多视场光路开关 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="切换光学结构"
          className="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-border-subtle/90 bg-surface/90 p-0.5"
          style={{ scrollbarWidth: "none" }}
        >
          {OPTICAL_PRESETS.map((item) => {
            const active = item.id === preset.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectPreset(item.id)}
                className={`relative shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-mono tracking-[0.04em] transition-colors cursor-pointer ${
                  active ? "text-white" : "text-on-surface-variant hover:text-primary"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="optical-bench-preset"
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-full bg-primary"
                  />
                )}
                <span className="relative z-10">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowOffAxis((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-mono tracking-[0.06em] transition-colors cursor-pointer ${
            showOffAxis
              ? "border-[#d3542e]/35 bg-[#d3542e]/[0.07] text-[#b33c1b]"
              : "border-border-subtle bg-surface/80 text-on-surface-variant hover:text-primary"
          }`}
          title="切换离轴斜光线追迹"
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: showOffAxis ? "#d3542e" : "currentColor", opacity: showOffAxis ? 1 : 0.35 }}
          />
          <span>{showOffAxis ? "多视场" : "轴上"}</span>
        </button>
      </div>

      {/* 实时物理光学剖面图纸 */}
      <div className="relative overflow-hidden rounded-xl border border-border-subtle/70 bg-surface/65 px-2 py-2.5">
        <OpticalSectionBlueprint
          presetId={preset.id}
          fNumber={activeFNumber}
          showOffAxis={showOffAxis}
          accentRays
          className="h-auto w-full text-primary/78"
        />
      </div>

      {/* 底栏：光圈收缩档位拨盘 + 精简光学参数铭牌 */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-outline">IRIS</span>
          <div className="inline-flex items-center gap-0.5 rounded-full border border-border-subtle/90 bg-surface/90 p-0.5">
            {preset.fStops.map((stop, idx) => {
              const active = stop === activeFNumber;
              return (
                <button
                  key={stop}
                  type="button"
                  onClick={() => setFStopIndex(idx)}
                  className={`relative rounded-full px-2 py-0.5 text-[10px] font-mono tabular-nums transition-colors cursor-pointer ${
                    active ? "text-white" : "text-on-surface-variant hover:text-primary"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="optical-bench-iris"
                      transition={{ type: "spring", stiffness: 500, damping: 36 }}
                      className="absolute inset-0 rounded-full bg-primary"
                    />
                  )}
                  <span className="relative z-10">f/{stop}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] font-mono uppercase tracking-[0.06em] text-outline tabular-nums">
          <span className="text-primary/80">{preset.label}</span>
          <span>
            {summary.elementCount}E/{summary.groupCount}G
          </span>
          {summary.edCount > 0 && <span>{summary.edCount} ED</span>}
          {summary.asphCount > 0 && <span>{summary.asphCount} ASPH</span>}
        </div>
      </div>
    </div>
  );
}
