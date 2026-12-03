-- The public rating functions. Run locally with `npx supabase test db` (needs
-- the local stack); CI has no database, so it does not run these.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path to public, extensions;

select plan(13);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000b001', 'rater-a@example.test'),
  ('00000000-0000-4000-8000-00000000b002', 'rater-b@example.test');
update public.profiles set username = 'rater-a' where id = '00000000-0000-4000-8000-00000000b001';
update public.profiles set username = 'rater-b' where id = '00000000-0000-4000-8000-00000000b002';

insert into public.brands (id, name) values
  ('00000000-0000-4000-8000-00000000b010', 'Test Brand');
insert into public.names (id, name) values
  ('00000000-0000-4000-8000-00000000b020', 'Test Oat');
insert into public.products (id, brand_id, name_id) values
  ('00000000-0000-4000-8000-00000000b030', '00000000-0000-4000-8000-00000000b010',
   '00000000-0000-4000-8000-00000000b020');

-- Two ratings alike in every column the anonymised feed returns, down to the
-- timestamp, the way the early bulk import left them.
insert into public.milk_tests
  (user_id, product_id, rating, price_quality_ratio, drink_preference, created_at, notes)
values
  ('00000000-0000-4000-8000-00000000b001', '00000000-0000-4000-8000-00000000b030',
   7.5, 'fair', 'cold', '2024-01-01 12:00:00+00', 'first'),
  ('00000000-0000-4000-8000-00000000b002', '00000000-0000-4000-8000-00000000b030',
   7.5, 'fair', 'cold', '2024-01-01 12:00:00+00', 'second');

-- ── get_aggregated_milk_tests: one row per rating ──────────────────────────
set local role anon;
select is(
  (select count(*) from public.get_aggregated_milk_tests()
    where product_id = '00000000-0000-4000-8000-00000000b030'),
  2::bigint, 'two identical ratings come back as two rows'
);
select is(
  (select count(*) from public.get_aggregated_milk_tests()),
  (select total_tests from public.get_public_stats()),
  'the feed has as many rows as get_public_stats counts in milk_tests'
);
reset role;

select is(
  pg_get_function_result('public.get_aggregated_milk_tests()'::regprocedure),
  'TABLE(product_id uuid, rating numeric, price_quality_ratio text, country_code text, '
  || 'drink_preference text, created_at timestamp with time zone, brand_name text, '
  || 'product_name text, is_barista boolean, property_names text[], flavor_names text[])',
  'the anonymised feed still returns no id and no user'
);

-- ── get_all_milk_tests: names are for members ──────────────────────────────
-- There is one function now. A no-argument overload used to sit beside the
-- paged one and made a bare get_all_milk_tests() ambiguous, so neither could
-- be called that way; it was dropped, and a bare call takes the defaults.
select is(
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace and proname = 'get_all_milk_tests'),
  1::bigint, 'only the paged get_all_milk_tests remains'
);
set local role anon;
select is(
  (select count(*) from public.get_all_milk_tests(200, 0, '00000000-0000-4000-8000-00000000b030')),
  2::bigint, 'signed out: paged overload still returns the ratings'
);
select is(
  (select count(*) from public.get_all_milk_tests(200, 0, '00000000-0000-4000-8000-00000000b030')
    where user_id is not null),
  0::bigint, 'signed out: paged overload withholds user_id'
);
select is(
  (select array_agg(username order by username)
     from public.get_all_milk_tests(200, 0, '00000000-0000-4000-8000-00000000b030')),
  array['rater-a', 'rater-b'], 'signed out: usernames are public'
);
select is(
  (select array_agg(notes order by notes)
     from public.get_all_milk_tests(200, 0, '00000000-0000-4000-8000-00000000b030')),
  array['first', 'second'], 'signed out: the other columns are untouched'
);
select is(
  (select count(*) from public.get_all_milk_tests()
    where user_id is not null),
  0::bigint, 'signed out: a bare call resolves, and withholds user_id too'
);
reset role;

set local role authenticated;
set local request.jwt.claims to
  '{"sub": "00000000-0000-4000-8000-00000000b001", "role": "authenticated"}';
select is(
  (select array_agg(username order by username)
     from public.get_all_milk_tests(200, 0, '00000000-0000-4000-8000-00000000b030')),
  array['rater-a', 'rater-b'], 'signed in: paged overload returns usernames'
);
select is(
  (select array_agg(user_id::text order by user_id::text)
     from public.get_all_milk_tests(200, 0, '00000000-0000-4000-8000-00000000b030')),
  array['00000000-0000-4000-8000-00000000b001', '00000000-0000-4000-8000-00000000b002'],
  'signed in: paged overload returns user ids'
);
reset role;

-- The grants did not move.
select ok(has_function_privilege('anon', 'public.get_aggregated_milk_tests()', 'execute'),
  'anon can still call get_aggregated_milk_tests');
select ok(has_function_privilege('anon', 'public.get_all_milk_tests(integer, integer, uuid)', 'execute'),
  'anon can still call get_all_milk_tests(page_limit, page_offset, filter_product_id)');

select * from finish();
rollback;
