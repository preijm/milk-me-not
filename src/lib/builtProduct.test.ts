import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { builtProductFor, captureBuiltProduct } from "./builtProduct";
import { htmlForRoute } from "./staticSeo";
import { productHeads } from "./productSeo";

const A = "1d610abd-f24f-4db2-b9ae-0e7a9e07bb24";
const B = "57014af5-ae9a-4c57-b0ba-65c0d895d9cb";
const shell = readFileSync("index.html", "utf8");
const page = (html: string) => new DOMParser().parseFromString(html, "text/html");

const rows = [
  { product_id: A, brand_name: "Oatly", product_name: "Oat", rating: 8, price_quality_ratio: "good_deal", created_at: "2025-01-01", country_code: "NL" },
  { product_id: A, brand_name: "Oatly", product_name: "Oat", rating: null, price_quality_ratio: null },
];
const facts = [
  { id: A, brand_name: "Oatly", product_name: "Oat </script><b>$& $1", is_barista: true, property_names: ["no_sugar"], flavor_names: null, brand_id: "x" },
];
const served = () => {
  const heads = productHeads(rows, facts);
  return page(htmlForRoute(shell, `/product/${A}`, heads[A]));
};

afterEach(() => {
  localStorage.clear();
  captureBuiltProduct(page(""));
});

describe("the product the build wrote into its file", () => {
  it("survives the trip through the file, awkward characters included", () => {
    captureBuiltProduct(served());
    expect(builtProductFor(A)?.product).toEqual({
      id: A,
      brand_name: "Oatly",
      product_name: "Oat </script><b>$& $1",
      is_barista: true,
      property_names: ["no_sugar"],
      flavor_names: null,
    });
  });

  it("carries only the score and price call of each rating, not who or when", () => {
    captureBuiltProduct(served());
    expect(builtProductFor(A)?.ratings).toEqual([
      { rating: 8, price_quality_ratio: "good_deal" },
      { rating: null, price_quality_ratio: null },
    ]);
  });

  it("is not handed to another product reached by a click", () => {
    captureBuiltProduct(served());
    expect(builtProductFor(B)).toBeNull();
  });

  it("is nothing on the bare shell", () => {
    captureBuiltProduct(page(shell));
    expect(builtProductFor(A)).toBeNull();
  });

  it("is nothing for a member, whose list holds names and notes the file does not", () => {
    localStorage.setItem("sb-project-auth-token", "{}");
    captureBuiltProduct(served());
    expect(builtProductFor(A)).toBeNull();
  });

  it("is nothing when the file's data is broken", () => {
    const doc = served();
    doc.getElementById("built-product")!.textContent = "{";
    captureBuiltProduct(doc);
    expect(builtProductFor(A)).toBeNull();
  });

  it("is left out of the file when the product facts could not be read", () => {
    const heads = productHeads(rows, null);
    expect(htmlForRoute(shell, `/product/${A}`, heads[A])).not.toContain("built-product");
  });
});
