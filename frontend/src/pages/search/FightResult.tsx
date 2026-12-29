import { useState } from "react";
import Button from "../../components/atoms/Buttons";
import Chip from "../../components/atoms/Chip";
import { claimResult, recordResult, disciplineLabel, fighterName, sidesOf } from "../../lib/fighters";
import type { Discipline, Proposal } from "../../lib/fighters";
import { t } from "../../i18n";

type Winner = "FROM" | "TO" | "DRAW";

const card = "flex flex-col gap-2.5 rounded-lg bg-surface-raised p-3.5 shadow-soft min-[900px]:gap-3 min-[900px]:p-5.5";
const heading = "m-0 font-display text-[17px] font-extrabold min-[900px]:text-[22px]";

interface FightResultProps {
  proposal: Proposal;
  /** Les deux clubs ont confirmé le combat : condition pour saisir le résultat. */
  confirmed: boolean;
  /** Appelé avec la proposition à jour après une saisie ou une réclamation. */
  onChange: (proposal: Proposal) => void;
}

/** Réclamation contre le résultat saisi : les admins de Fight enquêtent puis corrigent le palmarès. */
function ClaimBox({ proposal, onChange }: { proposal: Proposal; onChange: (p: Proposal) => void }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  if (proposal.claim?.mine) {
    return (
      <div className="rounded-md bg-tape-tint px-3 py-2.5 text-[13px] leading-4.5 min-[900px]:text-[14px]">
        <strong>{t("Réclamation envoyée.")}</strong> {t("Les admins de Fight vont enquêter et corrigeront le palmarès si besoin.")}
      </div>
    );
  }

  const submit = async () => {
    setBusy(true);
    setError(undefined);
    try {
      onChange(await claimResult(proposal.id, message));
    } catch {
      setError(t("La réclamation n'a pas pu être envoyée. Explique l'erreur en quelques mots (10 caractères minimum) puis réessaie."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {proposal.claim?.theirs && (
        <div className="rounded-md bg-tape-tint px-3 py-2.5 text-[13px] leading-4.5 min-[900px]:text-[14px]">
          {t("L'autre club a contesté ce résultat. Les admins de Fight enquêtent.")}
        </div>
      )}
      {!open ? (
        <div>
          <Button variant="ghost" size="sm" aria-expanded={false} onClick={() => setOpen(true)} className="px-0">
            {t("Signaler une erreur")}
          </Button>
        </div>
      ) : (
        <>
          <label htmlFor={`claim-${proposal.id}`}>{t("Quelle est l'erreur ?")}</label>
          <textarea
            id={`claim-${proposal.id}`}
            rows={3}
            maxLength={1000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="min-h-24 py-3"
          />
          {error && <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">{error}</p>}
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="sm" flat disabled={busy || message.trim().length < 10} onClick={submit}>
              {t("Envoyer la réclamation")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              {t("Annuler")}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

/** Saisie (une seule fois) du résultat d'un combat accepté ; le palmarès des deux combattants est mis à jour par le serveur. */
function FightResult({ proposal, confirmed, onChange }: FightResultProps) {
  const { mine, other } = sidesOf(proposal);
  const mineIs: Winner = proposal.direction === "sent" ? "FROM" : "TO";
  const otherIs: Winner = mineIs === "FROM" ? "TO" : "FROM";

  // Disciplines communes aux deux combattants, sinon celles du combattant qui a proposé.
  const common = mine.records.map((r) => r.discipline).filter((d) => other.records.some((r) => r.discipline === d));
  const options: Discipline[] = common.length > 0 ? common : [proposal.from.discipline];

  const [winner, setWinner] = useState<Winner>();
  const [discipline, setDiscipline] = useState<Discipline>(options[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  if (proposal.result) {
    const { winner: w, discipline: d } = proposal.result;
    const text =
      w === "DRAW"
        ? t("Match nul")
        : t("{name} a gagné", { name: fighterName(w === "FROM" ? proposal.from : proposal.to) });
    return (
      <section className={card} aria-labelledby="result-title">
        <h2 id="result-title" className={heading}>{t("Résultat du combat")}</h2>
        <div className="text-[15px] leading-5.5 font-bold">{text} · {disciplineLabel(d)}</div>
        <div className="text-[13px] leading-4.5 text-ink-muted min-[900px]:text-[14px]">
          {t("Le palmarès de {first} et de {second} a été mis à jour.", { first: fighterName(mine), second: fighterName(other) })}
        </div>
        <ClaimBox proposal={proposal} onChange={onChange} />
      </section>
    );
  }

  if (!confirmed) {
    return (
      <section className={card} aria-labelledby="result-title">
        <h2 id="result-title" className={heading}>{t("Résultat du combat")}</h2>
        <div className="text-[13px] leading-4.5 text-ink-muted min-[900px]:text-[14px]">
          {t("Le résultat pourra être saisi quand les deux clubs auront confirmé le combat.")}
        </div>
      </section>
    );
  }

  const submit = async () => {
    if (!winner) return;
    setBusy(true);
    setError(undefined);
    try {
      onChange(await recordResult(proposal.id, { winner, discipline }));
    } catch {
      setError(t("Le résultat n'a pas pu être enregistré. Il a peut-être déjà été saisi par l'autre club : recharge la page."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={card} aria-labelledby="result-title">
      <h2 id="result-title" className={heading}>{t("Résultat du combat")}</h2>
      <div className="text-[13px] leading-4.5 text-ink-muted min-[900px]:text-[14px]">
        {t("Une fois le combat terminé, indique qui a gagné. Le palmarès des deux combattants est mis à jour automatiquement. Le résultat ne peut être saisi qu'une fois.")}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("Vainqueur")}>
        <Chip active={winner === mineIs} onClick={() => setWinner(mineIs)}>{t("{mine} a gagné", { mine: fighterName(mine) })}</Chip>
        <Chip active={winner === otherIs} onClick={() => setWinner(otherIs)}>{t("{other} a gagné", { other: fighterName(other) })}</Chip>
        <Chip active={winner === "DRAW"} onClick={() => setWinner("DRAW")}>{t("Match nul")}</Chip>
      </div>
      {options.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("Discipline du combat")}>
          {options.map((d) => (
            <Chip key={d} active={discipline === d} onClick={() => setDiscipline(d)}>{disciplineLabel(d)}</Chip>
          ))}
        </div>
      )}
      {error && <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">{error}</p>}
      <div>
        <Button variant="secondary" size="sm" flat disabled={!winner || busy} onClick={submit}>
          {t("Enregistrer le résultat")}
        </Button>
      </div>
    </section>
  );
}

export default FightResult;
