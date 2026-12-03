"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "doug-appearance-v1";
const DEFAULT_THEME = { palette: "burgundy", mode: "system" };
const VALID_PALETTES = new Set(["burgundy", "pink", "black"]);
const VALID_MODES = new Set(["system", "light", "dark"]);
const ThemeContext = createContext(null);

function applyTheme(theme) {
  const root = document.documentElement;
  root.dataset.palette = theme.palette;
  root.dataset.mode = theme.mode;
  root.style.colorScheme = theme.mode === "system" ? "light dark" : theme.mode;
}

/** Hydrates a validated palette/mode preference and persists subsequent theme selections. */
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
      const hydrated = {
        palette: VALID_PALETTES.has(saved?.palette) ? saved.palette : DEFAULT_THEME.palette,
        mode: VALID_MODES.has(saved?.mode) ? saved.mode : DEFAULT_THEME.mode,
      };
      applyTheme(hydrated);
      setTheme(hydrated);
    } catch {
      applyTheme(DEFAULT_THEME);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    applyTheme(theme);
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(theme)); } catch { /* Keep the theme active for this tab if storage is unavailable. */ }
  }, [ready, theme]);

  const value = useMemo(() => ({
    ...theme,
    setPalette: (palette) => VALID_PALETTES.has(palette) && setTheme((current) => ({ ...current, palette })),
    setMode: (mode) => VALID_MODES.has(mode) && setTheme((current) => ({ ...current, mode })),
  }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useDougTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useDougTheme must be used inside ThemeProvider.");
  return context;
}

