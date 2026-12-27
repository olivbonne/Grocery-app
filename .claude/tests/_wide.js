/* Does anything in Settings run past its frame? For every page of Settings and every part of Advanced look (each slider in Sliders too): any element whose
   right edge is past its card (or the screen), and any box that hides what does not fit it. v3.74: "all the sliders come out of the screen" — v372 looked only at
   the everyday pages, and only at the edge of the screen.
   walk(page, note): goes through the pages; returns ["page: element"]. Run alone: node _wide.js <port> (any version since v3.49). */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const over = page => page.evaluate(() => { const out = new Set(), P = document.querySelector('.optpage'); if (!P) return ['no page'];
  for (const e of P.querySelectorAll('*')) { if (!e.getClientRects().length || e.closest('svg') && e.tagName !== 'svg') continue; const r = e.getBoundingClientRect(); if (r.width < 1 || e.matches('.colcustom, .wallcustom')) continue;   /* the colour picker's swatch hides its own field on purpose */
    const c = e.parentElement.closest('.optcell, .optrow, .optpage'), cr = c.getBoundingClientRect(), s = getComputedStyle(e);
    const name = () => (e.id ? '#' + e.id : '') + '.' + String(e.className && e.className.baseVal === undefined ? e.className : '').trim().replace(/\s+/g, '.') + ' "' + e.textContent.trim().replace(/\s+/g, ' ').slice(0, 26) + '"';
    if (r.right > Math.min(cr.right, innerWidth) + 1) out.add('past ' + Math.round(r.right - Math.min(cr.right, innerWidth)) + 'px ' + name());
    else if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && s.overflowX !== 'visible' && s.textOverflow !== 'ellipsis' && e.tagName !== 'INPUT') out.add('hides ' + (e.scrollWidth - e.clientWidth) + 'px ' + name()); }
  return [...out].slice(0, 5); });
async function walk(page, o) { const bad = [], shot = (o && o.shot) || (async () => {}); const go = async s => { await page.evaluate(s => { const e = document.querySelector(s); if (e) e.click(); }, s); await page.waitForTimeout(260); };
  const see = async n => { const x = await over(page); if (x.length) bad.push(n + ': ' + x.join(', ')); await shot(n); };
  const home = () => openSettings(page, true);
  if (!(o && o.advanced)) for (const s of ['Look', 'Shopping', 'Planning', 'Account', 'Help']) { await home(); await go(`.optsect[data-sect="${s}"]`);
    for (let f, i = 0; i < 20 && (f = await page.evaluate(() => (([...document.querySelectorAll('[data-optfold][aria-expanded="false"]')].find(e => e.getClientRects().length) || { dataset: {} }).dataset.optfold))); i++) await go(`[data-optfold="${f}"]`);   // every fold, those inside another too
    if (s === 'Help') await go('#optDiagFold'); await see(s);
    for (const sub of await page.evaluate(() => [...document.querySelectorAll('.optgrpbody .optgo[data-optgo], #optPrivacy')].filter(e => e.getClientRects().length).map(e => e.dataset.optgo || 'Privacy'))) { await go(sub === 'Privacy' ? '#optPrivacy' : `.optgo[data-optgo="${sub}"]`); if (sub === 'Privacy') await page.waitForTimeout(500); await see(s + ' › ' + sub); await go('#lookBack'); } }
  await home(); await go('.optsect[data-sect="Look"]'); await go('#optLook');
  for (const a of ['page', 'bars', 'plus', 'sheets']) { await go(`[data-lk-area="${a}"]`); await see('Advanced look › ' + a);
    if (a === 'sheets') for (const k of ['smart', 'add', 'card', 'other', 'edit']) { await go(`[data-lk-sheet="${k}"]`); await see('Advanced look › Sliders › ' + k); } }
  await home(); await go('.optsect[data-sect="Look"]'); await go('#optTileLook'); for (const a of ['tiles', 'heads']) { await go(`[data-lk-area="${a}"]`); await see('Advanced tile look › ' + a); }   // v3.75; v3.92: from Look
  return bad; }
module.exports = { over, walk };
if (require.main === module) (async () => {
  const { chromium } = require(require.resolve('playwright', { paths: [__dirname, process.cwd(), '/opt/node22/lib/node_modules', '/tmp'] }));
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const STUB = 'export const initializeApp=()=>({});export const getFirestore=()=>({});export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});export const persistentMultipleTabManager=()=>({});export const persistentSingleTabManager=()=>({});export const memoryLocalCache=()=>({});export const terminate=async()=>{};export const doc=()=>({});export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};';
  for (const w of [360, 390]) { const c = await b.newContext({ viewport: { width: w, height: 844 }, serviceWorkers: 'block' }); await c.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB })); const p = await c.newPage();
    await p.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return; localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2 })); localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); })()`);
    await p.goto(`http://127.0.0.1:${process.argv[2]}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2000);
    console.log(w + ' wide\n  ' + ((await walk(p, { advanced: true })).join('\n  ') || 'nothing past its frame')); await c.close(); }
  await b.close(); })();
