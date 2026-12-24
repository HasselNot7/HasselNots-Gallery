"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Button, Input, Label, Modal, TextField, useOverlayState } from "@heroui/react";

const LocationPicker = dynamic(() => import("@/components/LocationPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-surface-container-low text-metadata-sm text-outline">
      地图加载中...
    </div>
  ),
});

/**
 * 可复用地图选点弹窗：支持批量为多张照片补定位，或单张照片编辑时可视化点选经纬度。
 */
export default function BatchLocationModal({
  isOpen,
  title,
  initialCoords = null,
  initialLocationName = "",
  allowClear = false,
  busy = false,
  onClose,
  onConfirm,
}: {
  isOpen: boolean;
  title: string;
  initialCoords?: [number, number] | null;
  initialLocationName?: string;
  allowClear?: boolean;
  busy?: boolean;
  onClose: () => void;
  onConfirm: (payload: { latitude: number | null; longitude: number | null; location_name: string }) => void;
}) {
  const [coords, setCoords] = useState<[number, number] | null>(initialCoords);
  const [locationName, setLocationName] = useState(initialLocationName);
  const state = useOverlayState({
    isOpen,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
  });

  if (!isOpen) return null;

  return (
    <Modal.Backdrop isOpen={state.isOpen} onOpenChange={state.setOpen} variant="blur">
      <Modal.Container size="lg" scroll="inside">
        <Modal.Dialog className="max-w-3xl">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>{title}</Modal.Heading>
          </Modal.Header>
          <Modal.Body className="space-y-4">
            <div className="relative h-[360px] w-full overflow-hidden rounded-xl border border-border-subtle">
              <LocationPicker initial={coords} onPick={(c) => setCoords(c)} />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border-subtle bg-surface-container-low px-3.5 py-2.5 text-metadata-sm">
                <div className="text-[10px] uppercase tracking-wider text-outline">当前选点坐标</div>
                <div className="mt-1 font-mono tabular-nums text-primary">
                  {coords ? `${coords[0].toFixed(5)}, ${coords[1].toFixed(5)}` : "请在地图搜索或点击落点"}
                </div>
              </div>

              <TextField className="w-full" value={locationName} onChange={setLocationName}>
                <Label className="text-label-caps text-outline">自定义地名（留空则自动反查）</Label>
                <Input placeholder="例如：Beijing, China 或 济南千佛山" />
              </TextField>
            </div>
          </Modal.Body>
          <Modal.Footer className="flex items-center justify-between gap-2">
            <div>
              {allowClear && (
                <Button
                  size="sm"
                  variant="tertiary"
                  isDisabled={busy}
                  onPress={() => onConfirm({ latitude: null, longitude: null, location_name: "" })}
                >
                  清空坐标
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" isDisabled={busy} onPress={onClose}>
                取消
              </Button>
              <Button
                variant="primary"
                isPending={busy}
                isDisabled={busy || !coords}
                onPress={() => {
                  if (!coords) return;
                  onConfirm({
                    latitude: coords[0],
                    longitude: coords[1],
                    location_name: locationName.trim(),
                  });
                }}
              >
                {busy ? "保存中..." : "应用地点"}
              </Button>
            </div>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
