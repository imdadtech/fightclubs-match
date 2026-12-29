import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import ChoiceGroup from "../../components/molecules/interclub/ChoiceGroup";
import FormCard from "../../components/molecules/interclub/FormCard";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import ScreenTitle from "../../components/molecules/interclub/ScreenTitle";
import ChipGroup from "../../components/molecules/form/ChipGroup";
import PlaceField from "../../components/molecules/form/PlaceField";
import TextField from "../../components/molecules/form/TextField";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import { formatDay } from "../../lib/announcements";
import { EVENT_TYPES, createEvent, deletePoster, getEvent, isWindowed, posterUrl, updateEvent, uploadPoster, visibleFromDate } from "../../lib/events";
import type { ClubEvent, EventInput, EventType } from "../../lib/events";
import { DISCIPLINES, disciplineLabel } from "../../lib/fighters";
import type { Discipline } from "../../lib/fighters";
import { POSTER_MAX_FILE_BYTES, compressImage } from "../../lib/image";
import EventScreen from "./EventScreen";
import { t } from "../../i18n";

const FORM_ID = "event-form";
const today = () => new Date().toISOString().slice(0, 10);

/** Création et modification d'un événement. */
function EventForm() {
  const { id } = useParams();
  const loaded = useAsync(() => (id ? getEvent(id) : Promise.resolve(undefined)), id ?? "new");
  if (loaded.status === "loading" || loaded.status === "error") {
    const notFound = loaded.status === "error" && loaded.error instanceof ApiError && loaded.error.status === 404;
    return (
      <EventScreen>
        <BackLink to="/evenements">{t("Événements")}</BackLink>
        {loaded.status === "loading" ? (
          <StateMessage>{t("Chargement de l'événement…")}</StateMessage>
        ) : (
          <StateMessage alert>{notFound ? t("Cet événement n'existe pas.") : t("Impossible de charger l'événement. Réessaie dans un instant.")}</StateMessage>
        )}
      </EventScreen>
    );
  }
  return <EventFormBody event={loaded.data} />;
}

