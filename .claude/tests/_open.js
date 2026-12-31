/* One way to open the app on a made-up list, for the suites of v4.11's new pages (v411e, v411f, v411g): an iPhone-sized page, no database, no network but the app's own files. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
/* with `email`: signed in, the account's record in window.__acct, what is written to it in t_writes (as in v271) */
const FSTUB = STUB.replace('export const doc=()=>({});', "export const doc=(db,...p)=>({ path:p.join('/') });").replace('export const onSnapshot=()=>()=>{};', `export const onSnapshot=(ref,a,b)=>{ const cb=typeof a==='function'?a:b; if(ref && /^users/.test(ref.path||'')) setTimeout(()=>cb({ exists:()=>!!window.__acct, data:()=>window.__acct }), 50); return ()=>{}; };`)
  .replace('export const setDoc=async()=>{};', `export const setDoc=async(ref,d)=>{ if(ref && /^users/.test(ref.path||'')){ const a=JSON.parse(localStorage.getItem('t_writes')||'[]'); a.push(d); localStorage.setItem('t_writes', JSON.stringify(a)); } };`);
const AUTH = `export const indexedDBLocalPersistence={}, browserLocalPersistence={}; const A={ currentUser:null };
export function initializeAuth(){ A.currentUser={ uid:'u1', email:window.__email, isAnonymous:false, getIdToken:async()=>'t' }; return A; }
export function onAuthStateChanged(a,f){ setTimeout(()=>f(A.currentUser),0); return ()=>{}; } export async function signInAnonymously(){ return { user:A.currentUser }; } export async function signOut(){ A.currentUser=null; }`;
/* with `db`: a small database shared by every page opened with it (a phone each, in contexts of their own), kept here in node: { path: record }; `uid` is who the page is. db.no(path, uid): a refused write */
const DBFS = `const C=x=>JSON.parse(JSON.stringify(x)), L=[], pend={}, last={}, deep=(a,b)=>{ const o={...a}; for(const k in b) o[k]=b[k] && typeof b[k]==='object' && !Array.isArray(b[k]) && o[k] && typeof o[k]==='object' ? deep(o[k],b[k]) : b[k]; return o; }; let D=null; const boot=window.__dbAll().then(d=>{ D=d; }); window.__dbSet=(p,d)=>{ if(!D) return; if(pend[p]){ last[p]=d; return; } if(d) D[p]=d; else delete D[p]; L.filter(l=>l.p===p || l.p===p.split('/').slice(0,-1).join('/')).forEach(l=>l.go()); };
export const initializeApp=()=>({});export const getFirestore=()=>({});export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});export const persistentMultipleTabManager=()=>({}); const M={hasPendingWrites:false,fromCache:false};
export const doc=(db,...p)=>({path:p.join('/')}), collection=(db,...p)=>({path:p.join('/'),many:true}); const snap=p=>({id:p.split('/').pop(),exists:()=>!!D[p],data:()=>C(D[p]||null),metadata:M}), all=p=>({metadata:M,docs:Object.keys(D).filter(k=>k.startsWith(p+'/') && !k.slice(p.length+1).includes('/')).map(snap)});
all.x=1; export const onSnapshot=(r,a,b)=>{ const f=typeof a==='function'?a:b, l={p:r.path,go:()=>f(r.many?all(r.path):snap(r.path))}; if(r.many && !/^shares/.test(r.path)) return ()=>{}; L.push(l); boot.then(()=>setTimeout(l.go,0)); return ()=>{ const i=L.indexOf(l); if(i>=0) L.splice(i,1); }; };
export const setDoc=async(r,d,o)=>{ const p=r.path; d=C(d); if(D) D[p]=o&&o.mergeFields?{...D[p],...d}:o&&o.merge?deep(D[p]||{},d):d; pend[p]=(pend[p]||0)+1; await boot; const e=await window.__dbPut(p,d,o||null); pend[p]--; if(!pend[p] && p in last){ const x=last[p]; delete last[p]; window.__dbSet(p,x); } if(e) throw Object.assign(new Error(e),{code:e}); }, deleteDoc=async r=>{ await boot; await window.__dbPut(r.path,null,null); };
export const getDocFromServer=async r=>{ await boot; return snap(r.path); }, getDoc=getDocFromServer; export const runTransaction=async(db,f)=>{ await boot; const w=[], v=await f({ get:async r=>snap(r.path), set:(...x)=>w.push(x) }); for(const x of w) await setDoc(...x); return v; };export default {};`;
const deep = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && o[k] && typeof o[k] === 'object' ? deep(o[k], b[k]) : b[k]; return o; };
async function joinDb(pg, o) { const db = o.db, P = db.pages = db.pages || []; db.d = db.d || {}; P.push(pg); await pg.addInitScript(u => { window.__uid = u; }, o.uid || 'u1'); const own = {}, open = p => db.all || /^shares/.test(p);   // every test phone's list has the same code, so only what is shared goes between them, unless db.all
  await pg.exposeFunction('__dbAll', () => ({ ...own, ...db.d }));
  await pg.exposeFunction('__dbPut', (p, d, how) => { const S = open(p) ? db.d : own; (db.w = db.w || []).push([o.uid || 'u1', p, d && Object.keys(d).join()]); if (db.no && db.no(p, o.uid || 'u1')) return 'permission-denied'; if (!d) delete S[p]; else S[p] = how && how.mergeFields ? { ...S[p], ...d } : how && how.merge ? deep(S[p] || {}, d) : d;
    (open(p) ? P : [pg]).forEach(x => { if (!x.isClosed()) x.evaluate(([p, d]) => window.__dbSet && window.__dbSet(p, d), [p, S[p] || null]).catch(() => {}); }); return ''; }); }
