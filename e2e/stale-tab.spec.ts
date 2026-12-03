import { test, expect } from "@playwright/test";
import { collectPageErrors, stubBackend } from "./support/backend";

/** A tab open across a deploy picks the new build up on the next link click. */
test("a stale tab does one full load when a link is followed", async ({ page }) => {
  const errors = collectPageErrors(page);
  await stubBackend(page);
  await page.route("**/version.json*", (route) => route.fulfill({ json: { buildId: "newer" } }));

  let loads = 0;
  page.on("domcontentloaded", () => loads++);

  const checked = page.waitForResponse("**/version.json*");
  await page.goto("/privacy");
  await checked;
  // Let the answer reach React; there is nothing on screen to wait for.
  await page.waitForTimeout(300);
  await expect(page.getByText(/fresher one of these/)).toHaveCount(0);

  const recheck = page.waitForResponse("**/version.json*");
  await page.getByRole("link", { name: "Contact", exact: true }).first().click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect.poll(() => loads).toBe(2);
  await recheck;
  await page.waitForTimeout(300);

  // Still "stale" here, since the stub never changes: it must not loop.
  await page.getByRole("link", { name: /Milk Me Not — home/ }).first().click();
  await expect(page).toHaveURL("/");
  await page.waitForTimeout(500);
  expect(loads).toBe(2);
  expect(errors).toEqual([]);
});
