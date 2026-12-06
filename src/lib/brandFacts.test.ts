import { describe, it, expect } from "vitest";
import { allBrandFacts, brandFacts, brandState } from "./brandFacts";
import { getBrandLogo } from "./brandLogo";

describe("brand facts", () => {
  it("finds a brand however the board spells it", () => {
    expect(brandFacts("Wunda")?.owner?.name).toBe("Nestlé");
    expect(brandFacts("wunda")?.owner?.name).toBe("Nestlé");
    expect(brandFacts("Take it Veggie")?.owner?.chain).toBe("Kaufland");
    expect(brandFacts("BIO+")?.owner?.kind).toBe("own-label");
  });

  // A made-up name: any real brand here gets facts sooner or later, as
  // Hofgut Storzeln did.
  it("says nothing about a brand nobody has recorded", () => {
    expect(brandFacts("Quillmoor")).toBeNull();
    expect(brandFacts("")).toBeNull();
    expect(brandFacts(null)).toBeNull();
  });
});

/**
 * The three states are the whole design. With two, every brand nobody has
 * looked at reads as still trading, and the page quietly lies about most of
 * the board — so "unchecked" has to be its own answer rather than a falsy one.
 */
describe("brand state", () => {
  it("reports the two brands that have stopped", () => {
    expect(brandState("Wunda")).toBe("discontinued");
    expect(brandState("DUG")).toBe("discontinued");
  });

  // Picked from the data rather than named: the monthly upkeep gives brands a
  // status one by one, and a named brand (this test used Alpro) blocks it.
  it("does not claim a brand is listed just because we know who owns it", () => {
    const ownedUnchecked = Object.entries(allBrandFacts()).filter(([, f]) => f.owner && !f.status);
    for (const [slug] of ownedUnchecked) expect(brandState(slug)).toBe("unchecked");
  });

  it("treats an unrecorded brand as unchecked, not as fine", () => {
    expect(brandState("Quillmoor")).toBe("unchecked");
    expect(brandState(null)).toBe("unchecked");
  });

  /**
   * The case a boolean would have got wrong. Jörd was reported as
   * discontinued, and it was — in the UK. It is still sold in the Netherlands,
   * where most of this board shops, so calling it gone would mislead nearly
   * every reader here.
   */
  it("does not call a brand gone because one country dropped it", () => {
    expect(brandState("Arla Jörd")).toBe("listed");
    expect(brandFacts("Arla Jörd")?.note).toMatch(/UK retail/);
    expect(brandFacts("Arla Jörd")?.status?.source).toBeTruthy();
  });

  it("keeps a brand that outlived its owner separate from one that stopped", () => {
    // Mighty Drinks went into administration; the name was bought out of it.
    expect(brandFacts("Mighty Drinks")?.owner?.name).toBe("The Mighty Kitchen");
    expect(brandState("Mighty Drinks")).toBe("unchecked");
    expect(brandFacts("Mighty Drinks")?.note).toMatch(/administration/);
  });
});

/**
 * The logo aliases (`LOGO_ALIASES`) let a own-label borrow its retailer's artwork. Status
 * must not ride along: Lidl is very much trading, and that says nothing about
 * whether Vemondo still is.
 */
describe("ownership does not inherit through the logo aliases", () => {
  it("gives Vemondo Lidl's mark without giving it Lidl's identity", () => {
    expect(getBrandLogo("Vemondo")).toBe(getBrandLogo("Lidl"));
    expect(brandFacts("Vemondo")?.owner?.name).toBe("Lidl");
    expect(brandFacts("Vemondo")?.owner?.kind).toBe("own-label");
  });

  it("keeps a group brand's own mark rather than its parent's", () => {
    // Nobody prints Danone on an Alpro carton, and the logo folder agrees.
    expect(getBrandLogo("Alpro")).not.toBeNull();
    expect(getBrandLogo("Danone")).toBeNull();
  });

  it("does not resolve a retailer's parent as a brand in its own right", () => {
    // "Kaufland" is here as an owner, not as something the board rates.
    expect(brandFacts("Kaufland")).toBeNull();
  });
});

/**
 * Home country and website are hand-entered, so a typo is the likely fault:
 * "UK" for "GB", a domain without its scheme, a date the page cannot print.
 */
describe("origin and website", () => {
  const entries = Object.entries(allBrandFacts());
  const regions = new Intl.DisplayNames(["en"], { type: "region" });

  it("records every origin as a real ISO-3166 code", () => {
    for (const [slug, facts] of entries) {
      if (!facts.origin) continue;
      expect(facts.origin, slug).toMatch(/^[A-Z]{2}$/);
      // DisplayNames echoes an unknown code back unchanged; "UK" is the trap.
      expect(regions.of(facts.origin), slug).not.toBe(facts.origin);
    }
  });

  it("links only to https sites, each with the day it was checked", () => {
    for (const [slug, facts] of entries) {
      if (!facts.website) continue;
      expect(new URL(facts.website.url).protocol, slug).toBe("https:");
      expect(facts.website.checked, slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("never links a brand that has stopped", () => {
    // The page hides it anyway; recording one is a sign someone forgot.
    for (const [slug, facts] of entries) {
      if (facts.status?.state === "discontinued") expect(facts.website, slug).toBeUndefined();
    }
  });

  it("says where a global brand is from, not where it is sold", () => {
    expect(brandFacts("Alpro")?.origin).toBe("BE");
    expect(brandFacts("Oatly!")?.origin).toBe("SE");
  });
});
