import { describe, expect, it } from "vitest";
import { countByPractice, matchesPractice, periodStart } from "./attendance";

it("fait commencer la saison en septembre", () => {
  expect(periodStart("season", new Date(2026, 11, 27))).toBe("2026-09-01");
  expect(periodStart("season", new Date(2027, 7, 31))).toBe("2026-09-01");
  expect(periodStart("month", new Date(2027, 0, 5))).toBe("2027-01-01");
  expect(periodStart("all")).toBeUndefined();
});

describe("pratique des adhérents", () => {
  it("compte les compétiteurs et les loisirs", () => {
    expect(countByPractice([true, false, false])).toEqual({ all: 3, competitors: 1, leisure: 2 });
  });

  it("filtre par pratique", () => {
    expect([true, false].filter((c) => matchesPractice(c, "competitors"))).toEqual([true]);
    expect([true, false].filter((c) => matchesPractice(c, "leisure"))).toEqual([false]);
    expect([true, false].filter((c) => matchesPractice(c, "all"))).toEqual([true, false]);
  });
});
