import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import RadioCard from "../../components/molecules/form/RadioCard";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import StateMessage from "../../components/molecules/StateMessage";
import { announcementTitle, closeAnnouncement, formatDay } from "../../lib/announcements";
import type { CloseReason } from "../../lib/announcements";
import AnnouncementScreen from "./AnnouncementScreen";
import { useAnnouncement } from "./useAnnouncement";
import { t } from "../../i18n";

const FORM_ID = "close-form";
const REASONS: { value: Exclude<CloseReason, "EXPIRED">; title: string; description: string }[] = [
  { value: "FOUND", title: t("Adversaire trouvé"), description: t("Un club a été accepté pour ce combat.") },
  { value: "CANCELLED", title: t("Combat annulé"), description: t("Le gala ou le combat n’a plus lieu.") },
  { value: "OTHER", title: t("Autre raison"), description: t("Tu ne cherches plus d’adversaire.") },
];

const SPARRING_REASONS: typeof REASONS = [
  { value: "FOUND", title: t("Partenaire trouvé"), description: t("Un club a été accepté pour ce sparring.") },
  { value: "CANCELLED", title: t("Sparring annulé"), description: t("La séance n’a plus lieu.") },
  { value: "OTHER", title: t("Autre raison"), description: t("Tu ne cherches plus de partenaire.") },
];

/** Clôturer l'annonce : raison, puis retour à « Mes annonces » (onglet Clôturées). */
function AnnouncementClose() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { announcement: a, fallback } = useAnnouncement(id, { to: `/annonces/${id}`, label: t("Mon annonce") });
  const [reason, setReason] = useState<Exclude<CloseReason, "EXPIRED">>("FOUND");
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!a) return fallback;

  const back = `/annonces/${a.id}`;
  if (a.status !== "ACTIVE") {
    return (
      <AnnouncementScreen>
        <BackLink to={back}>{t("Mon annonce")}</BackLink>
        <StateMessage>{t("Cette annonce est déjà clôturée.")}</StateMessage>
      </AnnouncementScreen>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setFailed(false);
    try {
      await closeAnnouncement(a.id, reason);
      navigate("/annonces", { state: { tab: "closed" } });
    } catch {
      setFailed(true);
      setSubmitting(false);
    }
  };
  const closeLabel = submitting ? t("Clôture…") : t("Clôturer l’annonce");

  return (
    <AnnouncementScreen
      hideTabs
      mobileActions={
        <div className="flex gap-2.5">
          <ButtonLink to={back} variant="secondary" size="lg" flat className="flex-none px-5">
            {t("Garder")}
          </ButtonLink>
          <Button type="submit" form={FORM_ID} size="lg" disabled={submitting} className="flex-1 px-8">
            {closeLabel}
          </Button>
        </div>
      }
    >
      <BackLink to={back}>{t("Mon annonce")}</BackLink>
      <div>
        <h1 className="m-0 font-display text-[28px] leading-7.5 font-black min-[900px]:text-[44px] min-[900px]:leading-11 min-[900px]:tracking-[-0.02em]">
          {t("Clôturer l’annonce")}
        </h1>
        <p className="mt-2 mb-0 text-[15px] leading-5.5 text-ink-muted min-[900px]:text-[17px] min-[900px]:leading-normal">
          {announcementTitle(a)} · <span className="min-[900px]:hidden">{formatDay(a.fightDate)}</span>
          <span className="hidden min-[900px]:inline">{formatDay(a.fightDate, true)}</span>
        </p>
      </div>

      <form
        id={FORM_ID}
        noValidate
        onSubmit={(e) => void submit(e)}
        className={
          "flex flex-col gap-3.5 min-[900px]:box-border min-[900px]:w-160 min-[900px]:gap-4 min-[900px]:self-start min-[900px]:rounded-[28px] " +
          "min-[900px]:border-2 min-[900px]:border-ink min-[900px]:bg-surface-raised min-[900px]:p-7 min-[900px]:shadow-[6px_6px_0_0_var(--color-ink)]"
        }
      >
        <fieldset className="m-0 flex flex-col gap-3.5 border-0 p-0 min-[900px]:gap-4">
          <legend className="mb-3.5 p-0 text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase min-[900px]:mb-4">{t("Pourquoi clôturer ?")}</legend>
          {(a.sparring ? SPARRING_REASONS : REASONS).map((r) => (
            <RadioCard
              key={r.value}
              name="reason"
              value={r.value}
              checked={reason === r.value}
              onChange={() => setReason(r.value)}
              title={r.title}
              description={r.description}
            />
          ))}
        </fieldset>
        <div className="rounded-md border-l-4 border-tape bg-tape-tint px-3 py-2.5 text-[13px] leading-4.5 min-[900px]:border-l-6 min-[900px]:px-3.5 min-[900px]:py-3 min-[900px]:text-[14px] min-[900px]:leading-5">
          {t("Les clubs qui ont répondu sont prévenus que l’annonce est clôturée. Les réponses en attente sont déclinées.")}
        </div>
        {failed && (
          <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">
            {t("L'annonce n'a pas pu être clôturée. Réessaie dans un instant.")}
          </p>
        )}
        <div className="hidden justify-end gap-3 min-[900px]:flex">
          <ButtonLink to={back} variant="secondary" size="lg" flat className="px-8 whitespace-nowrap">
            {t("Garder l’annonce")}
          </ButtonLink>
          <Button type="submit" size="lg" disabled={submitting} className="px-8 whitespace-nowrap">
            {closeLabel}
          </Button>
        </div>
      </form>
    </AnnouncementScreen>
  );
}

export default AnnouncementClose;
