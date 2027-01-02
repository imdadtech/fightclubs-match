import type { CallContact } from "../../../lib/interclubCalls";
import ContactRow from "../ContactRow";
import { t } from "../../../i18n";

/** Coordonnées partagées par un club, une fois la participation acceptée. */
function ClubContacts({ name, contact }: { name: string; contact: CallContact }) {
  const none = !contact.whatsapp && !contact.email && !contact.phone;
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase">{t("Contacter {name}", { name })}</span>
      {none && <p className="m-0 text-[14px] text-ink-muted">{t("Ce club n'a partagé aucune coordonnée.")}</p>}
      {contact.whatsapp && <ContactRow label={t("WhatsApp · préféré")} value={contact.whatsapp} />}
      {contact.email && <ContactRow label={t("E-mail")} value={contact.email} />}
      {contact.phone && <ContactRow label={t("Téléphone")} value={contact.phone} />}
    </div>
  );
}

export default ClubContacts;
