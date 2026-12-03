import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProductDetails from "./ProductDetails";
import { captureBuiltHead } from "@/lib/builtHead";
import { productSeo } from "@/lib/productSeo";
import { SITE_URL } from "@/lib/staticSeo";

/**
 * A product page is the one a search result with stars would land on, so what
 * it tells a crawler before the data arrives matters. Googlebot renders the
 * page and can act on a noindex it sees on the way, even one the loaded page
 * takes back.
 */

const state = vi.hoisted(() => ({
  story: { story: null, isLoading: true, notFound: false } as {
    story: null;
    isLoading: boolean;
    notFound: boolean;
  },
}));

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/components/product/useProductStory", () => ({
  useProductStory: () => state.story,
}));
// A span, not a meta: React 19 hoists <meta> into <head>, out of screen's reach.
vi.mock("@/components/Seo", () => ({
  Seo: ({ noindex, title }: { noindex?: boolean; title: string }) => (
    <span data-testid="seo" data-noindex={String(!!noindex)} data-title={title} />
  ),
}));

const draw = () =>
  render(
    <MemoryRouter initialEntries={["/product/p1"]}>
      <Routes>
        <Route path="/product/:productId" element={<ProductDetails />} />
      </Routes>
    </MemoryRouter>,
  );

/** What the build wrote into the file this page load started from. */
const servedFileFor = (id: string) => {
  const { title, description } = productSeo({ brandName: "Oatly", productName: "Oat", count: 3, avgScore: 8 });
  const doc = document.implementation.createHTMLDocument(title);
  doc.head.insertAdjacentHTML(
    "beforeend",
    `<link rel="canonical" href="${SITE_URL}/product/${id}"><meta name="description" content="${description}">`,
  );
  captureBuiltHead(doc);
};

describe("a product page before its data", () => {
  beforeEach(() => captureBuiltHead(document.implementation.createHTMLDocument("")));

  it("already names its product, so a snapshot taken now is not every other product's", () => {
    servedFileFor("p1");
    state.story = { story: null, isLoading: true, notFound: false };
    draw();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Oatly Oat");
    expect(screen.getByText(/See 3 community ratings of Oatly Oat/)).toBeInTheDocument();
    expect(screen.getByTestId("seo")).toHaveAttribute("data-title", "Oatly Oat — Reviews | Milk Me Not");
  });

  it("does not show the previous product's name after a click to another", () => {
    servedFileFor("other");
    state.story = { story: null, isLoading: true, notFound: false };
    draw();
    expect(screen.queryByText(/Oatly/)).toBeNull();
    expect(screen.getByTestId("seo")).toHaveAttribute("data-title", "Loading — Milk Me Not");
  });

  it("does not tell a crawler to go away while it is loading", () => {
    state.story = { story: null, isLoading: true, notFound: false };
    draw();
    expect(screen.getByTestId("seo")).toHaveAttribute("data-noindex", "false");
  });

  it("keeps a failed fetch out of the index", () => {
    // No story and no notFound once loading stops: the request errored, and a
    // skeleton is not a page worth indexing.
    state.story = { story: null, isLoading: false, notFound: false };
    draw();
    expect(screen.getByTestId("seo")).toHaveAttribute("data-noindex", "true");
  });

  it("keeps a missing carton out of the index", () => {
    state.story = { story: null, isLoading: false, notFound: true };
    draw();
    expect(screen.getByTestId("seo")).toHaveAttribute("data-noindex", "true");
  });
});
