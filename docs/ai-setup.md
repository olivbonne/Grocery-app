# AI setup — a server-side model key

Market List can call an LLM to turn free-form text ("2 milk, dozen eggs, stuff
for tacos") into structured grocery items. The API key stays on the server so it
is never exposed in the browser.

## Pick a provider

Either key works, and you only need one. **Gemini** (Google AI Studio) or **Groq** —
both speak the OpenAI-compatible chat-completions API, so the app talks to them through
the same code path and only the URL, the key and the model name differ. If **both** keys
are set, Gemini is used: a key someone went and created is the one they meant to use.

With neither key set the AI features answer `500 not_configured` and the app falls back
gracefully — plain typing still adds items, and the app names the variable to add.

### Gemini (Google AI Studio)

1. Get a key at **https://aistudio.google.com** → **API keys** → Create key.
2. Vercel dashboard → the Market List project → **Settings → Environment
   Variables**.
3. Add a variable named `GEMINI_API_KEY` with your key as the value. Apply it to the
   Production (and Preview, if you want) environments.
4. **Redeploy.** Environment variables are baked in at deploy time — an existing
   deployment will not pick up the new value until you redeploy.

The model name is a setting too:

```
GEMINI_MODEL = <a model your Google AI Studio account lists>
```

Unset, the default `gemini-3.5-flash-lite` is used. Flash-Lite is the default rather than the
newest Flash for two reasons: **free-tier headroom** — 500 requests a day against 20 — and it is
**multimodal**, so the photo path reads a photo with the same model. A grocery list parsed a few
times an evening never comes near the former limit and runs out of the latter. Point `GEMINI_MODEL`
at a larger model if you want the accuracy instead. The current line-up is at
**ai.google.dev/gemini-api/docs/models**.

Gemini is natively multimodal: **the same model reads a photo**, so there is no separate
vision model on this path and `GROQ_VISION_MODEL` is not needed. That also means a photo
failure here is a model or an image problem, never a missing vision setting.

### Groq

1. Get a key at **https://console.groq.com** → **API Keys** → Create Key.
2. Vercel dashboard → the Market List project → **Settings → Environment
   Variables**.
3. Add a variable named `GROQ_API_KEY` with your Groq key as the value.
   Apply it to the Production (and Preview, if you want) environments.
4. **Redeploy.** Environment variables are baked in at deploy time — an existing
   deployment will not pick up the new value until you redeploy (merge a PR, or
   use "Redeploy" on the latest deployment).

Groq has a generous free tier that easily covers a household. Its text model is
`GROQ_MODEL` and its vision model is `GROQ_VISION_MODEL` — both described below.

## Reading a recipe from a link or a photo

`/api/recipe` takes any one of three things:

| body | what happens |
|---|---|
| `{ text }` | pasted recipe text is parsed straight away |
| `{ url }`  | the page is fetched **on the server**, reduced to text, then parsed |
| `{ image }`| a data: URL of a photo is sent to a vision model |
| `{ dish }` | the name of a dish, written out by the model |

With `full: true` beside any of them (the Plan page's importer, v3.66) the reply also has `about`, `minutes`, `minutesEst`, `diet`
and, per ingredient, `said`: the recipe's own words, kept only when the text really contains them.

**The link path fetches a URL the user typed**, which is a request only the server can
make — so it is fenced in: `http`/`https` only, no loopback, private, link-local or
`.local`/`.internal` hosts, every redirect hop re-checked (a public host is free to redirect
inward), an 8s timeout, a 1.5MB read cap, and HTML/plain-text content types only. Where a page
carries schema.org `Recipe` JSON-LD — most recipe sites do — the ingredient list is taken from
that rather than from the prose, which is both cheaper and more accurate.

**A TikTok link is read from the video's caption (v1.95; how it is found changed in v3.66).** Until October 2026 the caption
came from TikTok's public oEmbed endpoint. TikTok then cut that reply down to the bare player, without `title` or
`thumbnail_url`, and its own docs now show it that way. So `/api/recipe` reads the data the public video page carries for its own
script (`__UNIVERSAL_DATA_FOR_REHYDRATION__`: the caption, the cover, the subtitle files), then the public embed page
(`/embed/v2/<id>`), and asks oEmbed last. Share links (`vt.` and `vm.tiktok.com/…`) are followed to the video, on TikTok's own hosts
only. When the caption holds fewer than two amounts, the video's own subtitles (never a machine translation) are added as "Spoken in
the video". No sign-in, no kept cookies; a page that asks for a browser check is taken as a no.

**Said out loud:** this page data is not a published interface. TikTok can change it, or refuse a server's address, on any day, and
its terms restrict automated reading at scale. One household opening the videos it saves is a small, manual use; an app for
strangers should not rest on it — TikTok's developer programme, or the person pasting the caption, would have to replace it. The log
line says which step failed and how (`page status 403`, `page challenge`, `embed no data`, `oembed without a caption`), never the
address. The honest limit: a recipe shown only as words on the picture is not read; the app then says
so.

Error codes the read path can answer with:

| code | means |
|---|---|
| `bad_url` / `blocked_url` | not a link, or a host the server must not reach |
| `not_a_page` | the link is not HTML (a PDF, an image, a video file) |
| `fetch_failed` | the page would not load, or had too little text in it (for a TikTok: none of its three sources showed a caption) |
| `no_video_search` | nothing at all is set up to search with — no search key *and* no model key (v1.98; before that, any TikTok-scoped search with no search key) |
| `no_caption` | a TikTok whose caption carries no recipe — usually a spoken one (v1.95) |
| `bad_image` / `too_large` | the photo was not a photo, or was too big to send |
| `too_long` | more pasted text than the endpoint accepts |
| `not_configured` / `model` / `busy` / `quota` / `vision_model` | the model or its setup — see below |

**The text model is a setting on both providers, because providers retire models on their own
schedule** — Groq shut `llama-3.1-8b-instant` down for free and developer tiers on 16 August 2026,
and every AI feature in the app (smart add, recipe reading, recipe suggestions) went down with it
while the name was still compiled in. So all three endpoints read it from the environment:

```
GROQ_MODEL   = <a model your Groq account lists>
GEMINI_MODEL = <a model your Google AI Studio account lists>
```

Set it in the same place as the key (Vercel → Settings → Environment Variables), then redeploy.
Unset, the defaults are `openai/gpt-oss-20b` on Groq and `gemini-3.5-flash-lite` on Gemini — both
support JSON object mode, which these endpoints rely on. The current line-ups are at
**console.groq.com/docs/models** and **ai.google.dev/gemini-api/docs/models**. When the model in
use is gone the endpoints answer with the code `model` and the app says *the recipe model is no
longer available — set GEMINI_MODEL (or GROQ_MODEL) in Vercel*, so a retirement points straight at
the knob that fixes it instead of reading as a generic failure. (The upstream status and body are
logged server-side only; they are never returned to the browser.)

**An overloaded model is waited out before the app gives up.** A `503` / `UNAVAILABLE` ("this model
is currently experiencing high demand") is not a failure of your input, it is a queue — so the call
is retried with backoff (about 0.7s, then 2.2s) and only then reported, as the code `busy`. A `429`
or a body naming `RESOURCE_EXHAUSTED` is the day's free allowance instead: it is reported as `quota`
and is *not* retried, because that one does not clear in two seconds. The app says which:
*"the model is busy — give it a moment"* against *"today's free quota is used up; it resets
tomorrow"*.

**The functions may run for up to 60 seconds** (`maxDuration` in `vercel.json`). It was 15, and a
photo genuinely needs longer — a real photo import came back as `504 Task timed out after 15
seconds`. Retries are budgeted against this, so a retry is never started that the function has no
time left to finish.

Every path that answers `502` logs why first. A 502 with nothing in the log is what turned a
one-line fix into three weeks of a broken app.

**On Groq the photo path needs a separate vision model, and Groq's image-capable line-up changes** — Llama 4
Scout was deprecated for free and developer tiers in June 2026. So the model name is an
environment variable:

```
GROQ_VISION_MODEL = <a model your Groq account lists as image-capable>
```

Set it in the same place as `GROQ_API_KEY` (Vercel → Settings → Environment Variables), then
redeploy. Pick the name from **console.groq.com → Models**, filtering for image input. If it is
unset the default is tried, and when that model is not available to your account the endpoint
answers with the code `vision_model` and the app says photo reading is not set up — rather than
a generic failure that sends you looking in the wrong place. The link and paste paths work
without it. On Gemini this variable does no work at all: the same model reads the photo, so the
`vision_model` code is never returned there.

## Reading a receipt (v2.09)

`POST /api/receipt` with `{ image }` (a `data:` URL of a receipt photo) returns
`{ store, date, total, items: [{ raw, name, qty, weight, price, category }] }`. It uses
the same key and the same vision model as recipe photos — `GEMINI_MODEL` on Gemini, or
`GROQ_VISION_MODEL` on Groq — so there is nothing new to set up. Errors are
`{ error, code }` with the same codes as `/api/recipe`'s photo path (`vision_model` when
Groq's vision model is missing).

A receipt is a household's shopping, so the endpoint never logs the photo or what was
read from it — only the reason for a failure and the reply's length. In the app the
lines are reviewed before anything is kept; the prices go into the list's own document,
shared only with the people on that list. Each phone reads at most 10 receipts a day.

## Reading an aisle sign or a shop's aisle guide (v2.28, v4.12)

`POST /api/aisle` with `{ image }` (a `data:` URL of a photo of the sign above an aisle) returns
`{ aisle, items }` — the aisle's short code ("5", "12B", or "" when the sign shows none) and up to twelve short
lower-case words for what the sign lists. It is built from `api/receipt.js`: the same key, the same vision model
(`GEMINI_MODEL` on Gemini, `GROQ_VISION_MODEL` on Groq), the same retries, time budget and error codes. Nothing new
to set up. It never logs the photo or what it read. A photo that is not a sign comes back as `{ aisle:"", items:[] }`.
In the app it fills the shop's aisle order, one line per sign, at most 60 photos a day per phone.

Since v4.12 the same photo may be one side of an **aisle guide**, the A to Z card at the end of an aisle. The answer is then
`{ aisle:"", items:[], guide:[[product, aisle], …] }`, at most 250 rows, `""` where a number can't be read (the prompt forbids
working one out). `guideJoin` in js/aisles.js merges the sides into one line per aisle; nothing is saved until Save is tapped.

## A photo of the fridge (v2.94, v4.10)

`POST /api/fridge` with `{ image }` (a `data:` URL of a photo of a fridge, freezer or pantry shelf) returns
`{ items: [{ name, brand, size, qty, category }] }` — the grocery products clearly visible, at most 60. It is built from
`api/aisle.js`: the same key, the same vision model (`GEMINI_MODEL` on Gemini, `GROQ_VISION_MODEL` on Groq), the same
retries, time budget and error codes. Nothing new to set up. It never logs the photo or what it read. In the app the matches
to the list are confirmed before anything changes, at most 90 requests a day per phone (`QUOTA_FRIDGE` to change it; 30 until v4.10).

Since v4.10 the app asks two other things of it, and only phones on an older version still use the one above:
- `{ kind: "sort", image }`, a small copy of any photo taken with Photo, returns `{ what }`: `fridge`, `recipe`, `list`, `receipt` or `unsure`;
- `{ kind: "missing", images, names }`, up to four photos of one fridge or freezer and up to 80 product names, returns `{ seen, away }`, two lists of
  indexes into `names`: what can be seen, and what would not be kept there anyway. What is missing is worked out on the phone (`js/missing.js`).

So a photo of the fridge takes two requests of the AI, one more for each photo added, and any other photo one more than before.

## Shelf prices (v3.19)

`POST /api/prices` (`api/prices.js`) asks [Apify](https://apify.com), a paid scraping service, for Coles, Woolworths and ALDI
shelf prices — the plan and its caveats are in `docs/price-feed.md` (household use only: the supermarkets' terms do not allow
scraping). Greyed out on every phone until `FEED_SET_UP` in `js/app.js` is true (v3.77); then off until a person switches Settings › Shopping › Prices › "Weekly shelf prices" on.

| Variable | What it is |
|---|---|
| `APIFY_TOKEN` | the Apify API token — **secret**; sent to Apify only as an `Authorization` header, never in a URL, never logged |
| `APIFY_ACTOR_COLES`, `APIFY_ACTOR_WOOLWORTHS`, `APIFY_ACTOR_ALDI` | each chain's actor id (`user/name` or `user~name`); a chain without one answers `not_configured` |
| `APIFY_INPUT_COLES`, `APIFY_INPUT_WOOLWORTHS`, `APIFY_INPUT_ALDI` | optional: the actor's input as JSON, with `"{q}"` for the search word and `{ids}` for the product ids (a JSON array) |
| `QUOTA_PRICES` | optional: the daily limit per phone (default 40) |

The default inputs — search `{"searchTerms":["{q}"],"maxItems":8}`, refresh `{"productIds":{ids}}` — are **guesses that
could not be checked** (Apify cannot be reached from the development environment). If an actor wants other names, set its
`APIFY_INPUT_*`. Error codes: `not_configured`, `feed_key` (token refused), `feed_credit` (out of credit), `feed_actor` (no
such actor), `feed_shape` (rows came back but none had an id and a price — the output mapping is wrong), `timeout`,
`upstream`; each 5xx becomes a server-failure issue (v3.11).

## Send feedback (v2.13; until v3.73 "Report a problem")

`POST /api/feedback` with `{ kind, text, diag }` — `kind` is `feedback` (v3.74; phones on an older
version still send `broken`, `looks`, `idea` or `complaint`), or `crash` (v2.15: sent by the app itself when it hits an error — the version, the page, the message and the
first line of its stack, at most 3 a day per phone, never the list),
`text` is 1–2000 characters, and `diag` (always sent since v3.74; the sheet says so) is the app version,
page, layout, icon setting, theme, screen size and browser. Never the list. It returns
`{ ok:true, via, ref? }`.

Where it goes (v4.11; until then both kinds went to GitHub or the log):

- **A note somebody wrote** is kept in one private file, `feedback.json`, in a Vercel Blob store connected to the project (`lib/inbox.js`): Vercel ›
  the project › Storage › Create › Blob, **private**, named `market-list-feedback`, connected to the project. That sets `BLOB_STORE_ID`; the function uses its
  own short-lived key, so there is no secret to copy. The file holds the date, the words and the app's details, and nothing about who sent it. At most ten a
  day a person, forty a day in all; the newest 500 stay, for a year. A store that is down, locked or full answers `not_kept` or `full`, and the app says it
  wasn't sent. The owner (an account with a record `admin/{uid}`) reads and deletes them in Settings › Help; `?new=1` and `?seen=` are the daily look
  (`docs/monitoring.md`). With no store connected a note is one `[feedback]` line in the log, kept an hour.
- **A crash** becomes a GitHub issue when both `FEEDBACK_GITHUB_TOKEN` and `FEEDBACK_REPO` (`owner/name`) are set. Use a fine-grained token limited to that
  one repository with **Issues: Read and write** and nothing else. Since v3.11 the same token also writes **server-failure issues** (`lib/report.js`): a 5xx
  from an AI function becomes one issue per function and error code, label `server-failure`, with a "Happened again" comment for each repeat.
  `SERVER_REPORTS` (optional) — set it to `off` to switch this off. Otherwise, or when GitHub fails, it is one `[feedback]` line in the log.

The words of a note reach the private log only through `?new=1`. No key is logged, returned or put in a URL.

## Searching for a recipe

`/api/recipe-search` takes `{ q, scope }` and answers `{ source, provider, results }`. It has two
sources and it always says which one you got:

| `source` | when | what a result carries |
|---|---|---|
| `web`   | a search key is set | a real page: `title`, `url`, `site`, `note` |
| `model` | none is | the recipe reader's own suggestions: `title`, `note`, no `url` |

The app shows that distinction to the user rather than passing suggestions off as search results. Picking
a web result sends its `url` to `/api/recipe`; picking a suggestion sends `{ dish }` instead, and the
model writes that dish out.

### Which search key

Three backends are supported. Set one (Vercel → Settings → Environment Variables), then redeploy.

**You may not need any of them.** A search key only lets the app LIST results inside itself. Without
one, a search still returns dish ideas — tap one and the reader writes out its ingredients — and every
result's 🌐 / 🎵 buttons open a real web or TikTok search, because those are links, not lookups.

| Setting | Service | Free tier | Card at signup |
|---|---|---|---|
| `SERPER_API_KEY` | [Serper](https://serper.dev) | 2,500 searches on signup | **no**, says its own site (read Dec 2026; not checked by signing up) |
| `TAVILY_API_KEY` | [Tavily](https://tavily.com) | 1,000 searches a month | **yes** (confirmed Sept 2026) |
| `SEARCH_API_KEY` | Brave Search | free tier | **yes** |

A correction worth keeping: this table used to say Tavily needed no card. That came from third-party
comparison articles, not from signing up, and it was wrong. Card requirements change without notice —
check at signup rather than trusting this table, including the Serper row.

**Serper is the one that shows photos (v3.68).** The app asks for results as photo cards (`pics: true`). With Serper
the server uses its image search, which answers with each photo and the page it is on in one call, leaves out
picture-only sites (Pinterest, stock photos), and sends Google's small copy of each photo as a data: URL. Fewer than
four pages with a photo adds one plain search. With Tavily or Brave the results are listed without photos, so leave
`TAVILY_API_KEY` unset if you want the photos.

**What is left (Settings › Help › Diagnostics › Web searches):** the server asks `https://google.serper.dev/account`, which answers with
the account's `balance`. Serper's own site doesn't name that address, so it may stop working; the app then shows that phone's own count of
searches. The balance is in credits: one search in the app can use more than one. The 2,500 look to be given once, not each month
(others report it; Serper's front page doesn't say).

**Precedence:** if more than one is set, `TAVILY_API_KEY` wins, then `SERPER_API_KEY`, then
`SEARCH_API_KEY`. Only one backend is ever called, and the answer's `provider` field names which one
it was. Google's Custom Search JSON API is deliberately not an option: it is closed to new customers
and shuts down on 2027-01-01.

Whichever it is, the key travels in a **header** — `Authorization: Bearer` for Tavily, `X-API-Key`
for Serper, `X-Subscription-Token` for Brave — never in a URL. The endpoint asks for the top 8
results and appends "recipe" to the query.

**From v3.70** the search has one row of filters (Google, TikTok, YouTube, Instagram, Facebook, Saved). Under the
results, five small links open Google, TikTok, YouTube, Instagram and Facebook's own search, in place of the 🌐 and 🎵 below. A site filter sends its
`scope`, adds `site:` to the words, and then checks every result's address (`SITES` in `api/recipe-search.js`), because `site:` is
only a request. With Serper every page found is tried for a photo, and the ones that have it are shown first.

**A search key is only needed to LIST results inside the app.** It is not needed to get a person to a
recipe. Since v1.98 every result carries two buttons — **🌐** and **🎵** — and both are ordinary links
a finger follows, not fetches the page makes, so they work with no key configured at all.

**With no search key there are no real pages in the results.** The search still works, but every
result is the recipe reader's own suggestion — a dish name with nothing behind it — and the app says
so above the list. Tapping one writes the dish out into the form. 🌐 runs a **web search for that
dish** (DuckDuckGo) and 🎵 runs **TikTok's own search** for it, so a dish name is always one tap from
real pages or real videos. With a key set, 🌐 opens the found page itself and 🎵 opens the video when
the result is a TikTok — the stronger promise, which is why the labels differ.

### Searching TikTok (v1.96)

The search panel has a **🌐 Web / 🎵 TikTok** toggle. On TikTok the search is scoped to
`tiktok.com` — through Tavily's `include_domains`, or through `site:tiktok.com` in the query for
Serper and Brave, since those two only accept plain query text.

With a search key set, this scope lists real videos. **With none set (since v1.98) it falls back to
dish ideas from the model**, exactly as the web scope does. v1.96 refused instead, on the grounds
that an invented dish name is not a TikTok video — true, and now moot: each idea is labelled as an
idea and carries a 🎵 through to TikTok's real search, so nothing is being passed off as a video and
the person still gets to one. `no_video_search` now means only that nothing whatsoever is configured
— no search key and no model key. Pasting a TikTok link still works either way.

Tapping a TikTok result sends its URL to `/api/recipe`, which routes TikTok hosts to the caption
reader added in v1.95 — so the same limit applies: a video whose recipe is **only spoken aloud** has
nothing in its caption to read, and that comes back as `no_caption`.

URLs a search hands back are checked with the same host guard as `/api/recipe`, for every backend,
because the app feeds them straight back to that endpoint to be fetched: a search engine is free to
return a link pointing inside this network, and it is dropped here before the app ever sees it.

## Who may call, and how often (v2.39)
Every function calls `guard(req, name)` from `lib/guard.js` first. Its settings, all optional:

| Variable | What it does |
|---|---|
| `API_AUTH` | `log` (default): check the phone's quiet sign-in when sent, log calls without one, block nothing. `require`: a call without one gets 401 `signin` (feedback excepted). `off`: no check. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Turn on the daily counts (Upstash Redis). Without both, nothing is counted. |
| `QUOTA_<NAME>` | A function's limit per phone per day, e.g. `QUOTA_RECEIPT`, `QUOTA_RECIPE_SEARCH`. |
| `QUOTA_SALT` | Optional: what an address is scrambled with before it is counted. |
| `FIREBASE_PROJECT_ID` | Optional: the Firebase project a sign-in must belong to (defaults to the app's). |

None is a secret except the Upstash token, which stays in Vercel.

## Why the key stays server-side

The serverless functions read `process.env.GEMINI_API_KEY` / `process.env.GROQ_API_KEY`
and call the provider from the server. The key is never sent to the browser, never logged,
and never embedded in any static asset. `index.html` is a static file served to every
browser: no key may ever appear there.

This is deliberately different from the **Firebase web config** in `index.html`,
which is *meant* to be public — Firebase client config identifies the project and
is protected by Firestore security rules, not by secrecy. A provider key is a
real secret: anyone who has it can spend money against your account, so it must
never ship to the client. Never move a provider call into `index.html`.

## Endpoint contract

```
POST /api/parse
Request body:   { "text": "2 milk, dozen eggs, stuff for tacos" }
Response body:  { "items": [ { "name": "milk", "qty": 2, "category": "fresh" }, ... ] }
```

- `text` is required, non-empty, and capped at ~2000 characters.
- Each item has `name` (string), `qty` (integer, default 1), and `category`, one
  of: `meat`, `vegetable`, `fruit`, `fresh`, `bulk`, `asian`, `alcohol`,
  `health`, `others`.

Error responses (all JSON, never leaking the key or upstream details):

| Status | Body                              | When                                    |
|--------|-----------------------------------|-----------------------------------------|
| 405    | `{ "error": "Method not allowed" }` | Non-POST request                        |
| 400    | `{ "error": "Missing text" }` etc.  | Empty / oversized / malformed input     |
| 500    | `{ "error": "Server not configured" }` | neither `GEMINI_API_KEY` nor `GROQ_API_KEY` is set |
| 502    | `{ "error": "Parse failed", "code": "busy" }` | The model is overloaded (`503`/UNAVAILABLE) — retried with backoff first |
| 502    | `{ "error": "Parse failed", "code": "quota" }` | The day's free allowance for that model is spent (`429`/RESOURCE_EXHAUSTED) |
| 502    | `{ "error": "Parse failed" }`       | Upstream error or unparseable model reply |

The function validates the model's output server-side: `qty` is coerced to a
positive integer, `category` is forced to one of the allowed values (else
`others`), and `name` is trimmed/length-capped.

## Recipe endpoint — folded into ✨ Smart add

A second function, `api/recipe.js`, extracts a shopping list from pasted recipe
text using the same server-side provider key.

```
POST /api/recipe
Request body:   { "text": "Pancakes\n200g flour\n2 eggs\n300ml milk\n..." }
Response body:  { "title": "Pancakes", "servings": 4,
                  "items": [ { "name": "flour", "qty": 1, "weight": "200g", "category": "bulk" }, ... ] }
```

Same key, same guardrails as `/api/parse` (405/400/500/502, output validated
server-side). In the app the ingredients land in the **Smart-add preview**, where
you can scale by servings, edit any item, and see which are already on your list
before adding. Until a provider key is set it returns `500` and the sheet says so.

**One entry point (v0.77).** There is no separate "Add from a recipe" button.
The **✨ Smart add** button reads the add-box text and, when it *looks like a
recipe* (a `Serves N` line, cooking verbs/steps, or measurements like
`tbsp`/`°`/`minutes` across several lines), routes to `/api/recipe` and shows the
servings scaler; otherwise it uses `/api/parse` for a plain list. Both share the
same editable preview.

## Model

Whichever provider is in use, the default is a small, fast model — plenty for grocery
parsing (`gemini-3.5-flash-lite` on Gemini, `openai/gpt-oss-20b` on Groq). To raise accuracy on messy or ambiguous input, set `GEMINI_MODEL` / `GROQ_MODEL`
to a larger model your account lists; it is a Vercel setting, not a code change. JSON mode
(`response_format: json_object`) is asked for on every call, and a fenced or wrapped answer
is still read, because a compatibility layer is free to ignore the request.

## Client wiring — "✨ Smart add"

Wired into the app: in planning mode, the **✨** button sends the add-box text to
`POST /api/parse` (or `POST /api/recipe` when the text looks like a recipe — see
above) and shows the returned items as **editable chips for preview** before
anything is committed. Each chip expands to edit **Quantity → Weight → Category →
Subcategory**. Nothing is added silently — the user reviews and confirms first. If
the key isn't set (or the call fails), Smart-add says so and plain typing keeps
working.

## Talk without the keyboard (it listens by itself, from December 2026)

`/api/voice` turns a recording of 30 seconds at most into text with Gemini, with the key and the model Smart add uses (`GEMINI_API_KEY`,
`GEMINI_MODEL`), through the same OpenAI-style address, as an `input_audio` part. The phone sends a wav file, the one kind Google's page shows there.
A busy Google (503, 500 or 429) is tried again after 0.7 and 2.2 seconds, as Smart add does.

**Who it is for:** iPhones, where a Home Screen app cannot turn speech into text by itself. It is **on for everyone** (O's choice, 27 December 2026), with a line
on the sheet that says the voice goes to Google. Settings › Shopping › Adding turns it off for one phone (`ml_talkrec` = "0"), never copied with an account.

**How it listens** (`listenStart` in `js/platform.js`, the sheet in `js/talkrec.js`): Google takes a finished sound, not a stream, so the phone cuts the recording at each
pause (0.8 s, or 1.5 s when the piece is under 3.5 s long, 20 s at most) and sends that piece while it goes on listening. The words of all pieces so far then go to
`/api/parse`. It ends by itself after 3.5 s of quiet, 8 s if nothing was said, or 90 s. So one Talk makes about two calls for each pause.

**What guards the key:** a signed-in phone (always, whatever `API_AUTH` says), App Check when `APP_CHECK=require`, and a daily count. A recording adds to
Smart add's own count, because the published database rules know no other name, and stops at 150 of it (`QUOTA_VOICE` changes that) while typing goes on to 200.
Like every count here it is per phone: a new anonymous sign-in starts a new one, and App Check is what makes that hard for a script.

**How it got here:** a trial on O's iPhone (v3.85 to v3.93). It recorded six times out of six, also after a restart. Groq's Whisper answered 403 every time (not
found out why); Gemini heard two of three, and was busy for the third.

