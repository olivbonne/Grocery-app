// api/feedback.js — Vercel Node serverless function (CommonJS). v2.13; v4.11: feedback is kept.
//
// "Send feedback" (until v3.73 "Report a problem"): a short note to the person who builds the app. v4.11 (O): it is kept in a private file of
// the project's own (lib/inbox.js), never in the public repo or its issues, for O to read in Settings › Help and for a daily look.
//
// Contract:  POST /api/feedback  { kind, text, diag }
//            kind  one of "feedback", "broken", "looks", "idea", "complaint", "crash"
//                  "feedback" is what the app sends since v3.74 (no kinds to pick); "broken", "looks", "idea" and
//                  "complaint" still come from phones on an older version.
//                  "crash" is sent by the app itself when it hits an error (v2.15) — version, page, the
//                  error's first line — never the list. A crash is not kept: a GitHub issue when configured, otherwise the log.
//            text  1–2000 characters after trimming
//            diag  optional { version, page, layout, icons, theme, screen, ua } — anything else is dropped
//            ->  { ok: true, via: "kept" | "github" | "log", ref? }   ("log": no store is connected; ref is the issue number)
//            { kind:"list" } -> { ok, items }, { kind:"drop", id } -> { ok, items }: only for an account with a record admin/{uid}
//            GET /api/feedback?new=1 -> { ok, new:<count> } and nothing else; the notes go to the private log as "[feedback-new]" lines
//            GET /api/feedback?seen=<id>,<id> -> { ok, marked:<count> }
//            v4.13: { kind:"diagnostics", data } -> { ok }: what the app learnt on the owner's own list, same account only; kept until it is read, 30 days at most
//            GET /api/feedback?diag=<from>&size=<characters> -> { ok, lines:<in all> }; the pieces go to the private log as "[diag] <id> <n>/<of>" lines
//            GET /api/feedback?diagdone=<id> -> { ok, emptied }
//            errors are { error, code }: too_big (413), method, bad_request, full (429: enough for today), not_kept (503), owner (403), unexpected.
//
// Env: BLOB_STORE_ID (lib/inbox.js); for crashes FEEDBACK_GITHUB_TOKEN and FEEDBACK_REPO ("owner/name"). All read per request. No key
// ever appears in a log line, a response or a URL. Request headers and the IP are never logged.

const { guard, cors } = require('../lib/guard.js');
const inbox = require('../lib/inbox.js');
const KINDS = ['feedback', 'broken', 'looks', 'idea', 'complaint', 'crash'];
const LABELS = { feedback: 'Feedback', broken: 'Broken', looks: 'Looks wrong', idea: 'Idea', complaint: 'Complaint', crash: 'Crash' };
const DIAG_KEYS = ['version', 'page', 'layout', 'icons', 'theme', 'screen', 'ua'];
const MAX_TEXT = 2000;
const GITHUB_TIMEOUT_MS = 10000;
const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

function fail(res, status, code, error) {
  res.status(status).json({ error, code });
}

function cleanDiag(d) {
  const out = {};
  if (!d || typeof d !== 'object' || Array.isArray(d)) return out;
  for (const k of DIAG_KEYS) {
    if (d[k] === undefined || d[k] === null) continue;
    out[k] = String(d[k]).trim().slice(0, 120);
  }
  return out;
}

/* v2.46 (the household's item D, error monitoring): the same crash from many phones used to open a new issue every time.
   Each crash now carries a short signature — its first line with numbers taken out, hashed — and a crash whose
   signature already has an open issue is added to it as a comment ("happened again"), so the issues list reads as one
   line per problem, with how often it happens. Nothing else changes: the list of open crash issues is read with the
   same token, and if that read fails the crash simply opens a new issue as before. */
const crypto = require('crypto');
function crashSig(text) { const first = (text.split('\n').map(l => l.trim()).find(Boolean) || '').replace(/\d+/g, '#').slice(0, 200);
  return crypto.createHash('sha256').update(first).digest('hex').slice(0, 10); }
