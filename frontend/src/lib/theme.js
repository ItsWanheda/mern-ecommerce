export const THEME_STORAGE_KEY = "computer-hardware-theme";
export const THEME_PREFERENCES = Object.freeze(["system", "light", "dark"]);
export const THEME_DARK_QUERY = "(prefers-color-scheme: dark)";
export function normalizeThemePreference(value) {
  return THEME_PREFERENCES.includes(value) ? value : "system";
}
export function resolveTheme(preference, systemTheme = "light") {
  const normalized = normalizeThemePreference(preference);
  return normalized === "system" ? (systemTheme === "dark" ? "dark" : "light") : normalized;
}
/* Runs before React hydration so the first storefront paint follows storage/system. */
export const THEME_INITIALIZATION_SCRIPT = `(() => {
  const key = ${JSON.stringify(THEME_STORAGE_KEY)};
  const query = ${JSON.stringify(THEME_DARK_QUERY)};
  const root = document.documentElement;
  try {
    const stored = window.localStorage.getItem(key);
    const preference = ["system", "light", "dark"].includes(stored) ? stored : "system";
    const systemTheme = window.matchMedia && window.matchMedia(query).matches ? "dark" : "light";
    const resolved = preference === "system" ? systemTheme : preference;
    root.dataset.themePreference = preference;
    root.dataset.theme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", resolved === "dark" ? "#08090b" : "#f5f7fa");
  } catch {
    root.dataset.themePreference = "system";
    root.dataset.theme = window.matchMedia && window.matchMedia(query).matches ? "dark" : "light";
  }
})();`;
