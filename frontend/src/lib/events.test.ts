import { describe, expect, it } from "vitest";
import { countdown, daysUntil, eventTypeLabel, impressionsLabel, isWindowed, phaseLabel, visibleFromDate } from "./events";
import { scaledSize } from "./image";

const now = new Date(2026, 11, 7, 15, 30); // 7 décembre 2026, en journée

describe("daysUntil / countdown", () => {
  it("compte les jours à partir d'aujourd'hui, quelle que soit l'heure", () => {
    expect(daysUntil("2026-12-07", now)).toBe(0);
    expect(daysUntil("2026-12-14", now)).toBe(7);
    expect(daysUntil("2026-12-06", now)).toBe(-1);
  });

  it("formule la proximité en français", () => {
    expect(countdown("2026-12-07", now)).toBe("Aujourd'hui");
    expect(countdown("2026-12-08", now)).toBe("Demain");
    expect(countdown("2026-12-12", now)).toBe("Dans 5 jours");
    expect(countdown("2026-12-01", now)).toBe("");
  });
});

describe("phaseLabel", () => {
  it("dit au club quand son événement sera mis en avant", () => {
    expect(phaseLabel({ phase: "scheduled", visibleFrom: "2026-12-20" })).toBe("Programmé · dès le 20 décembre");
    expect(phaseLabel({ phase: "live", visibleFrom: "2026-12-01" })).toBe("Mis en avant");
    expect(phaseLabel({ phase: "past", visibleFrom: "2026-12-01" })).toBe("Terminé");
  });

  it("nomme les types d'événement", () => {
    expect(eventTypeLabel("TOURNAMENT")).toBe("Tournoi");
  });
});

describe("scaledSize", () => {
  it("réduit une grande image en gardant ses proportions", () => {
    expect(scaledSize(2800, 1400)).toEqual({ width: 1400, height: 700 });
    expect(scaledSize(1000, 3000)).toEqual({ width: 467, height: 1400 });
  });

  it("n'agrandit pas une petite image", () => {
    expect(scaledSize(800, 600)).toEqual({ width: 800, height: 600 });
  });
});

describe("visibleFromDate", () => {
  it("remonte de 7 jours, y compris à cheval sur deux mois", () => {
    expect(visibleFromDate("2026-12-12")).toBe("2026-12-05");
    expect(visibleFromDate("2027-01-03")).toBe("2026-12-27");
  });
});

describe("isWindowed", () => {
  it("applique la fenêtre de 7 jours aux galas et tournois, pas aux stages", () => {
    expect(isWindowed("GALA")).toBe(true);
    expect(isWindowed("TOURNAMENT")).toBe(true);
    expect(isWindowed("STAGE")).toBe(false);
  });
});

describe("impressionsLabel", () => {
  it("accorde le pluriel", () => {
    expect(impressionsLabel(0)).toBe("0 impression");
    expect(impressionsLabel(1)).toBe("1 impression");
    expect(impressionsLabel(12)).toBe("12 impressions");
  });
});
