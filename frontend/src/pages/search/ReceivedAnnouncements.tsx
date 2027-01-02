import { useId, useState } from "react";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import Pill from "../../components/atoms/Pill";
import StateMessage from "../../components/molecules/StateMessage";
import type { AsyncState } from "../../hooks/useAsync";
import { criteriaLabel, formatDay, purseShort, receivedTitle, respondToAnnouncement } from "../../lib/announcements";
import type { MyResponse, ReceivedAnnouncement } from "../../lib/announcements";
import { disciplineLabel, fighterName, formatWeights, isNearWeight, relativeTime } from "../../lib/fighters";
import type { Fighter } from "../../lib/fighters";
import { useSearch } from "./useSearch";
import { plural, t } from "../../i18n";

const STATUS = { PENDING: t("en attente"), ACCEPTED: t("acceptée"), DECLINED: t("déclinée") } as const;
const eyebrow = "flex justify-between gap-2 text-[12px] font-bold tracking-[0.08em] uppercase";

const contactTo = (a: ReceivedAnnouncement, r: MyResponse) => (r.proposalId ? `/notifications/${r.proposalId}` : `/annonces/${a.id}/reponses/${r.id}/contact`);

/** Combattants qui pratiquent la discipline de l'annonce, ceux de la bonne catégorie en premier. */
function candidates(a: ReceivedAnnouncement, fighters: Fighter[]) {
  const taken = new Set(a.myResponses.map((r) => r.fighterId));
  return fighters
    .filter((f) => !taken.has(f.id) && f.records.some((r) => r.discipline === a.discipline))
    .sort((x, y) => Number(y.weightClassesKg.some((w) => isNearWeight(w, a.weightClassKg))) - Number(x.weightClassesKg.some((w) => isNearWeight(w, a.weightClassKg))));
}

