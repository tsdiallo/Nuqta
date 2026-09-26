import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { seedProgress } from "./seed";

const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const seriousViolations = async (page: Page) => (await new AxeBuilder({ page }).analyze()).violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");

test("dark mode follows the device, can be forced from the profile, and stays readable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true }, quran: { tajweed: true } });
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Continuer/ })).toBeVisible();
  await expect.poll(() => background(page)).toBe("rgb(15, 26, 36)");
  expect(await seriousViolations(page)).toEqual([]);
  await page.goto("/coran/1");
  await expect(page.locator("li#v7")).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);

  // Forced light on a dark device, kept after a reload without a flash of the other theme.
  await page.goto("/profil");
  await page.getByRole("radio", { name: "Clair" }).check({ force: true });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect.poll(() => background(page)).toBe("rgb(247, 242, 233)");
  await page.reload();
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("light");

  await page.emulateMedia({ colorScheme: "light" });
  await page.getByRole("radio", { name: "Sombre" }).check({ force: true });
  await expect.poll(() => background(page)).toBe("rgb(15, 26, 36)");
  await page.getByRole("radio", { name: "Système" }).check({ force: true });
  await expect(page.locator("html")).not.toHaveAttribute("data-theme");
  await expect.poll(() => background(page)).toBe("rgb(247, 242, 233)");
});

test("help tips explain in place, and animations can be reduced from the profile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await page.goto("/");
  await page.getByRole("button", { name: "Aide : La série" }).click();
  const note = page.getByRole("note");
  await expect(note).toContainText("prolonge votre série");
  await expect(note).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(note).toHaveCount(0);

  await page.goto("/profil");
  await page.getByRole("switch", { name: /Animations réduites/ }).check();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
});
