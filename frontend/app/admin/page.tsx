"use client";

import {
  type ComponentProps,
  type HTMLAttributes,
  type ReactElement,
  type RefCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import piexif from "piexifjs";
import {
  Button,
  Card,
  Checkbox,
  Chip,
  DateField,
  DateRangePicker,
  Drawer,
  EmptyState,
  Input,
  Label,
  Link as HeroLink,
  ListBox,
  Modal,
  Radio,
  RadioGroup,
  RangeCalendar,
  SearchField,
  Select,
  Skeleton,
  Spinner,
  Switch,
  TextField,
  TextArea,
  Toast,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  toast,
  useOverlayState,
  type DateRange,
  type DateValue,
} from "@heroui/react";
import {
  Photo,
  Album,
  getPhotoImageUrl,
  getToken,
  clearToken,
  verifyAuth,
  fetchUsers,
  createUser,
  deleteUser,
  grantAdmin,
  AdminUser,
} from "@/lib/api";
import { DEFAULT_SETTINGS, type Article, type SiteSettings } from "@/lib/api-server";
import { applySiteDefaultTheme, normalizeThemePreference } from "@/lib/theme";
import { FALLBACK_LAYER_NAME, schemeThumb, TILE_LAYERS } from "@/lib/mapLayers";
import { DEFAULT_MAP_CONFIG, invalidateMapConfigCache, type MapConfig } from "@/lib/map-config";
import MapSettingsPanel from "@/components/admin/MapSettingsPanel";
import Navbar from "@/components/Navbar";
import GearPanel from "@/components/admin/GearPanel";
import OverviewPanel, { type PhotoQuickFilter } from "@/components/admin/OverviewPanel";
import SiteSettingsPanel from "@/components/admin/SiteSettingsPanel";
import CommentsPanel from "@/components/admin/CommentsPanel";
import BatchLocationModal from "@/components/admin/BatchLocationModal";
import PhotoPickerModal from "@/components/admin/PhotoPickerModal";
import VisitorWorldMap from "@/components/VisitorWorldMap";
import { AreaTrendChart } from "@/components/gear/Charts";

const API_BASE = "";

function adminPhotoUrl(id: number, thumb = true): string {
  const token = getToken();
  return getPhotoImageUrl(id, thumb, token ?? undefined);
}

/** 已发布照片直接走 R2 CDN 缩略图（省 302 跳转），未发布照片走鉴权 ?token= 路径 */
function adminPhotoThumb(photo: Photo): string {
  if (photo.is_published && photo.thumb_url) return photo.thumb_url;
  return adminPhotoUrl(photo.id, true);
}

function extractExifSegment(arrayBuffer: ArrayBuffer): string {
  const bytes = new Uint8Array(arrayBuffer);
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset++;
      continue;
    }
    const marker = bytes[offset + 1];
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd9)) {
      offset += 2;
      continue;
    }
    const segLen = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (offset + 2 + segLen > bytes.length) break;
    if (
      marker === 0xe1 &&
      offset + 10 <= bytes.length &&
      bytes[offset + 4] === 0x45 &&
      bytes[offset + 5] === 0x78 &&
      bytes[offset + 6] === 0x69 &&
      bytes[offset + 7] === 0x66
    ) {
      const exifBytes = bytes.slice(offset + 4, offset + 2 + segLen);
      let bin = "";
      for (let i = 0; i < exifBytes.length; i++) {
        bin += String.fromCharCode(exifBytes[i]);
      }
      return btoa(bin);
    }
    offset += 2 + segLen;
  }
  return "";
}

/** 后端把人类可读的原因塞在 error.message 的 detail 字段里，取不出来时回退到兜底文案 */
function apiErrorMessage(err: unknown, fallback: string) {
  const msg = err instanceof Error ? err.message : "";
  return msg.replace(/^.*"detail":"([^"]+)".*$/, "$1") || fallback;
}

/** piexif 运行时用数字 tag 作 IFD 的键，而 @types/piexifjs 声明的是具名键，
 *  所以入口收成 unknown、内部按实际形状收敛，不再整颗 dict 用 any。 */
type ExifGroups = Record<string, Record<number, unknown>>;

function buildExifJson(input: unknown): Record<string, unknown> {
  const dict = (input ?? {}) as ExifGroups;
  const out: Record<string, unknown> = {};
  const t0 = dict["0th"] || {};
  const ex = dict["Exif"] || {};
  const clean = (v: unknown) => String(v).replace(/\x00/g, "").trim();

  if (t0[271]) out.make = clean(t0[271]);
  if (t0[272]) out.model = clean(t0[272]);
  if (ex[36867] !== undefined) out.datetime_original = clean(ex[36867]);
  if (ex[36868] !== undefined) out.datetime_digitized = clean(ex[36868]);
  if (ex[33434] !== undefined) out.exposure_time = Array.isArray(ex[33434]) ? ex[33434][0] / ex[33434][1] : Number(ex[33434]);
  if (ex[33437] !== undefined) out.f_number = Array.isArray(ex[33437]) ? ex[33437][0] / ex[33437][1] : Number(ex[33437]);
  if (ex[37386] !== undefined) out.focal_length = Array.isArray(ex[37386]) ? ex[37386][0] / ex[37386][1] : Number(ex[37386]);
  if (ex[34855] !== undefined) out.iso = Number(ex[34855]);
  if (ex[42036] !== undefined) out.lens_model = clean(ex[42036]);
  // 0xA433 LensMake、0xA432 LensSpecification：副厂头装在 Sony 上时 LensMake 是空的，
  // 后端会退回按型号猜品牌，但焦段和最大光圈只有这个 tag 里有
  if (ex[42035] !== undefined) out.lens_make = clean(ex[42035]);
  if (ex[42034] !== undefined) out.lens_spec = ex[42034];
  return out;
}

function LabeledInput({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <TextField className="w-full" value={value} onChange={onChange}>
      <Label className="text-label-caps text-outline">{label}</Label>
      <Input type={type} placeholder={placeholder} />
    </TextField>
  );
}

function MapSectionHeading({ title }: { title: string }) {
  return <h3 className="mb-3 text-[13px] font-medium text-on-surface">{title}</h3>;
}

/** 时间戳 → 本地日历日序号（yyyymmdd）。与列表里 formatDate 同一口径，UTC 偏移不会把边界照片挪一天 */
const dayKey = (d: string | null) => {
  if (!d) return 0;
  const t = new Date(d);
  return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate();
};

const calendarDayKey = (d: DateValue) => d.year * 10000 + d.month * 100 + d.day;

function LabeledTextarea({
  label,
  value,
  onChange,
  rows = 3,
  placeholder,
  mono = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
  mono?: boolean;
}) {
  return (
    <TextField className="w-full" value={value} onChange={onChange}>
      <Label className="text-label-caps text-outline">{label}</Label>
      <TextArea rows={rows} placeholder={placeholder} className={mono ? "font-mono" : ""} />
    </TextField>
  );
}

type TabId =
  | "overview"
  | "settings"
  | "upload"
  | "photos"
  | "blog"
  | "comments"
  | "map"
  | "albums"
  | "gear"
  | "analytics"
  | "services"
  | "users";

type NavItem = { id: TabId; label: string; icon: string };

/** OSM 两套瓦片主机，与 backend/routes/services.py 的 OSM_SOURCES 对应 */
const OSM_SOURCE_OPTIONS = [
  {
    value: "de",
    label: "德国镜像",
    host: "tile.openstreetmap.de",
    note: "FOSSGIS 镜像",
    warn: "",
  },
  {
    value: "official",
    label: "官方域名",
    host: "tile.openstreetmap.org",
    note: "OSM 官方瓦片服务",
    warn: "大陆不可用",
  },
];

/* 后台各面板从 /api 拿到的形状。此前一律用 any，渲染处只能再逐个 (x: any) 标注。 */
interface ServiceStatus {
  name: string;
  url: string;
  ok: boolean | null;
  latency_ms: number | null;
  detail: string;
  checking?: boolean;
}

interface ServicesReport {
  services: ServiceStatus[];
  ok_count: number;
  total: number;
  checked_at: string;
}

/** GET /api/secrets 的一项。后端只给状态与长度，值本身从不出现在响应里。 */
interface CredentialStatus {
  env_key: string;
  label: string;
  secret: boolean;
  required: boolean;
  visibility: "server" | "client";
  storage: "env" | "db";
  configured: boolean;
  length: number;
  source: "env_file" | "os_environ" | "db" | "unset";
  shadowed: boolean;
  used_by: string[];
  effect_if_missing: string;
  effect_if_rotated: string;
  restart_required: boolean;
  change_howto: string;
  provider_console: string;
}

interface VerifyResult {
  ok: boolean | null;
  detail: string;
}

interface AnalyticsReport {
  today_pv: number;
  today_uv: number;
  week_pv: number;
  total_pv: number;
  total_uv: number;
  daily: { date: string; pv: number }[];
  top_pages: { path: string; count: number }[];
  top_photos: { id: number; title: string; views: number }[];
  top_articles: { slug: string; title: string; views: number }[];
}

const PRIMARY_TABS: NavItem[] = [
  { id: "overview", label: "工作台", icon: "dashboard" },
  { id: "upload", label: "上传照片", icon: "cloud_upload" },
  { id: "photos", label: "照片管理", icon: "photo_library" },
  { id: "albums", label: "相册", icon: "photo_album" },
  { id: "gear", label: "器材", icon: "photo_camera" },
  { id: "blog", label: "笔记", icon: "article" },
  { id: "settings", label: "站点设置", icon: "settings" },
  { id: "comments", label: "评论", icon: "forum" },
  { id: "map", label: "地图", icon: "map" },
];

const MORE_TABS: NavItem[] = [
  { id: "analytics", label: "访问分析", icon: "monitoring" },
  { id: "services", label: "服务检测", icon: "monitor_heart" },
  { id: "users", label: "管理员", icon: "group" },
];

/**
 * 列表列宽。标题是唯一的弹性列（flex-1 + min-w-0，否则 grid/flex 的 min-width:auto
 * 会让长标题撑破轨道、truncate 失效），其余列固定宽度不随容器拉伸。
 */
const PHOTO_COL = {
  check: "w-6 shrink-0",
  preview: "w-16 shrink-0",
  title: "flex-1 min-w-0",
  date: "w-48 shrink-0",
  status: "w-24 shrink-0",
  actions: "w-36 shrink-0 flex justify-end gap-2",
};

const MORE_EXPANDED_KEY = "admin-nav-more-expanded";
const NAV_COLLAPSED_KEY = "admin-nav-collapsed";

