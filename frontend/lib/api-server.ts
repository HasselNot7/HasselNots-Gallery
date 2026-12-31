const API_BASE = "http://127.0.0.1:8001";

export interface PhotoFilters {
  camera?: string;
  lens?: string;
  location?: string;
}

export async function fetchYears(filters?: PhotoFilters): Promise<string[]> {
  try {
    const params = new URLSearchParams();
    if (filters?.camera) params.set("camera", filters.camera);
    if (filters?.lens) params.set("lens", filters.lens);
    if (filters?.location) params.set("location", filters.location);
    const qs = params.toString();
    const res = await fetch(`${API_BASE}/api/photos/years${qs ? `?${qs}` : ""}`, { next: { revalidate: 30 } });
    if (!res.ok) return [];
    const data = await res.json();
    return data.months || data.years || [];
  } catch {
    return [];
  }
}

const IMG_BASE = "";

export interface Photo {
  id: number;
  filename: string;
  original_filename: string;
  title: string;
  description: string;
  shoot_time: string | null;
  camera_model: string;
  camera_make?: string;
  lens_model: string;
  lens_make?: string;
  focal_length: string;
  aperture: string;
  shutter_speed: string;
  iso: string;
  latitude: number | null;
  longitude: number | null;
  altitude: number | null;
  location_name: string;
  original_latitude: number | null;
  original_longitude: number | null;
  image_width: number;
  image_height: number;
  views: number;
  album_id: number | null;
  is_published: boolean;
  image_url?: string;
  thumb_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Album {
  id: number;
  slug: string;
  title: string;
  description: string;
  cover_photo_id: number | null;
  cover_thumb_url?: string;
  photo_count: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: number;
  photo_id: number | null;
  article_id: number | null;
  author: string;
  content: string;
  created_at: string;
}

export interface Article {
  id: number;
  slug: string;
  title: string;
  content_md: string;
  content_html: string;
  excerpt: string;
  tags: string;
  cover_photo_id: number | null;
  views: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export function getPhotoImageUrl(id: number, thumb: boolean = false): string {
  const endpoint = thumb ? "thumbnail" : "image";
  return `${IMG_BASE}/api/photos/${id}/${endpoint}`;
}

/** 优先使用后端返回的 R2 直连地址（省掉 302 跳转），缺失或未发布时回退 /api/photos/{id}/... */
export function resolvePhotoUrl(
  photo: { id: number; image_url?: string | null; thumb_url?: string | null },
  thumb: boolean = false,
): string {
  const direct = thumb ? photo.thumb_url : photo.image_url;
  return direct || getPhotoImageUrl(photo.id, thumb);
}

export interface PhotoNeighbor {
  id: number;
  title: string;
  thumb_url: string;
}

export interface PhotoAlbumRef {
  id: number;
  slug: string;
  title: string;
}

export interface RelatedPhoto {
  id: number;
  title: string;
  thumb_url: string;
  shoot_time?: string | null;
  camera_model?: string;
  focal_length?: string;
  aperture?: string;
  location_name?: string;
}

export interface PhotoContext {
  prev: PhotoNeighbor | null;
  next: PhotoNeighbor | null;
  album: PhotoAlbumRef | null;
  related?: RelatedPhoto[];
  related_label?: string;
  related_href?: string;
}

export interface SpotlightData {
  total: number;
  latest: {
    id: number;
    title: string;
    focal_length: string;
    iso: string;
    aperture: string;
    shutter_speed: string;
    camera_model: string;
    location_name: string;
    thumb_url: string;
  } | null;
  random_id: number | null;
}

export interface EquipmentStat {
  name: string;
  count: number;
}

/** 一件器材：gear 表的元数据 + 从照片算出来的实际用量 */
export interface GearUsage {
  id: number;
  kind: "camera" | "lens";
  brand: string;
  model: string;
  label: string;
  note: string;
  focal_range: string;
  max_aperture: string;
  has_image: boolean;
  photos: number;
  share: number;
  /** 与 EquipmentStats.months 同长的近 12 个月出片数 */
  series: number[];
  first_shot: string;
  last_shot: string;
}

export interface EquipmentStats {
  total_photos: number;
  cameras: EquipmentStat[];
  lenses: EquipmentStat[];
  focal_lengths: EquipmentStat[];
  apertures: EquipmentStat[];
  iso_ranges: EquipmentStat[];
  shutter_ranges: EquipmentStat[];
  camera_brands: EquipmentStat[];
  lens_brands: EquipmentStat[];
  yearly: EquipmentStat[];
  months: string[];
  gear: GearUsage[];
}

const _empty_stats: EquipmentStats = {
  total_photos: 0,
  cameras: [],
  lenses: [],
  focal_lengths: [],
  apertures: [],
  iso_ranges: [],
  shutter_ranges: [],
  camera_brands: [],
  lens_brands: [],
  yearly: [],
  months: [],
  gear: [],
};

export async function fetchEquipmentStats(): Promise<EquipmentStats> {
  try {
    const res = await fetch(`${API_BASE}/api/stats/equipment`, { next: { revalidate: 60 } });
    if (!res.ok) return _empty_stats;
    const data = (await res.json()) as Partial<EquipmentStats>;
    // 后端没起来的字段一律补空数组：老缓存或半新半旧的响应不该让页面炸
    return { ..._empty_stats, ...data, gear: data.gear ?? [] };
  } catch {
    return _empty_stats;
  }
}

export async function fetchPhotos(
  publishedOnly: boolean = true,
  skip: number = 0,
  limit: number = 12,
  filters?: PhotoFilters,
): Promise<{ items: Photo[]; total: number }> {
  const params = new URLSearchParams({
    published_only: String(publishedOnly),
    skip: String(skip),
    limit: String(limit),
  });
  if (filters?.camera) params.set("camera", filters.camera);
  if (filters?.lens) params.set("lens", filters.lens);
  if (filters?.location) params.set("location", filters.location);
  const res = await fetch(`${API_BASE}/api/photos?${params.toString()}`, {
    next: { revalidate: 30 },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchPhotoContext(id: number): Promise<PhotoContext> {
  try {
    const res = await fetch(`${API_BASE}/api/photos/${id}/context`, { cache: "no-store" });
    if (!res.ok) return { prev: null, next: null, album: null, related: [] };
    return res.json();
  } catch {
    return { prev: null, next: null, album: null, related: [] };
  }
}

export async function fetchSpotlight(): Promise<SpotlightData> {
  try {
    const res = await fetch(`${API_BASE}/api/photos/spotlight`, { next: { revalidate: 30 } });
    if (!res.ok) return { total: 0, latest: null, random_id: null };
    return res.json();
  } catch {
    return { total: 0, latest: null, random_id: null };
  }
}

export async function fetchGeotaggedPhotos(): Promise<Photo[]> {
  const res = await fetch(`${API_BASE}/api/photos/geotagged`, {
    next: { revalidate: 60 },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchPhoto(id: number): Promise<Photo> {
  const res = await fetch(`${API_BASE}/api/photos/${id}`, {
    next: { revalidate: 15 },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchArticles(): Promise<Article[]> {
  const res = await fetch(`${API_BASE}/api/articles?published_only=true`, {
    next: { revalidate: 30 },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchArticle(slug: string): Promise<Article> {
  const res = await fetch(`${API_BASE}/api/articles/${slug}`, {
    next: { revalidate: 30 },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchAlbums(): Promise<Album[]> {
  const res = await fetch(`${API_BASE}/api/albums?published_only=true`, {
    next: { revalidate: 30 },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchAlbumPhotos(albumId: number): Promise<Photo[]> {
  const res = await fetch(
    `${API_BASE}/api/photos?published_only=true&album_id=${albumId}&skip=0&limit=100`,
    { next: { revalidate: 30 } }
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()).items;
}

export interface SiteSettings {
  hero_title: string;
  hero_description: string;
  site_tagline: string;
  site_title: string;
  site_name: string;
  hero_side_label: string;
  hero_side_brand: string;
  footer_title: string;
  footer_copyright: string;
  hero_icon: string;
  hero_icon_url: string;
  bg_color1: string;
  bg_color2: string;
  bg_color3: string;
  bg_color4: string;
  bg_color5: string;
  bg_color6: string;
  bg_base: string;
  water_ink1: string;
  water_ink2: string;
  water_ink_top: string;
  water_strength: string;
  hero_gradient_size: string;
  hero_gradient_count: string;
  hero_speed: string;
  hero_color1_weight: string;
  hero_color2_weight: string;
  show_hero_grain: string;
  hero_grain_intensity: string;
  show_hero_decorations: string;
  show_hero_shader: string;
  show_water_ripple: string;
  hero_autoplay_sec: string;
  hero_deck_count: string;
  allow_comments: string;
  show_download_button: string;
  show_frame_button: string;
  show_scroll_progress: string;
  scroll_progress_color: string;
  site_theme_mode: string;
  show_theme_toggle: string;
  show_new_year_splash: string;
  home_footprints_blueprint_mode: string;
  home_footprints_landmarks: string;
  home_equipment_blueprint: string;
  home_equipment_blueprint_brand: string;
  home_equipment_blueprint_focal: string;
  home_equipment_blueprint_aperture: string;
  home_blueprint_opacity: string;
  show_optical_bench: string;
  optical_bench_default_preset: string;
  optical_bench_multifield: string;
  show_photo_lens_blueprint: string;
  social_github: string;
  social_instagram: string;
  social_email: string;
  show_visitor_map: string;
  visitor_map_default_theme: string;
  gps_privacy_mode: string;
}

/**
 * 站点设置默认值的唯一前端来源，逐字对应 backend/defaults.py 的 DEFAULTS。
 * 后端不可达时 fetchSettings 用它兜底，后台表单初值与「重置」也用它。
 */
export const DEFAULT_SETTINGS: SiteSettings = {
  hero_title: "Precision Capture.\nTimeless Frames.",
  hero_description: "A curated collection of photographic works — each frame capturing the interplay of light, geometry, and fleeting moments across the globe.",
  site_tagline: "Precision photography portfolio. Every frame tells a story.",
  site_title: "HasselNot's Gallery",
  site_name: "Art",
  hero_side_label: "Collection",
  hero_side_brand: "HasselNot",
  footer_title: "HASSELNOT'S GALLERY",
  footer_copyright: "© {year} HASSELNOT'S GALLERY. All rights reserved.",
  hero_icon: "photo_camera",
  hero_icon_url: "",
  bg_color1: "#141414",
  bg_color2: "#2b2b2b",
  bg_color3: "#3a3a3a",
  bg_color4: "#262626",
  bg_color5: "#4d4d4d",
  bg_color6: "#1c1c1c",
  bg_base: "#141414",
  water_ink1: "#171717",
  water_ink2: "#0a0a0a",
  water_ink_top: "0.15",
  water_strength: "1.0",
  hero_gradient_size: "0.85",
  hero_gradient_count: "12.0",
  hero_speed: "1.1",
  hero_color1_weight: "1.0",
  hero_color2_weight: "1.3",
  show_hero_grain: "true",
  hero_grain_intensity: "0.018",
  show_hero_decorations: "true",
  show_hero_shader: "true",
  show_water_ripple: "true",
  hero_autoplay_sec: "7",
  hero_deck_count: "5",
  allow_comments: "true",
  show_download_button: "true",
  show_frame_button: "true",
  show_scroll_progress: "true",
  scroll_progress_color: "#d3542e",
  site_theme_mode: "light",
  show_theme_toggle: "true",
  show_new_year_splash: "true",
  home_footprints_blueprint_mode: "auto",
  home_footprints_landmarks: "",
  home_equipment_blueprint: "cine_dzofilm",
  home_equipment_blueprint_brand: "DZOFILM",
  home_equipment_blueprint_focal: "45",
  home_equipment_blueprint_aperture: "T2.1",
  home_blueprint_opacity: "0.16",
  show_optical_bench: "true",
  optical_bench_default_preset: "art-35-14",
  optical_bench_multifield: "true",
  show_photo_lens_blueprint: "true",
  social_github: "",
  social_instagram: "",
  social_email: "",
  show_visitor_map: "true",
  visitor_map_default_theme: "light",
  gps_privacy_mode: "exact",
};

/** 装饰性动效开关：只有显式 "false" 才算关，字段缺失/空串/旧数据一律退化为开 */
export const isOn = (v?: string) => v !== "false";

/** HUD 工业风装饰的唯一开关（首页 Hero、图库页、地图页共用），取不到设置时按「开」处理 */
export function hudDecorationsEnabled(s?: SiteSettings | null): boolean {
  return isOn(s?.show_hero_decorations);
}

export async function fetchSettings(): Promise<SiteSettings> {
  try {
    const res = await fetch(`${API_BASE}/api/settings`, { next: { revalidate: 30 } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function fetchYearReview(year = "latest"): Promise<unknown | null> {
  try {
    const res = await fetch(`${API_BASE}/api/stats/year-review?year=${encodeURIComponent(year)}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}
