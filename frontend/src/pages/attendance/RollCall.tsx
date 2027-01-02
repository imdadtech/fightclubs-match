import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Button from "../../components/atoms/Buttons";
import { PracticePill } from "../../components/molecules/attendance/PracticeFilter";
import BackLink from "../../components/molecules/BackLink";
import TextField from "../../components/molecules/form/TextField";
import Modal from "../../components/molecules/Modal";
import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { deleteSession, formatDay, getSheet, listSessions, saveSheet, today } from "../../lib/attendance";
import type { Sheet, SheetEntry } from "../../lib/attendance";
import ClubShell from "../search/ClubShell";
import { plural, t } from "../../i18n";

const fullName = (e: SheetEntry) => `${e.firstName} ${e.lastName}`;

/** La liste d'appel d'une séance : tout le monde est présent, le coach touche les absents. */
function Roster({ sheet, onSave, saving }: { sheet: Sheet; onSave: (entries: SheetEntry[]) => void; saving: boolean }) {
  const [entries, setEntries] = useState(sheet.entries);
  const update = (id: string, change: Partial<SheetEntry>) =>
    setEntries((es) => es.map((e) => (e.memberId === id ? { ...e, ...change } : e)));
  const called = entries.filter((e) => e.recorded);
  const newcomers = entries.filter((e) => !e.recorded);
  const present = called.filter((e) => e.present).length;

  if (entries.length === 0) return <StateMessage>{t("Aucun adhérent inscrit à ce cours. Inscris-les depuis « Adhérents ».")}</StateMessage>;

  return (
    <>
      <p role="status" className="m-0 text-body-strong">
        {plural(present, "{n} présent", "{n} présents")} · {plural(called.length - present, "{n} absent", "{n} absents")}
      </p>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {called.map((e) => (
          <li key={e.memberId} className={`flex flex-col gap-2 rounded-lg p-2 shadow-soft ${e.present ? "bg-surface-raised" : "bg-red-tint"}`}>
            <button
              type="button"
              aria-pressed={!e.present}
              aria-label={e.present ? t("{name} : présent", { name: fullName(e) }) : t("{name} : absent", { name: fullName(e) })}
              onClick={() => update(e.memberId, { present: !e.present })}
              className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-md bg-transparent px-2 text-left font-sans text-ink focus-visible:outline-3 focus-visible:outline-ink"
            >
              <span className="flex min-w-0 flex-wrap items-center gap-2 text-body-strong">
                {fullName(e)}
                <PracticePill competitor={e.isFighter} />
              </span>
              <span
                className={`flex-none rounded-pill border-2 border-ink px-3 py-1 text-[14px] font-bold ${
                  e.present ? "bg-success text-on-success" : "bg-surface-raised text-red-deep"
                }`}
              >
                {e.present ? t("✓ Présent") : "✕ Absent"}
              </span>
            </button>
            {!e.present && (
              <TextField
                label={t("Motif d'absence de {e} (facultatif)", { e: fullName(e) })}
                placeholder={t("Ex. travail, vacances")}
                maxLength={200}
                value={e.absenceReason}
                onChange={(ev) => update(e.memberId, { absenceReason: ev.target.value })}
                className="px-2 pb-1"
              />
            )}
          </li>
        ))}
      </ul>
      {entries.some((e) => !e.present) && (
        <p className="m-0 text-[13px] leading-4 text-ink-muted">{t("Motif visible par ton club seulement. N'y note pas de détails médicaux.")}</p>
      )}
      {newcomers.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="m-0 text-[14px] leading-5 text-ink-muted">{t("Inscrits depuis cet appel :")}</p>
          {newcomers.map((e) => (
            <Button key={e.memberId} variant="subtle" className="min-h-11 self-start" onClick={() => update(e.memberId, { recorded: true })}>
              {t("Ajouter {name}", { name: fullName(e) })}
            </Button>
          ))}
        </div>
      )}
      <Button size="lg" className="w-full flex-none min-[900px]:w-auto min-[900px]:self-start min-[900px]:px-8" disabled={saving || called.length === 0} onClick={() => onSave(called)}>
        {saving ? t("Enregistrement…") : sheet.sessionId ? t("Corriger l'appel") : t("Valider l'appel")}
      </Button>
    </>
  );
}

