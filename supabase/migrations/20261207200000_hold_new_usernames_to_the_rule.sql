-- A username is 2 to 30 letters, digits, underscores or hyphens. Until now only
-- the website said so, and for a while not even that: the rule sat in an HTML
-- pattern attribute browsers could not compile, so "bad name!" saved from
-- Settings on 7 December 2026. The forms check it in JavaScript now, but a
-- call straight to the API still skipped every form. This is the guard that
-- cannot be skipped.
--
-- Why a trigger and not a CHECK constraint: Postgres re-checks a CHECK on every
-- UPDATE of a row, whichever column changed, and NOT VALID only spares rows
-- nobody touches. A member whose name predates the rule (sign-up used to take
-- anything once sanitized) could then no longer change their country or their
-- picture — every save would fail on a name they never tried to change. The
-- trigger looks only at a name that is new or actually different, so older
-- names stay as they are until their owner picks another.
--
-- Once no profile breaks the rule this can become a plain CHECK:
--   select count(*) from public.profiles
--    where username !~ '^[a-zA-Z0-9_-]{2,30}$';
--
-- It raises 23514 (check_violation) under the name profiles_username_format,
-- so a client sees the same shape of error a CHECK would give.
--
-- Sign-up goes through here too: handle_new_user() inserts the profile, so a
-- sign-up carrying a rule-breaking name in its metadata is refused whole. A
-- Google sign-up carries no username and gets user_ plus eight hex characters,
-- which passes.

create or replace function public.enforce_username_rule() returns trigger
    language plpgsql
    set search_path to ''
    as $$
begin
  if tg_op = 'UPDATE' and new.username is not distinct from old.username then
    return new;
  end if;

  if new.username !~ '^[a-zA-Z0-9_-]{2,30}$' then
    raise exception 'username must be 2 to 30 letters, numbers, underscores or hyphens'
      using errcode = 'check_violation',
            constraint = 'profiles_username_format',
            table = 'profiles',
            schema = 'public';
  end if;

  return new;
end;
$$;

-- Postgres will not run a trigger function as an ordinary call, so the default
-- EXECUTE grant opens nothing; revoked anyway so it does not read as an API.
revoke all on function public.enforce_username_rule() from public, anon, authenticated;

create or replace trigger profiles_username_rule
  before insert or update of username on public.profiles
  for each row execute function public.enforce_username_rule();
