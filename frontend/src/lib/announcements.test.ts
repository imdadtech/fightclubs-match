import { describe, expect, it } from "vitest";
import { announcementTitle, closedLabel, criteriaLabel, formatDay, isUrgentDate, purseShort, responsesLabel } from "./announcements";
import type { Fighter } from "./fighters";

const none = { minFights: null, maxFights: null, minWins: null, maxLosses: null };
const yanis = { firstName: "Yanis", lastInitial: "M" } as Fighter;

describe("announcementTitle", () => {
  it("nomme le combattant d'une recherche, au passé une fois clôturée", () => {
    expect(announcementTitle({ kind: "SEEK", sparring: false, fighter: yanis, weightClassKg: 71, status: "ACTIVE" })).toBe("Yanis M. cherche un −71 kg");
    expect(announcementTitle({ kind: "SEEK", sparring: false, fighter: yanis, weightClassKg: 71, status: "CLOSED" })).toBe("Yanis M. cherchait un −71 kg");
  });
  it("décrit une proposition de combat sans combattant", () => {
    expect(announcementTitle({ kind: "OFFER", sparring: false, fighter: null, weightClassKg: 63.5, status: "ACTIVE" })).toBe("Recherche d'un −63,5 kg");
  });
});

describe("announcementTitle (sparring)", () => {
  it("annonce qu'on cherche un sparring", () => {
    expect(announcementTitle({ kind: "SEEK", sparring: true, fighter: yanis, weightClassKg: 71, status: "ACTIVE" })).toBe("Yanis M. cherche un sparring −71 kg");
    expect(announcementTitle({ kind: "OFFER", sparring: true, fighter: null, weightClassKg: 71, status: "ACTIVE" })).toBe("Recherche d'un sparring −71 kg");
  });
});

describe("criteriaLabel", () => {
  it("résume les critères", () => {
    expect(criteriaLabel({ ...none, minFights: 8 })).toBe("8 combats ou plus");
    expect(criteriaLabel({ ...none, minFights: 2, maxFights: 6 })).toBe("2 à 6 combats");
    expect(criteriaLabel({ ...none, maxFights: 1, maxLosses: 2 })).toBe("1 combat maximum · 2 défaites maximum");
    expect(criteriaLabel(none)).toBe("Sans critère");
  });
});

describe("formats", () => {
  it("réduit la bourse à son montant", () => {
    expect(purseShort("150 € de défraiement")).toBe("bourse 150 €");
    expect(purseShort("à discuter")).toBe("bourse à discuter");
  });
  it("formate la date du combat", () => {
    expect(formatDay("2026-12-12")).toBe("12 décembre");
    expect(formatDay("2026-12-12", true)).toBe("12 décembre 2026");
  });
  it("marque urgente une date à moins de 3 semaines", () => {
    const now = new Date(2026, 10, 30);
    expect(isUrgentDate("2026-12-12", now)).toBe(true);
    expect(isUrgentDate("2026-12-21", now)).toBe(false);
    expect(isUrgentDate("", now)).toBe(false);
  });
  it("compte les réponses et signale les nouvelles", () => {
    expect(responsesLabel({ responseCount: 0, newResponseCount: 0 })).toEqual({ text: "Aucune réponse", fresh: false });
    expect(responsesLabel({ responseCount: 1, newResponseCount: 0 })).toEqual({ text: "1 réponse", fresh: false });
    expect(responsesLabel({ responseCount: 3, newResponseCount: 2 })).toEqual({ text: "3 réponses · 2 nouvelles", fresh: true });
  });
  it("libelle la raison de clôture", () => {
    expect(closedLabel("FOUND")).toBe("Clôturée · adversaire trouvé");
    expect(closedLabel(null)).toBe("Clôturée");
  });
});
