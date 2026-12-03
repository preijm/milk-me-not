import { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { SortConfig, AggregatedResult } from "@/hooks/useAggregatedResults";
import { matchesPlant } from "@/lib/plantBase";

export interface FilterOptions {
  /** Plant-base keys from `PLANT_BASES`; a product matching any of them stays. */
  plants: string[];
  barista: boolean;
  properties: string[];
  flavors: string[];
  myResultsOnly: boolean;
}

export const NO_FILTERS: FilterOptions = {
  plants: [],
  barista: false,
  properties: [],
  flavors: [],
  myResultsOnly: false,
};

const DEFAULT_SORT_CONFIG: SortConfig = {
  column: "avg_rating",
  direction: "desc",
};

export function useResultsUrlState() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const { user } = useAuth();
  const isInitialMount = useRef(true);

  // Parse filters from URL params
  const parseFiltersFromUrl = (): FilterOptions => {
    const plants = searchParams.get("plants")?.split(",").filter(Boolean) || [];
    const barista = searchParams.get("barista") === "true";
    const properties =
      searchParams.get("properties")?.split(",").filter(Boolean) || [];
    const flavors =
      searchParams.get("flavors")?.split(",").filter(Boolean) || [];
    const myResultsOnly = searchParams.get("myResultsOnly") === "true";
    return { plants, barista, properties, flavors, myResultsOnly };
  };

  // Parse sort config from URL params
  const parseSortConfigFromUrl = (): SortConfig => {
    const column =
      (searchParams.get("sortColumn") as SortConfig["column"]) || "avg_rating";
    const direction =
      (searchParams.get("sortDir") as SortConfig["direction"]) || "desc";
    return { column, direction };
  };

  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") || ""
  );
  const [sortConfig, setSortConfig] = useState<SortConfig>(
    parseSortConfigFromUrl
  );
  const [filters, setFilters] = useState<FilterOptions>(parseFiltersFromUrl);

  // Sync state from URL params when navigating back
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const urlFilters = parseFiltersFromUrl();
    const urlSortConfig = parseSortConfigFromUrl();
    const urlSearchTerm = searchParams.get("search") || "";

    setFilters(urlFilters);
    setSortConfig(urlSortConfig);
    setSearchTerm(urlSearchTerm);
  // parseFiltersFromUrl and parseSortConfigFromUrl are stable — omitting avoids infinite loop
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Update URL when search term, filters, or sort changes
  useEffect(() => {
    const params: Record<string, string> = {};

    if (searchTerm) params.search = searchTerm;
    if (filters.plants.length > 0) params.plants = filters.plants.join(",");
    if (filters.barista) params.barista = "true";
    if (filters.properties.length > 0)
      params.properties = filters.properties.join(",");
    if (filters.flavors.length > 0) params.flavors = filters.flavors.join(",");
    if (filters.myResultsOnly) params.myResultsOnly = "true";
    if (
      sortConfig.column !== DEFAULT_SORT_CONFIG.column ||
      sortConfig.direction !== DEFAULT_SORT_CONFIG.direction
    ) {
      params.sortColumn = sortConfig.column;
      params.sortDir = sortConfig.direction;
    }

    setSearchParams(params, { replace: true });

    // Store the full Results URL in sessionStorage for navigation back
    const queryString = new URLSearchParams(params).toString();
    const fullUrl = queryString ? `/results?${queryString}` : "/results";
    sessionStorage.setItem("lastResultsUrl", fullUrl);
  }, [searchTerm, filters, sortConfig, setSearchParams]);

  // Check if we should enable myResultsOnly filter from navigation state
  useEffect(() => {
    if (location.state?.myResultsOnly && user) {
      // Responding to a one-off navigation, and consuming it so a back-and-
      // forward does not re-apply the filter. The history mutation on the next
      // line has to run after commit, and splitting the two would risk applying
      // the filter without clearing the state that caused it.
      //
      // The cleaner fix is for the caller to pass this as an initial filter
      // rather than as navigation state, which would remove the effect
      // entirely. That is a change to every place that links here.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFilters((prev) => ({ ...prev, myResultsOnly: true }));
      window.history.replaceState({}, document.title);
    }
  }, [location.state, user]);

  const handleSort = (column: string) => {
    setSortConfig((current) => ({
      column,
      direction:
        current.column === column && current.direction === "asc"
          ? "desc"
          : "asc",
    }));
  };

  const handleSetSort = (column: string, direction: "asc" | "desc") => {
    setSortConfig({ column, direction });
  };

  const handleClearSort = () => {
    setSortConfig(DEFAULT_SORT_CONFIG);
  };

  return {
    searchTerm,
    setSearchTerm,
    sortConfig,
    filters,
    setFilters,
    handleSort,
    handleSetSort,
    handleClearSort,
  };
}

