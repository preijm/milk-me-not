import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { readFileSync } from "fs";
import type { ReactNode } from "react";
import { useProductStory } from "./useProductStory";
import { captureBuiltProduct } from "@/lib/builtProduct";
import { htmlForRoute } from "@/lib/staticSeo";
import { productHeads } from "@/lib/productSeo";

const A = "1d610abd-f24f-4db2-b9ae-0e7a9e07bb24";

/** Googlebot's snapshot: the database has not answered, and may never. */
const db = vi.hoisted(() => ({ answer: () => new Promise<unknown>(() => {}) }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: null } }) },
    rpc: () => db.answer(),
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => db.answer() }) }) }),
  },
}));

const doc = (html: string) => new DOMParser().parseFromString(html, "text/html");
const serve = () => {
  const heads = productHeads(
    [{ product_id: A, brand_name: "Oatly", product_name: "Oat", rating: 8, price_quality_ratio: "good_deal" }],
    [{ id: A, brand_name: "Oatly", product_name: "Oat", is_barista: false, property_names: [], flavor_names: null }],
  );
  captureBuiltProduct(doc(htmlForRoute(readFileSync("index.html", "utf8"), `/product/${A}`, heads[A])));
};
const hook = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 300_000 } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useProductStory(A), { wrapper });
};

afterEach(() => captureBuiltProduct(doc("")));

describe("a product page whose file carries its data", () => {
  it("is complete on the first draw, with no answer from the database", () => {
    db.answer = () => new Promise(() => {});
    serve();
    const { result } = hook();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.story).toMatchObject({ brandName: "Oatly", productName: "Oat", count: 1, avgScore: 8 });
    expect(result.current.story?.topPriceQuality).not.toBeNull();
  });

  it("stays on screen when the database refuses", async () => {
    const refuse = vi.fn(async () => ({ data: null, error: new Error("down") }));
    db.answer = refuse;
    serve();
    const { result } = hook();
    await waitFor(() => expect(refuse).toHaveBeenCalledTimes(3));
    await new Promise((r) => setTimeout(r, 20));
    expect(result.current.story?.productName).toBe("Oat");
    expect(result.current.notFound).toBe(false);
  });

  it("still asks the database, so a newer rating arrives", async () => {
    const answer = vi.fn(() => new Promise<unknown>(() => {}));
    db.answer = answer;
    serve();
    hook();
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(3));
  });

  it("waits as before when the file carries nothing", () => {
    db.answer = () => new Promise(() => {});
    expect(hook().result.current.isLoading).toBe(true);
  });
});
