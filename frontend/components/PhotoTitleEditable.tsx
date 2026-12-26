"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@heroui/react";
import {
  getAuthServerSnapshot,
  getAuthSnapshot,
  getToken,
  subscribeAuth,
} from "@/lib/api";

/**
 * 照片详情页标题：
 * - 普通访客仅渲染原生 h1；
 * - 管理员登录态在标题旁呈现极简编辑图标，点击（或双击标题）即可原位修改，Enter 保存、Esc 取消。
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
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const title = override && override.photoId === photoId ? override.value : initialTitle;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const openEdit = () => {
    setDraft(title);
    setFeedback(null);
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

  const save = async () => {
    const nextTitle = draft.trim();
    if (nextTitle === title) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/photos/${photoId}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title: nextTitle }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setOverride({ photoId, value: nextTitle });
      setEditing(false);
      setFeedback("saved");
      if (nextTitle) document.title = nextTitle;
      router.refresh();
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setFeedback(null), 1800);
    } catch {
      setFeedback("error");
    } finally {
      setSaving(false);
    }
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
    <div className="group flex items-start gap-2 min-w-0">
      <h1
        onDoubleClick={authed ? openEdit : undefined}
        title={authed ? "双击或点击右侧图标修改标题" : undefined}
        className={`min-w-0 break-words ${authed ? "cursor-text" : ""} ${className || ""}`}
        style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
      >
        {title || "Untitled"}
      </h1>
      {authed && (
        <button
          type="button"
          onClick={openEdit}
          aria-label="修改照片标题"
          title="修改照片标题"
          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-outline/75 transition-all duration-200 hover:bg-primary/[0.07] hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">edit</span>
        </button>
      )}
      {feedback === "saved" && (
        <span className="mt-1.5 shrink-0 text-[11px] text-primary/70">已保存</span>
      )}
    </div>
  );
}
