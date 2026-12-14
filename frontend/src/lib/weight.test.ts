import { describe, expect, it } from "vitest";
import { parseWeight } from "./fighters";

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
