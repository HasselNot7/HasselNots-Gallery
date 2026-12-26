/**
 * 轻量 MapLibre GL 矢量透明路网与标注叠加层（OpenFreeMap / OpenStreetMap 数据，WGS-84，免 Key）。
 * 仅在访客切到「OSM 混合」图层时按需动态加载 maplibre-gl，零首屏包体开销。
 */

const OPENFREEMAP_LIBERTY_URL = "https://tiles.openfreemap.org/styles/liberty";

type StyleSpec = {
  version: number;
  name?: string;
  glyphs?: string;
  sprite?: string;
  sources: Record<string, any>;
  layers: any[];
};

let cachedStylePromise: Promise<StyleSpec> | null = null;

function buildHybridStyle(): Promise<StyleSpec> {
  if (cachedStylePromise) return cachedStylePromise;
  cachedStylePromise = fetch(OPENFREEMAP_LIBERTY_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<StyleSpec>;
    })
    .then((raw) => {
      const layers: any[] = [];
      for (const layer of raw.layers || []) {
        const id: string = String(layer.id || "");
        const srcLayer: string = String(layer["source-layer"] || "");

        // 丢弃所有不透明底色 / 陆地 / 建筑 / 水域填充层，只保留道路、边界与标注
        if (layer.type === "line") {
          if (srcLayer !== "transportation" && srcLayer !== "boundary") continue;
          const next = { ...layer, paint: { ...(layer.paint || {}) } };
          if (srcLayer === "boundary") {
            next.paint["line-color"] = "rgba(255, 255, 255, 0.56)";
            next.paint["line-opacity"] = 0.85;
          } else if (id.includes("casing")) {
            next.paint["line-color"] = "rgba(10, 14, 12, 0.62)";
          } else if (id.includes("motorway")) {
            next.paint["line-color"] = "#F5C451";
            next.paint["line-opacity"] = 0.92;
          } else if (id.includes("trunk") || id.includes("primary")) {
            next.paint["line-color"] = "#F8DF8C";
            next.paint["line-opacity"] = 0.88;
          } else if (id.includes("secondary") || id.includes("tertiary")) {
            next.paint["line-color"] = "rgba(255, 255, 255, 0.82)";
          } else if (id.includes("rail")) {
            next.paint["line-color"] = "rgba(214, 228, 240, 0.65)";
          } else {
            next.paint["line-color"] = "rgba(255, 255, 255, 0.52)";
          }
          layers.push(next);
        } else if (layer.type === "symbol") {
          if (id.includes("one_way") || id.includes("oneway")) continue;
          const next = {
            ...layer,
            layout: { ...(layer.layout || {}) },
            paint: { ...(layer.paint || {}) },
          };
          const isWater = srcLayer === "water_name" || srcLayer === "waterway";
          next.paint["text-color"] = isWater ? "#C4EAFF" : "#FFFFFF";
          next.paint["text-halo-color"] = "rgba(10, 14, 12, 0.86)";
          next.paint["text-halo-width"] = 1.6;
          next.paint["text-halo-blur"] = 0.4;

          // 地名与道路名优先展示中文 / 当地原名，避开高速路牌编号字段
          if (
            next.layout["text-field"] &&
            !id.includes("shield") &&
            (srcLayer === "place" ||
              srcLayer === "transportation_name" ||
              srcLayer === "water_name" ||
              srcLayer === "waterway" ||
              srcLayer === "poi" ||
              srcLayer === "aerodrome_label")
          ) {
            next.layout["text-field"] = [
              "coalesce",
              ["get", "name:zh"],
              ["get", "name:nonlatin"],
              ["get", "name"],
              ["get", "name:latin"],
            ];
          }
          layers.push(next);
        }
      }

      return {
        version: raw.version || 8,
        name: "OSM Hybrid Overlay",
        glyphs: raw.glyphs,
        sprite: raw.sprite,
        sources: raw.sources?.openmaptiles ? { openmaptiles: raw.sources.openmaptiles } : raw.sources,
        layers,
      };
    })
    .catch((err) => {
      cachedStylePromise = null;
      throw err;
    });

  return cachedStylePromise;
}

/**
 * 创建一个挂在 Leaflet 自定义 pane（zIndex: 250，位于卫星底图之上、照片标记与弹窗之下）的
 * MapLibre GL 矢量路网与标注叠加层。
 */
