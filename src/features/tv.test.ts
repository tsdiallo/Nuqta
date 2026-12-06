import { describe, expect, it } from "vitest";
import { isBackKey, isPlayPauseKey, pickNext, readTvSetting, TV_BOOT_SCRIPT, TV_USER_AGENT, writeTvSetting, type Box } from "./tv";

const box = (left: number, top: number, width = 100, height = 40): Box & { id: string } => ({ id: `${left},${top}`, left, top, right: left + width, bottom: top + height });

describe("TV detection", () => {
  it("recognises TV browsers, not phones or computers", () => {
    for (const agent of [
      "Mozilla/5.0 (Linux; Android 11; CHiQ Android TV Build/RTT2) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36",
      "Mozilla/5.0 (Linux; Android 12; Chromecast) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36 CrKey/1.56.500000 DeviceType/AndroidTV",
      "Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) 94.0.4606.31/7.0 TV Safari/537.36",
      "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0 Safari/537.36 WebAppManager",
      "Mozilla/5.0 (Linux; Android 9; AFTMM) AppleWebKit/537.36 (KHTML, like Gecko) Silk/112 like Chrome/112 Safari/537.36",
    ]) expect(TV_USER_AGENT.test(agent), agent).toBe(true);
    for (const agent of [
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
    ]) expect(TV_USER_AGENT.test(agent), agent).toBe(false);
  });

  it("boot script is valid JavaScript", () => {
    expect(() => new Function(TV_BOOT_SCRIPT)).not.toThrow();
  });

  it("saves the choice, « auto » by default", () => {
    const store = new Map<string, string>();
    const storage = { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => void store.set(key, value), removeItem: (key: string) => void store.delete(key) };
    expect(readTvSetting(storage)).toBe("auto");
    writeTvSetting("on", storage);
    expect(readTvSetting(storage)).toBe("on");
    writeTvSetting("auto", storage);
    expect(readTvSetting(storage)).toBe("auto");
  });
});

describe("moving with the arrows", () => {
  // A tab rail on the left, and a grid of two columns on the right.
  const rail = [box(0, 0, 160), box(0, 60, 160), box(0, 120, 160)];
  const grid = [box(300, 0), box(450, 0), box(300, 100), box(450, 100)];
  const all = [...rail, ...grid];

  it("goes down the same column, then right into the row beside", () => {
    expect(pickNext(grid[0], all, "down")?.id).toBe("300,100");
    expect(pickNext(grid[0], all, "right")?.id).toBe("450,0");
    expect(pickNext(grid[3], all, "up")?.id).toBe("450,0");
  });

  it("goes back to the rail on the left, to the tab in line", () => {
    expect(pickNext(grid[2], all, "left")?.id).toBe("0,120");
    expect(pickNext(rail[0], all, "right")?.id).toBe("300,0");
  });

  it("finds nothing past the edge", () => {
    expect(pickNext(rail[0], all, "up")).toBeNull();
    expect(pickNext(grid[1], all, "right")).toBeNull();
  });

  it("prefers the element in line over a nearer one off to the side", () => {
    const from = box(0, 0, 100);
    const inLine = box(0, 200, 100);
    const aside = box(600, 60, 100);
    expect(pickNext(from, [aside, inLine], "down")).toBe(inLine);
  });
});

describe("remote keys", () => {
  it("knows Back and Play/Pause on Android TV, webOS and Tizen", () => {
    expect(isBackKey({ key: "GoBack", keyCode: 0 })).toBe(true);
    expect(isBackKey({ key: "Unidentified", keyCode: 461 })).toBe(true);
    expect(isBackKey({ key: "a", keyCode: 65 })).toBe(false);
    expect(isPlayPauseKey({ key: "MediaPlayPause", keyCode: 179 })).toBe(true);
    expect(isPlayPauseKey({ key: "Enter", keyCode: 13 })).toBe(false);
  });
});
