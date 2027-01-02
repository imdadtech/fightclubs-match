import { useId, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import ChoiceGroup from "../../components/molecules/interclub/ChoiceGroup";
import SelectField from "../../components/molecules/form/SelectField";
import PlaceField from "../../components/molecules/form/PlaceField";
import TextField from "../../components/molecules/form/TextField";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import {
  createAnnouncement,
  getReach,
  isUrgentDate,
  reachQuery,
} from "../../lib/announcements";
import type { AnnouncementInput, AnnouncementKind } from "../../lib/announcements";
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
import InterclubCallForm from "./InterclubCallForm";
import { useSearch } from "../search/useSearch";
import { plural, t } from "../../i18n";
import { tx } from "../../i18n/rich";

const FORM_ID = "announcement-form";
type Format = "combat" | "sparring" | "interclub";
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

/** Discipline et catégorie par défaut pour un combattant (sa discipline principale, sa première catégorie). */
const defaultsFor = (f: Fighter) => ({ fighterId: f.id, discipline: f.discipline, weightClassKg: f.weightClassesKg[0] ?? WEIGHT_CLASSES_KG[4] });

function initialState(fighters: Fighter[]): FormState {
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
      {t("Date dans moins de 3 semaines : l'annonce sera marquée urgente.")}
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
        {t(count === 1 ? "club compatible recevra ton annonce dans leurs notifications." : "clubs compatibles recevront ton annonce dans leurs notifications.")}
      </span>
    </div>
  );
}

