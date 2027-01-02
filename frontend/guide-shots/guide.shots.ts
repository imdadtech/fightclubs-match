// Génère les captures du guide (`public/guide/*.png`) : `npm run guide:shots`.
// Base dédiée (`fightclubs_guide`, recréée à chaque lancement) : les données sont fictives. Relancer après un changement d'interface.
import { expect, test } from "@playwright/test";
import type { APIRequestContext, Page } from "@playwright/test";

const API = "http://localhost:3100";
const OUT = "public/guide";

async function signUp(request: APIRequestContext, name: string, city: string, postalCode: string, email: string) {
  const res = await request.post(`${API}/auth/signup/club`, {
    data: {
      club: { name, city, postalCode, disciplines: ["BOXE_ANGLAISE"], federations: ["FFB"] },
      manager: {
        firstName: "Karim",
        lastName: "Benali",
        email,
        password: "motdepasse1",
        phoneHasWhatsapp: false,
        contacts: { email: true, phone: false },
        sharingConsent: true,
        acceptedTerms: true,
      },
    },
  });
  expect(res.status()).toBe(201);
}

const fighter = (firstName: string, lastName: string, birthDate: string, weight: number, fights: number, wins: number) => ({
  firstName,
  lastName,
  birthDate,
  sex: "MALE",
  weightClassesKg: [weight],
  heightCm: 178,
  boxingYears: 5,
  records: [{ discipline: "BOXE_ANGLAISE", fights, wins, koWins: Math.floor(wins / 3), tkoWins: 0 }],
});

const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

async function post<T>(request: APIRequestContext, path: string, data: unknown): Promise<T> {
  const res = await request.post(`${API}${path}`, { data });
  expect(res.ok(), `${path} → ${res.status()} ${await res.text()}`).toBeTruthy();
  return res.json() as Promise<T>;
}

// Sans la barre latérale : le contenu seul est plus lisible dans le guide.
const shot = (page: Page, name: string) => page.screenshot({ path: `${OUT}/${name}.png`, clip: { x: 260, y: 0, width: 840, height: 720 } });

