import { describe, expect, it } from "vitest";
import { regionOf } from "./regions";

describe("regionOf", () => {
  it("déduit la région du département", () => {
    expect(regionOf("75011")).toBe("Île-de-France");
    expect(regionOf("69003")).toBe("Auvergne-Rhône-Alpes");
    expect(regionOf("13001")).toBe("Provence-Alpes-Côte d'Azur");
    expect(regionOf("35000")).toBe("Bretagne");
  });

  it("gère la Corse (20 pour 2A et 2B) et l'outre-mer", () => {
    expect(regionOf("20000")).toBe("Corse");
    expect(regionOf("20200")).toBe("Corse");
    expect(regionOf("97400")).toBe("La Réunion");
    expect(regionOf("98800")).toBe("Nouvelle-Calédonie");
  });

  it("couvre tous les départements métropolitains", () => {
    for (let d = 1; d <= 95; d++) expect(regionOf(`${String(d).padStart(2, "0")}000`), `département ${d}`).not.toBeNull();
  });

  it("renvoie null sans région connue", () => {
    expect(regionOf("98000")).toBeNull(); // Monaco
    expect(regionOf("7501")).toBeNull();
    expect(regionOf("")).toBeNull();
  });
});
