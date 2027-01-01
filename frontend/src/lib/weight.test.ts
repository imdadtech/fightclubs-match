import { describe, expect, it } from "vitest";
import { parseWeight, searchRange } from "./fighters";

describe("parseWeight", () => {
  it("accepte entiers et décimaux (virgule ou point)", () => {
    expect(parseWeight("71")).toBe(71);
    expect(parseWeight("63,5")).toBe(63.5);
    expect(parseWeight(" 63.5 ")).toBe(63.5);
  });
  it("refuse vide, texte et valeurs hors plage", () => {
    for (const bad of ["", "abc", "10", "250"]) expect(parseWeight(bad)).toBeNull();
  });
});

describe("searchRange", () => {
  it("lit le poids recherché et l'écart toléré, zéro compris", () => {
    expect(searchRange({ weight: "71", tolerance: "1,5" })).toEqual({ weight: 71, tolerance: 1.5 });
    expect(searchRange({ weight: "71", tolerance: "0" })).toEqual({ weight: 71, tolerance: 0 });
  });
  it("refuse une saisie incomplète ou hors plage", () => {
    expect(searchRange({ weight: "", tolerance: "2" })).toBeNull();
    expect(searchRange({ weight: "71", tolerance: "" })).toBeNull();
    expect(searchRange({ weight: "71", tolerance: "-1" })).toBeNull();
    expect(searchRange({ weight: "71", tolerance: "25" })).toBeNull();
  });
});
