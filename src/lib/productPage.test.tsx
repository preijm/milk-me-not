import { describe, expect, it, vi } from "vitest";
import { lazy, Suspense } from "react";
import { render, screen } from "@testing-library/react";
import { loadProductPage, preloadProductPage } from "./productPage";

vi.mock("@/pages/ProductDetails", () => ({ default: () => <h1>the page</h1> }));

describe("the product page's code", () => {
  it("draws with no spinner once it has been fetched ahead", async () => {
    await preloadProductPage();
    const fallback = vi.fn(() => null);
    const Fallback = () => fallback();
    const Page = lazy(loadProductPage);
    render(
      <Suspense fallback={<Fallback />}>
        <Page />
      </Suspense>,
    );
    expect(screen.getByRole("heading")).toHaveTextContent("the page");
    expect(fallback).not.toHaveBeenCalled();
  });
});
