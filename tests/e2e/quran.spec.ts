import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { seedProgress } from "./seed";

// 50 ms of silence: recitation requests are answered locally, so the test needs no network.
function silentWav() {
  const samples = 400;
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write("RIFF", 0); buffer.writeUInt32LE(36 + samples * 2, 4); buffer.write("WAVE", 8);
  buffer.write("fmt ", 12); buffer.writeUInt32LE(16, 16); buffer.writeUInt16LE(1, 20); buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(8000, 24); buffer.writeUInt32LE(16000, 28); buffer.writeUInt16LE(2, 32); buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36); buffer.writeUInt32LE(samples * 2, 40);
  return buffer;
}

async function serveRecitation(page: Page) {
  const requested: string[] = [];
  const body = silentWav();
  await page.route(/everyayah\.com|audio\.qurancdn\.com/, async (route) => {
    requested.push(new URL(route.request().url()).pathname);
    await route.fulfill({ status: 200, contentType: "audio/wav", body });
  });
  return requested;
}

const seriousViolations = async (page: Page) => (await new AxeBuilder({ page }).analyze()).violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");

test("the Quran index lists the 114 surahs, finds one by name and opens a juz at its verse", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await page.goto("/");
  await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "Coran" }).click();
  await expect(page.getByRole("heading", { name: "Le Coran" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Sourates" }).getByRole("listitem")).toHaveCount(114);
  expect(await seriousViolations(page)).toEqual([]);

  await page.getByRole("searchbox", { name: "Chercher une sourate" }).fill("baqara");
  await expect(page.getByRole("list", { name: "Sourates" }).getByRole("listitem")).toHaveCount(1);

  await page.getByRole("tab", { name: "Juz" }).click();
  await page.getByRole("link", { name: /^Juz 2 / }).click();
  await expect(page).toHaveURL(/\/coran\/2#v142$/);
  await expect(page.locator("#v142")).toBeInViewport();
  await expect(page.getByRole("button", { name: "Lire depuis 142" })).toBeVisible();
});

test("the reader recites verse after verse, says a word, and remembers where the learner stopped", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  const requested = await serveRecitation(page);
  await page.goto("/coran/1");
  await expect(page.getByRole("heading", { name: "Al-Fatihah" })).toBeVisible();
  await expect(page.locator("li#v7")).toContainText("le chemin de ceux que Tu as comblés");
  expect(await seriousViolations(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Continuous reading moves on by itself once a verse ends.
  await page.getByRole("button", { name: "Lire depuis 1" }).click();
  await expect.poll(() => requested).toContain("/data/Alafasy_128kbps/001002.mp3");
  expect(requested[0]).toBe("/data/Alafasy_128kbps/001001.mp3");
  await page.getByRole("button", { name: "Pause", exact: true }).click();

  // Word by word: touching the third word of verse 1:2 plays its own recording.
  await page.locator("li#v2 p[lang=ar] button").nth(2).click();
  await expect.poll(() => requested).toContain("/wbw/001_002_003.mp3");

  await page.getByRole("button", { name: "Traduction" }).click();
  await expect(page.locator("li#v7")).not.toContainText("le chemin");
  await page.reload();
  await expect(page.locator("li#v7")).toBeVisible();
  await expect(page.locator("li#v7")).not.toContainText("le chemin");

  await page.goto("/");
  await expect(page.getByRole("link", { name: /Le Coran Reprendre à la sourate 1, verset \d/ })).toBeVisible();
});