// localStorage 是外部状态：用 useSyncExternalStore 读取，服务端快照固定为 false，
// 使 SSR 首帧与 hydration 一致，同时仍能在客户端恢复上次的偏好。
function makeNavPref(key: string) {
  const listeners = new Set<() => void>();
  return {
    read: () => window.localStorage.getItem(key) === "1",
    readServer: () => false,
    write: (next: boolean) => {
      window.localStorage.setItem(key, next ? "1" : "0");
      listeners.forEach((notify) => notify());
    },
    subscribe: (notify: () => void) => {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
  };
}

const prefMoreExpanded = makeNavPref(MORE_EXPANDED_KEY);
const prefNavCollapsed = makeNavPref(NAV_COLLAPSED_KEY);

const navRowClass = (active: boolean, indent = false, collapsed = false) =>
  [
    "relative flex h-10 w-full items-center gap-3 rounded-lg text-sm transition-colors",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    collapsed ? "justify-center px-0" : indent ? "px-3 pl-11" : "px-3",
    active
      ? "bg-primary/10 text-primary font-medium"
      : "text-on-surface-variant font-normal hover:bg-primary/5 hover:text-primary",
  ].join(" ");

// 鼠标自上而下扫过整列时，0 延迟会让每行都闪一下；400ms 接近原生 title 的手感
const NAV_TOOLTIP_DELAY = 400;

/**
 * Tooltip.Trigger 通过 render 交还给触发元素的属性：与标签名无关的交互属性
 * （role / tabIndex / hover & focus 处理器 / aria-describedby）加一个合并后的 callback ref。
 */
type NavTriggerProps = HTMLAttributes<HTMLElement> & { ref?: RefCallback<HTMLElement> };

/**
 * 折叠态侧栏的悬停提示。
 *
 * 始终渲染这层包裹、只用 isDisabled 决定提示有无：若按 collapsed 条件性增删包裹层，
 * 展开/折叠切换会让按钮重挂载、键盘焦点丢失。
 *
 * 用 render 把触发属性直接给到 <button>/<Link> 本身：Tooltip.Trigger 默认渲染
 * div[role=button][tabindex=0]，既多出一个 tab 停靠点，也打断 flex/w-full 布局。
 */
function NavTip({
  label,
  disabled,
  render,
}: {
  label: string;
  disabled: boolean;
  render: (props: NavTriggerProps) => ReactElement;
}) {
  // Trigger 的泛型只会按它默认的 div 推断，而回传的 props 与宿主标签无关，这里收口一次
  const triggerRender = render as unknown as (props: ComponentProps<"div">) => ReactElement;
  return (
    <Tooltip delay={NAV_TOOLTIP_DELAY} isDisabled={disabled}>
      <Tooltip.Trigger render={triggerRender} />
      <Tooltip.Content showArrow placement="right">
        <Tooltip.Arrow />
        <p>{label}</p>
      </Tooltip.Content>
    </Tooltip>
  );
}

function NavRowContent({
  icon,
  label,
  collapsed,
  badge,
}: {
  icon: string;
  label: string;
  collapsed: boolean;
  badge?: number;
}) {
  return (
    <>
      <span className="material-symbols-outlined text-[20px]">{icon}</span>
      {/* 折叠态保留可读文本给屏幕阅读器；sr-only 是绝对定位，不会占 flex gap */}
      <span className={collapsed ? "sr-only" : "flex-1 text-left truncate"}>{label}</span>
      {!collapsed && badge !== undefined && badge > 0 && (
        <span className="text-[10px] font-mono tabular-nums text-outline">{badge}</span>
      )}
    </>
  );
}

function NavRow({
  icon,
  label,
  active = false,
  indent = false,
  collapsed = false,
  badge,
  onSelect,
  ariaExpanded,
  ariaControls,
}: {
  icon: string;
  label: string;
  active?: boolean;
  indent?: boolean;
  collapsed?: boolean;
  badge?: number;
  onSelect: () => void;
  ariaExpanded?: boolean;
  ariaControls?: string;
}) {
  return (
    <NavTip
      label={label}
      disabled={!collapsed}
      render={(triggerProps) => (
        <button
          {...triggerProps}
          onClick={onSelect}
          aria-current={active ? "page" : undefined}
          aria-expanded={ariaExpanded}
          aria-controls={ariaControls}
          className={navRowClass(active, indent, collapsed)}
        >
          <NavRowContent icon={icon} label={label} collapsed={collapsed} badge={badge} />
        </button>
      )}
    />
  );
}

function NavRowLink({
  icon,
  label,
  href,
  collapsed = false,
}: {
  icon: string;
  label: string;
  href: string;
  collapsed?: boolean;
}) {
  return (
    <NavTip
      label={label}
      disabled={!collapsed}
      render={(triggerProps) => (
        <Link
          {...triggerProps}
          role="link"
          href={href}
          className={navRowClass(false, false, collapsed)}
        >
          <NavRowContent icon={icon} label={label} collapsed={collapsed} />
        </Link>
      )}
    />
  );
}

function NavList({
  activeTab,
  onSelect,
  moreExpanded,
  onToggleMore,
  groupSuffix,
  collapsed = false,
  counts,
}: {
  activeTab: TabId;
  onSelect: (id: TabId) => void;
  moreExpanded: boolean;
  onToggleMore: () => void;
  groupSuffix: string;
  collapsed?: boolean;
  counts?: Partial<Record<TabId, number>>;
}) {
  const groupId = `admin-nav-more-${groupSuffix}`;
  // 分组展开与否只由 moreExpanded 决定：折叠态同样可独立展开/收起，
  // 两种侧栏宽度共用同一份持久化状态。
  const showMoreItems = moreExpanded;

  return (
    <ul className="flex flex-col gap-1">
      {PRIMARY_TABS.map((tab) => (
        <li key={tab.id}>
          <NavRow
            icon={tab.icon}
            label={tab.label}
            active={tab.id === activeTab}
            collapsed={collapsed}
            badge={counts?.[tab.id]}
            onSelect={() => onSelect(tab.id)}
          />
        </li>
      ))}

      <li>
        {collapsed && (
          <div aria-hidden="true" className="my-2 mx-auto w-6 border-t border-border-subtle" />
        )}
        <NavTip
          label="更多功能"
          disabled={!collapsed}
          render={(triggerProps) => (
            <button
              {...triggerProps}
              onClick={onToggleMore}
              aria-label={collapsed ? "更多功能" : undefined}
              aria-expanded={moreExpanded}
              aria-controls={groupId}
              /* 它是开合器（aria-expanded 表达状态），不承担选中：无论折叠还是展开，
                 选中底色都只归子项，否则分组与当前项会同时亮成「两个都被选中」。 */
              className={navRowClass(false, false, collapsed)}
            >
              {/* 折叠态放不下 chevron，改用图标本身表达开/关 */}
              <span className="material-symbols-outlined text-[22px]">
                {collapsed && moreExpanded ? "expand_less" : "more_horiz"}
              </span>
              <span className={collapsed ? "sr-only" : "flex-1 text-left"}>更多功能</span>
              {!collapsed && (
                <span
                  aria-hidden="true"
                  className={`material-symbols-outlined text-[18px] motion-safe:transition-transform motion-safe:duration-200 ${
                    moreExpanded ? "rotate-[270deg]" : "rotate-[90deg]"
                  }`}
                >
                  chevron_right
                </span>
              )}
            </button>
          )}
        />

        <ul id={groupId} className="flex flex-col gap-1" hidden={!showMoreItems}>
          {MORE_TABS.map((tab) => (
            <li key={tab.id}>
              <NavRow
                icon={tab.icon}
                label={tab.label}
                indent
                collapsed={collapsed}
                active={tab.id === activeTab}
                onSelect={() => onSelect(tab.id)}
              />
            </li>
          ))}
        </ul>
      </li>
    </ul>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState("");
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploadAlbumId, setUploadAlbumId] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [compressEnabled, setCompressEnabled] = useState(true);
  const [targetSizeMb, setTargetSizeMb] = useState(3.0);

  const [settings, setSettings] = useState<SiteSettings>({ ...DEFAULT_SETTINGS });
  const [savedSettings, setSavedSettings] = useState<SiteSettings>({ ...DEFAULT_SETTINGS });
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [iconUploading, setIconUploading] = useState(false);

  const [editingPhoto, setEditingPhoto] = useState<Photo | null>(null);
  const [editForm, setEditForm] = useState<Record<string, string>>({});
  const [photoSaving, setPhotoSaving] = useState(false);
  const [editAiLoading, setEditAiLoading] = useState(false);
  const [editAiResult, setEditAiResult] = useState<{
    titles: string[];
    description: string;
    model: string;
  } | null>(null);
  const [editAiHint, setEditAiHint] = useState("");
  const editAiAbortRef = useRef<AbortController | null>(null);
  const [batchAiConfirm, setBatchAiConfirm] = useState(false);
  const [batchAiDesc, setBatchAiDesc] = useState(false);
  const [batchAiProgress, setBatchAiProgress] = useState<{ done: number; total: number } | null>(null);
  const batchAiCancelRef = useRef(false);
  const batchAiAbortRef = useRef<AbortController | null>(null);
  const photoModalState = useOverlayState({
    isOpen: !!editingPhoto,
    onOpenChange: (open) => {
      if (!open) {
        editAiAbortRef.current?.abort();
        setEditAiLoading(false);
        setEditAiResult(null);
        setEditAiHint("");
        setEditingPhoto(null);
      }
    },
  });

  const [articles, setArticles] = useState<Article[]>([]);
  const [articleModal, setArticleModal] = useState<null | { editing: boolean; article?: Article }>(null);
  const [articleForm, setArticleForm] = useState<Record<string, string>>({
    slug: "",
    title: "",
    excerpt: "",
    tags: "",
    cover_photo_id: "",
    content_md: "",
  });
  const [articleSaving, setArticleSaving] = useState(false);
  const articleModalState = useOverlayState({
    isOpen: !!articleModal,
    onOpenChange: (open) => {
      if (!open) setArticleModal(null);
    },
  });

  const [albums, setAlbums] = useState<Album[]>([]);
  const [albumModal, setAlbumModal] = useState<null | { editing: boolean; album?: Album }>(null);
  const [albumForm, setAlbumForm] = useState<Record<string, string>>({
    slug: "",
    title: "",
    description: "",
    cover_photo_id: "",
  });
  const [albumSaving, setAlbumSaving] = useState(false);
  const albumModalState = useOverlayState({
    isOpen: !!albumModal,
    onOpenChange: (open) => {
      if (!open) setAlbumModal(null);
    },
  });

  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [settingsSection, setSettingsSection] = useState<"all" | "identity" | "hero" | "shader" | "water" | "blueprints" | "features" | "ai">("all");
  const navDrawerState = useOverlayState();
  const moreExpanded = useSyncExternalStore(
    prefMoreExpanded.subscribe,
    prefMoreExpanded.read,
    prefMoreExpanded.readServer
  );
  const navCollapsed = useSyncExternalStore(
    prefNavCollapsed.subscribe,
    prefNavCollapsed.read,
    prefNavCollapsed.readServer
  );
  const toggleMore = () => prefMoreExpanded.write(!moreExpanded);
  const toggleNavCollapsed = () => prefNavCollapsed.write(!navCollapsed);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [me, setMe] = useState<AdminUser | null>(null);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [userSaving, setUserSaving] = useState(false);
  const [userError, setUserError] = useState("");

  const [analytics, setAnalytics] = useState<AnalyticsReport | null>(null);

  const [services, setServices] = useState<ServicesReport | null>(null);
  const [servicesLoading, setServicesLoading] = useState(false);
  const [fullCheckDone, setFullCheckDone] = useState(false);

  /* 「地图」面板的密钥状态芯片读这份盘点（backend/credentials.py 那张表） */
  const [creds, setCreds] = useState<CredentialStatus[] | null>(null);

  /* 「地图」面板：底图密钥 */
  const [cartoKey, setCartoKey] = useState("");
  const [cartoDirty, setCartoDirty] = useState(false);
  const [cartoSaving, setCartoSaving] = useState(false);
  const [cartoVerifying, setCartoVerifying] = useState(false);
  const [cartoVerify, setCartoVerify] = useState<VerifyResult | null>(null);

  /* 「地图」面板：高德地图 Web 服务 Key（地名搜索增强） */
  const [amapKey, setAmapKey] = useState("");
  const [amapDirty, setAmapDirty] = useState(false);
  const [amapSaving, setAmapSaving] = useState(false);
  const [amapVerifying, setAmapVerifying] = useState(false);
  const [amapVerify, setAmapVerify] = useState<VerifyResult | null>(null);
  const [regeocoding, setRegeocoding] = useState(false);

  /* 「地图」面板：站点默认底图 + OSM 瓦片源 */
  const [mapCfg, setMapCfg] = useState<MapConfig | null>(null);
  const [mapCfgSaving, setMapCfgSaving] = useState(false);

  const SERVICE_DEFS = [
    { name: "SQLite Database", url: "本地 database.gallery.db" },
    { name: "Cloudflare R2 (S3 API)", url: "r2.cloudflarestorage.com" },
    { name: "R2 Public (r2.dev)", url: "r2.dev 公开子域" },
    { name: "Bing Map Tiles", url: "dynamic.t0.tiles.ditu.live.com" },
    { name: "Bing Satellite Tiles", url: "ecn.t0.tiles.virtualearth.net" },
    { name: "OSM Tiles", url: "https://tile.openstreetmap.org" },
    { name: "CARTO Light Tiles", url: "https://basemaps.cartocdn.com" },
    { name: "CARTO Dark Tiles", url: "https://basemaps.cartocdn.com" },
    { name: "Esri Satellite Tiles", url: "server.arcgisonline.com" },
    { name: "Esri Roads Overlay", url: "server.arcgisonline.com" },
    { name: "Esri Labels Overlay", url: "server.arcgisonline.com" },
    { name: "Gaode Street Tiles", url: "webrd01.is.autonavi.com" },
    { name: "Gaode Satellite Tiles", url: "webst01.is.autonavi.com" },
    { name: "Gaode Label Overlay", url: "webst01.is.autonavi.com" },
    { name: "Nominatim Reverse Geocode", url: "nominatim.openstreetmap.org" },
    { name: "BigDataCloud Geocode", url: "api.bigdatacloud.net" },
    { name: "Open-Meteo Geocoding", url: "geocoding-api.open-meteo.com" },
    { name: "Photon Geocoding", url: "photon.komoot.io" },
    { name: "Google Fonts CDN", url: "fonts.googleapis.com" },
    { name: "Material Symbols CDN", url: "fonts.googleapis.com" },
  ];

  const displayServices: ServiceStatus[] = services
    ? services.services
    : SERVICE_DEFS.map((d) => ({ ...d, ok: null, latency_ms: null, detail: "" }));

  const cartoCred = creds?.find((c) => c.env_key === "carto_api_key") ?? null;
  const amapCred = creds?.find((c) => c.env_key === "amap_api_key") ?? null;

  const savedLayer = mapCfg?.default_map_layer ?? "";
  const layerKnown = TILE_LAYERS.some((l) => l.name === savedLayer);

  const [sortBy, setSortBy] = useState<"shoot" | "upload">("shoot");
  const [photoView, setPhotoView] = useState<"grid" | "list">("grid");

  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [albumFilter, setAlbumFilter] = useState<string>("all");
  const [gpsFilter, setGpsFilter] = useState<"all" | "with" | "without">("all");
  const [unnamedOnly, setUnnamedOnly] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange | null>(null);
  const [batchConfirmDelete, setBatchConfirmDelete] = useState(false);
  const [batchAlbumTarget, setBatchAlbumTarget] = useState<string>("");
  const [batchLocationOpen, setBatchLocationOpen] = useState(false);
  const [editLocationOpen, setEditLocationOpen] = useState(false);
  const [commentsCount, setCommentsCount] = useState<number | undefined>(undefined);
  const [pickerMode, setPickerMode] = useState<null | "albumCover" | "articleCover" | "articleInsert">(null);
  const [articleViewMode, setArticleViewMode] = useState<"edit" | "split">("edit");
  const [articlePreviewHtml, setArticlePreviewHtml] = useState("");
  const [articlePreviewLoading, setArticlePreviewLoading] = useState(false);
  const [batchBusy, setBatchBusy] = useState(false);
  const [gearList, setGearList] = useState<
    Array<{
      id: number;
      kind: "camera" | "lens";
      brand: string;
      model: string;
      label: string;
      focal_range: string;
      max_aperture: string;
    }>
  >([]);

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    (async () => {
      const valid = await verifyAuth();
      if (!valid) {
        clearToken();
        router.push("/login");
        return;
      }
      const sp = new URLSearchParams(window.location.search);
      const qTab = sp.get("tab") as TabId | null;
      if (qTab && ["overview", "upload", "photos", "albums", "gear", "blog", "settings", "comments", "map", "analytics", "services", "users"].includes(qTab)) {
        setActiveTab(qTab);
      }
      const qSection = sp.get("section");
      if (qSection && ["all", "identity", "hero", "shader", "water", "blueprints", "features", "ai"].includes(qSection)) {
        setSettingsSection(qSection as "all" | "identity" | "hero" | "shader" | "water" | "blueprints" | "features" | "ai");
      }
      loadPhotos();
      loadSettings();
      loadArticles();
      loadAlbums();
      loadGear();
      loadUsers();
      loadAnalytics();
    })();
  }, [router]);

  const loadGear = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/gear`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setGearList(data);
      }
    } catch {
      // ignore
    }
  };

  const loadUsers = async () => {
    try {
      const token = getToken();
      const [meRes, usersList] = await Promise.all([
        fetch(`${API_BASE}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } }),
        fetchUsers(),
      ]);
      if (meRes.ok) setMe(await meRes.json());
      setUsers(usersList);
    } catch {
      // ignore
    }
  };

  const handleCreateUser = async () => {
    if (userSaving) return;
    if (!newUsername.trim() || newPassword.length < 6) {
      setUserError("请输入用户名，密码至少 6 位");
      return;
    }
    setUserSaving(true);
    setUserError("");
    try {
      await createUser(newUsername.trim(), newPassword);
      setNewUsername("");
      setNewPassword("");
      await loadUsers();
      toast.success("管理员已创建");
    } catch (err) {
      setUserError(apiErrorMessage(err, "创建失败"));
    } finally {
      setUserSaving(false);
    }
  };

  const handleDeleteUser = async (id: number) => {
    try {
      await deleteUser(id);
      await loadUsers();
      toast.success("账号已删除");
    } catch (err) {
      setUserError(apiErrorMessage(err, "删除失败"));
    }
  };

  const handleGrantAdmin = async (id: number) => {
    try {
      await grantAdmin(id);
      await loadUsers();
      toast.success("已授权管理员权限");
    } catch (err) {
      setUserError(apiErrorMessage(err, "授权失败"));
    }
  };

  const loadAlbums = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/albums?published_only=false`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) setAlbums(await res.json());
    } catch {
      // ignore
    }
  };

  const loadArticles = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/articles?published_only=false`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) setArticles(await res.json());
    } catch {
      // ignore
    }
  };

  const loadAnalytics = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/analytics`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) setAnalytics(await res.json());
    } catch {
      // ignore
    }
  };

  const loadServices = async () => {
    setServicesLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/services/check`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        setServices(await res.json());
        setFullCheckDone(true);
      }
    } catch {
      // ignore
    } finally {
      setServicesLoading(false);
    }
  };

  const checkSingleService = async (name: string) => {
    setServices((prev) => {
      const base: ServiceStatus[] = prev
        ? prev.services
        : SERVICE_DEFS.map((d) => ({ ...d, ok: null, latency_ms: null, detail: "" }));
      const services = base.map((s) =>
        s.name === name ? { ...s, checking: true } : s
      );
      return prev
        ? { ...prev, services }
        : { services, ok_count: 0, total: services.length, checked_at: "" };
    });
    try {
      const res = await fetch(
        `${API_BASE}/api/services/check/${encodeURIComponent(name)}`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      if (res.ok) {
        const one = await res.json();
        setServices((prev) => {
          if (!prev) return prev;
          const services = prev.services.map((s) =>
            s.name === name ? { ...one, checking: false } : s
          );
          return {
            ...prev,
            services,
            ok_count: services.filter((s) => s.ok).length,
          };
        });
      }
    } catch {
      // ignore
    }
  };

  const authHeaders = () => ({ Authorization: `Bearer ${getToken()}` });

  const loadCredentials = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/secrets`, { headers: authHeaders() });
      if (res.ok) setCreds((await res.json()).credentials);
      else toast.danger(`凭据状态读取失败（HTTP ${res.status}）`);
    } catch {
      toast.danger("凭据状态读取失败");
    }
  };

  /**
   * 后台读地图配置走这条独立 fetch，不复用 lib/map-config.ts 那份：
   * 访客用的那份带模块级 + HTTP 双层缓存（max-age=60），管理员刚存完就要立刻看到回显，
   * no-store 只影响这一个请求，不动访客侧的缓存策略。
   */
  const loadMapConfig = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/map-config`, { cache: "no-store" });
      if (res.ok) setMapCfg(await res.json());
    } catch {
      toast.danger("地图配置读取失败");
    }
  };

  const saveMapSetting = async (patch: Partial<MapConfig>) => {
    setMapCfgSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/settings`, {
        method: "PUT",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      invalidateMapConfigCache();
      setMapCfg((prev) => ({ ...(prev ?? DEFAULT_MAP_CONFIG), ...patch }));
      toast.success("已保存：新访客立即生效，已缓存过的浏览器最长 60 秒");
    } catch {
      toast.danger("保存失败");
    } finally {
      setMapCfgSaving(false);
    }
  };

  /**
   * 统一走这一个函数：任何失败都折成 {ok:false, detail}，调用方不必再 try。
   */
  const runVerify = async (envKey: string, candidate = ""): Promise<VerifyResult> => {
    try {
      const res = await fetch(
        `${API_BASE}/api/secrets/verify/${encodeURIComponent(envKey)}`,
        {
          method: "POST",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({ candidate }),
        }
      );
      if (!res.ok) return { ok: false, detail: `验证请求失败（HTTP ${res.status}）` };
      const data = await res.json();
      return { ok: data.ok, detail: data.detail };
    } catch {
      return { ok: false, detail: "验证请求失败" };
    }
  };

  const verifyCartoKey = async () => {
    setCartoVerifying(true);
    setCartoVerify(await runVerify("carto_api_key", cartoKey.trim()));
    setCartoVerifying(false);
  };

  const verifyAmapKey = async () => {
    setAmapVerifying(true);
    setAmapVerify(await runVerify("amap_api_key", amapKey.trim()));
    setAmapVerifying(false);
  };

  const handleRegeocodeAll = async (provider: "global" | "amap") => {
    setRegeocoding(true);
    try {
      const res = await fetch(`${API_BASE}/api/photos/regeocode-all`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ provider }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.danger(data?.detail || `对齐失败 (${res.status})`);
        return;
      }
      await loadPhotos();
      toast.success(
        `已对齐 ${data.updated ?? 0} 张照片（共 ${data.locations ?? 0} 处地点）`,
      );
    } catch {
      toast.danger("网络错误，对齐失败");
    } finally {
      setRegeocoding(false);
    }
  };

  const saveAmapKey = async () => {
    setAmapSaving(true);
    const value = amapKey.trim();
    try {
      const res = await fetch(`${API_BASE}/api/settings`, {
        method: "PUT",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ amap_api_key: value }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      toast.success(value ? "高德搜索 Key 已保存" : "高德搜索 Key 已清除");
      setAmapKey("");
      setAmapDirty(false);
      setAmapVerify(null);
      await loadCredentials();
    } catch {
      toast.danger("保存失败");
    } finally {
      setAmapSaving(false);
    }
  };

  const saveCartoKey = async () => {
    setCartoSaving(true);
    const value = cartoKey.trim();
    try {
      const res = await fetch(`${API_BASE}/api/settings`, {
        method: "PUT",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ carto_api_key: value }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      invalidateMapConfigCache();
      setMapCfg((prev) => ({ ...(prev ?? DEFAULT_MAP_CONFIG), carto_api_key: value }));
      toast.success(value ? "底图密钥已保存" : "底图密钥已清除");
      setCartoDirty(false);
      setCartoVerify(null);
      await loadCredentials();
    } catch {
      toast.danger("保存失败");
    } finally {
      setCartoSaving(false);
    }
  };

  const loadPhotos = async () => {
    try {
      const token = getToken();
      const all: Photo[] = [];
      let skip = 0;
      for (;;) {
        const res = await fetch(
          `${API_BASE}/api/photos?published_only=false&skip=${skip}&limit=100`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) break;
        const data = await res.json();
        all.push(...(data.items || []));
        if (all.length >= (data.total || 0)) break;
        skip += 100;
      }
      setPhotos(all);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const loadSettings = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/settings`);
      if (res.ok) {
        const data = await res.json();
        const merged = { ...DEFAULT_SETTINGS, ...data };
        setSettings(merged);
        setSavedSettings(merged);
      }
    } catch {
      // ignore
    }
  };

  const handleIconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIconUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_BASE}/api/settings/icon`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        setSettings((prev) => ({ ...prev, hero_icon_url: data.hero_icon_url }));
        setSavedSettings((prev) => ({ ...prev, hero_icon_url: data.hero_icon_url }));
        toast.success("图标已上传");
      }
    } catch {
      toast.danger("图标上传失败");
    } finally {
      setIconUploading(false);
      e.target.value = "";
    }
  };

  const handleIconDelete = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/settings/icon`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSettings((prev) => ({ ...prev, hero_icon_url: data.hero_icon_url }));
        setSavedSettings((prev) => ({ ...prev, hero_icon_url: data.hero_icon_url }));
        toast.success("自定义图标已移除");
      }
    } catch {
      // ignore
    }
  };

  const handleSaveSettings = async () => {
    setSettingsSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/settings`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      const merged = { ...DEFAULT_SETTINGS, ...data };
      setSettings(merged);
      setSavedSettings(merged);
      applySiteDefaultTheme(
        normalizeThemePreference(merged.site_theme_mode),
        merged.show_theme_toggle !== "false",
      );
      toast.success("设置已保存");
    } catch {
      toast.danger("保存失败");
    } finally {
      setSettingsSaving(false);
    }
  };

  const startEdit = (photo: Photo) => {
    editAiAbortRef.current?.abort();
    setEditAiLoading(false);
    setEditingPhoto(photo);
    setEditAiResult(null);
    setEditAiHint("");
    setEditForm({
      title: photo.title || "",
      description: photo.description || "",
      shoot_time: photo.shoot_time ? new Date(photo.shoot_time).toLocaleString("sv-SE").slice(0, 16) : "",
      camera_model: photo.camera_model || "",
      lens_model: photo.lens_model || "",
      focal_length: photo.focal_length || "",
      aperture: photo.aperture || "",
      shutter_speed: photo.shutter_speed || "",
      iso: photo.iso || "",
      latitude: photo.latitude?.toString() || "",
      longitude: photo.longitude?.toString() || "",
      location_name: photo.location_name || "",
      album_id: photo.album_id ? String(photo.album_id) : "",
    });
  };

  const handleSavePhoto = async (nextPhoto?: Photo | null) => {
    if (!editingPhoto) return;
    setPhotoSaving(true);
    const payload: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(editForm)) {
      if (k === "latitude" || k === "longitude") {
        payload[k] = v ? parseFloat(v) : null;
      } else if (k === "album_id") {
        payload[k] = v ? parseInt(v) : null;
      } else {
        payload[k] = v;
      }
    }
    try {
      await fetch(`${API_BASE}/api/photos/${editingPhoto.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      await loadPhotos();
      toast.success("照片已更新");
      if (nextPhoto) {
        startEdit(nextPhoto);
      } else {
        setEditingPhoto(null);
      }
    } catch {
      toast.danger("更新失败");
    } finally {
      setPhotoSaving(false);
    }
  };

  const appendFiles = (incoming: File[]) => {
    const valid = incoming.filter((f) => f.type.startsWith("image/") || /\.(heic|heif|tif|tiff)$/i.test(f.name));
    if (!valid.length) return;
    setFiles((prev) => [...prev, ...valid]);
    valid.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setPreviews((prev) => [...prev, ev.target?.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    appendFiles(Array.from(e.target.files || []));
    e.target.value = "";
  };

  const compressImage = (
    file: File,
    targetMb: number
  ): Promise<{ file: File; exifBase64: string; exifJson: string }> => {
    return new Promise((resolve) => {
      const targetBytes = Math.max(targetMb * 1024 * 1024, 1);

      if (file.size <= targetBytes) {
        resolve({ file, exifBase64: "", exifJson: "" });
        return;
      }

      const mime = file.type || "";
      const isDecodable = mime.startsWith("image/jpeg") || mime.startsWith("image/png") || mime.startsWith("image/webp");
      if (!isDecodable) {
        resolve({ file, exifBase64: "", exifJson: "" });
        return;
      }

      let exifBase64 = "";
      let exifJson = "";
      try {
        if (mime.startsWith("image/jpeg")) {
          const reader = new FileReader();
          reader.onload = () => {
            try {
              exifBase64 = extractExifSegment(reader.result as ArrayBuffer);
              try {
                const bytes = new Uint8Array(reader.result as ArrayBuffer);
                let bin = "";
                for (let i = 0; i < bytes.length; i++) {
                  bin += String.fromCharCode(bytes[i]);
                }
                const exifDict = piexif.load(bin);
                exifJson = JSON.stringify(buildExifJson(exifDict));
              } catch {
                exifJson = "";
              }
            } catch {
              exifBase64 = "";
              exifJson = "";
            }
            compressToBlob();
          };
          reader.onerror = () => compressToBlob();
          reader.readAsArrayBuffer(file);
        } else {
          compressToBlob();
        }
      } catch {
        compressToBlob();
      }

      function compressToBlob() {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            URL.revokeObjectURL(url);
            resolve({ file, exifBase64: "", exifJson: "" });
            return;
          }
          ctx.drawImage(img, 0, 0);
          URL.revokeObjectURL(url);

          const outMime = mime.startsWith("image/png") || mime.startsWith("image/webp") ? "image/webp" : "image/jpeg";

          const tryQuality = (q: number) =>
            new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), outMime, q / 100));

          (async () => {
            let lo = 5, hi = 95;
            let best: Blob | null = null;
            while (lo <= hi) {
              const q = Math.floor((lo + hi) / 2);
              const blob = await tryQuality(q);
              if (!blob) break;
              if (blob.size <= targetBytes) {
                best = blob;
                lo = q + 1;
              } else {
                hi = q - 1;
              }
            }
            if (!best) best = await tryQuality(5);
            if (!best) {
              resolve({ file, exifBase64: "", exifJson: "" });
              return;
            }
            const ext = outMime === "image/webp" ? ".webp" : ".jpg";
            const name = file.name.replace(/\.[^/.]+$/, "") + ext;
            resolve({
              file: new File([best], name, { type: outMime }),
              exifBase64: outMime === "image/jpeg" ? exifBase64 : "",
              exifJson,
            });
          })();
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve({ file, exifBase64: "", exifJson: "" });
        };
        img.src = url;
      }
    });
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true);
    const duplicates: string[] = [];

    for (let i = 0; i < files.length; i++) {
      setUploadProgress(
        compressEnabled ? `正在压缩 ${i + 1}/${files.length}...` : `正在上传 ${i + 1}/${files.length}...`
      );
      let uploadFile = files[i];
      let exifBase64 = "";
      let exifJson = "";
      if (compressEnabled) {
        const result = await compressImage(files[i], targetSizeMb);
        uploadFile = result.file;
        exifBase64 = result.exifBase64;
        exifJson = result.exifJson;
      }
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("title", files[i].name.replace(/\.[^/.]+$/, ""));
      formData.append("description", "");
      formData.append("compress", String(compressEnabled));
      formData.append("target_size_mb", String(targetSizeMb));
      formData.append("exif_base64", exifBase64);
      formData.append("exif_json", exifJson);
      if (uploadAlbumId) formData.append("album_id", uploadAlbumId);

      try {
        const res = await fetch(`${API_BASE}/api/photos/upload`, {
          method: "POST",
          headers: { Authorization: `Bearer ${getToken()}` },
          body: formData,
        });
        if (res.status === 409) {
          const d = await res.json().catch(() => ({}));
          duplicates.push(d.detail || "重复照片");
        } else if (!res.ok) {
          console.error("Upload failed:", res.status);
        }
      } catch (err) {
        console.error("Upload failed:", err);
      }
      setUploadPercent(Math.round(((i + 1) / files.length) * 100));
    }

    setFiles([]);
    setPreviews([]);
    setUploadProgress("");
    setUploadPercent(0);
    setUploading(false);
    if (duplicates.length > 0) {
      toast.warning(`已跳过 ${duplicates.length} 张重复图片`);
    } else {
      toast.success("上传完成");
    }
    await Promise.all([loadPhotos(), loadAlbums()]);
  };

  const handleDelete = async (id: number) => {
    try {
      await fetch(`${API_BASE}/api/photos/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      setDeleteConfirm(null);
      await loadPhotos();
      toast.success("照片已删除");
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  const handleTogglePublish = async (photo: Photo) => {
    try {
      await fetch(`${API_BASE}/api/photos/${photo.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ is_published: !photo.is_published }),
      });
      await loadPhotos();
    } catch (err) {
      console.error("Update failed:", err);
    }
  };

  const openArticleEditor = (article?: Article) => {
    setArticleViewMode("edit");
    setArticlePreviewHtml("");
    setArticleModal({ editing: !!article, article });
    setArticleForm({
      slug: article?.slug || "",
      title: article?.title || "",
      excerpt: article?.excerpt || "",
      tags: article?.tags || "",
      cover_photo_id: article?.cover_photo_id ? String(article.cover_photo_id) : "",
      content_md: article?.content_md || "",
    });
  };

  const handleSaveArticle = async () => {
    if (!articleForm.title.trim() && !articleForm.slug.trim()) return;
    setArticleSaving(true);
    const payload = {
      slug: articleForm.slug,
      title: articleForm.title,
      excerpt: articleForm.excerpt,
      tags: articleForm.tags,
      cover_photo_id: articleForm.cover_photo_id ? parseInt(articleForm.cover_photo_id) : null,
      content_md: articleForm.content_md,
      is_published: true,
    };
    try {
      const editing = articleModal?.editing;
      const slug = articleModal?.article?.slug;
      const res = await fetch(
        `${API_BASE}/api/articles${editing && slug ? `/${slug}` : ""}`,
        {
          method: editing && slug ? "PATCH" : "POST",
          headers: {
            Authorization: `Bearer ${getToken()}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
      if (res.ok) {
        setArticleModal(null);
        await loadArticles();
        toast.success("笔记已保存");
      }
    } catch {
      toast.danger("保存失败");
    } finally {
      setArticleSaving(false);
    }
  };

  const handleToggleArticlePublish = async (article: Article) => {
    try {
      await fetch(`${API_BASE}/api/articles/${article.slug}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ is_published: !article.is_published }),
      });
      await loadArticles();
    } catch {
      // ignore
    }
  };

  const handleDeleteArticle = async (slug: string) => {
    try {
      await fetch(`${API_BASE}/api/articles/${slug}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      await loadArticles();
      toast.success("笔记已删除");
    } catch {
      // ignore
    }
  };

  const openAlbumEditor = (album?: Album) => {
    setAlbumModal({ editing: !!album, album });
    setAlbumForm({
      slug: album?.slug || "",
      title: album?.title || "",
      description: album?.description || "",
      cover_photo_id: album?.cover_photo_id ? String(album.cover_photo_id) : "",
    });
  };

  const handleSaveAlbum = async () => {
    if (!albumForm.title.trim()) return;
    setAlbumSaving(true);
    const payload = {
      slug: albumForm.slug,
      title: albumForm.title,
      description: albumForm.description,
      cover_photo_id: albumForm.cover_photo_id ? parseInt(albumForm.cover_photo_id) : null,
      is_published: true,
    };
    try {
      const editing = albumModal?.editing;
      const slug = albumModal?.album?.slug;
      const res = await fetch(
        `${API_BASE}/api/albums${editing && slug ? `/${slug}` : ""}`,
        {
          method: editing && slug ? "PATCH" : "POST",
          headers: {
            Authorization: `Bearer ${getToken()}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
      if (res.ok) {
        setAlbumModal(null);
        await loadAlbums();
        toast.success("相册已保存");
      }
    } catch {
      toast.danger("保存失败");
    } finally {
      setAlbumSaving(false);
    }
  };

  const handleDeleteAlbum = async (slug: string) => {
    try {
      await fetch(`${API_BASE}/api/albums/${slug}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      await loadAlbums();
      toast.success("相册已删除");
    } catch {
      // ignore
    }
  };

  const handleTabSwitch = (tab: TabId, filter?: PhotoQuickFilter) => {
    setActiveTab(tab);
    navDrawerState.close();
    if (tab === "photos" && filter) {
      if (filter.status) setStatusFilter(filter.status);
      if (filter.gps) setGpsFilter(filter.gps);
      if (filter.album) setAlbumFilter(filter.album);
      setUnnamedOnly(Boolean(filter.unnamedOnly));
    }
    if (tab === "photos") loadGear();
    if (tab === "analytics" || tab === "overview") loadAnalytics();
    // 地图面板的密钥状态芯片读 creds（backend/credentials.py 那张表），配置值读 map-config
    if (tab === "map") {
      if (!creds) loadCredentials();
      loadMapConfig();
    }
  };

  // 笔记分屏预览：与后端使用同一份 markdown + nh3 渲染器，300ms 防抖
  useEffect(() => {
    if (!articleModal || articleViewMode !== "split") return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setArticlePreviewLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/articles/render-preview`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${getToken()}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content_md: articleForm.content_md }),
        });
        if (!cancelled && res.ok) {
          const data = await res.json();
          setArticlePreviewHtml(data.content_html || "");
        }
      } catch {
        // ignore preview network glitch
      } finally {
        if (!cancelled) setArticlePreviewLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [articleModal, articleViewMode, articleForm.content_md]);

  const handleLogout = () => {
    clearToken();
    router.push("/");
  };

  const formatDate = (d: string | null) => {
    if (!d) return "";
    return new Date(d).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const timeOf = (d: string | null) => (d ? new Date(d).getTime() : 0);

  const sortedPhotos = [...photos].sort((a, b) => {
    const ta = sortBy === "shoot" ? timeOf(a.shoot_time) : timeOf(a.created_at);
    const tb = sortBy === "shoot" ? timeOf(b.shoot_time) : timeOf(b.created_at);
    return tb - ta;
  });

  const isRawCameraTitle = (t?: string) => {
    const s = (t || "").trim();
    return !s || (!/[\s\u3400-\u9fff]/.test(s) && /\d{4}/.test(s));
  };

  const unnamedPhotoCount = photos.filter((p) => isRawCameraTitle(p.title)).length;

  const filteredPhotos = sortedPhotos.filter((p) => {
    if (statusFilter === "published" && !p.is_published) return false;
    if (statusFilter === "draft" && p.is_published) return false;
    if (albumFilter === "none" && p.album_id !== null) return false;
    if (albumFilter !== "all" && albumFilter !== "none" && String(p.album_id ?? "") !== albumFilter) {
      return false;
    }
    const hasGps = p.latitude != null && p.longitude != null;
    if (gpsFilter === "with" && !hasGps) return false;
    if (gpsFilter === "without" && hasGps) return false;
    if (unnamedOnly && !isRawCameraTitle(p.title)) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const hay = [p.title, p.location_name, p.camera_model, p.lens_model, p.original_filename]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (dateRange) {
      const k = dayKey(p.shoot_time);
      if (k < calendarDayKey(dateRange.start) || k > calendarDayKey(dateRange.end)) return false;
    }
    return true;
  });

  const photoFiltering =
    statusFilter !== "all" ||
    albumFilter !== "all" ||
    gpsFilter !== "all" ||
    unnamedOnly ||
    searchQuery !== "" ||
    dateRange !== null;

  const allVisibleSelected = filteredPhotos.length > 0 && filteredPhotos.every((p) => selected.has(p.id));

  const toggleSelect = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        filteredPhotos.forEach((p) => next.delete(p.id));
      } else {
        filteredPhotos.forEach((p) => next.add(p.id));
      }
      return next;
    });
  };

  const handleEditAiSuggest = async (hintOverride?: string) => {
    if (!editingPhoto || editAiLoading) return;
    editAiAbortRef.current?.abort();
    const ctrl = new AbortController();
    editAiAbortRef.current = ctrl;
    const targetId = editingPhoto.id;
    const effHint = (hintOverride !== undefined ? hintOverride : editAiHint).trim();
    setEditAiLoading(true);
    try {
      const payload: { photo_id: number; hint?: string } = { photo_id: targetId };
      if (effHint) payload.hint = effHint;
      const res = await fetch(`${API_BASE}/api/ai/suggest-title`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.detail || `HTTP ${res.status}`);
      if (ctrl.signal.aborted) return;
      setEditAiResult({
        titles: Array.isArray(data?.titles) ? data.titles : [],
        description: typeof data?.description === "string" ? data.description : "",
        model: data?.model || "",
      });
    } catch (e) {
      if (ctrl.signal.aborted || (e instanceof Error && e.name === "AbortError")) return;
      toast.danger(e instanceof Error ? e.message : "AI 生成失败");
    } finally {
      if (!ctrl.signal.aborted) setEditAiLoading(false);
    }
  };

  const handleStopBatchAi = () => {
    batchAiCancelRef.current = true;
    batchAiAbortRef.current?.abort();
  };

  const handleBatchAiTitles = async () => {
    const ids = [...selected];
    if (ids.length === 0 || batchBusy) return;
    batchAiCancelRef.current = false;
    setBatchBusy(true);
    setBatchAiConfirm(false);
    setBatchAiProgress({ done: 0, total: ids.length });
    let ok = 0;
    let firstError = "";
    try {
      for (let i = 0; i < ids.length; i++) {
        if (batchAiCancelRef.current) break;
        const ctrl = new AbortController();
        batchAiAbortRef.current = ctrl;
        try {
          const res = await fetch(`${API_BASE}/api/ai/suggest-title`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${getToken()}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              photo_id: ids[i],
              include_description: batchAiDesc,
              apply: true,
              apply_description: batchAiDesc,
            }),
            signal: ctrl.signal,
          });
          if (res.ok) {
            ok += 1;
          } else {
            const data = await res.json().catch(() => null);
            const msg = data?.detail || `HTTP ${res.status}`;
            if (!firstError) firstError = msg;
            // 未配置 Key 或鉴权错误时立即中止，避免无意义重试
            if (res.status === 400 || res.status === 401 || res.status === 403) break;
          }
        } catch (e) {
          if (batchAiCancelRef.current || (e instanceof Error && e.name === "AbortError")) break;
          if (!firstError) firstError = e instanceof Error ? e.message : "网络异常";
        }
        setBatchAiProgress({ done: i + 1, total: ids.length });
      }
      await loadPhotos();
      if (batchAiCancelRef.current) {
        toast.info(ok > 0 ? `已停止，已完成 ${ok} 张` : "已停止批量起名");
      } else if (ok > 0) {
        setSelected(new Set());
        toast.success(
          ok === ids.length
            ? `已为 ${ok} 张照片生成标题`
            : `已生成 ${ok} / ${ids.length} 张${firstError ? `（${firstError}）` : ""}`,
        );
      } else {
        toast.danger(firstError || "批量生成失败");
      }
    } finally {
      batchAiAbortRef.current = null;
      setBatchAiProgress(null);
      setBatchBusy(false);
    }
  };

  const handleBatchDelete = async () => {
    if (selected.size === 0) return;
    setBatchBusy(true);
    try {
      await fetch(`${API_BASE}/api/photos/batch-delete`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ids: [...selected] }),
      });
      setSelected(new Set());
      setBatchConfirmDelete(false);
      await loadPhotos();
      toast.success("已批量删除");
    } catch {
      toast.danger("批量删除失败");
    } finally {
      setBatchBusy(false);
    }
  };

  const handleBatchStatus = async (isPublished: boolean) => {
    if (selected.size === 0) return;
    setBatchBusy(true);
    try {
      await fetch(`${API_BASE}/api/photos/batch-status`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ids: [...selected], is_published: isPublished }),
      });
      setSelected(new Set());
      await loadPhotos();
      toast.success(isPublished ? "已批量发布" : "已批量隐藏");
    } catch {
      toast.danger("批量操作失败");
    } finally {
      setBatchBusy(false);
    }
  };

  const handleBatchAlbum = async (target: string) => {
    if (selected.size === 0 || !target) return;
    setBatchBusy(true);
    const albumId = target === "none" ? null : parseInt(target, 10);
    try {
      const res = await fetch(`${API_BASE}/api/photos/batch-album`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ids: [...selected], album_id: albumId }),
      });
      if (!res.ok) throw new Error();
      setSelected(new Set());
      setBatchAlbumTarget("");
      await Promise.all([loadPhotos(), loadAlbums()]);
      toast.success(albumId === null ? "已移出相册" : "已归入相册");
    } catch {
      toast.danger("批量归册失败");
    } finally {
      setBatchBusy(false);
    }
  };

  const handleBatchLocation = async (loc: { latitude: number | null; longitude: number | null; location_name: string }) => {
    if (selected.size === 0) return;
    setBatchBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/photos/batch-location`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ids: [...selected],
          latitude: loc.latitude,
          longitude: loc.longitude,
          location_name: loc.location_name || null,
        }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setBatchLocationOpen(false);
      setSelected(new Set());
      await loadPhotos();
      toast.success(
        loc.latitude == null
          ? `已清空 ${data.updated} 张照片的坐标`
          : `已为 ${data.updated} 张照片设置地点${data.location_name ? `：${data.location_name}` : ""}`,
      );
    } catch {
      toast.danger("批量设置地点失败");
    } finally {
      setBatchBusy(false);
    }
  };

  const handleToggleAlbumPublish = async (album: Album) => {
    try {
      const res = await fetch(`${API_BASE}/api/albums/${album.slug}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ is_published: !album.is_published }),
      });
      if (res.ok) {
        await loadAlbums();
        toast.success(album.is_published ? "相册已设为草稿" : "相册已发布");
      }
    } catch {
      toast.danger("状态更新失败");
    }
  };

  const albumNameById = new Map(albums.map((a) => [a.id, a.title]));
  const navCounts: Partial<Record<TabId, number>> = {
    photos: photos.length,
    albums: albums.length,
    blog: articles.length,
    ...(commentsCount !== undefined ? { comments: commentsCount } : {}),
  };

  const albumOptions = albums.map((a) => ({
    id: String(a.id),
    label: `${a.title}`,
  }));

  // 合并器材库登记机型与图库实拍机型，保证编辑时一键选用且不与器材统计割裂
  const cameraGearOptions = (() => {
    const seen = new Set<string>();
    const out: { model: string; display: string }[] = [];
    for (const g of gearList) {
      if (g.kind !== "camera" || !g.model || seen.has(g.model)) continue;
      seen.add(g.model);
      const display = g.label
        ? `${g.label}（${g.model}）`
        : g.brand && !g.model.toLowerCase().startsWith(g.brand.toLowerCase())
          ? `${g.brand} ${g.model}`
          : g.model;
      out.push({ model: g.model, display });
    }
    for (const p of photos) {
      const m = (p.camera_model || "").trim();
      if (!m || seen.has(m)) continue;
      seen.add(m);
      out.push({ model: m, display: m });
    }
    return out;
  })();

  const lensGearOptions = (() => {
    const seen = new Set<string>();
    const out: { model: string; display: string; focalRange: string }[] = [];
    for (const g of gearList) {
      if (g.kind !== "lens" || !g.model || seen.has(g.model)) continue;
      seen.add(g.model);
      const display = g.label
        ? `${g.label}（${g.model}）`
        : g.brand && !g.model.toLowerCase().startsWith(g.brand.toLowerCase())
          ? `${g.brand} ${g.model}`
          : g.model;
      out.push({ model: g.model, display, focalRange: g.focal_range || "" });
    }
    for (const p of photos) {
      const m = (p.lens_model || "").trim();
      if (!m || seen.has(m)) continue;
      seen.add(m);
      out.push({ model: m, display: m, focalRange: "" });
    }
    return out;
  })();

  /** 从器材库选择定焦镜头时，若当前焦距为空或 0mm，自动补填该镜头焦距 */
  const pickLensFromGear = (model: string) => {
    const item = lensGearOptions.find((l) => l.model === model);
    setEditForm((prev) => {
      const curFocal = (prev.focal_length || "").trim().toLowerCase();
      let nextFocal = prev.focal_length || "";
      if (!curFocal || curFocal === "0mm" || curFocal === "0") {
        const range = (item?.focalRange || "").trim();
        if (range && !range.includes("-")) {
          nextFocal = /mm$/i.test(range) ? range : `${range}mm`;
        } else {
          const primeMatch = model.match(/\b(\d{2,3})\s*mm\b/i) || model.match(/\b(\d{2,3})\b/);
          if (primeMatch && !/\d+\s*-\s*\d+/.test(model)) {
            nextFocal = `${primeMatch[1]}mm`;
          }
        }
      }
      return { ...prev, lens_model: model, focal_length: nextFocal };
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Toast.Provider placement="top" />
      <Navbar
        leadingSlot={
          /* 只留图标：带上当前页名会撑成一块药丸，把站点名往右顶，而页内标题已经写了同一句 */
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            className="lg:hidden ml-1 mr-1 text-primary"
            onPress={navDrawerState.open}
            aria-label="打开功能导航"
          >
            <span className="material-symbols-outlined text-[22px]">menu</span>
          </Button>
        }
      />

      <div className="flex-1 flex items-start">
        {/* 桌面端通高侧栏：导航自身滚动，底部钉脚不参与滚动 */}
        <aside
          id="admin-sidebar"
          className={`hidden lg:flex lg:flex-col lg:shrink-0 lg:sticky lg:top-[72px] lg:h-[calc(100vh-72px)] bg-surface border-r border-border-subtle motion-safe:transition-[width] motion-safe:duration-200 motion-safe:ease-out ${
            navCollapsed ? "lg:w-[68px]" : "lg:w-60"
          }`}
        >
          <nav aria-label="后台功能" className="flex-1 min-h-0 overflow-y-auto px-2 py-4">
            <NavList
              activeTab={activeTab}
              onSelect={handleTabSwitch}
              moreExpanded={moreExpanded}
              onToggleMore={toggleMore}
              groupSuffix="sidebar"
              collapsed={navCollapsed}
              counts={navCounts}
            />
          </nav>
          <div className="shrink-0 border-t border-border-subtle px-2 py-3">
            <NavRow
              icon={navCollapsed ? "keyboard_double_arrow_right" : "keyboard_double_arrow_left"}
              label={navCollapsed ? "展开侧栏" : "收起侧栏"}
              collapsed={navCollapsed}
              onSelect={toggleNavCollapsed}
              ariaExpanded={!navCollapsed}
              ariaControls="admin-sidebar"
            />
            <NavRow
              icon="logout"
              label="登出"
              collapsed={navCollapsed}
              onSelect={handleLogout}
            />
            <NavRowLink
              icon="arrow_back"
              label="返回首页"
              href="/"
              collapsed={navCollapsed}
            />
          </div>
        </aside>

        <main className="flex-1 min-w-0 min-h-[calc(100vh-64px)] md:min-h-[calc(100vh-72px)] bg-surface-paper">
          <div className="mx-auto max-w-6xl px-4 md:px-8 lg:px-10 pt-7 pb-16">

          {/* Overview */}
          {activeTab === "overview" && (
            <OverviewPanel
              photos={photos}
              albums={albums}
              articles={articles}
              loading={loading}
              analytics={analytics}
              photoThumbUrl={adminPhotoThumb}
              onNavigate={handleTabSwitch}
              onEditPhoto={startEdit}
              onCreateAlbum={() => openAlbumEditor()}
              onCreateArticle={() => openArticleEditor()}
            />
          )}

          {/* Site Settings */}
          {activeTab === "settings" && (
            <SiteSettingsPanel
              key={settingsSection}
              initialSection={settingsSection}
              settings={settings}
              savedSettings={savedSettings}
              saving={settingsSaving}
              iconUploading={iconUploading}
              onChange={setSettings}
              onSave={handleSaveSettings}
              onRevert={() => {
                setSettings({ ...savedSettings });
                applySiteDefaultTheme(
                  normalizeThemePreference(savedSettings.site_theme_mode),
                  savedSettings.show_theme_toggle !== "false",
                );
              }}
              onIconUpload={handleIconUpload}
              onIconDelete={handleIconDelete}
            />
          )}

          {/* Upload */}
          {activeTab === "upload" && (
          <div className="flex flex-col gap-6">
            <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-4">
              <h2 className="text-2xl text-primary" style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}>
                上传照片
              </h2>
              {files.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  isDisabled={uploading}
                  onPress={() => {
                    setFiles([]);
                    setPreviews([]);
                  }}
                >
                  清空队列（{files.length}）
                </Button>
              )}
            </header>

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                appendFiles(Array.from(e.dataTransfer.files || []));
              }}
              className={`border border-dashed rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-surface transition-all duration-300 cursor-pointer min-h-[240px] relative overflow-hidden ${
                dragActive
                  ? "border-primary bg-primary/[0.04]"
                  : "border-border-subtle hover:border-primary/45 hover:bg-surface-container-low/40"
              } ${uploading ? "pointer-events-none opacity-50" : ""}`}
            >
              <span className="material-symbols-outlined text-4xl text-outline mb-3">cloud_upload</span>
              <p className="text-body-md text-on-surface mb-1">拖拽图片到此处，或点击选择文件</p>
              <p className="text-[11px] font-mono text-outline">
                JPG · PNG · WebP · HEIC · TIFF
              </p>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileSelect}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                disabled={uploading}
              />
            </label>

            <Card className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-none flex-col lg:flex-row lg:items-center gap-4">
              <Switch
                isSelected={compressEnabled}
                onChange={setCompressEnabled}
              >
                <Switch.Content>
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                  <span className="text-body-md text-on-surface">上传时本地压缩</span>
                </Switch.Content>
              </Switch>
              <div className={`flex items-center gap-2 transition-opacity ${compressEnabled ? "opacity-100" : "opacity-40 pointer-events-none"}`}>
                <span className="text-label-caps text-outline whitespace-nowrap">上限</span>
                <TextField
                  className="w-20"
                  value={String(targetSizeMb)}
                  onChange={(v) => setTargetSizeMb(parseFloat(v) || 1)}
                >
                  <Input type="number" min={0.1} max={100} step={0.1} />
                </TextField>
                <span className="text-label-caps text-outline">MB</span>
              </div>
              {albums.length > 0 && (
                <div className="flex items-center gap-2 lg:ml-auto">
                  <span className="text-label-caps text-outline whitespace-nowrap">归入相册</span>
                  <Select
                    aria-label="上传目标相册"
                    className="w-48"
                    value={uploadAlbumId || "none"}
                    onChange={(k) => setUploadAlbumId(k === "none" || k == null ? "" : String(k))}
                  >
                    <Select.Trigger>
                      <Select.Value />
                      <Select.Indicator />
                    </Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        <ListBox.Item id="none" textValue="不指定相册">不指定相册</ListBox.Item>
                        {albumOptions.map((opt) => (
                          <ListBox.Item key={opt.id} id={opt.id} textValue={opt.label}>
                            {opt.label}
                          </ListBox.Item>
                        ))}
                      </ListBox>
                    </Select.Popover>
                  </Select>
                </div>
              )}
            </Card>

            {files.length > 0 && (
              <div>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
                  {previews.map((preview, i) => (
                    <div key={i} className="aspect-square border border-border-subtle overflow-hidden bg-surface-dim relative rounded-xl">
                      <img src={preview} alt={`预览 ${i + 1}`} className="w-full h-full object-cover" />
                      {files[i] && (
                        <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-mono text-white">
                          {(files[i].size / 1024 / 1024).toFixed(1)} MB
                        </span>
                      )}
                      <Button
                        isIconOnly
                        size="sm"
                        variant="danger"
                        className="absolute top-1.5 right-1.5"
                        isDisabled={uploading}
                        aria-label={`移出第 ${i + 1} 张`}
                        onPress={() => {
                          setFiles((f) => f.filter((_, idx) => idx !== i));
                          setPreviews((p) => p.filter((_, idx) => idx !== i));
                        }}
                      >
                        <span className="material-symbols-outlined text-[16px]">close</span>
                      </Button>
                    </div>
                  ))}
                </div>

                {uploading && (
                  <div className="mb-4">
                    <div className="mb-1.5 flex items-center justify-between text-metadata-sm text-primary font-mono">
                      <span>{uploadProgress}</span>
                      <span>{uploadPercent}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-primary/10">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300"
                        style={{ width: `${uploadPercent}%` }}
                      />
                    </div>
                  </div>
                )}

                <Button
                  onPress={handleUpload}
                  isDisabled={uploading}
                  isPending={uploading}
                  className="mx-auto block px-8"
                >
                  <span className="material-symbols-outlined text-[16px]">publish</span>
                  {uploading ? "上传中..." : `开始上传 ${files.length} 张照片`}
                </Button>
              </div>
            )}
          </div>
          )}

          {/* Photos */}
          {activeTab === "photos" && (
          <div>
            <header className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-4">
              <div className="flex items-baseline gap-4 flex-wrap">
                <h2 className="text-2xl text-primary" style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}>
                  照片管理
                </h2>
                <span className="text-[11px] font-mono text-outline">
                  显示 {filteredPhotos.length} / {photos.length} · 已发布 {photos.filter((p) => p.is_published).length} · 草稿 {photos.filter((p) => !p.is_published).length}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                <ToggleButtonGroup
                  isDetached
                  size="sm"
                  aria-label="照片视图模式"
                  className="**:data-[selected=true]:bg-primary **:data-[selected=true]:text-[var(--color-on-primary)]"
                  selectionMode="single"
                  selectedKeys={[photoView]}
                  onSelectionChange={(keys) => {
                    const k = [...keys][0];
                    if (k === "grid" || k === "list") setPhotoView(k);
                  }}
                >
                  <ToggleButton id="grid" aria-label="网格视图">
                    <span className="material-symbols-outlined text-[16px]">grid_view</span>
                  </ToggleButton>
                  <ToggleButton id="list" aria-label="列表视图">
                    <span className="material-symbols-outlined text-[16px]">view_list</span>
                  </ToggleButton>
                </ToggleButtonGroup>

                <ToggleButtonGroup
                  isDetached
                  size="sm"
                  aria-label="照片排序方式"
                  className="**:data-[selected=true]:bg-primary **:data-[selected=true]:text-[var(--color-on-primary)]"
                  selectionMode="single"
                  selectedKeys={[sortBy]}
                  onSelectionChange={(keys) => {
                    const k = [...keys][0];
                    if (k != null) setSortBy(k === "upload" ? "upload" : "shoot");
                  }}
                >
                  <ToggleButton id="shoot">拍摄日期</ToggleButton>
                  <ToggleButton id="upload">上传时间</ToggleButton>
                </ToggleButtonGroup>
              </div>
            </header>

            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <SearchField
                className="w-full sm:w-64"
                value={searchQuery}
                onChange={setSearchQuery}
              >
                <Label className="sr-only">搜索照片</Label>
                <SearchField.Group>
                  <SearchField.SearchIcon />
                  <SearchField.Input placeholder="标题 / 地点 / 相机 / 镜头..." />
                  <SearchField.ClearButton />
                </SearchField.Group>
              </SearchField>
              <ToggleButtonGroup
                isDetached
                size="sm"
                aria-label="照片状态筛选"
                className="**:data-[selected=true]:bg-primary **:data-[selected=true]:text-[var(--color-on-primary)]"
                selectionMode="single"
                selectedKeys={[statusFilter]}
                onSelectionChange={(keys) => {
                  const k = [...keys][0];
                  if (k != null) setStatusFilter(k as typeof statusFilter);
                }}
              >
                <ToggleButton id="all">全部</ToggleButton>
                <ToggleButton id="published">已发布</ToggleButton>
                <ToggleButton id="draft">草稿</ToggleButton>
              </ToggleButtonGroup>

              <Select
                aria-label="按相册筛选"
                className="w-40"
                value={albumFilter}
                onChange={(k) => k != null && setAlbumFilter(String(k))}
              >
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    <ListBox.Item id="all" textValue="全部相册">全部相册</ListBox.Item>
                    <ListBox.Item id="none" textValue="未归相册">未归相册</ListBox.Item>
                    {albumOptions.map((opt) => (
                      <ListBox.Item key={opt.id} id={opt.id} textValue={opt.label}>
                        {opt.label}
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>

              <ToggleButtonGroup
                isDetached
                size="sm"
                aria-label="按坐标筛选"
                className="**:data-[selected=true]:bg-primary **:data-[selected=true]:text-[var(--color-on-primary)]"
                selectionMode="single"
                selectedKeys={[gpsFilter]}
                onSelectionChange={(keys) => {
                  const k = [...keys][0];
                  if (k != null) setGpsFilter(k as typeof gpsFilter);
                }}
              >
                <ToggleButton id="all">全部坐标</ToggleButton>
                <ToggleButton id="with">有坐标</ToggleButton>
                <ToggleButton id="without">无坐标</ToggleButton>
              </ToggleButtonGroup>

              {unnamedPhotoCount > 0 && (
                <button
                  type="button"
                  onClick={() => setUnnamedOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-mono transition-colors cursor-pointer ${
                    unnamedOnly
                      ? "border-primary bg-primary text-white"
                      : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/45 hover:text-primary"
                  }`}
                >
                  未命名 ({unnamedPhotoCount})
                </button>
              )}

              <div className="flex w-full items-center gap-1 sm:w-auto">
                <DateRangePicker
                  className="w-full sm:w-auto sm:min-w-[304px]"
                  aria-label="拍摄日期时间段"
                  startName="shoot_from"
                  endName="shoot_to"
                  value={dateRange}
                  onChange={setDateRange}
                >
                  <DateField.Group fullWidth className="text-xs whitespace-nowrap">
                    <DateField.Input slot="start">
                      {(segment) => <DateField.Segment segment={segment} />}
                    </DateField.Input>
                    <DateRangePicker.RangeSeparator />
                    <DateField.Input slot="end">
                      {(segment) => <DateField.Segment segment={segment} />}
                    </DateField.Input>
                    <DateField.Suffix className="shrink-0">
                      <DateRangePicker.Trigger>
                        <DateRangePicker.TriggerIndicator />
                      </DateRangePicker.Trigger>
                    </DateField.Suffix>
                  </DateField.Group>
                  <DateRangePicker.Popover>
                    <RangeCalendar aria-label="选择拍摄日期时间段">
                      <RangeCalendar.Header>
                        <RangeCalendar.YearPickerTrigger>
                          <RangeCalendar.YearPickerTriggerHeading />
                          <RangeCalendar.YearPickerTriggerIndicator />
                        </RangeCalendar.YearPickerTrigger>
                        <RangeCalendar.NavButton slot="previous" />
                        <RangeCalendar.NavButton slot="next" />
                      </RangeCalendar.Header>
                      <RangeCalendar.Grid>
                        <RangeCalendar.GridHeader>
                          {(day) => <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>}
                        </RangeCalendar.GridHeader>
                        <RangeCalendar.GridBody>
                          {(date) => <RangeCalendar.Cell date={date} />}
                        </RangeCalendar.GridBody>
                      </RangeCalendar.Grid>
                      <RangeCalendar.YearPickerGrid>
                        <RangeCalendar.YearPickerGridBody>
                          {({ year }) => <RangeCalendar.YearPickerCell year={year} />}
                        </RangeCalendar.YearPickerGridBody>
                      </RangeCalendar.YearPickerGrid>
                    </RangeCalendar>
                  </DateRangePicker.Popover>
                </DateRangePicker>
                {dateRange && (
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    aria-label="清除时间段"
                    onPress={() => setDateRange(null)}
                  >
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  </Button>
                )}
              </div>
              {photoFiltering && (
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                    setAlbumFilter("all");
                    setGpsFilter("all");
                    setUnnamedOnly(false);
                    setDateRange(null);
                  }}
                >
                  重置筛选
                </Button>
              )}
            </div>

            <div className={`flex flex-wrap items-center gap-2.5 mb-4 px-4 py-2.5 border rounded-2xl transition-all ${
              selected.size > 0
                ? "border-primary/25 bg-surface shadow-sm"
                : "border-border-subtle bg-surface/70"
            }`}>
              <Checkbox isSelected={allVisibleSelected} onChange={toggleSelectAll}>
                <Checkbox.Content>
                  <Checkbox.Control>
                    <Checkbox.Indicator />
                  </Checkbox.Control>
                  <span className="text-metadata-sm text-primary font-mono">
                    {selected.size > 0 ? `已选 ${selected.size} 项` : `全选当前（${filteredPhotos.length}）`}
                  </span>
                </Checkbox.Content>
              </Checkbox>
              {selected.size > 0 && (
                <>
                  <Button size="sm" variant="secondary" isDisabled={batchBusy} onPress={() => handleBatchStatus(true)}>
                    发布
                  </Button>
                  <Button size="sm" variant="tertiary" isDisabled={batchBusy} onPress={() => handleBatchStatus(false)}>
                    隐藏
                  </Button>
                  <Button size="sm" variant="secondary" isDisabled={batchBusy} onPress={() => setBatchLocationOpen(true)}>
                    <span className="material-symbols-outlined text-[15px]">location_on</span>
                    设置地点
                  </Button>
                  {batchAiProgress ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-container-low px-3 py-1 font-mono text-xs text-primary">
                      <Spinner size="sm" />
                      AI 起名 {batchAiProgress.done}/{batchAiProgress.total}
                      <button
                        type="button"
                        onClick={handleStopBatchAi}
                        className="ml-1 rounded-full border border-border-subtle bg-surface px-2 py-0.5 font-sans text-[10.5px] text-outline hover:border-primary/40 hover:text-primary cursor-pointer"
                      >
                        停止
                      </button>
                    </span>
                  ) : batchAiConfirm ? (
                    <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-primary/25 bg-surface-paper px-2.5 py-1">
                      <label className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant cursor-pointer">
                        <input
                          type="checkbox"
                          checked={batchAiDesc}
                          onChange={(e) => setBatchAiDesc(e.target.checked)}
                          className="accent-primary"
                        />
                        附带描述
                      </label>
                      <Button size="sm" isDisabled={batchBusy} onPress={() => void handleBatchAiTitles()}>
                        开始 ({selected.size})
                      </Button>
                      <Button size="sm" variant="ghost" onPress={() => setBatchAiConfirm(false)}>
                        取消
                      </Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="secondary" isDisabled={batchBusy} onPress={() => setBatchAiConfirm(true)}>
                      <span className="material-symbols-outlined text-[15px]">auto_awesome</span>
                      AI 起名
                    </Button>
                  )}
                  {albums.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <Select
                        aria-label="批量归入相册"
                        className="w-40"
                        placeholder="归入相册..."
                        value={batchAlbumTarget || null}
                        onChange={(k) => {
                          if (k != null) {
                            const val = String(k);
                            setBatchAlbumTarget(val);
                            handleBatchAlbum(val);
                          }
                        }}
                      >
                        <Select.Trigger>
                          <Select.Value />
                          <Select.Indicator />
                        </Select.Trigger>
                        <Select.Popover>
                          <ListBox>
                            <ListBox.Item id="none" textValue="移出相册">移出相册</ListBox.Item>
                            {albumOptions.map((opt) => (
                              <ListBox.Item key={opt.id} id={opt.id} textValue={opt.label}>
                                {opt.label}
                              </ListBox.Item>
                            ))}
                          </ListBox>
                        </Select.Popover>
                      </Select>
                    </div>
                  )}
                  {batchConfirmDelete ? (
                    <>
                      <Button size="sm" variant="danger" isDisabled={batchBusy} onPress={handleBatchDelete}>
                        {batchBusy ? "删除中..." : "确认删除"}
                      </Button>
                      <Button size="sm" variant="ghost" onPress={() => setBatchConfirmDelete(false)}>
                        取消
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" variant="danger" onPress={() => setBatchConfirmDelete(true)}>
                      删除所选
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onPress={() => setSelected(new Set())}>
                    取消选择
                  </Button>
                </>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <Skeleton key={i} className="aspect-[4/3] rounded-2xl" />
                ))}
              </div>
            ) : filteredPhotos.length === 0 ? (
              <EmptyState className="border border-border-subtle bg-surface rounded-2xl py-16 text-center">
                {photoFiltering ? "无匹配照片" : "暂无照片"}
              </EmptyState>
            ) : photoView === "grid" ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {filteredPhotos.map((photo) => {
                  const isSel = selected.has(photo.id);
                  const albumTitle = photo.album_id ? albumNameById.get(photo.album_id) : "";
                  return (
                    <div
                      key={photo.id}
                      className={`group relative overflow-hidden rounded-2xl border bg-surface transition-all ${
                        isSel
                          ? "border-primary ring-2 ring-primary/25"
                          : "border-border-subtle hover:border-primary/40"
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-container-low">
                        <img
                          src={adminPhotoThumb(photo)}
                          alt={photo.title}
                          loading="lazy"
                          onClick={() => toggleSelect(photo.id)}
                          className="h-full w-full object-cover cursor-pointer transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        <div className="absolute top-2 left-2 z-10">
                          <Checkbox isSelected={isSel} onChange={() => toggleSelect(photo.id)}>
                            <Checkbox.Content>
                              <Checkbox.Control className="bg-white/90">
                                <Checkbox.Indicator />
                              </Checkbox.Control>
                            </Checkbox.Content>
                          </Checkbox>
                        </div>
                        <div className="absolute top-2 right-2 z-10 flex items-center gap-1">
                          {photo.latitude != null && photo.longitude != null && (
                            <span
                              title={photo.location_name || "已定位"}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm"
                            >
                              <span className="material-symbols-outlined text-[13px]">location_on</span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(photo)}
                            className={`rounded-full px-2 py-0.5 text-[10px] font-mono backdrop-blur-sm cursor-pointer ${
                              photo.is_published
                                ? "bg-black/55 text-white hover:bg-black/75"
                                : "bg-tertiary text-white"
                            }`}
                          >
                            {photo.is_published ? "已发" : "草稿"}
                          </button>
                        </div>
                      </div>

                      <div className="p-3">
                        <div className="truncate text-[13px] font-medium text-primary" title={photo.title}>
                          {photo.title || "无标题"}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-mono text-outline">
                          <span className="truncate">{formatDate(photo.shoot_time) || "—"}</span>
                          {albumTitle && <span className="truncate max-w-[90px] text-primary/70">{albumTitle}</span>}
                        </div>
                        <div className="mt-2.5 flex items-center justify-end gap-1 border-t border-border-subtle/70 pt-2">
                          <Button isIconOnly size="sm" variant="ghost" onPress={() => startEdit(photo)} aria-label="编辑">
                            <span className="material-symbols-outlined text-[16px]">edit</span>
                          </Button>
                          <HeroLink
                            href={`/photo/${photo.id}`}
                            aria-label="查看"
                            className="w-8 h-8 flex items-center justify-center text-on-surface-variant hover:text-primary hover:no-underline transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">visibility</span>
                          </HeroLink>
                          {deleteConfirm === photo.id ? (
                            <div className="flex gap-1">
                              <Button size="sm" variant="danger" onPress={() => handleDelete(photo.id)}>
                                确认
                              </Button>
                              <Button size="sm" variant="ghost" onPress={() => setDeleteConfirm(null)}>
                                取消
                              </Button>
                            </div>
                          ) : (
                            <Button isIconOnly size="sm" variant="ghost" onPress={() => setDeleteConfirm(photo.id)} aria-label="删除">
                              <span className="material-symbols-outlined text-[16px]">delete</span>
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <>
                <div className="hidden md:flex flex-col border border-border-subtle bg-surface rounded-2xl overflow-hidden">
                  <div className="flex items-center gap-4 border-b border-border-subtle p-4 text-label-caps text-outline bg-surface-container-low/60">
                    <div className={PHOTO_COL.check}>
                      <Checkbox isSelected={allVisibleSelected} onChange={toggleSelectAll}>
                        <Checkbox.Content>
                          <Checkbox.Control>
                            <Checkbox.Indicator />
                          </Checkbox.Control>
                        </Checkbox.Content>
                      </Checkbox>
                    </div>
                    <div className={PHOTO_COL.preview}>预览</div>
                    <div className={PHOTO_COL.title}>标题</div>
                    <div className={PHOTO_COL.date}>拍摄日期</div>
                    <div className={PHOTO_COL.status}>状态</div>
                    <div className={PHOTO_COL.actions}>操作</div>
                  </div>

                  {filteredPhotos.map((photo) => (
                    <div
                      key={photo.id}
                      className={`flex items-center gap-4 border-b border-border-subtle last:border-b-0 p-4 transition-colors ${
                        selected.has(photo.id) ? "bg-accent-soft/50" : "hover:bg-accent-soft/20"
                      }`}
                    >
                      <div className={PHOTO_COL.check}>
                        <Checkbox isSelected={selected.has(photo.id)} onChange={() => toggleSelect(photo.id)}>
                          <Checkbox.Content>
                            <Checkbox.Control>
                              <Checkbox.Indicator />
                            </Checkbox.Control>
                          </Checkbox.Content>
                        </Checkbox>
                      </div>
                      <div className={PHOTO_COL.preview}>
                        <HeroLink href={`/photo/${photo.id}`} aria-label={photo.title} className="block w-16 h-16 bg-surface-container overflow-hidden border border-border-subtle rounded-xl hover:no-underline">
                          <img src={adminPhotoThumb(photo)} alt={photo.title} loading="lazy" className="w-full h-full object-cover" />
                        </HeroLink>
                      </div>
                      <div className={`${PHOTO_COL.title} min-w-0`}>
                        <div className="text-body-md text-on-surface truncate">{photo.title || "无标题"}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-mono text-outline">
                          {photo.camera_model && <span>{photo.camera_model}</span>}
                          {photo.location_name && <span>· {photo.location_name}</span>}
                          {photo.album_id && albumNameById.get(photo.album_id) && (
                            <span className="text-primary/70">· {albumNameById.get(photo.album_id)}</span>
                          )}
                        </div>
                      </div>
                      <div className={`${PHOTO_COL.date} text-metadata-sm text-on-surface-variant`}>
                        {formatDate(photo.shoot_time) || "—"}
                        <div className="mt-1">
                          <Chip size="sm" variant="soft">
                            <Chip.Label>上传于 {formatDate(photo.created_at) || "—"}</Chip.Label>
                          </Chip>
                        </div>
                      </div>
                      <div className={PHOTO_COL.status}>
                        <Button size="sm" variant="ghost" className="px-1" onPress={() => handleTogglePublish(photo)}>
                          <Chip size="sm" color={photo.is_published ? "success" : "default"} variant="soft">
                            <Chip.Label>{photo.is_published ? "已发布" : "草稿"}</Chip.Label>
                          </Chip>
                        </Button>
                      </div>
                      <div className={PHOTO_COL.actions}>
                        <Button isIconOnly size="sm" variant="ghost" onPress={() => startEdit(photo)} aria-label="编辑">
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </Button>
                        <HeroLink href={`/photo/${photo.id}`} aria-label="查看" className="w-8 h-8 flex items-center justify-center text-on-surface-variant hover:text-primary hover:no-underline transition-colors">
                          <span className="material-symbols-outlined text-[18px]">visibility</span>
                        </HeroLink>

                        {deleteConfirm === photo.id ? (
                          <div className="flex gap-1">
                            <Button size="sm" variant="danger" onPress={() => handleDelete(photo.id)}>
                              确认
                            </Button>
                            <Button size="sm" variant="ghost" onPress={() => setDeleteConfirm(null)}>
                              取消
                            </Button>
                          </div>
                        ) : (
                          <Button isIconOnly size="sm" variant="ghost" onPress={() => setDeleteConfirm(photo.id)} aria-label="删除">
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="md:hidden flex flex-col gap-3">
                  {filteredPhotos.map((photo) => (
                    <Card key={photo.id} className="p-3 rounded-2xl flex-row gap-3 items-center shadow-none">
                      <Checkbox isSelected={selected.has(photo.id)} onChange={() => toggleSelect(photo.id)}>
                        <Checkbox.Content>
                          <Checkbox.Control>
                            <Checkbox.Indicator />
                          </Checkbox.Control>
                        </Checkbox.Content>
                      </Checkbox>
                      <HeroLink
                        href={`/photo/${photo.id}`}
                        aria-label={photo.title}
                        className="w-16 h-16 flex-shrink-0 bg-surface-container overflow-hidden border border-border-subtle block rounded-xl hover:no-underline"
                      >
                        <img src={adminPhotoThumb(photo)} alt={photo.title} loading="lazy" className="w-full h-full object-cover" />
                      </HeroLink>
                      <div className="flex-1 min-w-0">
                        <div className="text-body-md text-on-surface truncate font-medium">
                          {photo.title || "无标题"}
                        </div>
                        <div className="text-metadata-sm text-on-surface-variant mt-0.5">
                          {formatDate(photo.shoot_time) || "—"}
                        </div>
                        <Button size="sm" variant="ghost" className="mt-1.5 px-1" onPress={() => handleTogglePublish(photo)}>
                          <Chip size="sm" color={photo.is_published ? "success" : "default"} variant="soft">
                            <Chip.Label>{photo.is_published ? "已发布" : "草稿"}</Chip.Label>
                          </Chip>
                        </Button>
                      </div>
                      <div className="flex flex-col gap-1 flex-shrink-0">
                        <Button isIconOnly size="sm" variant="ghost" onPress={() => startEdit(photo)} aria-label="编辑">
                          <span className="material-symbols-outlined text-[20px]">edit</span>
                        </Button>
                        <Button isIconOnly size="sm" variant="ghost" onPress={() => setDeleteConfirm(photo.id)} aria-label="删除">
                          <span className="material-symbols-outlined text-[20px]">delete</span>
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </div>
          )}

          {/* Albums */}
          {activeTab === "albums" && (
          <div>
            <header className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-border-subtle pb-4">
              <h2 className="text-2xl text-primary" style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}>
                相册
              </h2>
              <Button size="sm" onPress={() => openAlbumEditor()}>
                <span className="material-symbols-outlined text-[16px]">add</span>
                新建相册
              </Button>
            </header>

            {albums.length === 0 ? (
              <EmptyState className="flex flex-col items-center justify-center py-24 border border-dashed border-border-subtle bg-surface rounded-2xl text-on-surface-variant">
                <span className="material-symbols-outlined text-5xl mb-3 text-outline">photo_album</span>
                <p className="text-body-md text-on-surface-variant">暂无相册</p>
              </EmptyState>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {albums.map((album) => (
                  <div key={album.id} className="overflow-hidden rounded-2xl border border-border-subtle bg-surface transition-colors hover:border-primary/40">
                    <HeroLink href={`/album/${album.slug}`} aria-label={album.title} className="block aspect-[4/3] bg-surface-container relative hover:no-underline overflow-hidden">
                      {album.cover_photo_id ? (
                        <img
                          src={album.cover_thumb_url || adminPhotoUrl(album.cover_photo_id)}
                          alt=""
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="material-symbols-outlined text-5xl text-outline">photo_album</span>
                        </div>
                      )}
                      <span className="absolute bottom-2.5 right-2.5 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-mono text-white backdrop-blur-sm">
                        {album.photo_count} 张
                      </span>
                    </HeroLink>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[16px] text-primary truncate font-medium" style={{ fontFamily: "var(--font-display)" }}>
                            {album.title}
                          </div>
                          <div className="mt-0.5 text-[11px] font-mono text-outline truncate">
                            /album/{album.slug}
                          </div>
                        </div>
                        <Button size="sm" variant="ghost" className="px-1 shrink-0" onPress={() => handleToggleAlbumPublish(album)}>
                          <Chip size="sm" color={album.is_published ? "success" : "default"} variant="soft">
                            <Chip.Label>{album.is_published ? "已发布" : "草稿"}</Chip.Label>
                          </Chip>
                        </Button>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border-subtle/70 pt-3">
                        <Button
                          size="sm"
                          variant="ghost"
                          onPress={() => handleTabSwitch("photos", { album: String(album.id), status: "all", gps: "all" })}
                        >
                          <span className="material-symbols-outlined text-[15px]">photo_library</span>
                          管理成员
                        </Button>
                        <div className="flex gap-1">
                          <Button isIconOnly size="sm" variant="ghost" onPress={() => openAlbumEditor(album)} aria-label="编辑">
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </Button>
                          <Button
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            onPress={() => {
                              if (window.confirm(`确定删除相册「${album.title}」吗？照片会保留。`)) handleDeleteAlbum(album.slug);
                            }}
                            aria-label="删除"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}

          {/* Gear — 面板自带取数与上传，逻辑都在 components/admin/GearPanel.tsx */}
          {activeTab === "gear" && <GearPanel />}

          {/* Blog */}
          {activeTab === "blog" && (
          <div className="flex flex-col gap-6">
            <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-4">
              <div>
                <h2 className="text-2xl text-primary" style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}>
                  笔记
                </h2>
              </div>
              <Button size="sm" onPress={() => openArticleEditor()}>
                <span className="material-symbols-outlined text-[16px]">add</span>
                新建笔记
              </Button>
            </header>

            {articles.length === 0 ? (
              <EmptyState className="flex flex-col items-center justify-center py-24 border border-dashed border-border-subtle bg-surface rounded-2xl text-on-surface-variant">
                <span className="material-symbols-outlined text-5xl mb-3 text-outline">article</span>
                <p className="text-body-md text-on-surface-variant">暂无笔记</p>
              </EmptyState>
            ) : (
              <div className="flex flex-col gap-3">
                {articles.map((article) => {
                  const coverPhoto = article.cover_photo_id
                    ? photos.find((p) => p.id === article.cover_photo_id)
                    : undefined;
                  const coverSrc = coverPhoto
                    ? adminPhotoThumb(coverPhoto)
                    : article.cover_photo_id
                      ? adminPhotoUrl(article.cover_photo_id)
                      : "";
                  return (
                    <Card
                      key={article.id}
                      className="rounded-2xl border border-border-subtle bg-surface p-4 md:p-5 shadow-none transition-colors hover:border-primary/35"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                        <div className="h-20 w-full sm:h-16 sm:w-24 shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-surface-container-low flex items-center justify-center">
                          {coverSrc ? (
                            <img src={coverSrc} alt={article.title} loading="lazy" className="h-full w-full object-cover" />
                          ) : (
                            <span className="material-symbols-outlined text-[24px] text-outline/60">article</span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3
                              className="truncate text-[16px] text-primary font-medium"
                              style={{ fontFamily: "var(--font-display)" }}
                            >
                              {article.title || "无标题"}
                            </h3>
                            <span className="text-[11px] font-mono text-outline truncate">
                              /blog/{article.slug}
                            </span>
                          </div>
                          {article.excerpt && (
                            <p className="mt-1 line-clamp-1 text-xs text-on-surface-variant">
                              {article.excerpt}
                            </p>
                          )}
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-mono text-outline">
                            <span>
                              {new Date(article.created_at).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })}
                            </span>
                            <span>{article.views} 次浏览</span>
                            {article.tags && (
                              <span className="truncate max-w-[240px]">
                                {article.tags.split(",").filter(Boolean).map((t) => `#${t.trim()}`).join(" ")}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 border-t border-border-subtle/70 pt-3 sm:border-t-0 sm:pt-0">
                          <Button size="sm" variant="ghost" className="px-1" onPress={() => handleToggleArticlePublish(article)}>
                            <Chip size="sm" color={article.is_published ? "success" : "default"} variant="soft">
                              <Chip.Label>{article.is_published ? "已发布" : "草稿"}</Chip.Label>
                            </Chip>
                          </Button>
                          <div className="flex items-center gap-1">
                            <Button isIconOnly size="sm" variant="ghost" onPress={() => openArticleEditor(article)} aria-label="编辑">
                              <span className="material-symbols-outlined text-[18px]">edit</span>
                            </Button>
                            <HeroLink href={`/blog/${article.slug}`} aria-label="查看" className="w-8 h-8 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-primary/[0.06] hover:text-primary hover:no-underline transition-colors">
                              <span className="material-symbols-outlined text-[18px]">visibility</span>
                            </HeroLink>
                            <Button
                              isIconOnly
                              size="sm"
                              variant="ghost"
                              onPress={() => {
                                if (window.confirm(`确定删除「${article.title}」吗？`)) handleDeleteArticle(article.slug);
                              }}
                              aria-label="删除"
                            >
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
          )}

          {/* Comments */}
          {activeTab === "comments" && (
            <CommentsPanel onCountChange={setCommentsCount} />
          )}

          {/* Analytics */}
          {activeTab === "analytics" && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-headline-lg text-primary">访问分析</h2>
              <Button size="sm" variant="tertiary" onPress={loadAnalytics}>
                刷新
              </Button>
            </div>

            {!analytics ? (
              /* 逐块照抄下方真实布局的行列与间距类，条高取文本行盒高度，故加载前后总高基本不变 */
              <div role="status" aria-label="正在加载访问分析" className="relative flex flex-col gap-8">
                {/* 绝对定位在标题行下方的 24px 空档里，可见但不额外撑高 */}
                <p className="absolute top-[-24px] left-0 text-metadata-sm text-outline">
                  正在加载访问分析...
                </p>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Card key={i} className="p-4">
                      <Skeleton className="h-[38.4px] w-3/5 rounded-lg" />
                      <Skeleton className="h-2.5 w-2/5 rounded-md" />
                    </Card>
                  ))}
                </div>

                <div>
                  <div className="border-b border-primary/15 pb-2 mb-3">
                    <Skeleton className="h-2.5 w-24" />
                  </div>
                  <Skeleton className="h-32 w-full rounded-lg" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {[0, 1, 2].map((i) => (
                    <div key={i}>
                      <div className="border-b border-primary/15 pb-2 mb-3">
                        <Skeleton className="h-2.5 w-24" />
                      </div>
                      <div className="flex flex-col gap-2">
                        {[0, 1, 2, 3].map((j) => (
                          <Skeleton key={j} className="h-[16.8px] w-full" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-8">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {[
                    { label: "今日 PV", value: analytics.today_pv },
                    { label: "今日 UV", value: analytics.today_uv },
                    { label: "本周 PV", value: analytics.week_pv },
                    { label: "总 PV", value: analytics.total_pv },
                    { label: "总 UV", value: analytics.total_uv },
                  ].map((s) => (
                    <Card key={s.label} className="p-4">
                      <div className="text-headline-lg text-primary">{s.value}</div>
                      <div className="text-label-caps text-outline uppercase">{s.label}</div>
                    </Card>
                  ))}
                </div>

                <Card className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-none">
                  <div className="mb-3 flex items-baseline justify-between border-b border-border-subtle/70 pb-3">
                    <h3 className="text-[13px] font-medium tracking-[0.06em] text-primary">最近 7 天趋势</h3>
                    <span className="text-[11px] font-mono text-outline">PV</span>
                  </div>
                  <AreaTrendChart
                    data={analytics.daily.map((d) => ({ name: d.date.slice(5), count: d.pv }))}
                    height={172}
                    unit="PV"
                  />
                </Card>

                <VisitorWorldMap mode="embedded" />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <Card className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-none gap-3">
                    <h3 className="text-[12px] font-medium tracking-[0.06em] text-primary border-b border-border-subtle/70 pb-2.5">热门页面（7 天）</h3>
                    <div className="flex flex-col gap-2">
                      {analytics.top_pages.length === 0 && <EmptyState>暂无数据</EmptyState>}
                      {analytics.top_pages.map((p) => (
                        <div key={p.path} className="flex items-center justify-between gap-2 text-metadata-sm">
                          <span className="text-on-surface truncate">{p.path}</span>
                          <span className="text-primary font-mono tabular-nums">{p.count}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                  <Card className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-none gap-3">
                    <h3 className="text-[12px] font-medium tracking-[0.06em] text-primary border-b border-border-subtle/70 pb-2.5">热门照片</h3>
                    <div className="flex flex-col gap-2">
                      {analytics.top_photos.length === 0 && <EmptyState>暂无数据</EmptyState>}
                      {analytics.top_photos.map((p) => (
                        <HeroLink key={p.id} href={`/photo/${p.id}`} className="flex items-center justify-between gap-2 text-metadata-sm">
                          <span className="text-on-surface truncate">{p.title}</span>
                          <span className="text-primary font-mono tabular-nums">{p.views}</span>
                        </HeroLink>
                      ))}
                    </div>
                  </Card>
                  <Card className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-none gap-3">
                    <h3 className="text-[12px] font-medium tracking-[0.06em] text-primary border-b border-border-subtle/70 pb-2.5">热门文章</h3>
                    <div className="flex flex-col gap-2">
                      {analytics.top_articles.length === 0 && <EmptyState>暂无数据</EmptyState>}
                      {analytics.top_articles.map((a) => (
                        <HeroLink key={a.slug} href={`/blog/${a.slug}`} className="flex items-center justify-between gap-2 text-metadata-sm">
                          <span className="text-on-surface truncate">{a.title}</span>
                          <span className="text-primary font-mono tabular-nums">{a.views}</span>
                        </HeroLink>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>
            )}
          </div>
          )}

          {/* Services */}
          {activeTab === "services" && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-headline-lg text-primary">服务健康检测</h2>
              <Button size="sm" variant="tertiary" isPending={servicesLoading} onPress={loadServices}>
                {servicesLoading ? "检测中..." : "重新检测"}
              </Button>
            </div>

            {!services ? (
              <p className="text-metadata-sm text-outline mb-6">
                {servicesLoading ? "正在检测所有服务..." : "点击「重新检测」运行完整健康检查。"}
              </p>
            ) : (
              fullCheckDone && (
                <Card
                  className={`mb-6 p-4 flex-row items-center gap-3 border ${
                    services.ok_count === services.total ? "border-[var(--accent)]/40 bg-accent-soft/30" : "border-[var(--danger)]/40 bg-danger-soft/30"
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full ${services.ok_count === services.total ? "bg-[var(--accent)]" : "bg-[var(--danger)]"}`} />
                  <span className="text-body-md text-on-surface">
                    {services.ok_count} / {services.total} 项服务可用
                  </span>
                  <span className="text-metadata-sm text-outline ml-auto">检测于 {services.checked_at}</span>
                </Card>
              )
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {displayServices.map((s) => (
                <Card
                  key={s.name}
                  className={`p-4 gap-1.5 ${s.ok === false ? "border-[var(--danger)]/50 bg-danger-soft/20" : ""}`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                        s.ok === null ? "bg-[var(--muted)]" : s.ok ? "bg-[var(--accent)]" : "bg-[var(--danger)]"
                      }`}
                    />
                    <span className="text-body-md text-on-surface font-medium truncate">{s.name}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="ml-auto"
                      isDisabled={s.checking || servicesLoading}
                      onPress={() => checkSingleService(s.name)}
                      aria-label="重新检测此服务"
                    >
                      {s.checking ? "..." : "检测"}
                    </Button>
                  </div>
                  <div className="text-metadata-sm text-outline truncate" title={s.url}>
                    {s.url}
                  </div>
                  <div className="text-metadata-sm">
                    <span className={s.ok === null ? "text-[var(--muted)]" : s.ok ? "text-primary" : "text-[var(--danger)]"}>
                      {s.ok === null ? "未检测" : s.ok ? "正常" : "故障"} · {s.latency_ms}ms
                    </span>
                  </div>
                  {s.ok === false && s.detail && (
                    <div className="text-metadata-sm text-[var(--danger)] break-all">{s.detail}</div>
                  )}
                </Card>
              ))}
            </div>
          </div>
          )}

          {/* 地图 */}
          {activeTab === "map" && (() => {
            const geotaggedPhotos = photos.filter((p) => p.latitude != null && p.longitude != null);
            const locationSet = new Set(
              geotaggedPhotos.map((p) => (p.location_name || "").trim()).filter(Boolean),
            );
            return (
              <MapSettingsPanel
                mapCfg={mapCfg}
                mapCfgSaving={mapCfgSaving}
                saveMapSetting={saveMapSetting}
                cartoConfigured={Boolean(cartoCred?.configured)}
                cartoKey={cartoKey}
                setCartoKey={setCartoKey}
                cartoDirty={cartoDirty}
                setCartoDirty={setCartoDirty}
                cartoSaving={cartoSaving}
                cartoVerifying={cartoVerifying}
                cartoVerify={cartoVerify}
                setCartoVerify={setCartoVerify}
                saveCartoKey={saveCartoKey}
                verifyCartoKey={verifyCartoKey}
                amapConfigured={Boolean(amapCred?.configured)}
                amapKey={amapKey}
                setAmapKey={setAmapKey}
                amapDirty={amapDirty}
                setAmapDirty={setAmapDirty}
                amapSaving={amapSaving}
                amapVerifying={amapVerifying}
                amapVerify={amapVerify}
                setAmapVerify={setAmapVerify}
                saveAmapKey={saveAmapKey}
                verifyAmapKey={verifyAmapKey}
                geoSummary={{
                  totalPhotos: photos.length,
                  geotaggedPhotos: geotaggedPhotos.length,
                  unlocatedPhotos: Math.max(0, photos.length - geotaggedPhotos.length),
                  locationCount: locationSet.size,
                }}
                onJumpUnlocated={() => {
                  setGpsFilter("without");
                  setActiveTab("photos");
                }}
                regeocoding={regeocoding}
                onRegeocodeAll={handleRegeocodeAll}
              />
            );
          })()}

          {/* Users */}
          {activeTab === "users" && (
          <div className="flex flex-col gap-6">
            <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-4">
              <div>
                <span
                  className="text-[11px] uppercase tracking-[0.18em] text-outline"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Access Control
                </span>
                <h2 className="mt-0.5 text-2xl text-primary" style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}>
                  管理员
                </h2>
              </div>
              <span className="text-xs font-mono text-outline tabular-nums">
                {users.length} 个账号
              </span>
            </header>

            <Card className="rounded-2xl border border-border-subtle bg-surface p-6 gap-3 shadow-none">
              <h3 className="text-sm font-medium text-primary border-b border-border-subtle/70 pb-3">账号列表</h3>
              <div className="divide-y divide-border-subtle/70">
                {users.map((u) => (
                  <div key={u.id} className="py-3.5 flex flex-wrap items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface-container-low text-primary">
                      <span className="material-symbols-outlined text-[18px]">
                        {u.is_admin ? "verified_user" : "person_add"}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-primary truncate">
                        {u.username}
                        {u.id === me?.id && (
                          <span className="ml-2 rounded-full bg-primary/[0.07] px-2 py-0.5 text-[10px] font-mono text-primary">
                            当前
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-outline">ID #{u.id}</div>
                    </div>
                    <Chip size="sm" color={u.is_admin ? "success" : "warning"} variant="soft">
                      <Chip.Label>{u.is_admin ? "管理员" : "待授权"}</Chip.Label>
                    </Chip>
                    {!u.is_admin && (
                      <Button size="sm" variant="secondary" onPress={() => handleGrantAdmin(u.id)}>
                        授权
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="danger-soft"
                      isDisabled={u.id === me?.id}
                      onPress={() => handleDeleteUser(u.id)}
                      aria-label={u.id === me?.id ? "不能删除自己" : "删除该账号"}
                    >
                      删除
                    </Button>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="rounded-2xl border border-border-subtle bg-surface p-6 gap-4 shadow-none">
              <h3 className="text-sm font-medium text-primary border-b border-border-subtle/70 pb-3">添加管理员</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <LabeledInput label="用户名" value={newUsername} onChange={(v) => { setNewUsername(v); setUserError(""); }} placeholder="用户名" />
                <LabeledInput label="密码（至少 6 位）" value={newPassword} onChange={(v) => { setNewPassword(v); setUserError(""); }} type="password" placeholder="••••••••" />
              </div>
              {userError && (
                <p className="text-metadata-sm text-[var(--danger)]">{userError}</p>
              )}
              <Button isPending={userSaving} isDisabled={userSaving} onPress={handleCreateUser} className="self-start px-6">
                {userSaving ? "创建中..." : "创建管理员"}
              </Button>
            </Card>
          </div>
          )}
          </div>
        </main>
      </div>

      {/* 移动端功能导航抽屉 */}
      <Drawer.Backdrop
        isOpen={navDrawerState.isOpen}
        onOpenChange={navDrawerState.setOpen}
      >
        <Drawer.Content placement="left">
          <Drawer.Dialog>
            <Drawer.CloseTrigger />
            <Drawer.Header>
              <Drawer.Heading className="text-label-caps text-on-surface-variant">
                功能导航
              </Drawer.Heading>
            </Drawer.Header>
            <Drawer.Body className="pt-2 px-3">
              <NavList
                activeTab={activeTab}
                onSelect={handleTabSwitch}
                moreExpanded={moreExpanded}
                onToggleMore={toggleMore}
                groupSuffix="drawer"
                collapsed={false}
              />
            </Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>

      {/* Album Edit Modal */}
      {albumModal && (
        <Modal.Backdrop isOpen={albumModalState.isOpen} onOpenChange={albumModalState.setOpen} variant="blur">
          <Modal.Container scroll="inside">
            <Modal.Dialog className="sm:max-w-lg">
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>{albumModal.editing ? `编辑相册：${albumModal.album?.slug}` : "新建相册"}</Modal.Heading>
              </Modal.Header>
              <Modal.Body className="space-y-4">
                <LabeledInput label="标题 *" value={albumForm.title} onChange={(v) => setAlbumForm({ ...albumForm, title: v })} placeholder="乌兰察布之旅" />
                <LabeledInput label="别名（URL）" value={albumForm.slug} onChange={(v) => setAlbumForm({ ...albumForm, slug: v })} placeholder="ulanqab-trip" />
                <LabeledTextarea label="描述" value={albumForm.description} onChange={(v) => setAlbumForm({ ...albumForm, description: v })} rows={3} />
                {(() => {
                  const selectedCover = albumForm.cover_photo_id
                    ? photos.find((p) => String(p.id) === albumForm.cover_photo_id)
                    : undefined;
                  return (
                    <div className="space-y-2">
                      <span className="block text-label-caps text-outline">封面照片</span>
                      <div className="flex items-center gap-3 rounded-xl border border-border-subtle bg-surface-container-low p-2.5">
                        <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-surface">
                          {selectedCover ? (
                            <img
                              src={adminPhotoThumb(selectedCover)}
                              alt={selectedCover.title || ""}
                              className="h-full w-full object-cover"
                            />
                          ) : albumForm.cover_photo_id ? (
                            <img
                              src={adminPhotoUrl(parseInt(albumForm.cover_photo_id, 10))}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-outline/60">
                              <span className="material-symbols-outlined text-[20px]">photo_album</span>
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-body-md text-primary">
                            {selectedCover
                              ? `#${selectedCover.id} · ${selectedCover.title || selectedCover.original_filename || "无标题"}`
                              : albumForm.cover_photo_id
                                ? `#${albumForm.cover_photo_id}`
                                : "自动使用相册最新照片"}
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <Button size="sm" variant="secondary" onPress={() => setPickerMode("albumCover")}>
                              <span className="material-symbols-outlined text-[15px]">photo_library</span>
                              可视化选择封面
                            </Button>
                            {albumForm.cover_photo_id && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onPress={() => setAlbumForm({ ...albumForm, cover_photo_id: "" })}
                              >
                                恢复自动
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </Modal.Body>
              <Modal.Footer>
                <Button variant="secondary" onPress={() => setAlbumModal(null)}>
                  取消
                </Button>
                <Button isDisabled={albumSaving || !albumForm.title.trim()} isPending={albumSaving} onPress={handleSaveAlbum}>
                  {albumSaving ? "保存中..." : "保存相册"}
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      )}

      {/* Article Edit Modal */}
      {articleModal && (
        <Modal.Backdrop isOpen={articleModalState.isOpen} onOpenChange={articleModalState.setOpen} variant="blur">
          <Modal.Container scroll="inside">
            <Modal.Dialog className={articleViewMode === "split" ? "sm:max-w-5xl" : "sm:max-w-3xl"}>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>{articleModal.editing ? `编辑笔记：${articleModal.article?.slug}` : "新建笔记"}</Modal.Heading>
              </Modal.Header>
              <Modal.Body className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <LabeledInput label="标题 *" value={articleForm.title} onChange={(v) => setArticleForm({ ...articleForm, title: v })} placeholder="我的第一篇笔记" />
                  <LabeledInput label="别名（URL）" value={articleForm.slug} onChange={(v) => setArticleForm({ ...articleForm, slug: v })} placeholder="my-first-post" />
                </div>
                <LabeledInput
                  label="摘要"
                  value={articleForm.excerpt}
                  onChange={(v) => setArticleForm({ ...articleForm, excerpt: v })}
                  placeholder="显示在笔记列表中的简短摘要"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  <LabeledInput label="标签（逗号分隔）" value={articleForm.tags} onChange={(v) => setArticleForm({ ...articleForm, tags: v })} placeholder="旅行，悉尼，黑白" />
                  {(() => {
                    const selectedCover = articleForm.cover_photo_id
                      ? photos.find((p) => String(p.id) === articleForm.cover_photo_id)
                      : undefined;
                    return (
                      <div className="space-y-1.5">
                        <span className="block text-label-caps text-outline">封面照片（可选）</span>
                        <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-surface-container-low p-2">
                          <div className="h-11 w-16 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-surface">
                            {selectedCover ? (
                              <img src={adminPhotoThumb(selectedCover)} alt="" className="h-full w-full object-cover" />
                            ) : articleForm.cover_photo_id ? (
                              <img src={adminPhotoUrl(parseInt(articleForm.cover_photo_id, 10))} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-outline/60">
                                <span className="material-symbols-outlined text-[18px]">image</span>
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-metadata-sm text-primary">
                              {selectedCover
                                ? `#${selectedCover.id} · ${selectedCover.title || "无标题"}`
                                : articleForm.cover_photo_id
                                  ? `#${articleForm.cover_photo_id}`
                                  : "未设置封面"}
                            </div>
                            <div className="mt-1 flex items-center gap-1.5">
                              <Button size="sm" variant="secondary" onPress={() => setPickerMode("articleCover")}>
                                选封面图
                              </Button>
                              {articleForm.cover_photo_id && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onPress={() => setArticleForm({ ...articleForm, cover_photo_id: "" })}
                                >
                                  清除
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Markdown 工具栏 + 实时分屏预览 */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-label-caps text-outline">内容（Markdown）</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button size="sm" variant="secondary" onPress={() => setPickerMode("articleInsert")}>
                        <span className="material-symbols-outlined text-[15px]">add_photo_alternate</span>
                        插入图库照片
                      </Button>
                      <div className="inline-flex items-center rounded-full border border-border-subtle bg-surface p-0.5 text-xs">
                        <button
                          type="button"
                          onClick={() => setArticleViewMode("edit")}
                          className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${
                            articleViewMode === "edit" ? "bg-primary text-white" : "text-on-surface-variant hover:text-primary"
                          }`}
                        >
                          编辑
                        </button>
                        <button
                          type="button"
                          onClick={() => setArticleViewMode("split")}
                          className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${
                            articleViewMode === "split" ? "bg-primary text-white" : "text-on-surface-variant hover:text-primary"
                          }`}
                        >
                          分屏预览
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className={articleViewMode === "split" ? "grid grid-cols-1 lg:grid-cols-2 gap-4" : ""}>
                    <TextField
                      fullWidth
                      value={articleForm.content_md}
                      onChange={(v) => setArticleForm({ ...articleForm, content_md: v })}
                    >
                      <Label className="sr-only">内容（Markdown）</Label>
                      <TextArea
                        rows={16}
                        placeholder={"# 标题\n\n使用 Markdown 撰写你的笔记...\n\n- 支持 **粗体**、图片、代码块"}
                        className="font-mono text-xs leading-relaxed"
                      />
                    </TextField>

                    {articleViewMode === "split" && (
                      <div className="flex flex-col rounded-xl border border-border-subtle bg-surface overflow-hidden max-h-[420px]">
                        <div className="flex items-center justify-between border-b border-border-subtle/70 bg-surface-container-low px-3.5 py-2 text-[11px] font-mono text-outline">
                          <span>LIVE PREVIEW</span>
                          <span>{articlePreviewLoading ? "渲染中..." : "后端实时同步"}</span>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4">
                          {articleForm.content_md.trim() ? (
                            <article
                              className="prose prose-sm prose-neutral max-w-none prose-img:rounded-xl"
                              dangerouslySetInnerHTML={{ __html: articlePreviewHtml }}
                            />
                          ) : (
                            <p className="text-metadata-sm text-outline">在左侧输入 Markdown 即可实时预览...</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Modal.Body>
              <Modal.Footer>
                <Button variant="secondary" onPress={() => setArticleModal(null)}>
                  取消
                </Button>
                <Button isDisabled={articleSaving || !articleForm.title.trim()} isPending={articleSaving} onPress={handleSaveArticle}>
                  {articleSaving ? "保存中..." : "保存笔记"}
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      )}

      {/* Photo Edit Modal */}
      {editingPhoto && (() => {
        const editingIndex = filteredPhotos.findIndex((p) => p.id === editingPhoto.id);
        const prevPhoto = editingIndex > 0 ? filteredPhotos[editingIndex - 1] : null;
        const nextPhoto =
          editingIndex >= 0 && editingIndex < filteredPhotos.length - 1
            ? filteredPhotos[editingIndex + 1]
            : null;
        return (
          <Modal.Backdrop isOpen={photoModalState.isOpen} onOpenChange={photoModalState.setOpen} variant="blur">
            <Modal.Container scroll="inside">
              <Modal.Dialog className="sm:max-w-2xl">
                <Modal.CloseTrigger />
                <Modal.Header>
                  <div className="flex items-center justify-between gap-3 pr-8">
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={adminPhotoThumb(editingPhoto)} alt="" className="w-11 h-11 object-cover border border-border-subtle rounded-lg shrink-0" />
                      <div className="min-w-0">
                        <Modal.Heading className="truncate">编辑照片 #{editingPhoto.id}</Modal.Heading>
                        {editingIndex >= 0 && (
                          <div className="text-[11px] font-mono text-outline tabular-nums">
                            {editingIndex + 1} / {filteredPhotos.length}
                          </div>
                        )}
                      </div>
                    </div>
                    {editingIndex >= 0 && (
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          isIconOnly
                          size="sm"
                          variant="secondary"
                          isDisabled={!prevPhoto || photoSaving}
                          aria-label="上一张"
                          onPress={() => prevPhoto && startEdit(prevPhoto)}
                        >
                          <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                        </Button>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="secondary"
                          isDisabled={!nextPhoto || photoSaving}
                          aria-label="下一张"
                          onPress={() => nextPhoto && startEdit(nextPhoto)}
                        >
                          <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                        </Button>
                      </div>
                    )}
                  </div>
                </Modal.Header>
                <Modal.Body className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <div className="flex h-6 items-center justify-between gap-2">
                        <span className="text-label-caps text-outline">标题</span>
                        <button
                          type="button"
                          disabled={editAiLoading}
                          onClick={() => void handleEditAiSuggest()}
                          className="inline-flex h-6 items-center gap-1 rounded-full border border-border-subtle bg-surface-container-low px-2 text-[11px] leading-none text-primary transition-colors hover:border-primary/45 disabled:opacity-50 cursor-pointer"
                        >
                          {editAiLoading ? (
                            <Spinner size="sm" />
                          ) : (
                            <span className="material-symbols-outlined text-[13px] text-tertiary">auto_awesome</span>
                          )}
                          <span>{editAiLoading ? "生成中…" : "AI 起名"}</span>
                        </button>
                      </div>
                      <Input
                        aria-label="标题"
                        value={editForm.title || ""}
                        onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                        className="h-10 w-full"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex h-6 items-center">
                        <label htmlFor="edit-photo-album" className="text-label-caps text-outline">
                          相册
                        </label>
                      </div>
                      <div className="relative">
                        <select
                          id="edit-photo-album"
                          value={editForm.album_id || ""}
                          onChange={(e) => setEditForm({ ...editForm, album_id: e.target.value })}
                          className="h-10 w-full appearance-none rounded-xl border border-border-subtle bg-surface px-3 pr-9 text-sm text-primary outline-none transition-colors focus:border-primary/60 cursor-pointer"
                        >
                          <option value="">不属于任何相册</option>
                          {albumOptions.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.label}
                            </option>
                          ))}
                        </select>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px] text-outline"
                        >
                          expand_more
                        </span>
                      </div>
                    </div>
                  </div>

                  {editAiResult && editAiResult.titles.length > 0 && (
                    <div className="rounded-xl border border-border-subtle bg-surface-paper p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] text-outline">
                          AI 候选{editAiResult.model ? ` · ${editAiResult.model}` : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditAiResult(null)}
                          className="text-[11px] text-outline hover:text-primary cursor-pointer"
                        >
                          收起
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {editAiResult.titles.map((cand) => (
                          <button
                            key={cand}
                            type="button"
                            onClick={() => setEditForm((prev) => ({ ...prev, title: cand }))}
                            className="rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs text-primary transition-colors hover:border-primary hover:bg-primary hover:text-on-primary cursor-pointer"
                          >
                            {cand}
                          </button>
                        ))}
                      </div>
                      {editAiResult.description && (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle/70 bg-surface/80 px-2.5 py-1.5 text-xs text-on-surface-variant">
                          <span className="min-w-0 flex-1">{editAiResult.description}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setEditForm((prev) => ({ ...prev, description: editAiResult.description }))
                            }
                            className="shrink-0 rounded-full border border-border-subtle px-2 py-0.5 text-[10.5px] text-primary hover:border-primary/45 cursor-pointer"
                          >
                            填入描述
                          </button>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 border-t border-border-subtle/70 pt-2">
                        <input
                          type="text"
                          value={editAiHint}
                          disabled={editAiLoading}
                          onChange={(e) => setEditAiHint(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void handleEditAiSuggest(editAiHint);
                            }
                          }}
                          placeholder="补充提示（如地标、建筑名、背景故事…）"
                          aria-label="补充 AI 提示"
                          className="h-8 min-w-0 flex-1 rounded-lg border border-border-subtle bg-surface px-2.5 text-xs text-primary placeholder:text-outline/70 outline-none transition-colors focus:border-primary/50 disabled:opacity-50"
                        />
                        <button
                          type="button"
                          disabled={editAiLoading}
                          onClick={() => void handleEditAiSuggest(editAiHint)}
                          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border-subtle bg-surface px-2.5 text-xs text-primary transition-colors hover:border-primary hover:bg-primary hover:text-on-primary disabled:opacity-45 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
                          <span>重生成</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <LabeledInput
                      label="拍摄时间"
                      type="datetime-local"
                      value={editForm.shoot_time || ""}
                      onChange={(v) => setEditForm({ ...editForm, shoot_time: v })}
                    />
                    <LabeledInput
                      label="地点名称"
                      value={editForm.location_name || ""}
                      onChange={(v) => setEditForm({ ...editForm, location_name: v })}
                    />
                  </div>

                  <div className="rounded-xl border border-border-subtle bg-surface-container-low p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-label-caps text-outline">地理坐标</span>
                      <Button size="sm" variant="secondary" onPress={() => setEditLocationOpen(true)}>
                        <span className="material-symbols-outlined text-[15px]">map</span>
                        地图选点
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <LabeledInput
                        label="纬度"
                        value={editForm.latitude || ""}
                        onChange={(v) => setEditForm({ ...editForm, latitude: v })}
                      />
                      <LabeledInput
                        label="经度"
                        value={editForm.longitude || ""}
                        onChange={(v) => setEditForm({ ...editForm, longitude: v })}
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-border-subtle bg-surface-container-low p-3 space-y-3">
                    <span className="block text-label-caps text-outline">拍摄器材（可从器材库快选或手动输入）</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-2">
                        {cameraGearOptions.length > 0 && (
                          <div className="relative">
                            <select
                              aria-label="从器材库选择机身"
                              value={
                                cameraGearOptions.some((c) => c.model === editForm.camera_model)
                                  ? editForm.camera_model
                                  : ""
                              }
                              onChange={(e) => {
                                if (e.target.value) {
                                  setEditForm((prev) => ({ ...prev, camera_model: e.target.value }));
                                }
                              }}
                              className="h-9 w-full appearance-none rounded-xl border border-border-subtle bg-surface px-3 pr-9 text-xs text-primary outline-none transition-colors focus:border-primary/60 cursor-pointer"
                            >
                              <option value="">从器材库选择机身…</option>
                              {cameraGearOptions.map((c) => (
                                <option key={c.model} value={c.model}>
                                  {c.display}
                                </option>
                              ))}
                            </select>
                            <span
                              aria-hidden="true"
                              className="pointer-events-none material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-[17px] text-outline"
                            >
                              expand_more
                            </span>
                          </div>
                        )}
                        <LabeledInput
                          label="相机型号"
                          value={editForm.camera_model || ""}
                          onChange={(v) => setEditForm({ ...editForm, camera_model: v })}
                        />
                      </div>

                      <div className="space-y-2">
                        {lensGearOptions.length > 0 && (
                          <div className="relative">
                            <select
                              aria-label="从器材库选择镜头"
                              value={
                                lensGearOptions.some((l) => l.model === editForm.lens_model)
                                  ? editForm.lens_model
                                  : ""
                              }
                              onChange={(e) => {
                                if (e.target.value) pickLensFromGear(e.target.value);
                              }}
                              className="h-9 w-full appearance-none rounded-xl border border-border-subtle bg-surface px-3 pr-9 text-xs text-primary outline-none transition-colors focus:border-primary/60 cursor-pointer"
                            >
                              <option value="">从器材库选择镜头…</option>
                              {lensGearOptions.map((l) => (
                                <option key={l.model} value={l.model}>
                                  {l.display}
                                </option>
                              ))}
                            </select>
                            <span
                              aria-hidden="true"
                              className="pointer-events-none material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-[17px] text-outline"
                            >
                              expand_more
                            </span>
                          </div>
                        )}
                        <LabeledInput
                          label="镜头型号"
                          value={editForm.lens_model || ""}
                          onChange={(v) => setEditForm({ ...editForm, lens_model: v })}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <LabeledInput
                      label="焦距"
                      value={editForm.focal_length || ""}
                      onChange={(v) => setEditForm({ ...editForm, focal_length: v })}
                    />
                    <LabeledInput
                      label="光圈"
                      value={editForm.aperture || ""}
                      onChange={(v) => setEditForm({ ...editForm, aperture: v })}
                    />
                    <LabeledInput
                      label="快门速度"
                      value={editForm.shutter_speed || ""}
                      onChange={(v) => setEditForm({ ...editForm, shutter_speed: v })}
                    />
                    <LabeledInput
                      label="ISO"
                      value={editForm.iso || ""}
                      onChange={(v) => setEditForm({ ...editForm, iso: v })}
                    />
                  </div>

                  <LabeledTextarea
                    label="描述"
                    value={editForm.description || ""}
                    onChange={(v) => setEditForm({ ...editForm, description: v })}
                    rows={2}
                  />
                </Modal.Body>
                <Modal.Footer className="flex flex-wrap items-center justify-between gap-2">
                  <Button variant="secondary" onPress={() => setEditingPhoto(null)}>
                    取消
                  </Button>
                  <div className="flex items-center gap-2">
                    {nextPhoto && (
                      <Button
                        variant="secondary"
                        isPending={photoSaving}
                        isDisabled={photoSaving}
                        onPress={() => handleSavePhoto(nextPhoto)}
                      >
                        保存并下一张
                      </Button>
                    )}
                    <Button isPending={photoSaving} isDisabled={photoSaving} onPress={() => handleSavePhoto()}>
                      {photoSaving ? "保存中..." : "保存更改"}
                    </Button>
                  </div>
                </Modal.Footer>
              </Modal.Dialog>
            </Modal.Container>
          </Modal.Backdrop>
        );
      })()}

      {/* 批量地图设地点弹窗 */}
      <BatchLocationModal
        key={`batch-loc-${batchLocationOpen ? "open" : "closed"}`}
        isOpen={batchLocationOpen}
        title={`批量设置地点（已选 ${selected.size} 张）`}
        allowClear
        busy={batchBusy}
        onClose={() => setBatchLocationOpen(false)}
        onConfirm={handleBatchLocation}
      />

      {/* 单张照片编辑内联地图选点弹窗 */}
      {(() => {
        const latNum = Number.parseFloat(editForm.latitude || "");
        const lngNum = Number.parseFloat(editForm.longitude || "");
        const initialCoords: [number, number] | null =
          Number.isFinite(latNum) && Number.isFinite(lngNum) ? [latNum, lngNum] : null;
        return (
          <BatchLocationModal
            key={`edit-loc-${editingPhoto?.id ?? 0}-${editLocationOpen ? "open" : "closed"}`}
            isOpen={editLocationOpen && !!editingPhoto}
            title={`地图选点 · 照片 #${editingPhoto?.id ?? ""}`}
            initialCoords={initialCoords}
            initialLocationName={editForm.location_name || ""}
            allowClear
            onClose={() => setEditLocationOpen(false)}
            onConfirm={({ latitude, longitude, location_name }) => {
              setEditForm((prev) => ({
                ...prev,
                latitude: latitude != null ? String(latitude) : "",
                longitude: longitude != null ? String(longitude) : "",
                location_name: latitude == null ? "" : location_name,
              }));
              setEditLocationOpen(false);
            }}
          />
        );
      })()}

      {/* 可视化图库选图弹窗（相册封面 / 笔记封面 / 笔记插图） */}
      <PhotoPickerModal
        key={`picker-${pickerMode || "closed"}`}
        isOpen={pickerMode !== null}
        title={
          pickerMode === "albumCover"
            ? "选择相册封面"
            : pickerMode === "articleCover"
              ? "选择笔记封面"
              : "插入图库照片到正文"
        }
        photos={photos}
        preferredAlbumId={pickerMode === "albumCover" ? albumModal?.album?.id ?? null : null}
        selectedId={
          pickerMode === "albumCover"
            ? albumForm.cover_photo_id
              ? parseInt(albumForm.cover_photo_id, 10)
              : null
            : pickerMode === "articleCover"
              ? articleForm.cover_photo_id
                ? parseInt(articleForm.cover_photo_id, 10)
                : null
              : null
        }
        thumbUrl={adminPhotoThumb}
        allowClear={pickerMode === "albumCover" || pickerMode === "articleCover"}
        onClose={() => setPickerMode(null)}
        onSelect={(photo) => {
          if (pickerMode === "albumCover") {
            setAlbumForm((f) => ({ ...f, cover_photo_id: photo ? String(photo.id) : "" }));
          } else if (pickerMode === "articleCover") {
            setArticleForm((f) => ({ ...f, cover_photo_id: photo ? String(photo.id) : "" }));
          } else if (pickerMode === "articleInsert" && photo) {
            const url = photo.is_published && photo.image_url ? photo.image_url : getPhotoImageUrl(photo.id, false);
            const alt = (photo.title || photo.original_filename || `photo-${photo.id}`).replace(/[\[\]]/g, "");
            const snippet = `\n\n![${alt}](${url})\n`;
            setArticleForm((f) => ({ ...f, content_md: (f.content_md || "") + snippet }));
            toast.success(`已插入照片 #${photo.id}`);
          }
          setPickerMode(null);
        }}
      />
    </div>
  );
}
