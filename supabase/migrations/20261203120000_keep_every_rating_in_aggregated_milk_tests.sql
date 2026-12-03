-- Every rating is its own row in get_aggregated_milk_tests().
--
-- The function is the anonymised per-rating feed behind the scoreboard, the
-- charts, the map, the brand pages and the homepage totals. Its GROUP BY is
-- there only to fold the property and flavour joins back into arrays, but it
-- grouped by what a rating *says* (product, score, price verdict, country,
-- preference, timestamp) and not by which rating it *is*. Two ratings of one
-- product that agree on all of those came back as a single row.
--
-- That is not hypothetical: most early ratings carry the same epoch timestamp,
-- so two people giving one product the same score is enough. On 2026-12-03
-- production held 374 rows in milk_tests and the function returned 364. The
-- ten missing ratings made counts low, and a product whose two ratings merged
-- showed as "rated once", which also keeps it out of the ranking.
--
-- The only change is mt.id in the GROUP BY. The id is grouped on, never
-- returned: the function stays anonymising, and its signature, return
-- columns, SECURITY DEFINER and search_path are exactly the baseline's.
-- CREATE OR REPLACE keeps the owner and the existing EXECUTE grants (anon,
-- authenticated, service_role), so none are restated here.

CREATE OR REPLACE FUNCTION "public"."get_aggregated_milk_tests"() RETURNS TABLE("product_id" "uuid", "rating" numeric, "price_quality_ratio" "text", "country_code" "text", "drink_preference" "text", "created_at" timestamp with time zone, "brand_name" "text", "product_name" "text", "is_barista" boolean, "property_names" "text"[], "flavor_names" "text"[])
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
    SELECT
        mt.product_id,
        mt.rating,
        mt.price_quality_ratio,
        mt.country_code,
        mt.drink_preference,
        mt.created_at,
        b.name as brand_name,
        n.name as product_name,
        prod.is_barista,
        COALESCE(
            ARRAY_AGG(DISTINCT prop.name) FILTER (WHERE prop.name IS NOT NULL),
            ARRAY[]::text[]
        ) as property_names,
        COALESCE(
            ARRAY_AGG(DISTINCT fl.name) FILTER (WHERE fl.name IS NOT NULL),
            ARRAY[]::text[]
        ) as flavor_names
    FROM public.milk_tests mt
    LEFT JOIN public.products prod ON mt.product_id = prod.id
    LEFT JOIN public.brands b ON prod.brand_id = b.id
    LEFT JOIN public.names n ON prod.name_id = n.id
    LEFT JOIN public.product_properties pp ON prod.id = pp.product_id
    LEFT JOIN public.properties prop ON pp.property_id = prop.id
    LEFT JOIN public.product_flavors pf ON prod.id = pf.product_id
    LEFT JOIN public.flavors fl ON pf.flavor_id = fl.id
    GROUP BY
        mt.id,
        mt.product_id, mt.rating, mt.price_quality_ratio, mt.country_code,
        mt.drink_preference, mt.created_at, b.name, n.name, prod.is_barista;
$$;
