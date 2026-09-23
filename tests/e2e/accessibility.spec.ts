import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

for (const route of ["/", "/parcours", "/profil", "/lecon/n0u1l1"]) {
  test(`${route} has no serious accessibility violations or horizontal overflow`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto(route);
    await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");

    const results = await new AxeBuilder({ page }).analyze();
    const material = results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
    expect(material, material.map((violation) => `${violation.id}: ${violation.help}`).join("\n")).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(pageErrors).toEqual([]);
  });
}

test("Arabic text uses the loaded Noto Naskh font", async ({ page }) => {
  await page.goto("/lecon/n0u2l1");
  const arabic = page.locator('[lang="ar"]').first();
  await expect(arabic).toBeVisible();

  const font = await arabic.evaluate(async (node) => {
    await document.fonts.ready;
    const family = getComputedStyle(node).fontFamily;
    return { family, loaded: document.fonts.check(`20px ${family}`), count: document.fonts.size };
  });

  expect(font.count).toBeGreaterThan(0);
  expect(font.loaded).toBe(true);
  expect(font.family).toMatch(/NotoNaskhArabic|Noto Naskh Arabic/i);
});
