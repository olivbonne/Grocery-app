# Parked — ideas the household has asked to come back to

Not scheduled. Each keeps the household's own words, so it can be picked up without asking again.

## Wording and icons, with the next batch of fixes (December 2026)
"Do it later when we have more issues to resolve: the icon on the page for read receipt and the 3 dots menu shall be the same
for read receipt; show my card > show cards; read a receipt > read receipt."
- The ⋯ menu's "Read a receipt" row uses CAMERA_SVG; the Receipt button beside the shop's name uses RECEIPT_SVG (v3.39).
  Use RECEIPT_SVG in both.
- Rename the ⋯ menu rows: "Show my card" → "Show cards", "Read a receipt" → "Read receipt" (and their French; check the
  suites that look for the old words, e.g. by `t("Show my card")` / `t("Read a receipt")`).
- No version of its own: ship it inside the next batch.

## A real error service (December 2026)
"Do later: switch to a real error service if the app ever has users beyond the household."
- Today crash reports (index.html, since v2.15), Report a problem and server failures become GitHub issues, once the owner
  adds the token (docs/owner-setup.md §6c); repeats of one crash are grouped into one issue.
- A service such as Sentry adds full stack traces mapped to the source, the taps before a crash, counts per version and
  per phone, alerts, and scrubbing before sending. Cost: its script (≈20–30 KB, self-hosted for offline), a key in
  index.html (public by design), privacy.html, the start-up budget, and a free tier with a monthly cap (not checkable
  from here).

## Page areas you can design (October 2026, item 9)
"Under Customise the look, the page margin should be one setting for every page (Plan, Shop, Settings). And tiles on
each page — an area of information with its own settings: image and text yes/no, position (top, middle, bottom),
justification (left, middle, right), tile position…" — "maybe an idea for another app, to build apps."
- The page margin as one global setting is small and could ship on its own.
- The information areas are a page builder; worth a separate design note before any code.

## A screen editor (October 2026, v2.73 batch, item 4)
"Create an editor where I can place things on the screen from the start, defining each level individually; another way
would be to show the user the current grid, how things are organised, and allow them to rearrange, defining the number of
columns, spacing etc. as needed — for every screen or sheet."
- v2.74 built the first step for sheets: Customise the look › Sheets › Layout (rows and choices in 1–6 columns or variable,
  row names, row gap). The editor generalises it: a page shown as its grid, dragged into place. Same family as "Page areas".

## Prices across Coles, Woolworths and ALDI (October 2026, item 6)
"Look into WiseList: it shows Coles and Woolies and price comparison for every item in their catalogue … a scanner for
barcodes … the cheapest shopping across the 3 shops, vs a combination of 2 shops, or each shop individually. We are getting
prices from receipts but there may be a better way to import all the shop data."
- The household's research: `docs/research/2026-10-price-data-wiselist.pdf`. Its recommendation (option B): pin the
  products the household buys (Woolworths, Coles and ALDI ids, barcode), fetch them weekly on Wednesday through a paid
  scraping service (Apify, about $1–5 a month), write them to the database; hotprices.org history as a supplement (ask its
  maintainer); receipts and shelf prices stay the fallback. Household-only: the risk rises sharply if the app goes public
  or commercial (licensed data and legal advice then).
- The household's additions: a barcode scan looks the product up in that price data; a photo of the fridge — the AI
  recognising the products (barcodes are rarely readable in such a photo; a native app's live scanner could read several).
- v3.19 built the weekly shelf-price feed (Apify, `api/prices.js`) and v2.94 the fridge photo (`api/fridge.js`). Still open: barcode lookup in the price data, the cheapest basket across shops, the hotprices.org history. Was waiting on the owner (25 Oct 2026): an Apify account (its key in Vercel), how products are pinned (pasted links and/or
  an AI-proposed match), the hotprices.org permission email, the fridge-photo approach. Built after the S8 step 3
  database move, since the price records live there.

## What is already at home — photo, barcodes, video (October 2026)
The household (25 Oct 2026): keep both as future options — (A) the AI recognises the products in one photo of the fridge or
pantry (brand, product, size), matched to the Regulars and the list as "you have it", confirmed before anything changes;
(B) live scanning of several barcodes at once, which needs the native (App Store) app. "I want to explore the feasibility
of a video model that recognises items, so the user can move things around and the AI picks them up."
- A video model (sending a short clip to a model that takes video) and on-device live recognition (the phone's own vision
  frameworks in a native app) are the two routes; their accuracy, cost per clip and privacy are to be written up before
  any code. Either sends images or video only when the person starts it; the privacy page would say so.