export function createOsmHybridOverlayLayer(L: any) {
  const OsmVectorOverlay = L.Layer.extend({
    onAdd(map: any) {
      this._map = map;
      this._removed = false;

      let pane: HTMLElement | undefined = map.getPane("osm-vector-pane");
      if (!pane) {
        pane = map.createPane("osm-vector-pane");
        if (pane) {
          pane.style.zIndex = "250";
          pane.style.pointerEvents = "none";
        }
      }

      const container = document.createElement("div");
      container.className = "leaflet-zoom-animated";
      container.style.position = "absolute";
      container.style.top = "0";
      container.style.left = "0";
      container.style.overflow = "hidden";
      container.style.pointerEvents = "none";
      const size = map.getSize();
      container.style.width = `${size.x}px`;
      container.style.height = `${size.y}px`;
      pane?.appendChild(container);
      this._container = container;

      const sync = () => {
        if (this._removed || !this._map) return;
        const topLeft = this._map.containerPointToLayerPoint([0, 0]);
        L.DomUtil.setPosition(container, topLeft);
        if (this._glMap) {
          const c = this._map.getCenter();
          this._glMap.jumpTo({
            center: [c.lng, c.lat],
            zoom: Math.max(0, this._map.getZoom() - 1),
          });
        }
      };

      const onResize = () => {
        if (this._removed || !this._map) return;
        const s = this._map.getSize();
        container.style.width = `${s.x}px`;
        container.style.height = `${s.y}px`;
        this._glMap?.resize();
        sync();
      };

      const onZoomAnim = (e: { zoom: number; center: any }) => {
        if (this._removed || !this._map) return;
        const scale = this._map.getZoomScale(e.zoom);
        const offset = this._map._latLngBoundsToNewLayerBounds(
          this._map.getBounds(),
          e.zoom,
          e.center
        ).min;
        L.DomUtil.setTransform(container, offset, scale);
      };

      this._sync = sync;
      this._onResize = onResize;
      this._onZoomAnim = onZoomAnim;

      map.on("move zoom viewreset moveend zoomend", sync);
      map.on("resize", onResize);
      map.on("zoomanim", onZoomAnim);
      sync();

      Promise.all([import("maplibre-gl"), buildHybridStyle()])
        .then(([maplibregl, style]) => {
          if (this._removed || !this._map) return;
          // MapLibre v6 默认按 import.meta.url 拼相对路径找 worker，Turbopack 打包后会 404；
          // 显式指向由 public/ 提供的同源 worker 文件即可稳定解码矢量瓦片。
          if (typeof maplibregl.setWorkerUrl === "function") {
            maplibregl.setWorkerUrl(`${window.location.origin}/maplibre-gl-worker.mjs`);
          }
          const c = this._map.getCenter();
          const glMap = new maplibregl.Map({
            container,
            style: style as any,
            interactive: false,
            attributionControl: false,
            fadeDuration: 0,
            localIdeographFontFamily:
              '"Noto Serif SC", "PingFang SC", "Microsoft YaHei", sans-serif',
            center: [c.lng, c.lat],
            zoom: Math.max(0, this._map.getZoom() - 1),
          });
          // 未引入 maplibre-gl.css，显式定位 canvas 并禁掉交互与焦点框
          const canvas = glMap.getCanvas();
          if (canvas) {
            canvas.style.position = "absolute";
            canvas.style.left = "0";
            canvas.style.top = "0";
            canvas.style.pointerEvents = "none";
            canvas.style.outline = "none";
          }
          const canvasContainer = glMap.getCanvasContainer?.();
          if (canvasContainer) {
            canvasContainer.style.position = "relative";
            canvasContainer.style.width = "100%";
            canvasContainer.style.height = "100%";
            canvasContainer.style.pointerEvents = "none";
          }
          this._glMap = glMap;
          onResize();
        })
        .catch((err) => {
          console.warn("[OSM Hybrid] overlay failed:", err);
        });
    },

    onRemove(map: any) {
      this._removed = true;
      if (this._sync) map.off("move zoom viewreset moveend zoomend", this._sync);
      if (this._onResize) map.off("resize", this._onResize);
      if (this._onZoomAnim) map.off("zoomanim", this._onZoomAnim);
      if (this._glMap) {
        try {
          this._glMap.remove();
        } catch {
          // ignore
        }
        this._glMap = null;
      }
      if (this._container) {
        this._container.remove();
        this._container = null;
      }
      this._map = null;
    },
  });

  return new OsmVectorOverlay();
}
