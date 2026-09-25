import { expect, test } from "@playwright/test";

async function clearLearningState(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.evaluate(async () => {
    for (const database of await indexedDB.databases()) if (database.name) indexedDB.deleteDatabase(database.name);
  });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");
}

test("captures a first name, persists it, and edits it from the profile", async ({ page }) => {
  await clearLearningState(page);
  await expect(page.getByRole("dialog", { name: /comment souhaitez-vous être appelé/i })).toBeVisible();
  await page.getByRole("textbox", { name: "Prénom" }).fill("Mariam");
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByRole("heading", { name: "Bonjour, Mariam" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Bonjour, Mariam" })).toBeVisible();

  await page.getByRole("link", { name: "Profil" }).click();
  const input = page.getByRole("textbox", { name: "Votre prénom" });
  await input.fill("Aïcha");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("status")).toContainText("Prénom mis à jour");
  await page.getByRole("link", { name: "Accueil" }).click();
  await expect(page.getByRole("heading", { name: "Bonjour, Aïcha" })).toBeVisible();

  await page.goto("/profil");
  await expect(page.getByRole("textbox", { name: "Votre prénom" })).toHaveValue("Aïcha");
});

test("contains keyboard focus inside the first-run name dialog", async ({ page }) => {
  await clearLearningState(page);
  const name = page.getByRole("textbox", { name: "Prénom" });
  await expect(name).toBeFocused();
  await page.getByRole("button", { name: "Plus tard" }).focus();
  await page.keyboard.press("Tab");
  await expect(name).toBeFocused();
});

test("supports a neutral greeting and prepares feedback without claiming it was sent", async ({ page }) => {
  await clearLearningState(page);
  await page.getByRole("button", { name: "Plus tard" }).click();
  // The dialog closes only once the choice is saved; reloading earlier can race the IndexedDB write.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Bonjour", exact: true })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("link", { name: "Profil" }).click();
  await page.getByRole("combobox", { name: "Catégorie" }).selectOption("Tracé");
  await page.getByRole("textbox", { name: "Message" }).fill("Le tracé de ج peut être amélioré & clarifié.");
  await page.getByRole("textbox", { name: /adresse de réponse/i }).fill("test@example.com");
  await page.getByRole("button", { name: "Préparer l’e-mail" }).click();

  const href = await page.getByRole("link", { name: "Ouvrir mon application e-mail" }).getAttribute("href");
  expect(href).not.toBeNull();
  const url = new URL(href!);
  expect(url.pathname).toBe("diallo.tsadou08@gmail.com");
  expect(url.searchParams.get("subject")).toBe("[Nuqta] Tracé");
  expect(url.searchParams.get("body")).toContain("Le tracé de ج peut être amélioré & clarifié.");
  expect(url.searchParams.get("body")).toContain("Réponse : test@example.com");
  await expect(page.getByText(/message envoyé/i)).toHaveCount(0);
});
