import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { RecentRatings, TILE_LIMIT } from "./RecentRatings";
import type { MilkTestResult } from "@/types/milk-test";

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
      <RecentRatings ratings={ratings} isAuthed={isAuthed} onJoin={onJoin} onRate={vi.fn()} />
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

  it("opens the rating's details: how it was drunk, the shop, the country, the price call", async () => {
    draw([rating()]);
    fireEvent.click(screen.getByRole("button", { name: /open the 9.5 rating/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Drank it")).toBeInTheDocument();
    expect(within(dialog).getByText("Albert Heijn")).toBeInTheDocument();
    expect(within(dialog).getByText("Netherlands")).toBeInTheDocument();
    expect(within(dialog).getByText("Fair price")).toBeInTheDocument();
  });

  it("keeps likes and comments on the feed, out of the dialog", async () => {
    draw([rating()]);
    fireEvent.click(screen.getByRole("button", { name: /open the 9.5 rating/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByText(/likes/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/comments/i)).not.toBeInTheDocument();
  });

  it("gives a hidden rater no initial in the dialog", async () => {
    draw([rating({ username: null, nameHidden: true })], false);
    fireEvent.click(screen.getByRole("button", { name: /open the 9.5 rating/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByText("M")).not.toBeInTheDocument();
    expect(within(dialog).getByText("Name visible to members")).toBeInTheDocument();
  });

  it("leaves out facts the rater did not give", async () => {
    draw([rating({ price_quality_ratio: null, shop_name: null, country_code: null })]);
    fireEvent.click(screen.getByRole("button", { name: /open the 9.5 rating/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByText("Bought at")).not.toBeInTheDocument();
    expect(within(dialog).queryByText("Price verdict")).not.toBeInTheDocument();
  });

  it("draws no tile for the built page's scores-only rows, which have no id", () => {
    draw([rating({ id: "" }), rating({ id: "r2", rating: 8.1 })]);
    expect(screen.getAllByRole("button", { name: /open the/i })).toHaveLength(1);
  });

  it("offers the reader a tile of their own, first", () => {
    const onRate = vi.fn();
    render(
      <MemoryRouter>
        <RecentRatings ratings={[rating()]} isAuthed onJoin={vi.fn()} onRate={onRate} />
      </MemoryRouter>,
    );
    const tiles = screen.getAllByRole("listitem");
    expect(within(tiles[0]).getByText("Rate it yourself")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /rate it yourself/i }));
    expect(onRate).toHaveBeenCalled();
  });

  it("offers a change instead when the reader already rated the carton", () => {
    render(
      <MemoryRouter>
        <RecentRatings ratings={[rating()]} isAuthed onJoin={vi.fn()} onRate={vi.fn()} hasRated />
      </MemoryRouter>,
    );
    expect(screen.getByRole("button", { name: /change your rating/i })).toBeInTheDocument();
    expect(screen.queryByText("Rate it yourself")).not.toBeInTheDocument();
  });

  it("does not repeat the score in a tile with no photo", () => {
    draw([rating({ picture_path: null })]);
    const tile = screen.getByRole("button", { name: /open the 9.5 rating/i });
    expect(within(tile).getAllByText("9.5")).toHaveLength(1);
  });

  it(`shows ${TILE_LIMIT} tiles, then the rest on request`, async () => {
    const many = Array.from({ length: TILE_LIMIT + 3 }, (_, i) => rating({ id: `r${i}`, rating: 7 + i * 0.1 }));
    draw(many);
    expect(screen.getAllByRole("button", { name: /open the/i })).toHaveLength(TILE_LIMIT);
    fireEvent.click(screen.getByRole("button", { name: `Show all ${TILE_LIMIT + 3} ratings` }));
    expect(screen.getAllByRole("button", { name: /open the/i })).toHaveLength(TILE_LIMIT + 3);
  });
});
