import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { MilkTestResult } from "@/types/milk-test";

// The cards are not what is under test here; keep them cheap.
vi.mock("./FeedGrid", () => ({
  FeedGrid: ({ items }: { items: MilkTestResult[] }) => <div data-testid="grid">{items.length} cards</div>,
}));
vi.mock("./FeedMobileStream", () => ({
  FeedMobileStream: ({ items }: { items: MilkTestResult[] }) => <div data-testid="grid">{items.length} cards</div>,
}));

vi.mock("@/components/home/useStoryHome", () => ({
  useStoryHome: () => ({ data: { totalRatings: 374 } }),
}));

const { FeedContent } = await import("./FeedContent");

const items = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `t${i}`, rating: 8, created_at: "2026-11-01T10:00:00Z" }) as MilkTestResult);

const draw = (n: number, isAuthenticated: boolean) =>
  render(
    <MemoryRouter>
      <FeedContent items={items(n)} isLoading={false} isAuthenticated={isAuthenticated} variant="desktop" />
    </MemoryRouter>,
  );

describe("FeedContent", () => {
  it("ends a visitor's feed on the invitation to join, not on 'show more'", () => {
    draw(9, false);
    expect(screen.getByText(/that was 9 of 374 ratings/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /join free/i })).toHaveAttribute("href", "/auth");
    expect(screen.getByRole("link", { name: /log in/i })).toHaveAttribute("href", "/auth");
    expect(screen.queryByRole("button", { name: /show \d+ more/i })).not.toBeInTheDocument();
  });

  it("lets a member page through the stream", () => {
    draw(20, true);
    expect(screen.getByText("9 cards")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /show 9 more/i })).toBeInTheDocument();
    expect(screen.queryByText(/members see the rest/i)).not.toBeInTheDocument();
  });
});
