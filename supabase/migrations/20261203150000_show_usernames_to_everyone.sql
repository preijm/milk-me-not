-- Usernames are public again; user ids stay for members.
--
-- 20261203130000 withheld both user_id and username from signed-out callers,
-- and the site drew a blurred placeholder where the name would be. Visitors
-- read that as something being kept from them. Rating sites that show reviews
-- to visitors (Untappd, Vivino, Letterboxd) show the username with them, and a
-- username here is a nickname chosen for the ratings, not a real name.
--
-- So username is returned to everyone. user_id is still NULL for a signed-out
-- caller: nothing a visitor sees needs it, and a username is enough to say who
-- rated something.
--
-- Only the paged overload exists (20261203140000 dropped the other).
-- CREATE OR REPLACE with the same signature and return type keeps its grants,
-- and no table is created, so nothing needs a GRANT.
CREATE OR REPLACE FUNCTION "public"."get_all_milk_tests"("page_limit" integer DEFAULT 50, "page_offset" integer DEFAULT 0, "filter_product_id" "uuid" DEFAULT NULL::"uuid") RETURNS TABLE("id" "uuid", "user_id" "uuid", "product_id" "uuid", "rating" numeric, "notes" "text", "shop_name" "text", "country_code" "text", "price_quality_ratio" "text", "picture_path" "text", "drink_preference" "text", "created_at" timestamp with time zone, "brand_id" "uuid", "brand_name" "text", "product_name" "text", "username" "text", "is_barista" boolean, "property_names" "text"[], "flavor_names" "text"[])
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
    SELECT 
        mt.id,
        CASE WHEN auth.uid() IS NULL THEN NULL ELSE mt.user_id END as user_id,
        mt.product_id,
        mt.rating,
        mt.notes,
        mt.shop_name,
        mt.country_code,
        mt.price_quality_ratio,
        mt.picture_path,
        mt.drink_preference,
        mt.created_at,
        b.id as brand_id,
        b.name as brand_name,
        n.name as product_name,
        p.username,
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
    LEFT JOIN public.profiles p ON mt.user_id = p.id
    LEFT JOIN public.product_properties pp ON prod.id = pp.product_id
    LEFT JOIN public.properties prop ON pp.property_id = prop.id
    LEFT JOIN public.product_flavors pf ON prod.id = pf.product_id
    LEFT JOIN public.flavors fl ON pf.flavor_id = fl.id
    WHERE mt.is_hidden_from_feed = false
      AND (filter_product_id IS NULL OR mt.product_id = filter_product_id)
    GROUP BY 
        mt.id, mt.user_id, mt.product_id, mt.rating, mt.notes, mt.shop_name, 
        mt.country_code, mt.price_quality_ratio, mt.picture_path, mt.drink_preference, 
        mt.created_at, b.id, b.name, n.name, p.username, prod.is_barista
    ORDER BY mt.created_at DESC
    LIMIT LEAST(page_limit, 200)
    OFFSET page_offset;
$$;
