import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { RecentRatings, TILE_LIMIT } from "./RecentRatings";
import type { MilkTestResult } from "@/types/milk-test";

// The dialog's likes and comments talk to the database; what is tested here is
// what the tiles and the dialog say, not engagement.
vi.mock("@/components/feed/useFeedItemState", () => ({
  useFeedItemState: () => ({
    user: null,
    isOwnPost: false,
    likes: [],
    comments: [],
    isLiked: false,
    showComments: false,
    setShowComments: vi.fn(),
    likeMutation: { isPending: false },
    commentMutation: { isPending: false },
    handleLike: vi.fn(),
    handleComment: vi.fn(),
    handleEdit: vi.fn(),
  }),
}));

const rating = (over: Partial<MilkTestResult> = {}): MilkTestResult => ({
  id: "r1",
  created_at: "2026-11-01T10:00:00Z",
  rating: 9.5,
  drink_preference: "coffee",
  price_quality_ratio: "fair_price",
  shop_name: "Albert Heijn",
  country_code: "NL",
  username: "ilva",
  notes: "Silky in a flat white",
  brand_name: "Alpro",
  product_name: "Coconut",
  ...over,
});

const draw = (ratings: MilkTestResult[], isAuthed = true, onJoin = vi.fn()) =>
  render(
    <MemoryRouter>
      <RecentRatings ratings={ratings} isAuthed={isAuthed} onJoin={onJoin} />
    </MemoryRouter>,
  );

describe("RecentRatings", () => {
  it("shows a member each rating with its name, score and note", () => {
    draw([rating()]);
    const tile = screen.getByRole("button", { name: /open the 9.5 rating by ilva/i });
    expect(within(tile).getByText("ilva")).toBeInTheDocument();
    expect(within(tile).getByText(/silky in a flat white/i)).toBeInTheDocument();
  });

  it("shows a visitor the score and note but never a name", () => {
    draw([rating({ username: null, nameHidden: true })], false);
    const tile = screen.getByRole("button", { name: /open the 9.5 rating$/i });
    expect(within(tile).getByText(/silky in a flat white/i)).toBeInTheDocument();
    expect(screen.queryByText("ilva")).not.toBeInTheDocument();
  });

  it("asks a visitor to join, and not a member", async () => {
    const onJoin = vi.fn();
    draw([rating({ nameHidden: true, username: null })], false, onJoin);
    fireEvent.click(screen.getByRole("button", { name: /join free/i }));
    expect(onJoin).toHaveBeenCalled();

    draw([rating({ id: "r2" })], true);
    expect(screen.getAllByRole("button", { name: /join free/i })).toHaveLength(1);
  });

  it("opens the rating's details: how it was drunk, where it was bought, the price call", async () => {
    draw([rating()]);
    fireEvent.click(screen.getByRole("button", { name: /open the 9.5 rating/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("How they drank it")).toBeInTheDocument();
    expect(within(dialog).getByText("Albert Heijn, Netherlands")).toBeInTheDocument();
    expect(within(dialog).getByText(/fair price/i)).toBeInTheDocument();
  });

  it("leaves out facts the rater did not give", async () => {
    draw([rating({ price_quality_ratio: null, shop_name: null, country_code: null })]);
    fireEvent.click(screen.getByRole("button", { name: /open the 9.5 rating/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByText("Bought at")).not.toBeInTheDocument();
    expect(within(dialog).queryByText("Price for what you get")).not.toBeInTheDocument();
  });

  it("draws no tile for the built page's scores-only rows, which have no id", () => {
    draw([rating({ id: "" }), rating({ id: "r2", rating: 8.1 })]);
    expect(screen.getAllByRole("button", { name: /open the/i })).toHaveLength(1);
  });

  it(`shows ${TILE_LIMIT} tiles, then the rest on request`, async () => {
    const many = Array.from({ length: TILE_LIMIT + 3 }, (_, i) => rating({ id: `r${i}`, rating: 7 + i * 0.1 }));
    draw(many);
    expect(screen.getAllByRole("button", { name: /open the/i })).toHaveLength(TILE_LIMIT);
    fireEvent.click(screen.getByRole("button", { name: `Show all ${TILE_LIMIT + 3} ratings` }));
    expect(screen.getAllByRole("button", { name: /open the/i })).toHaveLength(TILE_LIMIT + 3);
  });
});
