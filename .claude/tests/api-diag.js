/* lib/inbox.js and api/feedback.js, v4.13: the diagnostics the owner sends — a Node test: `node .claude/tests/api-diag.js`. No server, no network; everything in it is made up.

   WHAT THESE CHECKS HAVE TO PROVE:
   - only the account with a record admin/{uid} can send them; "ok" only once they are kept, in a private file of their own, never the feedback file;
   - ?diag= answers a count and never the words; the words go to the private log in pieces that join up again, and a piece can be asked for by its place;
   - ?diagdone= empties the file for the id the log shows and for no other; a sent one is replaced by the next;
   - nothing waits, a store that is down, one too big, one a month old: said as it is; strangers asking all day cost a few reads and prints. */
const crypto = require('crypto'), results = [], ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : typeof x === 'string' ? x : JSON.stringify(x)]);
const KEY = 'OIDC-SECRET-9', { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }), PROJECT = 'grocery-list-88109';
const b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const tokenFor = uid => { const h = b({ alg: 'RS256', kid: 'k1' }) + '.' + b({ aud: PROJECT, iss: 'https://securetoken.google.com/' + PROJECT, sub: uid, iat: 1, exp: Math.floor(Date.now() / 1000) + 99999999 }); return h + '.' + crypto.createSign('RSA-SHA256').update(h).sign(privateKey).toString('base64url'); };
const tokens = { boss: tokenFor('boss'), ann: tokenFor('ann') }, J = (o, s) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status: s || 200 });
let file = null, mode = '', calls = [];
globalThis.fetch = async (url, o = {}) => { url = String(url); const H = o.headers || {};
  if (/x509/.test(url)) return J({ k1: publicKey.export({ type: 'spki', format: 'pem' }) });
  if (/documents:commit/.test(url)) return J({ writeResults: [{ transformResults: [{ integerValue: '1' }] }] });
  if (/documents\/admin\//.test(url)) return /\/admin\/boss$/.test(url) && H.authorization === 'Bearer ' + tokens.boss ? J({ name: 'x' }) : J({}, 403);
  calls.push({ url, o }); if (mode === 'down') return J({}, 503);
  if (/private\.blob\.vercel-storage\.com\/diagnostics\.json/.test(url)) return file === null ? J('', 404) : J(file);
  if (/^https:\/\/vercel\.com\/api\/blob\/\?pathname=diagnostics\.json$/.test(url)) { file = o.body; return J({ url: 'x' }); }
  throw new Error('unexpected fetch ' + url); };
const out = [], L = console.log, E = console.error; console.log = (...a) => out.push(a.join(' ')); console.error = (...a) => out.push(a.join(' '));
const handler = require('../../api/feedback.js'), inbox = require('../../lib/inbox.js'), answers = [];
const go = async (method, x, who) => { const r = { code: 0, setHeader() {}, status(c) { r.code = c; return r; }, json(v) { r.body = v; return r; } };
  await handler({ method, url: method === 'GET' ? '/api/feedback?' + x : '/api/feedback', body: method === 'GET' ? undefined : x, headers: { 'x-vercel-oidc-token': KEY, ...(who ? { authorization: 'Bearer ' + tokens[who] } : {}) } }, r); answers.push(JSON.stringify(r.body)); return r; };
const fresh = () => { inbox._dreset(); calls = []; out.length = 0; mode = ''; }, lines = () => out.filter(l => l.startsWith('[diag] ')), data = { v: 1, list: 'Groceries', shops: Array.from({ length: 300 }, (_, i) => ({ id: 's' + i, name: 'Made-up shop é ' + i })) };
const realNow = Date.now; let ahead = 0; Date.now = () => realNow() + ahead;
(async () => { try { process.env.BLOB_STORE_ID = 'store_AbCdEf123456'; delete process.env.BLOB_READ_WRITE_TOKEN; delete process.env.VERCEL_OIDC_TOKEN;
  let r = await go('GET', 'diag=0'); ok('nothing sent yet: none wait', r.code === 200 && r.body.lines === 0 && !lines().length, r.body);
  for (const w of ['ann', '']) { fresh(); r = await go('POST', { kind: 'diagnostics', data }, w); ok(`${w || 'nobody signed in'}: no, and the store isn't asked`, r.code === 403 && file === null && !calls.length, r.body); }
  fresh(); r = await go('POST', { kind: 'diagnostics' }, 'boss'); ok('nothing in it: no', r.code === 400, r.body); r = await go('POST', { kind: 'diagnostics', data: { x: 'y'.repeat(1600000) } }, 'boss'); ok('too big: no', r.code === 413 && file === null, r.body);
  mode = 'down'; r = await go('POST', { kind: 'diagnostics', data }, 'boss'); ok('the store down: says it isn\'t kept', r.code === 503 && !r.body.ok && file === null, r.body);
  fresh(); r = await go('POST', { kind: 'diagnostics', data }, 'boss'); ok('the owner sends them', r.code === 200 && r.body.ok && !!file, r.body); ok('in a private file', calls[0].o.headers['x-vercel-blob-access'] === 'private'); ok('not in the log when sent, and nobody\'s account in the file', !out.some(l => /Made-up/.test(l)) && !/boss/.test(file), out);
  fresh(); r = await go('GET', 'diag=0&size=1000'); const n = r.body.lines; ok('a count and nothing else', JSON.stringify(r.body) === `{"ok":true,"lines":${n}}` && n > 5, r.body);
  const parts = lines().map(l => /^\[diag\] ([0-9a-f]{16}) (\d+)\/(\d+) ([^]*)$/.exec(l)); ok('the pieces join up again', parts.length === n && JSON.stringify(JSON.parse(parts.map(p => p[4]).join(''))) === JSON.stringify(data), parts.length); const id = parts[0][1];
  out.length = 0; r = await go('GET', 'diag=3&size=1000'); ok('a piece by its place', lines()[0].startsWith(`[diag] ${id} 4/${n} `) && lines().length === n - 3, lines()[0].slice(0, 40)); ok('…from one read', calls.length === 1, calls.length);
  out.length = 0; await go('GET', 'diag=0&size=1'); ok('at most 100 lines a call, and no tiny pieces', lines().length <= 100 && lines()[0].length > 500, lines().length);
  r = await go('GET', 'diagdone=' + 'a'.repeat(16)); ok('another id empties nothing', r.body.emptied === false && /Made-up/.test(file), r.body); r = await go('GET', 'diagdone=zz'); ok('not an id: no', r.code === 400, r.body);
  r = await go('GET', 'diagdone=' + id); ok('read: emptied', r.body.emptied === true && !/Made-up/.test(file), file); r = await go('GET', 'diag=0'); ok('…and none wait', r.body.lines === 0, r.body);
  await go('POST', { kind: 'diagnostics', data: { a: 1 } }, 'boss'); await go('POST', { kind: 'diagnostics', data: { a: 2 } }, 'boss'); fresh(); await go('GET', 'diag=0'); ok('only the last one sent is kept', lines().length === 1 && /\{"a":2\}$/.test(lines()[0]), lines());
  ahead = 31 * 86400e3; fresh(); r = await go('GET', 'diag=0'); ok('a month old: not shown', r.body.lines === 0 && !lines().length, r.body); ahead = 0;
  fresh(); for (let i = 0; i < 300; i++) await go('GET', 'diag=0'); ok('300 calls: one read, and the log stops', calls.length <= 2 && lines().length <= 20, [calls.length, lines().length]);
  fresh(); mode = 'down'; r = await go('GET', 'diag=0'); ok('the store down: says so', r.code === 503, r.body);
  ok('no key in a log line or an answer', ![...out, ...answers].some(l => /OIDC-SECRET/.test(l)));
} catch (e) { ok('the suite ran to the end', false, e.stack); }
console.log = L; console.error = E; let bad = 0; for (const [n, c, x] of results) { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : '  -> ' + x.slice(0, 400))); } console.log(`${results.length - bad}/${results.length} passed`); process.exit(bad ? 1 : 0); })();
