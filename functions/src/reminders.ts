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
  const one = club.fighterCount === 1;
  const subject = `${club.clubName} : mettez à jour vos combattants`;
  const title = one ? "Votre combattant est-il à jour ?" : `Vos ${club.fighterCount} combattants sont-ils à jour ?`;
  const intro = `Bonjour, prenez quelques minutes pour vérifier ${one ? "la fiche de votre combattant" : "les fiches de vos combattants"} du club ${club.clubName}.`;
  const checks = ["Poids", "Palmarès", "Disponibilités"];
  const why = "Des fiches à jour permettent aux autres clubs de vous proposer les bons adversaires.";
  const action = one ? "Mettre à jour mon combattant" : "Mettre à jour mes combattants";
  const footer = "Vous recevez ce rappel tous les deux mois parce que votre club a des combattants inscrits sur FightClubs.";

  return {
    subject,
    text: `${title}\n\n${intro}\n\nÀ vérifier :\n${checks.map((c) => `- ${c}`).join("\n")}\n\n${why}\n\n${action} : ${profileUrl}\n\nL'équipe FightClubs\n\n${footer}`,
    html: renderHtml({ subject, title, intro, checks, why, action, footer, profileUrl }),
  };
}

/**
 * Mise en page en tableaux et styles en ligne (clients e-mail). Les couleurs reprennent les tokens de
 * `frontend/src/index.css` ; le logo est servi par le frontend, à côté de la page liée.
 */
function renderHtml(c: { subject: string; title: string; intro: string; checks: string[]; why: string; action: string; footer: string; profileUrl: string }) {
  const display = "Archivo,'Arial Narrow',Arial,sans-serif";
  const sans = "'Hanken Grotesk','Segoe UI',Helvetica,Arial,sans-serif";
  const logoUrl = new URL("/fight-club-logo-white.png", c.profileUrl).href;
  const url = escapeHtml(c.profileUrl);
  const rows = c.checks
    .map((check) => `<tr><td style="padding:10px 16px;border-top:1px solid #e4d6c6;font:600 15px/22px ${sans};color:#24160f;">${escapeHtml(check)}</td></tr>`)
    .join("");

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(c.subject)}</title>
</head>
<body style="margin:0;padding:0;background:#fdf7f0;">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(c.why)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fdf7f0;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:2px solid #24160f;border-radius:16px;overflow:hidden;">
<tr><td style="background:#24160f;padding:24px 32px;border-bottom:6px solid #e02f2a;">
<img src="${escapeHtml(logoUrl)}" width="212" height="28" alt="FightClubs" style="display:block;border:0;color:#ffffff;font:900 22px/28px ${display};">
</td></tr>
<tr><td style="padding:32px;">
<h1 style="margin:0 0 16px;font:900 30px/32px ${display};color:#24160f;">${escapeHtml(c.title)}</h1>
<p style="margin:0 0 24px;font:400 17px/26px ${sans};color:#24160f;">${escapeHtml(c.intro)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4eadf;border-radius:12px;">
<tr><td style="padding:12px 16px;font:800 13px/18px ${display};letter-spacing:0.08em;text-transform:uppercase;color:#6b5a4e;">À vérifier</td></tr>
${rows}
</table>
<p style="margin:24px 0;font:400 15px/22px ${sans};color:#6b5a4e;">${escapeHtml(c.why)}</p>
<table role="presentation" cellpadding="0" cellspacing="0">
<tr><td style="background:#e02f2a;border:2px solid #24160f;border-radius:999px;box-shadow:4px 4px 0 #24160f;">
<a href="${url}" style="display:inline-block;padding:14px 28px;font:800 16px/20px ${display};color:#ffffff;text-decoration:none;">${escapeHtml(c.action)}</a>
</td></tr>
</table>
<p style="margin:32px 0 0;font:600 15px/22px ${sans};color:#24160f;">L'équipe FightClubs</p>
</td></tr>
</table>
<p style="max-width:496px;margin:16px auto 0;font:400 13px/18px ${sans};color:#6b5a4e;">${escapeHtml(c.footer)}</p>
</td></tr>
</table>
</body>
</html>`;
}
