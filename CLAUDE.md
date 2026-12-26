# Market List — project notes for Claude

The rules. The history behind each one (which version, what went wrong first) is in `docs/claude-md-archive.md`; the bugs
and their guards are in `docs/lessons-learned.md` (read it before planning a batch).

## What this is
A vanilla-JS PWA for one household: no build step, no framework. iPhone home-screen app, portrait, max-width 480px.
Firebase Firestore syncs the list live; Vercel serves `main` as static files plus the functions in `api/`.

- `index.html` is the shell: markup, the public Firebase config, three small boot scripts (one reports crashes). Styles: `app.css`.
- `js/app.js` is the app (one ES module). It imports the rest of `js/`:
  - **pure modules** (no imports, no DOM; the app passes in what they need; unit-tested by their version's suite):
    `data/catalog.js`, `data/drawings.js`, `tenpct.js`, `compare.js`, `spend.js`, `aisles.js`, `till.js`, `amounts.js`, `stepamts.js` (amounts in a recipe's method, v3.79),
    `same.js` (ingredient names that are one thing, v3.84),
    `parse.js`, `cards.js`, `env.js`, `tile.js`, `merge.js`, `shared.js`, `i18n.js`;
  - **doors**: `platform.js` (the only module that touches the device), `store.js` (the only one that touches Firestore),
    `photos.js` (photos on items, built to be removable);
  - **feature modules** that reach the app through a `<NAME>_APP` object of getters/setters, handed to `<name>Boot()` right
    after the imports: `look.js` (themes, colours, applyTheme — keeps the look settings), `lookpage.js`, `plan.js`,
    `fill.js` (Fill my week: the choosing is pure and tested in Node, the sheet under it),
    `recipes.js` (Recipes as a photo wall: your recipes, the library, a recipe's page, the web search; the library's photos are
    `img/library/` with their credits in `js/data/library-photos.js`),
    `cardsui.js`, `receiptui.js`, `smart.js`, `homesheets.js`, `onboarding.js`,
    `invite.js` (Share list, the page an invite opens on, Join with a link; its logic is the pure `sharekey.js`, the QR code `qr.js`; v3.89).
- Feature modules are made with `.claude/tools/gather.js` (gathers top-level functions; they are hoisted) and
  `.claude/tools/lookmove.js` (moves a block; never overwrites a module). A block's start is the gather marker, never a
  fixed line. An imported binding cannot be assigned: a name the app assigns needs a setter (`set_x`) in the APP object.
- **Settings, Edit item, the ⋯ menu and the Shop page stay in app.js on purpose** (they reach 80–300 app names); moving
  them needs a redesign (each feature owning its rows), not a move. The Plan TAB's drawing stays in app.js too.
- `api/` — ten CommonJS functions (Vercel, `maxDuration` 60s): `parse`, `recipe`, `recipe-search`, `receipt`, `aisle`,
  `card`, `fridge`, `prices`, `feedback`, `voice` (a trial). Every one calls `guard(req, name)` (`lib/guard.js`) first; a 5xx becomes one
  GitHub issue per function and code (`lib/report.js`). Keys and settings are env vars: `docs/ai-setup.md`.
  The photo/receipt/card/fridge/aisle functions never log the photo or what they read (card: never the number);
  `prices` never logs the search or the products.

## Conventions
- **Version:** one bump per batch, `node .claude/tools/bump.js N.NN` (sets `APP_VERSION` and every `?v=`; never edit those
  by hand — `v219.js` fails if they disagree). Add a dated row at the top of `CHANGELOG.md`. Docs-only changes do not bump.
- **Changelog rows are for the household:** two to four plain sentences on what changed for them. The engineering goes in
  the commit and the PR.
- **Versioned files:** a new module needs a versioned import, a `sw.js` PRECACHE entry, and (if pure data) no imports.
  index.html's inline scripts are pinned by hash in vercel.json's CSP: editing one means recomputing its hash (the syntax
  gate fails until they agree).
- **Boot order:** module top level runs in order and `applyTheme()` runs at boot. A module-level `let`/`const` that boot
  code touches must be declared above that call, or be `var`.
- **CSS** (`app.css`): `@layer app, tiles, tile, blocks;`. Colours are tokens in `:root`, `body.dark`/`html.dark` and
  `html[data-theme=…]` — never inline. In `tiles` and `tile` every selector is in `:where()` (weight zero): the later rule
  wins, so a new rule goes after what it must beat. A rule that must beat the tiles goes in a later layer with plain
  selectors — never a repeated class, never `!important` there. `v321.js` caps the weighting rules left in `app` at 15.
  Prove any stylesheet refactor with `.claude/tools/cssdiff.js` (snap base and changed, diff; 0 differences is the bar;
  normalise the port when the two trees run on different servers). The bars' frosted glass is a designed system: leave it.
- **The tile** (`docs/tile-spec.md`): every item tile comes from `tileHTML()`; its size is CSS, its corner and text
  decisions come from `tileFit()` (js/tile.js) from the text alone. Never measure tiles on a render.
- **Brand:** forest ink `#21351F`, sage paper `#F2F6EE`, burnt-orange accent `#E2502C`, Outfit (self-hosted woff2). Every
  asset lives in the repo (offline), the Firebase SDK included (`vendor/firebasejs/<ver>/`, immutable — a new SDK is a new
  folder, see its README).
- **Service worker** (`sw.js`): the page is network-first (4 s fallback), other same-origin files cache-first with a
  background refresh; `/api/*`, non-GETs and cross-origin are never touched. Its header holds a kill switch. Staged
  releases: the tester phone takes a new version at once, others after 24 h; `<meta name="ml-release" content="now">`
  skips the hold for an urgent fix.
- **Icons:** emoji are content (categories, items); interface chrome is inline SVG in `currentColor`. Drawn icons are the
  default: `CATMARK` for categories, `DRAWN` for items (`js/data/drawings.js`, `docs/icon-catalogue.md`); name → drawing is
  `DRAW_EXACT`, then `DRAW_HINTS`, first match wins — a hint matches anywhere in the name, so phrases that hide a short stem
  go at the START and new broad stems at the END (`v206.js`). `itemIcon()` is for display; anything stored uses `itemEmoji()`.
- **One window at a time (v3.73):** the newest window signs `ml_dbwin` and owns the database; an older one steps aside
  (`winCheck`). A Firestore client that has stopped is replaced (`dbRecover`): a listener or `db` kept outside `subscribe()`
  does not survive that, so take them fresh.
- **Every wait is visible and every wait ends:** a spinner and the step in a `role="status"` element, then the result or a
  plain message (AbortController timeouts, error codes in words). The suite for a new wait checks the busy state AND the
  failure message. On iOS a file `<input>` must be attached to the DOM.
- **Text shown to the person goes through `t()` / `tf()`** with its French in `js/i18n.js` (the key is the English). Never
  translate stored data, list or item names, or text sent to a server.
- **Device features go through `js/platform.js`; the database through `js/store.js`.** Never `navigator.*` device APIs or a
  file `<input>` in app.js. A split list's items live in `lists/{code}/items/{id}`; `save()` writes only what changed.
- **New `localStorage` keys that are preferences or data (not a look) go in BOTH `APP_EXCLUDE_BOOT` and `APP_EXCLUDE`**,
  or applying an appearance slot wipes them.
- **Settings is pages of cards (v3.72):** a first screen (search, Language, the five sections) and a page per section;
  `optPg` is the page, `optGo(name)` goes there. All rows stay in the page as flat siblings: `groupOptions` hides the other pages'
  (`.optoff`), `optCards` rounds each card's first and last row. A group is one card: its name (`.optsub`, or a row given `ttl`) starts
  it, `<i class="optgap">` ends it, notes stay inside; rows have no icons. A page inside a section is an `OPT_SUB` entry, a `.optgo` row
  and its rows between two `.optsubat` markers; an `OPT_FOLD` entry with a `data-optfold` row drops down in place instead (`OPT_FOLD_IN`: a fold inside a fold). The app
  reloads itself only through `reloadHere()`, which brings Settings back where it was. An On/Off pair is
  `class="seg optsw"`: two buttons drawn as one switch, the one that is on takes no tap. A suite that stores `ml_optcoll` `"[]"` sees
  every section on one page (`optFlat`, under automation only); `v372.js` walks the pages and checks that every control is on one.
- **Settings:** sections in `LOOK_SECTS` show only on the two look pages: Advanced look (from Look) and Advanced tile look (from Shopping › Tiles, v3.75). Everyday Settings is five sections that
  follow the app (v3.74): Look (Style, Theme), Shopping (Tiles and Your shop, then the closed rows Behaviour, Adding and Prices & cards, so it fits one screen; `OPT_FOLD`, `OPT_FOLD_IN`, `OPT_FOLD_GROUP`, v3.77), Planning (Meal slots, Convert amounts, Amounts in the method (v3.79), Recipes from other apps),
  Account (You, This list, Privacy; v3.77), Help: a new row
  joins one of their groups. Advanced look is an extra: it is drawn only when
  `hasExtra("look")` (an extra that later costs money joins `EXTRAS`; the switch is on the phone, so it is not a paywall yet).
  A look page shows one area at a time (`LOOK_AREA`, `LOOK_PAGES`: Page, Bars, Sliders; Tiles, Headings for the tiles' page; the sliding sheets are "Sliders" to the household): a new look
  section names its area there. Its sections never fold; a suite touching a look control taps `[data-lk-area=…]` first. Actions are not settings:
  they live in the Shop ⋯ menu (Settings search finds them through `.optacts`). An explanation under a row is
  `<div class="opthint">` right after it. The search only toggles classes — never `render()` from it. A suite that drives a
  look control opens the Advanced look page first.
- **Redraws:** a pick inside Edit item calls `renderSheet()`; a change shown only inside a sheet uses
  `renderOnly(id, draw, wire)` (`renderSmart`, `renderCardEdit`, `renderRcpt`…); opening, closing, or anything the page
  shows uses `render()`. A wire function using `addEventListener` guards each element (`_w`). Edit item's photo, Where to buy
  and flags are under **More** (`#edMore`).

## Data rules
- **Every item reaches the list through `putItem()`**; "already on the list" is `itemTwin()` (name + note).
- **A tick is not a purchase.** What a shop teaches (walking order, purchase history) is recorded at the finish (`sweep`),
  from what is still ticked, in tick order — never from a tick.
- **Views group with `catShown(i.cat)`, never `i.cat === cat.id`**, and never rewrite a stored `cat` to tidy an orphan.
- **Categories:** pre-v2.33 lists keep the nine (`DEFAULT_CATS`), newer ones the thirteen (`CATS13`). Every add goes
  through `newCat(cat, name)`. A hand-picked category is never changed; nothing stored is re-categorised (except
  "Use the new categories", `switchToCats13`, after a backup).
- **An item's `where` may name several shops** (ids joined by commas): read it with `whereIds(i)`.
- **Normalisers rebuild objects field by field and drop unknown fields.** A new item field must be named in
  `moveToBuyAgain`, `addFromRegular`, `restore` and `mergeCluster`; a plan field in `writePlan`/`planIngNorm`. A new
  top-level list field must be named in `subscribe()`, both default `state` literals, `listDoc()` (backups) and
  `restoreList()` — except presence (`shopping`) and `parts`, which are never backed up — and in the rules' `listOk()`
  (published by the owner; until then a phone that writes it is refused).

## Security
- Provider keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `TAVILY_API_KEY`, `SERPER_API_KEY`, `SEARCH_API_KEY`,
  `FEEDBACK_GITHUB_TOKEN`, …) stay server-side via `process.env`: never in index.html, a log, a response or a URL. The
  Firebase web config in index.html is public on purpose.
- Server-side fetches of user URLs go through `safeUrl`/`isBlockedHost`, every redirect re-checked. Do not weaken them.
- The client calls functions through `apiFetch()` (sign-in and App Check tokens), never plain `fetch('/api/…')` — the crash
  reporter in index.html is the one exception (feedback is exempt from both checks). Vercel: `API_AUTH=require`,
  `APP_CHECK=require`. App Check starts BEFORE the database and sign-in (`startAppCheck(app).then(...)`).
- Firestore rules live in `firebase/firestore.rules`; the owner publishes them (`docs/firestore-rules.md`). Previews
  (`*.vercel.app`) use the empty project `market-list-preview-fcccf`; the AI functions refuse previews.
- **Invites (v3.89):** a link is `?list=<code>&k=<key>`; the key (`access/{code}.joinKey`) carries its own end, and the first of the list's phones to open after it
  changes the key (the database compares the key only, so until then a hand-made request with the old one would pass). Keys are read and changed through `tx`
  (js/store.js), never from the phone's copy. An invite never joins by being opened, except a shortcut's link (`?add=`, `?import=`). Limits in the rules: 4 names, 12 phones.
- New list codes come from `newListCode()`. `privacy.html` says what each feature sends where: a change to that changes
  the page in the same PR.

## Workflow
- Develop on the session's branch, push, open a PR into `main`. **Never push `main`.** Merging deploys.
- **Auto-merge is authorized** once verified (syntax + names + suites + CI green + `/verify-app`): squash-merge with the
  head SHA, then restart the branch from main (`git checkout -B <branch> origin/main`) before the next change.
- **Model split:** plan, review and verify on the main thread (latest Opus, high effort); mechanical edits go to the
  **`executor`** subagent (latest Opus, low effort) with a self-contained brief — files, exact anchors, conventions,
  self-check bar. It applies edits and runs the syntax gate; it does not commit or run behavioural checks. Read its
  "things I noticed". Trivial touch-ups can stay on the main thread. Both use the `opus` alias — never pin a version.
- **Say every shortcut out loud:** when a choice is good enough for one household but not for strangers, growth or an app
  store, say what would break it and what fixing it costs, and add it to the report's "Do later" list.
- **Every fix of something broken ends with a lesson** in `docs/lessons-learned.md` (what went wrong, the rule, the guard),
  in the same PR. Bugs only.
- **End every task by reporting what each agent did.**
- `/release` runs bump → changelog → commit → PR → merge.

## Verification
- **`node .claude/tests/syntax.js`** — every module as `.mjs`, a planted canary, imports linked to exports, CSP hashes,
  `api/*.js`. Never hand-roll it.
- **`node .claude/tests/names.js`** — names no module declares, writes to imported names, `A.x` missing from its APP
  object. Run it with the syntax gate.
- **`node .claude/tests/perf.js <port>`** — bytes before the first tile and time on a 4× slowed CPU, against
  `perf-budget.json`. Code that loads at start-up raises the bytes budget in the same PR, on purpose (`--record`).
- **One browser suite per version** in `.claude/tests/vNNN.js` (plus the `api-*.js` suites, no network). See
  `.claude/tests/README.md`. Never leave a suite in the scratchpad.
- **RULE — the real Firebase SDK never runs in a test:** every suite routes `**/firebasejs/**` to the stub. The service
  worker is not registered under automation (a suite that needs it: `v215.js`).
- `/verify-app` serves the repo, stubs Firebase, adds a sample list and screenshots at 390×844. For a UI change,
  screenshot before and after.
- **Sweep once, at the end of the batch:** while building, run the new suite and the syntax gate. CI
  (`.github/workflows/tests.yml`, four shards) is the sweep of record; never merge on a red or missing run.
- **One version per batch**, not one per item; ship mid-batch only for a genuinely independent item, and say why.
- When a version changes what an older check asserts, rewrite that check in place with a `SUPERSEDED by vX.YZ:` note
  saying what it still protects — never delete it, never leave it failing.

## Environment quirks (Claude Code on the web)
- Egress blocks most external hosts, so claims about a third-party service (pricing, free tiers, URL formats, model
  names) cannot be checked from here: say so, and build so being wrong is cheap (env vars, named error codes, fallbacks).
- Vercel runtime logs (Vercel MCP tools) show what the live functions did; Hobby keeps them one hour.
- GitHub: `gh api` REST only (no GraphQL, so no `gh pr`). Remote branch deletion is blocked — ask the owner.
- `~/.claude` is ephemeral: anything durable belongs in the repo under `.claude/`.
