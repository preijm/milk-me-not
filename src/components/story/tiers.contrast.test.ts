import { describe, it, expect } from "vitest";
import { SCORE_TIERS, PRICE_QUALITY_TIERS, NO_SCORE_TIER } from "./tiers";

/**
 * The tiers name a score in words and colour, and for a long time those words
 * could not be read: `color` runs 2.26:1 (Fair) to 4.35:1 (Waste) on white and
 * 2.02:1 to 3.69:1 on its own `light` tint. `ink` is the same hue taken down to
 * where it can be.
 *
 * This is arithmetic, not rendering, so it holds whatever the components do
 * with the values — and it fails the moment someone reaches for `color` as a
 * text colour again by editing these numbers.
 */

const srgb = (hex: string) =>
  [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });

const luminance = (hex: string) => {
  const [r, g, b] = srgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const WHITE = "#ffffff";
const CREAM = "#f5faf6"; // --story-cream, the page's own ground
const AA_TEXT = 4.5;

describe("tier colours", () => {
  const all = [...SCORE_TIERS, NO_SCORE_TIER];

  it.each(all)("$name reads on white, cream and its own tint", (tier) => {
    expect(contrast(tier.ink, WHITE)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(tier.ink, CREAM)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(tier.ink, tier.light)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(PRICE_QUALITY_TIERS)("$label reads on its own tint", (tier) => {
    expect(contrast(tier.ink, WHITE)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(tier.ink, tier.light)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("catches a tier that goes back to being unreadable", () => {
    // Proof this test can fail: the old values, checked the same way.
    const before = { color: "#dba32a", light: "#fbf2d3" };
    expect(contrast(before.color, WHITE)).toBeLessThan(AA_TEXT);
    expect(contrast(before.color, before.light)).toBeLessThan(AA_TEXT);
  });

  it("keeps the tier name readable on every ground the scale sits on", () => {
    // The FAQ scale used to print its labels on the fill, which forced the
    // fill dark enough to carry them — so the one graphic whose job is to show
    // what a tier looks like showed the muted version. The labels sit beside
    // the colour now, on the page's own ground, and the fill is vivid again.
    // AMBER is that page's band.
    const AMBER = "#fff1d6";
    for (const tier of SCORE_TIERS) {
      expect(contrast(tier.ink, AMBER)).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it("would not have let those labels sit on the fill", () => {
    // Why the labels had to move at all: on the vivid waste red neither ink
    // nor white cleared AA, so no choice of label colour was available.
    const waste = SCORE_TIERS[0];
    expect(contrast(WHITE, waste.color)).toBeLessThan(AA_TEXT);
    expect(contrast("#1a2320", waste.color)).toBeLessThan(AA_TEXT);
  });

  it("still keeps the vivid value, because charts are not text", () => {
    // If these ever collapse into one field the graphics lose their punch.
    for (const tier of SCORE_TIERS) expect(tier.color).not.toBe(tier.ink);
  });
});

/**
 * The greens that carry words, and the one place the rule is deliberately not
 * applied.
 *
 * --story-green is 2.35:1 on cream, under the 3:1 WCAG asks of large text. Two
 * attempts to move the hero accent off it were rejected as not being this
 * project's green, so display type keeps the brand colour knowingly. What
 * these tests protect is that the exception stays exactly that: display type
 * only, with everything smaller on a green that does clear AA.
 */
describe("the greens that carry words", () => {
  const CREAM = "#f5faf6";
  const BRAND = "#00bf63";      // --story-green, the logo green, the hero accent
  const SMALL = "#007038";      // --story-green-dark, everything under 24px
  const AA_LARGE = 3;
  const AA_TEXT = 4.5;

  it("records the accent as a known shortfall rather than a passing one", () => {
    // If this ever starts passing, --story-green moved, and the brand moved
    // with it — which is a decision, not a tidy-up.
    const measured = contrast(BRAND, CREAM);
    expect(measured).toBeGreaterThan(2.3);
    expect(measured).toBeLessThan(AA_LARGE);
  });

  it("keeps every smaller use on a green that does clear AA", () => {
    // The shortfall is affordable at 78px and is not at 11px, so this is the
    // half that must not drift.
    expect(contrast(SMALL, CREAM)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(SMALL, "#ffffff")).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("keeps the two greens far enough apart to be worth having both", () => {
    expect(luminance(BRAND)).toBeGreaterThan(luminance(SMALL) * 2);
  });

  it("keeps everything on the feature ground readable", () => {
    // The footer and the stand-apart sections sit on --story-feature, which is
    // cream-2. It replaced a deep forest green whose small print ran as low as
    // 3.54:1 (white at 40%); nothing on the new ground is below AA except the
    // display accent, which is the same deliberate exception as the hero's.
    const FEATURE = "#e9f1eb";  // --story-cream-2
    const INK = "#1a2320", TEXT = "#2c3533", QUIET = "#5c6a64";
    for (const fg of [INK, TEXT, QUIET, SMALL]) {
      expect(contrast(fg, FEATURE)).toBeGreaterThanOrEqual(AA_TEXT);
    }
    expect(contrast(BRAND, FEATURE)).toBeLessThan(AA_LARGE);
    // The pull quote prints the tier name and score on this ground.
    for (const tier of SCORE_TIERS) {
      expect(contrast(tier.ink, FEATURE)).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it("puts barista on a tint, not a solid pill", () => {
    // Solid espresso was a 9.37:1 step from the white card it sits on and read
    // as the loudest thing in the row; the tint is a hair over the neutral
    // chip, and the text on it is far clear of AA.
    const chip = "#ede0d4", ink = "#63391d", card = "#ffffff", neutralChip = "#f2f2f2";
    expect(contrast(ink, chip)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(chip, card)).toBeLessThan(1.6);
    expect(contrast(chip, card)).toBeGreaterThan(contrast(neutralChip, card));
  });
});
