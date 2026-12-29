import { test, expect, type Page } from "@playwright/test";
import { brandHeads } from "../src/lib/brandSeo";
import { BUILT_BRAND_ID, htmlForRoute } from "../src/lib/staticSeo";
import { collectPageErrors, stubBackend } from "./support/backend";

/**
 * A brand page drawn from its own file, with the database never answering —
 * what a crawler's snapshot sees when it lands early.
 *
 * The build writes real brands from the live board, so what it wrote cannot be
 * asserted on, and is nothing at all when the board was unreachable. The file
 * here is stamped by the same functions from fixed ratings, onto the shell the
 * build produced, and served in place of the real one.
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
const board = [
  rating("Alpro", "Oat", "a1", 8),
  rating("Alpro", "Soya", "a2", 9),
  rating("Harvest Moon", "Rice", "h1", 7),
];

const serveBrandFile = async (page: Page, slug: string) => {
  const shell = await (await page.request.get("/")).text();
  const body = htmlForRoute(shell, `/brand/${slug}`, brandHeads(board)[slug], BUILT_BRAND_ID);
  await page.route(`**/brand/${slug}`, (route) =>
    route.request().resourceType() === "document"
      ? route.fulfill({ contentType: "text/html", body })
      : route.fallback(),
  );
};

/** Ratings that never come, until `release` is called. */
const holdRatings = async (page: Page) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/rest/v1/rpc/get_aggregated_milk_tests*", async (route) => {
    await held;
    await route.fallback();
  });
  return release;
};

/** Notes any placeholder or spinner drawn, however briefly. */
const watchForPlaceholders = (page: Page) =>
  page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { placeholdersSeen: seen });
    new MutationObserver(() => {
      const el = document.querySelector("#root .animate-pulse, #root .animate-spin");
      if (el) seen.push(el.getAttribute("class") ?? "");
    }).observe(document, { childList: true, subtree: true });
  });
const placeholdersSeen = (page: Page) =>
  page.evaluate(() => (window as unknown as { placeholdersSeen: string[] }).placeholdersSeen);

test.describe("a brand page with its data in the file", () => {
  test("draws whole while the database says nothing, then takes the live ratings", async ({ page }) => {
    const errors = collectPageErrors(page);
    await watchForPlaceholders(page);
    await stubBackend(page, {
      rpc: { get_aggregated_milk_tests: [...board, rating("Alpro", "Almond", "a3", 4)] },
    });
    const release = await holdRatings(page);
    await serveBrandFile(page, "alpro");

    await page.goto("/brand/alpro");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Alpro");
    await expect(page.getByText("2 ratings across 2 products")).toBeVisible();
    await expect(page.getByText("8.5").first()).toBeVisible();
    await expect(page.getByText("of 2 brands")).toBeVisible();
    const products = page.getByRole("list", { name: "Products" }).getByRole("listitem");
    await expect(products).toHaveCount(2);
    await expect(page).toHaveTitle(/^Alpro — every rating/);
    const canonical = page.locator('head link[rel="canonical"]');
    await expect(canonical).toHaveCount(1);
    await expect(canonical).toHaveAttribute("href", "https://milkmenot.com/brand/alpro");
    expect(await placeholdersSeen(page)).toEqual([]);

    release();
    await expect(page.getByText("3 ratings across 3 products")).toBeVisible();
    await expect(products).toHaveCount(3);
    expect(await placeholdersSeen(page)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("lends nothing to the pages reached from it", async ({ page }) => {
    await stubBackend(page, { rpc: { get_aggregated_milk_tests: board } });
    const release = await holdRatings(page);
    await serveBrandFile(page, "alpro");
    await page.goto("/brand/alpro");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Alpro");

    await page.getByRole("link", { name: "All brands" }).click();
    await expect(page).toHaveURL(/\/brands$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("a[href='/brand/alpro']")).toHaveCount(0);

    release();
    await page.locator("a[href='/brand/harvest-moon']").click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Harvest Moon");
    await expect(page.getByText("1 rating across 1 product")).toBeVisible();
  });

  test("the build writes that data into the files it lists in the sitemap", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    const path = sitemap.match(/<loc>https:\/\/milkmenot\.com(\/brand\/[^<]+)<\/loc>/)?.[1];
    test.skip(!path, "the board could not be read when this was built, so there are no brand files");

    const html = await (await request.get(path!)).text();
    expect(html).toContain(`<link rel="canonical" href="https://milkmenot.com${path}" />`);
    const json = html.match(/<script type="application\/json" id="built-brand">(.*?)<\/script>/)?.[1];
    const data = JSON.parse(json ?? "null");
    expect(`/brand/${data.slug}`).toBe(path);
    expect(data.products.length).toBeGreaterThan(0);
  });
});
