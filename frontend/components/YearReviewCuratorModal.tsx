"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Input, Label, Modal, SearchField, Spinner, TextField, useOverlayState } from "@heroui/react";
import { getToken } from "@/lib/api";

export interface ReviewPhotoLite {
  id: number;
  title: string;
  location_name: string;
  shoot_time: string | null;
  camera_model: string;
  views: number;
  thumb_url: string;
  image_url: string;
}

export interface YearReviewCuration {
  brand: string;
  title: string;
  cover_photo_id: number | null;
  highlight_ids: number[];
}

export default function YearReviewCuratorModal({
  isOpen,
  yearKey,
  defaultBrand,
  defaultTitle,
  curation,
  currentCover,
  currentHighlights,
  onClose,
  onSaved,
}: {
  isOpen: boolean;
  yearKey: string;
  defaultBrand: string;
  defaultTitle: string;
  curation: YearReviewCuration;
  currentCover: ReviewPhotoLite | null;
  currentHighlights: ReviewPhotoLite[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [brand, setBrand] = useState(curation.brand);
  const [title, setTitle] = useState(curation.title);
  const [coverId, setCoverId] = useState<number | null>(curation.cover_photo_id);
  const [highlightIds, setHighlightIds] = useState<number[]>(curation.highlight_ids);
  const [pickerMode, setPickerMode] = useState<"none" | "cover" | "highlights">("none");
  const [scope, setScope] = useState<"year" | "all">(yearKey === "all" ? "all" : "year");
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState<ReviewPhotoLite[]>([]);
  const [loadedScope, setLoadedScope] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const targetScope = scope === "year" ? yearKey : "all";
  const loadingCandidates = loadedScope !== targetScope;

  const state = useOverlayState({
    isOpen,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
  });

  // 打开或切换年份时加载候选照片
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const token = getToken();
    if (!token) return;
    fetch(`/api/stats/year-review/candidates?year=${encodeURIComponent(targetScope)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((list: ReviewPhotoLite[]) => {
        if (!cancelled && Array.isArray(list)) {
          setCandidates(list);
          setLoadedScope(targetScope);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadedScope(targetScope);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, targetScope]);

  const photoMap = useMemo(() => {
    const map = new Map<number, ReviewPhotoLite>();
    if (currentCover) map.set(currentCover.id, currentCover);
    for (const p of currentHighlights) map.set(p.id, p);
    for (const p of candidates) map.set(p.id, p);
    return map;
  }, [currentCover, currentHighlights, candidates]);

  const filteredCandidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter(
      (p) =>
        String(p.id).includes(q) ||
        (p.title || "").toLowerCase().includes(q) ||
        (p.location_name || "").toLowerCase().includes(q) ||
        (p.camera_model || "").toLowerCase().includes(q),
    );
  }, [candidates, query]);

  const coverPreview = coverId != null ? photoMap.get(coverId) ?? currentCover : currentCover;
  const highlightPreviews = highlightIds
    .map((id) => photoMap.get(id))
    .filter((p): p is ReviewPhotoLite => Boolean(p));

  const openPicker = (mode: "cover" | "highlights") => {
    setPickerMode((prev) => (prev === mode ? "none" : mode));
  };

  const switchScope = (next: "year" | "all") => {
    if (next === scope) return;
    setScope(next);
  };

  const toggleHighlight = (id: number) => {
    setHighlightIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 24),
    );
  };

  const moveHighlight = (idx: number, dir: -1 | 1) => {
    setHighlightIds((prev) => {
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
      return copy;
    });
  };

  const handleSave = async () => {
    const token = getToken();
    if (!token) {
      setError("请先登录管理员账号");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/stats/year-review/config", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          year_key: yearKey,
          brand: brand.trim(),
          title: title.trim(),
          cover_photo_id: coverId,
          clear_cover: coverId === null,
          highlight_ids: highlightIds,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      onSaved();
      onClose();
    } catch {
      setError("保存失败");
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const yearLabel = yearKey === "all" ? "全部" : yearKey;

  return (
    <Modal.Backdrop isOpen={state.isOpen} onOpenChange={state.setOpen} variant="blur">
      <Modal.Container size="lg" scroll="inside">
        <Modal.Dialog className="max-w-3xl">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading className="flex items-center gap-2 text-base">
              <span>年鉴策展</span>
              <span className="rounded-full border border-border-subtle bg-surface-container-low px-2 py-0.5 font-mono text-[11px] font-normal text-outline">
                {yearLabel}
              </span>
            </Modal.Heading>
          </Modal.Header>

          <Modal.Body className="space-y-5">
            {/* 1. 刊头文字 */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField value={brand} onChange={setBrand} className="w-full">
                <Label className="text-label-caps text-outline">全局字标</Label>
                <Input placeholder={defaultBrand} />
              </TextField>
              <TextField value={title} onChange={setTitle} className="w-full">
                <Label className="text-label-caps text-outline">本页主标题</Label>
                <Input placeholder={defaultTitle} />
              </TextField>
            </div>

            {/* 2. 年度封面 */}
            <div className="space-y-2.5 border-t border-border-subtle pt-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-primary">年度封面</span>
                  <span className="font-mono text-[10px] text-outline">
                    {coverId != null ? `#${coverId}` : "自动"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {coverId != null && (
                    <Button size="sm" variant="tertiary" onPress={() => setCoverId(null)}>
                      恢复自动
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant={pickerMode === "cover" ? "primary" : "outline"}
                    onPress={() => openPicker("cover")}
                  >
                    {pickerMode === "cover" ? "收起图库" : "选择封面"}
                  </Button>
                </div>
              </div>

              {coverPreview && (
                <div className="flex items-center gap-3 rounded-xl border border-border-subtle bg-surface-container-low/70 p-2">
                  <img
                    src={coverPreview.thumb_url}
                    alt={coverPreview.title}
                    className="h-14 w-22 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-primary">
                      {coverPreview.title || `#${coverPreview.id}`}
                    </div>
                    <div className="truncate font-mono text-[10.5px] text-outline">
                      {[coverPreview.location_name, coverPreview.shoot_time?.slice(0, 10)]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 3. 年度精选 */}
            <div className="space-y-2.5 border-t border-border-subtle pt-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-primary">年度精选</span>
                  <span className="font-mono text-[10px] text-outline">
                    {highlightIds.length > 0 ? `已选 ${highlightIds.length} 张` : "自动"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {highlightIds.length > 0 && (
                    <Button size="sm" variant="tertiary" onPress={() => setHighlightIds([])}>
                      恢复自动
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant={pickerMode === "highlights" ? "primary" : "outline"}
                    onPress={() => openPicker("highlights")}
                  >
                    {pickerMode === "highlights" ? "收起图库" : "挑选精选"}
                  </Button>
                </div>
              </div>

              {highlightPreviews.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {highlightPreviews.map((p, idx) => (
                    <div
                      key={p.id}
                      className="group relative w-24 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-surface"
                    >
                      <img
                        src={p.thumb_url}
                        alt={p.title}
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <span className="absolute left-1 top-1 rounded bg-black/65 px-1 py-0.5 font-mono text-[9px] text-white">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="flex items-center justify-between border-t border-border-subtle bg-surface px-1 py-0.5">
                        <div className="flex items-center">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveHighlight(idx, -1)}
                            aria-label="前移"
                            className="flex h-5 w-5 items-center justify-center rounded text-on-surface-variant hover:bg-primary/8 hover:text-primary disabled:opacity-25 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[13px]">chevron_left</span>
                          </button>
                          <button
                            type="button"
                            disabled={idx === highlightPreviews.length - 1}
                            onClick={() => moveHighlight(idx, 1)}
                            aria-label="后移"
                            className="flex h-5 w-5 items-center justify-center rounded text-on-surface-variant hover:bg-primary/8 hover:text-primary disabled:opacity-25 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[13px]">chevron_right</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleHighlight(p.id)}
                          aria-label="移除"
                          className="flex h-5 w-5 items-center justify-center rounded text-outline hover:text-tertiary cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[13px]">close</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 4. 内联照片选择器 */}
            {pickerMode !== "none" && (
              <div className="space-y-3 rounded-xl border border-border-subtle bg-surface-container-low/60 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <SearchField value={query} onChange={setQuery} className="w-full sm:w-64" aria-label="搜索照片">
                    <SearchField.Group>
                      <SearchField.SearchIcon />
                      <SearchField.Input placeholder="搜标题、地点、编号..." />
                      <SearchField.ClearButton />
                    </SearchField.Group>
                  </SearchField>

                  {yearKey !== "all" && (
                    <div className="inline-flex items-center rounded-full border border-border-subtle bg-surface p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => switchScope("year")}
                        className={`rounded-full px-2.5 py-0.5 transition-colors cursor-pointer ${
                          scope === "year" ? "bg-primary text-white" : "text-on-surface-variant hover:text-primary"
                        }`}
                      >
                        {yearKey} 年
                      </button>
                      <button
                        type="button"
                        onClick={() => switchScope("all")}
                        className={`rounded-full px-2.5 py-0.5 transition-colors cursor-pointer ${
                          scope === "all" ? "bg-primary text-white" : "text-on-surface-variant hover:text-primary"
                        }`}
                      >
                        全部
                      </button>
                    </div>
                  )}
                </div>

                {loadingCandidates ? (
                  <div className="flex justify-center py-10">
                    <Spinner size="sm" />
                  </div>
                ) : filteredCandidates.length === 0 ? (
                  <div className="py-10 text-center text-xs text-outline">无匹配照片</div>
                ) : (
                  <div className="grid max-h-[38vh] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 md:grid-cols-5">
                    {filteredCandidates.map((p) => {
                      const isCover = pickerMode === "cover" && coverId === p.id;
                      const hlIndex = pickerMode === "highlights" ? highlightIds.indexOf(p.id) : -1;
                      const selected = isCover || hlIndex >= 0;

                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            if (pickerMode === "cover") {
                              setCoverId(p.id);
                              setPickerMode("none");
                            } else {
                              toggleHighlight(p.id);
                            }
                          }}
                          className={`group relative aspect-[4/3] overflow-hidden rounded-lg border text-left transition-all cursor-pointer ${
                            selected
                              ? "border-primary ring-2 ring-primary/30"
                              : "border-border-subtle hover:border-primary/45"
                          }`}
                        >
                          <img
                            src={p.thumb_url}
                            alt={p.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          {selected && (
                            <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 font-mono text-[10px] text-white">
                              {pickerMode === "cover" ? (
                                <span className="material-symbols-outlined text-[12px]">check</span>
                              ) : (
                                hlIndex + 1
                              )}
                            </span>
                          )}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-1.5 py-1">
                            <div className="truncate text-[10px] text-white">
                              {p.title || `#${p.id}`}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {error && <div className="text-xs text-[var(--danger)]">{error}</div>}
          </Modal.Body>

          <Modal.Footer>
            <Button variant="tertiary" onPress={onClose}>
              取消
            </Button>
            <Button variant="primary" isDisabled={saving} onPress={() => void handleSave()}>
              {saving ? "保存中…" : "保存"}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
