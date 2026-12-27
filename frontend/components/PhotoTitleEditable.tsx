"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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
 * 照片详情页标题：
 * - 普通访客仅渲染原生 h1；
 * - 管理员登录态在标题旁呈现极简编辑图标与 AI 起标题按钮，支持双击原位改名或一键识图起名。
 */
export default function PhotoTitleEditable({
  photoId,
  initialTitle,
  className,
}: {
  photoId: number;
  initialTitle: string;
  className?: string;
}) {
  const router = useRouter();
  const authed = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getAuthServerSnapshot,
  );

  const [override, setOverride] = useState<{ photoId: number; value: string } | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(initialTitle);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<"saved" | "error" | null>(null);

  const [aiState, setAiState] = useState<{
    photoId: number;
    open: boolean;
    loading: boolean;
    error: string;
    data: AiSuggestion | null;
  }>({ photoId, open: false, loading: false, error: "", data: null });
  const [applyDesc, setApplyDesc] = useState(true);

  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);

  const title = override && override.photoId === photoId ? override.value : initialTitle;
  const aiOpen = aiState.photoId === photoId && aiState.open;
  const aiLoading = aiState.photoId === photoId && aiState.loading;
  const aiError = aiState.photoId === photoId ? aiState.error : "";
  const aiData = aiState.photoId === photoId ? aiState.data : null;

  useEffect(() => {
    if (override && override.photoId === photoId && override.value) {
      document.title = override.value;
    }
  }, [override, photoId]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      aiAbortRef.current?.abort();
    };
  }, [photoId]);

  const flashSaved = () => {
    setFeedback("saved");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setFeedback(null), 1800);
  };

  const openEdit = () => {
    aiAbortRef.current?.abort();
    setDraft(title);
    setFeedback(null);
    setAiState({ photoId, open: false, loading: false, error: "", data: null });
    setEditing(true);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  };

  const cancel = () => {
    setEditing(false);
    setDraft(title);
    setFeedback(null);
  };

  const patchPhoto = async (nextTitle: string, nextDesc?: string) => {
    setSaving(true);
    setFeedback(null);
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
      setOverride({ photoId, value: nextTitle });
      setEditing(false);
      setAiState({ photoId, open: false, loading: false, error: "", data: null });
      router.refresh();
      flashSaved();
    } catch {
      setFeedback("error");
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    const nextTitle = draft.trim();
    if (nextTitle === title) {
      setEditing(false);
      return;
    }
    await patchPhoto(nextTitle);
  };

  const runAiSuggest = async () => {
    aiAbortRef.current?.abort();
    const ctrl = new AbortController();
    aiAbortRef.current = ctrl;
    const reqPhotoId = photoId;
    setAiState({ photoId: reqPhotoId, open: true, loading: true, error: "", data: null });
    try {
      const res = await fetch("/api/ai/suggest-title", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ photo_id: reqPhotoId }),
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

  if (authed && editing) {
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            disabled={saving}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void save();
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancel();
              }
            }}
            placeholder="输入照片标题…"
            aria-label="修改照片标题"
            className="min-w-0 flex-1 rounded-xl border border-primary/35 bg-surface-container-low/90 px-3 py-1.5 text-[20px] leading-[1.3] text-primary outline-none transition-colors focus:border-primary/70 focus:bg-surface md:text-[23px]"
            style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
          />
          <button
            type="button"
            disabled={saving}
            onClick={() => void save()}
            aria-label="保存标题"
            title="保存（Enter）"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <Spinner size="sm" color="current" />
            ) : (
              <span className="material-symbols-outlined text-[17px]">check</span>
            )}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={cancel}
            aria-label="取消修改"
            title="取消（Esc）"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px]">close</span>
          </button>
        </div>
        {feedback === "error" && (
          <span className="text-[11px] text-[var(--danger)]">保存失败，请检查管理员登录状态</span>
        )}
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <div className="group flex items-start gap-1.5 min-w-0">
        <h1
          onDoubleClick={authed ? openEdit : undefined}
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
              onClick={openEdit}
              aria-label="修改照片标题"
              title="修改照片标题"
              className="flex h-7 w-7 items-center justify-center rounded-full text-outline/75 transition-all duration-200 hover:bg-primary/[0.07] hover:text-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">edit</span>
            </button>
            <button
              type="button"
              onClick={toggleAiPanel}
              disabled={aiLoading || saving}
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
        {feedback === "saved" && (
          <span className="mt-1.5 shrink-0 text-[11px] text-primary/70">已保存</span>
        )}
      </div>

      {authed && aiOpen && (
        <div className="mt-2.5 rounded-xl border border-border-subtle bg-surface-paper/95 p-3 shadow-sm">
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
                disabled={aiLoading || saving}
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
                    disabled={saving}
                    onClick={() =>
                      void patchPhoto(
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
        </div>
      )}
    </div>
  );
}
