import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { RatingsFeed } from "./RatingsFeed";
import type { MilkTestResult } from "@/types/milk-test";

const rating = (over: Partial<MilkTestResult> = {}): MilkTestResult => ({
  id: "r1",
  created_at: "2026-11-01T10:00:00Z",
  rating: 9.5,
  drink_preference: "cold",
  price_quality_ratio: "fair",
  username: "ilva",
  notes: "Very creamy",
  ...over,
});

describe("RatingsFeed", () => {
  // The score is public; the ratings behind it are for members. A visitor
  // used to get every row minus the name and note.
  it("shows a visitor no individual ratings, only how many there are", () => {
    render(<RatingsFeed ratings={[rating(), rating({ id: "r2", rating: 8.7 })]} isAuthed={false} onSignIn={vi.fn()} />);
    expect(screen.getByText(/members only/i)).toBeInTheDocument();
    expect(screen.getByText(/2 ratings behind this score/i)).toBeInTheDocument();
    expect(screen.queryByText("9.5")).not.toBeInTheDocument();
    expect(screen.queryByText(/cold/i)).not.toBeInTheDocument();
  });

  it("sends a visitor to log in", () => {
    const onSignIn = vi.fn();
    render(<RatingsFeed ratings={[rating()]} isAuthed={false} onSignIn={onSignIn} />);
    screen.getByRole("button", { name: /log in to read them/i }).click();
    expect(onSignIn).toHaveBeenCalled();
  });

  it("shows a member every rating with its name and note", () => {
    render(<RatingsFeed ratings={[rating()]} isAuthed onSignIn={vi.fn()} />);
    expect(screen.getByText("ilva")).toBeInTheDocument();
    expect(screen.getByText(/very creamy/i)).toBeInTheDocument();
    expect(screen.queryByText(/members only/i)).not.toBeInTheDocument();
  });
});
