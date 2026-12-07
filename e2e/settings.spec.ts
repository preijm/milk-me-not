import { expect, test } from "@playwright/test";
import { collectPageErrors, signIn, stubBackend } from "./support/backend";

const fixtures = {
  rpc: { is_admin: false },
  tables: {
    profiles: [{ username: "oatfan", default_country_code: "NL" }],
    countries: [
      { code: "NL", name: "Netherlands" },
      { code: "BE", name: "Belgium" },
    ],
  },
};

test.describe("Settings", () => {
  test("save buttons wake up only once something changed", async ({ page }) => {
    const errors = collectPageErrors(page);
    await stubBackend(page, fixtures);
    await signIn(page);
    await page.goto("/account");

    await expect(page.getByText("e2e@example.test")).toBeVisible();

    const saveName = page.getByRole("button", { name: "Save name" });
    const username = page.getByPlaceholder("Username");
    await expect(username).toHaveValue("oatfan");
    await expect(saveName).toBeDisabled();
    await username.fill("oatfan2");
    await expect(saveName).toBeEnabled();
    await username.fill("oatfan");
    await expect(saveName).toBeDisabled();

    await expect(page.getByRole("button", { name: "Save country" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Update password" })).toBeDisabled();

    expect(errors).toEqual([]);
  });

  test("help links show on a phone and not on desktop", async ({ page }) => {
    await stubBackend(page, fixtures);
    await signIn(page);

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/account");
    await expect(page.getByRole("heading", { name: "You", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Help and the project" })).toBeHidden();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("heading", { name: "Help and the project" })).toBeVisible();
  });

  test("deleting an account needs the word typed, then calls the function", async ({ page }) => {
    const errors = collectPageErrors(page);
    const backend = await stubBackend(page, fixtures);
    await signIn(page);
    await page.goto("/account");

    await page.getByRole("button", { name: "Delete account" }).click();
    const dialog = page.getByRole("alertdialog");
    const confirm = dialog.getByRole("button", { name: "Delete my account" });
    await expect(confirm).toBeDisabled();

    await dialog.getByLabel(/Type .delete. to confirm/).fill("delete");
    await expect(confirm).toBeEnabled();

    const rpc = page.waitForRequest(
      (request) => request.url().includes("/rest/v1/rpc/delete_own_account") && request.method() === "POST",
    );
    await confirm.click();
    await rpc;

    await expect(page).toHaveURL(/\/$/);
    // Nothing reached the Storage API but lists and an empty remove at most.
    expect(backend.writes.filter((w) => !w.path.startsWith("storage/"))).toEqual([]);
    expect(errors).toEqual([]);
  });

  // Signing out ends the session in the Supabase client; the rest of the app
  // only finds out through the auth listener. When that listener was not
  // attached, these pages went home still wearing the member's header, and
  // once it was, the guard on the page sent a deliberate sign-out to the login
  // form instead. Both ends are checked: where you land, and who the header
  // thinks you are.
  for (const path of ["/account", "/profile"]) {
    test(`signing out on ${path} lands on the home page, signed out`, async ({ page }) => {
      const errors = collectPageErrors(page);
      await stubBackend(page, fixtures);
      await signIn(page);
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(path);

      const accountMenu = page.getByRole("button", { name: /^Account menu for/ });
      await expect(accountMenu).toBeVisible();

      await page.getByRole("button", { name: "Sign out" }).click();

      await expect(accountMenu).toHaveCount(0);
      await expect(page).toHaveURL(/\/$/);
      expect(errors).toEqual([]);
    });
  }

  test("admins are not offered the delete button", async ({ page }) => {
    await stubBackend(page, { ...fixtures, rpc: { is_admin: true } });
    await signIn(page);
    await page.goto("/account");
    // Two-step sign-in is admin-only, so once it shows the check has landed.
    await expect(page.getByRole("heading", { name: "Two-step sign-in" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Delete account" })).toHaveCount(0);
  });
});
