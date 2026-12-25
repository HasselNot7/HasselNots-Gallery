"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button, Card, EmptyState, SearchField, Skeleton, toast } from "@heroui/react";
import { getToken } from "@/lib/api";

export interface AdminComment {
  id: number;
  photo_id: number | null;
  article_id: number | null;
  author: string;
  content: string;
  ip_address?: string;
  ip_location?: string;
  created_at: string;
  target_type: "photo" | "article" | "other";
  target_title: string;
  target_url: string;
  thumb_url: string;
}

function formatDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
  return d.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * 后台评论集中管理面板：支持按作者/正文/所属作品搜索、按类型筛选、缩略图直达与二次确认删除。
 */
export default function CommentsPanel({
  onCountChange,
}: {
  onCountChange?: (count: number) => void;
}) {
  const [comments, setComments] = useState<AdminComment[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | "photo" | "article">("all");
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchAll = useCallback(async () => {
    try {
      const res = await fetch("/api/comments/admin", {
        headers: { Authorization: `Bearer ${getToken()}` },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: AdminComment[] = await res.json();
      setComments(data);
      onCountChange?.(data.length);
    } catch {
      toast.danger("评论列表加载失败");
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [onCountChange]);

  const handleRefresh = () => {
    setLoading(true);
    void fetchAll();
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/comments/admin", {
          headers: { Authorization: `Bearer ${getToken()}` },
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: AdminComment[] = await res.json();
        if (!active) return;
        setComments(data);
        onCountChange?.(data.length);
      } catch {
        if (!active) return;
        toast.danger("评论列表加载失败");
        setComments([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [onCountChange]);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/comments/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error();
      setComments((prev) => {
        const next = (prev || []).filter((c) => c.id !== id);
        onCountChange?.(next.length);
        return next;
      });
      setConfirmId(null);
      toast.success("评论已删除");
    } catch {
      toast.danger("删除失败");
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = useMemo(() => {
    const list = comments || [];
    const q = query.trim().toLowerCase();
    return list.filter((c) => {
      if (kindFilter !== "all" && c.target_type !== kindFilter) return false;
      if (!q) return true;
      return (
        c.author.toLowerCase().includes(q) ||
        c.content.toLowerCase().includes(q) ||
        c.target_title.toLowerCase().includes(q) ||
        (c.ip_address || "").toLowerCase().includes(q) ||
        (c.ip_location || "").toLowerCase().includes(q)
      );
    });
  }, [comments, kindFilter, query]);

  const photoCount = (comments || []).filter((c) => c.target_type === "photo").length;
  const articleCount = (comments || []).filter((c) => c.target_type === "article").length;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-4">
        <div>
          <h2 className="text-2xl text-primary" style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}>
            评论管理
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-outline tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
            {(comments || []).length} COMMENTS
          </span>
          <Button size="sm" variant="tertiary" isPending={loading} onPress={handleRefresh}>
            刷新
          </Button>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-full border border-border-subtle bg-surface p-0.5">
          {(
            [
              { id: "all", label: `全部 (${(comments || []).length})` },
              { id: "photo", label: `照片 (${photoCount})` },
              { id: "article", label: `笔记 (${articleCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKindFilter(tab.id)}
              className={`rounded-full px-3 py-1 text-xs transition-colors cursor-pointer ${
                kindFilter === tab.id
                  ? "bg-primary text-white"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <SearchField
          value={query}
          onChange={setQuery}
          className="w-full sm:w-72"
          aria-label="搜索评论"
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="搜作者、内容、作品名、IP 或属地..." />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      </div>

      {loading && comments === null ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface/60 py-20 text-on-surface-variant">
          <span className="material-symbols-outlined mb-3 text-5xl text-outline/70">forum</span>
          <p className="text-body-md text-on-surface-variant">
            {(comments || []).length === 0 ? "暂无评论" : "没有匹配的评论"}
          </p>
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((c) => (
            <Card
              key={c.id}
              className="rounded-2xl border border-border-subtle bg-surface p-4 md:p-5 shadow-none transition-colors hover:border-primary/30"
            >
              <div className="flex items-start gap-4">
                <Link
                  href={c.target_url}
                  target="_blank"
                  className="shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-surface-container-low w-14 h-14 flex items-center justify-center hover:border-primary/40 transition-colors"
                  title={`查看 ${c.target_title}`}
                >
                  {c.thumb_url ? (
                    <img src={c.thumb_url} alt={c.target_title} loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <span className="material-symbols-outlined text-[22px] text-outline">article</span>
                  )}
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                      <span className="text-sm font-semibold text-primary">{c.author}</span>
                      <Link
                        href={c.target_url}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface-container-low px-2.5 py-0.5 text-[11px] text-on-surface-variant hover:border-primary/40 hover:text-primary transition-colors max-w-[260px]"
                      >
                        <span className="material-symbols-outlined text-[12px]">
                          {c.target_type === "photo" ? "photo" : "article"}
                        </span>
                        <span className="truncate">{c.target_title}</span>
                      </Link>
                      {(c.ip_address || c.ip_location) && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full border border-border-subtle/80 bg-surface-container-low px-2.5 py-0.5 text-[11px] font-mono tabular-nums text-outline"
                          title="管理员可见完整 IP 与属地"
                        >
                          <span className="material-symbols-outlined text-[12px] opacity-75">public</span>
                          {[c.ip_address, c.ip_location].filter(Boolean).join(" · ")}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-outline">
                      {formatDate(c.created_at)}
                    </span>
                  </div>

                  <p className="mt-2 whitespace-pre-wrap break-words text-[14px] leading-6 text-on-surface">
                    {c.content}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {confirmId === c.id ? (
                    <>
                      <Button
                        size="sm"
                        variant="danger"
                        isPending={deletingId === c.id}
                        onPress={() => void handleDelete(c.id)}
                      >
                        确认
                      </Button>
                      <Button size="sm" variant="ghost" onPress={() => setConfirmId(null)}>
                        取消
                      </Button>
                    </>
                  ) : (
                    <Button
                      isIconOnly
                      size="sm"
                      variant="ghost"
                      aria-label="删除评论"
                      onPress={() => setConfirmId(c.id)}
                    >
                      <span className="material-symbols-outlined text-[18px] text-outline hover:text-danger">
                        delete
                      </span>
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
