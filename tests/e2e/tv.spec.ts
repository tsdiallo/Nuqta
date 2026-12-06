import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { seedProgress } from "./seed";

// « Affichage TV »: a 1080p TV, driven only by the remote's arrows, OK and Back.
test.use({ viewport: { width: 1920, height: 1080 } });

const focused = (page: Page) => page.evaluate(() => {
  const element = document.activeElement as HTMLElement | null;
  return element && element !== document.body ? (element.getAttribute("aria-label") ?? element.textContent ?? "").trim() : null;
});

test("/tv turns on the TV layout: a tab rail, a larger canvas, and the remote moves the focus", async ({ page }) => {
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await page.goto("/tv");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("html")).toHaveAttribute("data-tv", "1");
  expect(await page.evaluate(() => document.documentElement.style.zoom)).toBe("1.5");

  // The tabs are a rail on the left, one under the other.
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  const home = await nav.getByRole("link", { name: "Accueil" }).boundingBox();
  const quran = await nav.getByRole("link", { name: "Coran" }).boundingBox();
  expect(home!.x).toBeLessThan(200);
  expect(quran!.y).toBeGreaterThan(home!.y + home!.height - 1);
  expect(Math.abs(quran!.x - home!.x)).toBeLessThan(2);
  const violations = (await new AxeBuilder({ page }).analyze()).violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
  expect(violations).toEqual([]);

  // First press: into the page; left: to the rail; down: the next tab; OK: open it.
  await page.keyboard.press("ArrowDown");
  expect(await page.evaluate(() => document.activeElement?.closest("main") !== null)).toBe(true);
  await page.keyboard.press("ArrowLeft");
  expect(await page.evaluate(() => document.activeElement?.closest("nav") !== null)).toBe(true);
  await nav.getByRole("link", { name: "Accueil" }).focus();
  await page.keyboard.press("ArrowDown");
  expect(await focused(page)).toBe("Coran");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Le Coran", level: 1 })).toBeVisible();

  // In a surah, Down goes from verse to verse; Back returns to the list.
  await page.goto("/coran/36");
  await expect(page.locator("#v3")).toBeVisible();
  for (let press = 0; press < 12; press += 1) await page.keyboard.press("ArrowDown");
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect(await focused(page)).not.toBeNull();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/coran$/);
});

test("Omar Hisham's window floats in a corner: the remote still reads the surah, Back closes it", async ({ page }) => {
  await page.route(/youtube(-nocookie)?\.com/, (route) => route.abort());
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await page.goto("/coran/19?tv=1");
  await page.getByRole("button", { name: "Écouter la sourate entière" }).click();
  const player = page.getByRole("dialog", { name: /Omar Hisham/ });
  const box = await player.boundingBox();
  expect(box!.x).toBeGreaterThan(1920 / 2);
  for (let press = 0; press < 8; press += 1) await page.keyboard.press("ArrowDown");
  expect(await page.evaluate(() => document.activeElement?.closest('[role="dialog"]') === null)).toBe(true);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect(player).toBeHidden();
  await expect(page).toHaveURL(/\/coran\/19/);
});

test("the Profile setting turns the TV layout off and on, kept on this device", async ({ page }) => {
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await page.goto("/?tv=1");
  await page.goto("/profil");
  const setting = page.getByRole("region", { name: "Affichage TV" });
  await expect(setting.getByRole("button", { name: "Activé", exact: true })).toHaveAttribute("aria-pressed", "true");
  await setting.getByRole("button", { name: "Désactivé", exact: true }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-tv", "1");
  await expect(setting.getByRole("button", { name: "Désactivé", exact: true })).toHaveAttribute("aria-pressed", "true");

  // On a computer, « Auto » leaves the usual layout, and the arrows keep their usual role.
  await setting.getByRole("button", { name: "Auto", exact: true }).click();
  await expect(setting.getByRole("button", { name: "Auto", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).not.toHaveAttribute("data-tv", "1");
  await page.keyboard.press("ArrowDown");
  expect(await focused(page)).toBeNull();
});
