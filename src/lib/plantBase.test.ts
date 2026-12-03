import { describe, expect, it } from "vitest";
import { plantBasesIn } from "./plantBase";

const keys = (name: string) => plantBasesIn(name).map((b) => b.key);

describe("the plants a product name spells out", () => {
  it("finds every plant, in the order it is named", () => {
    expect(keys("Oat, Soya")).toEqual(["oat", "soy"]);
    expect(keys("Coconut, Rice")).toEqual(["coconut", "rice"]);
    expect(keys("Soya, Oat")).toEqual(["soy", "oat"]);
  });

  it("does not see plants inside other words", () => {
    expect(keys("Soya Peach")).toEqual(["soy"]);
    expect(keys("Not Milk")).toEqual([]);
  });
});
