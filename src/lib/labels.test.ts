import { describe, expect, it } from "vitest";
import { humanizeLabel } from "./labels";

describe("humanizeLabel", () => {
  it("writes fat content the way the carton does", () => {
    expect(humanizeLabel("one_point_five_percent")).toBe("1.5%");
    expect(humanizeLabel("three_point_five_percent")).toBe("3.5%");
  });

  it("still turns an ordinary key into words", () => {
    expect(humanizeLabel("whole_milk")).toBe("Whole milk");
    expect(humanizeLabel("no_sugar")).toBe("No added sugar");
  });
});
