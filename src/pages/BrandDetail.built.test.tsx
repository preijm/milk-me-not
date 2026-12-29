import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { readFileSync } from "fs";
import { RATING_FACTS_KEY } from "@/hooks/useRatingFacts";
import { brandHeads } from "@/lib/brandSeo";
import { captureBuiltBrand } from "@/lib/builtBrand";
import { BUILT_BRAND_ID, htmlForRoute } from "@/lib/staticSeo";
import BrandDetail from "./BrandDetail";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/components/Seo", () => ({
  Seo: ({ path, noindex }: { path: string; noindex?: boolean }) => (
    <i data-testid="seo" data-path={path} data-noindex={!!noindex} />
  ),
}));
vi.mock("react-helmet-async", () => ({ Helmet: () => null }));

const rate = (brand_name: string, product_id: string, product_name: string, rating: number) => ({
  brand_name,
  product_id,
  product_name,
  rating,
});
const built = [rate("Oatly", "o1", "Oat", 8), rate("Alpro", "a1", "Soya", 6)];

const doc = (html: string) => new DOMParser().parseFromString(html, "text/html");

const draw = (path: string) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Link to="/brand/alpro">on to Alpro</Link>
        <Routes>
          <Route path="/brand/:brandSlug" element={<BrandDetail />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { client, placeholder: () => container.querySelector(".animate-pulse") };
};
const heading = () => screen.queryByRole("heading", { level: 1 })?.textContent;

beforeEach(() => {
  // Googlebot's snapshot: the database has not answered, and may never.
  rpc.mockReset().mockReturnValue(new Promise(() => {}));
  const { oatly } = brandHeads(built);
  captureBuiltBrand(doc(htmlForRoute(readFileSync("index.html", "utf8"), "/brand/oatly", oatly, BUILT_BRAND_ID)));
});
afterEach(() => captureBuiltBrand(doc("")));

describe("a brand page whose file carries its data", () => {
  it("is complete on the first draw, with no answer from the database", () => {
    const { client, placeholder } = draw("/brand/oatly");
    expect(placeholder()).toBeNull();
    expect(heading()).toBe("Oatly");
    expect(screen.getByText("1 rating across 1 product")).toBeInTheDocument();
    expect(screen.getByText("of 2 brands")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Products" })).toHaveTextContent("Oat");
    // The board's shared cache must not hold one brand as if it were all.
    expect(client.getQueryData(RATING_FACTS_KEY)).toBeUndefined();
  });

  it("gives way to the live ratings", async () => {
    rpc.mockResolvedValue({ data: [...built, rate("Oatly", "o2", "Barista", 9)], error: null });
    draw("/brand/oatly");
    expect(await screen.findByText("2 ratings across 2 products")).toBeInTheDocument();
  });

  it("gives way even when the live board no longer has the brand", async () => {
    rpc.mockResolvedValue({ data: [built[1]], error: null });
    draw("/brand/oatly");
    expect(await screen.findByText("No brand by that name")).toBeInTheDocument();
    expect(screen.getByTestId("seo")).toHaveAttribute("data-noindex", "true");
  });

  it("stays on screen when the database refuses", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("down") });
    const { client } = draw("/brand/oatly");
    await waitFor(() => expect(client.getQueryState(RATING_FACTS_KEY)?.status).toBe("error"));
    expect(heading()).toBe("Oatly");
    expect(screen.getByTestId("seo")).toHaveAttribute("data-noindex", "false");
  });

  it("is not shown for the next brand, which waits as before", () => {
    const { placeholder } = draw("/brand/oatly");
    fireEvent.click(screen.getByText("on to Alpro"));
    expect(placeholder()).not.toBeNull();
    expect(screen.queryByText("Oatly")).toBeNull();
  });
});
