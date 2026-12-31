/* v3.96 (O, 27 December 2026: the "3 dots menu is way to complex"; then "designs proposal where settings goes from bottom to the 3 dots"; on the fridge, which store is
   cheaper and what we spend, "All of this should be in the settings itself"; "The remove occasion"; "I just want a shortcut for the style"; and yes to drawing 9):

   WHAT THESE CHECKS HAVE TO PROVE:
   - (SUPERSEDED by v4.04: the ⋯ menu is gone, a gear opens Settings at once; v404.js checks the gear, the styles and Share. The rest here still holds.)
   - the bottom bar has only Plan and Shop, wider than before; on Settings neither is lit;
   - the gear opens Settings; its ‹ goes back to the page it was opened from, Plan or Shop, also after a style was put on there; Plan and Shop leave it too;
   - Shopping has Tools, last and always open: the three open their own sheets and close back to Shopping; the whole page is above the bottom bar at 390 × 844;
   - the aisle map is under the pin at a shop (not at home), the stock-up list under the cards for each membership that is on;
   - Occasions is nowhere on the screens or in the Settings search, and a list's saved sets are still there after a change is saved. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const { openSettings } = require('./_nav.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const SETS = [{ id: 'bbq', name: 'BBQ', at: 1, items: [{ name: 'Sausages', cat: 'meat', qty: 6 }] }];
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async (w, o = {}) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: o.h || 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
      await pg.addInitScript(o => { if (localStorage.getItem('ml_me')) return;
        const st = (id, name, theme) => ({ id, name, at: 1, by: 'O', keys: { ml_theme: theme } });
        const items = ['Zucchini', 'Apple', 'Milk'].map((n, i) => ({ id: 'i' + i, name: n, cat: ['vegetable', 'fruit', 'dairy'][i], qty: 1, weight: '', checked: false, tags: [] }));
        localStorage.setItem('ml_cache_v101', JSON.stringify({ items, buyAgain: [], baTomb: {}, stores: [{ id: 'cg', name: 'Coles Vic Garden', aisles: [] }], storeMeta: {}, members: ['O', 'P'], name: 'Groceries', v: 2, mv: 2, templates: o.SETS,
          memb: { coles: { on: true, pct: 10, cap: 50, day: 1, used: {} } }, looks: { '*': { keys: { ml_theme: 'light' }, at: 1 }, '#styles': { at: 1, by: 'O', def: 'a', defAt: 1, tomb: {}, list: [st('a', 'Market', 'light'), st('b', 'Night', 'dark')] } } }));
        localStorage.setItem('ml_lists', JSON.stringify([{ code: 'v101', name: 'Groceries' }]));
        const L = { ml_lastlist: 'v101', ml_me: 'O', ml_shop: '1', ml_appmig163: '1', ml_onb: '{"done":1}', ml_installhint: '1', ml_theme: 'light', ml_fill_v141: '1', ml_fill: 'empty', ml_store: o.at || 'home', ...(o.keys || {}) };
        for (const k in L) localStorage.setItem(k, L[k]); }, { ...o, SETS });
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1900); return pg; };
    const tap = async (p, s, w) => { await p.locator(s).first().click(); await p.waitForTimeout(w || 400); };
    const seen = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }, s);
    const title = p => p.evaluate(() => document.querySelector('.topfix [role="heading"]').textContent.trim());
    const page = p => p.evaluate(() => document.querySelector('.optpage') ? 'settings' : document.querySelector('#shopMenuP') ? 'plan' : 'shop');
    const pg = await open(390, { at: 'cg' });

    /* the bar */
    const bar = p => p.evaluate(() => [...document.querySelectorAll('#bottomnav .navbtn')].map(b => ({ t: b.textContent.replace(/\d/g, '').trim(), w: Math.round(b.getBoundingClientRect().width), on: b.classList.contains('active') })));
    let b = await bar(pg); ok('the bottom bar has Recipes, Week and Shop (SUPERSEDED by v4.11: Plan and Shop), each a finger wide beside the +', b.map(x => x.t).join() === 'Recipes,Week,Shop' && b.every(x => x.w >= 60) && b[2].on && await seen(pg, '#shopAddFab'), JSON.stringify(b));

    /* Settings, there and back */
    await tap(pg, '#shopMenu', 900); b = await bar(pg);
    ok('the gear opens Settings, with neither page lit in the bar', await page(pg) === 'settings' && await title(pg) === 'Settings' && b.map(x => x.t).join() === 'Recipes,Week,Shop' && !b.some(x => x.on), JSON.stringify(b));
    const back = await pg.evaluate(() => { const e = document.querySelector('#setBack'), r = e.getBoundingClientRect(); return { l: e.getAttribute('aria-label'), w: r.width, h: r.height }; });
    ok('…with a ‹ that says where it goes, a finger wide', back.l === 'Back to Shop' && back.w >= 44 && back.h >= 44, JSON.stringify(back)); if (out) await pg.screenshot({ path: out.replace(/\.png$/, '-settings.png') });
    await tap(pg, '#setBack', 900); ok('…and goes back to Shop', await page(pg) === 'shop', await page(pg));
    await tap(pg, '#planNav', 900);
    await tap(pg, '#shopMenuP', 900); ok('Settings opened from Plan says so', await page(pg) === 'settings' && await pg.getAttribute('#setBack', 'aria-label') === 'Back to Recipes', '');
    await tap(pg, '.optsect[data-sect="Look"]'); await pg.locator('[data-style-use="b"]:visible').first().click(); await pg.waitForTimeout(2600);
    ok('a style put on in Look reloads to Look', await title(pg) === 'Look' && await pg.evaluate(() => localStorage.getItem('ml_theme')) === 'dark', await title(pg));
    await tap(pg, '#lookBack'); await tap(pg, '#setBack', 900); ok('…and the ‹ still goes back to Plan', await page(pg) === 'plan', await page(pg));
    await tap(pg, '#shopMenuP', 900); await tap(pg, '#cartNav', 900); ok('Shop in the bar leaves Settings too', await page(pg) === 'shop', await page(pg));

    /* Tools */
    await openSettings(pg); await tap(pg, '.optsect[data-sect="Shopping"]'); await tap(pg, '[data-optfold="Prices"]'); const T = await pg.evaluate(() => { const v = e => e.getClientRects().length > 0, s = [...document.querySelectorAll('.optsub')].filter(v).map(e => e.firstChild.textContent.trim()), ids = ['optCompare', 'optSpend'], r = ids.map(i => document.querySelector('#' + i).getBoundingClientRect());
      return { s, ids: ids.every(i => v(document.querySelector('#' + i))), end: Math.round(r[r.length - 1].bottom), nav: Math.round(document.querySelector('#bottomnav').getBoundingClientRect().top), h: r.map(x => Math.round(x.height)) }; });
    /* SUPERSEDED by v4.11: the two rows left are the first of Prices, and Tools is gone */ ok('Prices starts with them, above the bottom bar, and there is no Tools heading', !T.s.includes('Tools') && T.ids && T.end < T.nav && T.h.every(h => h >= 44), JSON.stringify(T)); if (out) await pg.screenshot({ path: out.replace(/\.png$/, '-tools.png') });
    await tap(pg, '#optCompare'); ok('Which store is cheaper opens there', await seen(pg, '#cmpClose'), ''); await tap(pg, '#cmpClose'); ok('…and closes back to Shopping', await title(pg) === 'Shopping', await title(pg));
    await tap(pg, '#optSpend'); ok('What we spend opens there', await seen(pg, '#spendClose'), ''); await tap(pg, '#spendClose');
    ok('the fridge has no button there: Photo shows what is missing (SUPERSEDED by v4.10, vmissing.js)', !(await pg.locator('#optFridge').count()), '');

    /* the pin and the cards */
    await tap(pg, '#cartNav', 900); await tap(pg, '#tcShop'); /* SUPERSEDED by v4.11 (O, "Shop's page"): it is on the shop's own page */ await tap(pg, '#spPage'); ok('at a shop, the pin leads to the shop\'s page, which has its aisle map', /Coles/.test(await pg.locator('#shSheet').textContent()) && await seen(pg, '[data-shmap]'), '');
    await tap(pg, '[data-shmap]'); ok('…which opens it, with the shops put away', await seen(pg, '#amText') && !await seen(pg, '#spSheet'), ''); await tap(pg, '#amClose'); await pg.evaluate(() => { for (let i = 0; i < 3; i++) { const b = document.querySelector('#shBack'); if (b) b.click(); } }); await pg.waitForTimeout(300);
    await tap(pg, '#tcCard'); ok('the cards have the stock-up list of the membership that is on', await pg.locator('#cardSheet [data-sm-ten]').count() === 1 && /Coles stock-up list/.test(await pg.locator('#cardSheet [data-sm-ten]').textContent()), '');
    await tap(pg, '#cardSheet [data-sm-ten]', 600); ok('…which opens it, with the cards put away', await seen(pg, '#tenSheet') && !await seen(pg, '#cardSheet'), '');
    const hm = await open(390, { at: 'home' }); await tap(hm, '#tcShop'); ok('at home the pin has no aisle map', !await seen(hm, '#spPage') && await seen(hm, '#spSheet'), '');

    /* Occasions */
    await tap(hm, '#spClose'); await openSettings(hm); await hm.fill('#optSearch', 'occasion'); await hm.waitForTimeout(400);
    ok('Occasions is nowhere in Settings', await hm.evaluate(() => ![...document.querySelectorAll('[data-optact], .optsect, .optgo, .optrow')].some(e => e.getClientRects().length && /occasion/i.test(e.textContent) && !/Occasion/.test((e.querySelector('.addord') || {}).textContent || ''))), await hm.evaluate(() => document.querySelector('#optNoMatch').textContent));
    await hm.fill('#optSearch', 'cheaper'); await hm.waitForTimeout(400); ok('…and the search still finds Which store is cheaper', await seen(hm, '#optCompare'), '');
    await openSettings(hm); await tap(hm, '#setBack', 900); await hm.locator('#zoomer [data-pill="i1"]').first().click(); await hm.waitForTimeout(900);
    const kept = await hm.evaluate(() => { const s = JSON.parse(localStorage.getItem('ml_cache_v101')); return { t: s.templates, ticked: s.items.find(i => i.id === 'i1').checked }; });
    ok('a list\'s saved sets are still there after a change is saved', kept.ticked && JSON.stringify(kept.t) === JSON.stringify(SETS), JSON.stringify(kept));
    ok('no console errors anywhere in the run', errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (e) { ok('suite ran to completion', false, String(e && e.message).slice(0, 300)); }
  if (browser) await browser.close();
  let f = 0; for (const [n, c, x] of results) { if (!c) f++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (x ? '   ' + x : '')); }
  console.log(`\n${results.length - f}/${results.length} passed`); process.exit(f ? 1 : 0);
})();
