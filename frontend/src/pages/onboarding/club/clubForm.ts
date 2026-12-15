export interface ClubForm {
  clubName: string;
  disciplines: string[];
  city: string;
  postalCode: string;
  federations: string[];
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
  phoneHasWhatsapp: boolean;
  contacts: { email: boolean; phone: boolean };
  acceptedTerms: boolean;
  sharingConsent: boolean;
}

export const DISCIPLINES = ["Boxe anglaise", "Muay-thaï", "Kick-boxing", "K-1", "Savate boxe française", "Art martial", "MMA"];

/** Disciplines de chaque fédération : le club choisit sa fédération, puis parmi les disciplines qu'elle regroupe. */
export const FEDERATION_DISCIPLINES: Record<string, string[]> = {
  FFB: ["Boxe anglaise"],
  FFKMDA: ["Muay-thaï", "Kick-boxing", "K-1", "Art martial"],
  FFSBFDA: ["Savate boxe française"],
  FMMAF: ["MMA"],
};
export const FEDERATIONS = Object.keys(FEDERATION_DISCIPLINES);

/** Disciplines des fédérations choisies, dans l'ordre habituel (sans doublon). */
export const disciplinesOf = (federations: string[]) =>
  DISCIPLINES.filter((d) => federations.some((f) => FEDERATION_DISCIPLINES[f]?.includes(d)));

export const initialClubForm: ClubForm = {
  clubName: "",
  disciplines: [],
  city: "",
  postalCode: "",
  federations: [],
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  phone: "",
  phoneHasWhatsapp: false,
  contacts: { email: false, phone: false },
  acceptedTerms: false,
  sharingConsent: false,
};

/** Au moins un moyen de contact doit être actif (et utilisable) pour organiser un combat. */
export function hasActiveContact(form: ClubForm): boolean {
  // Formik transmet "" comme undefined à Yup : ne pas supposer que phone est une chaîne.
  const hasPhone = (form.phone ?? "").trim() !== "";
  return form.contacts.email || (form.contacts.phone && hasPhone);
}