function Form({ sparring, formatChoice }: { sparring: boolean; formatChoice: ReactNode }) {
  const navigate = useNavigate();
  const { fighters } = useSearch();
  const [form, setForm] = useState<FormState>(() => initialState(fighters));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState<string>();

  const update = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));
  const fighter = fighters.find((f) => f.id === form.fighterId);
  // Le type se déduit du combattant choisi.
  const seek = form.fighterId !== NO_FIGHTER;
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
    if (seek && !fighter) next.fighterId = t("Choisis ton combattant, ou « Aucun combattant précis ».");
    if (!form.fightDate) next.fightDate = sparring ? t("Choisis la date du sparring.") : t("Choisis la date du combat.");
    else if (form.fightDate < tomorrow()) next.fightDate = sparring ? t("La date du sparring doit être à venir.") : t("La date du combat doit être à venir.");
    if (!form.place.trim()) next.place = sparring ? t("Indique le lieu du sparring.") : t("Indique le lieu du combat.");
    if (criteria.minFights !== null && criteria.maxFights !== null && criteria.minFights > criteria.maxFights)
      next.maxFights = t("Le maximum doit être au moins égal au minimum.");
    setErrors(next);
    setFailed(undefined);
    if (Object.keys(next).length > 0) return;

    const input: AnnouncementInput = {
      kind,
      sparring,
      fighterId: seek ? form.fighterId : null,
      ...criteria,
      fightDate: form.fightDate,
      place: form.place.trim(),
      purse: sparring ? null : form.purse.trim() || null,
      message: form.message.trim(),
    };
    setSubmitting(true);
    try {
      const created = await createAnnouncement(input);
      navigate(`/annonces/${created.id}/publiee`, { state: { announcement: created } });
    } catch (err) {
      setFailed(
        err instanceof ApiError && err.code === "date_passed"
          ? sparring
            ? t("La date du sparring doit être à venir.")
            : t("La date du combat doit être à venir.")
          : t("L'annonce n'a pas pu être enregistrée. Réessaie dans un instant."),
      );
      setSubmitting(false);
    }
  };

  const title = t("Nouvelle annonce");
  const submitLabel = submitting ? t("Envoi…") : t("Publier l'annonce");
  const cancelTo = "/annonces";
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
        {t("Annuler")}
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
            {formatChoice}
            <div className="flex flex-col gap-1.5">
              <SelectField
                label={t("Ton combattant")}
                value={form.fighterId}
                onChange={(e) => {
                  const f = fighters.find((x) => x.id === e.target.value);
                  update(f ? defaultsFor(f) : { fighterId: NO_FIGHTER });
                }}
              >
                <option value={NO_FIGHTER}>{t("Aucun combattant précis")}</option>
                {fighters.map((f) => (
                  <option key={f.id} value={f.id}>
                    {`${fighterName(f)} · ${formatWeights(f.weightClassesKg)} · ${plural(f.fights, "{n} combat", "{n} combats")}`}
                  </option>
                ))}
              </SelectField>
              <span className="text-[12px] leading-4 text-ink-muted">
                {fighters.length === 0 ? (
                  <>
                    {tx(
                      sparring
                        ? "Ton club n'a pas encore de combattant : l'annonce cherche un combattant pour un sparring. <a>Ajoute un combattant</a> pour chercher un partenaire à l'un d'eux."
                        : "Ton club n'a pas encore de combattant : l'annonce cherche un combattant pour un combat. <a>Ajoute un combattant</a> pour chercher un adversaire à l'un d'eux.",
                      { a: (c) => <Link to="/profil/combattants/nouveau">{c}</Link> },
                    )}
                  </>
                ) : seek ? (
                  sparring ? t("L'annonce cherche un partenaire de sparring pour ce combattant.") : t("L'annonce cherche un adversaire pour ce combattant.")
                ) : sparring ? (
                  t("Sans combattant précis, l'annonce cherche un combattant pour un sparring.")
                ) : (
                  t("Sans combattant précis, l'annonce cherche un combattant pour un combat (gala, tournoi…).")
                )}
              </span>
              {errors.fighterId && <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">{errors.fighterId}</p>}
            </div>

          <div className={row}>
            <SelectField label={t("Discipline")} className="flex-1" value={form.discipline} onChange={(e) => update({ discipline: e.target.value as Discipline })}>
              {disciplineOptions.map((d) => (
                <option key={d.value} value={d.value}>
                  {disciplineLabel(d.value)}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={t("Catégorie de poids")}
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
              label={t("Date")}
              type="date"
              min={tomorrow()}
              value={form.fightDate}
              error={errors.fightDate}
              onChange={(e) => update({ fightDate: e.target.value })}
            />
            <PlaceField
              className="flex-1"
              label={t("Lieu")}
              value={form.place}
              maxLength={80}
              placeholder={t("Paris (75)")}
              error={errors.place}
              onChange={(e) => update({ place: e.target.value })}
            />
          </div>

          <span className="mt-0.5 text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase">
            {sparring ? t("Partenaire recherché") : seek ? t("Adversaire recherché") : t("Combattant recherché")}
          </span>
          <div className={row}>
            {numberField("minFights", t("Combats minimum"), t("Peu importe"))}
            {numberField("maxFights", t("Combats maximum"), t("Sans limite"))}
          </div>
          <div className={row}>
            {numberField("minWins", t("Victoires minimum"), t("Peu importe"))}
            {numberField("maxLosses", t("Défaites maximum"), t("Peu importe"))}
          </div>

          {!sparring && (
            <TextField
              label={
                <>
                  {t("Bourse")} <span className="font-medium text-ink-muted">{t("(facultatif)")}</span>
                </>
              }
              value={form.purse}
              maxLength={80}
              placeholder={t("150 € de défraiement")}
              onChange={(e) => update({ purse: e.target.value })}
            />
          )}
          <TextArea label={t("Message aux clubs")} value={form.message} onChange={(message) => update({ message })} />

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
              {t("Annuler")}
            </ButtonLink>
          </div>
        </div>
      </div>
    </ClubShell>
  );
}

/** Nouvelle annonce (`/annonces/nouvelle`). Une annonce publiée ne se modifie pas : on la clôture et on en publie une nouvelle. */
function AnnouncementForm() {
  const { load } = useSearch();
  const [format, setFormat] = useState<Format>("combat");
  const formatChoice = (
    <ChoiceGroup<Format>
      label={t("Type d'annonce")}
      options={[
        { value: "combat", label: t("Combat") },
        { value: "sparring", label: t("Sparring") },
        { value: "interclub", label: t("Interclub") },
      ]}
      value={format}
      onChange={setFormat}
    />
  );
  if (load.status === "loading") {
    return (
      <ClubShell hideTabs>
        <StateMessage>{t("Chargement…")}</StateMessage>
      </ClubShell>
    );
  }
  if (format === "interclub") return <InterclubCallForm formatChoice={formatChoice} />;
  return <Form sparring={format === "sparring"} formatChoice={formatChoice} />;
}

export default AnnouncementForm;
