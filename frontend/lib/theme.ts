"use client";

import { useSyncExternalStore } from "react";

export type ThemeMode = "light" | "dark";
export type ThemePreference = "light" | "dark" | "system";

const STORAGE_KEY = "gallery_theme";
const THEME_EVENT = "gallery:theme-change";

export function normalizeThemePreference(raw?: string | null): ThemePreference {
  if (raw === "dark" || raw === "system") return raw;
  return "light";
}

function getSystemTheme(): ThemeMode {
  if (typeof window === "undefined" || !window.matchMedia) return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function resolveTheme(pref: ThemePreference): ThemeMode {
  return pref === "system" ? getSystemTheme() : pref;
}

function readDomTheme(): ThemeMode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function applyDomOnly(next: ThemeMode) {
  if (typeof document === "undefined") return;
  const isDark = next === "dark";
  const root = document.documentElement;
  root.classList.toggle("dark", isDark);
  root.setAttribute("data-theme", next);
  root.style.colorScheme = next;
}

function subscribeTheme(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onChange();
  const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const onSystemChange = () => {
    const root = document.documentElement;
    const def = normalizeThemePreference(root.getAttribute("data-default-theme"));
    const allowOverride = root.getAttribute("data-allow-theme-override") !== "false";
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    const hasManualOverride = allowOverride && (saved === "light" || saved === "dark");
    if (!hasManualOverride && def === "system") {
      applyDomOnly(getSystemTheme());
      onChange();
    }
  };
  window.addEventListener(THEME_EVENT, handler);
  window.addEventListener("storage", handler);
  mq?.addEventListener("change", onSystemChange);
  return () => {
    window.removeEventListener(THEME_EVENT, handler);
    window.removeEventListener("storage", handler);
    mq?.removeEventListener("change", onSystemChange);
  };
}

function getServerThemeSnapshot(): ThemeMode {
  return "light";
}

export function applyTheme(next: ThemeMode) {
  if (typeof document === "undefined") return;
  applyDomOnly(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore storage quota / privacy mode
  }
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: next }));
}

export function applySiteDefaultTheme(pref: ThemePreference, allowOverride = true) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-default-theme", pref);
  root.setAttribute("data-allow-theme-override", allowOverride ? "true" : "false");
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  const resolved = resolveTheme(pref);
  applyDomOnly(resolved);
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: resolved }));
}

export function toggleThemeMode(): ThemeMode {
  const next: ThemeMode = readDomTheme() === "dark" ? "light" : "dark";
  applyTheme(next);
  return next;
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribeTheme, readDomTheme, getServerThemeSnapshot);
  return {
    theme,
    isDark: theme === "dark",
    setTheme: applyTheme,
    toggleTheme: toggleThemeMode,
  };
}
