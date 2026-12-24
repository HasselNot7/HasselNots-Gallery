"use client";

import { useMemo, useState } from "react";
import { Button, Modal, SearchField, useOverlayState } from "@heroui/react";
import type { Photo } from "@/lib/api";

/**
 * 可视化图库选图弹窗：供相册封面点选、笔记封面点选及 Markdown 正文插图共用。
 */
export default function PhotoPickerModal({
  isOpen,
  title = "从图库选择照片",
  photos,
  preferredAlbumId,
  selectedId,
  thumbUrl,
  allowClear = false,
  onClose,
  onSelect,
}: {
  isOpen: boolean;
  title?: string;
  photos: Photo[];
  preferredAlbumId?: number | null;
  selectedId?: number | null;
  thumbUrl: (p: Photo) => string;
  allowClear?: boolean;
  onClose: () => void;
  onSelect: (photo: Photo | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [onlyAlbum, setOnlyAlbum] = useState(Boolean(preferredAlbumId));
  const state = useOverlayState({
    isOpen,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return photos.filter((p) => {
      if (onlyAlbum && preferredAlbumId && p.album_id !== preferredAlbumId) return false;
      if (!q) return true;
      return (
        String(p.id).includes(q) ||
        (p.title || "").toLowerCase().includes(q) ||
        (p.location_name || "").toLowerCase().includes(q) ||
        (p.camera_model || "").toLowerCase().includes(q) ||
        (p.lens_model || "").toLowerCase().includes(q)
      );
    });
  }, [photos, onlyAlbum, preferredAlbumId, query]);

  if (!isOpen) return null;

  return (
    <Modal.Backdrop isOpen={state.isOpen} onOpenChange={state.setOpen} variant="blur">
      <Modal.Container size="lg" scroll="inside">
        <Modal.Dialog className="max-w-4xl">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>{title}</Modal.Heading>
          </Modal.Header>
          <Modal.Body className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SearchField value={query} onChange={setQuery} className="w-full sm:w-72" aria-label="搜索照片">
                <SearchField.Group>
                  <SearchField.SearchIcon />
                  <SearchField.Input placeholder="搜标题、地点、相机、编号..." />
                  <SearchField.ClearButton />
                </SearchField.Group>
              </SearchField>

              <div className="flex items-center gap-2">
                {preferredAlbumId != null && (
                  <div className="inline-flex items-center rounded-full border border-border-subtle bg-surface p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setOnlyAlbum(true)}
                      className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${
                        onlyAlbum ? "bg-primary text-white" : "text-on-surface-variant hover:text-primary"
                      }`}
                    >
                      当前相册
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnlyAlbum(false)}
                      className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${
                        !onlyAlbum ? "bg-primary text-white" : "text-on-surface-variant hover:text-primary"
                      }`}
                    >
                      全部照片
                    </button>
                  </div>
                )}
                {allowClear && (
                  <Button
                    size="sm"
                    variant="tertiary"
                    onPress={() => {
                      onSelect(null);
                      onClose();
                    }}
                  >
                    使用自动 / 清空
                  </Button>
                )}
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="py-16 text-center text-metadata-sm text-outline">没有匹配的照片</div>
            ) : (
              <div className="grid max-h-[54vh] grid-cols-3 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-4 md:grid-cols-5">
                {filtered.map((p) => {
                  const isCurrent = selectedId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onSelect(p);
                        onClose();
                      }}
                      className={`group relative aspect-square overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                        isCurrent
                          ? "border-primary ring-2 ring-primary/30"
                          : "border-border-subtle hover:border-primary/50"
                      }`}
                    >
                      <img
                        src={thumbUrl(p)}
                        alt={p.title || `#${p.id}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute left-1.5 top-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-mono text-white">
                        #{p.id}
                      </span>
                      {isCurrent && (
                        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white">
                          <span className="material-symbols-outlined text-[13px]">check</span>
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2 py-1.5">
                        <p className="truncate text-[11px] text-white">
                          {p.title || p.original_filename || `#${p.id}`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