const ghHeaders = (token, json) => Object.assign({ Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'market-list-feedback' }, json ? { 'Content-Type': 'application/json' } : {});
async function openCrashIssue(token, repo, sig, signal) {
  try {
    const r = await fetch('https://api.github.com/repos/' + repo + '/issues?labels=crash&state=open&per_page=100', { headers: ghHeaders(token), signal });
    if (!r.ok) return 0;
    const list = await r.json();
    if (!Array.isArray(list)) return 0;
    const hit = list.find(i => i && typeof i.title === 'string' && i.title.endsWith('· sig:' + sig) && Number.isInteger(i.number));
    return hit ? hit.number : 0;
  } catch (e) { return 0; }
}

async function toGithub(token, repo, kind, text, diag) {
  const first = (text.split('\n').map(l => l.trim()).find(Boolean) || '').slice(0, 70);   // the first line with words on it
  const sig = kind === 'crash' ? crashSig(text) : '';
  const title = '[' + LABELS[kind] + '] ' + first + (sig ? ' · sig:' + sig : '');
  const lines = Object.keys(diag).filter(k => diag[k]).map(k => k + ': ' + diag[k]);
  const body = text + '\n\n---\n' + lines.join('\n');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), GITHUB_TIMEOUT_MS);
  try {
    if (sig) {
      const n = await openCrashIssue(token, repo, sig, ctl.signal);
      if (n) {
        const c = await fetch('https://api.github.com/repos/' + repo + '/issues/' + n + '/comments', {
          method: 'POST', headers: ghHeaders(token, true), signal: ctl.signal,
          body: JSON.stringify({ body: 'Happened again.\n\n---\n' + lines.join('\n') + '\nat: ' + new Date().toISOString() }) });
        if (c.ok) return { ref: n, again: true };
        console.error('feedback github comment ' + c.status);   // fall through: open a new issue instead
      }
    }
    const r = await fetch('https://api.github.com/repos/' + repo + '/issues', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'market-list-feedback',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title, body, labels: ['from-app', kind] }),
      signal: ctl.signal,
    });
    if (!r.ok) {
      console.error('feedback github ' + r.status);
      return null;
    }
    let ref;
    try {
      const j = await r.json();
      if (j && Number.isInteger(j.number) && j.number > 0) ref = j.number;
    } catch (e) {}
    return { ref };
  } catch (e) {
    console.error('feedback github ' + (ctl.signal.aborted ? 'timed out' : 'net fail'));
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* The account that looks after the app: a record admin/{uid}, which only the Firebase console can make. Asked of the database as that phone. */
const PROJECT = process.env.FIREBASE_PROJECT_ID || 'grocery-list-88109';
async function isOwner(req, uid) {
  if (!uid) return false;
  const h = req.headers || {}, headers = { authorization: String(h.authorization || h.Authorization || '') }, ac = h['x-firebase-appcheck'] || h['X-Firebase-AppCheck'];
  if (ac) headers['x-firebase-appcheck'] = String(ac);
  const r = await fetch('https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents/admin/' + encodeURIComponent(uid), { headers, signal: AbortSignal.timeout(8000) });
  if (r.ok) return true;
  if (r.status === 404 || r.status === 403) return false;
  throw Object.assign(new Error('admin'), { code: 'admin', status: r.status });
}
const notKept = (res, e) => { console.error('feedback store ' + String((e && e.code) || (e && e.name) || 'error') + ' ' + ((e && e.status) || 0)); return fail(res, 503, 'not_kept', "Couldn't save it"); };

async function ownerPage(req, res, body) {
  const gate = await guard(req, 'feedback-page');
  if (gate.block) return fail(res, gate.status, gate.code, gate.error);
  try {
    if (!(await isOwner(req, gate.uid))) return fail(res, 403, 'owner', 'Not for this account');
    if (body.kind === 'diagnostics') {
      if (!body.data || typeof body.data !== 'object' || Array.isArray(body.data)) return fail(res, 400, 'bad_request', 'Nothing to keep');
      if (!inbox.ready(req)) return fail(res, 503, 'not_kept', 'No store');
      return await inbox.diagKeep(req, body.data) ? res.status(200).json({ ok: true }) : fail(res, 413, 'too_big', 'Too much to keep');
    }
    if (!inbox.ready(req)) return res.status(200).json({ ok: true, off: true, items: [] });
    if (body.kind === 'drop' && !/^[0-9a-f]{16}$/.test(String(body.id || ''))) return fail(res, 400, 'bad_request', 'Unknown note');
    return res.status(200).json({ ok: true, items: body.kind === 'drop' ? await inbox.drop(req, body.id) : await inbox.list(req, true) });
  } catch (e) { return notKept(res, e); }
}
async function dailyLook(req, res, q) {
  if (typeof res.setHeader === 'function') res.setHeader('Cache-Control', 'no-store');
  if (!inbox.ready(req)) return res.status(200).json({ ok: true, off: true, new: 0 });
  try {
    if (q.get('new') === '1') return res.status(200).json({ ok: true, new: await inbox.newLines(req) });
    if (q.has('diag')) return res.status(200).json({ ok: true, lines: await inbox.diagLines(req, Math.min(5000, Math.max(0, parseInt(q.get('diag'), 10) || 0)), Math.min(8000, Math.max(500, parseInt(q.get('size'), 10) || 3000))) });
    if (q.has('diagdone')) return /^[0-9a-f]{16}$/.test(q.get('diagdone')) ? res.status(200).json({ ok: true, emptied: await inbox.diagDone(req, q.get('diagdone')) }) : fail(res, 400, 'bad_request', 'Unknown id');
    const ids = String(q.get('seen') || '').split(',').filter(x => /^[0-9a-f]{16}$/.test(x)).slice(0, 100);
    if (!ids.length) return fail(res, 400, 'bad_request', 'Nothing to mark');
    return res.status(200).json({ ok: true, marked: await inbox.seen(req, ids) });
  } catch (e) { return notKept(res, e); }
}

module.exports = async (req, res) => {
  if (cors(req, res)) return;   // v2.49 S13: the app shells' preflight — see lib/guard.js
  try {
    const q = req.method === 'GET' ? new URL(String(req.url || ''), 'http://x').searchParams : null;
    if (q && (q.has('new') || q.has('seen') || q.has('diag') || q.has('diagdone'))) return await dailyLook(req, res, q);
    if (req.method !== 'POST') return fail(res, 405, 'method', 'Method not allowed');
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch (e) { return fail(res, 400, 'bad_request', 'Invalid JSON body'); }
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(res, 400, 'bad_request', 'Invalid body');

    if (body.kind === 'list' || body.kind === 'drop' || body.kind === 'diagnostics') return await ownerPage(req, res, body);
    const gate = await guard(req, 'feedback');   // v2.39 (architecture review A1): who is calling, and how often — see lib/guard.js
    if (gate.block) return fail(res, gate.status, gate.code, gate.error);
    const kind = body.kind;
    if (!KINDS.includes(kind)) return fail(res, 400, 'bad_request', 'Unknown kind');
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text) return fail(res, 400, 'bad_request', 'Missing text');
    if (text.length > MAX_TEXT) return fail(res, 400, 'bad_request', 'Text too long');
    const diag = cleanDiag(body.diag);

    if (kind !== 'crash') {
      if (inbox.ready(req)) {
        try {
          const k = await inbox.keep(req, gate.uid || 'unsigned', { kind, text, diag });
          return k === 'kept' ? res.status(200).json({ ok: true, via: 'kept' }) : fail(res, 429, 'full', 'Enough feedback for today');
        } catch (e) { return notKept(res, e); }   // the app says it wasn't sent
      }
      console.log('[feedback] ' + JSON.stringify({ kind, text, diag, at: new Date().toISOString() }));   // no store connected: the log, kept an hour
      return res.status(200).json({ ok: true, via: 'log' });
    }

    const token = process.env.FEEDBACK_GITHUB_TOKEN;
    const repo = process.env.FEEDBACK_REPO;
    const repoOk = !!repo && REPO_RE.test(repo) && !repo.split('/').some(p => p === '.' || p === '..');
    if (token && repo && !repoOk) console.error('feedback repo invalid');   // a typo in FEEDBACK_REPO, not "not configured"
    if (token && repoOk) {
      const g = await toGithub(token, repo, kind, text, diag);
      if (g) {
        const out = { ok: true, via: 'github' };
        if (g.ref) out.ref = g.ref;
        return res.status(200).json(out);
      }
    }

    console.log('[feedback] ' + JSON.stringify({ kind, text, diag, at: new Date().toISOString() }));
    return res.status(200).json({ ok: true, via: 'log' });
  } catch (e) {
    console.error('feedback unexpected ' + (e && e.name));
    return fail(res, 500, 'unexpected', 'Something went wrong');
  }
};
