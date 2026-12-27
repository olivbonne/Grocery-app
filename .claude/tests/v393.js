/* v3.93 (the household, 26 December 2026: the top bar is "a little bit clunky with the receipt and the cards", and "maybe I should have a quick button to show the
   cards regardless of whether I'm at the shop or not"; from the top bar mock-ups they chose A, with "a location icon , receipt icon then card icon on same row" and
   "number beside the name like in D"):

   WHAT THESE CHECKS HAVE TO PROVE:
   - Shop's top bar is one row: the name, the count, then location, receipt, cards, then ⋯, in that order, at 320, 360, 390 and 428 px;
   - a long name is cut, the count is whole, and nothing in the row touches anything else (the name used to run into the count, and both under the ⋯);
   - the row keeps its height with a shop, with things in the cart, while saving and offline;
   - each icon does its job from home too: the pin opens the shops and a pick closes them, the receipt opens the photo choice, the cards open;
   - Plan has the name and ⋯ (its cards went in v3.97); its ⋯ keeps the Store and Read receipt that Shop's no longer repeats; the version is at the foot of the ⋯;
   - the cart and Done stand just above the bottom bar, clear of the round + on either side, with a narrower bar, and with the wide Add items button;
   - the cart opens upwards and stays on the screen; Done empties it and lights the receipt; the list's last row can still be scrolled clear. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const { pickPhoto } = require('./_photo.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const NAMES = ['Milk', 'Butter', 'Eggs', 'Feta', 'Tomato', 'Onion', 'Carrot', 'Apple', 'Banana', 'Bread', 'Rice', 'Pasta', 'Chicken', 'Beef', 'Salmon', 'Yogurt', 'Cheese', 'Garlic', 'Lemon', 'Spinach', 'Coffee', 'Tea', 'Flour', 'Sugar', 'Salt'];
const CARDS = [{ id: 'c1', name: 'Flybuys', chain: 'coles', num: '6008123412341234', photo: '' }, { id: 'c2', name: 'Everyday Rewards', chain: 'woolworths', num: '9355123412341', photo: '' }];
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async (w, o = {}) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
      await pg.addInitScript(o => { if (localStorage.getItem('ml_me')) return; const nm = o.name || 'Groceries';
        const items = o.NAMES.map((n, i) => ({ id: 'i' + i, name: n, cat: 'others', qty: 1, weight: '', checked: i < (o.done || 0), checkedAt: Date.now() - i, tags: [] }));
        localStorage.setItem('ml_cache_v101', JSON.stringify({ items, buyAgain: [], baTomb: {}, stores: [{ id: 'cg', name: 'Coles Vic Garden', aisles: [] }], storeMeta: {}, members: ['O', 'P'], name: nm, v: 2, mv: 2, prices: { milk: [{ p: 4.5, t: 1, d: '2026-12-01' }] } }));
        localStorage.setItem('ml_lists', JSON.stringify([{ code: 'v101', name: nm }]));
        const L = { ml_lastlist: 'v101', ml_me: 'O', ml_shop: '1', ml_appmig163: '1', ml_onb: '{"done":1}', ml_installhint: '1', ml_theme: 'light', ml_fill_v141: '1', ml_fill: 'empty', ml_store: o.at || 'home', ml_cards: JSON.stringify(o.cards || o.CARDS), ...(o.keys || {}) };
        for (const k in L) localStorage.setItem(k, L[k]); }, { ...o, NAMES, CARDS });
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1900); return pg; };
    /* every part of the row, left to right, with its box; for the count and the name, whether their text is cut */
    const row = pg => pg.evaluate(() => { const box = e => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; }, q = s => document.querySelector('.topfix ' + s);
      const parts = [['name', '.lsname'], ['chev', '.lschev'], ['count', '.hcount'], ['shop', '#tcShop'], ['receipt', '#tcRcpt'], ['card', '#tcCard'], ['dots', '.hshare']].filter(([, s]) => q(s)).map(([n, s]) => ({ n, ...box(q(s)) }));
      const n = q('.lsname'), c = q('.hcount'), sub = q('.hsub');
      return { parts, order: parts.map(p => p.n).join(), gaps: parts.slice(1).map((p, i) => Math.round((p.l - parts[i].r) * 10) / 10), cut: n.scrollWidth > n.clientWidth, count: c ? c.textContent : null, countWhole: !c || c.scrollWidth <= c.clientWidth + 1, sub: sub ? sub.textContent.trim() : '', subIn: !sub || (box(sub).b <= box(document.querySelector('#topfix')).b && sub.getBoundingClientRect().right <= (q('.hgrp').getBoundingClientRect().left + 1)),
        h: Math.round(box(document.querySelector('#topfix')).h), sw: document.documentElement.scrollWidth, vw: innerWidth, label: q('#listSwitch').getAttribute('aria-label') }; });
    const oneRow = r => { const mid = r.parts.filter(p => ['shop', 'receipt', 'card', 'dots'].includes(p.n)).map(p => (p.t + p.b) / 2); return Math.max(...mid) - Math.min(...mid) <= 1.5 && r.gaps.every(g => g >= -0.6) && r.parts[0].l >= 8 && r.vw - r.parts[r.parts.length - 1].r >= 0 && r.sw <= r.vw; };
    const brief = r => JSON.stringify({ o: r.order, g: r.gaps, h: r.h, cut: r.cut, c: r.count, s: r.sub, w: r.parts.map(p => Math.round(p.w)) });
    const ORDER = 'name,chev,count,shop,receipt,card,dots', LONG = 'Christmas at the beach house';

    const wide = await Promise.all([320, 360, 390, 428].flatMap(w => [open(w).then(pg => ({ w, pg })), open(w, { name: LONG, at: 'cg', done: 4 }).then(pg => ({ w, pg, long: 1 }))]));
    for (const s of wide) s.r = await row(s.pg);
    for (const { w, r, long } of wide) {
      ok(`${w}${long ? ', a long name, at a shop, with a cart' : ''}: name, count, location, receipt, cards, ⋯ in one row, none touching another`, r.order === ORDER && oneRow(r), brief(r));
      ok(`${w}${long ? ', a long name' : ''}: …the count is whole, the name ${long ? 'is cut' : 'fits'}, every icon is a finger wide`, r.countWhole && r.count === (long ? '21' : '25') && (long || w < 360 || !r.cut) && (!long || r.cut) && r.parts.filter(p => ['shop', 'receipt', 'card', 'dots'].includes(p.n)).every(p => p.w >= 40 && p.h >= 40), brief(r));
      if (long) ok(`${w}: …the shop's name is under it, inside the bar and clear of the icons`, r.sub === 'Coles Vic Garden' && r.subIn, brief(r)); }
    ok('the bar is as tall at a shop with a cart as at home with none', new Set(wide.map(s => s.r.h)).size === 1, wide.map(s => s.r.h).join());
    const pg = wide.find(s => s.w === 390 && !s.long).pg, sh = wide.find(s => s.w === 390 && s.long).pg, H = wide[0].r.h;
    ok('at home it says Home under the name' /* SUPERSEDED by v3.97 (the household: "show home below the list when at home"): it said nothing */+', and the count is said in words to a screen reader', wide[4].r.sub === 'Home' && wide[4].r.label === 'Groceries, 25 to buy', wide[4].r.label);
    if (out) { await pg.screenshot({ path: out.replace(/\.png$/, '-home.png') }); await sh.screenshot({ path: out.replace(/\.png$/, '-shop.png') }); }

    /* the count follows a tick; the bar does not move while that is being saved */
    await pg.locator('#zoomer [data-pill="i3"]').first().click(); await pg.waitForTimeout(500); let r = await row(pg);
    ok('a tick takes one off the count, and the bar keeps its height', r.count === '24' && r.h === H && oneRow(r), brief(r));
    ok('…and the cart shows above the bottom bar, with how far the trip is', await pg.evaluate(() => (document.querySelector('#checkedHead .chk-n') || {}).textContent) === '1 of 25 in cart', '');
    await sh.context().setOffline(true); await sh.evaluate(() => window.dispatchEvent(new Event('offline'))); await sh.waitForTimeout(400); r = await row(sh);
    ok('offline is said under the name, in the same height', /offline/i.test(r.sub) && r.h === H && oneRow(r) && r.subIn, brief(r));
    await sh.context().setOffline(false); await sh.evaluate(() => window.dispatchEvent(new Event('online'))); await sh.waitForTimeout(300);

    /* the pin */
    const seen = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }, s);
    await pg.locator('#tcShop').click(); await pg.waitForTimeout(400);
    const shops = await pg.evaluate(() => ({ rows: [...document.querySelectorAll('#spSheet [data-sm-store]')].map(b => b.textContent.trim()), on: [...document.querySelectorAll('#spSheet .on')].map(b => b.dataset.smStore).join(), h: Math.min(...[...document.querySelectorAll('#spSheet .sprow1')].map(b => b.getBoundingClientRect().height)) }));
    ok('the pin opens the shops, with the one in use marked', shops.on === 'home' && shops.rows.includes('Coles Vic Garden') && shops.rows[0] === 'Auto-detect' && shops.h >= 40, JSON.stringify(shops));
    await pg.locator('#spSheet [data-sm-store="cg"]').click(); await pg.waitForTimeout(500); r = await row(pg);
    ok('…a pick closes them, and the shop is under the name and in the pin\'s words', !(await seen(pg, '#spSheet')) && r.sub === 'Coles Vic Garden' && r.h === H && await pg.evaluate(() => document.querySelector('#tcShop').getAttribute('aria-label')) === 'Shop: Coles Vic Garden', brief(r));
    await pg.locator('#tcShop').click(); await pg.waitForTimeout(300); await pg.locator('#spClose').click(); await pg.waitForTimeout(300);
    ok('…and Close leaves the shop as it was', !(await seen(pg, '#spSheet')) && (await row(pg)).sub === 'Coles Vic Garden', '');

    /* the cards: at the shop its own card, at home all of them, with none the way to add one */
    await pg.locator('#tcCard').click(); await pg.waitForTimeout(500);
    ok('at Coles the card button brings down the Coles card, with "Wrong card?", and is lit', await pg.evaluate(() => { const e = document.querySelector('#cardNudge'); return !!e && /Flybuys/.test(e.textContent) && !!e.querySelector('#cardWrong') && document.querySelector('#tcCard').classList.contains('on') && e.getBoundingClientRect().top >= document.querySelector('#topfix').getBoundingClientRect().bottom - 1; }), '');
    await pg.locator('#tcCard').click(); await pg.waitForTimeout(500);
    ok('…a second tap puts it away', !(await seen(pg, '#cardNudge')) && await pg.evaluate(() => !document.querySelector('#tcCard').classList.contains('on')), '');
    const home = wide.find(s => s.w === 428 && !s.long).pg; await home.locator('#tcCard').click(); await home.waitForTimeout(400);
    ok('at home it shows all the cards', await home.evaluate(() => /Flybuys/.test(document.body.textContent) && /Everyday Rewards/.test(document.body.textContent)), '');
    const none = await open(390, { cards: [] }); const lab = await none.evaluate(() => document.querySelector('#tcCard').getAttribute('aria-label')); await none.locator('#tcCard').click(); await none.waitForTimeout(400);
    ok('with no card it says so, and opens the page to add one', lab === 'Add a membership card' && await none.evaluate(() => !!document.querySelector('#cardSheet #cardPhotoGo') && !!document.querySelector('#cardSheet #cardTypeGo')), lab);

    /* the receipt */
    const rc = wide.find(s => s.w === 360 && !s.long).pg, fc = rc.waitForEvent('filechooser', { timeout: 6000 }).catch(() => null); await pickPhoto(rc, '#tcRcpt');
    ok('the receipt icon opens the photo choice (after Camera, Photo library, File: v3.97), from home too', !!(await fc), '');

    /* ⋯ */
    const menu = async (p, b) => { await p.locator(b).click(); await p.waitForTimeout(400); const m = await p.evaluate(() => { const e = document.querySelector('#shopMenuEl'), v = document.querySelector('#appVer'); return { t: e.textContent, store: !!e.querySelector('#smStoreChange, [data-sm-store]'), card: !!e.querySelector('#smCard'), rcpt: !!e.querySelector('#smRcpt'), ver: v ? v.textContent : '', last: e.lastElementChild === v }; }); return m; };
    const m1 = await menu(rc, '#shopMenu');
    ok('Shop\'s ⋯ does not repeat the shop, the receipt or the cards; the version is its last line', !m1.store && !m1.card && !m1.rcpt && m1.last && /^Version \d+\.\d+/.test(m1.ver), JSON.stringify({ ...m1, t: '' }));
    await none.keyboard.press('Escape'); const pl = wide.find(s => s.w === 320 && !s.long).pg; await pl.locator('#planNav').click(); await pl.waitForTimeout(700); r = await row(pl);
    ok('Plan at 320: the name and ⋯ in one row, no count and no cards' /* SUPERSEDED by v3.97 (the household: "on plan page remove card") */, r.order === 'name,chev,dots' && oneRow(r) && r.label === 'Groceries', brief(r));
    const m2 = await menu(pl, '#shopMenuP'); ok('…its ⋯ has no Store and no Read receipt either (SUPERSEDED by v3.96: it kept them)', !m2.store && !m2.rcpt && m2.last, JSON.stringify({ ...m2, t: '' }));

    /* the cart, above the bar */
    const cart = p => p.evaluate(() => { const b = s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), h: Math.round(r.height) }; };
      const hit = s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), o = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!o && (o === e || e.contains(o)); };
      return { c: b('#checkedbar'), done: b('#sweepBtn'), nav: b('#bottomnav'), plus: b('.navplus'), pill: b('#shopAddFab'), hitDone: hit('#sweepBtn'), hitHead: hit('#checkedHead'), hitPlus: hit('#shopAddFab'), vw: innerWidth, sw: document.documentElement.scrollWidth, scroll: b('#checkedbar .checkedscroll'), top: b('#topfix') }; });
    const above = g => { const under = g.plus ? Math.min(g.nav.t, g.plus.t) : g.pill ? Math.min(g.nav.t, g.pill.t) : g.nav.t; return g.c && under - g.c.b >= 5 && under - g.c.b <= 24 && g.c.l >= 8 && g.vw - g.c.r >= 8 && g.sw <= g.vw && g.hitDone && g.hitHead && g.hitPlus && g.done.r <= g.c.r && g.done.h >= 40; };
    const ways = await Promise.all([['+ on the right', {}, 390], ['+ on the left', { ml_addside: 'l' }, 390], ['a narrower, lower bar', { ml_navw: '280', ml_navy: '20' }, 428], ['the wide Add items button', { ml_addpos: 'center' }, 390], ['a narrow phone', {}, 320]].map(async ([n, keys, w]) => { const p = await open(w, { at: 'cg', done: 4, keys }); return { n, p, g: await cart(p) }; }));
    for (const { n, p, g } of ways) { ok(`${n}: the cart and Done stand just above the bottom bar, whole, and every button there can be tapped`, above(g), JSON.stringify(g));
      const end = await p.evaluate(async () => { window.scrollTo(0, document.documentElement.scrollHeight); await new Promise(r => setTimeout(r, 300)); const t = [...document.querySelectorAll('#zoomer .pill')].filter(e => e.getClientRects().length).pop().getBoundingClientRect(), b = document.querySelector('#checkedbar').getBoundingClientRect(); window.scrollTo(0, 0); return Math.round(b.top - t.bottom); });
      ok(`${n}: …and the list's last row can be scrolled clear of it`, end >= 0, end); }
    ok('the + on the left is on the left', ways[1].g.plus.r < ways[1].g.nav.l + 2, JSON.stringify(ways[1].g));
    const c = ways[0].p; if (out) await c.screenshot({ path: out });
    await c.locator('#checkedHead').click(); await c.waitForTimeout(500); let g = await cart(c);
    ok('a tap on its words opens the cart upwards, between the top bar and the bottom bar, with Done where it was', g.scroll && g.scroll.h > 40 && g.c.t >= g.top.b && Math.abs(g.done.t - ways[0].g.done.t) <= 1 && g.hitDone && await c.evaluate(() => document.querySelectorAll('#checkedbar [data-pill]').length) === 4, JSON.stringify(g));
    await c.locator('#checkedbar [data-pill="i0"]').first().click(); await c.waitForTimeout(500);
    ok('…and a tap there puts the item back on the list', await c.evaluate(() => document.querySelector('#checkedHead .chk-n').textContent) === '3 of 25 in cart' && (await row(c)).count === '22', '');
    await c.locator('#shopAddFab').click(); await c.waitForTimeout(500);
    ok('the round +\'s three buttons are in front of the cart', await c.evaluate(() => [...document.querySelectorAll('#addFan [data-way]')].every(b => { const r = b.getBoundingClientRect(), o = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return b.contains(o); })), '');
    await c.keyboard.press('Escape'); await c.waitForTimeout(400); await c.locator('#sweepBtn').click(); await c.waitForTimeout(1400);
    ok('Done empties the cart, and the receipt icon lights up', !(await seen(c, '#checkedbar')) && await c.evaluate(() => document.querySelector('#tcRcpt').classList.contains('on')), '');

    /* dark: what the icons and the count are painted in can be read */
    const dk = await open(390, { at: 'cg', done: 4, keys: { ml_theme: 'dark' } });
    const con = await dk.evaluate(() => { const rgb = s => (s.match(/[\d.]+/g) || []).slice(0, 4).map(Number), lum = c => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
      const under = e => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length < 4 || c[3] > .9) return c; } return rgb(getComputedStyle(document.body).backgroundColor); };
      return ['.lsname', '.hcount', '#tcShop', '#tcRcpt', '#tcCard', '.hshop', '.chk-n', '#sweepBtn'].map(s => { const e = document.querySelector(s), a = lum(rgb(getComputedStyle(e).color)), b = lum(under(e)); return [s, Math.round((Math.max(a, b) + .05) / (Math.min(a, b) + .05) * 10) / 10]; }); });
    ok('in the dark theme every part of the row and the cart can be read (4.5 to 1; icons and Done, which is large and bold, 3 to 1)', con.every(([s, v]) => v >= (s.startsWith('#') ? 3 : 4.5)), JSON.stringify(con));
    ok('no errors', !errors.length, errors.join(' | '));
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  for (const [n, c, x] of results) console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '   ' + x));
  const bad = results.filter(r => !r[1]).length; console.log(`\n${results.length - bad}/${results.length} passed`);
  if (browser) await browser.close(); process.exit(bad ? 1 : 0);
})();
