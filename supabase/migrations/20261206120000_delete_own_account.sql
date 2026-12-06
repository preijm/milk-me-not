-- Let a member delete their own account, and everything they posted with it.
--
-- There was no way to do this short of emailing us, which GDPR's right to
-- erasure does not consider good enough. Settings now has a "Delete account"
-- button that calls this function.
--
-- What goes, and why each line is here rather than an ON DELETE CASCADE:
-- most user columns were never given a foreign key (comments, likes,
-- notifications, notification_preferences, security_log), and the two that
-- were (milk_tests -> profiles and -> auth.users) have no cascade, so a bare
-- DELETE FROM auth.users would fail on the first rating. Spelling it out here
-- keeps the baseline untouched and makes the order visible.
--
-- Ratings are deleted, not anonymised. A rating without its author cannot be
-- edited, reported to anyone or explained, and "deleted user" rows would need
-- their own UI everywhere a username is drawn. The scoreboard averages move a
-- little; that is the honest outcome.
--
-- Photos are NOT removed here: storage.objects refuses direct deletes, so the
-- client empties the member's folders through the Storage API first (both
-- buckets' delete policies allow the owner). Anything it misses is picked up
-- by scripts/prune-orphan-photos.ts, since no rating points at it any more.
--
-- Admins are refused. There are two of them and a role is assigned by hand;
-- an admin who really wants to leave asks the other one to remove the role
-- first.
CREATE OR REPLACE FUNCTION "public"."delete_own_account"() RETURNS void
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501';
  END IF;

  IF public.has_role(_uid, 'admin') THEN
    RAISE EXCEPTION 'Admin accounts cannot be deleted from Settings'
      USING ERRCODE = '42501';
  END IF;

  -- Other people's reactions to this member's ratings go with the ratings.
  DELETE FROM public.notifications
   WHERE user_id = _uid
      OR triggered_by_user_id = _uid
      OR milk_test_id IN (SELECT id FROM public.milk_tests WHERE user_id = _uid);
  DELETE FROM public.comments
   WHERE user_id = _uid
      OR milk_test_id IN (SELECT id FROM public.milk_tests WHERE user_id = _uid);
  DELETE FROM public.likes
   WHERE user_id = _uid
      OR milk_test_id IN (SELECT id FROM public.milk_tests WHERE user_id = _uid);

  DELETE FROM public.milk_tests WHERE user_id = _uid;
  DELETE FROM public.notification_preferences WHERE user_id = _uid;
  DELETE FROM public.security_log WHERE user_id = _uid;
  DELETE FROM public.profiles WHERE id = _uid;

  -- user_roles, mfa_recovery_codes and mfa_recovery_failures cascade;
  -- product_barcodes.created_by is set to NULL (a barcode is not personal).
  -- auth.identities, sessions and MFA factors cascade inside auth.
  DELETE FROM auth.users WHERE id = _uid;
END;
$$;

ALTER FUNCTION "public"."delete_own_account"() OWNER TO "postgres";

-- The default privileges grant EXECUTE to anon by name, so revoking from
-- PUBLIC alone would leave it callable signed out (docs/supabase.md). It
-- would do nothing for anon, but say what we mean.
REVOKE ALL ON FUNCTION "public"."delete_own_account"() FROM PUBLIC, "anon";
GRANT EXECUTE ON FUNCTION "public"."delete_own_account"() TO "authenticated";
GRANT EXECUTE ON FUNCTION "public"."delete_own_account"() TO "service_role";
