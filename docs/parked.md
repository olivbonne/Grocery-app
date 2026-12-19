# Parked — ideas the household has asked to come back to

Not scheduled. Each keeps the household's own words, so it can be picked up without asking again.

## The "Do later" items said out loud in the reports (December 2026)
Kept here so they are not lost between sessions (the household: "add the previous parked items too").
- **Advanced look as a paid extra** (v3.48): `hasExtra("look")` reads a switch on the phone (`ml_noextras`), so anyone can turn it
  back on — a seam, not a paywall. A real one needs the App Store (in-app purchase, Apple's 15–30%) or a web payment (Stripe) plus
  a server-checked entitlement on the account, and the Firestore rules refusing the look fields to accounts without it. Days of
  work, and the native app above first for the App Store route.
- **Styles once kept "on this phone only" became the list's styles** (v3.48) — everyone on the list now sees them. Fine for one
  household; for strangers, private styles would need a per-account collection (`users/{uid}/styles`) instead.
- **The page-change direction is automatic for everyone** (v3.49): an old Left/Right/Up/Down choice (`ml_transdir`) is ignored.
- **One colour setting for every sheet** (v3.49): the other sheets' old colours stay stored, unused. Bringing back per-sheet
  colours would read them again.
- **The `.optrow-slots` rules in app.css** are still used by the Styles page's "Start from" row; the name is from the slots era.
- **A native iPhone app** — better location (Apple's own positioning, arriving at a shop in the background, Bluetooth beacons or
  NFC stickers at each stall to tell two stalls metres apart), live scanning of several barcodes. Cost: US$99 a year for the
  developer account, a few weeks to wrap the app, App Store review for each update.
- **The + sheet's one-tile redraw** (v3.51) leaves the rest of the page as it was until the sheet closes: a count or a total that
  depends on the amount (the in-cart bar, an estimate) catches up at the close, and the swapped tile is not wired (the sheet's
  backdrop covers it). A change that can move the tile (category, name, shop, flags) still redraws the whole list.
- **Variable rows are Edit item's default** (v3.51): "Classic" (stored `d`) is the old layout. A phone that had picked Default
  before now gets Variable too — there was no stored value to tell "picked Default" from "never touched".
- **Styles reach a list through the phones** (v3.52): each phone keeps a library of every style it has seen (`ml_stylelib`) and
  copies it into each list it opens. A list gets a new style when a phone that has it opens that list; every list the phone is
  on gets them — for strangers that would include a list shared with a friend (fine for one household; a person's styles kept on
  their account instead would need a rule and about a day). At most 16 styles in all (the newest kept); a deletion is remembered
  as a tombstone (up to 300). A phone still on v3.51 during the 24-hour hold can save the styles without their tombstones, so a
  style deleted in that window may come back once. Sharing a style with other people is a separate feature, not built.
- **Once the v3.47 rules are published, only the owner's phone copies styles into a list's records** (v3.52); a member's phone
  still shows the list's records and adds what it saves.
- **White on the fruit yellow** (v3.36, Full tiles' Auto text) is about 1.8:1, under the 4.5:1 guideline — chosen by the
  household; a picked text colour still overrides it.
- **App Check enforcement on the database** (owner, Firebase console) — then no old or unknown copy of the app can reach the
  data at all.
- **A look given to every phone travels without values over 2,000 characters** (v3.41, e.g. a photo wallpaper): those stay as
  each phone has them.
- **The list's owner is an account since v3.47 — once the rules are published** (v3.42; v3.47): `styles/_list.owner` is the
  account of the owner's phone, checked by the database. Still open: (1) until the owner publishes the v3.47 rules, the owner is
  still a name (as before); (2) the account is per phone unless signed in with the same email, so the owner's second phone is
  not the owner — sign it in with the same email account first; (3) the first phone to claim `_list` becomes the owner: the app
  lets only the phone of the person named owner claim it, but the rules cannot tell who that is, so a member's tampered phone
  could claim first; (4) no way to hand ownership on, except leaving the list (another member can then claim it). For
  strangers: ownership set when the list is made, and a "Hand over" button — about half a day.
- **The cards' copy is on the same phone** (v3.43): it brings them back when the cards alone go missing, not when the whole
  phone is reset or the Home Screen icon is removed — only a saved file does that, and only if the household keeps one. An
  automatic copy off the phone would mean the cards' numbers leaving it (the account's own store, the rules, the privacy page):
  about a day.
- **Why the cards vanished is not known** (v3.43): nothing in the code deletes them without a tap; if it happens again with the
  copy in place, the copy brings them back and the start-up says so.
- **Styles are their own records since v3.47 — once the rules are published** (v3.44; v3.46; v3.47): who made a style is the
  account of their phone, and two people saving at once no longer overwrite each other. Still capped at 16 shown. Until the
  owner publishes the v3.47 rules, styles stay in the list record (v3.46's limits: last write wins, the maker is a name). A
  style saved in the list record by a phone still on v3.46 during the 24-hour hold, after the move, is not moved again (save it
  again from a v3.47 phone). Styles made before v3.47 by someone other than the moving phone's person belong to nobody: only
  the owner can change them.
- **"Your own look" is a fingerprint of the look's settings** (v3.46): any look setting changed on the phone — tiles, colours,
  theme, text size — counts as the person's own and the default stops arriving until they pick a style again. A setting the
  app might change by itself would count too; none is known, and the preferences that are not looks (sound, smart features,
  location, sorting) are left out of it.
- **The appearance slots became styles on this phone** (v3.47; since v3.48 those became the list's styles, so this note is
  history): up to nine, never sent, and lost with the phone (they are not in a backup or the account's settings). "Start in this slot" is gone (it put slot 1 back on at every cold start). Slots that
  held a copy of another slot, or a curated look, were not moved. The unused slot CSS went in v3.51 (cssdiff: 0 differences).
- **"Saving…" → "Not saved yet"** (v3.39) is not covered by a test (the test stub cannot hold a write pending).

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
