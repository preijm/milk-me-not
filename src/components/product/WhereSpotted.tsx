/**
 * Where raters found a carton and drank it, as one line under its name:
 * "Spotted so far at EDEKA, Lidl, Rewe and 47 more, and drunk in Germany."
 *
 * A hint, not a stockist list: a handful of ratings cannot say where it is not
 * sold, and a bare "Bought at EDEKA" read as "only at EDEKA". Hence "so far".
 * Each list names its three most mentioned; "and N more" opens both lists in
 * full, with how many ratings named each place.
 */
import { Fragment, useState } from "react";
import { StoryDialog } from "@/components/story";
import type { CountryCount, ShopCount } from "./useProductStory";

/** How many names each list shows before "and N more". */
export const NAME_LIMIT = 3;

const Name = ({ children }: { children: React.ReactNode }) => (
  <span className="font-bold text-story-ink" translate="no">
    {children}
  </span>
);

/** "EDEKA", "EDEKA and Lidl", "EDEKA, Lidl and Rewe", "EDEKA, Lidl, Rewe and 2 more". */
const NameList = ({ names, onMore }: { names: string[]; onMore: () => void }) => {
  const shown = names.slice(0, NAME_LIMIT);
  const rest = names.length - shown.length;
  const items: React.ReactNode[] = shown.map((name) => <Name key={name}>{name}</Name>);
  if (rest > 0) {
    items.push(
      <button
        key="__more"
        type="button"
        onClick={onMore}
        className="rounded font-bold text-story-green-dark underline decoration-story-green-dark/40 underline-offset-2 hover:decoration-story-green-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-story-green"
      >
        {rest} more
      </button>,
    );
  }
  return (
    <>
      {items.map((item, i) => (
        <Fragment key={i}>
          {i > 0 && (i === items.length - 1 ? " and " : ", ")}
          {item}
        </Fragment>
      ))}
    </>
  );
};

const ratings = (n: number) => (n === 1 ? "1 rating" : `${n} ratings`);

const PlaceList = ({ label, places }: { label: string; places: { key: string; name: string; count: number }[] }) => (
  <section>
    <h3 className="story-kicker text-story-muted-2">{label}</h3>
    <ul className="mt-3 flex flex-col divide-y divide-story-ink/8">
      {places.map((p) => (
        <li key={p.key} className="flex items-baseline justify-between gap-4 py-2 text-[0.9375rem]">
          <span className="min-w-0 font-bold text-story-ink" translate="no">
            {p.name}
          </span>
          <span className="shrink-0 text-[0.8125rem] font-medium text-story-muted">{ratings(p.count)}</span>
        </li>
      ))}
    </ul>
  </section>
);

export const WhereSpotted = ({
  shops,
  countries,
  productName,
}: {
  shops: ShopCount[];
  countries: CountryCount[];
  productName: string;
}) => {
  const [open, setOpen] = useState(false);
  if (shops.length === 0 && countries.length === 0) return null;

  const more = () => setOpen(true);
  const shopList = <NameList names={shops.map((s) => s.name)} onMore={more} />;
  const countryList = <NameList names={countries.map((c) => c.name)} onMore={more} />;

  return (
    <>
      <p className="mt-3 max-w-2xl text-[0.875rem] font-medium text-story-muted">
        {shops.length > 0 && countries.length > 0 ? (
          <>
            Spotted so far at {shopList}, and drunk in {countryList}.
          </>
        ) : shops.length > 0 ? (
          <>Spotted so far at {shopList}.</>
        ) : (
          <>Drunk so far in {countryList}.</>
        )}
      </p>

      <StoryDialog
        open={open}
        onOpenChange={setOpen}
        kicker="Spotted so far"
        title={`Where people found ${productName}`}
        lede="Gathered from the ratings. It may well be sold in more places."
        size="md"
      >
        <div className="flex flex-col gap-6">
          {shops.length > 0 && (
            <PlaceList label="Shops" places={shops.map((s) => ({ key: s.name, name: s.name, count: s.count }))} />
          )}
          {countries.length > 0 && (
            <PlaceList
              label="Countries"
              places={countries.map((c) => ({ key: c.code, name: c.name, count: c.count }))}
            />
          )}
        </div>
      </StoryDialog>
    </>
  );
};
