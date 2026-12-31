/* v3.73 — two crash reports from an iPhone's Shop page (24 December 2026): Firestore's client had stopped for good ("INTERNAL
   ASSERTION FAILED"), and until the app was closed and opened again nothing more was saved or received.

   WHAT THESE CHECKS HAVE TO PROVE:
   - the client stops while the list is open: the app starts a new one by itself, a tick made after it reaches the server, and
     another phone's change arrives;
   - a meal planned while the client is stopped (its save is refused) is carried over to the new one and reaches the server; if
     the other phone changed the plan meanwhile, that change stands (js/merge.js, pure);
   - two windows of the app in one browser: the older lets its client go and says so; "Use this one" takes the list back, and
     then the other steps aside; a window that comes back to the front takes the list back without being asked;
   - a client that keeps stopping is not restarted for ever: after 5 the header says "Not saved yet";
   - the crash report carries the first stack lines of such an error (one line for any other).
   The database is a stub shared by the windows (localStorage). Its client can be stopped as the real one stops: every call on it
   throws, and nothing more is heard from it. The real SDK never runs here; the two-window failure itself was reproduced with
   it by hand (docs/lessons-learned.md, 101).
   TEST-BUG NOTES CARRIED FORWARD: v2.00 the seed returns early once seeded; v1.60 drive the real control. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const FSTUB = `const S = window.__t || (window.__t = { subs:[], clients:[], ended:0 });
const all = () => { try{ return JSON.parse(localStorage.getItem("t_srv") || "{}"); }catch(e){ return {}; } };
const put = o => { localStorage.setItem("t_srv", JSON.stringify(Object.assign(all(), o))); fire(); };
const J = v => v===undefined ? undefined : JSON.parse(JSON.stringify(v));
const boom = () => new Error("FIRESTORE (10.12.2) INTERNAL ASSERTION FAILED: Unexpected state");
const chk = db => { if(db.dead) throw boom(); if(db.ended) throw new Error("The client has already been terminated."); };
export const initializeApp=()=>({});
export const initializeFirestore=(a,o)=>{ const db={ dead:false, ended:false, n:S.clients.length+1, kind:(o&&o.localCache&&o.localCache.kind)||"" }; S.clients.push(db); return db; };
export const getFirestore=initializeFirestore;
export const persistentLocalCache=()=>({kind:"kept"}); export const memoryLocalCache=()=>({kind:"memory"}); export const persistentSingleTabManager=()=>({});
export const terminate=async db=>{ if(!db.ended) S.ended++; db.ended=true; if(db.dead) throw boom(); };
export const doc=(db,...p)=>({ db, kind:'doc', path:p.join('/') });
export const collection=(db,...p)=>({ db, kind:'col', path:p.join('/') });
const meta = { hasPendingWrites:false, fromCache:false };
function docSnap(p, D){ const d=D[p]; return { id:p.split('/').pop(), exists:()=>d!==undefined, data:()=>J(d), metadata:meta }; }
function snapOf(r){ const D=all(), p=r.path; return r.kind==='doc' ? docSnap(p, D) : { docs:Object.keys(D).filter(k=>k.indexOf(p+'/')===0 && k.slice(p.length+1).indexOf('/')<0).map(k=>docSnap(k, D)), metadata:meta }; }
function fire(){ S.subs.slice().forEach(s=>setTimeout(()=>{ if(S.subs.includes(s) && !s.r.db.dead && !s.r.db.ended) s.cb(snapOf(s.r)); }, 0)); }
window.addEventListener('storage', e=>{ if(e.key==='t_srv') fire(); });
export function onSnapshot(r, a, b, c){ chk(r.db); const cb=[a,b,c].find(f=>typeof f==='function');
  const s={ r, cb }; S.subs.push(s); setTimeout(()=>{ if(S.subs.includes(s) && !r.db.dead && !r.db.ended) cb(snapOf(r)); }, 0); return ()=>{ S.subs = S.subs.filter(x=>x!==s); }; }
export function onSnapshotsInSync(db){ chk(db); return ()=>{}; }
export function setDoc(r, d){ chk(r.db); put({ [r.path]:J(d) }); return Promise.resolve(); }
export function writeBatch(db){ const ops={}; return { set(r,d){ ops[r.path]=J(d); }, commit(){ chk(db); put(ops); return Promise.resolve(); } }; }
/* the real client's two signs, as in the reports: a rejection nobody handles, then an error from its 4-second timer */
window.__stop = quiet => { const db=S.clients[S.clients.length-1]; db.dead=true; if(quiet) return; Promise.reject(boom()); setTimeout(()=>{ throw boom(); }, 300); };
window.__srv = all; window.__other = put;
export default {};`;
const base = { items: [{ id: '1', name: 'milk', cat: 'dairy', qty: 1, weight: '', checked: false, tags: [], ts: 1 }, { id: '2', name: 'bread', cat: 'bakery', qty: 1, weight: '', checked: false, tags: [], ts: 1 }, { id: '3', name: 'rice', cat: 'pantry', qty: 1, weight: '', checked: false, tags: [], ts: 1 }],
  itemTomb: {}, buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ['O'], name: 'Groceries', plan: { days: {}, recipes: [{ id: 'r1', name: 'Curry', emoji: '', ing: [{ name: 'onion' }], servings: 4, src: '', pic: '', steps: [] }] }, v: 2 };
const seed = `(() => { if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("t_srv", JSON.stringify({ "lists/v101": ${JSON.stringify(base)} }));
  localStorage.setItem("ml_cache_v101", JSON.stringify(Object.assign(${JSON.stringify(base)}, { mv:2 })));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1"); })()`;

(async () => {
  /* ── 1. what is carried over (pure) ──────────────────────────────── */
  const m = await import(path.join(ROOT, 'js/merge.js'));
  if (typeof m.unsentFields === 'function') {
    const srv = m.unsentPick({ plan: { days: {}, recipes: [] }, name: 'Groceries', members: ['O'], items: [1] });
    ok('only the list\'s own fields are carried, never its items', !('items' in srv) && srv.name === 'Groceries', JSON.stringify(srv));
    ok('nothing changed, nothing carried', m.unsentFields(srv, { plan: { recipes: [], days: {} }, name: 'Groceries', members: ['O'] }) === null, '');
    const f = m.unsentFields(srv, { plan: { days: { d1: ['curry'] }, recipes: [] }, name: 'Groceries', members: ['O'] });
    const s1 = { plan: srv.plan }, n1 = m.unsentPut(s1, srv, f);
    ok('a changed plan is put back when the server\'s copy is still the one it was made on', f && Object.keys(f).join() === 'plan' && n1 === 1 && s1.plan.days.d1[0] === 'curry', JSON.stringify(f));
    const theirs = { plan: { days: { d2: ['soup'] }, recipes: [] } }, s2 = { plan: theirs.plan };
    ok('…and the other phone\'s newer plan stands', m.unsentPut(s2, theirs, f) === 0 && s2.plan.days.d2[0] === 'soup' && !s2.plan.days.d1, JSON.stringify(s2));
  } else ok('js/merge.js carries over what was not sent', false, 'no unsentFields');

  const [port, out] = process.argv.slice(2); const errors = [], posts = []; let browser;
  const known = t => /Failed to load resource|Content Security Policy|INTERNAL ASSERTION|plain v373/i.test(t);
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: FSTUB }));
      await ctx.route('**/api/**', r => { if (/feedback/.test(r.request().url())) { try { posts.push(JSON.parse(r.request().postData() || '{}')); } catch (e) {} } return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
      await ctx.addInitScript(seed); return ctx; };
    const win = async (ctx) => { const p = await ctx.newPage(); p.setDefaultTimeout(9000);
      p.on('console', x => { if (x.type() === 'error' && !known(x.text())) errors.push(x.text().slice(0, 160)); });
      p.on('pageerror', e => { if (!known(e.message)) errors.push('PAGEERR ' + e.message); });
      await p.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2200); return p; };
    const item = (p, id) => p.evaluate(i => (window.__srv()['lists/v101/items/' + i] || {}), id);
    const st = p => p.evaluate(() => ({ clients: window.__t.clients.length, kind: (window.__t.clients.slice(-1)[0] || {}).kind, ended: window.__t.ended, note: ((document.getElementById('asideNote') || {}).textContent || '').trim(), warn: !!document.querySelector('#syncWarn') }));
    const tick = async (p, id) => { await p.locator(`#zoomer [data-pill="${id}"]`).first().click(); await p.waitForTimeout(1300); };
    const tab = async (p, sel, w) => { await p.locator(sel).first().click(); await p.waitForTimeout(w || 700); };

    /* ── 2. the client stops while the list is open ──────────────────── */
    let ctx = await open(), p = await win(ctx);
    const a0 = await st(p);
    ok('the list opens on one client, its items kept as records', a0.clients === 1 && (await item(p, '1')).name === 'milk', JSON.stringify(a0));
    await p.evaluate(() => window.__stop()); await p.waitForTimeout(2500);
    const a1 = await st(p);
    ok('the client stops: the app lets it go and starts a new one, once', a1.clients === 2 && a1.ended === 1 && !a1.warn && !a1.note, JSON.stringify(a1));
    await tick(p, '1');
    ok('…and a tick made after it reaches the server', (await item(p, '1')).checked === true, JSON.stringify(await item(p, '1')));
    await p.evaluate(() => window.__other({ 'lists/v101/items/9': { id: '9', name: 'lemons', cat: 'fruit', qty: 1, weight: '', checked: false, tags: [], ts: Date.now() } })); await p.waitForTimeout(700);
    ok('…and another phone\'s change arrives', await p.locator('#zoomer [data-pill="9"]').count() === 1, '');

    /* ── 3. a meal planned while it is stopped ───────────────────────── */
    await tab(p, '#planNav, #pvRecipes'); await require('./_recipe-form.js').week(p);
    await p.evaluate(() => window.__stop(true));
    const day = await p.evaluate(() => { const d = [...document.querySelectorAll('.pdmore[data-pd]')].pop(); return d && d.dataset.pd; });
    await tab(p, `.pdmore[data-pd="${day}"]`, 900);
    await p.locator('#prList .rwopen', { hasText: 'Curry' }).first().click(); await p.waitForTimeout(3500);
    const plan = await p.evaluate(() => (window.__srv()['lists/v101'] || {}).plan || {}), b1 = await st(p);
    ok('a meal planned on a stopped client is saved by the next one', ((plan.days || {})[day] || []).some(e => e.rid === 'r1') && b1.clients === 3, JSON.stringify({ day, days: plan.days, b1 }));
    ok('…and still shows on the page', await p.locator(`.pchip[data-pchip^="${day}|"]`).count() === 1, '');
    await ctx.close();

    /* ── 4. two windows ──────────────────────────────────────────────── */
    ctx = await open(); p = await win(ctx); const q = await win(ctx);
    const c1 = await st(p), c2 = await st(q);
    ok('a second window: the older lets its client go and says the list is open in another window', c1.ended === 1 && /open in another window/.test(c1.note) && !c2.note && c2.ended === 0, JSON.stringify({ c1, c2 }));
    if (out) await p.screenshot({ path: out });
    await tick(q, '2');
    await tab(p, '#asideUse', 1200);
    const d1 = await st(p), d2 = await st(q);
    ok('Use this one takes the list back, and the other window steps aside', !d1.note && d1.clients === 2 && /open in another window/.test(d2.note) && d2.ended === 1, JSON.stringify({ d1, d2 }));
    await tick(p, '1');
    const t1 = await item(p, '1'), t2 = await item(p, '2');
    ok('…with the ticks of both windows on the server', t1.checked === true && t2.checked === true, JSON.stringify({ t1, t2 }));
    const look = (w, hidden) => w.evaluate(h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
    await look(q, true); await p.waitForTimeout(200); await look(q, false); await p.waitForTimeout(1000);
    const e1 = await st(q);
    ok('a window put away and looked at again takes the list back by itself', !e1.note && e1.clients === 2, JSON.stringify(e1));
    await tick(q, '3');
    ok('…and saves', (await item(q, '3')).checked === true, '');
    await ctx.close();

    /* ── 5. it does not go round for ever ────────────────────────────── */
    ctx = await open(); p = await win(ctx);
    for (let k = 0; k < 6; k++) { await p.evaluate(() => window.__stop()); await p.waitForTimeout(2300); }
    const g = await st(p);
    ok('a client that keeps stopping is replaced 5 times, without the kept copy from the third; then the header says Not saved yet', g.clients === 6 && g.kind === 'memory' && g.warn, JSON.stringify(g));
    await p.evaluate(() => { const now = Date.now; Date.now = () => now() + 11 * 60000; }); await tick(p, '1'); await p.waitForTimeout(800);
    const g2 = await st(p); await tick(p, '2');
    ok('…and ten minutes later the next save tries again: it reaches the server and the header says nothing', g2.clients === 7 && !g2.warn && (await item(p, '1')).checked === true && (await item(p, '2')).checked === true, JSON.stringify({ g2, i1: await item(p, '1') }));
    await ctx.close();

    /* ── 6. what the report says ─────────────────────────────────────── */
    ctx = await open(); p = await win(ctx); posts.length = 0;
    await p.evaluate(() => { const er = (msg, n) => { const e = new Error(msg); e.stack = Array.from({ length: n }, (_, i) => 'fn' + i + '@https://x.example/a.js?list=secret:1:' + i).join('\n'); return e; };
      setTimeout(() => { throw er('FIRESTORE INTERNAL ASSERTION FAILED: test', 9); }, 0); setTimeout(() => { throw er('plain v373', 9); }, 50); }); await p.waitForTimeout(900);
    const lines = re => { const x = posts.find(b => b.kind === 'crash' && re.test(b.text)); return x ? x.text.split('\n').slice(1) : []; };
    const l1 = lines(/ASSERTION/), l2 = lines(/plain v373/);
    ok('the report of such an error carries its first six stack lines, any other its first, never the list code or a host', l1.length === 6 && l2.length === 1 && !/secret|example/.test(JSON.stringify(posts)), JSON.stringify({ l1, l2 }));
    await ctx.close();
  } catch (e) { ok('browser part ran to the end', false, e.message.slice(0, 400)); }
  finally { if (browser) await browser.close(); }

  const app = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8'), fr = fs.readFileSync(path.join(ROOT, 'js', 'i18n.js'), 'utf8');
  ok('ml_dbwin is in both exclusion lists (an appearance slot never wipes it)', (app.match(/\|ml_dbwin\$[|)]/g) || []).length === 2, '');
  ok('the new words have their French', ['Market List is open in another window', 'Only one window at a time saves to your list.', 'Use this one'].every(k => fr.includes('"' + k + '":')), '');
  ok('no console errors but the ones made here', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  let bad = 0; results.forEach(([n, c, x]) => { if (!c) bad++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : '   ' + x}`); });
  console.log(`${results.length - bad}/${results.length} checks passed`); process.exit(bad ? 1 : 0);
})();