test("captures du guide", async ({ browser }) => {
  test.setTimeout(120_000);
  const marseille = await browser.newContext();
  await signUp(marseille.request, "Fight Club Marseille", "Marseille", "13001", "contact@fightclub-marseille.example.com");
  for (const f of [fighter("Yanis", "Mansouri", "2001-04-12", 71, 9, 6), fighter("Lucas", "Moreau", "2000-08-30", 75, 14, 9)]) {
    await post(marseille.request, "/fighters", f);
  }

  const context = await browser.newContext({ viewport: { width: 1100, height: 720 } });
  const page = await context.newPage();
  await signUp(context.request, "Boxing Club Belleville", "Paris", "75020", "contact@boxing-belleville.example.com");
  const mine = await post<{ id: string }>(context.request, "/fighters", fighter("Rayan", "Kaci", "1999-09-02", 71, 12, 8));
  await post(context.request, "/fighters", fighter("Sofiane", "Haddad", "2002-01-20", 67, 4, 3));

  // 1. Ajouter un combattant : la fédération détermine les disciplines proposées.
  await page.goto("/profil");
  await expect(page.getByText("Rayan")).toBeVisible();
  await shot(page, "profil");
  await page.goto("/profil/combattants/nouveau");
  await page.getByRole("button", { name: "FFB" }).click();
  await page.getByRole("button", { name: "FFKMDA" }).click();
  await page.getByRole("button", { name: "Muay-thaï" }).click();
  await expect(page.getByText("Disciplines pratiquées")).toBeVisible();
  await shot(page, "combattant-federation");

  // 2. Trouver un adversaire.
  await page.goto("/adversaires");
  await expect(page.getByRole("heading", { name: "Trouver un adversaire" }).first()).toBeVisible();
  await page.waitForTimeout(1000); // laisse le compteur de combattants compatibles se calculer
  await shot(page, "adversaires-criteres");
  await page.getByRole("button", { name: "Rechercher" }).first().click();
  await expect(page).toHaveURL(/resultats/);
  await expect(page.getByText("Mansouri").or(page.getByText("Yanis")).first()).toBeVisible();
  await shot(page, "adversaires-resultats");

  // 3. Annonce : formulaire, puis détail avec le message « clôturer puis republier ».
  await page.goto("/annonces/nouvelle");
  await page.getByLabel("Date", { exact: true }).fill(inDays(30));
  await page.getByLabel("Lieu", { exact: true }).fill("Gymnase Pierre de Coubertin, Paris");
  await page.waitForTimeout(1000); // laisse l'aperçu « clubs compatibles » se calculer
  await shot(page, "annonce-formulaire");
  const announcement = await post<{ id: string }>(context.request, "/announcements", {
    kind: "SEEK",
    fighterId: mine.id,
    discipline: "BOXE_ANGLAISE",
    weightClassKg: 71,
    fightDate: inDays(30),
    place: "Gymnase Pierre de Coubertin, Paris",
    purse: null,
    message: "Combat amateur de 3 reprises, gants de 10 oz.",
  });
  await page.goto(`/annonces/${announcement.id}`);
  await expect(page.getByText(/ne se modifie pas/)).toBeVisible();
  await shot(page, "annonce-detail");

  // 4. Interclub : propositions de sparring entre les deux clubs.
  const clubs = await (await context.request.get(`${API}/interclubs/clubs?q=Marseille`)).json();
  const interclub = await post<{ id: string }>(context.request, "/interclubs", {
    name: "Interclub de printemps",
    date: inDays(21),
    maxWeightGapKg: 4,
    maxAgeCategoryGap: 0,
    guests: [{ clubId: clubs[0].id }],
  });
  // Un adhérent loisir, pour illustrer la sélection.
  await post(context.request, "/members", { firstName: "Inès", lastName: "Martin", courseIds: [] });
  // Chaque club choisit ses boxeurs : sans sélection, l'interclub reste vide.
  for (const request of [marseille.request, context.request]) {
    const roster: { fighterId: string | null }[] = await (await request.get(`${API}/lineups/roster`)).json();
    // Le club invité retrouve sa participation dans ses invitations, l'organisateur dans son interclub.
    const invitations: { participantId: string }[] = await (await request.get(`${API}/lineups`)).json();
    let participantId = invitations[0]?.participantId;
    if (!participantId) {
      const detail: { clubs: { id: string; own: boolean }[] } = await (await request.get(`${API}/interclubs/${interclub.id}`)).json();
      participantId = detail.clubs.find((c) => c.own)!.id;
    }
    const res = await request.put(`${API}/lineups/${participantId}`, { data: { boxers: roster.filter((r) => r.fighterId).map((r) => ({ fighterId: r.fighterId })) } });
    expect(res.status()).toBe(204);
    if (request === context.request) {
      await page.goto(`/interclubs/participations/${participantId}`);
      await expect(page.getByRole("checkbox").first()).toBeChecked();
      await shot(page, "interclub-selection");
    }
  }
  await page.goto(`/interclubs/${interclub.id}/propositions`);
  await expect(page.getByText(/Kaci|Mansouri/).first()).toBeVisible();
  await shot(page, "interclub-propositions");

  // 5. Événement et crédits.
  await page.goto("/evenements/nouveau");
  await expect(page.getByRole("heading", { name: /vénement/ }).first()).toBeVisible();
  await page.getByLabel("Titre").fill("Gala de printemps");
  await page.getByLabel("Date", { exact: true }).fill(inDays(40));
  await page.getByRole("button", { name: "Boxe anglaise" }).click();
  await shot(page, "evenement-formulaire");
  // Les crédits sont derrière un feature flag : sans lui, la page redirige et le guide n'en parle pas.
  if (process.env.CREDITS_ENABLED === "true") {
    await page.goto("/credits");
    await expect(page.getByText(/crédit/i).first()).toBeVisible();
    await shot(page, "credits");
  }

  // 6. Menu de la page d'accueil sur téléphone (visiteur non connecté, écran entier).
  const phone = await (await browser.newContext({ viewport: { width: 390, height: 640 } })).newPage();
  await phone.goto("/");
  await expect(phone.getByRole("button", { name: "Ouvrir le menu" })).toBeVisible();
  await phone.screenshot({ path: `${OUT}/menu-ferme.png`, clip: { x: 0, y: 0, width: 390, height: 360 } });
  await phone.getByRole("button", { name: "Ouvrir le menu" }).click();
  await expect(phone.getByRole("dialog")).toBeVisible();
  await phone.screenshot({ path: `${OUT}/menu-ouvert.png` });
});
