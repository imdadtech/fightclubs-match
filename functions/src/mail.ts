/** Envoi d'un e-mail via l'API HTTP de Resend (pas de SDK). Lève une erreur si l'envoi échoue. */
export async function sendMail(apiKey: string, mail: { from: string; to: string; subject: string; html: string; text: string }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(mail),
  });
  if (!res.ok) throw new Error(`Resend ${res.status} : ${await res.text()}`);
}
