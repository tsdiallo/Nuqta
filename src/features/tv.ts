// « Affichage TV »: the site seen from the sofa, driven by a remote (arrows, OK, Back).
// The page is laid out on a 1280 px wide canvas, scaled to the screen with CSS zoom, so text
// and buttons stay readable from a few metres away whatever the TV's resolution.

export const TV_STORAGE_KEY = "nuqta:tv";
export const TV_CANVAS_WIDTH = 1280;
export type TvSetting = "auto" | "on" | "off";

// TV browsers and web views that name themselves (Android TV and Google TV, Tizen, webOS, Fire TV…).
export const TV_USER_AGENT = /\b(?:Android TV|GoogleTV|Google TV|SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast|HbbTV|BRAVIA|AFT[A-Z]{1,3}\b|CrKey|Viera|AQUOS|PhilipsTV|VIDAA|Roku)\b|; ?TV\b/i;

// Runs in <head> before the first paint, like the theme: « ?tv=1 » or « ?tv=0 » in the address
// saves the choice (and leaves the address clean); otherwise the saved choice, then the browser (a TV user agent, or a large
// screen with no pointer, as on a remote-only Android TV).
export const TV_BOOT_SCRIPT = `try{var k="${TV_STORAGE_KEY}",q=location.search.match(/[?&]tv=([01])/);if(q){localStorage.setItem(k,q[1]==="1"?"on":"off");history.replaceState(null,"",location.pathname+location.hash)}var s=localStorage.getItem(k),r=document.documentElement;if(s==="on"||(s!=="off"&&(${TV_USER_AGENT}.test(navigator.userAgent)||(innerWidth>=960&&matchMedia("(any-pointer: none)").matches)))){r.dataset.tv="1";var z=function(){r.style.zoom=String(innerWidth/${TV_CANVAS_WIDTH})};z();addEventListener("resize",z)}}catch(e){}`;

export function readTvSetting(storage: Pick<Storage, "getItem"> | null = safeStorage()): TvSetting {
  try {
    const value = storage?.getItem(TV_STORAGE_KEY);
    return value === "on" || value === "off" ? value : "auto";
  } catch { return "auto"; }
}

export function writeTvSetting(setting: TvSetting, storage: Pick<Storage, "setItem" | "removeItem"> | null = safeStorage()) {
  try {
    if (setting === "auto") storage?.removeItem(TV_STORAGE_KEY);
    else storage?.setItem(TV_STORAGE_KEY, setting);
  } catch { /* private browsing: the choice lasts for this visit only */ }
}

export const isTvMode = (root: HTMLElement = document.documentElement) => root.dataset.tv === "1";

function safeStorage(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

// ─── Moving with the arrows ───

export type Direction = "up" | "down" | "left" | "right";
export type Box = { left: number; top: number; right: number; bottom: number };

export const DIRECTIONS: Partial<Record<string, Direction>> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

// The candidate the arrow points to: the nearest one past the current element in that direction,
// favouring those in line with it (a column below, a row beside), as TV interfaces do.
export function pickNext<T extends Box>(from: Box, candidates: readonly T[], direction: Direction): T | null {
  const vertical = direction === "up" || direction === "down";
  let best: T | null = null;
  let bestScore = Infinity;
  for (const box of candidates) {
    // How far the candidate lies ahead (its near edge past our far edge); behind us, it is skipped.
    const ahead = direction === "down" ? box.top - from.bottom : direction === "up" ? from.top - box.bottom : direction === "right" ? box.left - from.right : from.left - box.right;
    const centreAhead = vertical ? (direction === "down" ? centre(box, "y") - centre(from, "y") : centre(from, "y") - centre(box, "y")) : (direction === "right" ? centre(box, "x") - centre(from, "x") : centre(from, "x") - centre(box, "x"));
    if (ahead < -4 || centreAhead <= 1) continue;
    // Sideways, the gap between the two on the other axis (0 when they overlap).
    const gap = vertical ? Math.max(0, Math.max(box.left, from.left) - Math.min(box.right, from.right)) : Math.max(0, Math.max(box.top, from.top) - Math.min(box.bottom, from.bottom));
    const offset = vertical ? Math.abs(centre(box, "x") - centre(from, "x")) : Math.abs(centre(box, "y") - centre(from, "y"));
    const score = Math.max(0, ahead) + gap * 3 + offset * 0.1;
    if (score < bestScore) { bestScore = score; best = box; }
  }
  return best;
}

const centre = (box: Box, axis: "x" | "y") => (axis === "x" ? (box.left + box.right) / 2 : (box.top + box.bottom) / 2);

// Keys of the remotes for « Back »: Android TV sends GoBack or BrowserBack, webOS 461, Tizen 10009.
export const isBackKey = (event: Pick<KeyboardEvent, "key" | "keyCode">) => event.key === "Escape" || event.key === "GoBack" || event.key === "BrowserBack" || event.keyCode === 461 || event.keyCode === 10009;
export const isPlayPauseKey = (event: Pick<KeyboardEvent, "key" | "keyCode">) => event.key === "MediaPlayPause" || event.key === "MediaPlay" || event.key === "MediaPause" || event.keyCode === 179 || event.keyCode === 415 || event.keyCode === 19 || event.keyCode === 10252;
