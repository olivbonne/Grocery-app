/* v3.39 — the household's picks (December 2026): the icon audit (a duck for duck, a sheep for mutton, 39 names onto drawings the
   app has, crab / tin / seaweed drawn); Card and Receipt as buttons beside the shop's name (the card still drops from the top);
   the + sheet's option B (the bars step aside, the tile stays bright above the sheet); "Wrong card?" at a shop.

   WHAT THESE CHECKS HAVE TO PROVE:
   - names from the audit get their drawing (duck, mutton → sheep, crab, nori → seaweed, canned → tin, wraps → tortilla,
     bak choy → bok choy, cod → fish, panadol → pills) — the tile's icon is that drawing;
   - at a shop with a card: Card and Receipt beside its name; Card drops the card panel, again puts it away; no receipt panel;
   - a card is not tied to a shop by a word every market shares: Market Place Fresh does not show at Dandenong market;
   - "Wrong card?" lists the cards; picking one ties it, and only it, to this shop; "No card at this shop" removes the Card button;
   - the + sheet: while an item is set, the top bar is hidden, a spotlight frames its tile, the tile is above the sheet, the
     search bar keeps the keyboard; typing on puts everything back;
   - an app left open for long (the household: an iPhone showed a months-old copy until it was closed): coming back after a
     minute in the background with a newer version live, it reloads itself; with a sheet open it shows "Update ready" instead;
   - no console error. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c) => ({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [] });
async function page(browser, port, errors, ls, items) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
  const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
  pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource/i.test(t)) return; errors.push(t.slice(0, 160)); });
  pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
  const base = { ml_cache_v101: JSON.stringify({ items, buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ["O"], name: "Groceries", v: 2, mv: 2 }),
    ml_lists: JSON.stringify([{ code: "v101", name: "Groceries" }]), ml_lastlist: "v101", ml_me: "O", ml_shop: "1", ml_addpos: "center" /* v3.86: the wide button, a choice now; SUPERSEDED only as the default */, ml_appmig163: "1", ml_onb: JSON.stringify({ done: 1 }),
    ml_nosmall: "1", ml_largecols: "3", ml_displays: JSON.stringify({ shop: "large" }), ml_caton: "0", ...ls };
  await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return; const o=${JSON.stringify(base)}; for(const k in o) localStorage.setItem(k,o[k]); })()`);
  await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1400);
  return pg; }
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    /* 1. icons */
    const want = { Duck: 'duck', Mutton: 'sheep', Crab: 'crab', Nori: 'seaweed', Canned: 'tin', Wraps: 'tortilla', 'Bak choy': 'bokchoy', Cod: 'fish', Panadol: 'pills' };
    let pg = await page(browser, port, errors, {}, Object.keys(want).map((n, i) => it('d' + i, n, 'others')));
    const ic = await pg.evaluate(async want => { const { DRAWN } = await import('/js/data/drawings.js'); const out = {};
      for (const t of document.querySelectorAll('#zoomer .pill.tile')) { const n = t.querySelector('.pname').textContent.trim(), p = t.querySelector('svg.ill .if');
        out[n] = p && DRAWN[want[n]] && p.getAttribute('d') === DRAWN[want[n]].front ? 'ok' : (p ? 'other' : 'none'); } return out; }, want);
    ok('the audit names get their drawing (duck, mutton → sheep, crab, nori → seaweed, canned → tin, wraps → tortilla, bak choy, cod → fish, panadol → pills)', Object.keys(want).every(n => ic[n] === 'ok'), JSON.stringify(ic));
    await pg.close();
    /* 2. a shop with a card: Card and Receipt beside its name */
    const cards = [{ id: 'c1', name: 'Flybuys', chain: 'coles', num: '6014355500000000', stores: ['dand'] }, { id: 'c2', name: 'Everyday Rewards', chain: 'woolworths', num: '9355000000000000' }];
    pg = await page(browser, port, errors, { ml_store: 'dand', ml_cards: JSON.stringify(cards) }, [it('1', 'Bananas', 'fruit')]);
    const a = await pg.evaluate(() => ({ card: !!document.querySelector('#topfix #tcCard'), rc: !!document.querySelector('#topfix #tcRcpt'), panel: !!document.getElementById('cardNudge'), rcPanel: !!document.getElementById('rcNudge') }));
    ok('at a shop with a card: Card and Receipt beside its name, no panel yet', a.card && a.rc && !a.panel && !a.rcPanel, JSON.stringify(a));
    if (out) await pg.screenshot({ path: out });
    await pg.click('#tcCard'); await pg.waitForTimeout(400);
    const b = await pg.evaluate(() => ({ panel: !!document.getElementById('cardNudge'), name: (document.querySelector('#cardNudge .cardband-n') || {}).textContent || '', on: document.getElementById('tcCard').classList.contains('on') }));
    await pg.click('#tcCard'); await pg.waitForTimeout(400);
    const b2 = await pg.evaluate(() => !!document.getElementById('cardNudge'));
    ok('Card drops the card panel from the top (Flybuys), Card again puts it away', b.panel && b.name === 'Flybuys' && b.on && !b2, JSON.stringify(b) + ' ' + b2);
    /* 4. Wrong card? */
    await pg.click('#tcCard'); await pg.waitForTimeout(300); await pg.click('#cardWrong'); await pg.waitForTimeout(300);
    const w = await pg.evaluate(() => [...document.querySelectorAll('#cardNudge [data-card-use]')].map(x => x.textContent.trim()));
    ok('"Wrong card?" lists the cards', w.join('|') === 'Flybuys|Everyday Rewards', JSON.stringify(w));
    await pg.click('#cardNudge [data-card-use="c2"]'); await pg.waitForTimeout(400);
    const w2 = await pg.evaluate(() => ({ name: (document.querySelector('#cardNudge .cardband-n') || {}).textContent || '', st: JSON.parse(localStorage.getItem('ml_cards')).map(c => c.name + ':' + (c.stores || []).join(',')) }));
    ok('…picking Everyday Rewards ties it, and only it, to this shop', w2.name === 'Everyday Rewards' && w2.st.join('|') === 'Flybuys:|Everyday Rewards:dand', JSON.stringify(w2));
    await pg.click('#cardWrong'); await pg.waitForTimeout(300); await pg.click('#cardNudge #cardNudgeNone'); await pg.waitForTimeout(400);
    const w3 = await pg.evaluate(() => ({ card: !!document.getElementById('tcCard'), rc: !!document.getElementById('tcRcpt') }));
    /* SUPERSEDED by v3.89: the Card and Receipt buttons are always there (the household: "a quick button to show the cards regardless of whether I'm at the shop"). Still protects: that shop's
       card no longer comes down: the button opens the cards */
    await pg.click('#tcCard'); await pg.waitForTimeout(500);
    ok('…after "No card at this shop" the button shows My cards, not a card for this shop', w3.card && w3.rc && await pg.evaluate(() => !document.getElementById('cardNudge') && !!document.getElementById('cardSheet')), JSON.stringify(w3));
    await pg.close();
    /* 3. no tie by a word every market shares */
    pg = await page(browser, port, errors, { ml_store: 'dmkt', ml_cards: JSON.stringify([{ id: 'm1', name: 'Market Place Fresh', num: '123456789' }]) }, [it('1', 'Bananas', 'fruit')]);
    await pg.click('#tcCard'); await pg.waitForTimeout(400);
    const m = await pg.evaluate(() => ({ card: !!document.getElementById('cardNudge') /* v3.89: the button is always there; what it must not do is offer this card as the market's */, loc: (document.querySelector('#topfix .hshop') || {}).textContent || '' }));
    ok('Market Place Fresh does not show at Dandenong market ("market" ties nothing)', !m.card && /Dandenong market/.test(m.loc), JSON.stringify(m));
    await pg.close();
    /* 5. the + sheet, option B */
    const many = ['Prune', 'Strawberry', 'Watermelon', 'Bok choy', 'Carrot', 'Coriander', 'Lemongrass', 'Milk', 'Butter', 'Yogurt', 'Eggs', 'Cheese', 'Ginger', 'Garlic'].map((n, i) => it('m' + i, n, 'fruit'));
    pg = await page(browser, port, errors, {}, many);
    await pg.click('#shopAddFab'); await pg.waitForTimeout(1500); await pg.keyboard.type('oranges'); await pg.waitForTimeout(600); await pg.click('[data-add-typed]'); await pg.waitForTimeout(1500);
    const s = await pg.evaluate(() => { const g = document.querySelector('#app .aeglow'), as = document.getElementById('addSheet'), sp = document.getElementById('aeSpot');
      return { lift: document.documentElement.classList.contains('aelift'), top: getComputedStyle(document.getElementById('topfix')).opacity, spot: !!sp, fits: !!(g && sp && Math.abs(sp.getBoundingClientRect().top - g.getBoundingClientRect().top) < 2),
        above: !!(g && g.getBoundingClientRect().bottom <= as.getBoundingClientRect().top && g.getBoundingClientRect().top >= 0), act: document.activeElement && document.activeElement.id }; });
    ok('the + sheet: the top bar steps aside, a spotlight frames the tile, the tile is above the sheet, the keyboard stays', s.lift && s.top === '0' && s.spot && s.fits && s.above && s.act === 'mainInput', JSON.stringify(s));
    await pg.keyboard.type('x'); await pg.waitForTimeout(500);
    const s2 = await pg.evaluate(() => ({ lift: document.documentElement.classList.contains('aelift'), spot: !!document.getElementById('aeSpot') }));
    ok('…typing on puts everything back', !s2.lift && !s2.spot, JSON.stringify(s2));
    await pg.close();
    /* 6. an app left open: back after a minute with a newer version live */
    pg = await page(browser, port, errors, {}, [it('1', 'Bananas', 'fruit')]);
    let navs = 0; pg.on('framenavigated', f => { if (f === pg.mainFrame()) navs++; });
    await pg.route('**/index.html', r => r.request().resourceType() === 'fetch' ? r.fulfill({ status: 200, contentType: 'text/html', body: '<script type="module" src="/js/app.js?v=9.99"></script>' }) : r.fallback());
    const back = () => pg.evaluate(() => { const real = Date.now.bind(Date); let hid = true;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => hid }); document.dispatchEvent(new Event('visibilitychange'));
      const t0 = real(); Date.now = () => real() + 61000; hid = false; document.dispatchEvent(new Event('visibilitychange')); });
    await pg.click('#shopAddFab'); await pg.waitForTimeout(1200);
    const n0 = navs; await back(); await pg.waitForTimeout(1200);
    const n1 = navs; await pg.click('#addDone'); await pg.waitForTimeout(1500);   // the sheet closed: the header can show it
    const u = await pg.evaluate(() => !!document.getElementById('updReady'));
    ok('…with the + sheet open it does not reload; "Update ready" waits in the header for a tap', n1 === n0 && navs === n0 && u, JSON.stringify({ navs: navs - n0, u }));
    await pg.close();
    pg = await page(browser, port, errors, {}, [it('1', 'Bananas', 'fruit')]);
    navs = 0; pg.on('framenavigated', f => { if (f === pg.mainFrame()) navs++; });
    await pg.route('**/index.html', r => r.request().resourceType() === 'fetch' ? r.fulfill({ status: 200, contentType: 'text/html', body: '<script type="module" src="/js/app.js?v=9.99"></script>' }) : r.fallback());
    await pg.evaluate(() => { const real = Date.now.bind(Date); let hid = true;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => hid }); document.dispatchEvent(new Event('visibilitychange'));
      Date.now = () => real() + 61000; hid = false; document.dispatchEvent(new Event('visibilitychange')); });
    await pg.waitForTimeout(1500);
    ok('an app back after a minute in the background with a newer version live reloads itself', navs >= 1, JSON.stringify({ navs }));
    await pg.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
