"use client";

import { type ChangeEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Modal,
  Skeleton,
  TextArea,
  TextField,
  toast,
  useOverlayState,
} from "@heroui/react";
import { DetectedGear, GearItem, getGearFullImageUrl, getGearImageUrl, getToken } from "@/lib/api";
import { CameraBlueprint } from "@/components/CameraBlueprints";
import { LensBlueprint } from "@/components/LensBlueprints";
import GearBlueprintSettings from "@/components/admin/GearBlueprintSettings";

const MONO = "'JetBrains Mono', 'Noto Serif SC', monospace";

type KindFilter = "all" | "camera" | "lens" | "no_image";
type ViewMode = "grid" | "list";

interface Draft {
  id?: number;
  kind: "camera" | "lens";
  brand: string;
  model: string;
  label: string;
  focal_range: string;
  max_aperture: string;
  note: string;
}

const blankDraft = (kind: Draft["kind"] = "camera"): Draft => ({
  kind,
  brand: "",
  model: "",
  label: "",
  focal_range: "",
  max_aperture: "",
  note: "",
});

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <TextField className="w-full" value={value} onChange={onChange}>
      <Label className="text-label-caps text-outline">{label}</Label>
      <Input placeholder={placeholder} />
    </TextField>
  );
}

async function errorDetail(res: Response) {
  const body = await res.json().catch(() => null);
  return body?.detail || `HTTP ${res.status}`;
}

function gearDisplayName(gear: GearItem): string {
  if (gear.label?.trim()) return gear.label.trim();
  const brand = gear.brand?.trim() || "";
  const model = gear.model?.trim() || "";
  if (brand && model.toLowerCase().startsWith(brand.toLowerCase())) return model;
  return [brand, model].filter(Boolean).join(" ") || "未命名器材";
}

