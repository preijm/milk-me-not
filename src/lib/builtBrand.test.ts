import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { brandHeads } from "./brandSeo";
import { builtBrandFor, captureBuiltBrand, hasBuiltBrand } from "./builtBrand";
import { captureBuiltProduct, hasBuiltProduct } from "./builtProduct";
import { BUILT_BRAND_ID, htmlForRoute } from "./staticSeo";

const shell = readFileSync("index.html", "utf8");
const page = (html: string) => new DOMParser().parseFromString(html, "text/html");

const heads = brandHeads([
  { brand_name: "Oatly", product_id: "o1", product_name: "Oat </script><b>$& $1", rating: 8 },
  { brand_name: "Alpro", product_id: "a1", product_name: "Soya", rating: 6 },
]);
const served = () => page(htmlForRoute(shell, "/brand/oatly", heads.oatly, BUILT_BRAND_ID));

afterEach(() => {
  localStorage.clear();
  captureBuiltBrand(page(""));
  captureBuiltProduct(page(""));
});

describe("the brand the build wrote into its file", () => {
  it("survives the trip through the file, awkward characters included", () => {
    captureBuiltBrand(served());
    expect(builtBrandFor("oatly")).toEqual(heads.oatly.data);
    expect(builtBrandFor("oatly")?.products[0].product).toBe("Oat </script><b>$& $1");
  });

  it("is not handed to another brand reached by a click", () => {
    captureBuiltBrand(served());
    expect(builtBrandFor("alpro")).toBeNull();
    expect(builtBrandFor("")).toBeNull();
  });

  it("is not mistaken for a product", () => {
    captureBuiltProduct(served());
    expect(hasBuiltProduct()).toBe(false);
  });

  it("is there for a member too, whose brand page is the same", () => {
    localStorage.setItem("sb-project-auth-token", "{}");
    captureBuiltBrand(served());
    expect(hasBuiltBrand()).toBe(true);
  });

  it("is nothing on the bare shell", () => {
    captureBuiltBrand(page(shell));
    expect(hasBuiltBrand()).toBe(false);
  });

  it("is nothing when the file's data is broken", () => {
    const doc = served();
    doc.getElementById(BUILT_BRAND_ID)!.textContent = "{";
    captureBuiltBrand(doc);
    expect(hasBuiltBrand()).toBe(false);
  });
});
