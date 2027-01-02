import { describe, expect, it } from "vitest";
import { toPicks } from "./lineup";
import type { RosterEntry } from "./lineup";

const fighter: RosterEntry = { fighterId: "f1", memberId: null, firstName: "Yanis", lastName: "M", sex: "MALE", birthDate: "1999-09-02", weightKg: 71 };
const leisure: RosterEntry = { fighterId: null, memberId: "m1", firstName: "Lina", lastName: "B", sex: null, birthDate: null, weightKg: null };
const roster = [fighter, leisure];

describe("toPicks", () => {
  it("ne demande rien de plus pour un compétiteur", () => {
    expect(toPicks(roster, new Set(["f1"]), {})).toEqual({ boxers: [{ fighterId: "f1" }] });
  });
  it("signale un loisir dont il manque des infos", () => {
    expect(toPicks(roster, new Set(["f1", "m1"]), {})).toEqual({ incomplete: ["m1"] });
  });
  it("envoie les infos saisies d'un loisir", () => {
    expect(toPicks(roster, new Set(["m1"]), { m1: { sex: "FEMALE", birthDate: "2001-03-04", weight: "57,5" } })).toEqual({
      boxers: [{ memberId: "m1", sex: "FEMALE", birthDate: "2001-03-04", weightKg: 57.5 }],
    });
  });
});