/** Appel d'une séance d'un cours, et correction des appels passés. */
function RollCall() {
  const { courseId = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const date = params.get("date") || today();
  const startTime = params.get("heure") ?? "";
  const navigate = useNavigate();
  const key = `${courseId}|${date}|${startTime}`;
  // La clé accompagne la réponse : la liste ne s'affiche jamais avec les données d'une autre séance.
  const sheet = useAsync(async () => ({ key, ...(await getSheet(courseId, date, startTime)) }), key);
  const sessions = useAsync(() => listSessions(courseId), courseId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [removing, setRemoving] = useState(false);

  const show = (next: { date: string; heure: string }) => {
    setError(undefined);
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v)), { replace: true });
  };

  const current = sheet.status === "done" && sheet.data.key === key ? sheet.data : null;

  const save = async (entries: SheetEntry[]) => {
    setSaving(true);
    setError(undefined);
    try {
      await saveSheet(courseId, date, startTime, entries);
      navigate("/presences", { state: { saved: t("Appel du {date} enregistré.", { date: formatDay(date) }) } });
    } catch {
      setError(t("L'appel n'a pas été enregistré. Réessaie dans un instant."));
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!current?.sessionId) return;
    try {
      await deleteSession(current.sessionId);
      navigate("/presences", { state: { saved: t("Appel du {date} supprimé.", { date: formatDay(date) }) } });
    } catch {
      setRemoving(false);
      setError(t("La suppression a échoué. Réessaie dans un instant."));
    }
  };

  return (
    <ClubShell compactTop>
      <BackLink to="/presences">{t("Présences")}</BackLink>
      <PageHeader title={t("Faire l'appel")} subtitle={current?.courseName} />

      <div className="flex flex-wrap gap-3">
        <TextField label={t("Date")} type="date" max={today()} value={date} onChange={(e) => show({ date: e.target.value, heure: startTime })} />
        <TextField label={t("Heure (facultatif)")} type="time" value={startTime} onChange={(e) => show({ date, heure: e.target.value })} />
      </div>

      {sheet.status === "error" ? (
        <StateMessage alert>{t("Impossible de charger la liste d'appel. Recharge la page.")}</StateMessage>
      ) : !current ? (
        <StateMessage>{t("Chargement de la liste…")}</StateMessage>
      ) : (
        <>
          {current.sessionId && <StateMessage>{t("L'appel de cette séance est déjà fait : tu peux le corriger.")}</StateMessage>}
          <Roster key={key} sheet={current} saving={saving} onSave={(entries) => void save(entries)} />
          {current.sessionId && (
            <Button variant="subtle" className="min-h-11 flex-none self-start" onClick={() => setRemoving(true)}>
              {t("Supprimer cet appel")}
            </Button>
          )}
        </>
      )}
      {error && <StateMessage alert>{error}</StateMessage>}

      {sessions.status === "done" && sessions.data.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="m-0 font-display text-[20px] leading-6 font-extrabold">{t("Derniers appels")}</h2>
          {sessions.data.map((s) => (
            <Button key={s.id} variant="subtle" className="min-h-11 self-start" onClick={() => show({ date: s.date, heure: s.startTime })}>
              {formatDay(s.date)} {s.startTime} · {t("{present}/{total} présents", { present: s.present, total: s.total })}
            </Button>
          ))}
        </section>
      )}

      <Modal
        open={removing}
        onClose={() => setRemoving(false)}
        title={t("Supprimer cet appel ?")}
        footer={
          <>
            <Button variant="subtle" onClick={() => setRemoving(false)}>
              {t("Annuler")}
            </Button>
            <Button variant="secondary" onClick={() => void remove()}>
              {t("Supprimer")}
            </Button>
          </>
        }
      >
        <p className="m-0 text-[15px] leading-5.5">{t("La séance ne comptera plus dans les statistiques.")}</p>
      </Modal>
    </ClubShell>
  );
}

export default RollCall;
