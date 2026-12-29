import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/atoms/Buttons";
import BackLink from "../../components/molecules/BackLink";
import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import ChipGroup from "../../components/molecules/form/ChipGroup";
import TextField from "../../components/molecules/form/TextField";
import ToggleRow from "../../components/molecules/form/ToggleRow";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import { getMyClub, updateMyClub } from "../../lib/club";
import type { MyClub } from "../../lib/club";
import { DISCIPLINES, disciplineLabel } from "../../lib/fighters";
import type { Discipline } from "../../lib/fighters";
import { FEDERATIONS, disciplinesOf } from "../onboarding/club/clubForm";
import ClubShell from "../search/ClubShell";
import { t } from "../../i18n";

const PHONE_CHARS = /^\+?[\d\s.\-()]+$/;
const toDiscipline = (label: string) => DISCIPLINES.find((d) => d.label === label)!.value;

/** « Modifier mon club » : les informations saisies à l'inscription, sauf l'e-mail de connexion. */
function EditClub() {
  const club = useAsync(getMyClub, "me");

  if (club.status !== "done") {
    return (
      <ClubShell compactTop>
        <BackLink to="/profil">{t("Mon club")}</BackLink>
        {club.status === "loading" ? (
          <StateMessage>{t("Chargement des informations du club…")}</StateMessage>
        ) : (
          <StateMessage alert>{t("Impossible de charger les informations du club. Réessaie dans un instant.")}</StateMessage>
        )}
      </ClubShell>
    );
  }
  return <EditClubForm club={club.data} />;
}

