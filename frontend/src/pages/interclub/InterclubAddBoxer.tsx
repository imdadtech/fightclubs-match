import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import TextField from "../../components/molecules/form/TextField";
import ChoiceGroup from "../../components/molecules/interclub/ChoiceGroup";
import FormCard from "../../components/molecules/interclub/FormCard";
import ScreenTitle from "../../components/molecules/interclub/ScreenTitle";
import StateMessage from "../../components/molecules/StateMessage";
import { addBoxer, shortClubName } from "../../lib/interclub";
import { SEXES } from "../../lib/fighters";
import type { Sex } from "../../lib/fighters";
import InterclubScreen from "./InterclubScreen";
import { useInterclub } from "./useInterclub";
import { t } from "../../i18n";

const FORM_ID = "boxer-form";

/** Ajoute un boxeur à l'interclub uniquement (pas de fiche FightClubs). */
function InterclubAddBoxer() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const boxersPath = `/interclubs/${id}/boxeurs`;
  const { interclub, fallback } = useInterclub(id, { to: boxersPath, label: t("Boxeurs") });

  const [clubId, setClubId] = useState<string | null>(params.get("club"));
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [sex, setSex] = useState<Sex | null>(null);
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [fights, setFights] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!interclub) return fallback;

  const selectedClub = interclub.clubs.some((c) => c.id === clubId) ? clubId! : interclub.clubs[0].id;
  const backTo = `${boxersPath}?club=${selectedClub}`;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const weightKg = Number(weight.trim().replace(",", "."));
    const fightCount = Number(fights.trim());
    const ageYears = Number(age.trim());
    const next: Record<string, string> = {};
    if (!firstName.trim()) next.firstName = t("Indique le prénom.");
    if (!lastName.trim()) next.lastName = t("Indique le nom.");
    if (!sex) next.sex = t("Choisis le sexe du boxeur.");
    if (!age.trim() || !Number.isInteger(ageYears) || ageYears < 4 || ageYears > 60) next.age = t("Indique un âge en années (ex. 16).");
    if (!weight.trim() || !Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 200) next.weight = t("Indique un poids en kg (ex. 71 ou 63,5).");
    if (!fights.trim() || !Number.isInteger(fightCount) || fightCount < 0) next.fights = t("Indique un nombre de confrontations (0 ou plus).");
    setErrors(next);
    setFailed(false);
    if (Object.keys(next).length > 0 || !sex) return;

    setSubmitting(true);
    try {
      await addBoxer(id, {
        participantId: selectedClub,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        sex,
        age: ageYears,
        weightKg,
        fights: fightCount,
        note: note.trim() || undefined,
      });
      navigate(backTo);
    } catch {
      setFailed(true);
      setSubmitting(false);
    }
  };

  const label = submitting ? t("Ajout…") : t("Ajouter le boxeur");

  return (
    <InterclubScreen
      mobileActions={
        <div className="flex gap-2.5">
          <ButtonLink to={backTo} variant="secondary" size="lg" flat className="flex-none px-5.5">
            {t("Annuler")}
          </ButtonLink>
          <Button type="submit" form={FORM_ID} size="lg" disabled={submitting} className="flex-1 px-8">
            {label}
          </Button>
        </div>
      }
    >
      <BackLink to={backTo}>{t("Boxeurs")}</BackLink>
      <ScreenTitle
        title={t("Ajouter un boxeur")}
        subtitle={t("Ajouté à l'interclub uniquement.")}
        desktopSubtitle={t("Il est ajouté au tableau de l'interclub uniquement.")}
      />
      <FormCard id={FORM_ID} onSubmit={(e) => void submit(e)} className="min-[900px]:w-190 min-[900px]:self-start">
        <ChoiceGroup
          label={t("Club")}
          value={selectedClub}
          onChange={setClubId}
          options={interclub.clubs.map((c) => ({
            value: c.id,
            label: (
              <>
                <span className="min-[900px]:hidden">{shortClubName(c.name)}</span>
                <span className="hidden min-[900px]:inline">{c.name}</span>
              </>
            ),
          }))}
        />
        <div className="flex gap-2.5 min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:gap-4">
          <TextField className="flex-1" label={t("Prénom")} value={firstName} onChange={(e) => setFirstName(e.target.value)} error={errors.firstName} autoComplete="off" />
          <TextField className="flex-1" label={t("Nom")} value={lastName} onChange={(e) => setLastName(e.target.value)} error={errors.lastName} autoComplete="off" />
        </div>
        <ChoiceGroup label={t("Sexe")} options={SEXES} value={sex} onChange={setSex} error={errors.sex} />
        <div className="flex gap-2.5 min-[900px]:grid min-[900px]:grid-cols-3 min-[900px]:gap-4">
          <TextField className="flex-1" label={t("Âge (ans)")} inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} error={errors.age} />
          <TextField className="flex-1" label={t("Poids (kg)")} inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} error={errors.weight} />
          <TextField className="flex-1" label={t("Nombre de confrontations")} inputMode="numeric" value={fights} onChange={(e) => setFights(e.target.value)} error={errors.fights} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="boxer-note">
            {t("Note de l'entraîneur")} <span className="font-medium text-ink-muted">{t("(facultatif)")}</span>
          </label>
          <textarea
            id="boxer-note"
            maxLength={300}
            placeholder={t("Niveau technique, gaucher, blessure…")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        {failed && <StateMessage alert>{t("L'ajout a échoué. Réessaie dans un instant.")}</StateMessage>}
        <div className="hidden justify-end gap-3 min-[900px]:flex">
          <ButtonLink to={backTo} variant="secondary" size="lg" flat className="flex-none px-7 whitespace-nowrap">
            {t("Annuler")}
          </ButtonLink>
          <Button type="submit" size="lg" disabled={submitting} className="flex-none px-8 whitespace-nowrap">
            {label}
          </Button>
        </div>
      </FormCard>
    </InterclubScreen>
  );
}

export default InterclubAddBoxer;
