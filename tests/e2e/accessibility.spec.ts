import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { completed, seedProgress } from "./seed";

test.use({ viewport: { width: 390, height: 844 } });

for (const route of ["/", "/parcours", "/parcours/n0", "/profil", "/lecon/n0u1l1"]) {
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
  await seedProgress(page, { lessonProgress: { n0u1l1: completed } });
  await page.goto("/lecon/n0u2l1");
  const arabic = page.locator('[lang="ar"]').first();
  await expect(arabic).toBeVisible();

  const font = await arabic.evaluate(async (node) => {
    await document.fonts.ready;
    const family = getComputedStyle(node).fontFamily;
    // Load only the primary family: next/font's synthetic fallback face uses local(Arial),
    // which is absent on Linux and would reject the whole load() call.
    const primary = family.split(",")[0].trim().replace(/^["']|["']$/g, "");
    const faces = await document.fonts.load(`20px "${primary}"`, node.textContent || "ج");
    return { family, size: Number.parseFloat(getComputedStyle(node).fontSize), loaded: faces.some((face) => face.status === "loaded"), count: document.fonts.size };
  });

  expect(font.count).toBeGreaterThan(0);
  expect(font.loaded).toBe(true);
  expect(font.family).toMatch(/NotoNaskhArabic|Noto Naskh Arabic/i);
  expect(font.size).toBeGreaterThanOrEqual(20);
});

test("letter discovery and tracing expose named progress without serious accessibility violations", async ({ page }) => {
  await seedProgress(page, { lessonProgress: { n0u1l1: completed } });
  await page.goto("/lecon/n0u2l1");
  await page.getByRole("button", { name: "Plus tard" }).click();
  await expect(page.getByRole("progressbar", { name: "Progression de la session" })).toBeVisible();
  let results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);

  await page.getByRole("button", { name: "J’ai compris" }).click();
  if (await page.getByRole("heading", { name: "Écouter" }).count()) {
    await page.getByTestId("session-step").locator(".grid.gap-3 button").first().click();
    await page.getByRole("button", { name: "Continuer", exact: true }).click();
  }
  await expect(page.getByLabel("Zone de tracé")).toBeVisible();
  results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("required PWA icons are publicly available", async ({ request }) => {
  for (const path of ["/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
  }
});
