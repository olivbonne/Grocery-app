// lib/inbox.js — v4.11: what people send with Send feedback, kept in one private file in the project's own Vercel Blob store.
// O, 29 December 2026: feedback is to be kept, read by O in the app and looked through every day. The repo is public, so never its issues.
// The file: { v:1, items:[{ id, at, kind, text, diag, seen? }] }, newest first. Nothing in it says who sent it: no uid, no address.
// Env: BLOB_STORE_ID, set by Vercel when the store is connected; the key is the function's own short-lived one (the header
// x-vercel-oidc-token), or BLOB_READ_WRITE_TOKEN where there is one. No key is ever logged, and nor is what a note says, except by newLines().
// The free plan locks a store for 30 days once a month's reads (10,000) or writes (2,000) run out, so both are counted here:
// one look is used for ten minutes, an instance reads and writes only so many times a day, and a day takes only so many notes.
const crypto = require('crypto');
const FILE = 'feedback.json', KEEP = 500, KEEP_MS = 365 * 86400e3, DAY_ALL = 40, DAY_ONE = 10, FRESH_MS = 10 * 60e3, READS = 150, WRITES = 80, WAIT_MS = 8000;
const API = 'https://vercel.com/api/blob';
let look = null, day = '', reads = 0, writes = 0, by = new Map(), said = 0;   // look: { items, at }; this instance only
const today = () => new Date().toISOString().slice(0, 10);
function turn(){ if (day !== today()) { day = today(); reads = writes = 0; by = new Map(); } }
function _reset(){ look = null; day = ''; reads = writes = 0; by = new Map(); said = 0; }
const oops = (code, status) => Object.assign(new Error(code), { code, status });

