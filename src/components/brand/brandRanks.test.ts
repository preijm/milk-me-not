import { describe, it, expect } from "vitest";
import { brandRanks } from "./brandRanks";
import type { BrandSummary } from "./brandSummary";

const row = (brand: string, avg: number, n: number): BrandSummary => ({
  brand,
  avg,
  n,
  products: 1,
  min: avg,
  max: avg,
  latest: null,
});

// Real catalogue names, so the owner-kind board reads the real brand facts:
// Vemondo, Jumbo and AH Terra are own-labels, Alpro and Oatly are not.
const board = [
  row("Alpro", 7.9, 50),
  row("Oatly!", 7.1, 34),
  row("AH Terra", 6.5, 24),
  row("Jumbo", 8.2, 16),
  row("Vemondo", 8.2, 9),
  row("Vega Mill", 8.3, 1),
];

const find = (brand: string, key: string) => brandRanks(board, brand).find((r) => r.key === key);

describe("brandRanks", () => {
  it("places every brand by score, ties going to the better-attested one", () => {
    expect(find("Vega Mill", "score")).toMatchObject({ rank: 1, total: 6, noun: "brands" });
    expect(find("Jumbo", "score")?.rank).toBe(2);
    expect(find("Vemondo", "score")?.rank).toBe(3);
  });

  it("places it by how much it is drunk here", () => {
    expect(find("Alpro", "ratings")).toMatchObject({ rank: 1, total: 6 });
    expect(find("Vega Mill", "ratings")?.rank).toBe(6);
  });

  it("ranks an own-label against the other supermarkets, not against Oatly", () => {
    expect(find("AH Terra", "kind:own-label")).toMatchObject({ rank: 3, total: 3, noun: "supermarket own-labels" });
    expect(find("AH Terra", "kind:own-label")?.href).toBe("/brands?kind=own-label&sortColumn=score&sortDir=desc");
  });

  it("drops a board of one and a brand with no recorded owner gets no kind board", () => {
    // Alpro is the only "group" brand on this board.
    expect(find("Alpro", "kind:group")).toBeUndefined();
    expect(find("Vega Mill", "kind:independent")).toBeUndefined();
  });

  it("returns nothing for a brand that is not on the board", () => {
    expect(brandRanks(board, "Nobody")).toEqual([]);
  });
});
