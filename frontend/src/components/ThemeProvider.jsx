"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  normalizeThemePreference,
  resolveTheme,
  THEME_DARK_QUERY,
  THEME_STORAGE_KEY,
} from "@/src/lib/theme.js";

const ThemeContext = createContext(null);

function readSavedPreference() {
  try {
    return normalizeThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

function applyThemePreference(preference, transition = false) {
  const systemTheme = window.matchMedia?.(THEME_DARK_QUERY)?.matches ? "dark" : "light";
  const resolvedTheme = resolveTheme(preference, systemTheme);
  const root = document.documentElement;
  root.dataset.themePreference = preference;
  root.dataset.theme = resolvedTheme;
  if (transition) root.dataset.themeTransition = "true";

  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute("content", resolvedTheme === "dark" ? "#08090b" : "#f5f7fa");
  return resolvedTheme;
}

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState("system");
  const [resolvedTheme, setResolvedTheme] = useState("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPreference(readSavedPreference());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    const media = window.matchMedia?.(THEME_DARK_QUERY);
    const apply = () => setResolvedTheme(applyThemePreference(preference));
    apply();

    if (preference !== "system" || !media) return undefined;
    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", apply);
      return () => media.removeEventListener("change", apply);
    }
    media.addListener?.(apply);
    return () => media.removeListener?.(apply);
  }, [preference, ready]);

  const setThemePreference = useCallback((value) => {
    const nextPreference = normalizeThemePreference(value);
    setPreference(nextPreference);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextPreference);
    } catch {
      // Keep the selection active for this page if storage is unavailable.
    }
    setResolvedTheme(applyThemePreference(nextPreference, true));
  }, []);

  const value = useMemo(() => ({
    preference,
    resolvedTheme,
    setThemePreference,
  }), [preference, resolvedTheme, setThemePreference]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
