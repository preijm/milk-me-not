-- profiles.username: a new or changed name must be 2 to 30 letters, digits,
-- underscores or hyphens; a name from before the rule is left alone until its
-- owner changes it. Run locally with `npx supabase test db`; CI has no database.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path to public, extensions;

select plan(13);

-- Sign-up creates the profile through handle_new_user(), so these go in the
-- way a real account does.
select lives_ok(
  $$insert into auth.users (id, email, raw_user_meta_data) values
      ('00000000-0000-4000-8000-0000000e0001', 'oat@example.test', '{"username": "oat-fan_2"}')$$,
  'an email sign-up with a name inside the rule is created'
);
select lives_ok(
  $$insert into auth.users (id, email, raw_user_meta_data) values
      ('00000000-0000-4000-8000-0000000e0002', 'google@example.test', '{"full_name": "Oat Fan"}')$$,
  'a Google sign-up, which carries no username, is created'
);
select matches(
  (select username from public.profiles where id = '00000000-0000-4000-8000-0000000e0002'),
  '^user_[0-9a-f]{8}$',
  'and gets a generated name that passes the rule'
);
select throws_ok(
  $$insert into auth.users (id, email, raw_user_meta_data) values
      ('00000000-0000-4000-8000-0000000e0003', 'bad@example.test', '{"username": "bad name!"}')$$,
  '23514', null, 'a sign-up carrying a rule-breaking name is refused'
);

select throws_ok(
  $$update public.profiles set username = 'bad name!' where id = '00000000-0000-4000-8000-0000000e0001'$$,
  '23514', null, 'a space and an exclamation mark are refused'
);
select throws_ok(
  $$update public.profiles set username = 'a' where id = '00000000-0000-4000-8000-0000000e0001'$$,
  '23514', null, 'one character is too short'
);
select throws_ok(
  $$update public.profiles set username = repeat('a', 31) where id = '00000000-0000-4000-8000-0000000e0001'$$,
  '23514', null, 'thirty-one characters is too long'
);
select throws_ok(
  $$update public.profiles set username = E'oatfan\n' where id = '00000000-0000-4000-8000-0000000e0001'$$,
  '23514', null, 'a trailing newline does not slip past the end anchor'
);
select lives_ok(
  $$update public.profiles set username = repeat('a', 30) where id = '00000000-0000-4000-8000-0000000e0001'$$,
  'thirty characters saves'
);

-- A name from before the rule. The trigger is switched off only to plant it.
alter table public.profiles disable trigger profiles_username_rule;
update public.profiles set username = 'Old Name' where id = '00000000-0000-4000-8000-0000000e0002';
alter table public.profiles enable trigger profiles_username_rule;

select lives_ok(
  $$update public.profiles set avatar_url = 'https://example.test/a.png'
     where id = '00000000-0000-4000-8000-0000000e0002'$$,
  'an older name does not stop its owner changing their picture'
);
select lives_ok(
  $$update public.profiles set username = 'Old Name', avatar_url = null
     where id = '00000000-0000-4000-8000-0000000e0002'$$,
  'nor does sending the same older name back, as the profile dialog does'
);
select throws_ok(
  $$update public.profiles set username = 'Older Name' where id = '00000000-0000-4000-8000-0000000e0002'$$,
  '23514', null, 'but changing it to another rule-breaking name is refused'
);
select lives_ok(
  $$update public.profiles set username = 'new_name' where id = '00000000-0000-4000-8000-0000000e0002'$$,
  'and changing it to a name inside the rule saves'
);

select * from finish();
rollback;
