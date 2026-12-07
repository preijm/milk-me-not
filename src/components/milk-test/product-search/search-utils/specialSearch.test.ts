import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A small stand-in for PostgREST that answers the way the real one does for the
 * filters this folder uses. `property_names` and `flavor_names` are `text[]` in
 * `product_search_view`, so:
 *  - `ilike` on them fails with 42883 (there is no `text[] ~~* unknown`);
 *  - `cs` / `ov` compare whole elements, so a `%` inside the braces is a
 *    literal character and matches nothing.
 */
const db = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  requests: [] as string[],
}));

vi.mock("@/integrations/supabase/client", () => {
  type Row = Record<string, unknown>;
  type Result = { data: Row[] | null; error: { code: string; message: string } | null };

  const parseArray = (literal: string): string[] =>
    literal
      .replace(/^\{|\}$/g, "")
      .split(",")
      .map((element) => element.trim().replace(/^"|"$/g, "").replace(/\\(.)/g, "$1"))
      .filter((element) => element.length > 0);

  // Split "a.cs.{x,y},b.ov.{z}" on the commas that sit outside the braces.
  const splitConditions = (expression: string): string[] => {
    const parts: string[] = [];
    let depth = 0;
    let current = "";
    for (const char of expression) {
      if (char === "{") depth++;
      if (char === "}") depth--;
      if (char === "," && depth === 0) {
        parts.push(current);
        current = "";
      } else {
        current += char;
      }
    }
    if (current) parts.push(current);
    return parts;
  };

  const test = (row: Row, column: string, operator: string, value: string): boolean => {
    const cell = row[column];
    if (operator === "ilike" || operator === "like") {
      if (Array.isArray(cell) || column.endsWith("_names")) {
        throw { code: "42883", message: "operator does not exist: text[] ~~* unknown" };
      }
      return String(cell ?? "").toLowerCase().includes(value.replace(/%/g, "").toLowerCase());
    }
    const elements = Array.isArray(cell) ? (cell as string[]) : [];
    const wanted = parseArray(value);
    if (operator === "cs") return wanted.every((key) => elements.includes(key));
    if (operator === "ov") return wanted.some((key) => elements.includes(key));
    throw { code: "PGRST100", message: `unsupported operator ${operator}` };
  };

  const query = (table: string) => {
    const filters: ((row: Row) => boolean)[] = [];
    let max = Infinity;
    const run = (): Result => {
      try {
        const rows = (db.tables[table] ?? []).filter((row) => filters.every((f) => f(row)));
        return { data: rows.slice(0, max), error: null };
      } catch (error) {
        return { data: null, error: error as Result["error"] };
      }
    };
    const builder = {
      select: () => builder,
      order: () => builder,
      limit: (count: number) => {
        max = count;
        return builder;
      },
      eq: (column: string, value: unknown) => {
        filters.push((row) => row[column] === value);
        return builder;
      },
      filter: (column: string, operator: string, value: string) => {
        db.requests.push(`${table}?${column}=${operator}.${value}`);
        filters.push((row) => test(row, column, operator, value));
        return builder;
      },
      overlaps: (column: string, values: string[]) =>
        builder.filter(column, "ov", `{${values.join(",")}}`),
      or: (expression: string) => {
        db.requests.push(`${table}?or=(${expression})`);
        const conditions = splitConditions(expression).map((condition) => {
          const [column, operator, ...rest] = condition.split(".");
          return (row: Row) => test(row, column, operator, rest.join("."));
        });
        filters.push((row) => conditions.some((condition) => condition(row)));
        return builder;
      },
      then: (resolve: (result: Result) => unknown) => Promise.resolve(run()).then(resolve),
    };
    return builder;
  };

  return { supabase: { from: (table: string) => query(table) } };
});

import { performFlavorSearch, performPropertySearch } from "./specialSearch";
import { searchByCommonTerms, searchByPercentage } from "./commonProperties";
import { clearKeyListCache } from "./propertyKeys";
import type { ProductSearchResult } from "./types";

const product = (id: string, property_names: string[] | null, flavor_names: string[] | null) => ({
  id,
  brand_id: `brand-${id}`,
  brand_name: "Brand",
  product_name: `Product ${id}`,
  product_name_id: `name-${id}`,
  is_barista: false,
  property_names,
  flavor_names,
});

const run = async (
  search: (term: string, ids: Set<string>, results: ProductSearchResult[]) => Promise<void>,
  term: string,
) => {
  const results: ProductSearchResult[] = [];
  await search(term, new Set<string>(), results);
  return results.map((result) => result.id).sort();
};

let errors: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  clearKeyListCache();
  db.requests.length = 0;
  db.tables = {
    properties: [
      { key: "organic", name: "Organic" },
      { key: "no_sugar", name: "No added sugar" },
      { key: "gluten_free", name: "Gluten free" },
      { key: "three_point_five_percent", name: "3.5% fat" },
    ],
    flavors: [
      { key: "vanilla", name: "Vanilla" },
      { key: "salted_caramel", name: "Salted caramel" },
    ],
    product_search_view: [
      product("organic-oat", ["organic", "gluten_free"], null),
      product("vanilla-soy", ["no_sugar"], ["vanilla"]),
      product("caramel-oat", null, ["salted_caramel"]),
      product("whole", ["three_point_five_percent"], null),
      product("plain", null, null),
    ],
  };
  vi.spyOn(console, "log").mockImplementation(() => {});
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("search by property and flavour", () => {
  it("finds products by a property name without a failing request", async () => {
    expect(await run(performPropertySearch, "organic")).toEqual(["organic-oat"]);
    expect(errors).not.toHaveBeenCalled();
  });

  it("finds products by a flavour name without a failing request", async () => {
    expect(await run(performFlavorSearch, "vanilla")).toEqual(["vanilla-soy"]);
    expect(errors).not.toHaveBeenCalled();
  });

  it("matches a multi-word term against the key and the display name", async () => {
    expect(await run(performPropertySearch, "gluten free")).toEqual(["organic-oat"]);
    expect(await run(performPropertySearch, "added sugar")).toEqual(["vanilla-soy"]);
    expect(await run(performFlavorSearch, "salted caramel")).toEqual(["caramel-oat"]);
    expect(errors).not.toHaveBeenCalled();
  });

  it("asks the view nothing when the term matches no property or flavour", async () => {
    expect(await run(performPropertySearch, "oatly")).toEqual([]);
    expect(await run(performFlavorSearch, "oatly")).toEqual([]);
    expect(db.requests).toEqual([]);
  });

  it("never sends a pattern operator or a wildcard to an array column", async () => {
    await run(performPropertySearch, "organic");
    await run(performFlavorSearch, "vanilla");
    await run(searchByCommonTerms, "organic");
    await run(searchByPercentage, "3.5%");
    expect(db.requests.length).toBeGreaterThan(0);
    for (const request of db.requests) {
      expect(request).not.toMatch(/like/);
      expect(request).not.toContain("%");
    }
  });

  it("skips products that an earlier search already added", async () => {
    const results: ProductSearchResult[] = [];
    await performPropertySearch("organic", new Set(["organic-oat"]), results);
    expect(results).toEqual([]);
  });
});

describe("search by common terms and percentages", () => {
  it("finds products whose property key contains a common term", async () => {
    expect(await run(searchByCommonTerms, "organic")).toEqual(["organic-oat"]);
    expect(await run(searchByCommonTerms, "sugar free")).toEqual(["organic-oat"]);
  });

  it("finds products by a typed percentage", async () => {
    expect(await run(searchByPercentage, "3.5%")).toEqual(["whole"]);
  });
});
