/* lib/inbox.js and api/feedback.js, v4.11 — a Node test: `node .claude/tests/api-inbox.js`. No server, no network: the store, the database and
   Google's certificates are stubbed, and every note in here is made up.

   O, 29 December 2026: what people send with Send feedback is kept, privately, for O to read in the app and for a daily look.
   WHAT THESE CHECKS HAVE TO PROVE:
   - a note is kept with its date, text and app details, and nothing about who sent it; it is never written to the log when it is sent;
   - "ok" is said only once it is kept: a store that is locked, down, unreadable or full for the day says no, and a file that can't be read is never written over;
   - two phones sending at once both get kept; a person, and a day, have a limit; old ones go;
   - only the account with a record admin/{uid} can read or delete them; anyone else gets nothing;
   - ?new=1 answers a count and never the words, uses one look for ten minutes, and writes the words only to the private log; ?seen= marks known ids and nothing else;
   - no key in a log line or an answer. */
const crypto = require('crypto'), results = [], ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : typeof x === 'string' ? x : JSON.stringify(x)]);
const KEY = 'OIDC-SECRET-9', { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }), PROJECT = 'grocery-list-88109';
const b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const tokenFor = uid => { const h = b({ alg: 'RS256', kid: 'k1' }) + '.' + b({ aud: PROJECT, iss: 'https://securetoken.google.com/' + PROJECT, sub: uid, iat: 1, exp: Math.floor(Date.now() / 1000) + 99999999 }); return h + '.' + crypto.createSign('RSA-SHA256').update(h).sign(privateKey).toString('base64url'); };
let file = null, tag = 0, mode = '', race = null, calls = [], admins = ['boss'];
const J = (o, s, h) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status: s || 200, headers: h || {} });
globalThis.fetch = async (url, o = {}) => { url = String(url); calls.push({ url, o }); const H = o.headers || {};
  if (/x509/.test(url)) return J({ k1: publicKey.export({ type: 'spki', format: 'pem' }) });
  if (/documents:commit/.test(url)) return J({ writeResults: [{ transformResults: [{ integerValue: '1' }] }] });
  if (/documents\/admin\//.test(url)) { const u = decodeURIComponent(url.split('/admin/')[1]); return mode === 'db' ? J({}, 500) : admins.includes(u) && H.authorization === 'Bearer ' + tokens[u] ? J({ name: 'x' }) : J({}, 403); }
  if (/private\.blob\.vercel-storage\.com\/feedback\.json/.test(url)) { if (mode === 'locked') return J({}, 403); if (mode === 'net') throw new TypeError('fetch failed'); if (mode === 'torn') return J('{"v":1,"ite', 200, { etag: '"x"' }); return file === null ? J('', 404) : J(file, 200, { etag: 'W/"t' + tag + '"' }); }
  if (/^https:\/\/vercel\.com\/api\/blob\/\?pathname=feedback\.json$/.test(url)) { if (mode === 'ro') return J({ error: { code: 'store_suspended' } }, 403); if (race) { const f = race; race = null; f(); }
    if (file !== null ? H['x-if-match'] !== '"t' + tag + '"' : H['x-allow-overwrite'] !== '0') return J({ error: { code: 'precondition_failed' } }, 412); file = o.body; tag++; return J({ url: 'x' }); }
  throw new Error('unexpected fetch ' + url); };
const tokens = {}; for (const u of ['boss', 'ann', 'ben']) tokens[u] = tokenFor(u);
const out = [], L = console.log, E = console.error; console.log = (...a) => out.push(a.join(' ')); console.error = (...a) => out.push(a.join(' '));
const handler = require('../../api/feedback.js'), inbox = require('../../lib/inbox.js'), answers = [];
const go = async (method, x, who, key) => { const r = { code: 0, h: {}, setHeader(k, v) { r.h[k] = v; }, status(c) { r.code = c; return r; }, json(v) { r.body = v; return r; } };
  await handler({ method, url: method === 'GET' ? '/api/feedback?' + x : '/api/feedback', body: method === 'GET' ? undefined : x, headers: { 'x-forwarded-for': '203.0.113.9', ...(key === null ? {} : { 'x-vercel-oidc-token': KEY }), ...(who ? { authorization: 'Bearer ' + tokens[who] } : {}) } }, r); answers.push(JSON.stringify(r.body)); return r; };
const send = (text, who = 'ann', kind = 'feedback') => go('POST', { kind, text, diag: { version: 'v4.11', page: 'plan', ua: 'Safari' } }, who), items = () => JSON.parse(file).items, stored = () => calls.filter(c => /blob/.test(c.url)).length;
const realNow = Date.now; let ahead = 0; Date.now = () => realNow() + ahead; const fresh = () => { inbox._reset(); calls = []; out.length = 0; mode = ''; };
(async () => { try { process.env.BLOB_STORE_ID = 'store_AbCdEf123456'; delete process.env.BLOB_READ_WRITE_TOKEN; delete process.env.VERCEL_OIDC_TOKEN; process.env.FEEDBACK_GITHUB_TOKEN = 'GH-SECRET'; process.env.FEEDBACK_REPO = 'owner/repo';
  let r = await send('Made-up note one'); ok('kept, and only then ok', r.code === 200 && r.body.ok && r.body.via === 'kept', r.body); const one = items()[0];
  ok('with its date, text and app details', items().length === 1 && one.text === 'Made-up note one' && one.diag.version === 'v4.11' && one.diag.page === 'plan' && Math.abs(Date.parse(one.at) - realNow()) < 5000, one);
  ok('nothing about who sent it', Object.keys(one).sort().join() === 'at,diag,id,kind,text' && !/ann|203\.0/.test(file), file); ok('what it says is not in the log, and it never goes to GitHub', !out.some(l => l.includes('Made-up')) && !calls.some(c => /github/.test(c.url)), out);
  const put = calls.find(c => c.o.method === 'PUT'); ok('the file is private', put.o.headers['x-vercel-blob-access'] === 'private' && put.o.headers['x-vercel-blob-store-id'] === 'AbCdEf123456', put.o.headers);
  race = () => { file = JSON.stringify({ v: 1, items: [{ id: 'b'.repeat(16), at: new Date().toISOString(), kind: 'feedback', text: 'From another phone', diag: {} }, ...items()] }); tag++; };
  r = await send('Made-up note two', 'ben'); ok('two phones at once: both are kept', r.body.ok && items().map(x => x.text).join('|') === 'Made-up note two|From another phone|Made-up note one', items().map(x => x.text));

  /* never thanked for a note that isn't there */
  const before = file; for (const m of ['locked', 'ro', 'net', 'torn']) { fresh(); mode = m; r = await send('Lost note'); ok(`store ${m}: says no, and the file is as it was`, r.code === 503 && r.body.code === 'not_kept' && !r.body.ok && file === before, [r.body, out]); ok(`…with a reason in the log, and not the note (${m})`, out.some(l => /^feedback store /.test(l)) && !out.some(l => l.includes('Lost note')), out); }
  fresh(); r = await go('POST', { kind: 'feedback', text: 'No key here' }, 'ann', null); ok('no key: says no', r.code === 503, r.body);
  fresh(); delete process.env.BLOB_STORE_ID; r = await send('No store yet'); ok('no store connected: the log, as before v4.11', r.body.via === 'log' && out.some(l => l.startsWith('[feedback] ') && l.includes('No store yet')) && stored() === 0, r.body); r = await go('GET', 'new=1'); ok('…and the daily look says so', r.body.off === true && r.body.new === 0, r.body); process.env.BLOB_STORE_ID = 'store_AbCdEf123456';

  /* limits */
  fresh(); let codes = []; for (let i = 0; i < 12; i++) codes.push((await send('n' + i)).code); ok('ten a day from one account, then no', codes.join() === [...Array(10).fill(200), 429, 429].join(), codes);
  fresh(); file = JSON.stringify({ v: 1, items: Array.from({ length: 40 }, (_, i) => ({ id: i.toString(16).padStart(16, '0'), at: new Date().toISOString(), kind: 'feedback', text: 'x' + i, diag: {} })) }); tag++;
  r = await send('One too many', 'ben'); ok('forty a day in all, then no', r.code === 429 && r.body.code === 'full' && items().length === 40, r.body); const n = stored(); await send('And again', 'boss'); ok('…without asking the store again', stored() === n, [n, stored()]);
  file = JSON.stringify({ v: 1, items: Array.from({ length: 505 }, (_, i) => ({ id: i.toString(16).padStart(16, '0'), at: new Date(realNow() - (i < 500 ? 2 : 400) * 86400e3).toISOString(), kind: 'feedback', text: 'x' + i, diag: {} })) }); tag++; fresh(); await send('Newest', 'ben');
  ok('the newest 500 stay, and none older than a year', items().length === 500 && items()[0].text === 'Newest' && items().every(x => Date.parse(x.at) > realNow() - 366 * 86400e3), items().length);

  /* the owner's page */
  file = JSON.stringify({ v: 1, items: [{ id: 'a'.repeat(16), at: new Date().toISOString(), kind: 'feedback', text: 'Private words A', diag: {} }, { id: 'c'.repeat(16), at: new Date().toISOString(), kind: 'feedback', text: 'Private words C', diag: {}, seen: '2026-01-01T00:00:00.000Z' }] }); tag++; fresh();
  r = await go('POST', { kind: 'list' }, 'boss'); ok('the owner reads them', r.code === 200 && r.body.items.length === 2 && r.body.items[0].text === 'Private words A', r.body);
  for (const w of ['ann', '']) { fresh(); r = await go('POST', { kind: 'list' }, w); ok(`${w || 'nobody signed in'}: nothing, and the store isn't asked`, r.code === 403 && !r.body.items && stored() === 0, r.body); r = await go('POST', { kind: 'drop', id: 'a'.repeat(16) }, w); ok('…and deletes nothing', r.code === 403 && items().length === 2, r.body); }
  fresh(); mode = 'db'; r = await go('POST', { kind: 'list' }, 'boss'); ok('the database down: no, not yes', r.code === 503 && !r.body.items, r.body);

  /* the daily look */
  fresh(); r = await go('GET', 'new=1'); ok('a count of the new ones and nothing else', JSON.stringify(r.body) === '{"ok":true,"new":1}' && r.h['Cache-Control'] === 'no-store', r.body); let N = out.filter(l => l.startsWith('[feedback-new] {')).map(l => JSON.parse(l.slice(15)));
  ok('the words are in the private log, only the new ones, with their id', N.length === 1 && N[0].text === 'Private words A' && N[0].id === 'a'.repeat(16), N);
  for (let i = 0; i < 300; i++) await go('GET', 'new=1&x=' + i); ok('300 more calls: one look at the store, one lot of lines', stored() === 1 && out.filter(l => l.startsWith('[feedback-new] {')).length === 1, [stored(), out.length]);
  for (const q of ['seen=' + 'd'.repeat(16), 'seen=' + 'c'.repeat(16)]) { r = await go('GET', q); ok('an unknown or seen id marks nothing, and asks nobody', r.body.marked === 0 && stored() === 1, r.body); } r = await go('GET', 'seen=../../x'); ok('not an id: no', r.code === 400, r.body);
  r = await go('GET', 'seen=' + 'a'.repeat(16) + ',' + 'd'.repeat(16)); ok('the one looked through is marked', r.body.marked === 1 && !!items()[0].seen && items()[0].text === 'Private words A', r.body); r = await go('GET', 'new=1'); ok('…and is not new any more', r.body.new === 0, r.body);
  r = await go('POST', { kind: 'drop', id: 'a'.repeat(16) }, 'boss'); ok('the owner deletes one', r.code === 200 && items().map(x => x.text).join() === 'Private words C' && r.body.items.length === 1, r.body);
  fresh(); for (let i = 0; i < 200; i++) { ahead += 11 * 60e3 / 20; await go('GET', 'new=1'); } ok('a day of calls stays a few looks', stored() <= 12, stored()); ahead = 0;
  fresh(); let k = 0; for (let i = 0; i < 400; i++) { r = await go('POST', { kind: 'list' }, 'boss'); if (r.code !== 200) k++; } ok('and an instance never asks more than 150 times a day; then the last look is shown', stored() === 150 && k === 0, [stored(), k]);
  r = await go('GET', ''); ok('a plain visit is told no', r.code === 405, r.body);
  ok('no key in a log line or an answer', ![...out, ...answers].some(l => /OIDC-SECRET|GH-SECRET/.test(l) || Object.values(tokens).some(t => String(l).includes(t))));
} catch (e) { ok('the suite ran to the end', false, e.stack); }
console.log = L; console.error = E; let bad = 0; for (const [n, c, x] of results) { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : '  -> ' + x.slice(0, 400))); } console.log(`${results.length - bad}/${results.length} passed`); process.exit(bad ? 1 : 0); })();
