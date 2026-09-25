import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { seedProgress } from "./seed";

async function typeWithKeyboard(page: Page, text: string) {
  for (const char of Array.from(text.normalize("NFC"))) await page.locator(`[data-char="${char}"]`).click();
}

test("writing practice: copy with the Nuqta keyboard, then write from dictation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });

  await page.goto("/");
  await page.getByRole("link", { name: /Écrire en arabe/ }).click();
  await expect(page.getByRole("heading", { name: "Recopiez ce mot" })).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  const prompt = page.locator('section[aria-labelledby="writing-prompt"]');
  const answer = page.getByRole("textbox", { name: "Votre réponse en arabe" });
  const wordsByHint = new Map<string, string>();
  for (let step = 0; step < 4; step += 1) {
    await expect(page.getByRole("heading", { name: "Recopiez ce mot" })).toBeVisible();
    const word = (await prompt.locator('p[lang="ar"]').textContent()) ?? "";
    wordsByHint.set((await prompt.locator("p.text-muted").textContent()) ?? "", word);
    await typeWithKeyboard(page, word);
    await expect(answer).toHaveValue(word.normalize("NFC"));
    await page.getByRole("button", { name: "Vérifier" }).click();
    await expect(page.getByText("Bravo !")).toBeVisible();
    await page.getByRole("button", { name: "Continuer" }).click();
  }

  // Dictation with the phone's own keyboard: a first wrong answer shows the corrected diff.
  await expect(page.getByRole("heading", { name: "Écrivez ce que vous entendez" })).toBeVisible();
  await page.getByRole("radio", { name: "Mon clavier" }).click();
  await expect(page.getByRole("group", { name: "Clavier arabe" })).toBeHidden();
  await answer.fill("ظظ");
  await answer.press("Enter");
  await expect(page.getByText("Pas tout à fait")).toBeVisible();
  await expect(page.locator('[data-status="extra"]').first()).toBeVisible();
  await expect(page.locator('[data-status="missing"]').first()).toBeVisible();
  await page.getByRole("button", { name: "Continuer" }).click();

  for (let step = 0; step < 3; step += 1) {
    const hint = ((await page.getByText(/^Indice : /).textContent()) ?? "").replace("Indice : ", "");
    await answer.fill(wordsByHint.get(hint) ?? "");
    await page.getByRole("button", { name: "Vérifier" }).click();
    await expect(page.getByText("Bravo !")).toBeVisible();
    await page.getByRole("button", { name: "Continuer" }).click();
  }

  await expect(page.getByRole("heading", { name: "Session terminée" })).toBeVisible();
  await expect(page.getByText("7 / 8 mots bien écrits · +70 XP")).toBeVisible();
  // The keyboard choice is saved with the progress.
  await page.reload();
  await expect(page.getByRole("radio", { name: "Mon clavier" })).toHaveAttribute("aria-checked", "true");
});
