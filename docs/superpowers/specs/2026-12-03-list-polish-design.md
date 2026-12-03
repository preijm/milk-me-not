# List polish: home, scoreboard, feed and brands

Approved by Peter on 2026-12-03.

**Why:** the lists on the site behave and look slightly differently from each
other, and the way back from a product ignores where you came from.

**Approaches for the back link:** text link (A), round arrow with a label (B),
soft green pill (C). Peter picked **B**, after also considering A.

**Design**

- Home top 5: the tint and moving arrow of the other lists, no underline on
  the name. The tier slogan ("Buy two.") goes; it read as a count.
- Row hover on scoreboard, brand index and brand page: header line as wide as
  the tint, with a small gap under it.
- Scoreboard and feed lose their second heading, as on the brand index. The
  Table/Charts/Map switcher moves to the right of the search row on desktop.
- Sort menu: about 12px between its header (with Reset) and the first option.
- Plant tile: a product naming two or more plants shows the first two, split
  diagonally. No known plant keeps the generic mark.
- Brand page: Product, Ratings and Score headings sort; a small sort control
  on phones. State lives in the query string, default is highest score.
- Back link: a product opened from a brand or the scoreboard returns there
  with sorting and filters intact. Otherwise "All ratings". The brand page's
  "All brands" returns to the filtered index.

**Not in scope:** restoring scroll position, new plant drawings, the database.

**Builder's calls:** origin travels in router `state`, so it survives a reload
and is absent on a direct link. Only internal paths on a known list are
accepted.