function store(req){ const rw = String(process.env.BLOB_READ_WRITE_TOKEN || '').trim(), id = String(process.env.BLOB_STORE_ID || '').trim().replace(/^store_/, '') || (rw.split('_')[3] || '');
  if (!/^[A-Za-z0-9]{6,64}$/.test(id)) return null;
  const h = (req && req.headers) || {}, key = String(h['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || rw || '').trim(); return { id, key }; }
const ready = req => !!store(req);
async function ask(url, opts){ const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), WAIT_MS);
  try { const r = await fetch(url, Object.assign({ signal:ctl.signal }, opts)); return { r, body:await r.text() }; }
  catch (e) { throw oops(ctl.signal.aborted ? 'timeout' : 'net', 0); } finally { clearTimeout(timer); } }

async function read(req){ const s = store(req); if (!s || !s.key) throw oops('no key', 0); turn(); if (reads >= READS) throw oops('reads', 0); reads++;
  const { r, body } = await ask(`https://${s.id.toLowerCase()}.private.blob.vercel-storage.com/${FILE}?cache=0`, { headers:{ authorization:'Bearer ' + s.key } });
  let items = [], tag = '';
  if (r.status !== 404) { if (!r.ok) throw oops('read', r.status);
    let j; try { j = JSON.parse(body); } catch (e) { throw oops('file', 0); }   // never write over a file that can't be read
    if (!j || !Array.isArray(j.items)) throw oops('file', 0); items = j.items.filter(x => x && x.id && typeof x.text === 'string'); tag = String((r.headers && r.headers.get('etag')) || '').replace(/^W\//, ''); if (!tag) throw oops('etag', 0); }
  look = { items, at:Date.now() }; return { s, items, tag }; }

/* one change to the file: read, change, write only if nobody else wrote in between, three tries */
async function change(req, f){
  for (let i = 0; ; i++) { const { s, items, tag } = await read(req), next = f(items.slice()); if (!next) return items;
    if (writes >= WRITES) throw oops('writes', 0); writes++;
    const old = Date.now() - KEEP_MS, kept = next.filter(x => !(Date.parse(x.at) < old)).slice(0, KEEP);
    const headers = { authorization:'Bearer ' + s.key, 'x-vercel-blob-store-id':s.id, 'x-api-version':'13', 'x-api-blob-request-id':`${s.id}:${Date.now()}:${crypto.randomBytes(6).toString('hex')}`, 'x-api-blob-request-attempt':'0',
      'x-vercel-blob-access':'private', 'x-content-type':'application/json', 'x-add-random-suffix':'0', 'x-allow-overwrite':tag ? '1' : '0', 'x-cache-control-max-age':'60' };
    if (tag) headers['x-if-match'] = tag;
    const { r, body } = await ask(`${API}/?pathname=${FILE}`, { method:'PUT', headers, body:JSON.stringify({ v:1, items:kept }) });
    if (r.ok) { look = { items:kept, at:Date.now() }; return kept; }
    let code = ''; try { code = String(JSON.parse(body).error.code || ''); } catch (e) {}
    if (i < 2 && (r.status === 412 || r.status === 409 || code === 'precondition_failed' || (!tag && r.status === 400))) continue;   // somebody else wrote first
    throw oops('write ' + code.replace(/[^a-z_]/g, '').slice(0, 40), r.status); } }

/* Keeps one note. who: the caller's account or a stand-in, used only for this instance's count and never written down.
   -> "kept", or "full" when the day has had enough */
async function keep(req, who, note){ turn(); const n = by.get(who) || 0; if (n >= DAY_ONE) return 'full';
  const d = today(), over = L => L.filter(x => String(x.at).slice(0, 10) === d).length >= DAY_ALL; if (look && over(look.items)) return 'full';
  let full = false; await change(req, L => { if (over(L)) { full = true; return null; } return [{ id:crypto.randomBytes(8).toString('hex'), at:new Date().toISOString(), kind:note.kind, text:note.text, diag:note.diag }, ...L]; });
  if (full) return 'full'; by.set(who, n + 1); return 'kept'; }

/* the notes, from the look of the last ten minutes when there is one */
async function list(req, now){ if (!now && look && Date.now() - look.at < FRESH_MS) return look.items; try { return (await read(req)).items; } catch (e) { if (e.code === 'reads' && look) return look.items; throw e; } }

/* For the daily look: how many are new. What they say goes only to the project's own private log, one line a note, and at most once in ten minutes. */
async function newLines(req){ const L = (await list(req)).filter(x => !x.seen);
  if (Date.now() - said >= FRESH_MS) { said = Date.now(); console.log(`[feedback-new] count ${L.length}`); L.slice(0, 50).forEach(x => console.log('[feedback-new] ' + JSON.stringify({ id:x.id, at:x.at, kind:x.kind, text:x.text, diag:x.diag }))); }
  return L.length; }

/* marks notes as looked through. The ids are random and only the private log and the owner's page show them. */
async function seen(req, ids){ const S = new Set(ids), some = L => L.filter(x => S.has(x.id) && !x.seen).length; if (!some(await list(req))) return 0;
  let n = 0; await change(req, L => { n = some(L); return n ? L.map(x => S.has(x.id) && !x.seen ? Object.assign({}, x, { seen:new Date().toISOString() }) : x) : null; }); return n; }
async function drop(req, id){ return change(req, L => L.some(x => x.id === id) ? L.filter(x => x.id !== id) : null); }

/* v4.13: the diagnostics O sends from the app (O, 1 January 2027: "make a new version where you can read it"): one private file of its own, and only the last one
   sent. They are read through the private log, as the notes are, in pieces; then the file is emptied. What is asked for is counted apart from the notes. */
const DFILE = 'diagnostics.json', DIAG_MAX = 1500000, DIAG_KEEP_MS = 30 * 86400e3, DREADS = 30, PRINTS = 20;
let dlook = null, dday = '', dreads = 0, prints = 0;
function dturn(){ if (dday !== today()) { dday = today(); dreads = prints = 0; } }
async function dput(req, o){ const s = store(req); if (!s || !s.key) throw oops('no key', 0);
  const { r } = await ask(`${API}/?pathname=${DFILE}`, { method:'PUT', body:JSON.stringify(o), headers:{ authorization:'Bearer ' + s.key, 'x-vercel-blob-store-id':s.id, 'x-api-version':'13', 'x-api-blob-request-id':`${s.id}:${Date.now()}:${crypto.randomBytes(6).toString('hex')}`, 'x-api-blob-request-attempt':'0',
    'x-vercel-blob-access':'private', 'x-content-type':'application/json', 'x-add-random-suffix':'0', 'x-allow-overwrite':'1', 'x-cache-control-max-age':'60' } });
  if (!r.ok) throw oops('write diag', r.status); dlook = { o, at:Date.now() }; }
async function diagKeep(req, data){ const text = JSON.stringify(data); if (text.length > DIAG_MAX) return false; await dput(req, { v:1, id:crypto.randomBytes(8).toString('hex'), at:new Date().toISOString(), text }); return true; }
async function diagRead(req, now){ dturn(); if (!now && dlook && Date.now() - dlook.at < FRESH_MS) return dlook.o; if (dreads >= DREADS) { if (dlook) return dlook.o; throw oops('reads diag', 0); } dreads++;
  const s = store(req); if (!s || !s.key) throw oops('no key', 0); const { r, body } = await ask(`https://${s.id.toLowerCase()}.private.blob.vercel-storage.com/${DFILE}?cache=0`, { headers:{ authorization:'Bearer ' + s.key } });
  let o = {}; if (r.status !== 404) { if (!r.ok) throw oops('read diag', r.status); try { o = JSON.parse(body) || {}; } catch (e) { throw oops('file diag', 0); } } dlook = { o, at:Date.now() }; return o; }
/* `from` and `size` pick the piece: at most 100 lines a call, as many as one look at the log shows. -> how many lines there are in all, 0 when nothing waits */
async function diagLines(req, from, size){ let o = await diagRead(req); if (!o.text) o = await diagRead(req, true); if (!o.text || Date.now() - Date.parse(o.at) > DIAG_KEEP_MS) return 0;
  const n = Math.ceil(o.text.length / size); dturn(); if (prints >= PRINTS) throw oops('prints diag', 0); prints++;
  for (let i = from; i < Math.min(n, from + 100); i++) console.log(`[diag] ${o.id} ${i + 1}/${n} ` + o.text.slice(i * size, (i + 1) * size)); return n; }
/* read: the file is emptied. The id is random, and only the private log shows it */
async function diagDone(req, id){ const o = await diagRead(req, true); if (!o.id || o.id !== id) return false; await dput(req, { v:1 }); return true; }
function _dreset(){ dlook = null; dday = ''; dreads = prints = 0; }
module.exports = { diagKeep, diagLines, diagDone, _dreset, ready, keep, list, newLines, seen, drop, _reset };
