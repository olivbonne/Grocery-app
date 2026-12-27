/* v3.96 (O, 27 December 2026: the "3 dots menu is way to complex"; then "designs proposal where settings goes from bottom to the 3 dots"; on the fridge, which store is
   cheaper and what we spend, "All of this should be in the settings itself"; "The remove occasion"; "I just want a shortcut for the style"; and yes to drawing 9):

   WHAT THESE CHECKS HAVE TO PROVE:
   - Shop's ⋯ has Sort, Share list, the styles, More settings and the version, and nothing else; Plan's has the week's own in place of Sort and Share list;
   - it fits the screen without scrolling at 320 and 390, light and dark, in French, every button at least 32 high and inside the menu;
   - Sort sorts there with the menu still open; Share list opens the Share list sheet; a style goes on right there (the page reloads on Shop, not on Look);
   - the bottom bar has only Plan and Shop, wider than before; on Settings neither is lit;
   - More settings opens Settings; its ‹ goes back to the page it was opened from, Plan or Shop, also after a style was put on there; Plan and Shop leave it too;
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
    /* what the ⋯ holds, in order, and whether all of it is on the screen */
    const menu = p => p.evaluate(() => { const m = document.querySelector('#shopMenuEl'), M = m.getBoundingClientRect(), bs = [...m.querySelectorAll('button')].map(b => ({ b, r: b.getBoundingClientRect() }));
      return { order: [...m.querySelectorAll('.smtlabel, .smitem > span:not(.smgo), .smgroup, .smver')].map(e => e.textContent.trim()), n: bs.length, scroll: m.scrollHeight - m.clientHeight, h: Math.round(M.height),
        out: bs.filter(x => x.r.left < M.left || x.r.right > M.right + .5 || x.r.height < 32 || x.r.width < 32).map(x => x.b.textContent.trim()), on: M.left >= 0 && M.right <= innerWidth && M.bottom <= innerHeight, last: m.lastElementChild.id }; });

    /* the menu */
    for (const [w, o, want] of [[390, { at: 'cg' }, 'Sort,Share list,Style,More settings,Version'], [320, { keys: { ml_theme: 'dark' } }, 'Sort,Share list,Style,More settings,Version'], [360, { keys: { ml_lang: 'fr' } }, 'Tri,Partager la liste,Style,Plus de réglages,Version']]) {
      const p = await open(w, o); await tap(p, '#shopMenu'); const m = await menu(p);
      ok(`${w}${o.keys ? ' ' + Object.values(o.keys)[0] : ''}: Shop's ⋯ is Sort, Share list, Style, More settings and the version, and no more`, m.order.join().replace(/ \d+\.\d+$/, '') === want && m.last === 'appVer', m.order.join());
      ok(`${w}: …all of it on the screen, nothing to scroll, every button big enough`, m.scroll <= 0 && m.on && !m.out.length, JSON.stringify(m)); if (out) await p.screenshot({ path: out.replace(/\.png$/, `-menu${w}.png`) }); await p.context().close(); }
    const pg = await open(390, { at: 'cg' });
    await tap(pg, '#shopMenu'); await tap(pg, '[data-sm-sort="alpha"]');
    ok('Sort sorts right there, and the menu stays open', await seen(pg, '#shopMenuEl') && await pg.evaluate(() => document.querySelector('[data-sm-sort="alpha"]').classList.contains('on') && !document.querySelector('[data-sm-sort="cat"]').classList.contains('on')), '');
    await tap(pg, '[data-sm-sort="cat"]'); ok('…and back', await pg.evaluate(() => document.querySelector('[data-sm-sort="cat"]').classList.contains('on')), '');
    await tap(pg, '#smShare'); ok('Share list opens the Share list sheet, with the menu gone', await seen(pg, '#shareSheet') && !await seen(pg, '#shopMenuEl') && await pg.evaluate(() => document.querySelector('#shareT').textContent) === 'Share list', '');
    await pg.locator('#shareBg').click({ position: { x: 20, y: 20 } }); await pg.waitForTimeout(300);

    /* the bar */
    const bar = p => p.evaluate(() => [...document.querySelectorAll('#bottomnav .navbtn')].map(b => ({ t: b.textContent.replace(/\d/g, '').trim(), w: Math.round(b.getBoundingClientRect().width), on: b.classList.contains('active') })));
    let b = await bar(pg); ok('the bottom bar has Plan and Shop only, each over 120 wide beside the +', b.map(x => x.t).join() === 'Plan,Shop' && b.every(x => x.w > 120) && b[1].on && await seen(pg, '#shopAddFab'), JSON.stringify(b));

    /* Settings, there and back */
    await tap(pg, '#shopMenu'); await tap(pg, '#smSettings', 900); b = await bar(pg);
    ok('More settings opens Settings, with neither page lit in the bar', await page(pg) === 'settings' && await title(pg) === 'Settings' && b.map(x => x.t).join() === 'Plan,Shop' && !b.some(x => x.on), JSON.stringify(b));
    const back = await pg.evaluate(() => { const e = document.querySelector('#setBack'), r = e.getBoundingClientRect(); return { l: e.getAttribute('aria-label'), w: r.width, h: r.height }; });
    ok('…with a ‹ that says where it goes, a finger wide', back.l === 'Back to Shop' && back.w >= 44 && back.h >= 44, JSON.stringify(back)); if (out) await pg.screenshot({ path: out.replace(/\.png$/, '-settings.png') });
    await tap(pg, '#setBack', 900); ok('…and goes back to Shop', await page(pg) === 'shop', await page(pg));
    await tap(pg, '#planNav', 900); await tap(pg, '#shopMenuP'); let m = await menu(pg);
    ok('Plan\'s ⋯ has the week\'s own, then Style, More settings and the version: no Store, Sort or receipt', m.order.slice(-3).join().replace(/ \d+\.\d+$/, '') === 'Style,More settings,Version' && m.order.includes('Save or clear this week') && !m.order.some(x => /^(Store|Sort|Read receipt|Share list)$/.test(x)), m.order.join());
    await tap(pg, '#smSettings', 900); ok('Settings opened from Plan says so', await page(pg) === 'settings' && await pg.getAttribute('#setBack', 'aria-label') === 'Back to Plan', '');
    await tap(pg, '.optsect[data-sect="Look"]'); await pg.locator('[data-style-use="b"]:visible').first().click(); await pg.waitForTimeout(2600);
    ok('a style put on in Look reloads to Look', await title(pg) === 'Look' && await pg.evaluate(() => localStorage.getItem('ml_theme')) === 'dark', await title(pg));
    await tap(pg, '#lookBack'); await tap(pg, '#setBack', 900); ok('…and the ‹ still goes back to Plan', await page(pg) === 'plan', await page(pg));
    await tap(pg, '#shopMenuP'); await tap(pg, '#smSettings', 900); await tap(pg, '#cartNav', 900); ok('Shop in the bar leaves Settings too', await page(pg) === 'shop', await page(pg));
    await tap(pg, '#shopMenu'); await pg.locator('#shopMenuEl [data-style-use="a"]').click(); await pg.waitForTimeout(2600);
    ok('a style tapped in the ⋯ goes on, and you are still on Shop', await page(pg) === 'shop' && await pg.evaluate(() => localStorage.getItem('ml_theme')) === 'light', await pg.evaluate(() => localStorage.getItem('ml_theme')));

    /* Tools */
    await openSettings(pg); await tap(pg, '.optsect[data-sect="Shopping"]'); const T = await pg.evaluate(() => { const v = e => e.getClientRects().length > 0, s = [...document.querySelectorAll('.optsub')].filter(v).map(e => e.firstChild.textContent.trim()), ids = ['optFridge', 'optCompare', 'optSpend'], r = ids.map(i => document.querySelector('#' + i).getBoundingClientRect());
      return { s, ids: ids.every(i => v(document.querySelector('#' + i))), end: Math.round(r[2].bottom), nav: Math.round(document.querySelector('#bottomnav').getBoundingClientRect().top), h: r.map(x => Math.round(x.height)) }; });
    ok('Shopping ends with Tools, open, and all of it is above the bottom bar', T.s[T.s.length - 1] === 'Tools' && T.ids && T.end < T.nav && T.h.every(h => h >= 44), JSON.stringify(T)); if (out) await pg.screenshot({ path: out.replace(/\.png$/, '-tools.png') });
    await tap(pg, '#optCompare'); ok('Which store is cheaper opens there', await seen(pg, '#cmpClose'), ''); await tap(pg, '#cmpClose'); ok('…and closes back to Shopping', await title(pg) === 'Shopping', await title(pg));
    await tap(pg, '#optSpend'); ok('What we spend opens there', await seen(pg, '#spendClose'), ''); await tap(pg, '#spendClose');
    const fc = pg.waitForEvent('filechooser', { timeout: 6000 }).catch(() => null); await pg.locator('#optFridge').click(); ok('What\'s in the fridge? asks for a photo', !!(await fc), '');

    /* the pin and the cards */
    await tap(pg, '#cartNav', 900); await tap(pg, '#tcShop'); ok('at a shop, the pin has its aisle map', /Coles Vic Garden/.test(await pg.locator('#spAisle').textContent()), '');
    await tap(pg, '#spAisle'); ok('…which opens it, with the shops put away', await seen(pg, '#amText') && !await seen(pg, '#spSheet'), ''); await tap(pg, '#amClose');
    await tap(pg, '#tcCard'); ok('the cards have the stock-up list of the membership that is on', await pg.locator('#cardSheet [data-sm-ten]').count() === 1 && /Coles stock-up list/.test(await pg.locator('#cardSheet [data-sm-ten]').textContent()), '');
    await tap(pg, '#cardSheet [data-sm-ten]', 600); ok('…which opens it, with the cards put away', await seen(pg, '#tenSheet') && !await seen(pg, '#cardSheet'), '');
    const hm = await open(390, { at: 'home' }); await tap(hm, '#tcShop'); ok('at home the pin has no aisle map', !await seen(hm, '#spAisle') && await seen(hm, '#spSheet'), '');

    /* Occasions */
    await tap(hm, '#spClose'); await openSettings(hm); await hm.fill('#optSearch', 'occasion'); await hm.waitForTimeout(400);
    ok('Occasions is nowhere in Settings', await hm.evaluate(() => !document.querySelector('#optNoMatch').hidden && ![...document.querySelectorAll('[data-optact], .optsect')].some(e => e.getClientRects().length)), await hm.evaluate(() => document.querySelector('#optNoMatch').textContent));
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
