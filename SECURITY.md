# Security Policy

## Supported versions

Only the live site, [milkmenot.com](https://milkmenot.com), is supported. It
deploys from `main` on every merge, so a fix reaches everyone as soon as it
lands. There are no older versions to patch.

## Reporting a vulnerability

Please **do not open a public issue** for a security problem.

Report it privately through GitHub instead:

1. Go to the [Security tab](https://github.com/preijm/milk-me-not/security) of this repository.
2. Click **Report a vulnerability**.
3. Describe what you found, how to reproduce it, and what an attacker could do with it.

Only the maintainer can see the report. You can expect an acknowledgement
within a week, and we will keep you posted in the advisory while a fix is
made. Once it is fixed, we are happy to credit you in the advisory if you
want.

## Scope

In scope:

- The website at milkmenot.com and the code in this repository
- Its Supabase database rules (row-level security, grants) and Edge Functions
  in `supabase/`

Out of scope:

- The Supabase publishable key (`sb_publishable_…`) in the app bundle. It is
  public by design and only grants what row-level security allows anonymous
  visitors.
- The Mapbox and Sentry keys in the bundle, which are also public by design
- Denial-of-service and volume testing; please don't load-test the live site
- Problems in third-party services themselves (Supabase, Cloudflare, Mapbox,
  Sentry); report those to the vendor

## How the app is secured

The details live beside the code they describe:
[docs/supabase.md](./docs/supabase.md) covers row-level security, grants and
keys, and `public/_headers` holds the Content Security Policy and other
response headers.
