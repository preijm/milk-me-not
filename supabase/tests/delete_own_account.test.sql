-- delete_own_account. Run locally with `npx supabase test db` (needs the local
-- stack); CI has no database, so it does not run these.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path to public, extensions;

select plan(13);

-- A leaver, a bystander who commented on the leaver's rating, and an admin.
-- The auth triggers create the profiles and roles.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000d001', 'leaver@example.test'),
  ('00000000-0000-4000-8000-00000000d002', 'stayer@example.test'),
  ('00000000-0000-4000-8000-00000000d003', 'admin@example.test');
insert into public.user_roles (user_id, role)
  values ('00000000-0000-4000-8000-00000000d003', 'admin')
  on conflict do nothing;

insert into public.milk_tests (id, user_id, rating) values
  ('00000000-0000-4000-8000-0000000e0001', '00000000-0000-4000-8000-00000000d001', 7),
  ('00000000-0000-4000-8000-0000000e0002', '00000000-0000-4000-8000-00000000d002', 5);
-- The stayer reacts to the leaver's rating, and the leaver to the stayer's.
insert into public.comments (user_id, milk_test_id, content) values
  ('00000000-0000-4000-8000-00000000d002', '00000000-0000-4000-8000-0000000e0001', 'Agreed'),
  ('00000000-0000-4000-8000-00000000d001', '00000000-0000-4000-8000-0000000e0002', 'Really?');
insert into public.likes (user_id, milk_test_id) values
  ('00000000-0000-4000-8000-00000000d002', '00000000-0000-4000-8000-0000000e0001'),
  ('00000000-0000-4000-8000-00000000d001', '00000000-0000-4000-8000-0000000e0002');

-- Signed out: refused.
set local role anon;
select throws_ok(
  $$ select public.delete_own_account() $$,
  '42501', null, 'anon cannot call it'
);
reset role;

-- An admin: refused.
set local role authenticated;
set local request.jwt.claims to
  '{"sub": "00000000-0000-4000-8000-00000000d003", "role": "authenticated"}';
select throws_ok(
  $$ select public.delete_own_account() $$,
  '42501', null, 'an admin cannot delete themselves here'
);
reset role;

-- The leaver.
set local role authenticated;
set local request.jwt.claims to
  '{"sub": "00000000-0000-4000-8000-00000000d001", "role": "authenticated"}';
select lives_ok($$ select public.delete_own_account() $$, 'a member can delete their account');
reset role;

select is((select count(*)::int from auth.users where id = '00000000-0000-4000-8000-00000000d001'), 0, 'auth user is gone');
select is((select count(*)::int from public.profiles where id = '00000000-0000-4000-8000-00000000d001'), 0, 'profile is gone');
select is((select count(*)::int from public.user_roles where user_id = '00000000-0000-4000-8000-00000000d001'), 0, 'roles are gone');
select is((select count(*)::int from public.milk_tests where user_id = '00000000-0000-4000-8000-00000000d001'), 0, 'ratings are gone');
select is((select count(*)::int from public.comments where user_id = '00000000-0000-4000-8000-00000000d001'), 0, 'their comments are gone');
select is((select count(*)::int from public.comments where milk_test_id = '00000000-0000-4000-8000-0000000e0001'), 0, 'comments on their ratings are gone');
select is((select count(*)::int from public.likes where user_id = '00000000-0000-4000-8000-00000000d001'
                                                    or milk_test_id = '00000000-0000-4000-8000-0000000e0001'), 0, 'likes by and on them are gone');
select is((select count(*)::int from public.notifications where user_id = '00000000-0000-4000-8000-00000000d001'
                                                            or triggered_by_user_id = '00000000-0000-4000-8000-00000000d001'), 0, 'notifications are gone');

-- Everyone else is untouched.
select is((select count(*)::int from public.milk_tests where user_id = '00000000-0000-4000-8000-00000000d002'), 1, 'the stayer keeps their rating');
select is((select count(*)::int from public.profiles where id in ('00000000-0000-4000-8000-00000000d002', '00000000-0000-4000-8000-00000000d003')), 2, 'other profiles remain');

select * from finish();
rollback;
