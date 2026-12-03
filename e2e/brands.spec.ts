import { test, expect } from "@playwright/test";
import { collectPageErrors, stubBackend } from "./support/backend";

/**
 * The brand pages, in a real browser against a real build.
 *
 * The jsdom tests already assert what these pages say. What they cannot see is
 * whether the routes are wired into `App.tsx` at all, whether a lazy chunk
 * resolves, and whether the link out of Results actually goes anywhere — three
 * different failures that all look like "the page is blank" and none of which
 * a render test can reach.
 */

const rating = (brand: string, product: string, id: string, score: number) => ({
  product_id: id,
  brand_name: brand,
  product_name: product,
  rating: score,
  is_barista: false,
  price_quality_ratio: null,
  property_names: null,
  flavor_names: null,
  created_at: "2026-08-01T00:00:00Z",
  country_code: "NL",
});

const fixtures = {
  rpc: {
    get_aggregated_milk_tests: [
      rating("Alpro", "Oat", "a1", 8),
      rating("Alpro", "Oat", "a1", 6),
      rating("Alpro", "Soya", "a2", 9),
      rating("Wunda", "Original", "w1", 7),
      rating("Harvest Moon", "Oat", "h1", 9),
    ],
  },
};

test.describe("brand pages", () => {
  test("the index lists brands and flags the one that has stopped", async ({ page }) => {
    const errors = collectPageErrors(page);
    await stubBackend(page, fixtures);

    await page.goto("/brands");

    await expect(page.getByRole("heading", { level: 1 })).toContainText("brands");
    const wunda = page.locator("a[href='/brand/wunda']");
    await expect(wunda).toContainText("Wunda");
    await expect(wunda).toContainText("Discontinued");

    // The rule the whole design rests on: an unchecked brand claims nothing.
    const unchecked = page.locator("a[href='/brand/harvest-moon']");
    await expect(unchecked).toContainText("Harvest Moon");
    await expect(unchecked).not.toContainText("Still listed");

    expect(errors).toEqual([]);
  });

  test("a discontinued brand says so, with when and on whose word", async ({ page }) => {
    const errors = collectPageErrors(page);
    await stubBackend(page, fixtures);

    await page.goto("/brands");
    await page.locator("a[href='/brand/wunda']").click();

    await expect(page).toHaveURL(/\/brand\/wunda$/);
    await expect(page.getByText(/cannot buy this any more/i)).toBeVisible();
    await expect(page.getByText(/October 2024/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Source" })).toBeVisible();
    await expect(page.getByText("Original")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("a brand nobody has checked gets no verdict either way", async ({ page }) => {
    const errors = collectPageErrors(page);
    await stubBackend(page, fixtures);

    await page.goto("/brand/harvest-moon");

    await expect(page.getByRole("heading", { level: 1 })).toContainText("Harvest Moon");
    await expect(page.getByText(/cannot buy this any more/i)).toHaveCount(0);
    // And nothing in its place. It was a "Not checked" pill, then the sentence
    // "We do not know whether this is still on sale. Nobody has checked." —
    // which under the most-rated brand on the board read as a broken page.
    await expect(page.getByText(/still on sale/i)).toHaveCount(0);
    await expect(page.getByText(/nobody has checked/i)).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  /**
   * The filters live in the query string, which is a thing only a real browser
   * can prove: jsdom has no Back button and no address bar.
   */
  test("a filter survives a trip into a brand page and back", async ({ page }) => {
    const errors = collectPageErrors(page);
    await stubBackend(page, fixtures);

    await page.goto("/brands");
    await expect(page.locator("a[href='/brand/harvest-moon']")).toBeVisible();

    await page.getByRole("button", { name: "Group" }).click();
    await expect(page).toHaveURL(/\?kind=group$/);
    // Harvest Moon is owned by nobody we have filed, so a kind filter drops it.
    await expect(page.locator("a[href='/brand/harvest-moon']")).toHaveCount(0);

    await page.locator("a[href='/brand/alpro']").click();
    await expect(page).toHaveURL(/\/brand\/alpro$/);

    await page.goBack();

    // The whole point: the table you were reading, not all of them again.
    await expect(page).toHaveURL(/\/brands\?kind=group$/);
    await expect(page.locator("a[href='/brand/harvest-moon']")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Group" })).toHaveAttribute("aria-pressed", "true");

    expect(errors).toEqual([]);
  });

  test("the back link returns through a sorted brand to the filtered index", async ({ page }) => {
    const errors = collectPageErrors(page);
    await stubBackend(page, fixtures);

    await page.goto("/brands?kind=group");
    await page.locator("a[href='/brand/alpro']").click();
    // Scoped to the list: the verdict card's "Their best" links a product too.
    const rows = page.getByRole("list", { name: "Products" }).locator("a[href^='/product/']");
    await expect(rows.first()).toHaveAttribute("href", "/product/a2");

    await page.getByRole("button", { name: "Highest score" }).click();
    await page.getByRole("button", { name: "Most rated" }).click();
    await expect(page).toHaveURL(/sortColumn=count&sortDir=desc$/);
    await expect(rows.first()).toHaveAttribute("href", "/product/a1");

    // Pressing a sort must not forget where the page was opened from.
    await expect(page.getByRole("link", { name: "All brands" })).toHaveAttribute("href", "/brands?kind=group");

    await rows.first().click();
    await expect(page).toHaveURL(/\/product\/a1$/);
    await page.goBack();
    await page.getByRole("link", { name: "All brands" }).click();
    await expect(page).toHaveURL(/\/brands\?kind=group$/);

    expect(errors).toEqual([]);
  });

  test("a sorted view can be arrived at by link",async ({ page }) => {
    const errors = collectPageErrors(page);
    await stubBackend(page, fixtures);

    await page.goto("/brands?sortColumn=name&sortDir=desc");

    // Alpro has the most ratings, so it leads the default order — which is how
    // this tells a URL that was read from one that was ignored.
    await expect(page.locator("a[href^='/brand/']").first()).toContainText("Wunda");

    expect(errors).toEqual([]);
  });

  test("an address matching no brand says so rather than rendering empty", async ({ page }) => {
    await stubBackend(page, fixtures);
    await page.goto("/brand/nothing-here");
    await expect(page.getByText(/No brand by that name/i)).toBeVisible();
  });
});
