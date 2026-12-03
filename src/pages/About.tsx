import { useState } from "react";
import { Seo } from "@/components/Seo";
import { STATIC_SEO } from "@/lib/staticSeo";
import { ImageModal } from "@/components/milk-test/ImageModal";
import {
  ArrowRight,
  Band,
  CrestDivider,
  Display,
  Kicker,
  Lede,
  StoryButton,
  StoryLayout,
  StoryLinkButton,
  useRateCta,
} from "@/components/story";
import { useStoryHome } from "@/components/home/useStoryHome";
import { CARTONS, CULPRITS, SPREADSHEET } from "@/components/about/aboutPhotos";
import { PhotoRail } from "@/components/about/PhotoRail";
import { ShelfGrowth } from "@/components/about/ShelfGrowth";
import type { BandGround } from "@/components/story";

const GROWTH_GROUND: BandGround = "feature";

/**
 * About is the page that makes the scores believable, so it is the one place
 * the site leads with photographs — the actual bottles from the joke, the
 * actual spreadsheet. Everywhere else the brand works in flat colour, which
 * makes the real pictures here land harder than they would on a photo-led site.
 */
const About = () => {
  const [zoomed, setZoomed] = useState<string | null>(null);
  const cta = useRateCta();
  const { data } = useStoryHome();

  return (
    <StoryLayout closingPitch>
      <Seo
        {...STATIC_SEO["/about"]}
        path="/about"
      />

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <Band ground="cream" size="hero">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-14">
          <div>
            <Kicker>How this started</Kicker>
            <Display as="h1" size="hero" className="mt-5">
              It started with
              <br />
              <span className="text-story-green">soy sauce.</span>
            </Display>
            <Lede className="mt-6 max-w-136">
              A colleague asked whether soy milk meant mixing soy sauce into milk. It was a joke. Someone tried it
              anyway. Nobody has fully recovered.
            </Lede>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <StoryButton onClick={cta.go} className="w-full max-lg:hidden sm:w-auto">
                {cta.label}
                <ArrowRight />
              </StoryButton>
              <StoryLinkButton to="/results" tone="outline" className="w-full sm:w-auto">
                See what we've scored
              </StoryLinkButton>
            </div>
          </div>

          {/* The two bottles from the actual incident, overlapped and tilted so
              they read as evidence pinned to a board rather than a gallery. */}
          <div className="relative mx-auto flex w-full max-w-md justify-center pt-4 lg:max-w-none">
            <div aria-hidden className="absolute right-6 top-0 h-56 w-56 rounded-full bg-story-green-light sm:h-72 sm:w-72" />
            {CULPRITS.map((photo, i) => (
              <button
                key={photo.src}
                type="button"
                onClick={() => setZoomed(photo.src)}
                className={`story-lift relative block w-[46%] overflow-hidden rounded-2xl bg-white p-2 transition-transform duration-200 hover:-translate-y-1 sm:w-[44%] ${
                  i === 0 ? "-rotate-3" : "-ml-6 rotate-2 mt-8"
                }`}
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="eager"
                  className="aspect-3/4 w-full rounded-xl object-cover"
                />
                <span className="mt-2 block text-center text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-story-muted-2">
                  {photo.caption}
                </span>
              </button>
            ))}
          </div>
        </div>
      </Band>

      <div className="text-story-paper">
        <CrestDivider className="block h-12 w-full sm:h-20" />
      </div>

      {/* ── The spreadsheet ──────────────────────────────────────────── */}
      <Band ground="paper" size="lg">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
          <div>
            <Kicker>Then it escalated</Kicker>
            <Display size="xl" className="mt-5">
              One of us is a
              <br />
              <span className="text-story-green">data scientist.</span>
            </Display>
            <Lede className="mt-5">
              So the tasting did not stay a tasting. It became a column. Then a tab. Then a hundred-odd rows of brands,
              scores and increasingly unhinged tasting notes, argued over at length by people who had strong opinions
              about oat milk in coffee.
            </Lede>
            <p className="mt-4 text-[0.9375rem] leading-relaxed text-story-muted">
              We showed the sheet to friends. They asked for a copy. That is roughly the moment this became a website.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setZoomed(SPREADSHEET.src)}
            className="story-lift group block w-full overflow-hidden rounded-[1.25rem] bg-white p-2.5 text-left"
          >
            <img
              src={SPREADSHEET.src}
              alt={SPREADSHEET.alt}
              loading="lazy"
              className="w-full rounded-xl object-cover"
            />
            <span className="mt-3 block px-2 pb-1 text-[0.8125rem] font-medium italic text-story-muted">
              {SPREADSHEET.caption}
            </span>
          </button>
        </div>
      </Band>

      {/* ── What it is now ───────────────────────────────────────────── */}
      {/* A chart rather than a drop: with the drop, this band was the same
          headline-paragraph-shape as the "Your turn" pitch that closes the
          page, so the page seemed to end twice. The shelf's own growth is the
          one thing here nothing else on the site shows. */}
      <Band ground={GROWTH_GROUND} size="lg">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end lg:gap-14">
          <div>
            <Kicker>Where it got to</Kicker>
            <Display size="xl" className="mt-5">
              A hundred rows became
              <br />
              <span className="text-story-green">a public shelf.</span>
            </Display>
          </div>
          <div>
            <p className="text-[1.0625rem] leading-relaxed text-story-ink-2">
              Everything the original founders logged is on this site, scored on the same scale as everything added
              since. Anyone can rate. Nobody can buy a rating. If a brand ever pays us, it will say so on this page
              before it says so anywhere else.
            </p>
            <dl className="mt-6 flex gap-12">
              {[
                { value: data?.totalRatings, label: "Ratings logged" },
                { value: data?.brands, label: "Brands covered" },
              ].map((s) => (
                <div key={s.label} className="flex flex-col-reverse">
                  <dt className="story-kicker mt-2 text-story-muted">{s.label}</dt>
                  <dd className="story-num text-[clamp(1.9rem,5vw,2.5rem)] leading-none text-story-ink">
                    {s.value ?? "—"}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <figure className="mt-12 lg:mt-14">
          <figcaption className="story-kicker mb-2 text-story-muted">Milks on the shelf</figcaption>
          {data?.growth.length ? <ShelfGrowth points={data.growth} /> : <div className="h-60 sm:h-80" />}
        </figure>
      </Band>

      {/* ── The cartons ──────────────────────────────────────────────── */}
      <Band ground="cream" size="lg" width="full" innerClassName="">
        <div className="mx-auto w-full max-w-304 px-5 sm:px-8 lg:px-10">
          <Display size="lg" className="max-w-2xl">
            Some of the cartons that got us here
          </Display>
          <Lede className="mt-4 max-w-xl">
            Photographed mid-rating, in kitchens, by people who had already opened them. Scroll.
          </Lede>
        </div>

        {/* As wide as the page content from sm up, so a wide screen shows five and
            a bit: full-bleed, it showed nearly all of them and nothing said
            there were more. A phone keeps the full-bleed swipe. */}
        <div className="mx-auto mt-8 w-full max-w-304 sm:px-8 lg:px-10">
          <PhotoRail photos={CARTONS} onZoom={setZoomed} className="sm:-mx-2" />
        </div>
      </Band>

      <ImageModal isOpen={!!zoomed} onClose={() => setZoomed(null)} imageUrl={zoomed || ""} />
    </StoryLayout>
  );
};

export default About;
