import { describe, expect, it } from "vitest";
import { applyTheme, THEME_BOOT_SCRIPT, THEME_STORAGE_KEY } from "./theme";

describe("theme", () => {
  it("sets an explicit theme and remembers it, or hands back to the device", () => {
    const root = document.createElement("html");
    const stored = new Map<string, string>();
    const storage = { setItem: (key: string, value: string) => void stored.set(key, value), removeItem: (key: string) => void stored.delete(key) };
    applyTheme("dark", root, storage);
    expect(root.dataset.theme).toBe("dark");
    expect(stored.get(THEME_STORAGE_KEY)).toBe("dark");
    applyTheme("system", root, storage);
    expect(root.dataset.theme).toBeUndefined();
    expect(stored.has(THEME_STORAGE_KEY)).toBe(false);
  });

  it("boots the saved theme before the first paint", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    new Function(THEME_BOOT_SCRIPT)();
    expect(document.documentElement.dataset.theme).toBe("dark");
    localStorage.removeItem(THEME_STORAGE_KEY);
    delete document.documentElement.dataset.theme;
  });
});
