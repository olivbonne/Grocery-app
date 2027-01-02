# Lessons learned building Market List

Principles from about two hundred releases of a small household app, written to be reused on the next
one. Each comes from something that actually went wrong, and the example is given briefly so the rule
can be judged against it.

## 1. The person using it

1. **Every wait is visible, and every wait ends.** Anything slower than a tap shows at once that it has
   started (a spinner and the step it is on) and ends in the result or a plain message, never silence.
   Give every network call a timeout. *Receipt reading looked dead on the phone: no spinner, and on iOS
   the photo picker never even reported back.*
2. **Write release notes for the people using it, not for the developers.** Two to four plain sentences
   on what they will notice. The engineering reasons go in the commit.
3. **Take the user's own example literally.** When they draw what they want, use their numbers and their
   coordinate system instead of re-deriving an approximation. *The cart count took three rounds of
   "close" until the badge used the household's own drawing coordinates.*
4. **A fix for one case must not change the others.** "Make it taller" means that row, not every row.
   State the scope of each change, and check the scope as well as the fix.
5. **Free features that build data are an investment.** A feature that is useful today and quietly
   builds something valuable (prices from receipts) is worth more than a feature that is only useful.

## 2. Design

6. **Separate content from chrome.** Content can be expressive (emoji, illustrations). Interface marks
   (buttons, toggles, status) are drawn in the text colour so they never compete with the brand.
7. **Put every colour in a token.** One place for light, dark and each theme. A colour set directly on
   an element becomes a bug in the next theme.
8. **Ship every asset with the app.** Fonts and icons are self-hosted, so an offline app is actually
   offline, and no third party sees your users.
9. **Measure layout in the state you are going to use.** A grid stretches its children, so heights read
   while stretched are not natural heights. Switch the stretch off to measure, then apply the result.

## 3. Data and state

10. **Anything that rebuilds an object from a fixed shape drops new fields.** List those places, and
    treat "add a field" as "add it to every normaliser". *This silently lost data twice.*
11. **Lists that are duplicated on purpose need a written warning beside both copies.** A preference
    left out of one copy was wiped by an unrelated action, and this happened twice.
12. **Matching text against short stems will misfire** ("toilet" contains "oil"). Put specific phrases
    first, broad stems last, and keep a test that pins the common cases.
13. **Start-up is a race.** Events such as a location fix or a sync can arrive before the app is ready.
    Hold them until start-up has finished, and do not drop them.

## 4. Security

14. **Secrets live only on the server.** Keep them out of the client, out of logs, out of responses and
    out of URLs. Code that fetches a user-supplied URL re-checks every redirect.
15. **Do not log what users send you.** A photo or a receipt is private, so log the reason for a failure
    and not the content.

## 5. Third parties

16. **Assume what you read about a third-party service is wrong until it is tested.** Free tiers, URL
    formats and model names change, and two such claims were wrong in a single month. Keep them in
    configuration, give each failure a named error code and have a fallback, so being wrong is cheap.
17. **The platform has rules that its documentation does not mention.** For example, iOS file inputs
    must be in the DOM, and portrait-only PWAs behave differently once installed. Test on the real
    device class.

## 6. Testing

18. **Make sure a check can fail.** A syntax check passed every file for weeks because it was checking
    nothing. Plant a deliberate error and confirm it is caught, every time the check runs.
19. **Keep tests in the repository.** Every suite written in a temporary folder was lost.
20. **Each check says what it protects.** When a later version changes the behaviour, rewrite the check
    in place with a note, and do not delete it or leave it failing.
21. **Flaky tests are usually real races.** A notice that appeared "sometimes" turned out to be a
    migration that reloaded the page on a fresh profile. Find the cause before adding retries.
22. **Run the full set of checks once, at the end of a batch.** While building, run the new checks only.
    Before shipping, run all of them plus a screenshot of every screen you touched.

## 7. Process

23. **Batch the requests and ship one version per batch:** one version number, one changelog row, one
    review.
24. **Split planning from the mechanical edits, and keep verification with the planner.** The editor's
    "things I noticed" notes caught bugs in the planner's own instructions more than once, so read them.
25. **Write the rules down in the repo, where the next session will read them** (`CLAUDE.md`). Memory
    outside the repo does not survive.
26. **Restart the working branch from main after every merge.** Skipping this once produced a conflict
    in the next pull request.

## 8. Architecture, from the first day

*Added 15 October 2026, after the owner pointed out that none of this was raised until they asked for an
architecture review at v2.38 — over two hundred releases in.*

27. **Raise the architecture questions on day one, without being asked.** Ask who can open the data
    (sign-in), how it grows (one record or many), where the app must run (web only, or the app stores),
    and what abuse would cost. Write the answers down before the first feature. *Market List shipped
    for months on three shortcuts that each suited one household: the share link as the only key, the
    whole list as one database record, and AI functions open to anyone. Each was reasonable on its own,
    and each now needs a migration. The owner learned all three at once, at v2.38.*
