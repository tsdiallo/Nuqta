import { expect, test } from "@playwright/test";

for (const viewport of [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
]) {
  test(`captures the home at ${viewport.width}px without overflow`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `artifacts/qa/home-${viewport.width}.png`, fullPage: true });
  });
}

test("captures parcours, QCM, and a pointer-driven trace at 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/parcours");
  await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");
  await page.screenshot({ path: "artifacts/qa/parcours-390.png", fullPage: true });

  await page.goto("/lecon/n0u1l1");
  await page.screenshot({ path: "artifacts/qa/qcm-390.png", fullPage: true });

  await page.goto("/lecon/n1u1l1");
  await page.getByRole("button", { name: "Passer cet exercice" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "bâ'" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "isolée" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();

  const canvas = page.getByLabel("Zone de tracé");
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  const draw = async (points: [number, number][]) => {
    await page.mouse.move(box.x + points[0][0] * box.width, box.y + points[0][1] * box.height);
    await page.mouse.down();
    for (const [x, y] of points.slice(1)) await page.mouse.move(box.x + x * box.width, box.y + y * box.height, { steps: 4 });
    await page.waitForTimeout(90);
    await page.mouse.up();
  };
  await draw([[0.84, 0.35], [0.78, 0.58], [0.58, 0.7], [0.3, 0.68], [0.17, 0.52]]);
  await draw([[0.525, 0.82], [0.555, 0.82]]);
  await expect(page.getByRole("button", { name: "Vérifier mon tracé" })).toBeEnabled();
  await page.screenshot({ path: "artifacts/qa/trace-390.png", fullPage: true });
});
