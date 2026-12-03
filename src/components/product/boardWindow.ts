import { isRanked, type AggregatedResult } from "@/hooks/useAggregatedResults";

/** Rows either side of this product. */
const REACH = 2;

export type BoardRow = { rank: number; result: AggregatedResult; isSelf: boolean };

export type BoardWindow = {
  /** This product's place, or null when it has too few ratings to hold one. */
  rank: number | null;
  total: number;
  rows: BoardRow[];
};

/**
 * The slice of the board to show. Five rows centred on this product, slid
 * inward at either end so the top and bottom still show five. A product
 * without a rank gets the top of its board instead.
 */
export const boardWindow = (
  results: AggregatedResult[],
  productId: string,
  baristaOnly: boolean,
): BoardWindow | null => {
  const board = results
    .filter((r) => isRanked(r) && (!baristaOnly || r.is_barista))
    .sort((a, b) => b.avg_rating - a.avg_rating || b.count - a.count);

  if (board.length === 0) return null;

  const at = board.findIndex((r) => r.product_id === productId);
  const size = Math.min(board.length, REACH * 2 + 1);
  const start = at === -1 ? 0 : Math.max(0, Math.min(at - REACH, board.length - size));
  const slice = board.slice(start, start + (at === -1 ? Math.min(3, size) : size));

  return {
    rank: at === -1 ? null : at + 1,
    total: board.length,
    rows: slice.map((result, i) => ({ rank: start + i + 1, result, isSelf: result.product_id === productId })),
  };
};
