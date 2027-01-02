import { expect, test } from "@playwright/test";

const API = "http://localhost:3100";

test("le coach crée un cours, ajoute ses adhérents, fait l'appel et lit les statistiques", async ({ page }) => {
  const res = await page.request.post(`${API}/auth/signup/club`, {
    data: {
      club: { name: "Club Présences", city: "Paris", postalCode: "75011", disciplines: ["BOXE_ANGLAISE"], federations: ["FFB"] },
      manager: {
        firstName: "Jean",
        lastName: "Dupont",
        email: `e2e-presences-${Date.now()}@example.com`,
        password: "motdepasse1",
        phoneHasWhatsapp: false,
        contacts: { email: true, phone: false },
        sharingConsent: true,
        acceptedTerms: true,
      },
    },
  });
  expect(res.status()).toBe(201);
  const fighter = await page.request.post(`${API}/fighters`, {
    data: {
      firstName: "Karim",
      lastName: "Benali",
      birthDate: "1999-09-02",
      sex: "MALE",
      weightClassesKg: [71],
      boxingYears: 4,
      records: [{ discipline: "BOXE_ANGLAISE", fights: 3, wins: 2 }],
    },
  });
  expect(fighter.status()).toBe(201);
  const button = (name: string | RegExp) => page.getByRole("button", { name });

  // Première visite : la présentation, puis le premier cours.
  await page.goto("/presences");
  await expect(page.getByRole("heading", { name: "Qui était à l'entraînement ?" })).toBeVisible();
  await button("Créer un cours").click();
  await page.getByLabel("Nom du cours").fill("Adultes");
  await button("Enregistrer").click();

  // Un combattant repris de sa fiche, et une adhérente qui n'est pas combattante.
  await page.getByRole("link", { name: "Ajouter des adhérents" }).click();
  await button("Ajouter mes combattants (1)").click();
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(button(/Karim Benali/)).toContainText("Compétiteur");
  await button("Ajouter un adhérent").click();
  await page.getByLabel("Prénom").fill("Léa");
  await page.getByLabel("Nom", { exact: true }).fill("Martin");
  await button("Enregistrer").click();
  await expect(button(/Léa Martin/)).toContainText("Adultes");
  // Sans fiche combattant : loisir. Les décomptes et le filtre suivent.
  await expect(button(/Léa Martin/)).toContainText("Loisir");
  await expect(button("Tous (2)")).toBeVisible();
  await button("Loisirs (1)").click();
  await expect(button(/Léa Martin/)).toBeVisible();
  await expect(button(/Karim Benali/)).toBeHidden();
  await button("Compétiteurs (1)").click();
  await expect(button(/Léa Martin/)).toBeHidden();

  // Appel : Léa est absente.
  await page.getByRole("link", { name: "Présences" }).locator("visible=true").first().click();
  await page.getByRole("link", { name: "Faire l'appel" }).click();
  await button("Léa Martin : présent").click();
  await page.getByLabel(/Motif d'absence de Léa Martin/).fill("Vacances");
  await button("Valider l'appel").click();
  await expect(page.getByText(/Appel du .* enregistré/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Qui était à l'entraînement ?" })).toBeHidden();

  await page.getByRole("link", { name: "Voir les statistiques" }).click();
  const lea = page.getByRole("listitem", { name: "Léa Martin" });
  await expect(lea).toContainText("0 %");
  await lea.getByText("Voir les absences").click();
  await expect(lea).toContainText("Vacances");
  await expect(page.getByRole("listitem", { name: "Karim Benali" })).toContainText("100 %");
  await button("Loisirs (1)").click();
  await expect(page.getByRole("listitem", { name: "Karim Benali" })).toBeHidden();
  await expect(lea).toContainText("Loisir");

  // L'appel déjà fait se rouvre avec ce qui a été saisi.
  await page.getByRole("link", { name: "Présences" }).locator("visible=true").first().click();
  await page.getByRole("link", { name: "Faire l'appel" }).click();
  await expect(button("Léa Martin : absent")).toBeVisible();
  await expect(button("Corriger l'appel")).toBeVisible();
});
