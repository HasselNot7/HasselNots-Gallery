"use client";

import { useCallback, useEffect, useImperativeHandle, useState, type Ref } from "react";
import { Button, Chip, Input, Label, Skeleton, Switch, TextField, toast } from "@heroui/react";
import { getToken } from "@/lib/api";

export interface AiSettingsPanelHandle {
  save: () => Promise<boolean>;
  revert: () => void;
}

interface AiProviderPreset {
  id: string;
  name: string;
  base_url: string;
  default_model: string;
  suggested_models: string[];
  supports_vision: boolean;
}

interface AiStyleOption {
  id: string;
  name: string;
  instruction: string;
}

interface AiConfigState {
  provider: string;
  base_url: string;
  model: string;
  api_key_configured: boolean;
  title_style: string;
  custom_prompt: string;
  generate_description: boolean;
  providers: AiProviderPreset[];
  styles: AiStyleOption[];
}

export default function AiSettingsPanel({
  ref,
  onDirtyChange,
}: {
  ref?: Ref<AiSettingsPanelHandle>;
  onDirtyChange?: (dirty: boolean) => void;
} = {}) {
  const [config, setConfig] = useState<AiConfigState | null>(null);
  const [provider, setProvider] = useState("openai");
  const [baseUrl, setBaseUrl] = useState("");
  const [model, setModel] = useState("");
  const [apiKeyDraft, setApiKeyDraft] = useState("");
  const [clearKey, setClearKey] = useState(false);
  const [titleStyle, setTitleStyle] = useState("editorial");
  const [customPrompt, setCustomPrompt] = useState("");
  const [genDesc, setGenDesc] = useState(true);

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; detail: string } | null>(null);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [remoteModels, setRemoteModels] = useState<string[]>([]);
  const [modelFilter, setModelFilter] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/config", {
        headers: { Authorization: `Bearer ${getToken()}` },
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as AiConfigState;
      setConfig(data);
      setProvider(data.provider || "openai");
      setBaseUrl(data.base_url || "");
      setModel(data.model || "");
      setTitleStyle(data.title_style || "editorial");
      setCustomPrompt(data.custom_prompt || "");
      setGenDesc(Boolean(data.generate_description));
      setApiKeyDraft("");
      setClearKey(false);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, [load]);

  const providers = config?.providers ?? [];
  const styles = config?.styles ?? [];
  const currentPreset = providers.find((p) => p.id === provider) ?? providers[0];

  const selectProvider = (id: string) => {
    const nextPreset = providers.find((p) => p.id === id);
    const knownUrls = new Set(providers.map((p) => p.base_url).filter(Boolean));
    const knownModels = new Set(
      providers.flatMap((p) => [p.default_model, ...p.suggested_models]).filter(Boolean),
    );
    setProvider(id);
    setTestResult(null);
    setRemoteModels([]);
    setModelFilter("");
    // 若当前 URL / 模型为空或属于任一内置预设，切换服务商时自动带入新默认值
    if (!baseUrl.trim() || knownUrls.has(baseUrl.trim())) {
      setBaseUrl(nextPreset?.base_url || "");
    }
    if (!model.trim() || knownModels.has(model.trim())) {
      setModel(nextPreset?.default_model || "");
    }
  };

  const isDirty = Boolean(
    config &&
      (provider !== (config.provider || "openai") ||
        baseUrl.trim() !== (config.base_url || "").trim() ||
        model.trim() !== (config.model || "").trim() ||
        titleStyle !== (config.title_style || "editorial") ||
        customPrompt.trim() !== (config.custom_prompt || "").trim() ||
        genDesc !== Boolean(config.generate_description) ||
        apiKeyDraft.trim() !== "" ||
        clearKey),
  );

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const handleRevert = useCallback(() => {
    if (!config) return;
    setProvider(config.provider || "openai");
    setBaseUrl(config.base_url || "");
    setModel(config.model || "");
    setTitleStyle(config.title_style || "editorial");
    setCustomPrompt(config.custom_prompt || "");
    setGenDesc(Boolean(config.generate_description));
    setApiKeyDraft("");
    setClearKey(false);
    setTestResult(null);
  }, [config]);

  const handleSave = useCallback(async (): Promise<boolean> => {
    setSaving(true);
    try {
      const res = await fetch("/api/ai/config", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          provider,
          base_url: baseUrl.trim(),
          model: model.trim(),
          api_key: apiKeyDraft.trim() || undefined,
          clear_api_key: clearKey,
          title_style: titleStyle,
          custom_prompt: customPrompt.trim(),
          generate_description: genDesc,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.detail || `HTTP ${res.status}`);
      }
      const data = (await res.json()) as AiConfigState;
      setConfig(data);
      setBaseUrl(data.base_url || "");
      setModel(data.model || "");
      setApiKeyDraft("");
      setClearKey(false);
      toast.success("AI 配置已保存");
      return true;
    } catch (e) {
      toast.danger(e instanceof Error ? e.message : "保存失败");
      return false;
    } finally {
      setSaving(false);
    }
  }, [provider, baseUrl, model, apiKeyDraft, clearKey, titleStyle, customPrompt, genDesc]);

  useImperativeHandle(
    ref,
    () => ({
      save: handleSave,
      revert: handleRevert,
    }),
    [handleSave, handleRevert],
  );

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/ai/test", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          provider,
          base_url: baseUrl.trim(),
          model: model.trim(),
          api_key: apiKeyDraft.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({ ok: false, detail: `HTTP ${res.status}` }));
      setTestResult({ ok: Boolean(data.ok), detail: data.detail || (data.ok ? "连接成功" : "连接失败") });
    } catch {
      setTestResult({ ok: false, detail: "请求失败" });
    } finally {
      setTesting(false);
    }
  };

  const handleFetchModels = async () => {
    setFetchingModels(true);
    try {
      const res = await fetch("/api/ai/models", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          provider,
          base_url: baseUrl.trim(),
          api_key: apiKeyDraft.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.detail || `HTTP ${res.status}`);
      const list = Array.isArray(data?.models) ? (data.models as string[]) : [];
      setRemoteModels(list);
      if (list.length === 0) toast.warning("接口未返回可用模型");
      else toast.success(`已拉取 ${list.length} 个模型`);
    } catch (e) {
      toast.danger(e instanceof Error ? e.message : "拉取模型失败");
    } finally {
      setFetchingModels(false);
    }
  };

  if (!config) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
    );
  }

  const keyConfigured = config.api_key_configured && !clearKey;
  const filteredRemote = modelFilter.trim()
    ? remoteModels.filter((m) => m.toLowerCase().includes(modelFilter.trim().toLowerCase()))
    : remoteModels;

  return (
    <div className="space-y-5">
      {/* 1. 模型服务商 */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-primary">模型服务商</span>
          <Chip size="sm" color={keyConfigured ? "success" : "warning"} variant="soft">
            <Chip.Label>{keyConfigured ? "API Key 已配置" : "未配置 Key"}</Chip.Label>
          </Chip>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {providers.map((p) => {
            const active = p.id === provider;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectProvider(p.id)}
                className={`rounded-xl border px-2.5 py-2 text-center text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? "border-primary bg-primary text-on-primary shadow-sm"
                    : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
                }`}
              >
                <div className="truncate">{p.name}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. API Key 与 Base URL */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <div className="flex h-5 items-center justify-between gap-2">
            <span className="text-xs font-medium text-primary">API Key</span>
            {config.api_key_configured && (
              <button
                type="button"
                onClick={() => {
                  setClearKey((v) => !v);
                  setApiKeyDraft("");
                }}
                className="text-[11px] text-outline hover:text-primary cursor-pointer"
              >
                {clearKey ? "撤销清除" : "清除已存 Key"}
              </button>
            )}
          </div>
          <TextField value={apiKeyDraft} onChange={(v) => { setApiKeyDraft(v); if (v) setClearKey(false); }}>
            <Label className="sr-only">API Key</Label>
            <Input
              type="password"
              placeholder={keyConfigured ? "已保存（不回显；留空保持不变）" : "sk-..."}
              className="font-mono text-xs"
            />
          </TextField>
        </div>

        <div className="space-y-2">
          <div className="flex h-5 items-center">
            <span className="text-xs font-medium text-primary">API Base URL</span>
          </div>
          <TextField value={baseUrl} onChange={setBaseUrl}>
            <Label className="sr-only">API Base URL</Label>
            <Input
              placeholder={currentPreset?.base_url || "https://your-endpoint/v1"}
              className="font-mono text-xs"
            />
          </TextField>
        </div>
      </div>

      {/* 3. 模型名称 + 最新推荐预设 + 动态拉取 /models */}
      <div className="space-y-2.5 rounded-xl border border-border-subtle bg-surface-container-low/45 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-primary">视觉模型 ID</span>
          <Button size="sm" variant="secondary" isPending={fetchingModels} onPress={handleFetchModels}>
            <span className="material-symbols-outlined text-[15px]">refresh</span>
            拉取可用模型
          </Button>
        </div>

        <TextField value={model} onChange={setModel}>
          <Label className="sr-only">视觉模型 ID</Label>
          <Input
            placeholder={currentPreset?.default_model || "输入模型 ID（如 gpt-6-luna / gemini-3.8-flash）"}
            className="font-mono text-xs"
          />
        </TextField>

        {currentPreset && currentPreset.suggested_models.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {currentPreset.suggested_models.map((mid) => {
              const active = (model.trim() || currentPreset.default_model) === mid;
              return (
                <button
                  key={mid}
                  type="button"
                  onClick={() => setModel(mid)}
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition-colors cursor-pointer ${
                    active
                      ? "border-primary bg-primary text-on-primary"
                      : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
                  }`}
                >
                  {mid}
                </button>
              );
            })}
          </div>
        )}

        {remoteModels.length > 0 && (
          <div className="space-y-2 border-t border-border-subtle/70 pt-3">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={modelFilter}
                onChange={(e) => setModelFilter(e.target.value)}
                placeholder={`筛选已拉取的 ${remoteModels.length} 个模型…`}
                className="h-7 w-full max-w-xs rounded-full border border-border-subtle bg-surface px-3 font-mono text-[11px] text-primary outline-none focus:border-primary/45"
              />
              <button
                type="button"
                onClick={() => setRemoteModels([])}
                className="text-[11px] text-outline hover:text-primary cursor-pointer"
              >
                收起
              </button>
            </div>
            <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
              {filteredRemote.slice(0, 80).map((mid) => {
                const active = model.trim() === mid;
                return (
                  <button
                    key={mid}
                    type="button"
                    onClick={() => setModel(mid)}
                    className={`rounded-lg border px-2 py-0.5 font-mono text-[10.5px] transition-colors cursor-pointer ${
                      active
                        ? "border-primary bg-primary text-on-primary"
                        : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
                    }`}
                  >
                    {mid}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 4. 标题风格、简短描述开关与自定义提示词（左右双行严格等高对齐） */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <div className="flex h-5 items-center">
            <span className="text-xs font-medium text-primary">标题风格</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {styles.map((s) => {
              const active = titleStyle === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setTitleStyle(s.id)}
                  className={`flex h-10 items-center justify-center rounded-xl border px-3 text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? "border-primary bg-primary text-on-primary shadow-sm"
                      : "border-border-subtle bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary"
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex h-5 items-center">
            <span className="text-xs font-medium text-primary">输出选项</span>
          </div>
          <div className="flex flex-col gap-2.5">
            <div className="flex h-10 items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-container-low/45 px-3.5">
              <span className="text-xs font-medium text-primary">同时生成一句简短描述</span>
              <Switch isSelected={genDesc} onChange={setGenDesc} aria-label="同时生成一句简短描述">
                <Switch.Content>
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                </Switch.Content>
              </Switch>
            </div>

            <TextField value={customPrompt} onChange={setCustomPrompt} className="w-full">
              <Label className="sr-only">自定义偏好（可选）</Label>
              <Input
                placeholder="自定义偏好（可选）：少用地名，多关注光影和构图"
                className="h-10 text-xs"
              />
            </TextField>
          </div>
        </div>
      </div>

      {/* 5. 测试与保存 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle/70 pt-4">
        <div className="min-w-0 flex-1">
          {testResult && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${
                testResult.ok
                  ? "border-emerald-500/35 bg-emerald-500/10 text-primary"
                  : "border-[var(--danger)]/40 bg-red-500/10 text-[var(--danger)]"
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">
                {testResult.ok ? "check_circle" : "error"}
              </span>
              <span className="truncate">{testResult.detail}</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" isPending={testing} onPress={handleTest}>
            测试连接
          </Button>
          <Button size="sm" isPending={saving} onPress={() => void handleSave()}>
            {isDirty && <span className="h-1.5 w-1.5 rounded-full bg-tertiary" />}
            保存 AI 配置
          </Button>
        </div>
      </div>
    </div>
  );
}
