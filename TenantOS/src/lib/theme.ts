export type TenantTheme = "light" | "dark";

const THEME_STORAGE_KEY = "tenantos-theme";

export function getTenantTheme(): TenantTheme {
  if (typeof window === "undefined") return "dark";
  return window.localStorage.getItem(THEME_STORAGE_KEY) === "light" ? "light" : "dark";
}

export function applyTenantTheme(theme: TenantTheme) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.classList.toggle("light", theme === "light");
}

export function toggleTenantTheme(): TenantTheme {
  const next: TenantTheme = getTenantTheme() === "light" ? "dark" : "light";
  if (typeof window !== "undefined") {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  }
  applyTenantTheme(next);
  return next;
}
