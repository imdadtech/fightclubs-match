import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import CandidateList from "../../components/molecules/interclub/CandidateList";
import ScreenTitle from "../../components/molecules/interclub/ScreenTitle";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import {
  createSparring,
  formatFights,
  formatKg,
  fullName,
  sexLabel,
  getBoxerCandidates,
  getCandidates,
  shortClubName,
  updateSparring,
} from "../../lib/interclub";
import InterclubScreen from "./InterclubScreen";
import { t } from "../../i18n";

const note =
  t("Un boxeur peut rencontrer plusieurs adversaires. Tu peux choisir un adversaire hors seuils ou de l'autre sexe : un avertissement apparaît alors dans le programme.");

/**
 * Choix d'un adversaire, même hors seuils ou de l'autre sexe. Avec `sparringId` : remplace l'adversaire d'une proposition (validée ou
 * non). Avec `boxerId` : ajoute un sparring au boxeur, qui peut rencontrer plusieurs adversaires.
 */
function InterclubModify() {
  const { id = "", sparringId, boxerId = "" } = useParams();
  const adding = !sparringId;
  const navigate = useNavigate();
  const proposalsTo = `/interclubs/${id}/propositions`;
  const backTo = adding ? `/interclubs/${id}/boxeurs` : proposalsTo;
  const backLabel = adding ? t("Boxeurs") : t("Propositions");
  const data = useAsync(() => (adding ? getBoxerCandidates(id, boxerId) : getCandidates(id, sparringId)), `${id}/${sparringId ?? boxerId}`);
  const [picked, setPicked] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string>();

  if (data.status !== "done") {
    const notFound = data.status === "error" && data.error instanceof ApiError && data.error.status === 404;
    return (
      <InterclubScreen>
        <BackLink to={backTo}>{backLabel}</BackLink>
        {data.status === "loading" ? (
          <StateMessage>{t("Chargement des adversaires…")}</StateMessage>
        ) : (
          <StateMessage alert>{notFound ? (adding ? t("Ce boxeur n'est plus dans l'interclub.") : t("Ce sparring n'existe plus.")) : t("Impossible de charger les adversaires. Réessaie dans un instant.")}</StateMessage>
        )}
      </InterclubScreen>
    );
  }

  const { subject, candidates } = data.data;
  const current = candidates.find((c) => c.status === "CURRENT")?.boxer.id ?? null;
  const selected = picked ?? current;
  const initials = `${subject.firstName.charAt(0)}${subject.lastName.charAt(0)}`.toUpperCase();

  const save = async () => {
    if (!selected || selected === current) return navigate(backTo);
    setSaving(true);
    setFailed(undefined);
    try {
      await (adding ? createSparring(id, subject.id, selected) : updateSparring(id, sparringId, { opponentId: selected }));
      navigate(proposalsTo);
    } catch (error) {
      setFailed(
        error instanceof ApiError && error.status === 409
          ? t("{subject} affronte déjà ce boxeur. Choisis-en un autre.", { subject: fullName(subject) })
          : t("L'enregistrement a échoué. Réessaie dans un instant."),
      );
      setSaving(false);
    }
  };

  const buttons = (
    <>
      <ButtonLink to={backTo} variant="secondary" size="lg" flat className="flex-none px-5.5 whitespace-nowrap min-[900px]:px-7">
        {t("Annuler")}
      </ButtonLink>
      <Button size="lg" disabled={saving || !selected} onClick={() => void save()} className="flex-1 px-8 whitespace-nowrap min-[900px]:flex-none">
        {saving ? t("Enregistrement…") : adding ? t("Ajouter le sparring") : t("Enregistrer")}
      </Button>
    </>
  );

  return (
    <InterclubScreen mobileActions={<div className="flex gap-2.5">{buttons}</div>}>
      <BackLink to={backTo}>{backLabel}</BackLink>
      <ScreenTitle
        title={adding ? t("Ajouter un sparring") : t("Modifier le sparring")}
        subtitle={t(adding ? "Nouvel adversaire pour {name} ({details})." : "Autre adversaire pour {name} ({details}).", { name: fullName(subject), details: `${shortClubName(subject.clubName)} · ${formatKg(subject.weightKg)} · ${formatFights(subject.fights)}` })}
        desktopSubtitle={
          adding
            ? t("Choisis un adversaire de plus pour {subject}. Ses autres sparrings sont conservés.", { subject: fullName(subject) })
            : t("Choisis un autre adversaire pour {subject}.", { subject: fullName(subject) })
        }
      />

      <div className="hidden min-w-130 items-center gap-4.5 self-start rounded-lg border-t-4 border-corner-red bg-surface-raised px-5.5 py-4 shadow-soft min-[900px]:flex">
        <div className="grid h-13 w-13 flex-none place-items-center rounded-full border-2 border-corner-red bg-red-tint font-display text-[18px] font-black text-red-deep">
          {initials}
        </div>
        <div>
          <div className="font-display text-[20px] font-extrabold">{fullName(subject)}</div>
          <div className="text-[14px] text-ink-muted">
            {shortClubName(subject.clubName)} · {sexLabel(subject.sex)} · {formatKg(subject.weightKg)} · {formatFights(subject.fights)}
          </div>
        </div>
      </div>

      {candidates.length === 0 ? (
        <StateMessage>{t("Aucun adversaire possible : il faut un boxeur d'un autre club, d'un âge proche.")}</StateMessage>
      ) : (
        <CandidateList candidates={candidates} selectedId={selected} onSelect={setPicked} />
      )}
      {failed && <StateMessage alert>{failed}</StateMessage>}

      <div className="text-[13px] leading-4.5 text-ink-muted min-[900px]:hidden">{note}</div>
      <div className="hidden items-center justify-between gap-4 min-[900px]:flex">
        <span className="max-w-140 text-[14px] leading-5 text-ink-muted">{note}</span>
        <div className="flex gap-3">{buttons}</div>
      </div>
    </InterclubScreen>
  );
}

export default InterclubModify;
