import { describe, expect, it } from "vitest";
import type { MilkTestResult } from "@/types/milk-test";
import { usageSummary } from "./usageSummary";

const row = (drink: string | null, shop: string | null) =>
  ({ drink_preference: drink, shop_name: shop }) as MilkTestResult;

describe("usageSummary", () => {
  it("names the most common way to drink it and the two most common shops", () => {
    const s = usageSummary([
      row("coffee", "Jumbo"),
      row("cold", "Albert Heijn"),
      row("cold", "Albert Heijn"),
      row("tea", "Albert Heijn"),
      row("hot", "Lidl"),
      row("cold", "Jumbo"),
    ]);
    expect(s).toEqual({ drink: "cold", shops: ["Albert Heijn", "Jumbo"] });
  });

  it("reads coffee and tea as 'in coffee' and 'in tea'", () => {
    expect(usageSummary([row("coffee", null)]).drink).toBe("in coffee");
    expect(usageSummary([row("tea", null)]).drink).toBe("in tea");
  });

  it("counts the same shop typed differently as one shop", () => {
    const s = usageSummary([row(null, "Albert Heijn"), row(null, " albert heijn "), row(null, "Jumbo")]);
    expect(s.shops).toEqual(["Albert Heijn", "Jumbo"]);
  });

  it("breaks a tie in favour of the newest rating", () => {
    expect(usageSummary([row("hot", "Plus"), row("cold", "Lidl")])).toEqual({ drink: "hot", shops: ["Plus", "Lidl"] });
  });

  it("says nothing when the ratings say nothing", () => {
    expect(usageSummary([row(null, null), row("", "  ")])).toEqual({ drink: null, shops: [] });
  });
});
