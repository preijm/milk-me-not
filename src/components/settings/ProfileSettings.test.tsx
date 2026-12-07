import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProfileSettings from "./ProfileSettings";

/**
 * Two things went wrong on this form. The `pattern` attribute did not compile
 * in a browser, so "bad name!" saved; and a name somebody else already had
 * surfaced Postgres's own sentence about a unique constraint.
 *
 * Every submit here goes through fireEvent.submit, which skips native
 * validation — the same position a browser is in when it ignores the pattern.
 */

const state = vi.hoisted(() => ({
  update: vi.fn<(values: unknown) => void>(),
  updateError: null as unknown,
  toast: vi.fn<(...args: unknown[]) => void>(),
}));

vi.mock("@/integrations/supabase/client", () => {
  const reads = (data: unknown) => {
    const chain = {
      eq: () => chain,
      neq: () => chain,
      maybeSingle: async () => ({ data }),
    };
    return chain;
  };
  return {
    supabase: {
      auth: {
        getUser: async () => ({ data: { user: { id: "user-1", email: "oat@example.com" } } }),
      },
      from: () => ({
        // The form's own row on load; nobody else's on the "is it taken" check.
        select: (columns: string) => reads(columns === "username" ? { username: "oatfan" } : null),
        update: (values: unknown) => {
          state.update(values);
          return { eq: async () => ({ error: state.updateError }) };
        },
      }),
    },
  };
});

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: (...args: unknown[]) => state.toast(...args) }),
}));

const renderLoaded = async () => {
  render(
    <MemoryRouter>
      <ProfileSettings />
    </MemoryRouter>,
  );
  const input = screen.getByPlaceholderText("Username") as HTMLInputElement;
  await waitFor(() => expect(input.value).toBe("oatfan"));
  return input;
};

const save = (input: HTMLInputElement, name: string) => {
  fireEvent.change(input, { target: { value: name } });
  fireEvent.submit(input.closest("form")!);
};

describe("ProfileSettings", () => {
  beforeEach(() => {
    state.update.mockClear();
    state.toast.mockClear();
    state.updateError = null;
  });

  it("refuses a name with a space and an exclamation mark, and says why", async () => {
    const input = await renderLoaded();
    save(input, "bad name!");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Only letters, numbers, underscores, and hyphens allowed",
    );
    expect(state.update).not.toHaveBeenCalled();
    expect(state.toast).not.toHaveBeenCalled();
  });

  it("saves a name that follows the rules", async () => {
    const input = await renderLoaded();
    save(input, "oat-fan_2");

    await waitFor(() => expect(state.update).toHaveBeenCalledWith({ username: "oat-fan_2" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says a taken name is taken instead of quoting the database", async () => {
    state.updateError = {
      code: "23505",
      message: 'duplicate key value violates unique constraint "profiles_username_unique"',
    };
    const input = await renderLoaded();
    save(input, "taken");

    expect(await screen.findByRole("alert")).toHaveTextContent("That username is taken. Try another.");
    expect(state.toast).not.toHaveBeenCalled();
    expect(document.body.textContent).not.toContain("duplicate key");
  });
});