function EditClubForm({ club }: { club: MyClub }) {
  const navigate = useNavigate();
  const [name, setName] = useState(club.name);
  const [city, setCity] = useState(club.city);
  const [postalCode, setPostalCode] = useState(club.postalCode);
  const [federations, setFederations] = useState<string[]>(club.federations);
  const [disciplines, setDisciplines] = useState<string[]>(club.disciplines.map(disciplineLabel));
  const [firstName, setFirstName] = useState(club.contactFirstName);
  const [lastName, setLastName] = useState(club.contactLastName);
  const [phone, setPhone] = useState(club.contactPhone ?? "");
  const [whatsapp, setWhatsapp] = useState(club.phoneHasWhatsapp);
  const [shareEmail, setShareEmail] = useState(club.shareEmail);
  const [sharePhone, setSharePhone] = useState(club.sharePhone);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState<string>();

  const available = disciplinesOf(federations);
  const hasPhone = phone.trim() !== "";

  const validate = () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = t("Le nom du club doit faire au moins 2 caractères.");
    if (!city.trim()) e.city = t("Indique ta ville.");
    if (!/^\d{5}$/.test(postalCode)) e.postalCode = t("Le code postal doit contenir 5 chiffres.");
    if (federations.length === 0) e.federations = t("Choisis au moins une fédération.");
    else if (disciplines.length === 0) e.disciplines = t("Choisis au moins une discipline.");
    if (!firstName.trim()) e.firstName = t("Indique ton prénom.");
    if (!lastName.trim()) e.lastName = t("Indique ton nom.");
    const digits = phone.replace(/\D/g, "").length;
    if (hasPhone && !(PHONE_CHARS.test(phone.trim()) && digits >= 9 && digits <= 15)) e.phone = t("Ce numéro de téléphone n'est pas valide.");
    if (!shareEmail && !(sharePhone && hasPhone)) e.contacts = t("Garde au moins un moyen de contact actif : sans lui, l'autre club ne pourrait pas te joindre.");
    return e;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    setFailed(undefined);
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.scrollIntoView({ block: "center", behavior: "smooth" }));
      return;
    }
    setSubmitting(true);
    try {
      await updateMyClub({
        name: name.trim(),
        city: city.trim(),
        postalCode,
        disciplines: disciplines.map(toDiscipline) as Discipline[],
        federations,
        contactFirstName: firstName.trim(),
        contactLastName: lastName.trim(),
        contactPhone: hasPhone ? phone.trim() : null,
        phoneHasWhatsapp: hasPhone && whatsapp,
        shareEmail,
        sharePhone: hasPhone && sharePhone,
      });
      navigate("/profil");
    } catch (error) {
      setFailed(
        error instanceof ApiError && error.status === 400
          ? t("Certaines informations ne sont pas valides. Vérifie le formulaire.")
          : t("L'enregistrement a échoué. Réessaie dans un instant."),
      );
      setSubmitting(false);
    }
  };

  return (
    <ClubShell compactTop>
      <BackLink to="/profil">{t("Mon club")}</BackLink>
      <PageHeader title={t("Modifier mon club")} subtitle={t("Ton e-mail de connexion ({email}) ne change pas.", { email: club.email })} />
      <form noValidate onSubmit={(e) => void submit(e)} className="grid max-w-2xl grid-cols-2 gap-4">
        <TextField className="col-span-2" label={t("Nom du club")} type="text" value={name} error={errors.name} onChange={(e) => setName(e.target.value)} />
        <TextField label={t("Ville")} type="text" value={city} error={errors.city} onChange={(e) => setCity(e.target.value)} />
        <TextField
          label={t("Code postal")}
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          value={postalCode}
          error={errors.postalCode}
          onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, ""))}
        />
        <ChipGroup
          className="col-span-2"
          label={t("Fédérations")}
          hint={t("(plusieurs choix possibles)")}
          options={FEDERATIONS}
          value={federations}
          error={errors.federations}
          onChange={(next) => {
            // Une discipline disparaît quand plus aucune fédération choisie ne la regroupe.
            const allowed = disciplinesOf(next);
            setFederations(next);
            setDisciplines((d) => d.filter((x) => allowed.includes(x)));
          }}
        />
        {available.length > 0 && (
          <ChipGroup className="col-span-2" label={t("Disciplines enseignées")} hint={t("(plusieurs choix possibles)")} options={available} value={disciplines} error={errors.disciplines} onChange={setDisciplines} />
        )}

        <TextField label={t("Prénom du contact")} type="text" value={firstName} error={errors.firstName} onChange={(e) => setFirstName(e.target.value)} />
        <TextField label={t("Nom du contact")} type="text" value={lastName} error={errors.lastName} onChange={(e) => setLastName(e.target.value)} />
        <TextField
          className="col-span-2"
          label={t("Numéro de téléphone")}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          error={errors.phone}
          onChange={(e) => {
            const value = e.target.value;
            if (value.trim() === "") {
              setWhatsapp(false);
              setSharePhone(false);
            } else if (!hasPhone) setSharePhone(true);
            setPhone(value);
          }}
        />
        <label className="col-span-2 flex min-h-11 cursor-pointer items-center gap-3 text-[14px] leading-5 font-medium">
          <input type="checkbox" checked={whatsapp} disabled={!hasPhone} onChange={(e) => setWhatsapp(e.target.checked)} className="m-0 size-6 min-h-6 flex-none p-0 accent-corner-red" />
          <span>{t("Ce numéro a un compte WhatsApp")}</span>
        </label>
        <ToggleRow className="col-span-2 min-[900px]:col-span-1" title={t("E-mail")} subtitle={club.email} checked={shareEmail} onChange={setShareEmail} />
        <ToggleRow
          className="col-span-2 min-[900px]:col-span-1"
          title={t("Téléphone")}
          subtitle={hasPhone ? `${phone}${whatsapp ? t(" · aussi sur WhatsApp") : ""}` : t("Indique un numéro")}
          disabled={!hasPhone}
          checked={sharePhone && hasPhone}
          onChange={setSharePhone}
        />
        {errors.contacts && (
          <p role="alert" className="col-span-2 m-0 text-[14px] leading-5 font-bold text-red-deep">
            {errors.contacts}
          </p>
        )}

        {failed && (
          <div className="col-span-2">
            <StateMessage alert>{failed}</StateMessage>
          </div>
        )}
        <div className="col-span-2 flex items-center gap-4">
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? t("Enregistrement…") : t("Enregistrer")}
          </Button>
          <Button variant="subtle" type="button" onClick={() => navigate("/profil")}>
            {t("Annuler")}
          </Button>
        </div>
      </form>
    </ClubShell>
  );
}

export default EditClub;
