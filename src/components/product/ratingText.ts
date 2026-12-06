import type { MilkTestResult } from "@/types/milk-test";

/** What the byline says when the name is withheld — the feed's words. */
export const HIDDEN_NAME = "Milk Me Not member";

/** A handful of seeded rows carry an epoch placeholder instead of a real
    timestamp. "57 years ago" reads as broken, not old. */
const EARLIEST_PLAUSIBLE = new Date("2020-01-01").getTime();

export const validDate = (iso: string | null | undefined) => {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) || date.getTime() < EARLIEST_PLAUSIBLE ? null : date;
};

export const nameOf = (test: MilkTestResult) => (test.nameHidden ? HIDDEN_NAME : test.username || "Anonymous");

const regionNames = (() => {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    return null;
  }
})();

/** "DE" → "Germany". Falls back to the code itself if the browser cannot name it. */
export const countryName = (code: string | null | undefined) => {
  if (!code) return null;
  try {
    return regionNames?.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
};
