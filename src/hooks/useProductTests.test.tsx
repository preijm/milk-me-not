import { describe, it, expect, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/**
 * Usernames are public: a signed-out reader gets the name the database
 * returns. Only a row that arrives without one (the database before the
 * migration that made them public) is drawn as a blurred placeholder.
 */

const rpcRows = vi.hoisted(() => ({ rows: [] as unknown[] }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: async () => ({ data: rpcRows.rows, error: null }) },
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/lib/builtProduct", () => ({ builtProductFor: () => undefined }));

const { useProductTests } = await import("./useProductTests");

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
    {children}
  </QueryClientProvider>
);

const row = (over: Record<string, unknown>) => ({
  id: "t1",
  product_id: "p1",
  rating: 8,
  created_at: "2026-11-01T00:00:00Z",
  brand_name: "Alpro",
  product_name: "Oat",
  user_id: null,
  ...over,
});

const SORT = { column: "created_at", direction: "desc" as const };

describe("useProductTests, signed out", () => {
  it("shows the username the database returns", async () => {
    rpcRows.rows = [row({ username: "ilva" })];
    const { result } = renderHook(() => useProductTests("p1", SORT), { wrapper });
    await waitFor(() => expect(result.current.data?.[0]?.username).toBe("ilva"));
    expect(result.current.data?.[0]?.nameHidden).toBeFalsy();
  });

  it("marks a row without a username as hidden", async () => {
    rpcRows.rows = [row({ username: null })];
    const { result } = renderHook(() => useProductTests("p1", SORT), { wrapper });
    await waitFor(() => expect(result.current.data?.[0]?.nameHidden).toBe(true));
  });
});
