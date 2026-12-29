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
const DAY = 86400000, key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/* the seven days of a week, Monday first; `now` is the day the app thinks it is */
const week = (now, off) => { const m = new Date(now); m.setHours(12, 0, 0, 0); m.setDate(m.getDate() - (m.getDay() + 6) % 7 + off * 7); return Array.from({ length: 7 }, (_, i) => key(new Date(m.getTime() + i * DAY))); };
module.exports = async function start() {
  const [port, out] = process.argv.slice(2), results = [], errors = [], browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 300)]);
  const open = async (o = {}) => { const ctx = await browser.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, serviceWorkers: 'block', hasTouch: true, ...(o.geo ? { geolocation: o.geo, permissions: ['geolocation'] } : {}) }); if (o.map) await ctx.route('**/js/data/shopmap.js*', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: o.map }));
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: o.fs && /firestore/.test(r.request().url()) ? o.fs : !o.email ? STUB : /firebase-auth\.js/.test(r.request().url()) ? AUTH : FSTUB })); await ctx.route('**/api/**', r => r.fulfill({ status: 503, body: '{}' }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(6000); if (o.now) await pg.clock.setSystemTime(new Date(o.now));
    pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|Content Security Policy|service ?worker/i.test(m.text())) errors.push(m.text().slice(0, 160)); }); pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
    if (o.email) await pg.addInitScript(o => { window.__email = o.email; window.__acct = o.acct || null; }, o);
    await pg.addInitScript(o => { if (localStorage.getItem('ml_me')) return;
      const L = { ml_cache_v101: JSON.stringify({ items: o.items || [], buyAgain: o.regs || [], baTomb: {}, stores: [], storeMeta: {}, members: ['O', 'P'], name: 'Groceries', v: 2, mv: 2, ...(o.cats ? { categories: o.cats } : {}), plan: { days: o.days || {}, saved: o.saved || [], recipes: o.recipes || [], ...(o.cols ? { cols: o.cols } : {}) }, ...(o.state || {}) }), ml_lists: JSON.stringify([{ code: 'v101', name: 'Groceries' }]),
        ml_lastlist: 'v101', ml_me: 'O', ml_shop: '0', ml_appmig163: '1', ml_onb: '{"done":1}', ml_installhint: '1', ml_theme: o.dark ? 'dark' : 'light', ml_units: 'metric', ...(o.fr ? { ml_lang: 'fr' } : {}), ...(o.ls || {}) };
      for (const k in L) localStorage.setItem(k, L[k]); }, o);
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500);
    if (o.at !== 'shop') { await pg.evaluate(() => document.querySelector('#planNav').click()); await pg.waitForTimeout(700); if (o.at === 'week') { await pg.locator('#pvWeek').click(); await pg.waitForTimeout(250); } }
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
  return { ok, open, done, errors, week, key };
};
module.exports.rec = (id, name, o) => Object.assign({ id, name, emoji: '', servings: 4, src: '', pic: '', course: 'main', steps: ['Cook.'], ing: [{ name: 'carrots', cat: 'vegetable', qty: 1, weight: '500 g' }] }, o);
module.exports.week = week; module.exports.key = key;