28. **Every shortcut is debt, so say it out loud when it is taken.** Say what is good enough for now,
    what would make it not good enough (strangers, more people, a store listing, a bill), and what fixing
    it costs. Put it on the open list the owner already reads (the report's "Do later"), not in a commit
    message. A trade-off nobody was told about is not a decision anyone made.
29. **Build for the strictest place the app might go.** If it might reach the App Store or Google
    Play, keep the phone's features (camera, location, storage) behind one layer and the texts in a
    translation table from the first version. Both are cheap at the start and expensive to retrofit.
30. **A limit counted on the phone is not a limit.** Anything that protects a bill or other people's
    data (daily caps, the number of people on a list) has to be enforced by the server or the database
    rules. The phone can only make it polite.

## 9. Switching protection on (October 2026, v2.49–v2.54)

31. **A security rule you cannot run is a guess.** The v2.53 daily-count rule used a function the rules
    language may not have, so production refused every count — it failed open, so nobody noticed but the
    log. Rules cannot be run in an emulator from where this app is built, so: keep a new rule as small as
    possible, make the server log *Firestore's own reason* when a write is refused (v2.54), and check the
    first real write in the console before calling it done.
32. **Protection that loads late protects nothing at first.** App Check was started alongside the database,
    so every launch's first requests went out without its proof (15% "outdated" in the console). Anything
    that vouches for the app must be in place before the first request it covers — and the console's
    numbers are the test, not the code.
33. **Watch before you enforce.** Every protection here went on in "log" mode first (sign-in on the AI
    functions, App Check in the console and on the server), and was switched to "block" only once the logs
    or the console showed the household's own phones passing. Enforcing first would have locked the
    household out twice.
34. **A key's power matters more than which service holds it.** The daily count could live in Firestore or
    in Upstash; what decided it was the key the server would need. Writing as the calling phone (its own
    sign-in, under rules that only allow +1) needs no new key at all — prefer that to any admin key.
35. **One release at a time, even when several are ready.** Pushing the next version onto a pull request
    that is still being checked mixes two releases and restarts the checks. Keep it as a local commit and
    put it on top of `main` once the first one merges (`git rebase --onto origin/main <old head>`).
36. **A slow check is not always a slow app.** A test group that took 18 minutes instead of 7 spent the
    difference downloading system packages before any test ran. Read where the time went before "fixing"
    the code.

## 10. Bugs fixed in v2.71–v2.77, and the guard for each (October 2026)

*Added 25 October 2026 at the owner's request: every fix of something broken ends with a lesson here — what went wrong,
the rule, and the guard (a test, a check or a habit) that stops it happening again. Bugs only: a change of layout or look
the household asked for is not a lesson.*

37. **A first launch can reload before the app is ready, so anything "fresh install" must survive one reload.** The settings
    copy in the account was never applied on a new phone: the slot migration reloads the page once at first launch, and the
    "this phone is fresh" flag was computed again after the reload, when it was no longer true (v2.71). *Guard:* keep such a
    flag in sessionStorage for the session, and test the fresh-phone path with a profile that has nothing stored at all.
38. **Never put a statement at the end of a line that ends in a `//` comment.** `n++` slid into a trailing comment, so the
    receipt toast said "Saved 0 prices" for weeks (fixed v2.72). *Guard:* a toast or count that reports work done gets a test
    that checks its number, not just that it appears.
39. **A guard tied to a clock fails on a slower machine; tie it to the event itself.** "Ignore a tap on the cart within 700 ms
    of a tick" swallowed a deliberate tap in an older test, and 400 ms still did on GitHub's slower runners (v2.72). The list
    only moves while the cart slides in, so the guard follows that animation. *Guard:* when a fix contains a number of
    milliseconds, ask what event the number stands for, and use the event.
40. **A menu or sheet that grows needs to scroll.** Adding a Store row pushed "Report a problem" below the screen, unreachable
    (v2.72). *Guard:* every panel with a fixed position gets `max-height` + `overflow-y:auto` when it is built, and a suite that
    adds rows to one taps its last item.
41. **A layout rule that sets `display` overrides the element's own hidden state.** The Choices grid (`display:grid`) made the
    note's suggestions, hidden until focus, show all the time (v2.74). *Guard:* layout rules name the containers they mean
    (`:not(.ednotechips)`), and a suite checks that something meant to be hidden stays hidden with the new setting on.
42. **Moving data into new records also moves deletion.** Once prices and spending lived as records, "Forget every price" and
    "Empty this list" only cleared one phone; the next sync brought everything back (caught in review, v2.75). Deletes need a
    record of their own — a tombstone, or a "cleared at" time every phone honours. *Guard:* when data changes shape, list every
    action that removes it (forget, empty, restore, undo) and test each across two phones.
43. **A new field must never reach the database before the rules that allow it.** Writing `clr` on every save would have made
    the live rules refuse every list save until the owner published new ones (caught before release, v2.75). *Guard:* a new field
    is written only once it is needed (`clr` only after a clear), and the release waits for the owner to publish the rules.
44. **A test's "newer version" must be newer than the app.** Two suites used v4 as "a list from a newer app"; when v2.75 made 4
    the app's own version they failed (v2.75). *Guard:* such tests use `LIST_V + 1`, not a literal.
45. **Re-rendering a sheet replays its entrance and resets its scroll.** Every pick in Edit item rebuilt the sheet, which slid
    in again, jumped to the top and shrank when a list closed — "the sheet jumps up and down" (fixed v2.77). *Guard:* render keeps
    an open sheet still (no animation, same scroll, never shorter while open), and a suite checks the sheet's top edge before and
    after a pick.
46. **A fixed-height box must budget every line it holds, and its text must not shrink.** At 3 lines, a tile with a two-line
    note and an amount squashed its name below one line, so "Milk" was cut through the middle (caught before release, v2.78).
    The clamps had counted the amount but not the note's own lines, and flex shrank the name to make room. *Guard:* the name
    never shrinks (`flex-shrink:0`), the note is clamped too, and the suite checks that every name shows a whole number of lines
    and nothing leaves its tile, at 3, 4 and 8 lines and square.
47. **A fix that holds something still must say when to let go.** v2.77 stopped Edit item jumping by never letting the sheet
    get shorter while it was open — so after every list was closed it stayed tall, and with the keyboard up it was mostly
    empty space (fixed v2.79). The floor was meant for picks inside an open list, not for closing one. *Guard:* the floor is
    tied to the set of open lists and resets when it changes, and the suite checks that closing the last list brings the
    sheet back to its closed height. When a fix freezes a size, a position or a scroll, write down the event that releases it.
48. **The tests run Chromium; the household runs Safari.** v2.78's square tiles were one column wide in every test and every
    size on the iPhone: iOS Safari does not stretch a box with an aspect ratio across its grid column (the spec's default acts
    as "start" for it), so each square took its own text's width, while Chromium stretched them anyway (fixed v2.80).
    *Guard:* say the size you mean (`width:100%; justify-self:stretch`) instead of relying on a default the engines disagree
    on, and when a phone screenshot disagrees with the tests, make the test play the phone's rule (v280.js injects Safari's
    `justify-self:start` and checks the tiles still fill their columns). There is no WebKit in this container.
