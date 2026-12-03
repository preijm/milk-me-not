import { describe, expect, it } from "vitest";
import { boardWindow } from "./boardWindow";
import type { AggregatedResult } from "@/hooks/useAggregatedResults";

const product = (id: string, avg: number, over: Partial<AggregatedResult> = {}): AggregatedResult => ({
  brand_id: "",
  brand_name: "Brand",
  product_id: id,
  product_name: id,
  is_barista: true,
  avg_rating: avg,
  count: 3,
  most_recent_date: "2026-11-01T00:00:00Z",
  ...over,
});

// Ten barista milks, p1 best (9.9) down to p10 (9.0).
const board = Array.from({ length: 10 }, (_, i) => product(`p${i + 1}`, 9.9 - i * 0.1));

describe("boardWindow", () => {
  it("centres the product with two either side", () => {
    const view = boardWindow(board, "p5", true)!;
    expect(view.rank).toBe(5);
    expect(view.total).toBe(10);
    expect(view.rows.map((r) => r.rank)).toEqual([3, 4, 5, 6, 7]);
    expect(view.rows.find((r) => r.isSelf)?.result.product_id).toBe("p5");
  });

  it("still shows five rows at the top and the bottom of the board", () => {
    expect(boardWindow(board, "p1", true)!.rows.map((r) => r.rank)).toEqual([1, 2, 3, 4, 5]);
    expect(boardWindow(board, "p10", true)!.rows.map((r) => r.rank)).toEqual([6, 7, 8, 9, 10]);
  });

  it("ranks a barista milk only among barista milks", () => {
    const mixed = [product("oat", 9.95, { is_barista: false }), ...board];
    expect(boardWindow(mixed, "p1", true)!.rank).toBe(1);
    expect(boardWindow(mixed, "p1", false)!.rank).toBe(2);
  });

  it("gives a product with one rating no place, and shows the top instead", () => {
    const lonely = [...board, product("new", 10, { count: 1 })];
    const view = boardWindow(lonely, "new", true)!;
    expect(view.rank).toBeNull();
    expect(view.rows.map((r) => r.result.product_id)).toEqual(["p1", "p2", "p3"]);
  });

  it("has nothing to show on an empty board", () => {
    expect(boardWindow([], "p1", true)).toBeNull();
  });
});
