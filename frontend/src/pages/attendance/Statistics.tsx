import { useState } from "react";
import Chip from "../../components/atoms/Chip";
import Pill from "../../components/atoms/Pill";
import BackLink from "../../components/molecules/BackLink";
import EmptyState from "../../components/molecules/EmptyState";
import SelectField from "../../components/molecules/form/SelectField";
import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { formatDay, getStats, periodStart } from "../../lib/attendance";
import type { MemberStats, Period } from "../../lib/attendance";
import ClubShell from "../search/ClubShell";

const PERIODS: { value: Period; label: string }[] = [
  { value: "month", label: "Ce mois" },
  { value: "season", label: "Cette saison" },
  { value: "all", label: "Tout" },
];

function MemberCard({ member, courseId }: { member: MemberStats; courseId: string }) {
  const counted = member.courses.filter((c) => !courseId || c.courseId === courseId);
  const present = counted.reduce((n, c) => n + c.present, 0);
  const total = counted.reduce((n, c) => n + c.total, 0);
  const absences = member.absences.filter((a) => !courseId || a.courseId === courseId);
  const rate = Math.round((present / total) * 100);
  const name = `${member.firstName} ${member.lastName}`;

  return (
    <li aria-label={name} className="flex flex-col gap-2 rounded-lg bg-surface-raised px-4 py-3 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="m-0 text-body-strong wrap-break-word">{name}</h2>
          <div className="flex flex-wrap gap-1.5">
            {member.isFighter && <Pill tone="red">Combattant</Pill>}
            {member.archived && <Pill tone="muted">Archivé</Pill>}
          </div>
        </div>
        <p className="m-0 flex-none font-display text-[28px] leading-7 font-extrabold">{rate} %</p>
      </div>
      <div aria-hidden="true" className="h-2 overflow-hidden rounded-pill bg-surface-sunken">
        <div className="h-full bg-success" style={{ width: `${rate}%` }} />
      </div>
      <p className="m-0 text-[14px] leading-5">
        <strong>{present}</strong> présence{present > 1 ? "s" : ""} · <strong>{total - present}</strong> absence
        {total - present > 1 ? "s" : ""} · {total} séance{total > 1 ? "s" : ""}
      </p>
      {member.lastSeen && !courseId && <p className="m-0 text-[13px] leading-4 text-ink-muted">Dernière venue : {formatDay(member.lastSeen)}</p>}
      {absences.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer content-center text-[14px] font-bold text-red-deep">Voir les absences</summary>
          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[14px] leading-5">
            {absences.map((a) => (
              <li key={`${a.courseId}-${a.date}-${a.reason}`}>
                {formatDay(a.date)} · {a.courseName}
                {a.reason && <span className="text-ink-muted"> : {a.reason}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

/** Assiduité par adhérent et par cours, sur la période choisie. */
function Statistics() {
  const [period, setPeriod] = useState<Period>("season");
  const [courseId, setCourseId] = useState("");
  const [fightersOnly, setFightersOnly] = useState(false);
  const stats = useAsync(() => getStats(periodStart(period)), period);

  const data = stats.status === "done" ? stats.data : null;
  const members = (data?.members ?? []).filter(
    (m) => (!fightersOnly || m.isFighter) && (!courseId || m.courses.some((c) => c.courseId === courseId)),
  );
  const courses = (data?.courses ?? []).filter((c) => !courseId || c.id === courseId);

  return (
    <ClubShell compactTop>
      <BackLink to="/presences">Présences</BackLink>
      <PageHeader title="Statistiques" subtitle="Taux de présence = présences sur séances dont l'appel est fait." />

      <div className="flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <Chip key={p.value} active={period === p.value} onClick={() => setPeriod(p.value)}>
            {p.label}
          </Chip>
        ))}
        <Chip active={fightersOnly} onClick={() => setFightersOnly((v) => !v)}>
          Combattants seulement
        </Chip>
      </div>

      {stats.status === "loading" && <StateMessage>Calcul des statistiques…</StateMessage>}
      {stats.status === "error" && <StateMessage alert>Impossible de charger les statistiques. Recharge la page.</StateMessage>}
      {data && data.courses.length === 0 && (
        <EmptyState title="Aucun appel sur cette période" illustration="calendar">
          Choisis une autre période, ou fais l'appel à ta prochaine séance.
        </EmptyState>
      )}
      {data && data.courses.length > 0 && (
        <>
          <SelectField label="Cours" value={courseId} onChange={(e) => setCourseId(e.target.value)} className="flex-none min-[900px]:max-w-100">
            <option value="">Tous les cours</option>
            {data.courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectField>
          <ul className="m-0 flex list-none flex-wrap gap-3 p-0">
            {courses.map((c) => (
              <li key={c.id} className="rounded-lg border-2 border-ink bg-tape-tint px-4 py-2">
                <p className="m-0 text-body-strong">{c.name}</p>
                <p className="m-0 text-[14px] leading-5">
                  {c.sessionCount} séance{c.sessionCount > 1 ? "s" : ""} · {c.rate} % de présence
                </p>
              </li>
            ))}
          </ul>
          {members.length === 0 ? (
            <StateMessage>Aucun adhérent ne correspond à ces filtres.</StateMessage>
          ) : (
            <ul className="m-0 grid list-none gap-3 p-0 min-[900px]:grid-cols-3 min-[900px]:items-start min-[900px]:gap-5">
              {members.map((m) => (
                <MemberCard key={m.id} member={m} courseId={courseId} />
              ))}
            </ul>
          )}
        </>
      )}
    </ClubShell>
  );
}

export default Statistics;
