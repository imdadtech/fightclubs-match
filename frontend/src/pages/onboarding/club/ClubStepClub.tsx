import ChipGroup from "../../../components/molecules/form/ChipGroup";
import TextField from "../../../components/molecules/form/TextField";
import { FEDERATIONS, disciplinesOf } from "./clubForm";
import type { StepProps } from "./types";
import { t } from "../../../i18n";

function ClubStepClub({ form, update, errors, touch }: StepProps) {
  const available = disciplinesOf(form.federations);

  return (
    <>
      <TextField
        className="col-span-2"
        label={t("Nom du club")}
        type="text"
        value={form.clubName}
        error={errors.clubName}
        onBlur={() => touch("clubName")}
        onChange={(e) => update({ clubName: e.target.value })}
      />
      <TextField
        label={t("Ville")}
        type="text"
        value={form.city}
        error={errors.city}
        onBlur={() => touch("city")}
        onChange={(e) => update({ city: e.target.value })}
      />
      <TextField
        label={t("Code postal")}
        type="text"
        inputMode="numeric"
        autoComplete="postal-code"
        value={form.postalCode}
        error={errors.postalCode}
        onBlur={() => touch("postalCode")}
        onChange={(e) => update({ postalCode: e.target.value.replace(/\D/g, "") })}
      />
      <ChipGroup
        className="col-span-2"
        label={t("Fédérations")}
        hint={t("(plusieurs choix possibles)")}
        options={FEDERATIONS}
        value={form.federations}
        error={errors.federations}
        onChange={(federations) => {
          // Une discipline disparaît quand plus aucune fédération choisie ne la regroupe ; sinon on ne touche pas au champ
          // (il serait marqué « touché » et afficherait son erreur trop tôt).
          const allowed = disciplinesOf(federations);
          const kept = form.disciplines.filter((d) => allowed.includes(d));
          update(kept.length === form.disciplines.length ? { federations } : { federations, disciplines: kept }, { touch: true });
        }}
      />
      {available.length > 0 && (
        <ChipGroup
          className="col-span-2"
          label={t("Disciplines enseignées")}
          hint={t("(plusieurs choix possibles)")}
          options={available}
          value={form.disciplines}
          error={errors.disciplines}
          onChange={(disciplines) => update({ disciplines }, { touch: true })}
        />
      )}
    </>
  );
}

export default ClubStepClub;
