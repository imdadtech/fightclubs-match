import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import ProposalList from "../../components/molecules/interclub/ProposalList";
import ScreenTitle from "../../components/molecules/interclub/ScreenTitle";
import StateMessage from "../../components/molecules/StateMessage";
import { fullName, joinNames, refreshSparrings, shortClubName, updateSparring, validateSparrings } from "../../lib/interclub";
import type { Sparring, SparringList } from "../../lib/interclub";
import InterclubScreen from "./InterclubScreen";
import { formatNumber, plural, t } from "../../i18n";
import { tx } from "../../i18n/rich";

type State = { status: "loading" } | { status: "error" } | { status: "ready"; list: SparringList };

/** Recalculs en cours par interclub : le double montage de StrictMode (dev) partage la même requête. */
const inFlight = new Map<string, Promise<SparringList>>();
function refreshOnce(id: string) {
  const pending = inFlight.get(id) ?? refreshSparrings(id).finally(() => inFlight.delete(id));
  inFlight.set(id, pending);
  return pending;
}

/** Propositions de sparring calculées côté serveur ; le club valide ou modifie chaque paire. */
function InterclubProposals() {
  const { id = "" } = useParams();
  const [state, setState] = useState<State>({ status: "loading" });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [validating, setValidating] = useState(false);

  useEffect(() => {
    let current = true;
    // Recalcule les propositions à l'ouverture : les sparrings validés ou choisis sont conservés.
    refreshOnce(id).then(
      (list) => current && setState({ status: "ready", list }),
      () => current && setState({ status: "error" }),
    );
    return () => {
      current = false;
    };
  }, [id]);

  const toggle = async (sparring: Sparring) => {
    setBusyId(sparring.id);
    setSaveFailed(false);
    try {
      const list = await updateSparring(id, sparring.id, { validated: !sparring.validated });
      setState({ status: "ready", list });
    } catch {
      setSaveFailed(true);
    } finally {
      setBusyId(null);
    }
  };

  const programmeTo = `/interclubs/${id}/programme`;
  const list = state.status === "ready" ? state.list : null;
  const { maxWeightGapKg } = list?.thresholds ?? { maxWeightGapKg: 0 };
  const unmatched = list?.unmatched ?? [];
  const pending = list?.sparrings.filter((s) => !s.validated) ?? [];
  // Un sparring validé ou disparu entre-temps sort de la sélection.
  const selected = new Set(pending.filter((s) => picked.has(s.id)).map((s) => s.id));
  const select = (sparringId: string, checked: boolean) =>
    setPicked((previous) => {
      const next = new Set(previous);
      if (checked) next.add(sparringId);
      else next.delete(sparringId);
      return next;
    });
  const validateSelected = async () => {
    setValidating(true);
    setSaveFailed(false);
    try {
      setState({ status: "ready", list: await validateSparrings(id, [...selected]) });
      setPicked(new Set());
    } catch {
      setSaveFailed(true);
    } finally {
      setValidating(false);
    }
  };
  // Une seule action principale : valider tant qu'il y a une sélection, sinon voir le programme.
  const mainAction = (className: string) =>
    selected.size > 0 ? (
      <Button size="lg" className={className} disabled={validating} onClick={() => void validateSelected()}>
        {validating ? t("Enregistrement…") : plural(selected.size, "Valider {n} combat", "Valider {n} combats")}
      </Button>
    ) : (
      <ButtonLink to={programmeTo} size="lg" className={className}>
        {t("Voir le programme")}
      </ButtonLink>
    );
  const names = (withClub: boolean) =>
    joinNames(unmatched.map((b) => (withClub ? `${fullName(b)} (${shortClubName(b.clubName)})` : fullName(b))));

  return (
    <InterclubScreen
      mobileActions={mainAction("w-full px-8")}
    >
      <BackLink to={`/interclubs/${id}/boxeurs`}>{t("Boxeurs")}</BackLink>
      <div className="min-[900px]:flex min-[900px]:items-end min-[900px]:justify-between min-[900px]:gap-6">
        <ScreenTitle
          title={t("Propositions")}
          desktopTitle={t("Propositions de sparring")}
          subtitle={t("Même sexe, même âge, poids proches.")}
          desktopSubtitle={t("Entre les clubs de l'interclub · même sexe, âge et poids proches.")}
        />
        <div className="hidden flex-none min-[900px]:block">
          {mainAction("px-8 whitespace-nowrap")}
        </div>
      </div>

      {state.status === "loading" && <StateMessage>{t("Calcul des propositions…")}</StateMessage>}
      {state.status === "error" && <StateMessage alert>{t("Impossible de calculer les propositions. Recharge la page.")}</StateMessage>}
      {saveFailed && <StateMessage alert>{t("L'enregistrement a échoué. Réessaie dans un instant.")}</StateMessage>}

      {list && list.sparrings.length === 0 && (
        <StateMessage>
          {t("Aucune proposition : il faut au moins deux boxeurs de clubs différents, de même sexe, d'âge proche et dans l'écart de poids maximum. Ajoute des boxeurs ou élargis le mariage pour obtenir des propositions.")}
        </StateMessage>
      )}
      {list && (
        <ButtonLink to={`/interclubs/${id}/modifier`} variant="secondary" className="self-start">
          {t("Élargir le mariage")}
        </ButtonLink>
      )}
      {pending.length > 1 && (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 self-start px-3.5 text-[14px] font-bold min-[900px]:px-6">
          <input
            type="checkbox"
            className="size-5 cursor-pointer accent-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
            checked={selected.size === pending.length}
            disabled={validating}
            onChange={(e) => setPicked(new Set(e.target.checked ? pending.map((s) => s.id) : []))}
          />
          {t("Tout sélectionner ({count})", { count: pending.length })}
        </label>
      )}
      {list && list.sparrings.length > 0 && (
        <ProposalList interclubId={id} sparrings={list.sparrings} busyId={busyId} onToggle={(s) => void toggle(s)} selected={selected} onSelect={select} saving={validating} />
      )}

      {list && list.sparrings.length > 0 && (
        <>
          <div className="rounded-xl border-l-4 border-tape bg-tape-tint px-3 py-2.5 text-[13px] leading-4.5 min-[900px]:px-4 min-[900px]:py-3 min-[900px]:text-[14px] min-[900px]:leading-5">
            <strong>{t("À vérifier par l’entraîneur :")}</strong>{" "}
            <span className="min-[900px]:hidden">{t("compare le niveau et le nombre de combats.")}</span>
            <span className="hidden min-[900px]:inline">
              {t("le niveau technique n'est pas pris en compte et le nombre de combats n'exclut aucun appariement. Un débutant face à un boxeur expérimenté est signalé « Écart d'expérience ». Écart de poids maximum : {gap} kg.", { gap: formatNumber(maxWeightGapKg) })}
            </span>
          </div>
        </>
      )}
      {list && list.sparrings.length > 0 && (
        <p className="m-0 text-[13px] leading-4.5 min-[900px]:text-[14px] min-[900px]:leading-5">
          {tx("Un boxeur peut rencontrer plusieurs adversaires : ouvre le menu « ⋯ » à côté de son nom dans la <a>liste des boxeurs</a> puis choisis « Opposer ».", {
            a: (c) => (
              <Link to={`/interclubs/${id}/boxeurs`} className="font-bold text-red-deep underline hover:text-ink">
                {c}
              </Link>
            ),
          })}
        </p>
      )}
      {unmatched.length > 0 && (
        <div className="text-[13px] text-ink-muted min-[900px]:text-[14px]">
          {plural(unmatched.length, "{n} boxeur sans adversaire :", "{n} boxeurs sans adversaire :")}{" "}
          <span className="min-[900px]:hidden">{names(false)}.</span>
          <span className="hidden min-[900px]:inline">{names(true)}.</span>
        </div>
      )}
    </InterclubScreen>
  );
}

export default InterclubProposals;
