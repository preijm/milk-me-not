/**
 * Band grounds — the colour a section sits on.
 *
 * Kept apart from the components so a divider can be tinted to match the band
 * it is crashing into without importing the whole primitives module.
 */

export type BandGround =
  | "cream"
  | "paper"
  | "feature"
  | "sky"
  | "amber";

/** Background + default text colour for a band. */
export const GROUND_CLASS: Record<BandGround, string> = {
  cream: "bg-story-cream text-story-ink",
  paper: "bg-story-paper text-story-ink",
  feature: "bg-story-feature text-story-feature-ink",
  sky: "bg-story-blue-wash text-story-ink",
  amber: "bg-story-amber-light text-story-ink",
};

/**
 * The same grounds as a *text* colour, for `currentColor`-filled dividers.
 * Set this on the divider wrapper to paint it in the neighbouring band's ground.
 */
export const GROUND_FILL: Record<BandGround, string> = {
  cream: "text-story-cream",
  paper: "text-story-paper",
  feature: "text-story-feature",
  sky: "text-story-blue-wash",
  amber: "text-story-amber-light",
};
