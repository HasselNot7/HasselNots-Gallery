"use client";

import { useSyncExternalStore } from "react";

export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "gallery_theme";
const THEME_EVENT = "gallery:theme-change";

function readDomTheme(): ThemeMode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function subscribeTheme(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onChange();
  window.addEventListener(THEME_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(THEME_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

function getServerThemeSnapshot(): ThemeMode {
  return "light";
}

export function applyTheme(next: ThemeMode) {
  if (typeof document === "undefined") return;
  const isDark = next === "dark";
  const root = document.documentElement;
  root.classList.toggle("dark", isDark);
  root.setAttribute("data-theme", next);
  root.style.colorScheme = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore storage quota / privacy mode
  }
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: next }));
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
