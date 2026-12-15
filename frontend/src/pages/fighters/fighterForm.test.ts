import { describe, expect, it } from "vitest";
import { initialFighterForm, toFighterInput, validateIdentity, validateProfile } from "./fighterForm";
import type { FighterForm } from "./fighterForm";

const valid: FighterForm = {
  ...initialFighterForm,
  firstName: " Rayan ",
  lastName: "Kaci",
  birthDate: "1999-09-02",
  weights: [81, 71],
  height: "183",
  boxingYears: "6",
  federations: ["FFB", "FFKMDA"],
  disciplines: ["BOXE_ANGLAISE", "MUAY_THAI"],
  records: {
    BOXE_ANGLAISE: { fights: "7", wins: "5", koWins: "2", tkoWins: "1" },
    MUAY_THAI: { fights: "3", wins: "2", koWins: "0", tkoWins: "0" },
  },
};

describe("validateIdentity", () => {
  it("accepte une fiche complète", () => {
    expect(validateIdentity(valid, false)).toEqual({});
  });

  it("exige prénom, nom, date de naissance et une catégorie de poids", () => {
    const errors = validateIdentity(initialFighterForm, false);
    expect(Object.keys(errors).sort()).toEqual(["birthDate", "firstName", "lastName", "weights"]);
  });

  it("la taille est facultative mais bornée", () => {
    expect(validateIdentity({ ...valid, height: "" }, false)).toEqual({});
    expect(validateIdentity({ ...valid, height: "50" }, false).height).toBeDefined();
  });

  it("refuse une date dans le futur", () => {
    expect(validateIdentity({ ...valid, birthDate: "2999-01-01" }, false).birthDate).toBeDefined();
  });

  it("le consentement n'est exigé que dans le parcours par lien", () => {
    expect(validateIdentity(valid, false)).toEqual({});
    expect(validateIdentity(valid, true).consent).toBeDefined();
    expect(validateIdentity({ ...valid, consent: true }, true)).toEqual({});
  });
});

describe("validateProfile", () => {
  it("exige au moins une fédération", () => {
    expect(validateProfile({ ...valid, federations: [], disciplines: [], records: {} }).federations).toBeDefined();
  });

  it("exige au moins une discipline", () => {
    expect(validateProfile({ ...valid, disciplines: [], records: {} }).disciplines).toBeDefined();
  });

  it("les victoires ne dépassent pas les combats, discipline par discipline", () => {
    const errors = validateProfile({ ...valid, records: { ...valid.records, MUAY_THAI: { fights: "3", wins: "4", koWins: "0", tkoWins: "0" } } });
    expect(errors["wins:MUAY_THAI"]).toBeDefined();
    expect(errors["wins:BOXE_ANGLAISE"]).toBeUndefined();
  });

  it("les victoires par KO + TKO ne dépassent pas les victoires", () => {
    const errors = validateProfile({ ...valid, records: { ...valid.records, BOXE_ANGLAISE: { fights: "7", wins: "5", koWins: "3", tkoWins: "3" } } });
    expect(errors["koWins:BOXE_ANGLAISE"]).toBeDefined();
    expect(errors["koWins:MUAY_THAI"]).toBeUndefined();
  });

  it("exige le nombre d'années de boxe", () => {
    expect(validateProfile({ ...valid, boxingYears: "" }).boxingYears).toBeDefined();
    expect(validateProfile({ ...valid, boxingYears: "0" }).boxingYears).toBeUndefined();
  });
});

describe("toFighterInput", () => {
  it("nettoie et convertit la saisie pour l'API", () => {
    expect(toFighterInput(valid)).toEqual({
      firstName: "Rayan",
      lastName: "Kaci",
      birthDate: "1999-09-02",
      sex: "MALE",
      weightClassesKg: [71, 81],
      heightCm: 183,
      boxingYears: 6,
      records: [
        { discipline: "BOXE_ANGLAISE", fights: 7, wins: 5, koWins: 2, tkoWins: 1 },
        { discipline: "MUAY_THAI", fights: 3, wins: 2, koWins: 0, tkoWins: 0 },
      ],
    });
  });

  it("taille vide → null, palmarès vide → 0", () => {
    const input = toFighterInput({ ...valid, height: "", records: { BOXE_ANGLAISE: { fights: "", wins: "", koWins: "", tkoWins: "" } }, disciplines: ["BOXE_ANGLAISE"] });
    expect(input.heightCm).toBeNull();
    expect(input.records).toEqual([{ discipline: "BOXE_ANGLAISE", fights: 0, wins: 0, koWins: 0, tkoWins: 0 }]);
  });
});
