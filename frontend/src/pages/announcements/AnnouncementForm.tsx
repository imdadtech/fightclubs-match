import { useId, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import SelectField from "../../components/molecules/form/SelectField";
import PlaceField from "../../components/molecules/form/PlaceField";
import TextField from "../../components/molecules/form/TextField";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import {
  createAnnouncement,
  getAnnouncement,
  getReach,
  isUrgentDate,
  reachQuery,
  updateAnnouncement,
} from "../../lib/announcements";
import type { Announcement, AnnouncementInput, AnnouncementKind } from "../../lib/announcements";
import {
  DISCIPLINES,
  WEIGHT_CLASSES_KG,
  disciplineLabel,
  fighterName,
  formatWeight,
  formatWeights,
  placeOf,
  practicedDisciplines,
} from "../../lib/fighters";
import type { Discipline, Fighter } from "../../lib/fighters";
import ClubShell from "../search/ClubShell";
import { useSearch } from "../search/useSearch";

const FORM_ID = "announcement-form";
/** Valeur de « Aucun combattant précis » : l'annonce cherche un combattant sans en représenter un du club. */
const NO_FIGHTER = "";

interface FormState {
  /** Vide : annonce sans combattant du club (type OFFER) ; sinon l'annonce cherche un adversaire pour lui (SEEK). */
  fighterId: string;
  discipline: Discipline;
  weightClassKg: number;
  fightDate: string;
  place: string;
  minFights: string;
  maxFights: string;
  minWins: string;
  maxLosses: string;
  purse: string;
  message: string;
}

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};
const toNumber = (v: string) => (v.trim() === "" ? null : Number(v));
const toText = (n: number | null) => (n === null ? "" : String(n));

/** Discipline et catégorie par défaut pour un combattant (sa discipline principale, sa première catégorie). */
const defaultsFor = (f: Fighter) => ({ fighterId: f.id, discipline: f.discipline, weightClassKg: f.weightClassesKg[0] ?? WEIGHT_CLASSES_KG[4] });

function initialState(fighters: Fighter[], existing?: Announcement): FormState {
  if (existing) {
    return {
      fighterId: existing.kind === "SEEK" ? (existing.fighter?.id ?? fighters[0]?.id ?? NO_FIGHTER) : NO_FIGHTER,
      discipline: existing.discipline,
      weightClassKg: existing.weightClassKg,
      fightDate: existing.fightDate,
      place: existing.place,
      minFights: toText(existing.minFights),
      maxFights: toText(existing.maxFights),
      minWins: toText(existing.minWins),
      maxLosses: toText(existing.maxLosses),
      purse: existing.purse ?? "",
      message: existing.message,
    };
  }
  const first = fighters[0];
  return {
    ...(first ? defaultsFor(first) : { fighterId: NO_FIGHTER, discipline: "BOXE_ANGLAISE" as Discipline, weightClassKg: WEIGHT_CLASSES_KG[4] }),
    fightDate: "",
    place: first ? placeOf(first.club) : "",
    minFights: "",
    maxFights: "",
    minWins: "",
    maxLosses: "",
    purse: "",
    message: "",
  };
}

