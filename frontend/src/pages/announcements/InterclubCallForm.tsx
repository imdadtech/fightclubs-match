import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import ChipGroup from "../../components/molecules/form/ChipGroup";
import PlaceField from "../../components/molecules/form/PlaceField";
import TextField from "../../components/molecules/form/TextField";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import { DISCIPLINES, placeOf } from "../../lib/fighters";
import type { Discipline } from "../../lib/fighters";
import { createCall, getCallReach } from "../../lib/interclubCalls";
import ClubShell from "../search/ClubShell";
import { useSearch } from "../search/useSearch";
import { t } from "../../i18n";

const FORM_ID = "interclub-call-form";

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

/** Annonce d'interclub : envoyée aux clubs du département qui pratiquent une des disciplines. */
function InterclubCallForm({ formatChoice }: { formatChoice: ReactNode }) {
  const navigate = useNavigate();
  const { fighters } = useSearch();
  const [date, setDate] = useState("");
  const [place, setPlace] = useState(() => (fighters[0] ? placeOf(fighters[0].club) : ""));
  // Les puces travaillent sur les libellés français (traduits à l'affichage).
  const [labels, setLabels] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState<string>();

  const disciplines: Discipline[] = DISCIPLINES.filter((d) => labels.includes(d.label)).map((d) => d.value);
  const reach = useAsync(() => (disciplines.length ? getCallReach(disciplines) : Promise.resolve(null)), disciplines.join(","), 250);
  const count = reach.status === "done" ? reach.data?.clubs : undefined;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!date) next.date = t("Choisis la date de l'interclub.");
    else if (date < tomorrow()) next.date = t("La date de l'interclub doit être à venir.");
    if (!place.trim()) next.place = t("Indique le lieu de l'interclub.");
    if (disciplines.length === 0) next.disciplines = t("Choisis au moins une discipline.");
    setErrors(next);
    setFailed(undefined);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await createCall({ date, place: place.trim(), disciplines, message: message.trim() });
      navigate("/annonces");
    } catch (err) {
      setFailed(
        err instanceof ApiError && err.code === "date_passed"
          ? t("La date de l'interclub doit être à venir.")
          : t("L'annonce n'a pas pu être enregistrée. Réessaie dans un instant."),
      );
      setSubmitting(false);
    }
  };

  const title = t("Nouvelle annonce");
  const submitLabel = submitting ? t("Envoi…") : t("Publier l'annonce");

  return (
    <ClubShell
      hideTabs
      mobileHeader={
        <div className="flex items-center justify-between border-b border-line bg-surface-raised px-4 py-2">
          <Link to="/annonces" className="inline-flex min-h-11 w-14 items-center text-[15px] font-bold text-ink no-underline hover:text-ink">
            {t("Annuler")}
          </Link>
          <span className="font-display text-[17px] font-extrabold">{title}</span>
          <span className="w-14" />
        </div>
      }
      mobileTopClassName="pt-3.5"
      mobileGap="gap-3"
      mobileActions={
        <Button type="submit" form={FORM_ID} size="lg" disabled={submitting} className="w-full px-8">
          {submitLabel}
        </Button>
      }
    >
      <h1 className="m-0 hidden font-display text-[44px] leading-11 font-black tracking-[-0.02em] min-[900px]:block">{title}</h1>
      <form
        id={FORM_ID}
        noValidate
        onSubmit={(e) => void submit(e)}
        className={
          "flex max-w-180 flex-col gap-3 min-[900px]:gap-4 min-[900px]:rounded-[28px] " +
          "min-[900px]:border-2 min-[900px]:border-ink min-[900px]:bg-surface-raised min-[900px]:p-7 min-[900px]:shadow-[6px_6px_0_0_var(--color-ink)]"
        }
      >
        {formatChoice}
        <div className="flex gap-2.5 min-[900px]:gap-4">
          <TextField className="flex-1" label={t("Date")} type="date" min={tomorrow()} value={date} error={errors.date} onChange={(e) => setDate(e.target.value)} />
          <PlaceField
            className="flex-1"
            label={t("Lieu")}
            value={place}
            maxLength={80}
            placeholder={t("Paris (75)")}
            error={errors.place}
            onChange={(e) => setPlace(e.target.value)}
          />
        </div>
        <ChipGroup label={t("Disciplines")} options={DISCIPLINES.map((d) => d.label)} value={labels} onChange={setLabels} error={errors.disciplines} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="call-message">{t("Message aux clubs")}</label>
          <textarea id="call-message" value={message} maxLength={1000} onChange={(e) => setMessage(e.target.value)} />
        </div>
        <p aria-live="polite" className="m-0 rounded-2xl border-t-4 border-corner-blue bg-blue-tint px-3.5 py-3 text-[14px] leading-5 font-semibold">
          {count === undefined
            ? t("L'annonce part aux clubs de ton département qui pratiquent une de ces disciplines.")
            : t("Clubs de ton département qui recevront l'annonce : {count}", { count })}
        </p>
        {failed && (
          <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">
            {failed}
          </p>
        )}
        <div className="hidden gap-3 min-[900px]:flex">
          <Button type="submit" form={FORM_ID} size="lg" disabled={submitting} className="px-8">
            {submitLabel}
          </Button>
          <ButtonLink to="/annonces" variant="secondary" size="lg" flat className="px-6">
            {t("Annuler")}
          </ButtonLink>
        </div>
      </form>
    </ClubShell>
  );
}

export default InterclubCallForm;
