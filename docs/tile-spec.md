# The tile (v3.24)

One tile for every item on the Shop page: the list, the cart, Regulars and the + sheet. It is built by one function,
`tileHTML()` in `js/app.js`, decided by `js/tile.js` (pure, no measuring) and drawn by `@layer tile` in `app.css`.
The household settled these rules on drawings between 20 and 29 November 2026; the last drawing is the artifact
"Market List Tiles".

## The rules, in order of priority

1. **A fixed size.** 3 and 4 across: square. 2 across: 172 × 134 on a 390px phone (v3.26: the icon shrinks
   to fit, name and note up to 2 lines; Show all info grows it to fit everything). The width is the row's width shared by the columns, so a wider phone has bigger tiles.
2. **Name and note up to 2 lines each, in full** at 2 and 3 across. At 4 across a longer note ends in "…" until
   Show all info.
   *v3.29:* when the text cannot fit — a larger Text size, a tall corner band — the note shows one line ("…"), or none,
   rather than being cut at the tile's edge, and a single word wider than the tile is set smaller (down to 75%) rather
   than broken in the middle. Decided by `tileFit()` from the text alone (`textW` holds Outfit's measured letter widths).
3. **The biggest icon that fits**, up to 64 / 44 / 32px (2 / 3 / 4 across). It gives way first when the text needs the
   room; under 16px it is left out.
4. **The amount in the top right corner**: one pill, "3 × 500g", "3" or "500g", in the category's colour.
5. **The marks in the top left**: aisle number, New (v3.89: added by someone else during this trip; its width comes from
   the word, so French fits, and the tile has the accent colour round it), Urgent star, If-on-sale tag (no hole), If-convenient clock. Two or more
   sit side by side, and stack only when side by side they would reach the amount.
6. **Icon, name and note are centred as one group**, top to bottom — never above the corner band. They move below the
   band only when the amount or the marks would reach the icon; with icons off, whenever there is an amount or a mark.

## The layouts

| Across | Compact | Show all info |
|---|---|---|
| 1 | one 44px line: icon, name, note (cut with "…"), marks, amount | name, then the note in full under it; at least 56px |
| 2 | 172 × 134; the icon shrinks to fit, name and note up to 2 lines | the tile grows to fit everything (at least 172 × 134) |
| 3 | square; the icon shrinks to fit | the tile grows to its full icon and text; its row grows with it |
| 4 | square; the icon shrinks or is left out; the note may be cut | the same as 3 |
| Variable | one 40px line, as wide as it needs: icon, name, marks, amount — **no note** | name, then the note under it; at least 52px |

| Values (px) | 2 across | 3 across | 4 across | 1 across | Variable |
|---|---|---|---|---|---|
| Name | 19 | 17 | 14 | 17 | 16 |
| Note | 13 | 11.5 | 10 | 12 | 12 |
| Amount text / height | 12 / 22 | 11 / 19 | 10 / 17 | 11 / 20 | 11 / 20 |
| Corner margin | 9 | 7 | 5 | – | – |
| Mark | 24 | 21 | 16 | 18 | 17 |
| Icon (largest) | 64 | 44 | 32 | 30 (34 open) | 26 (30 open) |

"Show all info" is one switch (Settings › Look, and the ⋯ menu's display options). A tap on a tile still ticks it.

## What went with it (v3.24)

Advanced look › Count and unit, Look › Tile height, Look › Icon size, 5 and 6 across (a phone set to them shows 4),
and the tile measuring (`syncTileH`): the sizes are CSS now. Choices stored for them stay on the phone, unread.
Tile colours, fill, roundness, gaps, Text size, the page editor's alignment and pictures, and the Plan page are unchanged.

## Changing it later

A value: the table in `js/tile.js` (`TILE_V`, what tileFit decides from) and the matching `--t-*` line in `@layer tile`
— both, they are the same numbers. A rule: this file first, then the layer; every selector there is in `:where()`, so the
later rule wins.

## The layouts, on Shop and on Plan (v3.92)

Shop's items and Plan's recipes have the same five layouts (`QUICK_LOOKS`: list, 2, 3, 4 across, variable), set in Settings › Look › Tiles. `recipeCols()`
says which one the recipes wear: Plan's own (`ml_rcpcols`, nothing stored = 2 across) or, with "Different look for Plan and Shop" off (`ml_looksame` = "1"),
Shop's. Both keys are part of a style, so neither is in `APP_EXCLUDE`.

A recipe is a photo card, not an item tile: its markup is one (`cardHTML`, js/recipes.js) and a layout is a class on `.rwall` (`c1`, `c3`, `c4`, `cv`; none =
two across). Anything new on a card needs a place in all five; `v392.js` measures each, in English and French.
