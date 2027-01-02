import { useState } from "react";
import { useParams } from "react-router-dom";
import Button from "../../components/atoms/Buttons";
import BackLink from "../../components/molecules/BackLink";
import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import {
  confirmProposal,
  disciplineLabel,
  fighterName,
  formatWeight,
  getContact,
  monthLabel,
  placeOf,
  sidesOf,
} from "../../lib/fighters";
import type { ContactInfo, Proposal } from "../../lib/fighters";
import ContactRow from "../../components/molecules/ContactRow";
import ClubShell from "./ClubShell";
import FightResult from "./FightResult";
import { t } from "../../i18n";

const CAPTION = t("Le combat est confirmé quand les deux clubs l'ont déclaré.");

function Contact() {
  const { id = "" } = useParams();
  const info = useAsync(() => getContact(id), id);
  const [confirmed, setConfirmed] = useState<ContactInfo>();
  const [recorded, setRecorded] = useState<Proposal>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  if (info.status !== "done") {
    return (
      <ClubShell compactTop>
        <BackLink to="/notifications">{t("Notifications")}</BackLink>
        <PageHeader title={t("Contact")} desktopOnly />
        {info.status === "loading" ? (
          <StateMessage>{t("Chargement…")}</StateMessage>
        ) : (
          <StateMessage alert>
            {info.error instanceof ApiError && info.error.code === "locked"
              ? t("Ce club est masqué : débloque-le depuis ton annonce (1 crédit) pour voir ses coordonnées.")
              : info.error instanceof ApiError && info.error.status === 403
              ? t("Les coordonnées sont débloquées quand le combat est accepté.")
              : t("Impossible de charger les coordonnées. Réessaie dans un instant.")}
          </StateMessage>
        )}
      </ClubShell>
    );
  }

  const { club, contact, confirmation, ...rest } = confirmed ?? info.data;
  const proposal = recorded ?? rest.proposal;
  const { mine, other } = sidesOf(proposal);
  const noContact = !contact.whatsapp && !contact.email && !contact.phone;
  const both = confirmation.mine && confirmation.theirs;

  const confirm = async () => {
    setBusy(true);
    setError(undefined);
    try {
      setConfirmed(await confirmProposal(proposal.id));
    } catch {
      setError(t("La confirmation n'a pas pu être envoyée. Réessaie dans un instant."));
    } finally {
      setBusy(false);
    }
  };
  const confirmLabel = both ? t("Combat confirmé") : confirmation.mine ? t("Tu as confirmé") : t("Confirmer le combat");
  const confirmButton = (
    <Button variant="confirm" size="lg" disabled={busy || confirmation.mine} onClick={confirm} className="min-[900px]:px-9">
      {confirmLabel}
    </Button>
  );
  const errorText = error && <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">{error}</p>;
  const state = (ok: boolean, yes: string, no: string) => (ok ? yes : no);

  return (
    <ClubShell
      compactTop
      hideTabs={!proposal.sparring}
      mobileActions={
        proposal.sparring ? undefined : <div className="flex flex-col gap-1.5">
          {confirmButton}
          {errorText}
          <span className="text-center text-[12px] leading-4 text-ink-muted">{CAPTION}</span>
        </div>
      }
      desktopActions={
        proposal.sparring ? undefined : <>
          {errorText}
          <span className="text-[13px] leading-4.5 text-ink-muted">{CAPTION}</span>
          {confirmButton}
        </>
      }
    >
      <BackLink to="/notifications">{t("Notifications")}</BackLink>
      <div className="flex items-center gap-3 rounded-2xl border-t-4 border-success bg-success-tint p-3.5 min-[900px]:-mt-2 min-[900px]:gap-4 min-[900px]:px-5.5 min-[900px]:py-4.5">
        <span className="grid size-8 flex-none place-items-center rounded-full bg-success text-[18px] font-extrabold text-on-success min-[900px]:size-10 min-[900px]:text-[22px]" aria-hidden="true">
          ✓
        </span>
        <div>
          <h1 className="m-0 font-display text-[20px] leading-6 font-black min-[900px]:text-[28px] min-[900px]:leading-8">{proposal.sparring ? t("Sparring accepté") : t("Combat accepté")}</h1>
        </div>
      </div>

      <div className="flex flex-col gap-3.5 min-[900px]:flex-row min-[900px]:items-start min-[900px]:gap-7">
        <div className="flex min-w-0 flex-col gap-3.5 min-[900px]:flex-1 min-[900px]:gap-5">
          <div className="flex flex-col gap-2.5 rounded-lg bg-surface-raised p-3.5 shadow-soft min-[900px]:p-5.5">
            <div className="flex items-center gap-2 font-display text-[17px] font-extrabold min-[900px]:gap-2.5 min-[900px]:text-[22px]">
              <span className="text-red-deep">{fighterName(mine)}</span>
              <span className="text-[12px] text-ink-muted min-[900px]:text-[13px]">VS</span>
              <span className="text-corner-blue">{fighterName(other)}</span>
            </div>
            <div className="text-[14px] leading-5 text-ink-muted min-[900px]:text-[15px] min-[900px]:leading-5.5">
              {[disciplineLabel(proposal.from.discipline), formatWeight(proposal.weightClassKg), proposal.desiredMonth && monthLabel(proposal.desiredMonth), placeOf(club)]
                .filter(Boolean)
                .join(" · ")}
            </div>
          </div>
          {!proposal.sparring && (
            <div className="flex flex-col gap-1.5 rounded-2xl border-l-[6px] border-tape bg-tape-tint px-3.5 py-3 min-[900px]:px-5 min-[900px]:py-4">
              <div className="text-[14px] font-bold min-[900px]:text-[15px]">{t("Confirmation des deux clubs")}</div>
              <div className="text-[13px] leading-4.5 min-[900px]:text-[14px] min-[900px]:leading-5.5">
                <strong>{mine.club.name}</strong> : {state(confirmation.mine, t("déclaré"), t("à confirmer"))}
                <br />
                <strong>{club.name}</strong> : {state(confirmation.theirs, t("déclaré"), t("en attente"))}
              </div>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-2.5 min-[900px]:flex-1 min-[900px]:gap-3">
          {noContact && (
            <StateMessage>{t("Ce club n'a partagé aucune coordonnée. Reviens plus tard ou passe par ta fédération.")}</StateMessage>
          )}
          {contact.whatsapp && <ContactRow highlight label={t("WhatsApp · préféré")} value={contact.whatsapp} />}
          {contact.email && <ContactRow label={t("E-mail")} value={contact.email} />}
          {contact.phone && <ContactRow label={t("Téléphone")} value={contact.phone} />}
        </div>
      </div>
      {!proposal.sparring && <FightResult proposal={proposal} confirmed={both} onChange={setRecorded} />}
    </ClubShell>
  );
}

export default Contact;
