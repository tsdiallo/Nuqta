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
