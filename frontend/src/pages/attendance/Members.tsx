import { useState } from "react";
import type { FormEvent } from "react";
import Button from "../../components/atoms/Buttons";
import Chip from "../../components/atoms/Chip";
import PracticeFilter, { PracticePill } from "../../components/molecules/attendance/PracticeFilter";
import BackLink from "../../components/molecules/BackLink";
import EmptyState from "../../components/molecules/EmptyState";
import SelectField from "../../components/molecules/form/SelectField";
import TextField from "../../components/molecules/form/TextField";
import Modal from "../../components/molecules/Modal";
import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import {
  archiveMember,
  createMember,
  importFighters,
  listCourses,
  listImportableFighters,
  listMembers,
  matchesPractice,
  updateMember,
} from "../../lib/attendance";
import type { Course, ImportableFighter, Member, MemberInput, Practice } from "../../lib/attendance";
import ClubShell from "../search/ClubShell";
import { t } from "../../i18n";

const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`;
const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

const load = async () => {
  const [members, courses, fighters] = await Promise.all([listMembers(), listCourses(), listImportableFighters()]);
  return { members, courses, fighters };
};

function CourseChips({ courses, value, onChange }: { courses: Course[]; value: string[]; onChange: (ids: string[]) => void }) {
  if (courses.length === 0) return <p className="m-0 text-[14px] leading-5">{t("Crée un cours dans « Présences » pour y inscrire tes adhérents.")}</p>;
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-1.5 p-0 text-[13px] font-bold">{t("Cours suivis")}</legend>
      <div className="flex flex-wrap gap-2">
        {courses.map((c) => (
          <Chip key={c.id} active={value.includes(c.id)} onClick={() => onChange(toggle(value, c.id))}>
            {c.name}
          </Chip>
        ))}
      </div>
    </fieldset>
  );
}

/** Ajout ou modification d'un adhérent, avec le lien facultatif vers sa fiche combattant. */
function MemberModal({
  member,
  courses,
  fighters,
  onClose,
  onSaved,
}: {
  member: Member | null;
  courses: Course[];
  fighters: ImportableFighter[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [input, setInput] = useState<MemberInput>({
    firstName: member?.firstName ?? "",
    lastName: member?.lastName ?? "",
    // Un seul cours : un nouvel adhérent y est inscrit d'office.
    courseIds: member?.courseIds ?? (courses.length === 1 ? [courses[0].id] : []),
    fighterId: member?.fighterId ?? null,
  });
  const [weight, setWeight] = useState(member?.weightKg ? String(member.weightKg).replace(".", ",") : "");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const linked = fighters.find((f) => f.id === input.fighterId);
  // Fiches proposées : les libres, plus celle déjà reliée à cet adhérent.
  const options = member?.fighterId ? [{ ...member, id: member.fighterId }, ...fighters] : fighters;
  const sameName = input.fighterId
    ? undefined
    : fighters.find((f) => fullName(f).toLowerCase() === fullName(input).trim().toLowerCase());

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(undefined);
    try {
      await action();
      onSaved();
    } catch {
      setError(t("L'enregistrement a échoué. Réessaie dans un instant."));
      setBusy(false);
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.firstName.trim() || !input.lastName.trim()) return setError(t("Indique le prénom et le nom."));
    // Le champ n'existe que pour un loisir.
    const kg = weight.trim() ? Number(weight.trim().replace(",", ".")) : null;
    if (!input.fighterId && kg !== null && !(kg > 0 && kg <= 200)) return setError(t("Indique un poids en kg (ex. 71 ou 63,5)."));
    const data = input.fighterId ? input : { ...input, weightKg: kg };
    void run(() => (member ? updateMember(member.id, data) : createMember(data)));
  };
  const link = (fighterId: string) => {
    const fighter = fighters.find((f) => f.id === fighterId);
    setInput((i) => ({
      ...i,
      fighterId: fighterId || null,
      ...(fighter && { firstName: fighter.firstName, lastName: fighter.lastName }),
    }));
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={member ? t("Modifier l'adhérent") : t("Nouvel adhérent")}
      footer={
        <>
          {member && (
            <Button variant="subtle" className="mr-auto" disabled={busy} onClick={() => void run(() => archiveMember(member.id, !member.archived))}>
              {member.archived ? t("Réactiver") : t("Archiver")}
            </Button>
          )}
          <Button variant="subtle" onClick={onClose}>
            {t("Annuler")}
          </Button>
          <Button type="submit" form="member-form" disabled={busy}>
            {t("Enregistrer")}
          </Button>
        </>
      }
    >
      <form id="member-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
        <TextField label={t("Prénom")} maxLength={60} disabled={!!input.fighterId} value={input.firstName} onChange={(e) => setInput({ ...input, firstName: e.target.value })} />
        <TextField label={t("Nom")} maxLength={60} disabled={!!input.fighterId} value={input.lastName} onChange={(e) => setInput({ ...input, lastName: e.target.value })} />
        {sameName && (
          <div className="flex flex-wrap items-center gap-2 rounded-md bg-tape-tint px-3 py-2">
            <p className="m-0 text-[14px] leading-5">{t("Un combattant porte ce nom.")}</p>
            <Button variant="subtle" onClick={() => link(sameName.id)}>
              {t("Relier sa fiche")}
            </Button>
          </div>
        )}
        {options.length > 0 && (
          <SelectField label={t("Fiche combattant (facultatif)")} value={input.fighterId ?? ""} onChange={(e) => link(e.target.value)}>
            <option value="">{t("Aucune : loisir")}</option>
            {options.map((f) => (
              <option key={f.id} value={f.id}>
                {fullName(f)}
              </option>
            ))}
          </SelectField>
        )}
        {(linked || input.fighterId) && <p className="m-0 text-[13px] leading-4 text-ink-muted">{t("Le nom vient de la fiche combattant.")}</p>}
        {!input.fighterId && (
          <TextField
            label={
              <>
                {t("Poids (kg)")} <span className="font-medium text-ink-muted">{t("(facultatif)")}</span>
              </>
            }
            inputMode="decimal"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        )}
        <CourseChips courses={courses} value={input.courseIds} onChange={(courseIds) => setInput({ ...input, courseIds })} />
        {error && <StateMessage alert>{error}</StateMessage>}
      </form>
    </Modal>
  );
}

/** Choix des combattants à compter parmi les adhérents (tous cochés au départ). */
function ImportModal({
  courses,
  fighters,
  onClose,
  onSaved,
}: {
  courses: Course[];
  fighters: ImportableFighter[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [selected, setSelected] = useState(() => fighters.map((f) => f.id));
  const [courseIds, setCourseIds] = useState(courses.length === 1 ? [courses[0].id] : []);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await importFighters(selected, courseIds);
      onSaved();
    } catch {
      setError(t("L'ajout a échoué. Réessaie dans un instant."));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t("Ajouter mes combattants")}
      footer={
        <>
          <Button variant="subtle" onClick={onClose}>
            {t("Annuler")}
          </Button>
          <Button disabled={busy || selected.length === 0} onClick={() => void submit()}>
            {t("Ajouter")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="m-0 text-[15px] leading-5.5">{t("Décoche ceux qui ne s'entraînent pas au club.")}</p>
        <div className="flex flex-col">
          {fighters.map((f) => (
            <label key={f.id} className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] font-semibold">
              <input type="checkbox" className="size-5 accent-ink" checked={selected.includes(f.id)} onChange={() => setSelected(toggle(selected, f.id))} />
              {fullName(f)}
            </label>
          ))}
        </div>
        <CourseChips courses={courses} value={courseIds} onChange={setCourseIds} />
        {error && <StateMessage alert>{error}</StateMessage>}
      </div>
    </Modal>
  );
}

/** Les adhérents du club : ajout, modification, inscription aux cours et archivage. */
function Members() {
  const data = useAsync(load, "members");
  const [editing, setEditing] = useState<Member | null | undefined>(undefined);
  const [importing, setImporting] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [practice, setPractice] = useState<Practice>("all");

  const close = () => {
    setEditing(undefined);
    setImporting(false);
  };
  const saved = () => {
    close();
    data.reload();
  };

  const { members, courses, fighters } = data.status === "done" ? data.data : { members: [], courses: [], fighters: [] };
  const listed = members.filter((m) => m.archived === showArchived);
  const visible = listed.filter((m) => matchesPractice(m.fighterId !== null, practice));
  const archivedCount = members.filter((m) => m.archived).length;
  const courseNames = (ids: string[]) => courses.filter((c) => ids.includes(c.id)).map((c) => c.name).join(", ");

  return (
    <ClubShell compactTop>
      <BackLink to="/presences">{t("Présences")}</BackLink>
      <PageHeader title={t("Adhérents")} subtitle={t("Visibles uniquement par ton club, sauf ceux que tu inscris à un interclub.")} />

      {data.status === "loading" && <StateMessage>{t("Chargement de tes adhérents…")}</StateMessage>}
      {data.status === "error" && <StateMessage alert>{t("Impossible de charger tes adhérents. Recharge la page.")}</StateMessage>}
      {data.status === "done" && (
        <>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setEditing(null)}>{t("Ajouter un adhérent")}</Button>
            {fighters.length > 0 && (
              <Button variant="secondary" onClick={() => setImporting(true)}>
                {t("Ajouter mes combattants")} ({fighters.length})
              </Button>
            )}
          </div>
          {archivedCount > 0 && (
            <div className="flex gap-2">
              <Chip active={!showArchived} onClick={() => setShowArchived(false)}>
                {t("Actifs")}
              </Chip>
              <Chip active={showArchived} onClick={() => setShowArchived(true)}>
                {t("Archivés")} ({archivedCount})
              </Chip>
            </div>
          )}
          {listed.length > 0 && <PracticeFilter competitors={listed.map((m) => m.fighterId !== null)} value={practice} onChange={setPractice} />}
          {listed.length > 0 && visible.length === 0 && <StateMessage>{t("Aucun adhérent ne correspond à ces filtres.")}</StateMessage>}
          {members.length === 0 && (
            <EmptyState title={t("Aucun adhérent")}>{t("Ajoute les personnes qui s'entraînent au club, puis inscris-les à un cours.")}</EmptyState>
          )}
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {visible.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => setEditing(m)}
                  className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-lg bg-surface-raised px-4 py-2.5 text-left font-sans text-ink shadow-soft focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
                >
                  <span className="min-w-0">
                    <span className="block text-body-strong wrap-break-word">{fullName(m)}</span>
                    <span className="block text-[13px] leading-4 text-ink-muted">{courseNames(m.courseIds) || t("Aucun cours")}</span>
                  </span>
                  <PracticePill competitor={m.fighterId !== null} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {editing !== undefined && <MemberModal member={editing} courses={courses} fighters={fighters} onClose={close} onSaved={saved} />}
      {importing && <ImportModal courses={courses} fighters={fighters} onClose={close} onSaved={saved} />}
    </ClubShell>
  );
}

export default Members;
