import { expect, it } from "vitest";
import { periodStart } from "./attendance";

it("fait commencer la saison en septembre", () => {
  expect(periodStart("season", new Date(2026, 11, 27))).toBe("2026-09-01");
  expect(periodStart("season", new Date(2027, 7, 31))).toBe("2026-09-01");
  expect(periodStart("month", new Date(2027, 0, 5))).toBe("2027-01-01");
  expect(periodStart("all")).toBeUndefined();
});
