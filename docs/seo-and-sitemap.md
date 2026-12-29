# SEO heads and the sitemap

_Moved out of CLAUDE.md on 2026-11-24 so it is read only when needed._

## Nine routes get their own HTML file, and only the head differs
Every URL used to be served the same `index.html`: one title, one description,
no canonical. The right ones arrived only after React ran. Google reads the raw
file first, and in October 2026 Search Console had four of six known pages
filed as duplicates or "crawled, not indexed".

`routeHeads` in `vite.config.ts` now writes `about.html`, `results.html` and
seven more beside `index.html`, each with its own title, description, canonical
and `og:url`. The strings come from `STATIC_SEO` in `src/lib/staticSeo.ts`,
which the pages' own `<Seo>` calls read too, so the file and the rendered page
cannot disagree. A fixed public page added later wants an entry there.

Three things that look like omissions and are not:

- **`index.html` has no canonical and must not get one.** The Worker serves it
  for every address with no file of its own — `/product/:id`, `/brand/:slug` —
  so a canonical in it would tell Google all of those are the home page.
  Rated products and rated brands now have files of their own (below); those
  rated since the last deploy still fall through to it. That
  is also why `/` is not in `STATIC_SEO`.
- **The body is still empty.** Markup placed in `#root` is torn down and
  redrawn by `createRoot` on every visit — content, spinner, content — unless
  the app hydrates it, which means rendering the whole provider tree in Node.
- **`main.tsx` deletes the canonical the build wrote.** `<Seo>` adds its own a
  moment later. Left in, the build's would sit first in the head and go stale
  on a Back press, and Counterscale reads the first canonical it finds.

They are `about.html`, not `about/index.html`: the Worker serves a file at the
bare path and a folder index at the path with a trailing slash.

## Every rated product gets its own HTML file too
The nine fixed routes were fixed, but `/product/:id` still fell through to
`index.html`: the home page's title, an `og:url` of the home page, and no
canonical. In November 2026 Search Console filed 11 product URLs as "duplicate
without user-selected canonical", and a validation run failed on 24 Nov. The
www and http addresses in that list already 301 to `https://milkmenot.com`; the
real cause was the identical raw HTML.

`scripts/generate-sitemap.ts` already reads every rating, so it now also writes
one head per rated product to `node_modules/.cache/milkmenot/product-heads.json`
(`productHeads` in `src/lib/productSeo.ts`). `routeHeads` reads that file after
the bundle is written and stamps each into `dist/product/<id>.html` with
`htmlForRoute` — the same function the fixed routes use, so the canonical and
`og:url` match the sitemap's `<loc>` exactly. The Worker serves
`product/<id>.html` at `/product/<id>`; checked with `wrangler dev`.
`ProductDetails` builds its `<Seo>` title and description with the same
`productSeo`, so file and page say the same thing.

- **A product rated since the last deploy has no file** and gets `index.html`,
  as every product did before. Deploys follow every merge, so the gap is short.
- **The JSON is always written**, `{}` when the fetch fails, so a stale file
  from an earlier run can never ship old heads.
- **The count in the file can be off by one or two** from what the loaded page
  shows (the page counts with its own query). `<Seo>` replaces it on load; the
  canonical, which is what this is for, never differs.
- **The file carries the product's data too**, as JSON in `#built-product`,
  read by `src/lib/builtProduct.ts` as the product queries' `initialData`.
  Googlebot's snapshot sometimes lands before the database answers; in December
  2026 stored copies were "Loading — Milk Me Not" over the same grey blocks, and
  unrelated products were filed as "Google chose a different canonical". The
  26 November heads did not stop it: `<Seo>` overwrote them while loading.
  - Dated 0, so the database is still asked at once. The facts come from
    `product_search_view`, as on the page: the ratings spell labels differently.
  - Not for members (a stored session), whose list holds names and notes; and
    not on a click from another page. Both load as before.
  - `main.tsx` fetches the page's chunk before mounting, so no spinner is drawn.
    It must not be a top-level await: chunks can import the entry, and deadlock.

## Every rated brand gets its own HTML file too
Done the same way in December 2026, after Search Console still listed 9 URLs as
"duplicate without user-selected canonical" with the products already fixed:
`/brand/alpro` was served the home page's title and no canonical.

`brandHeads` in `src/lib/brandSeo.ts` folds the same ratings into one head per
brand, keyed by `brandSlug`, and the prebuild script writes them to
`node_modules/.cache/milkmenot/brand-heads.json`. `routeHeads` stamps each into
`dist/brand/<slug>.html`. `BrandDetail` builds its `<Seo>` with the same
`brandSeo`, and the counts follow the page's own rules (scored ratings only,
the first spelling whose slug matches), so file and loaded page agree.

- **The file carries that one brand's data**, since late December 2026, as JSON
  in `#built-brand`: name, average, rating count, products and ranks. Until then
  it held none, because ranks need the whole board and that is too much to put
  in every file. The build now works the ranks out and ships only the answer.
  Preventive: no brand had yet been filed under "Google chose a different
  canonical", but every one drew the same grey block until the ratings came.
  - `brandView` (`src/components/brand/brandView.ts`) makes it, and the page
    runs the same function over the live ratings, so nothing shifts when they
    replace it. It is loaded in Node, so relative imports only.
  - `src/lib/builtBrand.ts` reads it, and hands it out only for its own slug.
    It is **not** in the query cache: `RATING_FACTS_KEY` is the whole board, and
    other pages would take one brand for all of it.
  - Dates, countries and raters are left out; the page shows none of them.
    Members get the data too, as the page is the same for everyone.
  - `main.tsx` fetches the page's chunk before mounting, as for products.
