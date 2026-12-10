import pg from "pg";

export interface ClubReminder {
  clubName: string;
  fighterCount: number;
  emails: string[];
}

/** Clubs qui ont au moins un combattant actif (non archivé) et au moins un compte, avec les e-mails de connexion de leurs comptes. */
export async function clubsToRemind(databaseUrl: string): Promise<ClubReminder[]> {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const { rows } = await client.query<{ name: string; fighter_count: string; emails: string[] }>(`
      SELECT c.name,
             (SELECT count(*) FROM "Fighter" f WHERE f."clubId" = c.id AND f."deletedAt" IS NULL) AS fighter_count,
             array_agg(u.email) AS emails
      FROM "Club" c
      JOIN "User" u ON u."clubId" = c.id
      GROUP BY c.id
      HAVING (SELECT count(*) FROM "Fighter" f WHERE f."clubId" = c.id AND f."deletedAt" IS NULL) > 0
    `);
    return rows.map((r) => ({ clubName: r.name, fighterCount: Number(r.fighter_count), emails: r.emails }));
  } finally {
    await client.end();
  }
}

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Contenu du rappel : un lien vers la page des combattants du club. */
export function renderReminder(club: ClubReminder, profileUrl: string) {
  const fighters = club.fighterCount === 1 ? "votre combattant" : `vos ${club.fighterCount} combattants`;
  const intro = `Bonjour, voici votre rappel tous les deux mois : vérifiez que les informations de ${fighters} sont à jour (poids, palmarès, disponibilités). Des fiches à jour permettent aux autres clubs de vous proposer les bons adversaires.`;
  return {
    subject: `${club.clubName} : mettez à jour vos combattants`,
    text: `${intro}\n\nMettre à jour : ${profileUrl}\n\nL'équipe FightClubs`,
    html: `<p>${escapeHtml(intro)}</p><p><a href="${escapeHtml(profileUrl)}">Mettre à jour mes combattants</a></p><p>L'équipe FightClubs</p>`,
  };
}