49. **Fix the pattern, not the one place it showed.** v2.80 fixed square tiles in Safari (lesson 48) but not the Settings
    preview's own square mini tiles, which collapsed to 13px on the iPhone; and v2.79 added two buttons to the ⋯ menu's Height
    row, which does not wrap, so its last button ran off the edge (lesson 40's "a growing panel" again, one level down). The
    same release also learned that iOS draws some arrow characters as emoji (↕ became a blue box), which is why the project
    rule says interface marks are drawn SVGs, not characters (fixed v2.82). *Guard:* when a fix names a rule ("an
    aspect-ratio box in a grid", "a row of buttons"), grep for every place that rule applies before shipping; the v2.82 suite
    plays Safari on the preview, checks every menu button sits inside the menu, and fails on an arrow character in a button.
50. **A highlight drawn outside a box is cut by any ancestor that hides overflow.** v2.80 outlined the open Edit item row
    with an outer `box-shadow`, but the row's value sits inside `.editsec-v`, which has `overflow:hidden` for its ellipsis: the
    ring was clipped and, at 1px, barely visible on the phone (fixed v2.83). *Guard:* draw rings inside the box (`inset`
    shadow or the border itself), never outside; the v2.83 suite checks the ring is inset and the accent. Before adding an outer
    effect, look up the element's ancestors for `overflow:hidden`.
51. **Chromium keeps your place when a page is rebuilt; iOS Safari does not.** Every Settings control redraws the whole page,
    and the household saw it "scroll back" after each + or − on the iPhone; in every test the page stayed put, because
    Chromium's scroll anchoring silently corrected it (fixed v2.84). *Guard:* a tapped Settings control is put back where it
    was on screen after the redraw (`placeBefore`/`placeAfter`), and tests of anything that redraws under the finger turn
    scroll anchoring off (`overflow-anchor:none`) to play Safari — the same habit as lesson 48: make the test play the phone.
52. **Loosening a shared rule to fix one case changes every case.** To show "Around choices" in full, v2.84 let every number
    cell's name break anywhere at a fixed 52px — and "Transparency" broke mid-word ("Transpar / ency"); caught in a later
    screenshot before release. *Guard:* a fix to a shared style is checked against every element it styles, not the one
    reported: the v2.84 suite now walks every visible number-cell name and fails on a break inside a word or a cut-off name.
53. **Each option was tested alone; nobody checked the options against each other.** v2.85's suite checked that every disc
    and pill went where it was told, but not what was already there: a unit pill on a side landed on the name (43×20 px), a
    disc top-left on the urgent marks, a disc bottom-left on the note, and the margins were 10/6/6+4 px, so the words sat
    off centre (measured for the tile-rules canvas, fixed v2.86). *Guard:* a layout with places has rules (one margin, one
    owner per place, the words make room), and the v2.86 suite lays out every combination still offered (layouts × heights ×
    places × border/inside) and fails on any overlap between two parts of a tile, anything nearer the edge than the margin,
    or a name that is not whole lines. A new place or option joins that loop.
54. **A measuring copy must be styled like the real thing.** syncTileH measures a fixed height on a copy of a tile inside a
    hidden `.tileprobe`, not inside `.pills`; v2.86's new margins were written for `.pills > .pill`, so the copy measured
    with the old 10 px padding and no badge row, and every fixed-height tile came out about 30 px too short (caught by the
    v2.86 suite before release). *Guard:* rules that change a tile's size name `:is(.pills, .tileprobe) > .pill`; when a fix
    changes how big something is, check what measures it.
55. **A cap tested on short text cuts long text.** v2.86 kept every corner badge to half its row so two corners could never
    meet, and the suite's amounts were all short; on the household's phone "10 × 0.5kg" in a corner lost both ends ("0 × 0.5k"),
    because the pill centres its text and the cap hid what spilled (fixed v2.87: a corner one pill owns its whole row). The
    overlap check could not see it — a clipped badge overlaps nothing. *Guard:* the v2.87 suite seeds long amounts ("10 × 0.5kg",
    "6 × 12 pack", "2 × 1 bunch") and fails when any badge or amount line is narrower than its own text (`scrollWidth >
    clientWidth`), and when a tile with a count or a unit shows less than both, in every style, height and width it offers.
    Whenever a size is capped, test the longest real value, not a typical one.
56. **A size given in % is a fraction of a pixel; a measurement rounded to the nearest pixel can come out short.** Fill's
    drawing (40% of the tile's width) made tiles 121.6 px tall; `syncTileH` measured them with `offsetHeight`, which rounds to
    121, and set that as every tile's floor — so some rows were 122 and some 121 (v2.10's and v2.16's "one height" checks,
    caught by CI before release, v2.87). *Guard:* a floor or a fixed height is measured as `Math.ceil` of the true height
    (with the zoom's scale taken out), never `offsetHeight`; a new size in % or em runs the "one height per layout" suites.
57. **The test database never answered; the real one answers every write.** In the + sheet each keystroke in a note saves the
    item; on the phone Firestore echoes the write straight back, the remote redraw rebuilt the sheet under the field, the
    keyboard dropped and the typed letter came back as a tag (fixed v2.88). Edit item saves only on Save, so it was fine there,
    and every suite's stub swallowed writes without firing a listener, so no test could see it. *Guard:* a remote redraw never
    rebuilds a sheet while one of its fields has focus — it waits for the field to be left (`renderKeepingAdd`); and the v2.88
    suite types into the field against v2.58's fake database, which echoes every write as Firestore does. A suite of anything
    that saves while typing uses the echoing stub.
58. **"Grow when you need to" per tile makes neighbours differ.** v2.86 let a square tile grow only when it had a row of
    badges, so on the phone tiles with a count were taller than plain ones beside them, and a plain tile whose words did not
    fit let its note hang below it (fixed v2.88: every square tile takes the tallest tile's content height, or its width).
    *Guard:* a size that adapts is decided once for the whole view (syncTileH measures; one CSS variable), and the v2.88 suite
    checks every square tile is the same size with nothing outside it, at 3 and 4 across in every style.
59. **A cap that hides what spills is a cut you cannot see.** v2.87 kept the urgent/on-sale marks to half their badge row with
    `overflow:hidden`, sized for 3 across; at 4 across ★ + the tag was 32 px in a 31 px half, and the tag lost its edge — even
    on tiles where nothing else used that row (the household's screenshot, fixed v2.89). It is lesson 55 again, for the marks:
    the v2.87 "nothing is cut" check covered amounts, not the marks. *Guard:* the marks are capped only when something shares
    their row, and then shrink and wrap rather than clip; the v2.89 suite checks every mark's box (`scrollWidth`/`scrollHeight`)
    at 3–6 across in each style. A new badge or mark joins that check the day it is added.
60. **A merge that rebuilds an item field by field drops what it does not name.** The duplicates banner grouped items by
    name and category only, so two Yogurts with different notes were offered as one; and `mergeCluster` rebuilt the merged
    item without `note`, `where` or `tags`, so merging lost them (seen in a screenshot of v2.89, fixed v2.90). It is the
    "normalisers drop unknown fields" rule from CLAUDE.md, in a place that rule did not list. *Guard:* duplicates are grouped by
    name, category and note; the merged item names note, shop and flags; the v2.90 suite merges two identical items and checks
    all three survive. CLAUDE.md's list of field-by-field copies now includes `mergeCluster`.
61. **A view that shows less than the list shows makes two different things look like one.** The + sheet's result tiles
    showed name and count but never the note, so two Tofus on the list ("Semi-fried", "Soft") appeared as two identical tiles
    — the household thought Tofu was duplicated (fixed v2.90: results carry the list item's note, one tile per list item, one
    "+ another" per name). *Guard:* whatever tells two items apart on the list (name + note since v2.70) is shown wherever those
    items are offered; the v2.90 suite puts two same-name items in the + sheet and checks both notes show.
62. **Making two things easy to tell apart means checking when they become the same again.** v2.70 kept items of one name
    apart by their note, and v2.90 made "another one of the same" one tap — but an item added in the + sheet whose note was then
    typed to match an item already on the list stayed a separate item, so the household got two "Can sardine · Tomatoe" (and a
    plain one when the note was never typed) (fixed v2.92: when the sheet commits, an added item that matches name, category and
    note folds into the one already there). *Guard:* whenever an item's identity (name + category + note) can change after it
    is created, the place that commits it checks for a twin; the v2.92 suite types a note that matches an existing item and
    checks one item with the summed count is left.
63. **A failure message that hides its reason cannot be fixed from a report.** Seven different server codes (a retired model,
    an unreadable reply, an upstream error…) all read "Couldn't read that receipt.", and the server's own log keeps one hour, so
    "read receipt doesn't work" a day later could not be diagnosed (v2.92). *Guard:* every failed wait shows its reason code in a
    line the household can quote, and writes it to the screen trail that Report a problem sends; the v2.92 suite checks the
    code appears for a server failure and for a dropped connection.
64. **Text a screen writes for you is not text you typed.** Since v1.35 the + sheet's search bar mirrors the item open in its
    panel ("Hooks 2×, "). v2.65's panel Save left that mirror in the bar with the caret after it "so the next item can be
    typed" — and the return key then added it again, so a household adding Hooks ×2 got "Hooks" and "Hooks 2×", and a blue Door
    got a plain "Door" too (fixed v2.93). A note field blurring on Save also re-wrote the mirror after the panel had closed.
    *Guard:* leaving the panel (Save, Remove, the item gone, typing on) keeps only what was really typed (`leaveAddEdit`), the
    mirror is only re-written while its item is the one open, and the v2.93 suite adds Hooks ×2 and Door "Blue" through the
    panel's Save and the return key and checks one item each.
65. **A record keyed by what it contains must be retired under its old key when that changes.** A Regular's key is its name,
    category and note. v2.57's "Use the new categories" moved each Regular to its new category — a new key — without marking the
    old key gone, so once Regulars became records of their own (v2.75) the old record stayed on the server and came back as a
    second copy in a category the list no longer has: 79 of them under Others. None could be deleted: the tile carried the
    category it was SHOWN under ("others"), so Delete looked for a key that did not exist (fixed v2.96: the tile carries the stored
    category, the switch marks old keys gone, and a one-tap "Sort them" retires the leftovers). *Guard:* anything that changes a
    keyed field calls the matching forget (`baForget`) first; a tile's data attributes carry stored values, never display ones; the
    v2.96 suite deletes an old-category Regular from its tile and sorts a list with leftover copies.
66. **A redraw on a timer must not land under someone typing.** v2.88 stopped database echoes from rebuilding a sheet while a
    field had focus, but the message "Saved — also in Regulars" redrew the whole page when it went away 1.7 s later — and "+
    Another" puts the keyboard in the new item's note at exactly that moment, so the keyboard dropped and the letters typed went
    (the household's screenshots, fixed v2.97). A photo or a shared price arriving did the same. *Guard:* every redraw nobody
    asked for goes through `softRender()`, which waits for the field to be left; a message shown or hidden while someone types
    is added to and taken out of the page directly. The v2.97 suite types across the message's end and checks the same field
    keeps focus and every letter.
67. **Tightening who may read needs the unlock path tested end to end.** v2.99 lets only a list's people open it; a list with
    no access record is then refused, and the phone that creates the record must ask for the list again. Two paths did not:
    creating the record never re-subscribed, and when the record was created by the sign-in handler before the refusal came
    back, the "already one of its people" branch did not either — the list would have stayed locked until the next launch
    (found before release, by the executor's review and the suite). *Guard:* any rule that can refuse a read gets a suite whose
    fake database enforces that rule, and it checks the list ends open from every starting state (sign-in at launch, sign-in
    late, a new list) — `.claude/tests/v299.js`.
68. **"Latest" in the test machines' setup is a moving part.** The CI ran on `ubuntu-latest`; in November 2026 that became
    Ubuntu 26.04, where the pinned Playwright 1.56.1 has no browser to install, so every browser job failed in its first minute
    on a pull request that had not touched the tests (v2.99). *Guard:* the runner image is pinned (`ubuntu-24.04`) next to the
    pinned Playwright version; they move together, on purpose, in a pull request of their own.
69. **"Keep what has the focus" must mean a field being typed in, not whatever was tapped last.** v3.00's Edit item redraws
    its sheet in place and leaves the focused element alone, to keep the keyboard. In Chromium (and on a computer) a tapped
    button takes the focus, so the shop just ticked was "kept" exactly as it was — unticked — while the row's summary said it
    was chosen (caught by v2.35's suite in CI before release). On the iPhone a button does not take the focus, so the first
    suite, written to play the phone, passed. *Guard:* only an input or textarea being typed in (`typingNow()`) is kept; the
    v3.00 suite taps a flag with a real click, twice, and checks it changes each time. When a test plays the phone's rule, it
    also plays the computer's.
70. **Look for a thing under the name you stored it by.** A restock suggestion checked "is it already on the list?" with the
    category from the purchase history (one of the old nine), but stored the new item under the category the list shelves it
    in (`newCat`). On a list with the new categories the two differ, so accepting the same suggestion again added a second
    copy, and the + sheet showed the item as not on the list (found by the executor while unifying the add flow, fixed
    v3.01). The same release found a Regular's photo dropped when it was put back on the list from its own sheet — the
    "field by field" rule again, in a copy that read from the edit form instead of the stored Regular. *Guard:* "already on
    the list" is `itemTwin()` (name + note), never a comparison of categories from two different sets; the v3.01 suite checks
    both in the source. When a value is transformed on the way in, every lookup uses the transformed value or ignores it.

71. **A limit applied by cutting the list drops the newest thing without a word.** Cards were capped by `slice(0, CARD_MAX)` on
    save, so a card added beyond the limit through the swipe or the + dot — which did not check the limit — vanished after Save
    with no message (noticed by the executor while building v3.03's grid, fixed v3.04). *Guard:* a limit is checked where the
    thing is added and refused with a message (`cardRoom`), never enforced by trimming; the v3.04 suite saves a 21st card and
    checks the message and that the twenty are intact.

72. **A comparison that is asked for a setting the app ignores compares the default and still says "no difference".** The
    v3.06 style comparison asked for the count-and-unit style "disc" (the value is "sep"), and its "border" screens had tile
    gaps under the 13px a border place needs (`cuBorderOK`), so the app drew the default and inside places — the moved
    border rules were never compared, and zero differences proved nothing about them (found by the v3.09 suite, whose border
    check failed). *Guard:* a fixture uses values from the app's own list (`CU_KEYS`) and its preconditions (gaps for a border
    place), the suite of a refactor checks one screen of each kind really shows what it asks for (v309: a disc ON the border),
    and the comparison counts what it saw (115 border badges in v3.09's record). The same batch's CI found the other half of the
    lesson: the v3.07 live check pinned the exact line `@layer app, blocks;`, so the deliberate change failed it — before
    changing a line, grep for it in `.claude/tools/` as well as `.claude/tests/`, and check the shape, not the exact text.

73. **A measurement taken outside its context measures something else.** syncTileH measures copies of tiles in a hidden
    probe attached to the list container — outside the page block — so v2.98's per-block "pictures off" (a CSS rule on
    `.pblock.pb-noimg`) never reached the copies, and tiles kept the height of a picture they no longer showed (noticed while
    building v2.98, fixed v3.12). *Guard:* whatever changes a tile's natural height either reaches the probe (the copy has the
    pictures removed, `tileNoImg`) and is part of the memo key and the layout signature; the v3.12 suite compares a
    pictures-off block with Item icons off, at free and fixed heights, and fails on the unfixed app.

74. **Text escaped twice shows its escape.** Two Undo toasts built their text as `esc(name) + " deleted"`, and the toast is
    escaped again where it is drawn — so "Salt & pepper" read "Salt &amp; pepper" (noticed by the executor while building
    v3.17's undo, fixed there; the English-only text also missed its French). *Guard:* a message is built raw with `tf()` and
    escaped once, where it is drawn; the v3.17 suite deletes "Salt & pepper" and reads the toast.

75. **A fixed panel must reserve its own room.** The till panel ("Got the receipt?") is `position:fixed` under the header,
    but the list's top margin counted only the header and the cart, so the panel covered the list's first row. Taller tiles
    had started just below it by luck; v3.24's square tiles did not, and v232 could no longer tap the first tile (found by
    the executor while superseding the older suites, fixed in v3.24). *Guard:* `syncZoomHeight` adds the panel's height to
    the list's top margin; v232 taps a first-row tile with the panel showing.
76. **Measure what the stylesheet measures.** v3.24's corner decisions first took the tile's width from the zoomer less its
    padding, which counted the page's sides twice: every tile read 9px narrower than it was, and the marks were pushed down
    on tiles with room to spare (found by the v3.24 suite, fixed there). *Guard:* `tileWidthNow()` reads the `.pills` row
    itself — the element the stylesheet's `100cqw` is — and the v3.24 suite checks a tile with room has no band.
77. **A test that leans on the calendar fails on some days.** v299 put an old backup in slot w1 and expected to see it; the
    app writes this week's backup to slot (ISO week mod 4), so in every week ≡ 1 it replaced the test's backup and the check
    failed — one week in four, on a pull request that changed no app code (found 30 Nov 2026, week 49). *Guard:* a test
    that seeds something the app may also write picks a place the app cannot pick today (v299 now computes the week), or
    freezes the clock (cssdiff.js does); the start-up and name checks of the same PR were unaffected.
78. **Never position from a fixed element's rect right after the page shrank.** On an iPhone, a tap that shortened the page
    while it was scrolled down (folding "Add from your regulars", Save to Regulars) makes iOS clamp the scroll, and for that
    moment a `position:fixed` element's `getBoundingClientRect()` answers hundreds of px too low. `syncZoomHeight` read the
    header's rect there for the list's top margin, so the tiles started halfway down the screen and stayed (the household's
    screenshots, v3.26; Chromium never does this, so no suite saw it). *Guard:* the header's bottom comes from layout
    (`fixedBottom`: CSS top + height + the transform's shift), and v329 plants the iPhone's wrong reading and checks the list
    still starts under the header after both taps — on the old code it reproduces the screenshot (481px down).
79. **A rule that decides from the text has to know every size the text can take.** v3.24's tile is a fixed size and
    `tileFit()` decides its corners from the text alone — but nothing checked the height, so Text size at 120% cut the
    Wombok note off at the tile's edge and broke "Strawberr / y" (the household's screenshot, v3.26). And the first draw's
    width, taken before the list exists, ignored Text size altogether (the row is the screen ÷ the size, its sides inside
    it), so even a correct rule would have been fed a tile 20% too wide. *Guard:* `tileFit` now also fits the text (note to
    one line or none, a too-wide word set smaller, from Outfit's measured letter widths and the tile's borders), the
    fallback width divides by Text size, and v329 checks 100/120/130% — at 100% nothing changes where it fitted.
80. **A fix for iOS scrolling has to cover every page that redraws, not the one that was reported.** v2.84 kept a tapped
    Settings control in place because iOS Safari has no scroll anchoring; the Shop page's Regulars redraw the whole page the
    same way and were left out, so on the iPhone a tap there dropped the page to the top (the household, v3.31). And a
    Regular acts on the finger lifting, before any click, so remembering the click alone was too late. *Guard:* the
    Regulars anchor on their category label (placeSelector), the press is remembered as well as the click, the correction
    runs again on the next frame, and v332 turns Chromium's anchoring off and drops the page to the top during the redraw —
    on the old code that reproduces the jump.
81. **A shortcut on paste has to know what it is pasting.** Since v1.x a paste with two commas was taken as a ready-made
    list and added at once, unseen; the household pasted a message ("Can you get baguette  , feta cheeese, our fav cheese on
    your way back") and got three odd items and no chance to use Smart add. *Guard:* `looksLikeSentence` (js/parse.js —
    a request phrase, a question, a piece of more than five words) sends such text to Smart add on paste and on the blue
    tick, or leaves it in the box when Smart add is off; v332 pastes the household's own text, and a plain list still goes
    straight on.
82. **A suggestion list has to remember "no".** v3.31's Ideas left out what was already a Regular or on the list, but not
    what the household had removed from its Regulars — a removed Banana came straight back as an idea (found while planning
    v3.33). *Guard:* `ideasFor` also leaves out every name in `state.baTomb` (the removed Regulars' tombstones), and v333
    seeds a tombstone and checks the idea is gone.
83. **A suggestion that stands for a Regular has to carry the Regular's key, not just its name.** Since v2.68 a Regular's note
    is part of what it is (Yogurt "Greek" and Yogurt "Mango, pouch" are two Regulars), but the category "+" chips (v1.74)
    still showed only the name and added by name: the household saw five "Yogurt" chips they could not tell apart, and any
    of them added a bare Yogurt without its note, amount or shop. *Guard:* `catSuggest` shows a Regular's note and amount on
    its chip and marks it `data-catsug-reg`, and the tap goes through `addFromRegular(name, cat, note)`; v337 seeds two
    Yogurts, checks each chip's text, taps one and checks the item added carries its note.
84. **A word that names a kind of shop cannot tie a card to one shop.** `cardForStore` falls back to a word the card's and the
    shop's names share; "Market Place Fresh" and "Dandenong market" share "market", so that card showed at the market (the
    household's screenshot). *Guard:* `CARD_NAME_STOP` (js/cards.js) holds the words that name a kind of shop or place
    (market, fresh, plaza, supermarket, grocer, central…); v339 checks Market Place Fresh is not shown at Dandenong market.
85. **"Not here" has to be obeyed by the thing that shows, not only by the thing that asks.** v2.72's "No card at this shop"
    stored the shop in `ml_nocard`, and the asking panel honoured it — but `cardFor` did not, so a card matched by name
    still showed there. *Guard:* `cardFor` returns no card for a shop in `ml_nocard` (linking a card to the shop removes it
    from the list, as before); v339 picks "No card at this shop" and checks the Card button is gone.
86. **An app that is never closed never updates.** A home-screen app on an iPhone can stay alive in the background for months;
    the service worker can only change what the NEXT open loads, so the household's phone kept showing a months-old copy
    that could no longer read or save the list ("Your list is empty", "Saving…" for ever) until it was closed and opened
    again. *Guard:* the app asks for the page when it comes back after a minute in the background (and every 6 hours while
    open); a newer version reloads it at once when nothing is in hand, or shows "Update ready"; and a save that takes more
    than 15 s says "Not saved yet" instead of "Saving…". v339 serves a newer page and checks both the reload and the wait.
87. **Two shops can be closer together than a phone can tell — the app has to say so, not guess.** Since v1.28 saving a shop's
    spot wiped the saved spot of every other shop within 120 m (to stop auto-detect flip-flopping), and detection took one
    quick, rough reading; two stalls a few metres apart in one market could never both be found (the household). *Guard:*
    `bestFix` takes the phone's precise reading (best of a few, 8 s at most); a saved spot no longer wipes a neighbour's; when
    the two nearest shops differ by less than the reading's accuracy the app asks "Which shop are you at?" (remembered for
    3 h, and it teaches that shop's spot) and never finishes a cart on that guess. v340 covers the question, the memory,
    the learning, the kept neighbour and the unfinished cart.
88. **On an iPhone, one anchored redraw is not enough.** v3.32 kept a tapped Regular's category in place for the render the tap
    caused, but more redraws follow it — the save coming back, Edit item opening and closing (a field in the sheet can scroll
    the page under it), the keyboard going away — and an iPhone has no scroll anchoring to absorb any of them, so the page
    still jumped up (the household). *Guard:* a press in Regulars holds that category's place on screen (`_regHold`): every
    render for 2 s after it, and for as long as Edit item is open, puts it back (now, next frame, 300 ms later); scrolling by
    hand ends the hold. v341 turns Chromium's anchoring off and throws the page to the top after a tap and during an edit.
89. **A hold that only redraws keep alive dies during a quiet wait.** v3.41's Regulars hold was extended under Edit item only
    when something redrew the page; typing a name or a note redraws nothing, so an edit longer than 2 s closed onto an expired
    hold and the page stayed at the top where the phone had thrown it (the household). *Guard:* the hold remembers the sheet
    was open and starts its 2 s when the sheet closes, whatever closed it; the keyboard going away (the visible area growing)
    puts the page back too. v342 stays in Edit item for 3 s, throws the page up during and after, and checks Save and a tap
    outside both come back to the same place.
90. **A message drawn by the page is drawn again with every redraw — and so is its entrance.** The toast lives in the page's
    markup, so every render rebuilt it and replayed its slide-in animation; taking Regulars off one after another made the
    "taken off the list — Undo" message bob up and down (the household). *Guard:* `toastSteady()` (after every render) turns
    the animation off for a message already on screen, and its position (`--toasttop`) is set once per message. v343 redraws
    the page under a message and checks it neither slides nor moves. (The household also found that Undo not useful, and it
    jumped the page — taking a Regular off the list has no message now.)
91. **Data kept in one place, on one phone, has no way back.** The household's membership cards vanished while the rest of the
    phone's settings stayed; no code path that deletes them was found, and since v2.34 the cards were deliberately kept only
    in `ml_cards` — no copy anywhere, so nothing could bring them back. *Guard:* every change to the cards also writes a copy
    to the phone's IndexedDB (`ml-cards` › `copy`), and a start-up that finds `ml_cards` empty while the copy has cards puts
    them back and says so; Settings › Your data saves a copy as a file and brings cards back from one. v343 empties
    `ml_cards`, reloads and checks they come back — and that cards deleted on purpose stay deleted.
92. **A fix for one list is not a fix for the other.** v3.41–3.42 held the page in place after an edit in Regulars, but the
    shopping list's own tiles had no hold: long-pressing an item, editing it and saving still left the page wherever the
    phone had thrown it — usually the top (the household). *Guard:* a long press on a shopping-list tile starts the same hold
    (`regHoldStart(sel, alt)`) on that tile, with its neighbour as a fallback when the item is deleted, so the page comes back
    to where it was. v345 edits for 3 s with the page thrown up during and after, then checks Save and Delete.
93. **A shared default must not overwrite a personal choice.** v3.44's default style was put on every phone that had not
    picked a style — including phones whose person had set their own colours by hand, so the owner's next change of the
    default wiped them (the household: "I still want each user's look to be kept for each user"). *Guard:* a phone remembers
    a fingerprint of the look it last took from a style (`ml_mystyle.h`); a look changed since is the person's own, shown as
    "Your own", and a new default or style version is marked seen, never put on, until they pick a style again. v346 changes
    the theme by hand, sends a new default and checks the phone keeps its look.
94. **Two mechanisms that both put a look on must not both run.** v1.63's start slot put slot 1 back on at every cold start of
    every phone (the one-time slot migration had set it on all of them), so a style picked since v3.44 lasted only until the app
    was next opened from cold — and, since v3.46, the start slot's look then counted as "your own", so the default stopped
    arriving too. Nobody saw it because the suites seed past the migration. *Guard:* v3.47 removes the start slot (nothing puts a
    look on at boot; the slots became styles kept on this phone) and v347 seeds a phone with a start slot set and checks a cold
    start leaves its look as it was.
95. **A new listener redraws only when what it brings changed, and never under a field being typed in.** v3.47's styles listener
    (records, `includeMetadataChanges`) called a redraw on every snapshot — metadata-only ones and echoes included — so in Edit
    item the note field was replaced while being typed in and "+ Another" lost its focus (caught by v290 before release, which
    runs on the split fake database). *Guard:* the listener compares the records with the last ones it drew and returns when
    they are the same, and uses `softRender()` while `typingNow()`; v347 types in Edit item while a style arrives.
96. **What the household thinks of as theirs must not belong to one list.** Styles (v3.44–v3.51) lived in each list's record, so
    the household's styles, saved while on the Sandbox list, were simply not there on Groceries — "all my styles have
    disappeared" in v3.51, though nothing was deleted. *Rule:* before keeping a new kind of thing in a list, ask whose it is: the
    list's people (items, Regulars) or the person and their app (looks, styles). *Guard:* v3.52 keeps one library of styles per
    phone (`ml_stylelib`, js/stylesync.js) and copies it into every list it opens, deletions as tombstones; v352 opens a list with
    no styles of its own and finds another list's, then deletes and changes the default on one list and checks the other.
97. **A button that adds to the list must know what it already added.** "Add this week to the list" (v2.01) built the same
    review every time, and Smart add's Add puts a count onto the line already on the list, so a second tap turned 2 onions into
    4 (found reading the code for the tab proposals, Dec 2026). *Rule:* an action that can be repeated remembers what it did,
    and a repeat offers only the difference. *Guard:* v3.53 keeps `plan.sent` per week (planNoteSent, inside Smart add's undo
    step); v353 taps the button twice, then raises the servings, and reads the amounts on the list. v353 also found that the
    Plan page drew the Undo message but never wired its button (`wirePlanTab`), so Undo there did nothing; it is wired now.
98. **A tick must keep the page where it was.** Every tick redraws the Shop page, and an iPhone keeps no scroll place across
    a redraw; Regulars and Edit item had been given a hold (v3.41, v3.45) but a plain tick on a list tile never was, so the list
    jumped to the top mid-shop. *Rule:* anything that redraws the page under the person's finger anchors something on screen
    (the neighbour of what left). *Guard:* v3.58 `tickHold()` holds the next tile (or the first list tile under the bars when
    ticking out of the cart); v358 ticks mid-list after scrolling and measures the neighbour.
99. **A positioning class can lose to a later state rule.** `.tilefly` (position:fixed) lost to `.pill:has(.paisle)`
    (position:relative, v2.34), so a tile with an aisle number flew from the end of the page, out of sight, and fly-to-cart
    looked gone. *Rule:* an element moved by script sets the position it depends on itself. *Guard:* v3.58 sets
    `clone.style.position = "fixed"`; v358 reads the flying copy's position.
100. **When an outside service changes its answer, "nothing there" and "nothing sent" look the same.** TikTok took the caption out of
    its oEmbed reply in October 2026. The reader took the missing `title` for an empty caption and answered "that TikTok's description
    doesn't list the ingredients", for every TikTok, for two months; the log said "caption too short", and in December that line was
    read as proof that the captions were short. O's link had the whole recipe in its caption. *Rule:* a field that is missing is not a
    field that is empty: name them apart in the log and to the person, and before blaming the content, open one real example and
    compare. *Guard:* v3.66 reads the video page first and logs each source's own reason ("oembed without a caption"); api-recipe.js
    feeds it the reply TikTok sends today.
101. **Taking the database by force means two windows can both hold it.** Since v2.59 the app opens Firestore's offline copy with
    `forceOwnership`, on the belief that a second window would do without it. It does not: both own it. The second window sends the
    first one's waiting change; when the first hears it was saved, the record is gone, Firestore raises "INTERNAL ASSERTION FAILED"
    and its client refuses every read and write until the app is reopened (two reports from an iPhone's Shop page, 24 December
    2026; the same two errors came back when two windows were run by hand on SDK 10.12.2 with a fake server. The phone's own cause
    is inferred: other faults in the SDK end in the same message). *Rule:* one window at a time owns the offline copy, and a
    client that has stopped is replaced, never waited for. *Guard:* v3.73 `winCheck()` and `dbRecover()` in app.js; the crash
    report carries six stack lines for this error, enough to name the cause next time; v373 stops the stub's client, plans a meal
    on it, and opens two windows.
102. **A control that reloads the app loses everything kept only in memory.** v3.72 kept the open Settings page in a variable. A style is put
    on by reloading, so picking one on Look came back to the first screen (the household, the same day). v372 opened every page and
    pressed switches, never a control that reloads. *Rule:* before keeping "where the person is" in memory, list what reloads the app
    (`location.reload`), and try one of each kind. *Guard:* v3.74 `reloadHere()` is the only way the app reloads itself; it writes the
    page, the open folds and the scroll place down and the next start puts them back. v374 puts styles on, takes an update and compares.
103. **A width check that looks only at the screen's edge, on only some pages, passes what the person sees cut.** v3.72's cards gave every
    control a fixed width, and the slider picker in Advanced look ran 38px past its card. v372 looked at the everyday pages only, and
    only for things past the screen. *Rule:* a change to a shared row style is looked at on every page that has such rows, against the
    card and not the screen. *Guard:* `.claude/tests/_wide.js` walks every page of Settings and every part of Advanced look, at 360 and
    390px, in French and with text at 130%.
104. **Two readings of the screen taken together can belong to two different screens.** The "+" on Shop was given a height worked out as the
    window's height less the bottom bar's place. While the keyboard, the app switcher or a turn of the phone changes the screen, an iPhone
    has already changed one and not the other; the difference became the height, and stayed. v2.32 and v2.59 found it out of place
    and put it back, by measuring the same way, sometimes wrongly again. The phone's Screen log gave it away: 510px is 12 and the difference
    between its two view heights, 879 and 381. *Rule:* what can be tied together in the stylesheet is never placed from a measurement; a
    number that must be read comes from layout (offsetHeight, the CSS value), not from where something is on the screen (lesson from v3.29,
    for the header). *Guard:* the "+", the Plan page's button and your own tiles stand on the bar in app.css (`--navh`); v374b feeds the app the
    log's numbers, and v3.73 fails it with exactly 510, 96 and 59px. The cause on the phone is inferred from the log until its Screen log stays empty.
105. **A number the browser draws, and a width chosen for a short word, are not there for every phone and every recipe.** While a method was
    edited its steps had no numbers on O's iPhone: the list drew them, and each step held only a field, with no line of text for the number
    to stand beside (the cause is inferred: the same page showed them in the test browser). And an amount had 82px, enough for "500 g" and not
    for "390-420ml". *Rule:* what the reader needs is an element of the page, or drawn by our own rule in a place we set, never left to the
    list's own marker; a box that holds a recipe's words is measured with the longest that recipes have, on 390 and 320px. *Guard:* v380
    checks each number's place beside its field, "390-420ml" at both widths, and that reading and Edit put every word at the same place.
106. **A rule outside the layers beats every rule inside them, however exact.** `.ppingx` (the × on a row) stood at the end of app.css, outside
    `@layer app`, so v3.70's 44px for it in Edit never applied and the × stayed 36px, 14px from its place; nobody saw it, because the test
    for it only looked for the button. *Rule:* a base style goes in the layer of the things it dresses; a new size is checked by its measured
    size, not by the rule being there. *Guard:* v380 measures each × (44px, one line, inside the page) and where the amount beside it ends.
107. **A page that is placed from its foot moves its words with everything that changes under it.** While a recipe was edited, the full-screen
    page was placed as the small sheets are: from the keyboard up, 24px short of the screen. The words went down 24px as the keyboard came and
    45px up and down with its suggestion bar; and each letter in a long step folded the field to two lines to measure it, which shortened the page
    and moved it by up to 252px. v370 only checked that Save was above the keyboard. *Rule:* what fills the screen is held where its words hang
    from, the top; measuring puts the scroll place back; and a check for the keyboard follows one word through its coming, changing and
    going, in both ways it comes (laid over the page, or making the window shorter). *Guard:* v382 does that; v3.80 fails 11 of its checks.
108. **"We did not get it" and "it is not there" are two messages.** Eight Instagram posts in a row (26 December 2026) came back without their
    caption, and the app told O that the caption "doesn't list the ingredients"; it did. The reader knew only "too short", for a caption that was
    missing as for one that said "So good". A read that came through with an empty recipe was logged nowhere, so an empty log was taken for
    success; and a photo search that failed was replaced by plain results without a word (the household saw pictures on Google's results only).
    Lesson 100 again, one step on. *Rule:* what a source withheld and what it said are told apart where they are read, all the way to the message;
    a fallback that hides a failure logs it; every way a read can end leaves a line. *Guard:* api-recipe.js feeds the reader a post with no words,
    with the site's own name, and with a short caption; api-recipe-search.js refuses `site:` and expects photos and a logged reason; v382b reads
    the messages, in French too. That Serper refuses `site:` is a guess until the log says so.
109. **A line that a browser ignores is a change waiting for its next version.** index.html asked for `interactive-widget=resizes-content`, which
    iPhones ignored until Safari 27.3 (WebKit bug 259770). Then the window really shrank for the keyboard, and could stay short after it: the
    household's picture shows the bar and the wallpaper ending where the keyboard was. Our own check (barCheck) measured from the window's foot, so it
    saw a bar in its place. *Rule:* ask only for what the app is built for (here: the keyboard lies over the page and visualViewport says how much shows);
    a check that something is in place needs a measure that the fault itself cannot move. *Guard:* v383 shortens an iPhone's window with nobody typing and
    looks for the bar at the full screen's foot. That O's phone obeys the line is inferred from their picture of Edit (no 24px gap at its top).
110. **A setting that works in the code can still do nothing for the person.** Transparency said 100% for a solid bar and stopped there, so its + was dead,
    and its first step down made a glass bar more solid; Down ended 4px above the edge; Darker and Lighter were stored and never read on ten rows.
    *Rule:* a new look setting is pressed once each way from where it starts, and the screen compared before and after. *Guard:* v383 for these; a
    one-off run tried every look setting on 13 screens (December 2026): Corner, Gap and Choices for Add items, My card and Other sliders change nothing.
111. **A key that is only a spare has never been tried.** The recording test went out on `GROQ_API_KEY`, which no feature had used since Gemini took over; O's
    three recordings each met a 403, and "upstream" was all that the phone and the log said. *Rule:* build on the key that production uses every day, or
    try the spare first; and a refusal is named by its kind (key, refused, quota), so one try is enough to know. *Guard:* `api-voice.js`.
112. **A first answer from the phone's own copy is not the answer.** People was read once, and took the first snapshot; with an offline copy on the phone
    that is always the old one, and the read stopped before the server's came. So nobody who joined after the first look was ever shown, and they
    could not be removed. A phone that had been taken off read "you are on it" from its copy, asked for the list, was refused, and began again, for
    ever. *Rule:* what decides who may do what waits for `fromCache` to be false; the old copy may be shown meanwhile, never acted on. A key that is
    handed out is read at the server in the same step that makes it (`tx`). *Guard:* v391 gives the phone an old copy first, in both cases.
113. **"Same as what I last wrote" is not "same as what is there".** The list record was skipped when it equalled this phone's last write. Someone else's
    change in between, put back by this phone (a name taken off), was therefore never sent, silently. *Rule:* a "nothing changed" shortcut compares
    with the server's last copy, or is dropped when that copy moves. *Guard:* v391 (Remove takes the name off).
114. **On an iPhone a link, Safari and the Home Screen app are three places.** A link opens Safari; the app has its own storage and sign-in; what it
    starts with is the address Safari showed. We took the key out of that address, so joining in Safari and then adding the app locked people out as
    soon as the list was a month old, and someone whose lists were in the app had no way to use a link at all. *Rule:* follow each invite to the
    place the person will really use the app from. *Guard:* v391 part D; that iOS uses the shown address is from v2.56's findings, not tried again.
115. **A row whose parts can grow needs one part that gives way.** The top bar held the name, a count placed over the middle, a message about saving, and the
    ⋯, and grew a second row for the shop, the card and the receipt. A long list name ran under the count, and a script moved the count aside after each draw,
    sometimes under the ⋯. *Rule:* in a one-line bar every part has its own room in the layout and only the name may shrink; nothing is placed on top and
    moved later. *Guard:* v393 measures every gap in the row at 320 to 428 px, with a long name, at a shop, with a cart, and offline.
116. **A rule written twice drifts.** A recipe's page had its own short version of how an ingredient gets its category, with a note saying that it was the same as
    Add to list's. Add to list learned to go by the name (v2.33); the page did not, so the household saw ten ingredients under Others that Add to list
    had under Meat, Vegetables and Pantry. *Rule:* one function decides, and every place that shows or stores the answer calls it; a comment that says "the
    same as" is where to look for the second copy. *Guard:* v397 compares the two groupings, heading by heading, on both kinds of list.
117. **A string that a rule cannot read passes through every rule.** An amount was one string, and "750 g (1 lb 10 oz)" did not match the pattern that converts, so it was
    shown as it came whatever the setting; the pattern that scales matched its start and changed only that, so twice the servings said "1500 g (1 lb 10 oz)". "1/2 cup"
    twice said "2 /2 cup" for as long as recipes have scaled: the pattern took the 1 for the amount. And a photo's own picture was dropped because the line that keeps one asked for a link.
    *Rule:* a value with a grammar is read by one function (`readAmt`), what has two readings is settled where it comes in (`pickAmt`), and a list of the forms real books
    print is the test. *Guard:* v398 has that list, for showing, scaling and adding up, and reads which way up a picture ended from its corners.
118. **A copy of a picture has to be placed the way the original is.** The foot of the page fades into a copy of the wallpaper laid over the one behind. The same size
    and position were not enough: the original is fixed to the screen, the copy hung in a box that was, and Chromium 141 rounded the two differently, a fraction of a pixel
    apart. Giving the copy a layer of its own mended 141 and broke 158. *Rule:* what must match to the pixel is positioned by the same rule, not an equivalent one, and is
    checked in the browser CI uses, not only in the one at hand. *Guard:* v406 compares the two on four backgrounds (CI found this one before it was released).
119. **Two doors to the same list need one memory.** The week remembered what it had put on the shopping list (`plan.sent`), so a second tap brought only what was new; a single
    planned meal went on the list through another door that wrote nothing there, so the week then brought all of it again: 2 onions became 4, and the meal never got its tick.
    *Rule:* what records that something was done belongs to the thing done, not to the button; when a second way in is added, it writes the same record. *Guard:* v407 puts one
    meal on the list, then its week, and reads the list; the question before a second plan sits in one function (`planOnce`) that every way of planning goes through.
120. **"Could not read it" is not "there is none".** When the card pictures' store failed to open, every card read as having no picture; the next save wrote that down, and the next good
    start deleted the pictures as belonging to nothing: one failed open lost them all. A form opened before the pictures were read did the same to one card. *Rule:* a reader says
    apart "empty" and "not read"; a delete comes only from the person's own act, recorded as such (`nophoto`), never from something missing; what is found without its owner's mark
    is given back before it is thrown away, and a failed store is tried again. *Guard:* v411b closes the store, adds a card, opens it again and looks for every picture.
121. **A word list written for one use fails quietly in the next.** The aisle words were written for a weekly shop; recipes then asked them about bay leaves and puff pastry (93 of the
    library's 778 lines fell under Others) and about chicken stock (put with the meat). *Rule:* when a list answers for new material, run all of that material through it, look at what falls
    through and at what lands in the wrong place, and keep that run as a test. What a thing is stands in its last word ("strawberry jam"), not in its longest. *Guard:* v411d runs every
    library ingredient through the app's own function, on both sets of categories.
122. **A test database that answers later than the real one invents bugs, and one that shares too much hides them.** The first small database for two phones sent a phone its own older write back,
    which the real one never does, and it shared every test phone's list because they all have the same code. *Rule:* a stand-in applies a write at once on the phone that made it, holds back
    its echo, and shares only what the suite is about. *Guard:* `_open.js` `db`, used by v411o, v411p and v411q.
123. **A place typed by hand is checked against the map.** The app's own spot for Coles Vic Garden stood a kilometre from the shop, further than "you are here" reaches (250 m), so the shop was
    never found by itself there and nothing said why. *Rule:* a place built into the app is compared with the map that is in the app too. *Guard:* v412 stands at the map's spot and looks for the shop.
124. **An amount has one meaning per kind of line.** On a list, "450 g" and 3 are three packs of 450 g; in a recipe they are three potatoes that weigh 450 g together. The page a guest sees used the
    list's words for a recipe ("450 g × 3"). *Rule:* a recipe's weight is the whole of it, wherever it is written. *Guard:* v411p's shared recipe has a count and a weight.
125. **A button must not borrow its only picture from something a setting can hide.** The category buttons over the regulars took their drawing from the same function as the headings, so with Icons, Categories
    off every one of them was an empty coloured square, and so was the square in an item's sheet. *Rule:* where a mark is the button itself, or an item's only picture, ask for it in a way no setting
    empties (`catIconSure`), and give the button its name in words as well. *Guard:* v414 opens all five kinds of category buttons with those icons on and off.
126. **A setting that changes amounts says so wherever the amounts are.** How many you cook for (v4.14) changes what a recipe shows and what goes on the list; the worry was that it would be forgotten. *Rule:* the
    recipe's own number is never written over, every page with changed amounts names both numbers, and a meal on the plan keeps the number it was planned with. *Guard:* v414 A.
