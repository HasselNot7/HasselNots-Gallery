import { fetchGeotaggedPhotos, fetchSettings, hudDecorationsEnabled, Photo, resolvePhotoUrl, SiteSettings } from "@/lib/api-server";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MapExplorer from "@/components/MapExplorer";

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  const initialView: "photos" | "visitors" = view === "visitors" ? "visitors" : "photos";
  let photos: Photo[] = [];
  // 取不到设置时保持 null，hudDecorationsEnabled 会把它退化为「显示装饰」
  let settings: SiteSettings | null = null;
  try {
    photos = await fetchGeotaggedPhotos();
    settings = await fetchSettings();
  } catch {
    // backend unavailable
  }

  const markers = photos
    .filter((p) => p.latitude && p.longitude)
    .map((p) => ({
      id: p.id,
      latitude: p.latitude!,
      longitude: p.longitude!,
      title: p.title || "Untitled",
      thumbnail: resolvePhotoUrl(p, true),
      image_url: resolvePhotoUrl(p, false),
      camera: p.camera_model,
      camera_make: p.camera_make || "",
      lens_model: p.lens_model || "",
      focal_length: p.focal_length || "",
      aperture: p.aperture || "",
      shutter_speed: p.shutter_speed || "",
      iso: p.iso || "",
      shoot_time: p.shoot_time || "",
      location: p.location_name || "Unknown Location",
    }));

  const defaultCenter: [number, number] =
    markers.length > 0 ? [markers[0].latitude, markers[0].longitude] : [35.6762, 139.6503];

  // 页面所有 HUD 装饰共用同一个开合判断。
  // 会随年份筛选变化的数字（地点数、照片数、底部计数）一律由 MapExplorer 派生，
  // 服务端不再计算，否则筛选后头部与列表会各说各话。
  const showHud = hudDecorationsEnabled(settings);
  const showVisitorMap = settings?.show_visitor_map !== "false";
  const visitorDefaultTheme: "light" | "dark" =
    settings?.visitor_map_default_theme === "dark" ? "dark" : "light";

  // 装饰节点留在服务端拼装，由 MapExplorer 放回它原来的 DOM 位置
  const mapDecorations = (
    <>
              {/* Grid overlay on map */}
              <div className="absolute inset-0 z-[5] pointer-events-none" style={{
                backgroundImage: `
                  linear-gradient(to right, rgba(20,20,20,0.05) 1px, transparent 1px),
                  linear-gradient(to bottom, rgba(20,20,20,0.05) 1px, transparent 1px)
                `,
                backgroundSize: "40px 40px",
                opacity: 0.4,
              }} />

              {/* HUD decorations (grid overlay above stays — it's page texture, not HUD) */}
              {showHud && (
                <>
                  {/* Top-left crosshair mark */}
                  <div className="absolute top-3 left-3 w-8 h-8 z-20 pointer-events-none">
                    <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-primary/50" />
                    <div className="absolute -top-0.5 -left-0.5 w-2 h-2 border-t-2 border-l-2 border-primary/70" />
                  </div>

                  {/* Bottom-right crosshair mark */}
                  <div className="absolute bottom-3 right-3 w-8 h-8 z-20 pointer-events-none">
                    <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-primary/50" />
                    <div className="absolute -bottom-0.5 -right-0.5 w-2 h-2 border-b-2 border-r-2 border-primary/70" />
                  </div>

                  {/* Center crosshair */}
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 z-10 pointer-events-none opacity-40">
                    <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-primary/40 border-l border-dashed border-primary/30" />
                    <div className="absolute top-1/2 left-0 w-full h-px -translate-y-1/2 bg-primary/40 border-t border-dashed border-primary/30" />
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 border border-primary/60 rotate-45 bg-transparent" />
                  </div>

                  {/* Left middle: vertical ruler ticks */}
                  <div className="absolute left-0 top-1/3 z-20 pointer-events-none flex flex-col items-start gap-1.5">
                    {Array.from({ length: 5 }, (_, i) => (
                      <div key={i} className="flex items-center gap-1">
                        <div className={`w-4 h-px ${i % 2 === 0 ? "bg-primary/50" : "bg-primary/25"}`} />
                        {i % 2 === 0 && <span className="text-[8px] text-primary/60 font-mono">{i * 100}</span>}
                      </div>
                    ))}
                  </div>

                  {/* Right middle: horizontal ruler ticks */}
                  <div className="absolute top-1/2 right-0 z-20 pointer-events-none hidden md:flex items-center gap-1.5">
                    {Array.from({ length: 7 }, (_, i) => (
                      <div key={i} className="flex flex-col items-end gap-1">
                        <div className={`h-px ${i % 3 === 0 ? "w-4 bg-primary/50" : "w-2 bg-primary/25"}`} />
                        {i % 3 === 0 && <span className="text-[8px] text-primary/60 font-mono">{i * 200}</span>}
                      </div>
                    ))}
                  </div>

                  {/* Top middle: measurement line with label */}
                  <div className="absolute top-6 left-1/4 right-1/4 z-20 pointer-events-none hidden lg:flex items-center gap-2">
                    <span className="material-symbols-outlined text-[12px] text-primary/60">west</span>
                    <div className="flex-1 h-px bg-primary/40 border-t border-dashed border-primary/30 relative">
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[8px] text-primary/60 font-mono whitespace-nowrap">MAP-004 // 12.8KM</span>
                    </div>
                    <span className="material-symbols-outlined text-[12px] text-primary/60">east</span>
                  </div>

                  {/* Coordinate readout (top left) */}
                  <div className="absolute top-3 right-10 z-20 pointer-events-none hidden lg:block text-right text-[9px] text-primary/60 font-mono leading-4">
                    <div>LAT: 35.6762</div>
                    <div>LNG: 139.6503</div>
                    <div>ALT: 42M</div>
                  </div>

                  {/* Bottom left: small dotted connector with node */}
                  <div className="absolute bottom-6 left-6 z-20 pointer-events-none hidden md:flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary-fixed border border-primary" />
                    <span className="w-16 border-t border-dashed border-primary/30" />
                    <span className="w-2 h-2 rounded-full border border-primary/50" />
                  </div>
                </>
              )}

    </>
  );

  const asideDecor = (
    <>
              {showHud && (
                <>
                  {/* Vertical tick marks on the left edge of aside */}
                  <div className="absolute top-0 bottom-0 left-0 z-20 w-2 pointer-events-none flex flex-col justify-around items-center">
                    {Array.from({ length: 8 }, (_, i) => (
                      <div key={i} className={`w-px ${i % 2 === 0 ? "h-3 bg-primary/40" : "h-1.5 bg-primary/20"}`} />
                    ))}
                  </div>
                  <div className="absolute top-2 right-2 w-3 h-3 border-t border-r border-primary/40 pointer-events-none" />
                </>
              )}
    </>
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* 导航栏 + 主体占满一屏，页脚留在文档流里；这样地图区高度自动跟随头部实际高度，
          不再需要 calc(100vh - 手凑常数) */}
      <div className="flex flex-col lg:h-dvh">
        <Navbar />

        <main className="flex-1 flex flex-col min-h-0">
          <MapExplorer
            markers={markers}
            center={defaultCenter}
            mapDecorations={mapDecorations}
            asideDecor={asideDecor}
            showHud={showHud}
            initialView={showVisitorMap ? initialView : "photos"}
            showVisitorMap={showVisitorMap}
            visitorDefaultTheme={visitorDefaultTheme}
          />
        </main>
      </div>

      <Footer />
    </div>
  );
}
