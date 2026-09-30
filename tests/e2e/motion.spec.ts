import { expect, test } from "@playwright/test";
import { seedProgress } from "./seed";

// The other specs run with reduced motion; this one checks the page transitions themselves.
test.use({ reducedMotion: "no-preference" });

test("navigations play a view transition typed by direction", async ({ page }) => {
  await page.addInitScript(() => {
    const record = window as typeof window & { __transitions: string[] };
    record.__transitions = [];
    const start = document.startViewTransition?.bind(document);
    if (!start) return;
    document.startViewTransition = ((update: Parameters<typeof start>[0]) => {
      record.__transitions.push(typeof update === "object" && update && "types" in update && update.types ? [...update.types].join(",") : "untyped");
      return start(update);
    }) as typeof document.startViewTransition;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  await nav.getByRole("link", { name: "Coran" }).click();
  await expect(page.getByRole("heading", { name: "Le Coran" })).toBeVisible();
  await page.getByRole("link", { name: /Al-Fatihah/ }).first().click();
  await expect(page.locator("li#v1")).toBeVisible();
  await page.getByRole("link", { name: "← Le Coran" }).click();
  await expect(page.getByRole("heading", { name: "Le Coran" })).toBeVisible();
  await nav.getByRole("link", { name: "Accueil" }).click();
  await expect(page.getByRole("heading", { name: /Bonjour/ })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as typeof window & { __transitions: string[] }).__transitions)).toEqual(["tab-right", "nav-forward", "nav-back", "tab-left"]);
});

test("animated illustrations loop as videos, and stay still with reduced motion", async ({ browser }) => {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    const context = await browser.newContext({ reducedMotion, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
    for (const path of ["/", "/coran", "/profil"]) {
      await page.goto(path);
      const video = page.locator("video.motion-video").first();
      if (reducedMotion === "reduce") {
        await expect(video).toBeHidden();
        await expect(page.locator("img.motion-still").first()).toHaveCSS("opacity", "1");
      } else {
        await expect(video).toBeVisible();
        await expect.poll(() => video.evaluate((element: HTMLVideoElement) => !element.paused && element.currentTime > 0)).toBe(true);
      }
    }
    await context.close();
  }
});
