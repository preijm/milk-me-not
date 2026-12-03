-- milk_tests.drink_preference: every option the rating form offers saves, and
-- a rating added without one starts on "cold" as the form does. Run locally
-- with `npx supabase test db`; CI has no database.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path to public, extensions;

select plan(4);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000d001', 'drinker@example.test');
insert into public.brands (id, name) values
  ('00000000-0000-4000-8000-00000000d010', 'Drink Test Brand');
insert into public.names (id, name) values
  ('00000000-0000-4000-8000-00000000d020', 'Drink Test Oat');
insert into public.products (id, brand_id, name_id) values
  ('00000000-0000-4000-8000-00000000d030', '00000000-0000-4000-8000-00000000d010',
   '00000000-0000-4000-8000-00000000d020');

select lives_ok(
  $$insert into public.milk_tests (user_id, product_id, rating, drink_preference)
    values ('00000000-0000-4000-8000-00000000d001', '00000000-0000-4000-8000-00000000d030', 8, 'tea')$$,
  'tea saves'
);
select lives_ok(
  $$insert into public.milk_tests (user_id, product_id, rating, drink_preference)
    select '00000000-0000-4000-8000-00000000d001', '00000000-0000-4000-8000-00000000d030', 8, d
      from unnest(array['cold', 'hot', 'coffee']) as d$$,
  'cold, hot and coffee still save'
);
select throws_ok(
  $$insert into public.milk_tests (user_id, product_id, rating, drink_preference)
    values ('00000000-0000-4000-8000-00000000d001', '00000000-0000-4000-8000-00000000d030', 8, 'juice')$$,
  '23514', null, 'anything else is refused'
);

insert into public.milk_tests (id, user_id, product_id, rating)
values ('00000000-0000-4000-8000-00000000d040', '00000000-0000-4000-8000-00000000d001',
        '00000000-0000-4000-8000-00000000d030', 8);
select is(
  (select drink_preference from public.milk_tests where id = '00000000-0000-4000-8000-00000000d040'),
  'cold', 'a rating added without a drink preference starts on cold'
);

select * from finish();
rollback;
