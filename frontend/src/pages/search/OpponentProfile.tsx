import { useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import BackLink from "../../components/molecules/BackLink";
import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import { ApiError } from "../../lib/api";
import { formatCredits, getCredits, unlockOpponent } from "../../lib/credits";
import { useAsync } from "../../hooks/useAsync";
import {
  compatibilityLabel,
  createProposal,
  fighterName,
  formatBoxingYears,
  formatHeight,
  formatWeight,
  formatWeights,
  getOpponent,
  monthName,
  isNearWeight,
  searchRange,
} from "../../lib/fighters";
import type { Fighter, OpponentDetail, SearchCriteria } from "../../lib/fighters";
import { regionOf } from "../../lib/regions";
import ClubShell from "./ClubShell";
import { useSearch } from "./useSearch";
import { plural, t } from "../../i18n";

function Side({
  tone,
  label,
  fighter,
}: {
  tone: "red" | "blue";
  label: string;
  fighter: Fighter;
}) {
  const red = tone === "red";
  return (
    <div
      className={`flex min-w-0 flex-1 flex-col gap-0.5 rounded-2xl border-t-4 p-3 min-[900px]:p-4 ${
        red
          ? "border-corner-red bg-red-tint"
          : "border-corner-blue bg-blue-tint"
      }`}
    >
      <span
        className={`text-[12px] font-bold tracking-[0.08em] uppercase ${red ? "text-red-deep" : "text-corner-blue"}`}
      >
        {label}
      </span>
      <span className="font-display text-[20px] leading-6 font-black min-[900px]:text-[24px] min-[900px]:leading-7">
        {fighterName(fighter)}
      </span>
      <span className="text-[12px] leading-4 text-ink-muted min-[900px]:text-[13px] min-[900px]:leading-4.5">
        {[fighter.club.name, regionOf(fighter.club.postalCode)].filter(Boolean).join(" · ")}
      </span>
    </div>
  );
}

const record = (f: Fighter) => `${f.wins} V · ${f.losses} D`;
const finishes = (f: Fighter) => `${f.koWins} / ${f.tkoWins}`;

/** Phrase de synthèse construite avec les vraies données des deux combattants. */
function summary(d: OpponentDetail, criteria: SearchCriteria): string {
  const { month } = criteria;
  const range = searchRange(criteria);
  const parts: string[] = [];
  if (range && isNearWeight(d.commonWeightKg, range.weight, range.tolerance))
    parts.push(t("Poids dans l'écart toléré"));
  if (d.fighter.discipline === d.opponent.discipline)
    parts.push(t("même discipline"));
  if (Math.abs(d.fighter.fights - d.opponent.fights) <= 4)
    parts.push(t("expérience proche"));
  const months = d.opponent.availableMonths.filter(
    (m) => d.fighter.availableMonths.includes(m) || m === month,
  );
  const text = parts.length
    ? `${parts.join(", ")}.`
    : t("Les profils sont compatibles.");
  return months.length
    ? `${text} ${t("Disponible en {months}.", { months: months.map(monthName).join(t(" et ")) })}`
    : text;
}

/** Fiche verrouillée : afficher le détail coûte des crédits, une seule fois par adversaire. */
function UnlockPanel({
  opponentId,
  onUnlocked,
}: {
  opponentId: string;
  onUnlocked: () => void;
}) {
  const credits = useAsync(getCredits, "credits");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  if (credits.status !== "done")
    return (
      <StateMessage alert={credits.status === "error"}>
        {credits.status === "error"
          ? t("Impossible de charger tes crédits.")
          : t("Chargement…")}
      </StateMessage>
    );

  const cost = credits.data.costs.opponentDetail;
  const enough = credits.data.balance >= cost;
  const unlock = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await unlockOpponent(opponentId);
      onUnlocked();
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "insufficient_credits"
          ? t("Tu n'as plus assez de crédits.")
          : t("Le déblocage a échoué. Réessaie dans un instant."),
      );
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-surface-raised p-4 shadow-soft min-[900px]:max-w-xl min-[900px]:p-5.5">
      <h2 className="m-0 font-display text-[20px] leading-6 font-black">
        {t("Fiche détaillée verrouillée")}
      </h2>
      <p className="m-0 text-[14px] leading-5 text-ink-muted min-[900px]:text-[15px]">
        {t("Afficher le détail de cet adversaire coûte {cost}, une seule fois : tu pourras ensuite le revoir quand tu veux. Tu as {balance}.", { cost: formatCredits(cost), balance: formatCredits(credits.data.balance) })}
      </p>
      {error && (
        <p
          role="alert"
          className="m-0 text-[14px] leading-5 font-bold text-red-deep"
        >
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {enough ? (
          <Button
            size="lg"
            disabled={busy}
            onClick={unlock}
            className="p-4"
          >{t("Débloquer")}</Button>
        ) : (
          <ButtonLink to="/credits" size="lg" className="p-4">
            {t("Acheter des crédits")}
          </ButtonLink>
        )}
      </div>
    </div>
  );
}

function OpponentProfile() {
  const { id = "" } = useParams();
  const { criteria } = useSearch();
  const navigate = useNavigate();
  // Ouverte depuis une autre page (ex. réponse à une annonce) : le lien retour y ramène.
  const back = (useLocation().state as { back?: { to: string; label: string } } | null)?.back ?? { to: "/adversaires/resultats", label: t("Résultats") };
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();
  const detail = useAsync(
    () =>
      criteria
        ? getOpponent(id, criteria)
        : Promise.reject(new Error("no criteria")),
    `${id}|${criteria?.fighterId}|${criteria?.weight}|${criteria?.tolerance}`,
  );
  if (!criteria) return <Navigate to="/adversaires" replace />;

  const propose = async () => {
    if (detail.status !== "done") return;
    setSending(true);
    setError(undefined);
    try {
      await createProposal({
        fromFighterId: detail.data.fighter.id,
        toFighterId: detail.data.opponent.id,
        weightClassKg: detail.data.commonWeightKg,
        desiredMonth: criteria.month || undefined,
        sparring: criteria.sparring,
      });
      navigate("/notifications", { state: { box: "sent" } });
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "already_proposed"
          ? criteria.sparring
            ? t("Tu as déjà proposé ce sparring.")
            : t("Tu as déjà proposé ce combat.")
          : t("La proposition n'a pas pu être envoyée. Réessaie dans un instant."),
      );
      setSending(false);
    }
  };

  const pass = (
    <ButtonLink
      to="/adversaires/resultats"
      variant="secondary"
      size="lg"
      flat
      className="px-5 min-[900px]:px-7"
    >
      {t("Passer")}
    </ButtonLink>
  );
  const propose1 = (extra: string) => (
    <Button
      size="lg"
      className={extra}
      disabled={detail.status !== "done" || sending}
      onClick={propose}
    >
      {criteria.sparring ? t("Proposer un sparring") : t("Proposer ce combat")}
    </Button>
  );
  const errorText = error && (
    <p
      role="alert"
      className="m-0 text-[14px] leading-5 font-bold text-red-deep"
    >
      {error}
    </p>
  );

  if (detail.status !== "done") {
    return (
      <ClubShell compactTop mobileGap="gap-4">
        <BackLink to={back.to}>{back.label}</BackLink>
        <PageHeader title={t("Fiche adversaire")} desktopOnly />
        {detail.status === "loading" ? (
          <StateMessage>{t("Chargement de la fiche…")}</StateMessage>
        ) : detail.error instanceof ApiError &&
          detail.error.code === "locked" ? (
          <UnlockPanel opponentId={id} onUnlocked={detail.reload} />
        ) : (
          <StateMessage alert>
            {detail.error instanceof ApiError && detail.error.status === 404
              ? t("Cette fiche n'existe plus. Reviens aux résultats.")
              : t("Impossible de charger la fiche. Réessaie dans un instant.")}
          </StateMessage>
        )}
      </ClubShell>
    );
  }

  const { fighter: own, opponent, commonWeightKg, compatibility } = detail.data;
  const rows: [string, string, string][] = [
    [
      formatWeights(own.weightClassesKg),
      t("Catégories"),
      formatWeights(opponent.weightClassesKg),
    ],
    [plural(own.age, "{n} an", "{n} ans"), t("Âge"), plural(opponent.age, "{n} an", "{n} ans")],
    [formatHeight(own.heightCm), t("Taille"), formatHeight(opponent.heightCm)],
    [formatBoxingYears(own.boxingYears), t("Années de boxe"), formatBoxingYears(opponent.boxingYears)],
    [String(own.fights), t("Combats"), String(opponent.fights)],
    [record(own), t("Palmarès"), record(opponent)],
    [finishes(own), t("Par KO / TKO"), finishes(opponent)],
  ];

  return (
    <ClubShell
      compactTop
      mobileGap="gap-4"
      mobileActions={
        <div className="flex flex-col gap-2">
          {errorText}
          <div className="flex gap-2.5">
            {pass}
            {propose1("flex-1")}
          </div>
        </div>
      }
      desktopActions={
        <>
          {errorText}
          {pass}
          {propose1("px-9")}
        </>
      }
    >
      <BackLink to={back.to}>{back.label}</BackLink>
      <PageHeader title={t("Fiche adversaire")} desktopOnly />

      <div className="flex flex-col gap-4 min-[900px]:flex-row min-[900px]:items-start min-[900px]:gap-7">
        <div className="flex min-w-0 flex-col gap-4 min-[900px]:flex-1 min-[900px]:gap-5">
          <div className="flex items-stretch gap-2 min-[900px]:gap-3">
            <Side tone="red" label={t("Ton côté")} fighter={own} />
            <div className="grid size-9 flex-none place-items-center self-center rounded-full bg-ink font-display text-[14px] font-black text-on-ink min-[900px]:size-10">
              VS
            </div>
            <Side tone="blue" label={t("Adversaire")} fighter={opponent} />
          </div>

          <div className="flex flex-col gap-2.5 rounded-lg bg-surface-raised p-4 shadow-soft min-[900px]:gap-3 min-[900px]:p-5.5">
            <div className="flex items-baseline justify-between">
              <span className="text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase">
                {t("Compatibilité")}
              </span>
              <span
                className={`text-[13px] font-bold min-[900px]:text-[14px] ${compatibility === "very" ? "text-success" : "text-ink"}`}
              >
                {compatibilityLabel(compatibility)}
              </span>
            </div>
            <div className="flex items-baseline gap-2 min-[900px]:gap-2.5">
              <span className="font-display text-[36px] leading-10 font-black min-[900px]:text-[48px] min-[900px]:leading-13">
                {formatWeight(commonWeightKg)}
              </span>
              <span className="text-[14px] font-semibold text-ink-muted min-[900px]:text-[16px]">
                {t("poids de l'adversaire")}
              </span>
            </div>
            <p className="m-0 text-[14px] leading-5 text-ink-muted min-[900px]:text-[15px] min-[900px]:leading-5.5">
              {summary(detail.data, criteria)}
            </p>
          </div>
        </div>

        <div className="min-w-0 overflow-hidden rounded-lg border border-line bg-surface-raised min-[900px]:flex-1">
          <div className="grid grid-cols-[1fr_auto_1fr] bg-surface-sunken px-4 py-2.5 text-[12px] font-bold tracking-[0.08em] uppercase min-[900px]:px-5.5 min-[900px]:py-3">
            <span className="text-red-deep">{own.firstName}</span>
            <span className="text-center text-ink-muted">{t("Comparatif")}</span>
            <span className="text-right text-corner-blue">
              {opponent.firstName}
            </span>
          </div>
          {rows.map(([mine, name, theirs], i) => (
            <div
              key={name}
              className={`grid grid-cols-[1fr_auto_1fr] px-4 py-[11px] text-[15px] font-bold min-[900px]:px-5.5 min-[900px]:py-3.5 min-[900px]:text-[17px] ${i > 0 ? "border-t border-line" : ""}`}
            >
              <span>{mine}</span>
              <span className="text-[13px] font-medium text-ink-muted min-[900px]:text-[14px]">
                {name}
              </span>
              <span className="text-right">{theirs}</span>
            </div>
          ))}
        </div>
      </div>
    </ClubShell>
  );
}

export default OpponentProfile;
