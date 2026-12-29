import { useParams } from "react-router-dom";
import ContactRow from "../../components/molecules/ContactRow";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import { announcementTitle, formatDay, getResponseContact, receivedTitle, recordLabel } from "../../lib/announcements";
import { disciplineLabel, fighterName } from "../../lib/fighters";
import AnnouncementScreen from "./AnnouncementScreen";
import { t } from "../../i18n";

/** Contact débloqué après acceptation d'une réponse à une annonce sans combattant précis. */
function AnnouncementContact() {
  const { id = "", responseId = "" } = useParams();
  const info = useAsync(() => getResponseContact(id, responseId), `${id}|${responseId}`);

  if (info.status !== "done") {
    return (
      <AnnouncementScreen>
        <BackLink to="/annonces">{t("Annonces")}</BackLink>
        {info.status === "loading" ? (
          <StateMessage>{t("Chargement…")}</StateMessage>
        ) : (
          <StateMessage alert>
            {info.error instanceof ApiError && info.error.code === "locked"
              ? t("Ce club est masqué : débloque-le depuis ton annonce (1 crédit) pour voir ses coordonnées.")
              : info.error instanceof ApiError && info.error.status === 403
              ? t("Les coordonnées sont débloquées quand la réponse est acceptée.")
              : t("Impossible de charger les coordonnées. Réessaie dans un instant.")}
          </StateMessage>
        )}
      </AnnouncementScreen>
    );
  }

  const { announcement: a, fighter, mine, club, contact } = info.data;
  const none = !contact.whatsapp && !contact.email && !contact.phone;
  const back = mine === "announcer" ? { to: `/annonces/${a.id}`, label: t("Mon annonce") } : { to: "/notifications", label: t("Notifications") };

  return (
    <AnnouncementScreen>
      <BackLink to={back.to}>{back.label}</BackLink>
      <div>
        <h1 className="m-0 font-display text-[28px] leading-7.5 font-black min-[900px]:text-[44px] min-[900px]:leading-11 min-[900px]:tracking-[-0.02em]">
          {t("Contact débloqué")}
        </h1>
        <p className="mt-2 mb-0 text-[15px] leading-5.5 text-ink-muted min-[900px]:text-[17px] min-[900px]:leading-normal">
          {mine === "announcer" ? announcementTitle(a) : receivedTitle(a)} · {disciplineLabel(a.discipline)} · {formatDay(a.fightDate, true)} · {a.place}
        </p>
      </div>
      <div className="rounded-lg bg-surface-raised p-3.5 shadow-soft min-[900px]:max-w-160 min-[900px]:p-5">
        <div className="text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase">{t("Combattant proposé")}</div>
        <div className="mt-1 font-display text-[17px] font-extrabold">{fighterName(fighter)}</div>
        <div className="text-[13px] text-ink-muted">{recordLabel(fighter)}</div>
      </div>
      <div className="flex flex-col gap-2 min-[900px]:max-w-160 min-[900px]:gap-3">
        <span className="text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase">{t("Contacter {name}", { name: club.name })}</span>
        {none && <StateMessage>{t("Ce club n'a partagé aucune coordonnée.")}</StateMessage>}
        {contact.whatsapp && <ContactRow highlight label={t("WhatsApp · préféré")} value={contact.whatsapp} />}
        {contact.email && <ContactRow label={t("E-mail")} value={contact.email} />}
        {contact.phone && <ContactRow label={t("Téléphone")} value={contact.phone} />}
      </div>
    </AnnouncementScreen>
  );
}

export default AnnouncementContact;