- **Without data** — a click from another page, or a brand rated since the last
  deploy — `BrandDetail` sets the canonical alone while it loads, so a snapshot
  taken then still has one (`main.tsx` removes the file's own).

## The sitemap reads the database, and is not committed
`public/sitemap.xml` was nine hand-written routes. Google still found product
pages — but slowly, and on the wrong host: of the four URLs under "crawled —
currently not indexed" in November 2026, two were `www` product pages. Those
are the pages carrying `aggregateRating` JSON-LD, so they are the ones worth
naming.

`scripts/generate-sitemap.ts` now reads every rating from
`get_aggregated_milk_tests` — the same RPC `useRatingFacts` calls — and writes
one entry per product that has been rated at least once, 233 of 234, each with
`lastmod` set to its newest rating. The builder itself is
`src/lib/sitemap.ts`, not beside the script, because vitest only collects
`src/**` and this wanted tests.

**The file is gitignored, and that is forced rather than tidy.** With a
`lastmod` per product, every `npm run dev` in every worktree rewrites it, and a
tracked file that rewrites itself sits in the working tree waiting for a
`git add -A` — which is the first incident in `worktrees-and-branches.md`. The
` M public/sitemap.xml` that sat in two worktrees for weeks was this already,
in its mildest form.

That only works because **`bun run build` does fire `prebuild`.** Confirmed in a
deploy run log rather than assumed — `bunx tsx scripts/generate-sitemap.ts`
followed by `sitemap.xml written`. If that ever stops being true the site ships
no sitemap at all, and nothing else would say so.

Three things that look like omissions and are not:

- **A failed fetch writes the nine fixed routes and warns, never fails.** A
  short sitemap is a smaller problem than a deploy that does not happen — and a
  *missing* file is worse than both, because the assets Worker answers any
  unknown path with `index.html` and a 200, so `/sitemap.xml` would serve HTML
  and Google would read markup as a sitemap. Proven by pointing the client at
  an unreachable host: 9 entries, exit 0.
- **Unrated products are left out.** That page has no `aggregateRating` and
  little else, which is exactly what lands in "crawled — currently not
  indexed". Today that is one product of 234.
- **Brand pages are in** since December 2026, one per rated brand, each with
  `lastmod` set to its newest rating. `brandEntries` reads the same heads the
  build stamps into files, so every brand `<loc>` has a file with that
  canonical.

Two traps. Each `<loc>` must match the canonical `Seo.tsx` emits exactly —
`${SITE_URL}${path}`, no trailing slash — or the sitemap invents a second
address for a page. And PostgREST caps a response at 1000 rows by default: 363
today, and past that this truncates silently, with `/results` reading the same
call and thinning out first.



## Reading the Search Console page-indexing report
A walk through every row of "Waarom pagina's niet worden geïndexeerd", made on
7–12 December 2026, with each cause checked against the live site. Most rows
show the site working as intended. Search Console marks every row "not indexed"
whether or not anything is wrong. **Don't press "Validatie starten" on a row
that is meant to stay:** it can only end in "Mislukt".

| Row (Dutch UI) | Dec 2026 | What it is | Act? |
|---|---|---|---|
| Alternatieve pagina met correcte canonieke tag | 98 | Filter and sort links (`/results?plants=oat`, `/brands?sortColumn=…`, `/brand/x?sort=…`), each with a canonical pointing at the clean page. Grew once the product pages, full of `/results?…` links, entered the sitemap. | No. Correct as it is. Worry only if a clean `/product/…` or `/brand/…` URL with no `?` turns up in the examples. |
| Gevonden – momenteel niet geïndexeerd | 102 | Known but not yet fetched. The sitemap went from 9 URLs to ~240 on 24 Nov, and to ~320 with the brands. A young site is crawled slowly. robots.txt allows Googlebot, and a product page answers 200 in ~0.65 s. | Wait. Look again in January: if it's still ~100 with "Laatst gecrawld: N.v.t.", Google is choosing not to crawl, and the fix is more links in. |
| Dubbele pagina, Google heeft een andere canonieke pagina gekozen | 31 | The "Loading — Milk Me Not" snapshots (see above), fixed on 3 Dec. Checked with the database blocked: a product page still draws its own title, heading and canonical from its file. | Revalidate once Google has recrawled them, about a week after 3 Dec. If URL inspection shows one crawled *after* 3 Dec with another product as Google's canonical, two products are reading as the same page. |
| Pagina met omleiding | 21 | Old addresses forwarding in one hop: `http://` and `www.` with a 301, a trailing slash and `/x.html` with a 307 (the Cloudflare assets default). | No. It grows a little as old `www` links are recrawled. |
| Dubbele pagina zonder door de gebruiker geselecteerde canonieke versie | 9 | All nine were `http://www.…/product/…` URLs last crawled 20–21 Nov, before the product heads. They now 301 to a page with its own canonical. Brand pages, which had no canonical until December, weren't in it. | Let the validation of 26 Nov run. Restart it if it fails. |
| Uitgesloten door tag noindex | 1 | Noindex is deliberate on `/rate/:id`, `/auth`, `/reset-password`, not-found pages (product, brand, profile, 404), and a product page whose query errored. | Only if the URL is a real, existing `/product/…` page: that would be the database-error case. |
| Gecrawld – momenteel niet geïndexeerd | 1 | Fetched and set aside, usually because the page is thin (a product with almost no ratings) or near-duplicate. | Depends on the URL. For one page, "Indexering aanvragen" in URL inspection beats validating the row. |
