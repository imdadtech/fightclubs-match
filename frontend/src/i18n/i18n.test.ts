import { describe, expect, it } from "vitest";
import en from "./en";
import es from "./es";

// Tout le code de l'application, lu comme du texte.
const sources = import.meta.glob<string>(["../**/*.{ts,tsx}", "!../**/*.test.*", "!../i18n/*.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
});

/** Phrases passées telles quelles à `t`, `tx` ou `plural`. */
const used = Object.values(sources).flatMap((code) => [
  ...[...code.matchAll(/\b(?:t|tx)\(\s*("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]) as string),
  ...[...code.matchAll(/\bplural\([^"]*?("(?:[^"\\]|\\.)*"),\s*("(?:[^"\\]|\\.)*")/g)].flatMap((m) => [
    JSON.parse(m[1]) as string,
    JSON.parse(m[2]) as string,
  ]),
]);

const placeholders = (text: string) => (text.match(/\{\w+\}|<\/?\w+>/g) ?? []).sort();

describe.each(Object.entries({ en, es }))("traductions %s", (_, dictionary) => {
  it("couvrent toutes les phrases du code", () => {
    expect(used.length).toBeGreaterThan(500);
    expect(used.filter((key) => !(key in dictionary))).toEqual([]);
  });

  it("gardent les mêmes paramètres et balises", () => {
    for (const [key, value] of Object.entries(dictionary)) expect(placeholders(value), key).toEqual(placeholders(key));
  });
});
