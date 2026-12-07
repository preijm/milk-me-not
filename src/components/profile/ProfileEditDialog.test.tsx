import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ProfileEditDialog } from "./ProfileEditDialog";

/**
 * The dialog writes `profiles.username` too, and had no rule at all: no
 * pattern, a 50-character limit, and the raw unique-constraint error in a
 * toast when the name was taken.
 */

const state = vi.hoisted(() => ({
  update: vi.fn<(values: unknown) => void>(),
  updateError: null as unknown,
  toast: vi.fn<(...args: unknown[]) => void>(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      update: (values: unknown) => {
        state.update(values);
        return { eq: async () => ({ error: state.updateError }) };
      },
    }),
  },
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: (...args: unknown[]) => state.toast(...args) }),
}));

const renderDialog = (currentUsername = "oatfan") => {
  const onSuccess = vi.fn();
  const onOpenChange = vi.fn();
  render(
    <ProfileEditDialog
      open
      onOpenChange={onOpenChange}
      currentUsername={currentUsername}
      userId="user-1"
      onSuccess={onSuccess}
    />,
  );
  const input = screen.getByLabelText("Username") as HTMLInputElement;
  return { input, onSuccess, onOpenChange };
};

const save = (input: HTMLInputElement, name?: string) => {
  if (name !== undefined) fireEvent.change(input, { target: { value: name } });
  fireEvent.submit(input.closest("form")!);
};

describe("ProfileEditDialog", () => {
  beforeEach(() => {
    state.update.mockClear();
    state.toast.mockClear();
    state.updateError = null;
  });

  it("refuses a name with a space and an exclamation mark, and says why", async () => {
    const { input, onSuccess } = renderDialog();
    save(input, "bad name!");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Only letters, numbers, underscores, and hyphens allowed",
    );
    expect(state.update).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("saves a name that follows the rules and closes", async () => {
    const { input, onSuccess, onOpenChange } = renderDialog();
    save(input, "oat-fan_2");

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(state.update).toHaveBeenCalledWith({ username: "oat-fan_2", avatar_url: undefined });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("says a taken name is taken instead of quoting the database", async () => {
    state.updateError = {
      code: "23505",
      message: 'duplicate key value violates unique constraint "profiles_username_unique"',
    };
    const { input, onSuccess } = renderDialog();
    save(input, "taken");

    expect(await screen.findByRole("alert")).toHaveTextContent("That username is taken. Try another.");
    expect(state.toast).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(document.body.textContent).not.toContain("duplicate key");
  });

  // Names from before the rule (a Google display name, say) may break it.
  // Changing only the picture must not be held hostage by a name the member
  // did not touch.
  it("lets an untouched older name through, so the picture can still change", async () => {
    const { input, onSuccess } = renderDialog("Old Name");
    save(input);

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  });
});
