"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Input, Label, TextField } from "@heroui/react";
import { login, setToken } from "@/lib/api";

export default function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await login(username, password);
      setToken(res.access_token);
      router.push("/admin");
    } catch (err: unknown) {
      try {
        const msg = err instanceof Error ? err.message : "";
        const detail = JSON.parse(msg || "{}").detail;
        setError(
          typeof detail === "string"
            ? detail === "Invalid credentials"
              ? "账号或密码错误，请重试"
              : detail
            : "出错了，请稍后再试"
        );
      } catch {
        setError("出错了，请稍后再试");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {error && (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      <TextField
        name="username"
        value={username}
        onChange={(v) => {
          setUsername(v);
          setError("");
        }}
      >
        <Label className="text-label-caps text-outline">用户名</Label>
        <Input
          type="text"
          autoComplete="username"
          placeholder="输入用户名"
          className="rounded-xl"
        />
      </TextField>

      <TextField
        name="password"
        type={showPassword ? "text" : "password"}
        value={password}
        onChange={(v) => {
          setPassword(v);
          setError("");
        }}
      >
        <div className="flex items-center justify-between">
          <Label className="text-label-caps text-outline">密码</Label>
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] text-outline hover:text-primary transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[14px]">
              {showPassword ? "visibility_off" : "visibility"}
            </span>
            {showPassword ? "隐藏" : "显示"}
          </button>
        </div>
        <Input
          autoComplete="current-password"
          placeholder="••••••••"
          minLength={6}
          className="rounded-xl"
        />
      </TextField>

      <Button type="submit" isPending={loading} isDisabled={loading} fullWidth className="mt-2 py-3.5">
        {loading ? "登录中..." : "登 录"}
      </Button>
    </form>
  );
}