export default function GearPanel() {
  const [subTab, setSubTab] = useState<"library" | "blueprints">("library");
  const [gears, setGears] = useState<GearItem[] | null>(null);
  const [detected, setDetected] = useState<DetectedGear[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [importingAll, setImportingAll] = useState(false);
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [query, setQuery] = useState("");
  const modalState = useOverlayState();
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadTarget = useRef<number | null>(null);

  const headers = () => ({ Authorization: `Bearer ${getToken()}` });
  const jsonHeaders = () => ({ ...headers(), "Content-Type": "application/json" });

  const load = useCallback(async () => {
    try {
      const [g, d] = await Promise.all([
        fetch(`/api/gear`, { cache: "no-store" }),
        fetch(`/api/gear/detected`, { headers: { Authorization: `Bearer ${getToken()}` }, cache: "no-store" }),
      ]);
      if (!g.ok) toast.danger(`器材列表读取失败（HTTP ${g.status}）`);
      setGears(g.ok ? await g.json() : []);
      setDetected(d.ok ? await d.json() : []);
    } catch {
      toast.danger("器材列表读取失败");
      setGears([]);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, [load]);

  async function saveDraft() {
    if (!draft) return;
    const body = {
      kind: draft.kind,
      brand: draft.brand,
      model: draft.model,
      label: draft.label,
      focal_range: draft.focal_range,
      max_aperture: draft.max_aperture,
      note: draft.note,
    };
    setSaving(true);
    try {
      const res = await fetch(draft.id ? `/api/gear/${draft.id}` : `/api/gear`, {
        method: draft.id ? "PATCH" : "POST",
        headers: jsonHeaders(),
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        toast.danger(await errorDetail(res));
        return;
      }
      const saved = (await res.json()) as GearItem;
      toast.success(draft.id ? "已保存" : `${saved.model} 已登记`);
      setDraft(null);
      modalState.close();
      load();
    } catch {
      toast.danger("保存失败");
    } finally {
      setSaving(false);
    }
  }

  async function removeGear(gear: GearItem) {
    if (!window.confirm(`删除「${gearDisplayName(gear)}」？照片不受影响。`)) return;
    const res = await fetch(`/api/gear/${gear.id}`, { method: "DELETE", headers: headers() });
    if (res.ok) toast.success("已删除");
    else toast.danger(await errorDetail(res));
    load();
  }

  function pickImage(id: number) {
    uploadTarget.current = id;
    fileRef.current?.click();
  }

  async function onFilePicked(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const id = uploadTarget.current;
    e.target.value = "";
    if (!file || id === null) return;
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`/api/gear/${id}/image`, { method: "POST", headers: headers(), body: form });
    if (res.ok) toast.success("封面已更新");
    else toast.danger(await errorDetail(res));
    load();
  }

  async function removeImage(gear: GearItem) {
    const res = await fetch(`/api/gear/${gear.id}/image`, { method: "DELETE", headers: headers() });
    if (res.ok) toast.success("封面已移除");
    else toast.danger(await errorDetail(res));
    load();
  }

  async function importDetected(item: DetectedGear) {
    const res = await fetch(`/api/gear`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({
        kind: item.kind,
        model: item.model,
        brand: item.suggested_brand,
        focal_range: item.suggested_focal_range,
        max_aperture: item.suggested_max_aperture,
      }),
    });
    if (res.ok) toast.success(`${item.model} 已登记`);
    else toast.danger(await errorDetail(res));
    load();
  }

  async function importAllDetected() {
    if (pending.length === 0 || importingAll) return;
    setImportingAll(true);
    let ok = 0;
    try {
      for (const item of pending) {
        const res = await fetch(`/api/gear`, {
          method: "POST",
          headers: jsonHeaders(),
          body: JSON.stringify({
            kind: item.kind,
            model: item.model,
            brand: item.suggested_brand,
            focal_range: item.suggested_focal_range,
            max_aperture: item.suggested_max_aperture,
          }),
        });
        if (res.ok) ok += 1;
      }
      toast.success(`已登记 ${ok} 项器材`);
      await load();
    } finally {
      setImportingAll(false);
    }
  }

  function openEditor(gear?: GearItem) {
    setDraft(gear ? { ...gear } : blankDraft(kindFilter === "lens" ? "lens" : "camera"));
    modalState.open();
  }

  const pending = detected.filter((d) => !d.known);
  const allGears = gears ?? [];
  const totalCameras = allGears.filter((g) => g.kind === "camera").length;
  const totalLenses = allGears.filter((g) => g.kind === "lens").length;
  const totalNoImage = allGears.filter((g) => !g.has_image).length;

  const q = query.trim().toLowerCase();
  const filteredGears = allGears.filter((g) => {
    if (kindFilter === "camera" && g.kind !== "camera") return false;
    if (kindFilter === "lens" && g.kind !== "lens") return false;
    if (kindFilter === "no_image" && g.has_image) return false;
    if (!q) return true;
    const hay = `${g.brand} ${g.model} ${g.label} ${g.focal_range} ${g.max_aperture} ${g.note}`.toLowerCase();
    return hay.includes(q);
  });

  const cams = filteredGears.filter((g) => g.kind === "camera");
  const lens = filteredGears.filter((g) => g.kind === "lens");
  const groups: { key: "camera" | "lens"; title: string; items: GearItem[] }[] = [];
  if (kindFilter === "camera" || (kindFilter !== "lens" && (cams.length > 0 || (allGears.length === 0 && !query)))) {
    groups.push({ key: "camera", title: "机身", items: cams });
  }
  if (kindFilter === "lens" || (kindFilter !== "camera" && (lens.length > 0 || (allGears.length === 0 && !query)))) {
    groups.push({ key: "lens", title: "镜头", items: lens });
  }

  function renderCoverVisual(gear: GearItem, padClass: string) {
    if (gear.has_image) {
      return (
        <img
          src={`${getGearImageUrl(gear.id)}?v=${encodeURIComponent(gear.updated_at)}`}
          alt={gearDisplayName(gear)}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      );
    }
    return (
      <div className={`flex h-full w-full items-center justify-center bg-surface-canvas text-primary/65 ${padClass}`}>
        {gear.kind === "camera" ? (
          <CameraBlueprint
            brand={gear.brand}
            model={gear.model}
            label={gear.label}
            showDimensions={false}
            className="h-full w-full max-w-[200px]"
          />
        ) : (
          <LensBlueprint
            brand={gear.brand}
            model={gear.model}
            focal={gear.focal_range}
            aperture={gear.max_aperture}
            showDimensions={false}
            className="h-full w-full"
          />
        )}
      </div>
    );
  }

  function renderGridCard(gear: GearItem) {
    const title = gearDisplayName(gear);
    const specs = [gear.focal_range, gear.max_aperture].filter(Boolean).join(" · ");

    return (
      <Card
        key={gear.id}
        className="group flex flex-col gap-0 overflow-hidden rounded-2xl border border-border-subtle bg-surface p-0 shadow-none transition-colors hover:border-primary/35"
      >
        {/* 封面视觉区 */}
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border-subtle/70 bg-surface-canvas">
          {gear.has_full_image ? (
            <a
              href={getGearFullImageUrl(gear.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="block h-full w-full"
              title="查看原图"
            >
              {renderCoverVisual(gear, "p-3")}
            </a>
          ) : (
            renderCoverVisual(gear, "p-3")
          )}

          {/* 左上品牌与图源微标 */}
          <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5">
            {gear.brand && (
              <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-md">
                {gear.brand}
              </span>
            )}
            {!gear.has_image && (
              <span className="rounded-full border border-border-subtle bg-surface/85 px-2 py-0.5 font-mono text-[9.5px] text-outline backdrop-blur-sm">
                CAD
              </span>
            )}
          </div>
        </div>

        {/* 信息与操作区 */}
        <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
          <div className="min-w-0">
            <div
              className="truncate text-[14.5px] font-medium text-primary"
              style={{ fontFamily: "var(--font-display)" }}
              title={title}
            >
              {title}
            </div>
            <div
              className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-outline"
              style={{ fontFamily: MONO }}
            >
              <span className="truncate" title={gear.model}>
                {gear.model}
              </span>
              {specs && (
                <>
                  <span className="opacity-40">·</span>
                  <span className="shrink-0 text-on-surface-variant">{specs}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border-subtle/60 pt-2.5">
            <button
              type="button"
              onClick={() => pickImage(gear.id)}
              className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface-container-low/70 px-2.5 py-1 text-[11px] text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-[14px]">publish</span>
              <span>{gear.has_image ? "换封面" : "传封面"}</span>
            </button>

            <div className="flex items-center gap-0.5">
              {gear.has_image && (
                <Button isIconOnly size="sm" variant="ghost" aria-label="移除封面" onPress={() => removeImage(gear)}>
                  <span className="material-symbols-outlined text-[17px]">image_not_supported</span>
                </Button>
              )}
              <Button isIconOnly size="sm" variant="ghost" aria-label="编辑" onPress={() => openEditor(gear)}>
                <span className="material-symbols-outlined text-[17px]">edit</span>
              </Button>
              <Button isIconOnly size="sm" variant="ghost" aria-label="删除" onPress={() => removeGear(gear)}>
                <span className="material-symbols-outlined text-[17px]">delete</span>
              </Button>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  function renderListRow(gear: GearItem) {
    const title = gearDisplayName(gear);
    const specs = [gear.focal_range, gear.max_aperture].filter(Boolean).join(" · ");

    return (
      <Card
        key={gear.id}
        className="group flex-row items-center gap-3 rounded-xl border border-border-subtle bg-surface p-2.5 shadow-none transition-colors hover:border-primary/35"
      >
        <div className="relative h-13 w-[74px] shrink-0 overflow-hidden rounded-lg border border-border-subtle/70 bg-surface-canvas">
          {gear.has_full_image ? (
            <a
              href={getGearFullImageUrl(gear.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="block h-full w-full"
              title="查看原图"
              aria-label={`${title} 原图`}
            >
              {renderCoverVisual(gear, "p-1")}
            </a>
          ) : (
            renderCoverVisual(gear, "p-1")
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="truncate text-[13.5px] font-medium text-primary"
              style={{ fontFamily: "var(--font-display)" }}
              title={title}
            >
              {title}
            </span>
            {gear.brand && (
              <span className="hidden sm:inline-block shrink-0 rounded-full border border-border-subtle bg-surface-container-low px-1.5 py-0.5 text-[10px] leading-none text-outline">
                {gear.brand}
              </span>
            )}
          </div>
          <div
            className="mt-0.5 truncate text-[11px] text-outline"
            style={{ fontFamily: MONO }}
            title={gear.model}
          >
            {gear.model}
            {specs ? ` · ${specs}` : ""}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <Button isIconOnly size="sm" variant="ghost" aria-label="上传封面" onPress={() => pickImage(gear.id)}>
            <span className="material-symbols-outlined text-[17px]">publish</span>
          </Button>
          {gear.has_image && (
            <Button isIconOnly size="sm" variant="ghost" aria-label="移除封面" onPress={() => removeImage(gear)}>
              <span className="material-symbols-outlined text-[17px]">image_not_supported</span>
            </Button>
          )}
          <Button isIconOnly size="sm" variant="ghost" aria-label="编辑" onPress={() => openEditor(gear)}>
            <span className="material-symbols-outlined text-[17px]">edit</span>
          </Button>
          <Button isIconOnly size="sm" variant="ghost" aria-label="删除" onPress={() => removeGear(gear)}>
            <span className="material-symbols-outlined text-[17px]">delete</span>
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={onFilePicked} className="hidden" />

      {/* 顶部标题与子页签 */}
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-headline-lg text-primary">器材</h2>
          <div className="inline-flex items-center rounded-full border border-border-subtle bg-surface p-0.5">
            {(
              [
                { id: "library", label: "器材库", icon: "photo_camera" },
                { id: "blueprints", label: "蓝图设置", icon: "architecture" },
              ] as const
            ).map((tab) => {
              const active = subTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition-colors cursor-pointer ${
                    active ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-primary"
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        {subTab === "library" && (
          <Button onPress={() => openEditor()}>
            <span className="material-symbols-outlined text-[16px]">add</span>
            新增器材
          </Button>
        )}
      </div>

      {subTab === "blueprints" ? (
        <GearBlueprintSettings />
      ) : gears === null ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-52 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* 筛选 + 搜索 + 视图切换工具栏 */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface p-2.5">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: "all", label: "全部", count: allGears.length },
                  { id: "camera", label: "机身", count: totalCameras },
                  { id: "lens", label: "镜头", count: totalLenses },
                  ...(totalNoImage > 0 ? [{ id: "no_image" as const, label: "缺封面", count: totalNoImage }] : []),
                ] as const
              ).map((item) => {
                const active = kindFilter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setKindFilter(item.id)}
                    className={`inline-flex items-baseline gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                      active
                        ? "bg-primary text-on-primary"
                        : "text-on-surface-variant hover:bg-primary/[0.06] hover:text-primary"
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`font-mono text-[10.5px] tabular-nums ${
                        active ? "text-on-primary/75" : "text-outline"
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <div className="relative flex-1 sm:w-56">
                <span
                  aria-hidden
                  className="material-symbols-outlined pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[16px] text-outline"
                >
                  search
                </span>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜索品牌 / 型号…"
                  aria-label="搜索器材"
                  className="h-8 w-full rounded-full border border-border-subtle bg-surface-container-low/70 pl-8 pr-7 text-xs text-primary outline-none transition-colors placeholder:text-outline/70 focus:border-primary/45 focus:bg-surface"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="清空搜索"
                    className="absolute right-2 top-1/2 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full text-outline hover:text-primary cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[13px]">close</span>
                  </button>
                )}
              </div>

              <div
                role="group"
                aria-label="视图切换"
                className="inline-flex shrink-0 items-center rounded-full border border-border-subtle bg-surface-container-low/70 p-0.5"
              >
                {(
                  [
                    { id: "grid", icon: "grid_view", label: "卡片视图" },
                    { id: "list", icon: "view_list", label: "列表视图" },
                  ] as const
                ).map((v) => {
                  const active = viewMode === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setViewMode(v.id)}
                      aria-label={v.label}
                      aria-pressed={active}
                      className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${
                        active ? "bg-primary text-on-primary" : "text-outline hover:text-primary"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">{v.icon}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 待登记 EXIF 器材提示 */}
          {pending.length > 0 && (
            <section className="rounded-2xl border border-border-subtle bg-surface p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-outline">
                  待登记 · {pending.length}
                </h3>
                {pending.length > 1 && (
                  <Button size="sm" variant="secondary" isPending={importingAll} onPress={importAllDetected}>
                    全部登记
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {pending.map((d) => (
                  <div
                    key={`${d.kind}-${d.model}`}
                    className="flex items-center justify-between gap-2.5 rounded-xl border border-border-subtle/80 bg-surface-container-low/50 px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-primary" title={d.model}>
                        {d.suggested_brand ? `${d.suggested_brand} ` : ""}
                        {d.model}
                      </div>
                      <div className="mt-0.5 truncate font-mono text-[10.5px] text-outline">
                        {d.photos} 张 · {d.kind === "camera" ? "机身" : "镜头"}
                        {d.suggested_focal_range ? ` · ${d.suggested_focal_range} ${d.suggested_max_aperture}` : ""}
                      </div>
                    </div>
                    <Button size="sm" variant="outline" onPress={() => importDetected(d)}>
                      登记
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 器材分组内容 */}
          {filteredGears.length === 0 && (query || kindFilter !== "all") ? (
            <EmptyState className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface py-14 text-on-surface-variant">
              <span className="material-symbols-outlined mb-2 text-4xl text-outline">search_off</span>
              <p className="text-sm text-outline">没有匹配的器材</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setKindFilter("all");
                }}
                className="mt-3 rounded-full border border-border-subtle px-3.5 py-1 text-xs text-primary hover:border-primary/45 cursor-pointer"
              >
                清除筛选
              </button>
            </EmptyState>
          ) : (
            <div className="space-y-7">
              {groups.map((group) => (
                <section key={group.key}>
                  <div className="mb-3 flex items-baseline justify-between border-b border-border-subtle/70 pb-2">
                    <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-outline">
                      {group.title} · {group.items.length}
                    </h3>
                  </div>
                  {group.items.length === 0 ? (
                    <EmptyState className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface py-12 text-on-surface-variant">
                      <span className="material-symbols-outlined mb-2 text-4xl text-outline">
                        {group.key === "camera" ? "photo_camera" : "center_focus_strong"}
                      </span>
                      <p className="text-sm text-outline">暂无{group.title}</p>
                    </EmptyState>
                  ) : viewMode === "grid" ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {group.items.map(renderGridCard)}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 xl:grid-cols-2">
                      {group.items.map(renderListRow)}
                    </div>
                  )}
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {draft && (
        <Modal.Backdrop isOpen={modalState.isOpen} onOpenChange={modalState.setOpen} variant="blur">
          <Modal.Container scroll="inside">
            <Modal.Dialog className="sm:max-w-lg">
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>{draft.id ? "编辑器材" : "新增器材"}</Modal.Heading>
              </Modal.Header>
              <Modal.Body className="space-y-4">
                <div className="flex gap-2">
                  {(["camera", "lens"] as const).map((kind) => (
                    <Button
                      key={kind}
                      size="sm"
                      variant={draft.kind === kind ? "primary" : "outline"}
                      onPress={() => setDraft({ ...draft, kind })}
                    >
                      {kind === "camera" ? "机身" : "镜头"}
                    </Button>
                  ))}
                </div>
                <Field label="品牌" value={draft.brand} onChange={(v) => setDraft({ ...draft, brand: v })} placeholder="Sony / Sigma / Fujifilm" />
                <Field
                  label="型号（EXIF 原样）*"
                  value={draft.model}
                  onChange={(v) => setDraft({ ...draft, model: v })}
                  placeholder="ILCE-7CM2"
                />
                <Field label="展示名" value={draft.label} onChange={(v) => setDraft({ ...draft, label: v })} placeholder="留空则用「品牌 型号」" />
                {draft.kind === "lens" && (
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="焦段" value={draft.focal_range} onChange={(v) => setDraft({ ...draft, focal_range: v })} placeholder="28-70mm" />
                    <Field label="最大光圈" value={draft.max_aperture} onChange={(v) => setDraft({ ...draft, max_aperture: v })} placeholder="F2.8" />
                  </div>
                )}
                <TextField className="w-full" value={draft.note} onChange={(v) => setDraft({ ...draft, note: v })}>
                  <Label className="text-label-caps text-outline">备注</Label>
                  <TextArea rows={3} placeholder="手感、搭配或备忘" />
                </TextField>
              </Modal.Body>
              <Modal.Footer>
                <Button
                  variant="secondary"
                  onPress={() => {
                    setDraft(null);
                    modalState.close();
                  }}
                >
                  取消
                </Button>
                <Button isDisabled={saving || !draft.model.trim()} isPending={saving} onPress={saveDraft}>
                  {saving ? "保存中..." : "保存"}
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      )}
    </div>
  );
}
