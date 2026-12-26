"use client";

import { useEffect, useState } from "react";
import { Button, Card, Input, Label, Skeleton, Slider, Switch, TextField, toast } from "@heroui/react";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/api-server";
import { getToken } from "@/lib/api";
import {
  EQUIPMENT_BLUEPRINT_CATALOG,
  EquipmentCardBlueprint,
  normalizeEquipmentBlueprintId,
  parseBlueprintOpacity,
} from "@/components/HomeIndexBlueprints";
import { OpticalSectionBlueprint } from "@/components/OpticalBlueprints";
import { OPTICAL_PRESETS, getOpticalPreset } from "@/lib/opticalEngine";

/**
 * 后台「器材 → 蓝图设置」面板：
 * 统一集中管理与器材相关的全部工程蓝图配置：
 * 1. 器材页顶部交互光学结构台（开关 + 默认镜头光学处方）
 * 2. 照片详情页镜头 CAD 蓝图展示栏开关
 * 3. 首页「器材」索引卡片的 45 款 CAD 蓝图选择、铭文定制与线条浓度
 */
export default function GearBlueprintSettings() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [category, setCategory] = useState<"all" | "lens" | "camera" | "optical">("all");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/settings", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as SiteSettings;
        if (active) setSettings({ ...DEFAULT_SETTINGS, ...data });
      } catch {
        if (active) {
          toast.danger("蓝图设置读取失败");
          setSettings({ ...DEFAULT_SETTINGS });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const patch = (partial: Partial<SiteSettings>) => {
    setSettings((prev) => (prev ? { ...prev, ...partial } : prev));
    setDirty(true);
  };

  async function save() {
    if (!settings) return;
    setSaving(true);
    try {
      const payload = {
        show_optical_bench: settings.show_optical_bench,
        optical_bench_default_preset: settings.optical_bench_default_preset,
        optical_bench_multifield: settings.optical_bench_multifield,
        show_photo_lens_blueprint: settings.show_photo_lens_blueprint,
        home_equipment_blueprint: settings.home_equipment_blueprint,
        home_equipment_blueprint_brand: settings.home_equipment_blueprint_brand,
        home_equipment_blueprint_focal: settings.home_equipment_blueprint_focal,
        home_equipment_blueprint_aperture: settings.home_equipment_blueprint_aperture,
        home_blueprint_opacity: settings.home_blueprint_opacity,
      };
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated = (await res.json()) as SiteSettings;
      setSettings({ ...DEFAULT_SETTINGS, ...updated });
      setDirty(false);
      toast.success("蓝图设置已保存");
    } catch {
      toast.danger("保存失败");
    } finally {
      setSaving(false);
    }
  }

  if (!settings) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const showBench = settings.show_optical_bench !== "false";
  const showMultifield = settings.optical_bench_multifield !== "false";
  const showPhotoBp = settings.show_photo_lens_blueprint !== "false";
  const benchPreset = getOpticalPreset(settings.optical_bench_default_preset);
  const eqId = normalizeEquipmentBlueprintId(settings.home_equipment_blueprint);
  const eqMeta = EQUIPMENT_BLUEPRINT_CATALOG.find((item) => item.id === eqId) || EQUIPMENT_BLUEPRINT_CATALOG[0];
  const bpOpacity = parseBlueprintOpacity(settings.home_blueprint_opacity);

  const filteredCatalog =
    category === "all"
      ? EQUIPMENT_BLUEPRINT_CATALOG
      : EQUIPMENT_BLUEPRINT_CATALOG.filter((item) => item.category === category);

  return (
    <div className="space-y-6">
      {/* 1. 器材页交互光学结构台 & 照片详情页蓝图开关 */}
      <Card className="rounded-2xl border border-border-subtle bg-surface p-5 sm:p-6 shadow-none space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle/70 pb-3.5">
          <div>
            <h3 className="text-base font-medium text-primary">器材页与详情页蓝图</h3>
            <p className="mt-0.5 text-xs text-outline">
              器材卡片默认优先展示实拍封面，未上传封面时自动展示对应的真实比例 CAD 工程蓝图
            </p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onPress={() =>
              patch({
                show_optical_bench: DEFAULT_SETTINGS.show_optical_bench,
                optical_bench_default_preset: DEFAULT_SETTINGS.optical_bench_default_preset,
                optical_bench_multifield: DEFAULT_SETTINGS.optical_bench_multifield,
                show_photo_lens_blueprint: DEFAULT_SETTINGS.show_photo_lens_blueprint,
              })
            }
          >
            恢复默认
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-border-subtle bg-surface-container-low/40 px-4 py-3">
            <div>
              <div className="text-sm font-medium text-primary">器材页顶部光学蓝图带</div>
              <div className="mt-0.5 text-xs text-outline">交互光具座与主力镜头三联 CAD 图纸</div>
            </div>
            <Switch
              isSelected={showBench}
              onChange={(checked) => patch({ show_optical_bench: checked ? "true" : "false" })}
              aria-label="器材页顶部光学蓝图带"
            >
              <Switch.Control>
                <Switch.Thumb />
              </Switch.Control>
            </Switch>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border-subtle bg-surface-container-low/40 px-4 py-3">
            <div>
              <div className="text-sm font-medium text-primary">照片详情页镜头蓝图</div>
              <div className="mt-0.5 text-xs text-outline">在 EXIF 参数区旁独立展示实拍镜头线稿</div>
            </div>
            <Switch
              isSelected={showPhotoBp}
              onChange={(checked) => patch({ show_photo_lens_blueprint: checked ? "true" : "false" })}
              aria-label="照片详情页镜头蓝图"
            >
              <Switch.Control>
                <Switch.Thumb />
              </Switch.Control>
            </Switch>
          </div>
        </div>

        {showBench && (
          <div className="space-y-3 rounded-xl border border-border-subtle bg-surface-paper p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-primary">光具座默认光学架构</span>
              <div className="flex items-center gap-3">
                <span className="text-xs text-outline">多视场光路</span>
                <Switch
                  isSelected={showMultifield}
                  onChange={(checked) => patch({ optical_bench_multifield: checked ? "true" : "false" })}
                  aria-label="多视场离轴光路"
                >
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                </Switch>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {OPTICAL_PRESETS.map((item) => {
                const active = item.id === benchPreset.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => patch({ optical_bench_default_preset: item.id })}
                    className={`rounded-full border px-3 py-1 text-xs font-mono transition-colors cursor-pointer ${
                      active
                        ? "border-primary bg-primary text-on-primary"
                        : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="overflow-hidden rounded-xl border border-border-subtle/70 bg-surface/85 px-2 py-2">
              <OpticalSectionBlueprint
                presetId={benchPreset.id}
                showOffAxis={showMultifield}
                accentRays
                className="mx-auto h-auto w-full max-w-[560px] text-primary/78"
              />
            </div>
          </div>
        )}
      </Card>

      {/* 2. 首页「器材」索引卡片 CAD 蓝图选择与铭文定制 */}
      <Card className="rounded-2xl border border-border-subtle bg-surface p-5 sm:p-6 shadow-none space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle/70 pb-3.5">
          <div>
            <h3 className="text-base font-medium text-primary">首页器材卡片 · CAD 蓝图与铭文</h3>
            <p className="mt-0.5 text-xs text-outline">
              内置 {EQUIPMENT_BLUEPRINT_CATALOG.length - 1} 款镜头、相机机身、影像手机与光学图谱蓝图，实时作用于首页 02 Index 器材卡
            </p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onPress={() =>
              patch({
                home_equipment_blueprint: DEFAULT_SETTINGS.home_equipment_blueprint,
                home_equipment_blueprint_brand: DEFAULT_SETTINGS.home_equipment_blueprint_brand,
                home_equipment_blueprint_focal: DEFAULT_SETTINGS.home_equipment_blueprint_focal,
                home_equipment_blueprint_aperture: DEFAULT_SETTINGS.home_equipment_blueprint_aperture,
                home_blueprint_opacity: DEFAULT_SETTINGS.home_blueprint_opacity,
              })
            }
          >
            重置
          </Button>
        </div>

        {/* 实时卡片预览 */}
        <div className="rounded-xl border border-border-subtle bg-surface-paper p-4">
          <div className="mb-2.5 flex items-center justify-between text-[11px] font-mono text-outline">
            <span>LIVE PREVIEW · HOME EQUIPMENT CARD</span>
            <span>{eqMeta.name}</span>
          </div>
          <div className="group relative mx-auto flex min-h-[205px] max-w-md flex-col justify-between overflow-hidden rounded-2xl border border-border-subtle bg-surface p-5">
            <EquipmentCardBlueprint
              blueprintId={eqId}
              brand={settings.home_equipment_blueprint_brand}
              focal={settings.home_equipment_blueprint_focal}
              aperture={settings.home_equipment_blueprint_aperture}
              opacity={bpOpacity}
              compact
            />
            <div className="relative z-10">
              <div
                className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-outline"
                style={{ fontFamily: "var(--font-display)" }}
              >
                <span>Equipment</span>
                <span className="material-symbols-outlined text-[14px]">east</span>
              </div>
              <div
                className="mt-3 text-3xl font-normal tabular-nums text-primary"
                style={{ fontFamily: "var(--font-display)" }}
              >
                37
              </div>
            </div>
            <ul className="relative z-10 mt-6 space-y-0.5 text-[11px] font-mono text-on-surface-variant">
              <li>ILCE-7CM2</li>
              <li>X-E4</li>
              <li>Xiaomi 15</li>
            </ul>
          </div>
        </div>

        {/* 分类筛选 + 蓝图矩阵 */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1 rounded-full border border-border-subtle bg-surface-container-low/50 p-0.5 w-fit">
            {(
              [
                { id: "all", label: `全部 (${EQUIPMENT_BLUEPRINT_CATALOG.length})` },
                { id: "lens", label: `镜头 (${EQUIPMENT_BLUEPRINT_CATALOG.filter((i) => i.category === "lens").length})` },
                { id: "camera", label: `机身/手机 (${EQUIPMENT_BLUEPRINT_CATALOG.filter((i) => i.category === "camera").length})` },
                { id: "optical", label: "光学/隐藏" },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] transition-colors cursor-pointer ${
                  category === cat.id
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-primary"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid max-h-[280px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-4">
            {filteredCatalog.map((item) => {
              const active = eqId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => patch({ home_equipment_blueprint: item.id })}
                  className={`rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                    active
                      ? "border-primary bg-primary text-on-primary shadow-sm"
                      : "border-border-subtle bg-surface text-primary hover:border-primary/40"
                  }`}
                >
                  <div className="truncate font-mono text-xs font-medium">{item.name}</div>
                  <div className={`mt-0.5 truncate font-mono text-[10.5px] ${active ? "text-on-primary/75" : "text-outline"}`}>
                    {item.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 铭文与线条浓度 */}
        {(eqMeta.engraving.brand || eqMeta.engraving.focal || eqMeta.engraving.aperture) && (
          <div className="grid grid-cols-1 gap-3 border-t border-border-subtle/70 pt-4 sm:grid-cols-3">
            {eqMeta.engraving.brand && (
              <TextField
                value={settings.home_equipment_blueprint_brand}
                onChange={(v) => patch({ home_equipment_blueprint_brand: v })}
              >
                <Label>{eqMeta.category === "camera" || eqId === "camera_body" ? "机身型号铭文" : "镜筒品牌铭文"}</Label>
                <Input placeholder="DZOFILM" className="font-mono text-xs uppercase" />
              </TextField>
            )}
            {eqMeta.engraving.focal && (
              <TextField
                value={settings.home_equipment_blueprint_focal}
                onChange={(v) => patch({ home_equipment_blueprint_focal: v })}
              >
                <Label>焦段铭文</Label>
                <Input placeholder="45" className="font-mono text-xs" />
              </TextField>
            )}
            {eqMeta.engraving.aperture && (
              <TextField
                value={settings.home_equipment_blueprint_aperture}
                onChange={(v) => patch({ home_equipment_blueprint_aperture: v })}
              >
                <Label>光圈 / T 档铭文</Label>
                <Input placeholder="T2.1" className="font-mono text-xs" />
              </TextField>
            )}
          </div>
        )}

        <div className="rounded-xl border border-border-subtle bg-surface-container-low/40 p-4">
          <Slider
            minValue={0.06}
            maxValue={0.35}
            step={0.01}
            value={bpOpacity}
            onChange={(val) => {
              const num = Array.isArray(val) ? val[0] : val;
              patch({ home_blueprint_opacity: Number(num).toFixed(2) });
            }}
          >
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <Label className="text-on-surface-variant">首页索引蓝图线条浓度（与足迹卡共享）</Label>
              <span className="font-mono text-primary tabular-nums">{Math.round(bpOpacity * 100)}%</span>
            </div>
            <Slider.Track>
              <Slider.Fill />
              <Slider.Thumb />
            </Slider.Track>
          </Slider>
        </div>
      </Card>

      {/* 底部保存条 */}
      <div className="flex items-center justify-end gap-3 pt-1">
        {dirty && <span className="text-xs text-outline">有未保存的蓝图修改</span>}
        <Button isPending={saving} isDisabled={saving || !dirty} onPress={save}>
          {saving ? "保存中..." : "保存蓝图设置"}
        </Button>
      </div>
    </div>
  );
}
