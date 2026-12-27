"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Spinner } from "@heroui/react";
import {
  getAuthServerSnapshot,
  getAuthSnapshot,
  getToken,
  subscribeAuth,
} from "@/lib/api";

interface AiSuggestion {
  titles: string[];
  description: string;
  model: string;
  vision_used: boolean;
}

/**
 * 照片详情页标题与描述区：
 * - 普通访客仅渲染原生 h1、操作按钮、元信息与描述；
 * - 管理员登录态支持双击或点击图标原位修改标题与描述，以及全宽展开的 AI 候选面板。
 */
export default function PhotoTitleEditable({
  photoId,
  initialTitle,
  initialDescription = "",
  className,
  descriptionClassName,
  actions,
  metaBadges,
  compact = false,
}: {
  photoId: number;
  initialTitle: string;
  initialDescription?: string;
  className?: string;
  descriptionClassName?: string;
  actions?: ReactNode;
  metaBadges?: ReactNode;
  compact?: boolean;
}) {
  const router = useRouter();
  const authed = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getAuthServerSnapshot,
  );

  const [titleOverride, setTitleOverride] = useState<{ photoId: number; value: string } | null>(null);
  const [descOverride, setDescOverride] = useState<{ photoId: number; value: string } | null>(null);
  const [titleEdit, setTitleEdit] = useState<{ photoId: number; draft: string } | null>(null);
  const [descEdit, setDescEdit] = useState<{ photoId: number; draft: string } | null>(null);
  const [savingTitle, setSavingTitle] = useState(false);
  const [savingDesc, setSavingDesc] = useState(false);
  const [titleFeedback, setTitleFeedback] = useState<"saved" | "error" | null>(null);
  const [descFeedback, setDescFeedback] = useState<"saved" | "error" | null>(null);

  const [aiState, setAiState] = useState<{
    photoId: number;
    open: boolean;
    loading: boolean;
    error: string;
    data: AiSuggestion | null;
  }>({ photoId, open: false, loading: false, error: "", data: null });
  const [aiHintState, setAiHintState] = useState<{ photoId: number; value: string }>({
    photoId,
    value: "",
  });
  const [applyDesc, setApplyDesc] = useState(true);

  const inputRef = useRef<HTMLInputElement>(null);
  const descInputRef = useRef<HTMLTextAreaElement>(null);
  const titleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const descTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);

  const title = titleOverride && titleOverride.photoId === photoId ? titleOverride.value : initialTitle;
  const description = descOverride && descOverride.photoId === photoId ? descOverride.value : initialDescription;
  const isEditingTitle = titleEdit !== null && titleEdit.photoId === photoId;
  const isEditingDesc = descEdit !== null && descEdit.photoId === photoId;

  const aiOpen = aiState.photoId === photoId && aiState.open;
  const aiLoading = aiState.photoId === photoId && aiState.loading;
  const aiError = aiState.photoId === photoId ? aiState.error : "";
  const aiData = aiState.photoId === photoId ? aiState.data : null;
  const aiHint = aiHintState.photoId === photoId ? aiHintState.value : "";

  useEffect(() => {
    if (titleOverride && titleOverride.photoId === photoId && titleOverride.value) {
      document.title = titleOverride.value;
    }
  }, [titleOverride, photoId]);

  useEffect(() => {
    return () => {
      if (titleTimerRef.current) clearTimeout(titleTimerRef.current);
      if (descTimerRef.current) clearTimeout(descTimerRef.current);
      aiAbortRef.current?.abort();
    };
  }, [photoId]);

  const flashTitleSaved = () => {
    setTitleFeedback("saved");
    if (titleTimerRef.current) clearTimeout(titleTimerRef.current);
    titleTimerRef.current = setTimeout(() => setTitleFeedback(null), 1800);
  };

  const flashDescSaved = () => {
    setDescFeedback("saved");
    if (descTimerRef.current) clearTimeout(descTimerRef.current);
    descTimerRef.current = setTimeout(() => setDescFeedback(null), 1800);
  };

  const openEditTitle = () => {
    aiAbortRef.current?.abort();
    setTitleFeedback(null);
    setAiState({ photoId, open: false, loading: false, error: "", data: null });
    setTitleEdit({ photoId, draft: title });
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  };

  const cancelTitle = () => {
    setTitleEdit(null);
    setTitleFeedback(null);
  };

  const openEditDesc = () => {
    setDescFeedback(null);
    setDescEdit({ photoId, draft: description });
    requestAnimationFrame(() => {
      const el = descInputRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  };

  const cancelDesc = () => {
    setDescEdit(null);
    setDescFeedback(null);
  };

  const patchPhotoTitle = async (nextTitle: string, nextDesc?: string) => {
    setSavingTitle(true);
    setTitleFeedback(null);
    try {
      const body: Record<string, string> = { title: nextTitle };
      if (nextDesc !== undefined) body.description = nextDesc;
      const res = await fetch(`/api/photos/${photoId}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setTitleOverride({ photoId, value: nextTitle });
      if (nextDesc !== undefined) {
        setDescOverride({ photoId, value: nextDesc });
        setDescEdit(null);
      }
      setTitleEdit(null);
      setAiState({ photoId, open: false, loading: false, error: "", data: null });
      router.refresh();
      flashTitleSaved();
    } catch {
      setTitleFeedback("error");
    } finally {
      setSavingTitle(false);
    }
  };

  const patchPhotoDesc = async (nextDesc: string) => {
    setSavingDesc(true);
    setDescFeedback(null);
    try {
      const res = await fetch(`/api/photos/${photoId}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ description: nextDesc }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setDescOverride({ photoId, value: nextDesc });
      setDescEdit(null);
      router.refresh();
      flashDescSaved();
    } catch {
      setDescFeedback("error");
    } finally {
      setSavingDesc(false);
    }
  };

  const saveTitle = async () => {
    if (!titleEdit) return;
    const nextTitle = titleEdit.draft.trim();
    if (nextTitle === title) {
      setTitleEdit(null);
      return;
    }
    await patchPhotoTitle(nextTitle);
  };

  const saveDesc = async () => {
    if (!descEdit) return;
    const nextDesc = descEdit.draft.trim();
    if (nextDesc === description.trim()) {
      setDescEdit(null);
      return;
    }
    await patchPhotoDesc(nextDesc);
  };

  const runAiSuggest = async (hintOverride?: string) => {
    aiAbortRef.current?.abort();
    const ctrl = new AbortController();
    aiAbortRef.current = ctrl;
    const reqPhotoId = photoId;
    const effHint = (hintOverride !== undefined ? hintOverride : aiHint).trim();
    setAiState({ photoId: reqPhotoId, open: true, loading: true, error: "", data: null });
    try {
      const payload: { photo_id: number; hint?: string } = { photo_id: reqPhotoId };
      if (effHint) payload.hint = effHint;
      const res = await fetch("/api/ai/suggest-title", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `HTTP ${res.status}`);
      }
      if (ctrl.signal.aborted) return;
      setAiState({
        photoId: reqPhotoId,
        open: true,
        loading: false,
        error: "",
        data: {
          titles: Array.isArray(data?.titles) ? data.titles : [],
          description: typeof data?.description === "string" ? data.description : "",
          model: data?.model || "",
          vision_used: Boolean(data?.vision_used),
        },
      });
    } catch (e) {
      if (ctrl.signal.aborted || (e instanceof Error && e.name === "AbortError")) return;
      setAiState({
        photoId: reqPhotoId,
        open: true,
        loading: false,
        error: e instanceof Error ? e.message : "生成失败",
        data: null,
      });
    }
  };

  const toggleAiPanel = () => {
    if (aiOpen && !aiLoading) {
      setAiState((prev) => ({ ...prev, open: false }));
      return;
    }
    void runAiSuggest();
  };

  return (
    <div className={`flex flex-col ${compact ? "gap-3" : "gap-5"}`}>
      <div className={`flex flex-col ${compact ? "gap-2" : "gap-2.5"}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {authed && isEditingTitle ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <input
                    ref={inputRef}
                    type="text"
                    value={titleEdit.draft}
                    disabled={savingTitle}
                    onChange={(e) => setTitleEdit({ photoId, draft: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void saveTitle();
                      } else if (e.key === "Escape") {
                        e.preventDefault();
                        cancelTitle();
                      }
                    }}
                    placeholder="输入照片标题…"
                    aria-label="修改照片标题"
                    className="min-w-0 flex-1 rounded-xl border border-primary/35 bg-surface-container-low/90 px-3 py-1.5 text-[20px] leading-[1.3] text-primary outline-none transition-colors focus:border-primary/70 focus:bg-surface md:text-[23px]"
                    style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
                  />
                  <button
                    type="button"
                    disabled={savingTitle}
                    onClick={() => void saveTitle()}
                    aria-label="保存标题"
                    title="保存（Enter）"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {savingTitle ? (
                      <Spinner size="sm" color="current" />
                    ) : (
                      <span className="material-symbols-outlined text-[17px]">check</span>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={savingTitle}
                    onClick={cancelTitle}
                    aria-label="取消修改"
                    title="取消（Esc）"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">close</span>
                  </button>
                </div>
                {titleFeedback === "error" && (
                  <span className="text-[11px] text-[var(--danger)]">保存失败，请检查管理员登录状态</span>
                )}
              </div>
            ) : (
              <div className="group flex items-start gap-1.5 min-w-0">
                <h1
                  onDoubleClick={authed ? openEditTitle : undefined}
                  title={authed ? "双击或点击右侧图标修改标题" : undefined}
                  className={`min-w-0 break-words ${authed ? "cursor-text" : ""} ${className || ""}`}
                  style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
                >
                  {title || "Untitled"}
                </h1>
                {authed && (
                  <div className="mt-0.5 flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={openEditTitle}
                      aria-label="修改照片标题"
                      title="修改照片标题"
                      className="flex h-7 w-7 items-center justify-center rounded-full text-outline/75 transition-all duration-200 hover:bg-primary/[0.07] hover:text-primary cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={toggleAiPanel}
                      disabled={aiLoading || savingTitle}
                      aria-label="AI 标题"
                      title="AI 标题"
                      className={`flex h-7 w-7 items-center justify-center rounded-full transition-all duration-200 cursor-pointer ${
                        aiOpen
                          ? "bg-primary text-on-primary"
                          : "text-outline/75 hover:bg-primary/[0.07] hover:text-primary"
                      }`}
                    >
                      {aiLoading ? (
                        <Spinner size="sm" color="current" />
                      ) : (
                        <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                      )}
                    </button>
                  </div>
                )}
                {titleFeedback === "saved" && (
                  <span className="mt-1.5 shrink-0 text-[11px] text-primary/70">已保存</span>
                )}
              </div>
            )}
          </div>
          {actions}
        </div>

        {/* AI 候选面板：与下方 EXIF 卡片保持完全等宽 */}
        {authed && aiOpen && (
          <div className="w-full rounded-xl border border-border-subtle bg-surface-paper/95 p-3 shadow-sm">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-outline">
                <span className="material-symbols-outlined text-[14px] text-tertiary">auto_awesome</span>
                <span>AI 候选</span>
                {aiData?.model && <span className="opacity-75">· {aiData.model}</span>}
                {aiData && !aiData.vision_used && <span className="opacity-75">· EXIF</span>}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={aiLoading || savingTitle}
                  onClick={() => void runAiSuggest()}
                  className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface px-2 py-0.5 text-[10.5px] text-on-surface-variant hover:border-primary/40 hover:text-primary disabled:opacity-45 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[13px]">refresh</span>
                  换一批
                </button>
                <button
                  type="button"
                  onClick={() => {
                    aiAbortRef.current?.abort();
                    setAiState({ photoId, open: false, loading: false, error: "", data: null });
                  }}
                  aria-label="关闭"
                  className="flex h-6 w-6 items-center justify-center rounded-full text-outline hover:bg-primary/8 hover:text-primary cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]">close</span>
                </button>
              </div>
            </div>

            {aiLoading ? (
              <div className="flex items-center gap-2 py-2 text-xs text-outline">
                <Spinner size="sm" />
                <span>正在识图与读取 EXIF…</span>
              </div>
            ) : aiError ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--danger)]">
                <span>{aiError}</span>
                <Link href="/admin?tab=settings&section=ai" className="text-primary underline underline-offset-4">
                  前往后台配置 ↗
                </Link>
              </div>
            ) : aiData && aiData.titles.length > 0 ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {aiData.titles.map((cand) => (
                    <button
                      key={cand}
                      type="button"
                      disabled={savingTitle}
                      onClick={() =>
                        void patchPhotoTitle(
                          cand,
                          applyDesc && aiData.description ? aiData.description : undefined,
                        )
                      }
                      className="rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs text-primary transition-colors hover:border-primary hover:bg-primary hover:text-on-primary disabled:opacity-50 cursor-pointer"
                      style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}
                    >
                      {cand}
                    </button>
                  ))}
                </div>

                {aiData.description && (
                  <label className="flex items-start gap-2 rounded-lg border border-border-subtle/70 bg-surface/75 px-2.5 py-2 text-[11.5px] leading-5 text-on-surface-variant cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyDesc}
                      onChange={(e) => setApplyDesc(e.target.checked)}
                      className="mt-1 accent-primary"
                    />
                    <span className="min-w-0 flex-1">{aiData.description}</span>
                  </label>
                )}
              </div>
            ) : null}

            <div className="mt-2.5 flex items-center gap-1.5 border-t border-border-subtle/70 pt-2.5">
              <input
                type="text"
                value={aiHint}
                disabled={aiLoading || savingTitle}
                onChange={(e) => setAiHintState({ photoId, value: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void runAiSuggest(aiHint);
                  }
                }}
                placeholder="补充提示（如地标、建筑名、背景故事…）"
                aria-label="补充 AI 提示"
                className="h-8 min-w-0 flex-1 rounded-lg border border-border-subtle bg-surface px-2.5 text-xs text-primary placeholder:text-outline/70 outline-none transition-colors focus:border-primary/50 disabled:opacity-50"
              />
              <button
                type="button"
                disabled={aiLoading || savingTitle}
                onClick={() => void runAiSuggest(aiHint)}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border-subtle bg-surface px-2.5 text-xs text-primary transition-colors hover:border-primary hover:bg-primary hover:text-on-primary disabled:opacity-45 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
                <span>生成</span>
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-metadata-sm text-on-surface-variant">
          {metaBadges}
          {authed && !description && !isEditingDesc && (
            <button
              type="button"
              onClick={openEditDesc}
              className="inline-flex w-fit items-center gap-1 rounded-full border border-dashed border-border-subtle px-2 py-0.5 text-[11px] text-outline/80 transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-[13px]">edit_note</span>
              <span>添加描述</span>
            </button>
          )}
        </div>
      </div>

      {/* 照片描述：普通访客仅看文案；管理员可原位双击或点击铅笔修改 */}
      {authed && isEditingDesc ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start gap-1.5">
            <textarea
              ref={descInputRef}
              rows={2}
              value={descEdit.draft}
              disabled={savingDesc}
              onChange={(e) => setDescEdit({ photoId, draft: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void saveDesc();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  cancelDesc();
                }
              }}
              placeholder="输入照片描述…"
              aria-label="修改照片描述"
              className="min-w-0 flex-1 resize-y rounded-xl border border-primary/35 bg-surface-container-low/90 px-3 py-2 text-body-md text-primary outline-none transition-colors focus:border-primary/70 focus:bg-surface"
            />
            <button
              type="button"
              disabled={savingDesc}
              onClick={() => void saveDesc()}
              aria-label="保存描述"
              title="保存（Enter）"
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {savingDesc ? (
                <Spinner size="sm" color="current" />
              ) : (
                <span className="material-symbols-outlined text-[17px]">check</span>
              )}
            </button>
            <button
              type="button"
              disabled={savingDesc}
              onClick={cancelDesc}
              aria-label="取消修改描述"
              title="取消（Esc）"
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[17px]">close</span>
            </button>
          </div>
          {descFeedback === "error" && (
            <span className="text-[11px] text-[var(--danger)]">保存失败，请检查管理员登录状态</span>
          )}
        </div>
      ) : description ? (
        <div className="group flex items-start gap-1.5 min-w-0">
          <p
            onDoubleClick={authed ? openEditDesc : undefined}
            title={authed ? "双击或点击右侧图标修改描述" : undefined}
            className={`min-w-0 text-body-md break-words text-on-surface-variant ${
              authed ? "cursor-text" : ""
            } ${descriptionClassName || ""}`}
          >
            {description}
          </p>
          {authed && (
            <button
              type="button"
              onClick={openEditDesc}
              aria-label="修改照片描述"
              title="修改照片描述"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-outline/75 transition-all duration-200 hover:bg-primary/[0.07] hover:text-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">edit</span>
            </button>
          )}
          {descFeedback === "saved" && (
            <span className="mt-0.5 shrink-0 text-[11px] text-primary/70">已保存</span>
          )}
        </div>
      ) : null}
    </div>
  );
}
