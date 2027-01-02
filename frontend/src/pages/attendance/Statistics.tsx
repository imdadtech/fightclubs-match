import { useState } from "react";
import Chip from "../../components/atoms/Chip";
import Pill from "../../components/atoms/Pill";
import PracticeFilter, { PracticePill } from "../../components/molecules/attendance/PracticeFilter";
import BackLink from "../../components/molecules/BackLink";
import EmptyState from "../../components/molecules/EmptyState";
import SelectField from "../../components/molecules/form/SelectField";
import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { formatDay, getStats, matchesPractice, periodStart } from "../../lib/attendance";
import type { MemberStats, Period, Practice } from "../../lib/attendance";
import ClubShell from "../search/ClubShell";
import { plural, t } from "../../i18n";

const PERIODS: { value: Period; label: string }[] = [
  { value: "month", label: t("Ce mois") },
  { value: "season", label: t("Cette saison") },
  { value: "all", label: t("Tout") },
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
            <PracticePill competitor={member.isFighter} />
            {member.archived && <Pill tone="muted">{t("Archivé")}</Pill>}
          </div>
        </div>
        <p className="m-0 flex-none font-display text-[28px] leading-7 font-extrabold">{rate} %</p>
      </div>
      <div aria-hidden="true" className="h-2 overflow-hidden rounded-pill bg-surface-sunken">
        <div className="h-full bg-success" style={{ width: `${rate}%` }} />
      </div>
      <p className="m-0 text-[14px] leading-5">
        <strong>{plural(present, "{n} présence", "{n} présences")}</strong> · <strong>{plural(total - present, "{n} absence", "{n} absences")}</strong> ·{" "}
        {plural(total, "{n} séance", "{n} séances")}
      </p>
      {member.lastSeen && !courseId && <p className="m-0 text-[13px] leading-4 text-ink-muted">{t("Dernière venue : {date}", { date: formatDay(member.lastSeen) })}</p>}
      {absences.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer content-center text-[14px] font-bold text-red-deep">{t("Voir les absences")}</summary>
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
  const [practice, setPractice] = useState<Practice>("all");
  const stats = useAsync(() => getStats(periodStart(period)), period);

  const data = stats.status === "done" ? stats.data : null;
  const inCourse = (data?.members ?? []).filter((m) => !courseId || m.courses.some((c) => c.courseId === courseId));
  const members = inCourse.filter((m) => matchesPractice(m.isFighter, practice));
  const courses = (data?.courses ?? []).filter((c) => !courseId || c.id === courseId);

  return (
    <ClubShell compactTop>
      <BackLink to="/presences">{t("Présences")}</BackLink>
      <PageHeader title={t("Statistiques")} subtitle={t("Taux de présence = présences sur séances dont l'appel est fait.")} />

      <div className="flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <Chip key={p.value} active={period === p.value} onClick={() => setPeriod(p.value)}>
            {p.label}
          </Chip>
        ))}
      </div>

      {stats.status === "loading" && <StateMessage>{t("Calcul des statistiques…")}</StateMessage>}
      {stats.status === "error" && <StateMessage alert>{t("Impossible de charger les statistiques. Recharge la page.")}</StateMessage>}
      {data && data.courses.length === 0 && (
        <EmptyState title={t("Aucun appel sur cette période")} illustration="calendar">
          {t("Choisis une autre période, ou fais l'appel à ta prochaine séance.")}
        </EmptyState>
      )}
      {data && data.courses.length > 0 && (
        <>
          <SelectField label={t("Cours")} value={courseId} onChange={(e) => setCourseId(e.target.value)} className="flex-none min-[900px]:max-w-100">
            <option value="">{t("Tous les cours")}</option>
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
                  {plural(c.sessionCount, "{n} séance", "{n} séances")} · {t("{rate} % de présence", { rate: c.rate ?? 0 })}
                </p>
              </li>
            ))}
          </ul>
          <PracticeFilter competitors={inCourse.map((m) => m.isFighter)} value={practice} onChange={setPractice} />
          {members.length === 0 ? (
            <StateMessage>{t("Aucun adhérent ne correspond à ces filtres.")}</StateMessage>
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
