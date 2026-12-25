"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, FieldError, Input, Label, TextField } from "@heroui/react";
import { login, register, setToken } from "@/lib/api";

export default function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const resetMessages = () => {
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (mode === "register" && password !== confirmPassword) {
      setError("两次输入的密码不一致");
      return;
    }
    setLoading(true);
    try {
      if (mode === "login") {
        const res = await login(username, password);
        setToken(res.access_token);
        router.push("/admin");
      } else {
        await register(username, password);
        setMode("login");
        setPassword("");
        setConfirmPassword("");
        setSuccess("注册成功！账号已提交，等待管理员授权后方可登录。");
      }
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
      {/* 修复：注册成功后会切回 mode="login"，提示横幅不限定 mode 才能正常显示 */}
      {success && (
        <Alert status="success">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{success}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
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
          resetMessages();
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
          resetMessages();
        }}
      >
        <div className="flex items-center justify-between">
          <Label className="text-label-caps text-outline">
            {mode === "register" ? "密码（至少 6 位）" : "密码"}
          </Label>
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
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          placeholder="••••••••"
          minLength={6}
          className="rounded-xl"
        />
      </TextField>

      {mode === "register" && (
        <TextField
          name="confirmPassword"
          type={showPassword ? "text" : "password"}
          value={confirmPassword}
          onChange={(v) => {
            setConfirmPassword(v);
            resetMessages();
          }}
        >
          <Label className="text-label-caps text-outline">确认密码</Label>
          <Input
            autoComplete="new-password"
            placeholder="再次输入密码"
            minLength={6}
            className="rounded-xl"
          />
          <FieldError>两次输入的密码不一致</FieldError>
        </TextField>
      )}

      <Button type="submit" isPending={loading} isDisabled={loading} fullWidth className="mt-2 py-3.5">
        {loading ? (mode === "login" ? "登录中..." : "注册中...") : mode === "login" ? "登 录" : "注 册"}
      </Button>

      <div className="flex items-center justify-center gap-2 text-metadata-sm text-outline">
        <span>{mode === "login" ? "还没有账号？" : "已有账号？"}</span>
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            resetMessages();
            setConfirmPassword("");
          }}
          className="text-primary hover:underline underline-offset-4 cursor-pointer"
        >
          {mode === "login" ? "注册" : "去登录"}
        </button>
      </div>
    </form>
  );
}
