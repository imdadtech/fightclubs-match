import { FEDERATION_DISCIPLINES } from "../onboarding/club/clubForm";
import { disciplineLabel } from "../../lib/fighters";
import type { Discipline, FighterDetails, FighterInput, Sex } from "../../lib/fighters";
import { t } from "../../i18n";

export interface RecordFields {
  fights: string;
  wins: string;
  /** Parmi les victoires : par KO et par TKO. */
  koWins: string;
  tkoWins: string;
}

/** Saisie du formulaire « fiche combattant » (les nombres restent des chaînes tant qu'on tape). */
export interface FighterForm {
  firstName: string;
  lastName: string;
  /** « 1999-09-02 » (champ date natif) */
  birthDate: string;
  sex: Sex;
  weights: number[];
  height: string;
  /** Nombre total d'années de boxe. */
  boxingYears: string;
  /** Fédérations du combattant (interface seulement) : elles déterminent les disciplines proposées. */
  federations: string[];
  disciplines: Discipline[];
  /** Un palmarès par discipline cochée. */
  records: Partial<Record<Discipline, RecordFields>>;
  /** Parcours par lien : le combattant accepte que son club utilise sa fiche. */
  consent: boolean;
}

export const initialFighterForm: FighterForm = {
  firstName: "",
  lastName: "",
  birthDate: "",
  sex: "MALE",
  weights: [],
  height: "",
  boxingYears: "",
  federations: [],
  disciplines: [],
  records: {},
  consent: false,
};

export type FighterFormErrors = Partial<
  Record<"firstName" | "lastName" | "birthDate" | "weights" | "height" | "boxingYears" | "federations" | "disciplines" | "consent", string>
> &
  Partial<Record<`fights:${Discipline}` | `wins:${Discipline}` | `koWins:${Discipline}`, string>>;

export const EMPTY_RECORD: RecordFields = { fights: "", wins: "", koWins: "", tkoWins: "" };

const toInt = (value: string) => (value.trim() === "" ? 0 : Number.parseInt(value, 10));

/** Même plage que l'API : entre 10 et 80 ans, pas de date dans le futur. */
function validBirthDate(value: string, now = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const born = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(born.getTime())) return false;
  const age = (now.getTime() - born.getTime()) / (365.25 * 24 * 3600 * 1000);
  return age >= 10 && age <= 80;
}

/** Bornes du sélecteur de date (`min`/`max`) : 10 à 80 ans, donc ni année présente ni année future. */
export function birthDateBounds(now = new Date()): { min: string; max: string } {
  const iso = (years: number) => {
    const d = new Date(now);
    d.setFullYear(d.getFullYear() - years);
    return d.toISOString().slice(0, 10);
  };
  return { min: iso(80), max: iso(10) };
}

/** Étape 2 : prénom, nom, date de naissance, au moins un poids ; la taille est facultative ; consentement si demandé. */
export function validateIdentity(form: FighterForm, requireConsent: boolean): FighterFormErrors {
  const errors: FighterFormErrors = {};
  if (!form.firstName.trim()) errors.firstName = t("Indique le prénom.");
  if (!form.lastName.trim()) errors.lastName = t("Indique le nom.");
  if (!form.birthDate) errors.birthDate = t("Indique la date de naissance.");
  else if (!validBirthDate(form.birthDate)) errors.birthDate = t("Cette date de naissance n'est pas valide.");
  if (form.weights.length === 0) errors.weights = t("Indique au moins un poids.");
  if (form.height.trim() !== "") {
    const height = Number(form.height);
    if (!Number.isInteger(height) || height < 100 || height > 250) errors.height = t("La taille doit être entre 100 et 250 cm.");
  }
  if (requireConsent && !form.consent) errors.consent = t("Coche cette case pour envoyer ta fiche.");
  return errors;
}

/**
 * Étape 1 : années de boxe, au moins une discipline, des victoires qui ne dépassent pas les combats, des KO + TKO
 * qui ne dépassent pas les victoires.
 */
export function validateProfile(form: FighterForm): FighterFormErrors {
  const errors: FighterFormErrors = {};
  if (form.boxingYears.trim() === "") errors.boxingYears = t("Indique depuis combien d'années il boxe.");
  else if (Number(form.boxingYears) > 60) errors.boxingYears = t("Le nombre d'années ne peut pas dépasser 60.");
  if (form.federations.length === 0) errors.federations = t("Choisis au moins une fédération.");
  else if (form.disciplines.length === 0) errors.disciplines = t("Choisis au moins une discipline.");
  for (const discipline of form.disciplines) {
    const record = form.records[discipline] ?? EMPTY_RECORD;
    if (toInt(record.wins) > toInt(record.fights)) {
      errors[`wins:${discipline}`] = t("Les victoires ne peuvent pas dépasser le nombre de combats.");
    } else if (toInt(record.koWins) + toInt(record.tkoWins) > toInt(record.wins)) {
      errors[`koWins:${discipline}`] = t("Les victoires par KO et TKO ne peuvent pas dépasser le nombre de victoires.");
    }
  }
  return errors;
}

/** Corps attendu par l'API (`POST /fighters` ou `POST /invites/:token`). */
export function toFighterInput(form: FighterForm): FighterInput {
  return {
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    birthDate: form.birthDate,
    sex: form.sex,
    weightClassesKg: [...form.weights].sort((a, b) => a - b),
    heightCm: form.height.trim() === "" ? null : Number(form.height),
    boxingYears: toInt(form.boxingYears),
    records: form.disciplines.map((discipline) => {
      const record = form.records[discipline] ?? EMPTY_RECORD;
      return {
        discipline,
        fights: toInt(record.fights),
        wins: toInt(record.wins),
        koWins: toInt(record.koWins),
        tkoWins: toInt(record.tkoWins),
      };
    }),
  };
}

/** Fédérations qui regroupent les disciplines données (la fédération n'est pas stockée : elle se déduit des disciplines). */
export const federationsOf = (disciplines: Discipline[]) =>
  Object.keys(FEDERATION_DISCIPLINES).filter((f) => disciplines.some((d) => FEDERATION_DISCIPLINES[f].includes(disciplineLabel(d))));

/** Pré-remplit le formulaire avec la fiche existante d'un combattant (modification). */
export function formFromFighter(f: FighterDetails): FighterForm {
  return {
    ...initialFighterForm,
    firstName: f.firstName,
    lastName: f.lastName,
    birthDate: f.birthDate,
    sex: f.sex,
    weights: [...f.weightClassesKg],
    height: f.heightCm === null ? "" : String(f.heightCm),
    boxingYears: f.boxingYears === null ? "" : String(f.boxingYears),
    federations: federationsOf(f.records.map((r) => r.discipline)),
    disciplines: f.records.map((r) => r.discipline),
    records: Object.fromEntries(
      f.records.map((r) => [
        r.discipline,
        { fights: String(r.fights), wins: String(r.wins), koWins: String(r.koWins), tkoWins: String(r.tkoWins) },
      ]),
    ),
  };
}