export function useResultsFiltering(
  aggregatedResults: AggregatedResult[],
  searchTerm: string,
  filters: FilterOptions
) {
  const { user } = useAuth();

  // Fetch user's own tests to filter products
  const { data: userTests = [] } = useQuery({
    queryKey: ["user-tests-for-filter"],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from("milk_tests_private_view" as any)
        .select("product_id")
        .eq("user_id", user.id) as unknown as { data: { product_id: string }[] | null };
      return data ?? [];
    },
    enabled: !!user && filters.myResultsOnly,
  });

  // Fetch properties and flavors to create key-to-name mapping
  const { data: properties = [] } = useQuery({
    queryKey: ["properties"],
    queryFn: async () => {
      const { data } = await supabase
        .from("properties")
        .select("*")
        .order("ordering", { ascending: true });
      return data || [];
    },
  });

  const { data: flavors = [] } = useQuery({
    queryKey: ["flavors"],
    queryFn: async () => {
      const { data } = await supabase
        .from("flavors")
        .select("*")
        .order("ordering", { ascending: true });
      return data || [];
    },
  });

  // Create mappings from keys to names
  const propertyKeyToName = useMemo(
    () => new Map(properties.map((p) => [p.key, p.name])),
    [properties]
  );
  const flavorKeyToName = useMemo(
    () => new Map(flavors.map((f) => [f.key, f.name])),
    [flavors]
  );

  const filteredResults = useMemo(() => {
    return aggregatedResults.filter((result) => {
      const searchString = searchTerm.toLowerCase();
      const searchWithSpaces = searchString.replace(/_/g, ' ');
      const matchesField = (val: string) => {
        const lower = val.toLowerCase();
        const normalized = lower.replace(/_/g, ' ');
        return lower.includes(searchString) || normalized.includes(searchString) || lower.includes(searchWithSpaces) || normalized.includes(searchWithSpaces);
      };
      const matchesSearch =
        matchesField(result.brand_name || "") ||
        matchesField(result.product_name || "") ||
        (result.property_names || []).some(matchesField) ||
        (result.flavor_names || []).some(matchesField) ||
        (result.is_barista && "barista".includes(searchString));

      // Filter by My Results Only
      if (filters.myResultsOnly && user) {
        const userProductIds = new Set(userTests.map((t) => t.product_id));
        if (!userProductIds.has(result.product_id)) {
          return false;
        }
      }

      // Filter by plant. Needs no lookup table: the base is in the name.
      if (
        filters.plants.length > 0 &&
        !filters.plants.some((key) => matchesPlant(key, result.product_name, result.property_names))
      ) {
        return false;
      }

      // Filter by Barista
      if (filters.barista && !result.is_barista) {
        return false;
      }

      // Filter by Properties
      //
      // `size > 0` because a filter nobody can evaluate is not a filter that
      // excludes everything. Filters are parsed out of the URL on first mount,
      // so a shared link like /results?properties=bio arrives with the filter
      // already on and this lookup table not yet fetched. An empty map made
      // every key translate to nothing, nothing matched, and all 220 products
      // were hidden — the reader opened a shared link and saw an empty board.
      //
      // A key that is genuinely unknown once the table *has* loaded still
      // excludes, which is right: that filter really does match nothing.
      if (filters.properties.length > 0 && propertyKeyToName.size > 0) {
        const filterPropertyNames = filters.properties
          .map((key) => propertyKeyToName.get(key))
          .filter(Boolean);
        const hasMatchingProperty = filterPropertyNames.some((filterPropName) =>
          result.property_names?.includes(filterPropName as string)
        );
        if (!hasMatchingProperty) {
          return false;
        }
      }

      // Filter by Flavors — same reasoning as the properties above.
      if (filters.flavors.length > 0 && flavorKeyToName.size > 0) {
        const filterFlavorNames = filters.flavors
          .map((key) => flavorKeyToName.get(key))
          .filter(Boolean);
        const hasMatchingFlavor = filterFlavorNames.some((filterFlavorName) =>
          result.flavor_names?.includes(filterFlavorName as string)
        );
        if (!hasMatchingFlavor) {
          return false;
        }
      }

      return matchesSearch;
    });
  }, [
    aggregatedResults,
    searchTerm,
    filters,
    user,
    userTests,
    propertyKeyToName,
    flavorKeyToName,
  ]);

  return { filteredResults };
}
