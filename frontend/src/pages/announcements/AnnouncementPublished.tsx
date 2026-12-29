import { useParams } from "react-router-dom";
import { ButtonLink } from "../../components/atoms/Buttons";
import AnnouncementPills from "../../components/molecules/announcement/AnnouncementPills";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import { announcementTitle, criteriaLabel, formatDay, purseShort } from "../../lib/announcements";
import { disciplineLabel } from "../../lib/fighters";
import AnnouncementScreen from "./AnnouncementScreen";
import { useAnnouncement } from "./useAnnouncement";
import { plural, t } from "../../i18n";

function CheckIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12 5 5 9-10" />
    </svg>
  );
}

/** Annonce publiée : confirmation, récapitulatif et suite du parcours. */
function AnnouncementPublished() {
  const { id = "" } = useParams();
  const { announcement: a, fallback } = useAnnouncement(id, { to: "/annonces", label: t("Annonces") });
  if (!a) return fallback;

  const reach = plural(a.sentTo, "{n} club compatible l’a reçue dans leurs notifications.", "{n} clubs compatibles l’ont reçue dans leurs notifications.");
  const details = [criteriaLabel(a), a.purse && purseShort(a.purse)].filter(Boolean).join(" · ");

  return (
    <AnnouncementScreen
      hideTabs
      mobileActions={
        <div className="flex gap-2.5">
          <ButtonLink to="/annonces/nouvelle" variant="secondary" size="lg" flat className="flex-none px-5 whitespace-nowrap">
            {t("Autre annonce")}
          </ButtonLink>
          <ButtonLink to={`/annonces/${a.id}`} size="lg" className="flex-1 px-8">
            {t("Voir mon annonce")}
          </ButtonLink>
        </div>
      }
    >
      <div className="min-[900px]:hidden">
        <BackLink to="/annonces">{t("Annonces")}</BackLink>
      </div>
      <div className="flex flex-col gap-3.5 min-[900px]:flex-1 min-[900px]:items-center min-[900px]:justify-center min-[900px]:gap-6">
        <div className="flex flex-col items-center gap-3 pt-2 text-center min-[900px]:gap-6 min-[900px]:pt-0">
          <div className="grid size-18 place-items-center rounded-full border-2 border-ink bg-success shadow-poster min-[900px]:size-22">
            <CheckIcon />
          </div>
          <div className="flex flex-col gap-3 min-[900px]:gap-2.5">
            <h1 className="m-0 font-display text-[30px] leading-8 font-black min-[900px]:text-[44px] min-[900px]:leading-11 min-[900px]:tracking-[-0.02em]">
              {t("Annonce publiée")}
            </h1>
            <p className="m-0 text-[15px] leading-5.5 text-ink-muted min-[900px]:text-[17px] min-[900px]:leading-normal">{reach}</p>
          </div>
        </div>

        <article
          className={
            "flex flex-col gap-2 rounded-lg bg-surface-raised p-3.5 shadow-soft " +
            "min-[900px]:box-border min-[900px]:w-140 min-[900px]:rounded-[28px] min-[900px]:border-2 min-[900px]:border-ink min-[900px]:p-5.5 min-[900px]:shadow-[6px_6px_0_0_var(--color-ink)]"
          }
        >
          <AnnouncementPills announcement={a} />
          <div className="font-display text-[17px] leading-5.25 font-extrabold min-[900px]:text-[22px] min-[900px]:leading-6.5">{announcementTitle(a)}</div>
          <div className="text-[13px] leading-4.75 text-ink-muted min-[900px]:text-[15px] min-[900px]:leading-5.5">
            {disciplineLabel(a.discipline)} · {formatDay(a.fightDate, true)} · {a.place}
            <br />
            {details}
          </div>
        </article>

        <div className="rounded-2xl border-t-4 border-corner-blue bg-blue-tint px-3.5 py-3 text-[14px] leading-5.25 min-[900px]:box-border min-[900px]:w-140 min-[900px]:px-4.5 min-[900px]:py-3.5 min-[900px]:text-[15px] min-[900px]:leading-5.5">
          <strong>{t("Et maintenant ?")}</strong>
          <br className="min-[900px]:hidden" /> {t("Tu es notifié dès qu’un club répond. Après acceptation, vous échangez par e-mail, téléphone ou WhatsApp.")}
        </div>

        <div className="hidden gap-3 min-[900px]:flex">
          <ButtonLink to="/annonces/nouvelle" variant="secondary" size="lg" flat className="px-8 whitespace-nowrap">
            {t("Publier une autre annonce")}
          </ButtonLink>
          <ButtonLink to={`/annonces/${a.id}`} size="lg" className="px-8 whitespace-nowrap">
            {t("Voir mon annonce")}
          </ButtonLink>
        </div>
      </div>
    </AnnouncementScreen>
  );
}

export default AnnouncementPublished;