function RespondForm({ announcement: a, fighters, primary, onResponded }: { announcement: ReceivedAnnouncement; fighters: Fighter[]; primary: boolean; onResponded: (r: MyResponse) => void }) {
  const id = useId();
  const options = candidates(a, fighters);
  const [fighterId, setFighterId] = useState(options[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  if (options.length === 0) {
    return (
      <p className="m-0 text-[14px] leading-5 text-ink-muted">
        {a.myResponses.length > 0
          ? t("Tous tes combattants de cette discipline ont déjà été proposés.")
          : t("Aucun de tes combattants ne pratique la {v} : ajoute-le dans son palmarès pour répondre.", { v: disciplineLabel(a.discipline).toLowerCase() })}
      </p>
    );
  }

  const send = async () => {
    const chosen = options.find((f) => f.id === fighterId);
    if (!chosen) return;
    setBusy(true);
    setError(undefined);
    try {
      onResponded(await respondToAnnouncement(a.id, chosen.id));
    } catch {
      setError(t("Ta réponse n'a pas pu être envoyée. Réessaie dans un instant."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-2 min-[560px]:flex-row min-[560px]:items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label htmlFor={id}>{t("Combattant à proposer")}</label>
          <select id={id} value={fighterId} onChange={(e) => setFighterId(e.target.value)}>
            {options.map((f) => {
              const record = f.records.find((r) => r.discipline === a.discipline);
              return (
                <option key={f.id} value={f.id}>
                  {`${fighterName(f)} · ${formatWeights(f.weightClassesKg)} · ${plural(record?.fights ?? 0, "{n} combat", "{n} combats")}`}
                </option>
              );
            })}
          </select>
        </div>
        <Button size="sm" variant={primary ? "primary" : "secondary"} flat disabled={busy} onClick={() => void send()} className="flex-none min-[900px]:min-h-12 min-[900px]:px-6 min-[900px]:text-[15px]">
          {t("Proposer ce combattant")}
        </Button>
      </div>
      {error && (
        <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">
          {error}
        </p>
      )}
    </div>
  );
}

/** Onglet « Annonces » des notifications : annonces des autres clubs envoyées au mien, et mes réponses. */
function ReceivedAnnouncements({ state, onChange, hideEmpty }: { state: AsyncState<ReceivedAnnouncement[]>; onChange: (items: ReceivedAnnouncement[]) => void; hideEmpty?: boolean }) {
  const { fighters } = useSearch();
  if (state.status === "loading") return <StateMessage>{t("Chargement…")}</StateMessage>;
  if (state.status === "error") return <StateMessage alert>{t("Impossible de charger les annonces. Recharge la page.")}</StateMessage>;
  if (state.data.length === 0) {
    if (hideEmpty) return null;
    return <StateMessage>{t("Aucune annonce pour le moment. Les annonces des clubs qui cherchent un combattant comme les tiens arrivent ici.")}</StateMessage>;
  }

  const items = state.data;
  const firstOpen = items.find((a) => a.status === "ACTIVE" && a.myResponses.length === 0)?.id;
  const responded = (a: ReceivedAnnouncement, r: MyResponse) =>
    onChange(items.map((x) => (x.id === a.id ? { ...x, myResponses: [...x.myResponses, r] } : x)));

  return (
    <div className="flex flex-col gap-3.5 min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:gap-5">
      {items.map((a) => {
        const active = a.status === "ACTIVE";
        const details = [criteriaLabel(a), a.purse && purseShort(a.purse)].filter(Boolean).join(" · ");
        return (
          <article
            key={a.id}
            className={`flex flex-col gap-2 rounded-lg p-3.5 min-[900px]:gap-2.5 min-[900px]:p-5 ${
              active && a.myResponses.length === 0 ? "border-t-4 border-corner-blue bg-blue-tint" : "border border-line bg-surface-raised"
            } ${active ? "" : "opacity-75"}`}
          >
            <div className={`${eyebrow} ${active ? "text-corner-blue" : "text-ink-muted"}`}>
              <span>{active ? t("Annonce") : t("Annonce clôturée")}</span>
              <span className="text-ink-muted">{relativeTime(a.createdAt)}</span>
            </div>
            {(a.urgent || a.sparring) && (
              <div className="flex gap-1.5">
                {a.sparring && <Pill tone="neutral">{t("Sparring")}</Pill>}
                {a.urgent && <Pill tone="red">{t("Urgente")}</Pill>}
              </div>
            )}
            <div className="font-display text-[18px] leading-5.5 font-extrabold min-[900px]:text-[20px] min-[900px]:leading-6">{receivedTitle(a)}</div>
            <div className="text-[14px] leading-5 text-ink-muted min-[900px]:text-[15px] min-[900px]:leading-5.5">
              {disciplineLabel(a.discipline)} · {formatDay(a.fightDate, true)} · {a.place}
              <br />
              {a.sparring ? t("Partenaire recherché") : a.kind === "SEEK" ? t("Adversaire recherché") : t("Combattant recherché")} : {details}
              {a.fighter && (
                <>
                  <br />
                  {t("Leur combattant :")} {fighterName(a.fighter)} · {plural(a.fighter.fights, "{n} combat", "{n} combats")}
                </>
              )}
            </div>
            {a.message && <p className="m-0 rounded-md bg-surface-raised px-3 py-2 text-[14px] leading-5 whitespace-pre-line">{a.message}</p>}

            {a.myResponses.map((r) => {
              const f = fighters.find((x) => x.id === r.fighterId);
              return (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-[14px] font-semibold">
                  <span>
                    {t("Tu as proposé {name}", { name: f ? fighterName(f) : t("un combattant") })} · {STATUS[r.status]}
                  </span>
                  {r.status === "ACCEPTED" && (
                    <ButtonLink to={contactTo(a, r)} size="sm" variant="secondary" flat>
                      {t("Voir le contact")}
                    </ButtonLink>
                  )}
                </div>
              );
            })}
            {active && <RespondForm announcement={a} fighters={fighters} primary={a.id === firstOpen} onResponded={(r) => responded(a, r)} />}
          </article>
        );
      })}
    </div>
  );
}

export default ReceivedAnnouncements;
