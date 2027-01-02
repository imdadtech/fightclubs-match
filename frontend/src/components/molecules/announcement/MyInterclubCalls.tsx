import { useState } from "react";
import { Link } from "react-router-dom";
import { useAsync } from "../../../hooks/useAsync";
import type { AsyncState } from "../../../hooks/useAsync";
import { formatDay } from "../../../lib/announcements";
import { disciplineLabel, formatWeight } from "../../../lib/fighters";
import { listInterclubs } from "../../../lib/interclub";
import { acceptCallResponse, closeCall, declineCallResponse } from "../../../lib/interclubCalls";
import type { MyCall } from "../../../lib/interclubCalls";
import Button from "../../atoms/Buttons";
import Pill from "../../atoms/Pill";
import { PracticePill } from "../attendance/PracticeFilter";
import SelectField from "../form/SelectField";
import Modal from "../Modal";
import StateMessage from "../StateMessage";
import ClubContacts from "./ClubContacts";
import { plural, t } from "../../../i18n";

type Response = MyCall["responses"][number];

/** Acceptation d'un club : on peut l'ajouter tout de suite aux participants d'un de mes interclubs. */
function AcceptModal({ call, response, onClose, onDone }: { call: MyCall; response: Response; onClose: () => void; onDone: () => void }) {
  const interclubs = useAsync(listInterclubs, "interclubs");
  const [choice, setChoice] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const options = interclubs.status === "done" ? interclubs.data : [];
  // Par défaut, l'interclub du même jour que l'annonce.
  const selected = choice ?? options.find((i) => i.date.slice(0, 10) === call.date)?.id ?? "";

  const accept = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await acceptCallResponse(call.id, response.id, selected || null);
      onDone();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t("Accepter {name}", { name: response.club.name })}
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={onClose}>
            {t("Pas maintenant")}
          </Button>
          <Button size="sm" disabled={busy} onClick={() => void accept()}>
            {t("Accepter ce club")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="m-0 text-[15px] leading-5.5">{t("Vos coordonnées sont échangées. Tu peux aussi l'ajouter à un de tes interclubs, avec les boxeurs qu'il a choisis.")}</p>
        <SelectField label={t("Ajouter à un interclub")} value={selected} onChange={(e) => setChoice(e.target.value)}>
          <option value="">{t("Ne pas l'ajouter")}</option>
          {options.map((i) => (
            <option key={i.id} value={i.id}>
              {`${i.name} · ${formatDay(i.date, true)}`}
            </option>
          ))}
        </SelectField>
        <Link to="/interclubs/nouveau" className="self-start text-[14px] font-bold text-red-deep underline">
          {t("Créer un interclub")}
        </Link>
        {failed && (
          <p role="alert" className="m-0 text-[14px] font-bold text-red-deep">
            {t("Ta réponse n'a pas pu être enregistrée. Recharge la page et réessaie.")}
          </p>
        )}
      </div>
    </Modal>
  );
}

/** Mes annonces d'interclub et les clubs qui veulent participer. Rien n'est affiché tant qu'il n'y en a pas. */
function MyInterclubCalls({ state: calls, items, onChange }: { state: AsyncState<MyCall[]>; items: MyCall[]; onChange: () => void }) {
  const [accepting, setAccepting] = useState<{ call: MyCall; response: Response }>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (calls.status === "error") return <StateMessage alert>{t("Impossible de charger les annonces d'interclub. Recharge la page.")}</StateMessage>;
  if (items.length === 0) return null;

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setFailed(false);
    try {
      await action();
      onChange();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-3">
      <h2 className="m-0 font-display text-[20px] leading-6 font-extrabold">{t("Annonces d'interclub")}</h2>
      {failed && <StateMessage alert>{t("Ta réponse n'a pas pu être enregistrée. Recharge la page et réessaie.")}</StateMessage>}
      {items.map((call) => (
        <article key={call.id} className="flex flex-col gap-2.5 rounded-lg bg-surface-raised p-3.5 shadow-soft min-[900px]:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="font-display text-[17px] leading-5.5 font-extrabold">
                {t("Interclub du {date}", { date: formatDay(call.date, true) })}
              </div>
              <div className="text-[13px] leading-4.5 text-ink-muted">
                {call.place} · {call.disciplines.map(disciplineLabel).join(", ")} · {plural(call.sentTo, "envoyée à {n} club", "envoyée à {n} clubs")}
              </div>
            </div>
            {call.status === "ACTIVE" && (
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(() => closeCall(call.id))}>
                {t("Clôturer")}
              </Button>
            )}
          </div>
          {call.responses.length === 0 && <p className="m-0 text-[14px] text-ink-muted">{t("Aucune réponse")}</p>}
          {call.responses.map((r) => (
            <div key={r.id} className="flex flex-col gap-2 border-t border-line pt-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-[15px]">
                  {r.club.name} <span className="font-medium text-ink-muted">· {r.club.city}</span>
                </strong>
                {r.status === "PENDING" ? (
                  <span className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" flat disabled={busy} onClick={() => setAccepting({ call, response: r })}>
                      {t("Accepter")}
                    </Button>
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(() => declineCallResponse(call.id, r.id))}>
                      {t("Décliner")}
                    </Button>
                  </span>
                ) : (
                  <Pill tone={r.status === "ACCEPTED" ? "success" : "muted"}>{r.status === "ACCEPTED" ? t("Acceptée") : t("Déclinée")}</Pill>
                )}
              </div>
              {r.boxers.length > 0 && (
                <details className="text-[14px]">
                  <summary className="cursor-pointer font-semibold">{plural(r.boxers.length, "{n} boxeur proposé", "{n} boxeurs proposés")}</summary>
                  <ul className="mt-2 mb-0 flex list-none flex-col gap-1.5 p-0">
                    {r.boxers.map((b, i) => (
                      <li key={i} className="flex items-center justify-between gap-2">
                        <span>
                          {b.firstName} {b.lastName} <span className="text-ink-muted">· {formatWeight(b.weightKg)}</span>
                        </span>
                        <PracticePill competitor={b.competitor} />
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {r.contact && <ClubContacts name={r.club.name} contact={r.contact} />}
            </div>
          ))}
        </article>
      ))}
      {accepting && (
        <AcceptModal
          {...accepting}
          onClose={() => setAccepting(undefined)}
          onDone={() => {
            setAccepting(undefined);
            onChange();
          }}
        />
      )}
    </section>
  );
}

export default MyInterclubCalls;
