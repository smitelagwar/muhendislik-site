export type ThemeMode = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "ingilizce-theme-v1";
export const THEME_EVENT_NAME = "ingilizce-theme-change";

export const DARK_THEME_COLOR = "#09090b";
export const LIGHT_THEME_COLOR = "#f7f7f5";

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === "system" || value === "light" || value === "dark";
}

export function resolveEffectiveTheme(
  mode: ThemeMode,
  systemPrefersDark: boolean
): ResolvedTheme {
  if (mode === "light") return "light";
  if (mode === "dark") return "dark";
  return systemPrefersDark ? "dark" : "light";
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return true;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function getDocumentResolvedTheme(): ResolvedTheme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function applyThemeToDocument(mode: ThemeMode): ResolvedTheme {
  const resolved = resolveEffectiveTheme(mode, getSystemPrefersDark());

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Depolama kısıtlı ortamlarda sessiz geçilir.
    }
  }

  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.classList.toggle("dark", resolved === "dark");
    root.dataset.theme = resolved;
    root.style.colorScheme = resolved;

    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    if (meta) {
      meta.content =
        resolved === "dark" ? DARK_THEME_COLOR : LIGHT_THEME_COLOR;
    }

    const appleBar = document.querySelector<HTMLMetaElement>(
      'meta[name="apple-mobile-web-app-status-bar-style"]'
    );
    if (appleBar) {
      appleBar.content =
        resolved === "dark" ? "black-translucent" : "default";
    }
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<ResolvedTheme>(THEME_EVENT_NAME, { detail: resolved })
    );
  }

  return resolved;
}

export function subscribeSystemTheme(onChange: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const handler = () => onChange();
  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }
  mq.addListener(handler);
  return () => mq.removeListener(handler);
}

export function subscribeResolvedTheme(
  onChange: (resolved: ResolvedTheme) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<ResolvedTheme>).detail;
    if (detail === "light" || detail === "dark") {
      onChange(detail);
    } else {
      onChange(getDocumentResolvedTheme());
    }
  };
  window.addEventListener(THEME_EVENT_NAME, handler);
  return () => window.removeEventListener(THEME_EVENT_NAME, handler);
}
