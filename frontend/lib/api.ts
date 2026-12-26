const API_BASE = "";

interface FetchOptions extends RequestInit {
  token?: string;
}

async function fetcher<T>(url: string, options: FetchOptions = {}): Promise<T> {
  const { token, ...init } = options;
  const headers: Record<string, string> = {
    ...(init.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${url}`, { ...init, headers });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || `HTTP ${res.status}`);
  }

  return res.json();
}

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

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface AdminUser {
  id: number;
  username: string;
  is_admin: boolean;
}

export async function fetchUsers(): Promise<AdminUser[]> {
  return fetcher<AdminUser[]>("/api/auth/users", { token: getToken() ?? undefined });
}

export async function createUser(username: string, password: string): Promise<AdminUser> {
  return fetcher<AdminUser>("/api/auth/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
    token: getToken() ?? undefined,
  });
}

export async function deleteUser(id: number): Promise<void> {
  await fetcher<{ ok: boolean }>(`/api/auth/users/${id}`, {
    method: "DELETE",
    token: getToken() ?? undefined,
  });
}

export function getPhotoImageUrl(id: number, thumb: boolean = false, token?: string): string {
  const endpoint = thumb ? "thumbnail" : "image";
  const base = `${API_BASE}/api/photos/${id}/${endpoint}`;
  // <img> 标签无法携带 Authorization 头，未发布图片的受控访问走 ?token=
  return token ? `${base}?token=${encodeURIComponent(token)}` : base;
}

export function getPhotoCanvasSourceUrl(id: number, token?: string, thumb = false): string {
  const params = new URLSearchParams();
  if (token) params.set("token", token);
  if (thumb) params.set("thumb", "1");
  const qs = params.toString();
  return `${API_BASE}/api/photos/${id}/canvas-source${qs ? `?${qs}` : ""}`;
}

export function resolvePhotoUrl(
  photo: { id: number; image_url?: string | null; thumb_url?: string | null },
  thumb: boolean = false,
): string {
  const direct = thumb ? photo.thumb_url : photo.image_url;
  return direct || getPhotoImageUrl(photo.id, thumb);
}

/** 后台器材表的一行（GET /api/gear）。封面只给 has_image，存储键不出后端。 */
export interface GearItem {
  id: number;
  kind: "camera" | "lens";
  brand: string;
  model: string;
  label: string;
  note: string;
  focal_range: string;
  max_aperture: string;
  has_image: boolean;
  has_full_image: boolean;
  created_at: string;
  updated_at: string;
}

/** GET /api/gear/detected 的一行：照片里真实出现过的型号与建议值 */
export interface DetectedGear {
  kind: "camera" | "lens";
  model: string;
  photos: number;
  known: boolean;
  gear_id: number | null;
  suggested_brand: string;
  suggested_focal_range: string;
  suggested_max_aperture: string;
}

export function getGearImageUrl(id: number): string {
  return `${API_BASE}/api/gear/${id}/image`;
}

/** 原图（字节原样存档那张），后台缩略图点它 */
export function getGearFullImageUrl(id: number): string {
  return `${API_BASE}/api/gear/${id}/image/full`;
}

export async function fetchPhotos(publishedOnly: boolean = true): Promise<Photo[]> {
  const all: Photo[] = [];
  const pageSize = 100;
  let skip = 0;
  for (;;) {
    const data = await fetcher<{ items: Photo[]; total: number }>(
      `/api/photos?published_only=${publishedOnly}&skip=${skip}&limit=${pageSize}`
    );
    all.push(...data.items);
    if (all.length >= data.total) break;
    skip += pageSize;
  }
  return all;
}

export async function fetchGeotaggedPhotos(): Promise<Photo[]> {
  return fetcher<Photo[]>("/api/photos/geotagged");
}

export async function fetchPhoto(id: number): Promise<Photo> {
  return fetcher<Photo>(`/api/photos/${id}`);
}

export async function login(username: string, password: string): Promise<TokenResponse> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    throw new Error("Invalid credentials");
  }
  return res.json();
}

export async function register(username: string, password: string): Promise<AdminUser> {
  return fetcher<AdminUser>("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
}

export async function grantAdmin(id: number): Promise<AdminUser> {
  return fetcher<AdminUser>(`/api/auth/users/${id}/grant`, {
    method: "POST",
    token: getToken() ?? undefined,
  });
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("gallery_token");
}

export function setToken(token: string) {
  localStorage.setItem("gallery_token", token);
  notifyAuth();
}

export function clearToken() {
  localStorage.removeItem("gallery_token");
  notifyAuth();
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

/* 登录态订阅源：token 只存在 localStorage，靠这个 listener 集合通知各消费组件，
 * 免得每个组件在 useEffect 里 setAuthed(isAuthenticated())（render 后同步 setState）。 */
const authListeners = new Set<() => void>();

function notifyAuth() {
  authListeners.forEach((l) => l());
}

export function subscribeAuth(onChange: () => void) {
  authListeners.add(onChange);
  return () => {
    authListeners.delete(onChange);
  };
}

export const getAuthSnapshot = () => isAuthenticated();

/** 服务端一律视为未登录：与 SSR 首帧一致，避免水合告警 */
export const getAuthServerSnapshot = () => false;

export async function verifyAuth(): Promise<boolean> {
  const token = getToken();
  if (!token) return false;
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}
