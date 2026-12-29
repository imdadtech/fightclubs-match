import { useState } from "react";
import type { FormEvent } from "react";
import { useLocation } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import PresenceIntro from "../../components/molecules/attendance/PresenceIntro";
import BackLink from "../../components/molecules/BackLink";
import TextField from "../../components/molecules/form/TextField";
import Modal from "../../components/molecules/Modal";
import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { createCourse, deleteCourse, getUsage, listCourses, renameCourse } from "../../lib/attendance";
import type { Course } from "../../lib/attendance";
import ClubShell from "../search/ClubShell";
import { plural, t } from "../../i18n";
import { tx } from "../../i18n/rich";

/** « Présences » : les cours du club, l'appel, et l'accès aux adhérents et aux statistiques. */
function AttendanceHome() {
  const courses = useAsync(listCourses, "courses");
  const usage = useAsync(getUsage, "usage");
  const saved = (useLocation().state as { saved?: string } | null)?.saved;
  // `course` nul : création ; `undefined` : modale fermée.
  const [editing, setEditing] = useState<Course | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [deleting, setDeleting] = useState<Course | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const open = (course: Course | null) => {
    setName(course?.name ?? "");
    setError(undefined);
    setEditing(course);
  };
  const run = async (action: () => Promise<unknown>, done: () => void) => {
    setBusy(true);
    setError(undefined);
    try {
      await action();
      done();
      courses.reload();
    } catch {
      setError(t("L'enregistrement a échoué. Réessaie dans un instant."));
    }
    setBusy(false);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError(t("Donne un nom au cours."));
    void run(
      () => (editing ? renameCourse(editing.id, name) : createCourse(name)),
      () => setEditing(undefined),
    );
  };

  const list = courses.status === "done" ? courses.data : [];
  const neverCalled = courses.status === "done" && usage.status === "done" && !usage.data.used;
  const hasMembers = list.some((c) => c.memberCount > 0);
  const ready = list.filter((c) => c.memberCount > 0);

  const nextStep =
    list.length === 0 ? (
      <Button size="lg" className="px-8" onClick={() => open(null)}>
        {t("Créer un cours")}
      </Button>
    ) : !hasMembers ? (
      <ButtonLink to="/presences/adherents" size="lg" className="px-8">
        {t("Ajouter des adhérents")}
      </ButtonLink>
    ) : ready.length === 1 ? (
      <ButtonLink to={`/presences/appel/${ready[0].id}`} size="lg" className="px-8">
        {t("Faire l'appel")}
      </ButtonLink>
    ) : undefined;

  return (
    <ClubShell compactTop>
      <div className="min-[900px]:hidden">
        <BackLink to="/profil">{t("Profil")}</BackLink>
      </div>
      <PageHeader title={t("Présences")} subtitle={t("Fais l'appel à chaque séance et suis l'assiduité de tes adhérents.")} />

      {saved && <StateMessage>{saved}</StateMessage>}
      {courses.status === "loading" && <StateMessage>{t("Chargement de tes cours…")}</StateMessage>}
      {courses.status === "error" && <StateMessage alert>{t("Impossible de charger tes cours. Recharge la page.")}</StateMessage>}
      {neverCalled && <PresenceIntro action={nextStep} />}

      {courses.status === "done" && usage.status !== "loading" && (
        <div className="flex flex-wrap gap-3">
          <ButtonLink to="/presences/adherents" variant="secondary" size="sm">
            {t("Gérer les adhérents")}
          </ButtonLink>
          {!neverCalled && (
            <ButtonLink to="/presences/statistiques" variant="secondary" size="sm">
              {t("Voir les statistiques")}
            </ButtonLink>
          )}
        </div>
      )}

      {list.length > 0 && (
        <ul className="m-0 grid list-none gap-3.5 p-0 min-[900px]:grid-cols-3 min-[900px]:gap-5">
          {list.map((course) => (
            <li key={course.id} aria-label={course.name} className="flex flex-col gap-3 rounded-lg bg-surface-raised p-4 shadow-soft">
              <div>
                <h2 className="m-0 font-display text-[20px] leading-6 font-extrabold wrap-break-word">{course.name}</h2>
                <p className="m-0 text-[14px] leading-5 text-ink-muted">
                  {plural(course.memberCount, "{n} adhérent", "{n} adhérents")} · {plural(course.sessionCount, "{n} séance", "{n} séances")}
                </p>
              </div>
              {course.memberCount > 0 ? (
                // Pendant la première visite, le bouton principal est celui de la présentation.
                !(neverCalled && ready.length === 1) && (
                  <ButtonLink to={`/presences/appel/${course.id}`} variant="secondary" size="sm" className="self-start">
                    {t("Faire l'appel")}
                  </ButtonLink>
                )
              ) : (
                <p className="m-0 text-[14px] leading-5">{t("Inscris des adhérents à ce cours pour faire l'appel.")}</p>
              )}
              <div className="flex gap-4">
                <Button variant="subtle" className="min-h-11" onClick={() => open(course)}>
                  {t("Renommer")}
                </Button>
                <Button
                  variant="subtle"
                  className="min-h-11"
                  onClick={() => {
                    setError(undefined);
                    setDeleting(course);
                  }}
                >
                  {t("Supprimer")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {list.length > 0 && (
        <Button variant="secondary" size="sm" className="self-start" onClick={() => open(null)}>
          {t("Ajouter un cours")}
        </Button>
      )}

      <Modal
        open={editing !== undefined}
        onClose={() => setEditing(undefined)}
        title={editing ? t("Renommer le cours") : t("Nouveau cours")}
        footer={
          <>
            <Button variant="subtle" onClick={() => setEditing(undefined)}>
              {t("Annuler")}
            </Button>
            <Button type="submit" form="course-form" disabled={busy}>
              {t("Enregistrer")}
            </Button>
          </>
        }
      >
        <form id="course-form" onSubmit={submit} noValidate>
          <TextField
            label={t("Nom du cours")}
            placeholder={t("Adultes, boxe anglaise")}
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={error}
          />
        </form>
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t("Supprimer ce cours ?")}
        footer={
          <>
            <Button variant="subtle" onClick={() => setDeleting(null)}>
              {t("Annuler")}
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => deleting && void run(() => deleteCourse(deleting.id), () => setDeleting(null))}
            >
              {t("Supprimer")}
            </Button>
          </>
        }
      >
        <p className="m-0 text-[15px] leading-5.5">
          {tx("{name} disparaît de la liste. Les séances déjà notées restent dans les statistiques.", { name: <strong>{deleting?.name}</strong> })}
        </p>
        {error && <StateMessage alert>{error}</StateMessage>}
      </Modal>
    </ClubShell>
  );
}

export default AttendanceHome;
