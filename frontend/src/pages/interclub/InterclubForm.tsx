import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Button from "../../components/atoms/Buttons";
import Chip from "../../components/atoms/Chip";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import ChoiceGroup from "../../components/molecules/interclub/ChoiceGroup";
import TextField from "../../components/molecules/form/TextField";
import ToggleRow from "../../components/molecules/form/ToggleRow";
import FormCard from "../../components/molecules/interclub/FormCard";
import ScreenTitle from "../../components/molecules/interclub/ScreenTitle";
import StateMessage from "../../components/molecules/StateMessage";
import { joinNames, searchClubs } from "../../lib/interclub";
import type { GuestClub, InterclubDetail, InterclubInput } from "../../lib/interclub";
import InterclubScreen from "./InterclubScreen";
import { t } from "../../i18n";

const FORM_ID = "interclub-form";
const MANUAL = "__manual__";

interface Guest {
  key: string;
  name: string;
  /** Club FightClubs ; absent pour un club saisi à la main. */
  clubId?: string;
}

/** « 3 », « 2,5 » → nombre ; null si ce n'est pas un nombre positif ou nul. */
const parseNumber = (value: string) => {
  const n = Number(value.trim().replace(",", "."));
  return value.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : null;
};

const today = () => new Date().toISOString().slice(0, 10);

interface InterclubFormProps {
  /** Interclub à modifier ; absent à la création. Ses clubs sont affichés et ne peuvent pas être retirés. */
  interclub?: InterclubDetail;
  /** Envoie la saisie (`guests` : les clubs ajoutés). Doit lever une erreur si l'envoi échoue. */
  onSubmit: (input: InterclubInput) => Promise<void>;
}

