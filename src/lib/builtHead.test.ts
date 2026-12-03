import { afterEach, describe, expect, it } from "vitest";
import { builtProductFor, captureBuiltHead } from "./builtHead";
import { htmlForRoute } from "./staticSeo";
import { productSeo } from "./productSeo";
import { readFileSync } from "fs";

const shell = readFileSync("index.html", "utf8");
const page = (html: string) => new DOMParser().parseFromString(html, "text/html");
const seo = productSeo({ brandName: "Arla Jörd", productName: "Oat & \"Barley\"", count: 1, avgScore: 8 });

afterEach(() => captureBuiltHead(page("")));

describe("the head the build wrote for a product", () => {
  it("gives the product's name, title and description on that product's address", () => {
    captureBuiltHead(page(htmlForRoute(shell, "/product/a", seo)));
    expect(builtProductFor("/product/a")).toEqual({ name: 'Arla Jörd Oat & "Barley"', ...seo });
  });

  it("is not handed to another product reached by a click", () => {
    captureBuiltHead(page(htmlForRoute(shell, "/product/a", seo)));
    expect(builtProductFor("/product/b")).toBeNull();
  });

  it("is nothing on the bare shell, whose title is the home page's", () => {
    captureBuiltHead(page(shell));
    expect(builtProductFor("/product/a")).toBeNull();
  });

  it("removes the canonical, which Seo owns from here", () => {
    const doc = page(htmlForRoute(shell, "/product/a", seo));
    captureBuiltHead(doc);
    expect(doc.querySelector('link[rel="canonical"]')).toBeNull();
  });
});