function TextArea({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} value={value} maxLength={1000} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

const row = "flex gap-2.5 min-[900px]:gap-4";

/** Bandeau jaune : la date est dans moins de 3 semaines. */
function UrgentBanner({ desktop }: { desktop?: boolean }) {
  return (
    <div
      role="status"
      className={
        desktop
          ? "rounded-md border-l-6 border-tape bg-tape-tint px-3.5 py-3 text-[13px] leading-4.5 font-semibold"
          : "flex items-center gap-2.5 rounded-md border-l-6 border-tape bg-tape-tint px-3 py-2.5 text-[13px] leading-4.5 font-semibold"
      }
    >
      Date dans moins de 3 semaines : l'annonce sera marquée urgente.
    </div>
  );
}

/** Bloc bleu : nombre de clubs compatibles qui recevront l'annonce. */
function ReachBox({ count, desktop }: { count: number | undefined; desktop?: boolean }) {
  return (
    <div
      aria-live="polite"
      className={`flex items-center rounded-2xl border-t-4 border-corner-blue bg-blue-tint ${desktop ? "gap-3.5 p-4" : "gap-3 px-3.5 py-3"}`}
    >
      <span
        className={`font-display font-black text-corner-blue ${desktop ? "text-[40px] leading-10" : "text-[32px] leading-8"}`}
      >
        {count ?? "–"}
      </span>
      <span className="text-[14px] leading-5 font-semibold">
        {count === 1 ? "club compatible recevra" : "clubs compatibles recevront"} ton annonce dans leurs notifications.
      </span>
    </div>
  );
}

function Form({ existing }: { existing?: Announcement }) {
  const navigate = useNavigate();
  const { fighters } = useSearch();
  const [form, setForm] = useState<FormState>(() => initialState(fighters, existing));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState<string>();
  const editing = Boolean(existing);

  const update = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));
  const fighter = fighters.find((f) => f.id === form.fighterId);
  // Le type se déduit du combattant choisi ; en modification, il ne change pas.
  const seek = existing ? existing.kind === "SEEK" : form.fighterId !== NO_FIGHTER;
  const kind: AnnouncementKind = seek ? "SEEK" : "OFFER";

  const disciplineOptions = seek && fighter ? DISCIPLINES.filter((d) => practicedDisciplines(fighter).includes(d.value)) : DISCIPLINES;
  const weightOptions = [...new Set([...(seek && fighter ? fighter.weightClassesKg : WEIGHT_CLASSES_KG), form.weightClassKg])].sort((a, b) => a - b);

  const criteria = {
    discipline: form.discipline,
    weightClassKg: form.weightClassKg,
    minFights: toNumber(form.minFights),
    maxFights: toNumber(form.maxFights),
    minWins: toNumber(form.minWins),
    maxLosses: toNumber(form.maxLosses),
  };
  const reach = useAsync(() => getReach(criteria), reachQuery(criteria), 250);
  const reachCount = reach.status === "done" ? reach.data.clubs : undefined;
  const urgent = isUrgentDate(form.fightDate);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (seek && !fighter) next.fighterId = "Choisis ton combattant, ou « Aucun combattant précis ».";
    if (!form.fightDate) next.fightDate = "Choisis la date du combat.";
    else if (form.fightDate < tomorrow()) next.fightDate = "La date du combat doit être à venir.";
    if (!form.place.trim()) next.place = "Indique le lieu du combat.";
    if (criteria.minFights !== null && criteria.maxFights !== null && criteria.minFights > criteria.maxFights)
      next.maxFights = "Le maximum doit être au moins égal au minimum.";
    setErrors(next);
    setFailed(undefined);
    if (Object.keys(next).length > 0) return;

    const input: AnnouncementInput = {
      kind,
      fighterId: seek ? form.fighterId : null,
      ...criteria,
      fightDate: form.fightDate,
      place: form.place.trim(),
      purse: form.purse.trim() || null,
      message: form.message.trim(),
    };
    setSubmitting(true);
    try {
      if (existing) {
        await updateAnnouncement(existing.id, input);
        navigate(`/annonces/${existing.id}`);
      } else {
        const created = await createAnnouncement(input);
        navigate(`/annonces/${created.id}/publiee`, { state: { announcement: created } });
      }
    } catch (err) {
      setFailed(
        err instanceof ApiError && err.code === "date_passed"
          ? "La date du combat doit être à venir."
          : "L'annonce n'a pas pu être enregistrée. Réessaie dans un instant.",
      );
      setSubmitting(false);
    }
  };

  const title = editing ? "Modifier l'annonce" : "Nouvelle annonce";
  const submitLabel = submitting ? "Envoi…" : editing ? "Enregistrer" : "Publier l'annonce";
  const cancelTo = existing ? `/annonces/${existing.id}` : "/annonces";
  const errorText = failed && (
    <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">
      {failed}
    </p>
  );

  const numberField = (key: "minFights" | "maxFights" | "minWins" | "maxLosses", label: string, placeholder?: string) => (
    <TextField
      className="flex-1"
      label={label}
      inputMode="numeric"
      maxLength={3}
      value={form[key]}
      placeholder={placeholder}
      error={errors[key]}
      onChange={(e) => update({ [key]: e.target.value })}
    />
  );

  const mobileHeader: ReactNode = (
    <div className="flex items-center justify-between border-b border-line bg-surface-raised px-4 py-2">
      <Link
        to={cancelTo}
        className="inline-flex min-h-11 w-14 items-center text-[15px] font-bold text-ink no-underline hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
      >
        Annuler
      </Link>
      <span className="font-display text-[17px] font-extrabold">{title}</span>
      <span className="w-14" />
    </div>
  );

  return (
    <ClubShell
      hideTabs
      mobileHeader={mobileHeader}
      mobileTopClassName="pt-3.5"
      mobileGap="gap-3"
      mobileActions={
        <Button type="submit" form={FORM_ID} size="lg" disabled={submitting} className="w-full px-8">
          {submitLabel}
        </Button>
      }
    >
      <div className="flex flex-col min-[900px]:flex-row min-[900px]:items-end min-[900px]:justify-between min-[900px]:gap-6">
        <h1 className="m-0 hidden font-display text-[44px] leading-11 font-black tracking-[-0.02em] min-[900px]:block">{title}</h1>
      </div>

      <div className="flex flex-col gap-3 min-[900px]:flex-row min-[900px]:items-start min-[900px]:gap-7">
        <form
          id={FORM_ID}
          noValidate
          onSubmit={(e) => void submit(e)}
          className={
            "flex flex-col gap-3 min-[900px]:box-border min-[900px]:min-w-0 min-[900px]:flex-1 min-[900px]:gap-4 min-[900px]:rounded-[28px] " +
            "min-[900px]:border-2 min-[900px]:border-ink min-[900px]:bg-surface-raised min-[900px]:p-7 min-[900px]:shadow-[6px_6px_0_0_var(--color-ink)]"
          }
        >
          {/* Une annonce sans combattant ne peut pas devenir une annonce avec combattant (et inversement) en modification. */}
          {(!existing || existing.kind === "SEEK") && (
            <div className="flex flex-col gap-1.5">
              <SelectField
                label="Ton combattant"
                value={form.fighterId}
                onChange={(e) => {
                  const f = fighters.find((x) => x.id === e.target.value);
                  update(f ? defaultsFor(f) : { fighterId: NO_FIGHTER });
                }}
              >
                {!existing && <option value={NO_FIGHTER}>Aucun combattant précis</option>}
                {fighters.map((f) => (
                  <option key={f.id} value={f.id}>
                    {`${fighterName(f)} · ${formatWeights(f.weightClassesKg)} · ${f.fights} combat${f.fights > 1 ? "s" : ""}`}
                  </option>
                ))}
              </SelectField>
              <span className="text-[12px] leading-4 text-ink-muted">
                {fighters.length === 0 ? (
                  <>
                    Ton club n'a pas encore de combattant : l'annonce cherche un combattant pour un combat. <Link to="/profil/combattants/nouveau">Ajoute un combattant</Link> pour chercher un adversaire à l'un d'eux.
                  </>
                ) : seek ? (
                  "L'annonce cherche un adversaire pour ce combattant."
                ) : (
                  "Sans combattant précis, l'annonce cherche un combattant pour un combat (gala, tournoi…)."
                )}
              </span>
              {errors.fighterId && <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">{errors.fighterId}</p>}
            </div>
          )}

          <div className={row}>
            <SelectField label="Discipline" className="flex-1" value={form.discipline} onChange={(e) => update({ discipline: e.target.value as Discipline })}>
              {disciplineOptions.map((d) => (
                <option key={d.value} value={d.value}>
                  {disciplineLabel(d.value)}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Catégorie de poids"
              className="flex-1"
              value={String(form.weightClassKg)}
              onChange={(e) => update({ weightClassKg: Number(e.target.value) })}
            >
              {weightOptions.map((w) => (
                <option key={w} value={w}>
                  {formatWeight(w)}
                </option>
              ))}
            </SelectField>
          </div>

          <div className={row}>
            <TextField
              className="flex-1"
              label="Date"
              type="date"
              min={tomorrow()}
              value={form.fightDate}
              error={errors.fightDate}
              onChange={(e) => update({ fightDate: e.target.value })}
            />
            <PlaceField
              className="flex-1"
              label="Lieu"
              value={form.place}
              maxLength={80}
              placeholder="Paris (75)"
              error={errors.place}
              onChange={(e) => update({ place: e.target.value })}
            />
          </div>

          <span className="mt-0.5 text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase">
            {seek ? "Adversaire recherché" : "Combattant recherché"}
          </span>
          <div className={row}>
            {numberField("minFights", "Combats minimum", "Peu importe")}
            {numberField("maxFights", "Combats maximum", "Sans limite")}
          </div>
          <div className={row}>
            {numberField("minWins", "Victoires minimum", "Peu importe")}
            {numberField("maxLosses", "Défaites maximum", "Peu importe")}
          </div>

          <TextField
            label={
              <>
                Bourse <span className="font-medium text-ink-muted">(facultatif)</span>
              </>
            }
            value={form.purse}
            maxLength={80}
            placeholder="150 € de défraiement"
            onChange={(e) => update({ purse: e.target.value })}
          />
          <TextArea label="Message aux clubs" value={form.message} onChange={(message) => update({ message })} />

          <div className="flex flex-col gap-3 min-[900px]:hidden">
            {urgent && <UrgentBanner />}
            <ReachBox count={reachCount} />
            {errorText}
          </div>
        </form>

        <div className="hidden w-75 flex-none flex-col gap-4 min-[900px]:flex">
          <ReachBox count={reachCount} desktop />
          {urgent && <UrgentBanner desktop />}
          {errorText}
          <div className="mt-2 flex flex-col gap-2.5">
            <Button type="submit" form={FORM_ID} size="lg" disabled={submitting} className="!min-h-14 px-8">
              {submitLabel}
            </Button>
            <ButtonLink to={cancelTo} variant="secondary" size="lg" flat className="!min-h-12 px-6">
              Annuler
            </ButtonLink>
          </div>
        </div>
      </div>
    </ClubShell>
  );
}

/** Nouvelle annonce (`/annonces/nouvelle`) ou modification préremplie (`/annonces/:id/modifier`). */
function AnnouncementForm() {
  const { id } = useParams();
  const { load } = useSearch();
  const existing = useAsync(() => (id ? getAnnouncement(id) : Promise.resolve(undefined)), id ?? "new");

  if (load.status === "loading" || existing.status === "loading") {
    return (
      <ClubShell hideTabs>
        <StateMessage>Chargement…</StateMessage>
      </ClubShell>
    );
  }
  if (existing.status === "error") {
    return (
      <ClubShell>
        <BackLink to="/annonces">Mes annonces</BackLink>
        <StateMessage alert>Impossible de charger l'annonce. Réessaie dans un instant.</StateMessage>
      </ClubShell>
    );
  }
  if (existing.data && existing.data.status !== "ACTIVE") {
    return (
      <ClubShell>
        <BackLink to={`/annonces/${existing.data.id}`}>Mon annonce</BackLink>
        <StateMessage>Cette annonce est clôturée : elle ne peut plus être modifiée.</StateMessage>
      </ClubShell>
    );
  }
  return <Form key={id ?? "new"} existing={existing.data} />;
}

export default AnnouncementForm;