/** Nom, date, clubs invités, écart de poids maximum : création et modification d'un interclub. */
function InterclubForm({ interclub, onSubmit }: InterclubFormProps) {
  const edit = interclub !== undefined;
  const invited = interclub?.clubs.filter((c) => !c.own) ?? [];
  const own = interclub?.clubs.find((c) => c.own);
  const [ownPlays, setOwnPlays] = useState(!edit || own !== undefined);
  const [name, setName] = useState(interclub?.name ?? "");
  const [date, setDate] = useState(interclub?.date ?? "");
  const [guests, setGuests] = useState<Guest[]>([]);
  const [weightGap, setWeightGap] = useState(interclub ? String(interclub.maxWeightGapKg).replace(".", ",") : "3");
  const [ageGap, setAgeGap] = useState(String(interclub?.maxAgeCategoryGap ?? 0));
  const [clubs, setClubs] = useState<GuestClub[]>([]);
  const [manual, setManual] = useState(false);
  const [manualName, setManualName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  const picker = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    searchClubs().then(setClubs, () => setClubs([]));
  }, []);

  const available = clubs.filter((c) => !guests.some((g) => g.clubId === c.id) && !invited.some((p) => p.clubId === c.id));

  const pick = (value: string) => {
    if (value === MANUAL) return setManual(true);
    const club = clubs.find((c) => c.id === value);
    if (club)
      setGuests((g) => [
        ...g,
        { key: club.id, name: club.name, clubId: club.id },
      ]);
  };

  const addManual = () => {
    const trimmed = manualName.trim();
    if (
      !trimmed ||
      [...guests, ...invited].some((g) => g.name.toLowerCase() === trimmed.toLowerCase())
    )
      return;
    setGuests((g) => [...g, { key: `manual:${trimmed}`, name: trimmed }]);
    setManualName("");
    setManual(false);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const maxWeightGapKg = parseNumber(weightGap);
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = t("Donne un nom à l'interclub.");
    if (!date) next.date = t("Choisis la date de l'interclub.");
    // Il faut deux clubs pour opposer des boxeurs.
    const missing = (ownPlays ? 1 : 2) - invited.length - guests.length;
    if (missing > 0) next.guests = ownPlays ? t("Invite au moins un club.") : t("Sans ton club, invite au moins deux clubs.");
    if (maxWeightGapKg === null)
      next.weight = t("Indique un écart en kg (0 ou plus).");
    setErrors(next);
    setFailed(false);
    if (Object.keys(next).length > 0 || maxWeightGapKg === null) return;

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        date,
        includeOwnClub: ownPlays,
        maxWeightGapKg,
        maxAgeCategoryGap: Number(ageGap),
        guests: guests.map((g) =>
          g.clubId ? { clubId: g.clubId } : { name: g.name },
        ),
      });
    } catch {
      setFailed(true);
      setSubmitting(false);
    }
  };

  const submitLabel = edit
    ? submitting ? t("Enregistrement…") : t("Enregistrer")
    : submitting ? t("Création…") : t("Créer l’interclub");
  const back = interclub ? `/interclubs/${interclub.id}/boxeurs` : "/interclubs";

  return (
    <InterclubScreen
      mobileActions={
        <Button
          type="submit"
          form={FORM_ID}
          size="lg"
          disabled={submitting}
          className="w-full px-8"
        >
          {submitLabel}
        </Button>
      }
    >
      <BackLink to={back}>{t("Retour")}</BackLink>
      <ScreenTitle
        title={edit ? t("Modifier l’interclub") : t("Nouvel interclub")}
        subtitle={edit ? t("Élargis l’écart de poids ou invite d’autres clubs.") : t("Prépare les sparrings avec les clubs invités.")}
        desktopSubtitle={edit ? t("Élargis l’écart de poids ou invite d’autres clubs pour obtenir plus de sparrings.") : t("Prépare les sparrings entre les clubs participants.")}
      />
      <div className="flex flex-col gap-3.5 min-[900px]:flex-row min-[900px]:items-start min-[900px]:gap-7">
        <FormCard
          id={FORM_ID}
          onSubmit={(e) => void submit(e)}
          className="min-[900px]:min-w-0 min-[900px]:flex-1"
        >
          <div className="flex flex-col gap-3.5 min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:gap-4">
            <TextField
              label={t("Nom de l'interclub")}
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              autoComplete="off"
            />
            <TextField
              label={t("Date")}
              type="date"
              min={edit ? undefined : today()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              error={errors.date}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <ToggleRow
              title={t("Mon club participe")}
              subtitle={t("Désactive si tu organises sans faire combattre tes boxeurs.")}
              checked={ownPlays}
              onChange={setOwnPlays}
            />
            {own && !ownPlays && (
              <p role="status" className="m-0 text-[14px] leading-5 font-bold text-red-deep">
                {t("À l'enregistrement, les boxeurs de ton club et leurs sparrings seront retirés.")}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 min-[900px]:gap-2.5">
            <span className="text-[13px] font-bold">
              {t("Clubs invités")}{" "}
              <span className="font-medium text-ink-muted">
                {t("(un ou plusieurs)")}
              </span>
            </span>
            {invited.length > 0 && (
              <p className="m-0 text-[14px] leading-5">
                {t("Déjà invités :")} <strong>{joinNames(invited.map((c) => c.name))}</strong>
              </p>
            )}
            {guests.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {guests.map((g) => (
                  <Chip
                    key={g.key}
                    active
                    aria-label={t("Retirer {name}", { name: g.name })}
                    onClick={() =>
                      setGuests((all) => all.filter((x) => x.key !== g.key))
                    }
                  >
                    {g.name}
                  </Chip>
                ))}
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <select
                ref={picker}
                aria-label={t("Rechercher un club")}
                value=""
                onChange={(e) => pick(e.target.value)}
              >
                <option value="">{t("Rechercher un club…")}</option>
                {available.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.city}
                  </option>
                ))}
                <option value={MANUAL}>
                  {t("Saisie manuelle (club hors FightClubs)…")}
                </option>
              </select>
              {manual && (
                <div className="flex items-end gap-2">
                  <TextField
                    label={t("Nom du club")}
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addManual();
                      }
                    }}
                    className="flex-1"
                    autoFocus
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    flat
                    onClick={addManual}
                    className="mb-0.5 flex-none"
                  >
                    {t("Ajouter")}
                  </Button>
                </div>
              )}
              <span className="text-[12px] leading-4 text-ink-muted">
                <span className="min-[900px]:hidden">
                  {t("Les boxeurs des clubs FightClubs sont repris automatiquement. Club hors FightClubs : saisie manuelle.")}
                </span>
                <span className="hidden min-[900px]:inline">
                  {t("Les combattants des clubs présents sur FightClubs sont repris automatiquement. Pour un club hors FightClubs, choisis « Saisie manuelle » et ajoute ses boxeurs toi-même.")}
                </span>
              </span>
              {errors.guests && (
                <p
                  role="alert"
                  className="m-0 text-[14px] leading-5 font-bold text-red-deep"
                >
                  {errors.guests}
                </p>
              )}
            </div>
          </div>

          <div className="min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:gap-4">
            <TextField
              label={
                <>
                  <span className="min-[900px]:hidden">
                    {t("Écart de poids max (kg)")}
                  </span>
                  <span className="hidden min-[900px]:inline">
                    {t("Écart de poids maximum (kg)")}
                  </span>
                </>
              }
              inputMode="decimal"
              value={weightGap}
              onChange={(e) => setWeightGap(e.target.value)}
              error={errors.weight}
            />
          </div>

          <ChoiceGroup
            label={t("Écart d'âge toléré")}
            hint={t("entre deux boxeurs d'un mariage")}
            options={[
              { value: "0", label: t("Même tranche d'âge") },
              { value: "1", label: t("± 1 tranche") },
              { value: "2", label: t("± 2 tranches") },
            ]}
            value={ageGap}
            onChange={setAgeGap}
          />

          {failed && (
            <StateMessage alert>
              {edit ? t("L’enregistrement a échoué. Réessaie dans un instant.") : t("La création a échoué. Réessaie dans un instant.")}
            </StateMessage>
          )}
          <div className="hidden justify-end min-[900px]:flex">
            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="px-8 whitespace-nowrap"
            >
              {submitLabel}
            </Button>
          </div>
        </FormCard>

        <aside className="hidden w-75 flex-none flex-col gap-3.5 min-[900px]:flex">
          <div className="rounded-2xl border-t-4 border-corner-blue bg-blue-tint p-4.5 text-[14px] leading-5.25">
            <strong>{t("Comment ça marche")}</strong>
            <br />
            {t("1. Réunis les boxeurs de tous les clubs.")}
            <br />
            {t("2. Reçois des propositions de sparrings.")}
            <br />
            {t("3. Valide, puis partage le programme.")}
          </div>
          <div className="text-[13px] leading-4.75 text-ink-muted">
            {t("L'écart de poids maximum sert à repérer les appariements trop éloignés : c'est toujours l'entraîneur qui décide.")}
          </div>
        </aside>
      </div>
    </InterclubScreen>
  );
}

export default InterclubForm;
