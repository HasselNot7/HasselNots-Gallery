"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Alert, Button, Card, Input, Label, TextArea, TextField } from "@heroui/react";
import {
  getToken,
  subscribeAuth,
  getAuthSnapshot,
  getAuthServerSnapshot,
} from "@/lib/api";
import { useSiteConfig } from "@/lib/site-config";

interface CommentItem {
  id: number;
  photo_id: number | null;
  article_id: number | null;
  author: string;
  content: string;
  ip_masked?: string;
  ip_location?: string;
  created_at: string;
}

export default function CommentSection({
  photoId,
  articleId,
  title,
}: {
  photoId?: number;
  articleId?: string;
  title: string;
}) {
  const { allow_comments } = useSiteConfig();
  const commentsEnabled = allow_comments !== "false";
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");
  const authed = useSyncExternalStore(subscribeAuth, getAuthSnapshot, getAuthServerSnapshot);

  useEffect(() => {
    const qs = photoId ? `photo_id=${photoId}` : `article_id=${articleId}`;
    fetch(`/api/comments?${qs}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d)) setComments(d);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [photoId, articleId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !content.trim()) {
      setError("请填写昵称和评论内容");
      return;
    }
    setPosting(true);
    setError("");
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photo_id: photoId ?? null,
          article_id: articleId ?? null,
          author: author.trim(),
          content: content.trim(),
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.detail || "评论发送失败");
        return;
      }
      const c = await res.json();
      setComments((prev) => [...prev, c]);
      setContent("");
    } catch {
      setError("评论发送失败");
    } finally {
      setPosting(false);
    }
  };

  const removeComment = async (id: number) => {
    try {
      await fetch(`/api/comments/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      setComments((prev) => prev.filter((c) => c.id !== id));
    } catch {
      // ignore
    }
  };

  return (
    <div className="mt-14 border-t border-border-subtle pt-10">
      <div
        className="mb-6 flex items-baseline justify-between gap-4 border-b border-border-subtle pb-4"
        style={{ fontFamily: "var(--font-display)" }}
      >
        <h2
          className="text-xl text-primary md:text-2xl truncate"
          style={{ fontWeight: 400 }}
        >
          {title}
        </h2>
        <span className="shrink-0 text-xs uppercase tracking-[0.16em] tabular-nums text-outline">
          {String(comments.length).padStart(2, "0")} 条评论
        </span>
      </div>

      {loading ? (
        <p className="text-metadata-sm text-outline">加载评论中...</p>
      ) : comments.length === 0 ? (
        <p className="text-metadata-sm text-outline mb-6">暂无评论</p>
      ) : (
        <div className="flex flex-col gap-3.5 mb-8">
          {comments.map((c) => {
            const ipMeta = [c.ip_masked, c.ip_location].filter(Boolean).join(" · ");
            const d = new Date(c.created_at);
            const formattedDate = Number.isNaN(d.getTime())
              ? ""
              : `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
            const monogram = (c.author || "?").trim().slice(0, 1).toUpperCase();
            return (
              <Card key={c.id} className="rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5 shadow-none">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface-paper text-[11px] font-medium text-primary"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {monogram}
                    </span>
                    <span className="text-[13px] font-medium text-primary">{c.author}</span>
                    {ipMeta && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full border border-border-subtle/80 bg-surface-container-low/80 px-2 py-0.5 text-[11px] tabular-nums text-outline"
                        style={{ fontFamily: "'JetBrains Mono', 'Noto Serif SC', monospace" }}
                      >
                        <span aria-hidden className="material-symbols-outlined text-[12px] opacity-70">
                          public
                        </span>
                        {ipMeta}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {formattedDate && (
                      <span className="text-[11px] text-outline font-mono tabular-nums tracking-wider">
                        {formattedDate}
                      </span>
                    )}
                    {authed && (
                      <Button size="sm" variant="ghost" className="text-outline hover:text-[var(--danger)]" onPress={() => removeComment(c.id)} aria-label="删除评论">
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </Button>
                    )}
                  </div>
                </div>
                <p className="pl-9 text-[14px] leading-7 text-on-surface whitespace-pre-wrap">{c.content}</p>
              </Card>
            );
          })}
        </div>
      )}

      {commentsEnabled ? (
        <form onSubmit={submit} className="flex flex-col gap-3 max-w-xl">
          <TextField className="w-full" value={author} onChange={setAuthor}>
            <Label className="text-label-caps text-outline">昵称</Label>
            <Input maxLength={50} placeholder="你的昵称" variant="secondary" />
          </TextField>
          <TextField className="w-full" value={content} onChange={setContent}>
            <Label className="text-label-caps text-outline">评论内容</Label>
            <TextArea maxLength={2000} rows={3} placeholder="说点什么…" />
          </TextField>
          {error && (
            <Alert status="danger">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Description>{error}</Alert.Description>
              </Alert.Content>
            </Alert>
          )}
          <Button type="submit" isPending={posting} isDisabled={posting} className="self-start px-6">
            {posting ? "发送中..." : "发表评论"}
          </Button>
        </form>
      ) : (
        <p className="text-metadata-sm text-outline">评论功能已关闭</p>
      )}
    </div>
  );
}
