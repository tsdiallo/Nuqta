export type ThemePreference = "system" | "light" | "dark";

// Mirrored in localStorage so the theme is applied before the page paints; the saved progress
// (IndexedDB) stays the source of truth.
export const THEME_STORAGE_KEY = "nuqta:theme";

// Runs in <head> before the first paint: an explicit choice sets data-theme, "system" leaves
// the device setting (prefers-color-scheme) in charge.
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export function applyTheme(theme: ThemePreference, root: HTMLElement = document.documentElement, storage: Pick<Storage, "setItem" | "removeItem"> | null = safeStorage()) {
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
  try {
    if (theme === "system") storage?.removeItem(THEME_STORAGE_KEY);
    else storage?.setItem(THEME_STORAGE_KEY, theme);
  } catch { /* private browsing: the theme still applies for this visit */ }
}

function safeStorage(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}
