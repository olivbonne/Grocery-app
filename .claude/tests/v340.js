/* v3.40 — the household (December 2026): drawings "closer to the real thing" (steak with fat on one side, two slices of mozzarella
   under a tied ball, a real duck on two legs, a roast chicken, garlic cloves, dates, and the audit's other redraws); and "can we get
   even more precise location?" for two shops a few metres apart in one market.

   WHAT THESE CHECKS HAVE TO PROVE:
   - steak, mozzarella, duck, whole chicken, garlic cloves and dates draw the v3.40 drawings;
   - two saved shops closer together than the phone's accuracy: the app asks "Which shop are you at?" with both; the pick is used,
     remembered for the visit (no question after a reload), and teaches that shop's spot (moved toward the reading, counted);
   - while it is unsure, a cart ticked at the other shop is not finished (v2.10's auto-finish waits for a sure answer);
   - saving a shop's spot here keeps a neighbouring shop's spot (v1.28 wiped any within 120 m);
   - no console error. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: what the ⋯ held is reached where it is now
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c) => ({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [] });
const A = { lat: -37.95000, lng: 145.10000 }, B = { lat: -37.95000, lng: 145.10011 };   // ~10 m apart, away from the built-in shops   // ~10 m apart
const STORES = [{ id: 'sa', name: 'Asian grocer', aisles: [] }, { id: 'sb', name: 'Fruit stall', aisles: [] }];
async function page(browser, port, errors, ls, items, geo) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...(geo ? { geolocation: geo, permissions: ['geolocation'] } : {}) });
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
  const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
  pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy/i.test(t)) return; errors.push(t.slice(0, 160)); });
  pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
  const base = { ml_cache_v101: JSON.stringify({ items, buyAgain: [], baTomb: {}, stores: STORES, storeMeta: {}, members: ["O"], name: "Groceries", v: 2, mv: 2 }),
    ml_lists: JSON.stringify([{ code: "v101", name: "Groceries" }]), ml_lastlist: "v101", ml_me: "O", ml_optcoll: "[]", ml_shop: "1", ml_appmig163: "1", ml_onb: JSON.stringify({ done: 1 }),
    ml_nosmall: "1", ml_largecols: "3", ml_displays: JSON.stringify({ shop: "large" }), ml_caton: "0", ...ls };
  await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return; const o=${JSON.stringify(base)}; for(const k in o) localStorage.setItem(k,o[k]); })()`);
  await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1800);
  return { pg, ctx }; }
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    /* 1. drawings */
    const want = { Steak: 'steak', Mozzarella: 'mozzarella', Duck: 'duck', 'Whole chicken': 'wholechicken', 'Peeled garlic': 'garlicclove', Dates: 'dates' };
    let { pg, ctx } = await page(browser, port, errors, {}, Object.keys(want).map((n, i) => it('d' + i, n, 'others')));
    const ic = await pg.evaluate(async want => { const { DRAWN } = await import('/js/data/drawings.js'); const out = {};
      for (const t of document.querySelectorAll('#zoomer .pill.tile')) { const n = t.querySelector('.pname').textContent.trim(), p = t.querySelector('svg.ill .if');
        if (want[n]) out[n] = p && p.getAttribute('d') === DRAWN[want[n]].front ? 'ok' : 'other'; }
      out._duck = DRAWN.duck.front.startsWith('M6 19c3 1 7 3 10 5'); out._steak = DRAWN.steak.detail.startsWith('M8.5 20c3-5'); return out; }, want);
    ok('steak, mozzarella, duck, whole chicken, garlic cloves and dates draw the v3.40 drawings', Object.keys(want).every(n => ic[n] === 'ok') && ic._duck && ic._steak, JSON.stringify(ic));
    await ctx.close();
    /* 2. two shops closer than the phone can tell: the app asks */
    const locs = JSON.stringify({ sa: { lat: A.lat, lng: A.lng }, sb: { lat: B.lat, lng: B.lng } });
    const here = { latitude: A.lat, longitude: A.lng + 0.00004, accuracy: 20 };   // ~3.5 m from A, ~6.5 m from B
    ({ pg, ctx } = await page(browser, port, errors, { ml_store: 'auto', ml_useloc: '1', ml_storelocs: locs, ml_sorts: JSON.stringify({ shop: 'location' }) }, [it('1', 'Bananas', 'fruit'), Object.assign(it('2', 'Milk', 'dairy'), { checked: true, checkedAt: Date.now(), checkedStore: 'sb', checkedBy: 'O' })], here));   // ticked at Fruit stall: a guess must not finish this cart
    await pg.waitForTimeout(9000);
    const q = await pg.evaluate(() => ({ box: !!document.getElementById('locChoose'), chips: [...document.querySelectorAll('[data-locpick]')].map(b => b.textContent.trim()) }));
    ok('two shops closer together than the phone can tell: "Which shop are you at?" with both', q.box && q.chips.join('|') === 'Asian grocer|Fruit stall', JSON.stringify(q));
    const fin = await pg.evaluate(() => (JSON.parse(localStorage.getItem('ml_cache_v101')).items || []).filter(i => i.checked).map(i => i.name));
    ok('…and a cart ticked at the other of the two is not finished on a guess', fin.join() === 'Milk', JSON.stringify(fin));
    if (out) await pg.screenshot({ path: out });
    await pg.click('[data-locpick="sa"]'); await pg.waitForTimeout(500);
    const p = await pg.evaluate(() => ({ box: !!document.getElementById('locChoose'), loc: (document.querySelector('#topfix .hshop') || {}).textContent || '', pick: JSON.parse(localStorage.getItem('ml_locpick') || '{}').id, spot: JSON.parse(localStorage.getItem('ml_storelocs')).sa }));
    ok('…the pick is used (the header says Asian grocer) and the question goes', !p.box && /Asian grocer/.test(p.loc) && p.pick === 'sa', JSON.stringify(p));
    ok('…and it teaches that shop\'s spot: moved toward the reading, counted', p.spot && p.spot.n === 2 && p.spot.lng > A.lng && p.spot.lng < A.lng + 0.00004, JSON.stringify(p.spot));
    await pg.reload(); await pg.waitForTimeout(9000);
    const r = await pg.evaluate(() => ({ box: !!document.getElementById('locChoose'), loc: (document.querySelector('#topfix .hshop') || {}).textContent || '' }));
    ok('…remembered for the visit: no question after a reload, still Asian grocer', !r.box && /Asian grocer/.test(r.loc), JSON.stringify(r));
    await ctx.close();
    /* 3. saving a shop's spot keeps a neighbour's */
    ({ pg, ctx } = await page(browser, port, errors, { ml_store: 'sb', ml_storelocs: JSON.stringify({ sa: { lat: A.lat, lng: A.lng } }) }, [it('1', 'Bananas', 'fruit')], { latitude: B.lat, longitude: B.lng, accuracy: 8 }));
    await openSettings(pg, true); await pg.waitForTimeout(800);
    await pg.evaluate(() => document.querySelector('#optShops').click()); await pg.waitForTimeout(400); await pg.locator('[data-shgo]:has-text("Fruit stall")').click(); await pg.waitForTimeout(300); await pg.locator('#shHere, #shPlace').first().click(); await pg.waitForTimeout(9000);   /* SUPERSEDED by v4.11: on the shop's own page */
    const k = await pg.evaluate(() => JSON.parse(localStorage.getItem('ml_storelocs')));
    ok('saving Fruit stall\'s spot 10 m away keeps Asian grocer\'s (v1.28 wiped it)', k.sa && k.sb && Math.abs(k.sb.lng - 145.10011) < 0.00001, JSON.stringify(k));
    await ctx.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
