# Firestore rules — kept in the repo (v2.25, the app review's R25)

Until v2.25 the database's rules lived only in the Firebase console, where nobody could review or test them.
They are now in `firebase/firestore.rules`. **The file does nothing until someone publishes it** — Claude cannot
reach the Firebase console from here, so that step is yours.

## What they enforce
Market List has no sign-in, so the rules cannot say *who* may open a list: the code in the share link is the key.
What they do:

| Rule | Why |
|---|---|
| A list is read by its exact code only (`get`), never listed (`list: false`) | Without this, anyone could ask Firestore for every list and read every household's. This is the most important line. |
| At most four people on a list | The four-person limit was only checked in the app's own code. A list that somehow already has more is not locked out; it just cannot grow. |
| No deletes | The app never deletes a list document; "Empty this list for everyone" overwrites it instead. |
| An account's record `users/{uid}` is read and written only by that signed-in person (v2.40), and holds only `lists`, `gone` and `updated` (at most 200 lists, 500 left ones) | "Your account" remembers which list codes are yours, so a new phone signed in with the same email gets them back. Nobody else can read which lists you have. |
| Members by account (v2.44): once a list has a record `access/{code}`, only the accounts marked in it (`acl`) can read or write the list; a list with no record yet works as before | A list's code is no longer the only key: a removed person's phone is refused, and an old link alone does not let a stranger in. |
| `access/{code}` is created by the first signed-in phone with itself as its only person, open for at least 20 days (the app uses 30); someone new adds only themselves — with the link's key (`joinProof` = `joinKey`), or with nothing while it is still open; a member may change anything | The household's phones move over by themselves in the open window; after that only links made from the app (they carry the key) let someone new in. |
| Shared shelf prices (v2.47): `shared/{key}` (one per chain and item) is read by any signed-in phone, never listed; an email account (not the quiet anonymous one) writes only its own entry `by.<uid>` = a unit price (`p`, 0.05–1000) and a recent time in ms (`d`); never deleted | Households who opt in pool their Coles, Woolworths and ALDI prices. Only email accounts write, so one person cannot pose as many households. |
| What a list holds (v2.49): a list document has only the fields the app writes (items, Buy again, stores, categories, plan, prices and the rest, plus `v`, the data's version, and since v2.51 `itemTomb`, the items removed in the last 30 days — at most 5,000), with lists where lists belong, at most 3,000 items and 3,000 Buy-again entries, 200 stores and a name of 200 characters | A phone, or anyone with a list's code, cannot fill the list with fields the app does not know or with something of the wrong kind that would break it on every phone. |
| The AI features' daily count (v2.53): `quota/{uid}/days/{day}` is read only by that phone, and written by the server *as that phone* (its own sign-in) — only one counter at a time, only up by exactly one, never deleted | So nobody can use Smart add or receipts without limit, with no admin key on the server; a phone cannot lower its own count. |
| The list's styles (v3.47): `lists/{code}/styles/{sid}`, one record per style, made in the name of the writer's own account (or nobody's); changed only by that account or the list's owner (`styles/_list.owner`), never deleted; `_list` (owner and default) changed only by its owner, or claimed when the owner has left the list | Who made a style is an account, not a name another phone could use, and two people saving at once do not overwrite each other. |
| Likes on a list (v4.02): `lists/{code}/social/{sid}`, one record per person and recipe, one per comment (600 characters at most) and one per like of a comment, read by the list's people; each written and deleted only by the account it names | Who on the list likes a recipe, and what they say about it; nobody can answer for somebody else. |
| Everyone's likes, dislikes and saves (v4.02): `ratings/{key}` holds eight totals and nothing else, read by any signed-in phone at most 30 at a time; a total changes only together with the writer's own `votes/{uid}`, by exactly what that vote changed, and a vote is 0 or 1 | The totals cannot be set by hand, one account counts once, and nobody can read what somebody else voted. (One person with several phones can still count several times.) |
| Comments everyone can read (v4.09): `ratings/{key}/comments/{cid}`, 600 characters and a 30-character name at most, no links; read by any signed-in phone, forty at a time, except hidden ones; one in 20 seconds per account (`talkers/{uid}`); likes (`likes/{uid}`) and reports (`reports/{id}`) each move the comment's count by exactly one per account; the third report hides it | Nobody can write as somebody else, change another's words or count twice, and something nasty goes away by itself before the owner has seen it. (One person with three accounts can hide a comment; the owner brings it back with Keep, and it then stays.) |
| Who looks after them (v4.09): `admin/{uid}`, made only here in the console; that account alone reads reports, keeps or deletes any comment, and writes `banned/{uid}` | No phone can make itself the owner. |
| One shared thing (v4.11): `shares/{id}` is a copy of one recipe, week, list or occasion, read by any signed-in phone that has its id (24 to 40 random characters; there is no way to list them) while it is on and not ended; written by its hosts only. `parts/{uid}` under it is one guest's own: what they take, add or tick | A guest reads one thing and nothing else of the household, and can change only their own part. |
| Nothing outside `lists/`, `access/`, `users/`, `shares/`, `shared/`, `quota/`, `ratings/`, `talkers/`, `reports/`, `banned/` and `admin/` | The app uses no other collection. |

The app only ever reads or listens to `lists/{code}` and writes it whole with `setDoc` (a create, or an update).
Those are all allowed, so publishing should change nothing the household notices.

**Before publishing the v2.49 rules,** make sure every phone is on v2.49 or later (open the app once on each phone; the
version shows in Settings). An older app can write a field the new rules refuse, and its changes would stop syncing
until it updates. **The v2.51 rules** add `itemTomb`: publish them only after every phone is on v2.51. Until then an older phone's writes would be refused; until they are published, the v2.49 rules refuse a v2.51 phone's `itemTomb`, so publish them as soon as every phone has updated.

New lists also get stronger codes from v2.25 on: 128 random bits (25 characters) from the browser's cryptographic
generator, instead of 8 characters from `Math.random()`. Existing lists keep their codes. To move the household's
list to a strong code, make a new list and use Settings › Account › Backup › Restore › From a backup file, or copy items across.

## v4.11 — sharing one thing, and occasions

The v4.11 rules add `shares/{id}` and `shares/{id}/parts/{uid}`, and hold everything from v4.09. Publish them the same way as below, in both projects. Until then the app says
"the new database rules may not be published yet" when something is shared, and all else works. Run in the emulator: `.claude/tests/rules-shares.mjs`.

## v4.09 — comments everyone can read

The v4.09 rules add `ratings/{key}/comments/{cid}`, `talkers/`, `reports/`, `banned/` and `admin/`. **Publish them once v4.09 is live: to the live
project first, then `market-list-preview-fcccf`.** Nothing breaks before that: comments stay the list's own, as in v4.02.

1. Open https://console.firebase.google.com, the project **grocery-list-88109**, then **Firestore Database**, then **Rules**.
2. Copy what is there into a note, so it can be put back.
3. Replace all of it with the whole of `firebase/firestore.rules`, and press **Publish**.
4. Close and open Market List, open a recipe from the web: under the comment box it says "Everyone can read it."

Then make the account that looks after reported comments:
1. In the app: Settings › Help › Diagnostics › **Copy this account's id**.
2. In the same Firebase project: **Firestore Database** › **Data** › **Start collection**. Collection ID `admin`, Document ID the copied id, one field `on`
   (boolean, true). **Save**.
3. Close and open the app, open a recipe, then Settings › Planning: **Reported comments** is there.

The id belongs to the sign-in. With an email in Settings › Account › Your account it is the same on every phone; without one, a new phone or "Forget
everything on this phone" gives a new id, and step 2 is done again with it.

The rules were run in Firebase's emulator (`.claude/tests/rules-ratings.mjs`). To undo, publish the copy of step 2.

## v4.02 — likes, dislikes, saves and comments on recipes

The v4.02 rules add `lists/{code}/social/{sid}` and `ratings/{key}` (with `votes/{uid}` under it). **Publish them once v4.02
is live: to the live project first, then `market-list-preview-fcccf`.** Nothing breaks before that: the list's likes are refused, so
the app draws no thumbs, no numbers, no comments and no Ratings setting, and Recipes works as in the version before. A phone sees them the next
time the app is opened.

1. Open https://console.firebase.google.com, the project **grocery-list-88109**, then **Firestore Database**, then **Rules**.
2. Copy what is there into a note, so it can be put back.
3. Replace all of it with the whole of `firebase/firestore.rules`, and press **Publish**.
4. Close and open Market List, open a recipe: a bookmark and two thumbs are under its description.
5. The same in the project **market-list-preview-fcccf**.

Two Rules Playground tests before publishing, if wanted (Authenticated, provider anonymous, Firebase UID `abc`):
1. Simulation type **get**, location `/ratings/w-0123456789ab` → **allowed**.
2. Simulation type **update**, location `/ratings/w-0123456789ab` with `{ u:99, d:0, s:0, a:0, b:0, c:0, e:0, f:0 }` → **denied**
   (a total never moves without a vote).

All of the rules were run in Firebase's emulator: `.claude/tests/rules-ratings.mjs` says how. To undo, publish the copy of step 2:
the thumbs go away and the rest is untouched.

## v3.47 — styles as records, made by an account

The v3.47 rules add `lists/{code}/styles/{sid}`: each style the household saves (Settings › Look, the ⋯ menu's Style row) is
its own record `{ id, name, keys, at, by, uid }`, never deleted (a removal adds `gone`). `uid` is the **account** of the phone
that made it, so "who made this style" is no longer a name anyone can take; only that account, or the list's owner, can change
or delete it, and two people saving styles at once no longer overwrite each other. The record `styles/_list` holds the list's
owner (an account, `owner`) and the default style (`def`); only the owner changes it. If the owner leaves the list (removed
from People), another member can claim it.

**Publish them to BOTH projects (the live one first, then `market-list-preview-fcccf`) once v3.47 is on the phones.** Nothing
breaks before that: until they are published, reading the styles records is refused and every phone keeps the styles in the
list record exactly as v3.46 did. After publishing, the next time the owner's phone opens the list it moves the styles into
records and claims `_list` (the default stays the same); the other phones follow on their own.

Three Rules Playground tests before publishing (location `/lists/<a list you are on>/styles/…`, Authenticated as a member):
1. **create** `/styles/abc` with `{ id:"abc", name:"Test", keys:{}, at:1, by:"Me", uid:<your UID> }` → **allowed**.
2. **create** the same with `uid:"someone-else"` → **denied** (a phone cannot make a style in another account's name).
3. **update** `/styles/_list` with `{ id:"_list", owner:<your UID>, ownerName:"Me", def:"", at:2 }` when `_list` already names
   another member as owner → **denied**.

To check, in the console look at Firestore › `lists` › `<code>` › `styles`: one record per style, and `_list` with your account.

## v3.19 — shelf prices (the price feed)

Two changes. The list record may hold two new fields, `feedPins` (the products pinned in Edit item › More › Shelf prices:
a map, at most 500 entries) and `feedAt` (when the prices were last fetched: a whole number); and the daily count gains a
`prices` counter (`/api/prices`, at most +1 a call like the others). **Publish them to BOTH projects — the live one first,
then `market-list-preview-fcccf` — BEFORE switching Shelf prices on** (Settings › Shopping › Prices; greyed since v3.77). A list that never pins
writes neither field, so nothing changes until then; but until the rules are published, the phone that pins a product or
runs the weekly refresh has its list write refused and shows "Not syncing — check Firestore rules" (the other phones carry
on), and the server's `prices` count is refused (the call still goes through, held to the in-memory fallback count).

Two Rules Playground tests before publishing:
1. Simulation type **update**, location `/lists/<a list you are on>`, Authenticated as a member, with the document's
   current fields plus `feedAt: 1` → **allowed**.
2. Simulation type **update**, location `/quota/abc/days/2026-11-20`, Authenticated, Firebase UID `abc`, data `{ prices: 1 }`
   → **allowed**.

## v3.18 — an account can delete its own record

Settings › Account › Delete my account now deletes the person's `users/{uid}` record (until v3.17 it was overwritten
empty and left behind). The rules add one line to `users/{uid}`: `allow delete` for that signed-in person only. **Publish
them to BOTH projects — the live one first, then `market-list-preview-fcccf`.** Until they are published the delete is
refused and the app falls back to overwriting the record empty, as before; nothing else changes.

Two Rules Playground tests (Firestore › Rules › Rules Playground) before publishing:
1. Simulation type **delete**, location `/users/abc`, Authenticated, Firebase UID `abc` → **allowed**.
2. Simulation type **delete**, location `/users/abc`, Authenticated, Firebase UID `xyz` → **denied**.

## v2.71 — settings remembered by the account

An email account's record (`users/{uid}`) may now also hold `prefs: { at, json }` — a copy of that person's settings (the
look, language and preferences; never list data, kept as one string of at most 40,000 characters), so a new phone signed in with the same email gets them
back. **Publish these rules before releasing v2.71.** Until they are published the settings copy is refused, nothing else
breaks, and the account block in Settings already shows the "publish the new database rules" note (`acctDenied`).

## v2.58 — each item its own record (S8 step 2)
The v2.58 rules add `lists/{code}/items/{id}` (one record per item, read and written by the list's people, never deleted — a
removal is the record `{id, gone}`), allow the list record's new `parts` field, and refuse writing a split list (`v` 3) back
as an older one. **Publish them BEFORE the v2.58 release goes live.** Until they are published, the move is simply refused
and waits: the list stays exactly as it was, in one record, and the app tries again the next time it is opened — nothing
breaks. To check, open the Sandbox list on a phone on v2.58, then in the console look at Firestore › `lists` › `<code>`:
an `items` collection appears under it, and the list record shows `parts` `["items"]` and `v` `3`.

## v2.75 — Regulars, prices and spending as records (S8 step 3)
The v2.75 rules add `lists/{code}/regulars/{rid}`, `prices/{pid}` and `spend/{sid}` (one record each, read and written by the
list's people, never deleted — a removed Regular is the record `{k, gone}`), and refuse writing a `v` 4 list back as 3 or
lower. The list record may also carry `clr` — when prices and spending were last cleared ("Forget every price", "Empty this
list"), so records from before are ignored on every phone. **Publish them BEFORE the v2.75 release goes live.** Until they are published, the move is simply refused and waits:
the list stays exactly as it was (items as records, the rest in the one record, `v` 3), and the app tries again the next time
it is opened — nothing breaks. To check, open the Sandbox list on a phone on v2.75 (one that has Regulars, prices or
spending), then in the console look at Firestore › `lists` › `<code>`: `regulars`, `prices` and `spend` collections appear
under it, and the list record shows `parts` `["items","regulars","prices","spend"]` and `v` `4`.

## v2.94 — the fridge photo's daily count
The v2.94 rules add `fridge` to the counters `quota/{uid}/days/{day}` may hold ("What's in the fridge?", `/api/fridge`). Until
they are published that count is refused and fails open — the server logs "quota store unavailable" and lets the call through.

## v2.96 — photos on items
The v2.96 rules add `lists/{code}/photos/{pid}`: a small photo on an item (about 480 pixels, a JPEG of at most 160,000
characters), one record each, read and written by the list's people, never deleted — a removed photo is the record `{gone}`.
**Publish them to turn photos on.** Until they are published, saving a photo is refused and the app says so in the Edit item
sheet ("Photos need the updated database rules — see Settings › Help."); nothing else changes. The whole feature is built to be
removed (see `js/photos.js`).

## v2.99 — members only, sizes, weekly backups
- **Members only.** Every read and write of `lists/{code}` and its records (items, regulars, prices, spend, photos) now needs the
  phone to be on the list's `access/{code}` record. A list with no access record can no longer be read by its code alone: the
  first signed-in phone to hold the code creates the record (open for 30 days, so the household's other phones join by
  themselves) and is then let in. Creating a list is unchanged (it is written before its access record).
- **Sizes and kinds.** An item's and a Regular's `note`, `weight`, `where`, `cat` and `ph` must be text of a sane length, and
  `tags` a short list. Not a list of allowed fields — old items may carry fields from old app versions.
- **Weekly backups.** `lists/{code}/backups/w0…w3`: one backup a week, four kept in turn, read and written by the list's people
  only, never deleted. Restore one from Settings › Account › Backup.

The SAME publish also turns on photos on items (v2.96) and the fridge photo's daily count (v2.94), if not yet published.

**Caution:** after publishing, open the app on each phone once while online, so each one is on its list's access record.

## Two projects (v3.05)
Vercel previews use their own, empty project, `market-list-preview-fcccf`; the live site uses `grocery-list-88109`. After a
rules change, publish `firebase/firestore.rules` to BOTH projects — the live one first, then the preview one.

## Publishing (about five minutes)
1. Open the [Firebase console](https://console.firebase.google.com/) → the Market List project → **Firestore Database** → **Rules**.
2. **Copy what is there now** into a note first, so you can put it back.
3. Paste the whole of `firebase/firestore.rules` over it. Do not publish yet.
4. Open the **Rules Playground** (on the same page) and try these. You need two things from **Firestore Database → Data**:
   your list's code (the document name under `access`, also the part after `?list=` in a share link) and your phone's uid
   (one of the names under that document's `acl` field). Turn **Authenticated** on for every test.
   SUPERSEDED by v2.99: the earlier tests here read a list without signing in, or by a code with no access record;
   both are now denied, which is the point of v2.99.
   - `get` on `/lists/<your code>` authenticated as **your uid** → **allowed**
   - `get` on `/lists/<your code>/items/x` as **your uid** → **allowed** (it may say "not found" — that still means allowed)
   - `get` on `/lists/<your code>` as a made-up uid (say `xyz789`) → **denied**
   - `get` on `/lists/<your code>` with **Authenticated off** → **denied**
   - `get` on `/lists/<a code that does not exist, say nope123>` as your uid → **denied**
   - `list` on `/lists` → **denied**
   - `delete` on `/lists/<your code>` as your uid → **denied**
   - `get` on `/access/<your code>` as your uid → **allowed**
   - `get` on `/users/abc123` with the uid set to `abc123` → **allowed**; with uid `xyz789` → **denied**
   - `create` on `/lists/test123` with data `{"members":["A","B"]}` → **allowed** (a new list is written before its access record)
   - `update` on `/lists/<your code>` as your uid with data `{"members":["A","B","C","D","E"]}` → **denied** (at most four people)
   - (v2.44) `update` on `/access/<your code>` as a new uid `B`, adding only `acl.B = true` and `joinProof.B` = the record's
     `joinKey` → **allowed**; the same with a wrong key once `openUntil` has passed → **denied**
   - (v2.47) `create` on `/shared/coles__milk` as an email user (provider `password`, uid say `abc123`) with data
     `{"by":{"abc123":{"p":2.5,"d":<now in ms>}}}` → **allowed**; the same as an anonymous user (provider `anonymous`) → **denied**
   - `get` on `/anything/else` → **denied**
5. If all of them come out as above, **Publish**. Then open the app on a phone, tick something, and check that it
   appears on another phone. If anything misbehaves, paste back the rules you copied in step 2 and publish.

With the Firebase CLI instead: `cd firebase && firebase deploy --only firestore:rules` (needs `firebase login` and the
project selected with `firebase use`).

## Not tested here
The rules were checked by reading only. Claude's environment cannot run the Firestore emulator or reach the console,
so the Playground (step 4) is the test. The syntax follows Firestore rules version 2 as documented up to mid-2026.

## What would make lists truly private
Only an identity layer (Firebase Authentication) lets the rules check *who* is asking. That is plan item 4, and it
needs your Firebase console too. With it, a list could be limited to the people who joined it, and a leaked link
would no longer open it.
