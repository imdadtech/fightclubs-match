import { prisma } from "../../db/prisma.js";
import { byLocale, t } from "../../lib/i18n.js";
import type { Locale } from "../../lib/i18n.js";
import { logger } from "../../lib/logger.js";

const log = logger.child({ module: "mail" });

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export interface Mail {
  subject: string;
  title: string;
  intro: string;
  details: string[];
  action: string;
  url: string;
  footer: string;
}

/** Corps texte et HTML (tableaux, styles en ligne ; couleurs des tokens de `frontend/src/index.css`). */
export function renderMail(m: Mail, locale: Locale = "fr") {
  const signature = t(locale, "L'équipe FightClubs");
  const display = "Archivo,'Arial Narrow',Arial,sans-serif";
  const sans = "'Hanken Grotesk','Segoe UI',Helvetica,Arial,sans-serif";
  const rows = m.details
    .map((d) => `<tr><td style="padding:10px 16px;border-top:1px solid #e4d6c6;font:600 15px/22px ${sans};color:#24160f;">${escapeHtml(d)}</td></tr>`)
    .join("");
  const html = `<!doctype html>
<html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(m.subject)}</title></head>
<body style="margin:0;padding:0;background:#fdf7f0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fdf7f0;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:2px solid #24160f;border-radius:16px;overflow:hidden;">
<tr><td style="background:#24160f;padding:24px 32px;border-bottom:6px solid #e02f2a;font:900 22px/28px ${display};color:#ffffff;">FightClubs</td></tr>
<tr><td style="padding:32px;">
<h1 style="margin:0 0 16px;font:900 30px/32px ${display};color:#24160f;">${escapeHtml(m.title)}</h1>
<p style="margin:0 0 24px;font:400 17px/26px ${sans};color:#24160f;">${escapeHtml(m.intro)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4eadf;border-radius:12px;">${rows}</table>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:24px;"><tr><td style="background:#e02f2a;border:2px solid #24160f;border-radius:999px;box-shadow:4px 4px 0 #24160f;">
<a href="${escapeHtml(m.url)}" style="display:inline-block;padding:14px 28px;font:800 16px/20px ${display};color:#ffffff;text-decoration:none;">${escapeHtml(m.action)}</a>
</td></tr></table>
<p style="margin:32px 0 0;font:600 15px/22px ${sans};color:#24160f;">${escapeHtml(signature)}</p>
</td></tr></table>
<p style="max-width:496px;margin:16px auto 0;font:400 13px/18px ${sans};color:#6b5a4e;">${escapeHtml(m.footer)}</p>
</td></tr></table></body></html>`;
  const text = `${m.title}\n\n${m.intro}\n\n${m.details.map((d) => `- ${d}`).join("\n")}\n\n${m.action}${locale === "fr" ? " " : ""}: ${m.url}\n\n${signature}\n\n${m.footer}`;
  return { subject: m.subject, html, text };
}

/**
 * Envoie un e-mail à tous les comptes d'un club, chacun dans sa langue, via l'API HTTP de Resend. Désactivé sans `RESEND_API_KEY` et `MAIL_FROM`
 * (dev). Ne lève jamais : un échec d'envoi ne doit pas casser l'action.
 */
export async function mailClub(clubId: string, mail: (locale: Locale) => Mail) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!apiKey || !from) {
    log.debug("Resend non configuré, e-mail ignoré");
    return;
  }
  try {
    const users = await prisma.user.findMany({ where: { clubId }, select: { email: true, locale: true } });
    for (const [locale, group] of byLocale(users, (u) => u.locale)) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: group.map((u) => u.email), ...renderMail(mail(locale), locale) }),
      });
      if (!res.ok) throw new Error(`Resend ${res.status} : ${await res.text()}`);
    }
  } catch (err) {
    log.error("Échec de l'envoi de l'e-mail", err, { clubId });
  }
}
