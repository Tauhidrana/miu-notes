"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  useState,
} from "react";

type Theme = "light" | "dark" | "system";

type ThemeContextValue = {
  /** The theme actually in effect, with `system` already resolved. */
  resolvedTheme: "light" | "dark";
  /** What the visitor chose — `system` follows the OS. */
  preference: Theme;
  setPreference: (value: Theme) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = "miu-theme";

const THEME_COLORS: Record<"light" | "dark", string> = {
  light: "#f7f8fb",
  dark: "#0b1220",
};

/**
 * Keeps the browser chrome (address bar, Android status bar) in step with the
 * active theme.
 */
function syncThemeColor(resolved: "light" | "dark") {
  let meta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );

  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }

  meta.content = THEME_COLORS[resolved];
}

/**
 * Reads the stored preference.
 *
 * This runs before React hydrates, in a tiny inline script in the document
 * head. It applies the dark class to <html> immediately, so a visitor who
 * prefers dark mode never sees a white flash before the app loads.
 */
export const themeInitScript = `
(function(){
  try {
    var stored = localStorage.getItem(${JSON.stringify(STORAGE_KEY)});
    var system = window.matchMedia("(prefers-color-scheme: dark)").matches;
    var dark = stored === "dark" || (stored !== "light" && system);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  } catch (e) {}
})();
`.trim();

function systemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

/**
 * Subscribes to the OS colour-scheme preference.
 *
 * `useSyncExternalStore` is used rather than an effect plus `setState`: the
 * media query is an external store, and this hook reads it during render, so
 * the resolved theme is never briefly out of date.
 */
function useSystemTheme(): "light" | "dark" {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia("(prefers-color-scheme: dark)");
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => systemTheme(),
    () => "light" as const,
  );
}

/**
 * Provides the light/dark theme to the app.
 *
 * The preference is read from `localStorage` during the first render, which
 * matches what the init script already applied to the document. The resolved
 * theme is derived from that preference and the OS setting, so there is no
 * effect that synchronises two pieces of state.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<Theme>(() => {
    if (typeof window === "undefined") return "system";
    const stored = window.localStorage.getItem(STORAGE_KEY) as Theme | null;
    return stored ?? "system";
  });

  const systemTheme = useSystemTheme();

  const resolvedTheme: "light" | "dark" =
    preference === "system"
      ? systemTheme
      : preference === "dark"
        ? "dark"
        : "light";

  // Apply the resolved theme to the document. The <html> element and the
  // browser chrome are external systems, so an effect is the right place.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
    document.documentElement.style.colorScheme = resolvedTheme;
    syncThemeColor(resolvedTheme);
  }, [resolvedTheme]);

  const setPreference = useCallback((value: Theme) => {
    setPreferenceState(value);

    try {
      if (value === "system") {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, value);
      }
    } catch {
      // Storage can be unavailable in private mode — the theme still applies
      // for this session, it just will not be remembered.
    }
  }, []);

  return (
    <ThemeContext.Provider
      value={{ resolvedTheme, preference, setPreference }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used inside a ThemeProvider.");
  }
  return context;
}