function EventFormBody({ event }: { event?: ClubEvent }) {
  const navigate = useNavigate();
  const posterFailed = (useLocation().state as { posterFailed?: boolean } | null)?.posterFailed;
  const [title, setTitle] = useState(event?.title ?? "");
  const [type, setType] = useState<EventType>(event?.type ?? "GALA");
  const [disciplines, setDisciplines] = useState<Discipline[]>(event?.disciplines ?? []);
  const [eventDate, setEventDate] = useState(event?.eventDate ?? "");
  const [place, setPlace] = useState(event?.place ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [link, setLink] = useState(event?.link ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState<string>();

  // Affiche : `newPoster` (déjà réduite) remplace l'existante ; `removePoster` retire l'existante.
  const [newPoster, setNewPoster] = useState<Blob | null>(null);
  const [removePoster, setRemovePoster] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [posterError, setPosterError] = useState<string>();
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  const existingPoster = event?.hasPoster && !removePoster ? posterUrl(event) : undefined;
  const shownPoster = preview ?? existingPoster;

  const pickPoster = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPosterError(undefined);
    if (!file.type.startsWith("image/") || file.size > POSTER_MAX_FILE_BYTES) {
      return setPosterError(t("Choisis une image (JPEG, PNG ou WebP) de 10 Mo maximum."));
    }
    try {
      const blob = await compressImage(file);
      setNewPoster(blob);
      setRemovePoster(false);
      setPreview(URL.createObjectURL(blob));
    } catch {
      setPosterError(t("Cette image n'a pas pu être lue. Essaie un autre fichier."));
    }
  };

  const dropPoster = () => {
    setNewPoster(null);
    setPreview(undefined);
    setRemovePoster(true);
    setPosterError(undefined);
  };

  const submit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault();
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = t("Donne un titre à l'événement.");
    if (!eventDate) next.eventDate = t("Choisis la date de l'événement.");
    if (disciplines.length === 0) next.disciplines = t("Choisis au moins une discipline.");
    else if (eventDate < today()) next.eventDate = t("La date est déjà passée.");
    if (!place.trim()) next.place = t("Indique le lieu de l'événement.");
    if (link.trim() && !/^https?:\/\/\S+$/i.test(link.trim())) next.link = t("Le lien doit commencer par http:// ou https://.");
    setErrors(next);
    setFailed(undefined);
    if (Object.keys(next).length > 0) return;

    const input: EventInput = {
      title: title.trim(),
      type,
      disciplines,
      eventDate,
      place: place.trim(),
      description: description.trim(),
      link: link.trim() || null,
    };
    setSubmitting(true);
    let saved: ClubEvent;
    try {
      saved = event ? await updateEvent(event.id, input) : await createEvent(input);
    } catch {
      setFailed(t("L'enregistrement a échoué. Réessaie dans un instant."));
      setSubmitting(false);
      return;
    }
    try {
      if (newPoster) await uploadPoster(saved.id, newPoster);
      else if (removePoster && event?.hasPoster) await deletePoster(saved.id);
    } catch {
      // L'événement est enregistré : on rouvre sa fiche pour réessayer l'affiche seule.
      navigate(`/evenements/${saved.id}/modifier`, { replace: true, state: { posterFailed: true } });
      return;
    }
    navigate("/evenements");
  };

  const submitLabel = submitting ? t("Enregistrement…") : event ? t("Enregistrer") : t("Publier l'événement");
  const cancel = (
    <ButtonLink to="/evenements" variant="secondary" size="lg" flat className="flex-none px-5.5 whitespace-nowrap min-[900px]:px-7">
      {t("Annuler")}
    </ButtonLink>
  );

  return (
    <EventScreen
      mobileActions={
        <div className="flex gap-2.5">
          {cancel}
          <Button type="submit" form={FORM_ID} size="lg" disabled={submitting} className="flex-1 px-8">
            {submitLabel}
          </Button>
        </div>
      }
    >
      <BackLink to="/evenements">{t("Événements")}</BackLink>
      <ScreenTitle
        title={event ? t("Modifier l'événement") : t("Publier un événement")}
        subtitle={t("Visible par tous les clubs une semaine avant la date.")}
        desktopSubtitle={t("Il est mis en avant sur la page d'accueil du site 7 jours avant sa date, puis disparaît automatiquement.")}
      />
      <FormCard id={FORM_ID} onSubmit={(e) => void submit(e)} className="min-[900px]:w-190 min-[900px]:self-start">
        <TextField label={t("Titre")} value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} maxLength={100} autoComplete="off" />
        <ChoiceGroup label={t("Type")} options={EVENT_TYPES} value={type} onChange={setType} />
        <TextField label={t("Date")} type="date" min={today()} value={eventDate} onChange={(e) => setEventDate(e.target.value)} error={errors.eventDate} />
        {eventDate && eventDate >= today() && (
          <p className="m-0 -mt-1.5 text-[13px] leading-4.5 text-ink-muted">
            {isWindowed(type)
              ? t("Mis en avant du {from} au {to}, puis retiré.", { from: formatDay(visibleFromDate(eventDate) < today() ? today() : visibleFromDate(eventDate)), to: formatDay(eventDate) })
              : t("Mis en avant dès sa publication jusqu'au {eventDate}, puis retiré.", { eventDate: formatDay(eventDate) })}
          </p>
        )}
        <ChipGroup
          label={t("Disciplines")}
          hint={t("(plusieurs choix possibles)")}
          error={errors.disciplines}
          options={DISCIPLINES.map((d) => d.label)}
          value={disciplines.map(disciplineLabel)}
          onChange={(labels) => setDisciplines(DISCIPLINES.filter((d) => labels.includes(d.label)).map((d) => d.value))}
        />
        <PlaceField label={t("Lieu")} value={place} onChange={(e) => setPlace(e.target.value)} error={errors.place} maxLength={120} autoComplete="off" />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="event-description">
            {t("Description")} <span className="font-medium text-ink-muted">{t("(facultatif)")}</span>
          </label>
          <textarea
            id="event-description"
            maxLength={2000}
            rows={4}
            placeholder={t("Programme, catégories, horaires, tarifs…")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <TextField
          label={
            <>
              {t("Lien d'inscription ou d'information")} <span className="font-medium text-ink-muted">{t("(facultatif)")}</span>
            </>
          }
          type="url"
          inputMode="url"
          placeholder="https://"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          error={errors.link}
          autoComplete="off"
        />

        <div role="group" aria-label={t("Affiche")} className="flex flex-col gap-2">
          <span className="text-[13px] font-bold">
            {t("Affiche")} <span className="font-medium text-ink-muted">{t("(facultatif · image de 10 Mo maximum)")}</span>
          </span>
          {shownPoster && <img src={shownPoster} alt={t("Aperçu de l'affiche")} className="max-h-72 w-full max-w-sm rounded-lg bg-surface-sunken object-contain" />}
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => void pickPoster(e)} />
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" size="sm" flat onClick={() => fileInput.current?.click()}>
              {shownPoster ? t("Changer l'affiche") : t("Choisir une affiche")}
            </Button>
            {shownPoster && (
              <Button variant="subtle" size="sm" onClick={dropPoster}>
                {t("Retirer l'affiche")}
              </Button>
            )}
          </div>
          {posterError && (
            <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">
              {posterError}
            </p>
          )}
          <span className="text-[12px] leading-4 text-ink-muted">{t("L'image est réduite automatiquement avant l'envoi.")}</span>
        </div>

        {posterFailed && <StateMessage alert>{t("L'événement est enregistré, mais l'affiche n'a pas pu être envoyée. Choisis-la de nouveau puis enregistre.")}</StateMessage>}
        {failed && <StateMessage alert>{failed}</StateMessage>}
        <div className="hidden justify-end gap-3 min-[900px]:flex">
          {cancel}
          <Button type="submit" size="lg" disabled={submitting} className="flex-none px-8 whitespace-nowrap">
            {submitLabel}
          </Button>
        </div>
      </FormCard>
    </EventScreen>
  );
}

export default EventForm;
