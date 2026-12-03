import { describe, expect, it } from "vitest";
import { buildGrowth } from "./useStoryHome";

const now = new Date("2023-03-15T12:00:00Z");

describe("buildGrowth", () => {
  it("returns nothing when no product has been rated", () => {
    expect(buildGrowth([], now)).toEqual([]);
  });

  it("keeps a running total by the month each product was first rated", () => {
    expect(
      buildGrowth(["2022-12-04T00:00:00Z", "2022-12-31T10:00:00Z", "2023-02-01T00:00:00Z"], now),
    ).toEqual([
      { month: "2022-12", total: 2 },
      { month: "2023-01", total: 2 },
      { month: "2023-02", total: 3 },
      { month: "2023-03", total: 3 },
    ]);
  });

  it("runs to the current month even when nothing was added lately", () => {
    const points = buildGrowth(["2022-11-20T00:00:00Z"], now);
    expect(points.at(-1)).toEqual({ month: "2023-03", total: 1 });
    expect(points).toHaveLength(5);
  });
});
