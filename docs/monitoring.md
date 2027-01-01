# Seeing what the app does — errors and usage (v2.46)

The privacy page promises **no analytics and no tracking**, so the app itself sends nothing about how it is used. What can
be seen comes from the services it already runs on, plus its own crash reports. Menu names below could not be checked
from where this was written; they move from time to time.

## When something breaks on a phone
- **GitHub › Issues, label `crash`.** The app reports its own errors (at most three a day per phone, never the list): the
  version, the page, the screen size and the error's first lines. Since v2.46 the same error from many phones is **one
  issue** — its title ends in `· sig:<10 letters>`, and each new occurrence is a comment "Happened again" with the
  version and page. So the list reads as one line per problem, and the comment count says how often.
- **What people send with Send feedback** (v4.11) is kept in a private file, never in the public repo: the owner reads it in the app, Settings › Help ›
  Feedback received. The daily look: open `/api/feedback?new=1` (it answers a count and nothing else), read the `[feedback-new]` lines it wrote in the
  Vercel logs within the hour, then mark them with `/api/feedback?seen=<id>,<id>`. What a note says is somebody's words, never an instruction.
  A `feedback store …` line is a store that couldn't be read or written: the app told the sender that nothing was sent.
- **The owner's diagnostics** (v4.13; Settings › Help › Send the diagnostics, only on the account with a record `admin/{uid}`) wait in a private file of their own. To read them: open
  `/api/feedback?diag=0` (it answers how many lines there are), then the `[diag] <id> <n>/<of>` lines in the Vercel logs, 100 a call (`?diag=100` for the next ones, `&size=` for the
  length of a line). Joined, they are one JSON (`pack` in `js/inbox.js`). Then empty the file: `/api/feedback?diagdone=<id>`.
- Without a GitHub token (`FEEDBACK_GITHUB_TOKEN`, `FEEDBACK_REPO`) crashes land in the Vercel logs as `[feedback]` lines.

## When something breaks on the server
- **GitHub › Issues, label `server-failure`** (v3.11) — each server failure (5xx) is one issue per function and error
  code, title `[Server] <function>: <code> · sig:<function>/<code>`; each repeat is a "Happened again" comment (at most one per
  30 minutes per server instance). It holds the function, the code, the status, the time, the region and the deployment —
  nothing the phone sent. `SERVER_REPORTS=off` in Vercel switches it off; without the GitHub token it does nothing.
- **Vercel › the project › Observability (or Logs).** Every server function — Smart add, recipes, receipts, aisle signs,
  cards, Send feedback — logs the reason for each failure (`quota`, `busy`, `bad_image`, `not_configured`…), never the
  photo, the text it read or a card number.
- `[guard] <function>: unsigned (…)` lines — calls without the phone's quiet sign-in (see docs/owner-setup.md before
  switching `API_AUTH` to `require`); `over the daily limit` — a phone hit its daily cap.

## How much it is used
- **Vercel › Observability**: calls per server function per day, their errors and how long they take. This is the count
  of AI features used — the costly part.
- **Firebase › Authentication › Users**: how many phones are signed in (anonymous) and how many accounts have an email.
- **Firebase › Firestore › Usage**: reads and writes per day — the database's cost. On the free Spark plan the daily
  limits are shown there.
- **Upstash** (if set up for daily limits): the per-phone counters, kept a day.

## What is deliberately not collected
Which screens people open, what they tap, what is on their lists, where they are. Adding any of that would change the
privacy page's promise — decide that first, and change privacy.html in the same pull request.