const DAY = 86400000, key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/* the seven days of a week, Monday first; `now` is the day the app thinks it is */
const week = (now, off) => { const m = new Date(now); m.setHours(12, 0, 0, 0); m.setDate(m.getDate() - (m.getDay() + 6) % 7 + off * 7); return Array.from({ length: 7 }, (_, i) => key(new Date(m.getTime() + i * DAY))); };
module.exports = async function start() {
  const [port, out] = process.argv.slice(2), results = [], errors = [], browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--overscroll-history-navigation=0'] });   // a swipe from the edge is the browser's own Back in a full Chromium (GitHub's): it left the page v411i was testing
  const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 300)]);
  const open = async (o = {}) => { const ctx = await browser.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, serviceWorkers: 'block', hasTouch: true, ...(o.geo ? { geolocation: o.geo, permissions: ['geolocation'] } : {}) }); if (o.map) await ctx.route('**/js/data/shopmap.js*', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: o.map }));
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: o.db && /firestore|auth\.js/.test(r.request().url()) ? (/firestore/.test(r.request().url()) ? DBFS : AUTH.replace("uid:'u1', email:window.__email, isAnonymous:false", 'uid:window.__uid, isAnonymous:true')) : o.fs && /firestore/.test(r.request().url()) ? o.fs : !o.email ? STUB : /firebase-auth\.js/.test(r.request().url()) ? AUTH : FSTUB })); await ctx.route('**/api/**', r => r.fulfill({ status: 503, body: '{}' }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(6000); if (o.now) await pg.clock.setSystemTime(new Date(o.now));
    pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|Content Security Policy|service ?worker/i.test(m.text())) errors.push(m.text().slice(0, 160)); }); pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
    if (o.db) await joinDb(pg, o);
    if (o.email) await pg.addInitScript(o => { window.__email = o.email; window.__acct = o.acct || null; }, o);
    await pg.addInitScript(o => { if (localStorage.getItem('ml_me')) return;
      const L = { ml_cache_v101: JSON.stringify({ items: o.items || [], buyAgain: o.regs || [], baTomb: {}, stores: [], storeMeta: {}, members: ['O', 'P'], name: 'Groceries', v: 2, mv: 2, ...(o.cats ? { categories: o.cats } : {}), plan: { days: o.days || {}, saved: o.saved || [], recipes: o.recipes || [], ...(o.cols ? { cols: o.cols } : {}) }, ...(o.state || {}) }), ml_lists: JSON.stringify([{ code: 'v101', name: 'Groceries' }]),
        ml_lastlist: 'v101', ml_me: 'O', ml_shop: '0', ml_appmig163: '1', ml_onb: '{"done":1}', ml_installhint: '1', ml_theme: o.dark ? 'dark' : 'light', ml_units: 'metric', ...(o.fr ? { ml_lang: 'fr' } : {}), ...(o.ls || {}) };
      for (const k in L) localStorage.setItem(k, L[k]); }, o);
    await pg.goto(`http://127.0.0.1:${port}${o.url || '/index.html?list=v101'}`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500);
    if (o.at !== 'shop' && !o.url) { await pg.evaluate(() => document.querySelector('#planNav').click()); await pg.waitForTimeout(700); if (o.at === 'week') { await pg.locator('#pvWeek').click(); await pg.waitForTimeout(250); } }
    pg.state = () => pg.evaluate(() => JSON.parse(localStorage.getItem('ml_cache_v101'))); pg.plan = async () => (await pg.state()).plan;
    pg.words = s => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s);
    pg.all = s => pg.evaluate(s => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s+/g, ' ').trim()), s);
    pg.has = s => pg.evaluate(s => !!document.querySelector(s), s);
    pg.tap = async s => { await pg.locator(s).first().click(); await pg.waitForTimeout(150); };
    pg.undo = async () => { await pg.locator('#undoBtn').click(); await pg.waitForTimeout(150); };
    pg.wide = () => pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    pg.shot = async n => { if (out) await pg.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }); };
    return pg; };
  const done = async () => { ok('no page errors', !errors.length, errors.join(' | ')); await browser.close(); let bad = 0; for (const [n, c, x] of results) { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : '  -> ' + x)); }
    console.log(`${results.length - bad}/${results.length} passed`); process.exit(bad ? 1 : 0); };
  process.once('unhandledRejection', e => { ok('the suite ran to its end', false, String(e && e.stack || e).replace(/\u001b\[\d+m/g, '').split('\n').filter(l => /Error|waiting for|intercepts|tests\//.test(l)).slice(0, 4).join(' / ')); done(); });
  return { ok, open, done, errors, week, key };
};
module.exports.rec = (id, name, o) => Object.assign({ id, name, emoji: '', servings: 4, src: '', pic: '', course: 'main', steps: ['Cook.'], ing: [{ name: 'carrots', cat: 'vegetable', qty: 1, weight: '500 g' }] }, o);
module.exports.week = week; module.exports.key = key;
