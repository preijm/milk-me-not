-- The rating form has offered four ways to drink a milk (cold, hot, coffee,
-- tea) since at least 26 November 2026, but this check still allowed only
-- three. Picking "Tea" made the insert fail, which is why none of the 375
-- ratings at the time said tea.
alter table public.milk_tests
  drop constraint if exists milk_tests_drink_preference_check;

alter table public.milk_tests
  add constraint milk_tests_drink_preference_check
  check (drink_preference = any (array['cold', 'hot', 'coffee', 'tea']));

-- The form starts on "cold", but a rating added straight into the database
-- got nothing. Give it the same starting point the form has.
alter table public.milk_tests
  alter column drink_preference set default 'cold';

-- One such rating existed when this ran (added by hand on 3 December 2026);
-- every other rating had a drink preference.
update public.milk_tests
  set drink_preference = 'cold'
  where drink_preference is null;
