import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { WhereSpotted } from "./WhereSpotted";

const shops = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `Shop ${i + 1}`, count: n - i }));
const countries = (codes: string[]) => codes.map((code, i) => ({ code, name: `Land ${code}`, count: codes.length - i }));

const draw = (s: ReturnType<typeof shops>, c: ReturnType<typeof countries>) =>
  render(<WhereSpotted shops={s} countries={c} productName="Not Milk" />);

describe("WhereSpotted", () => {
  it("says nothing when no rating names a shop or a country", () => {
    const { container } = draw([], []);
    expect(container).toBeEmptyDOMElement();
  });

  it("reads as a hint, with no 'more' while everything fits", () => {
    draw(shops(1), countries(["DE"]));
    expect(screen.getByText(/Spotted so far at/)).toHaveTextContent("Spotted so far at Shop 1, and drunk in Land DE.");
    expect(screen.queryByRole("button", { name: /more/ })).not.toBeInTheDocument();
  });

  it("words a line with only countries on its own", () => {
    draw([], countries(["DE", "AT"]));
    expect(screen.getByText(/Drunk so far in/)).toHaveTextContent("Drunk so far in Land DE and Land AT.");
  });

  it("names three of each and opens the full lists from 'more'", async () => {
    draw(shops(50), countries(["DE", "NL", "AT", "BE", "FR"]));
    expect(screen.getByText(/Spotted so far at/)).toHaveTextContent(
      "Spotted so far at Shop 1, Shop 2, Shop 3 and 47 more, and drunk in Land DE, Land NL, Land AT and 2 more.",
    );

    fireEvent.click(screen.getByRole("button", { name: "2 more" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Shop 50")).toBeInTheDocument();
    expect(within(dialog).getByText("Land FR")).toBeInTheDocument();
    expect(within(dialog).getByText("50 ratings")).toBeInTheDocument();
    expect(within(dialog).getAllByText("1 rating").length).toBeGreaterThan(0);
  });
});
