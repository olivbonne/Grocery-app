/* v4.11 (O, 29 December 2026, on a call: "when I'm in setting, let's say I go all the way down to advanced look. Changing something. If I go back to shop or
   plan, I want to be able to go back to setting to the same place"):

   WHAT THESE CHECKS HAVE TO PROVE:
   - from deep in Advanced look, changed and scrolled down, the gear of Shop AND of Plan opens the same page, area and place, with the change kept, twice in a row;
   - ‹ from there goes to Look where it was, then to the first screen, then to the page the gear was on; opened after that, Settings is on its first screen;
   - Shopping comes back with the rows that were open still open; a page inside Account comes back, and its ‹ goes to Account;
   - a search comes back with its words and its results; ‹ on the first screen puts it away;
   - Shop keeps its own scroll place;
   - the app closed and opened again starts on the first screen; so does Settings after another person was picked in it;
   - a style is only what is in Look (O: "I want to keep the style in the look"): Sort, Sound and Smart add are not saved with one, not put on by one that was saved
     with them, not reset by one that was not, and changing them does not make the look your own; the same for Your own, and for the phone's old one-sort-for-all key;
   - a phone that wore its style in v4.08 still does after the update, one with its own look keeps it, and no phone reloads for it;
   - the account's copy of a person's settings still has the four that left the style;
   - First-time questions (O: "a button that I don't even know whether I pressed it or not") is a switch that says whether they are on: off, neither the cards nor "Which
     shop?" ask, and it stays off after a restart; on again, what was skipped is asked again, and the days at a shop are kept;
   - Shopping has Prices and Membership, each a card of its own (O: "the price stuff should have its own … island or menu", "another one for cards … called membership"), Adding
     in Your shop's card, after Behaviour, and Siri & Shortcuts last in it; the search finds each by its old words;
   - Clear prices and spending is red, last and set apart, and its question says it is for everyone on the list;
   - a phone that has not been in Settings gets the first screen, at its top. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const SRC = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'js', 'app.js'), 'utf8'), EX = SRC.match(/const APP_EXCLUDE = \/(.+)\/;/)[1];
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const STYLES = [['a', 'Market', 'light'], ['b', 'Night', 'dark'], ['c', 'Green dinner', 'light'], ['d', 'Compact', 'light']];
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async (w, o = {}) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(x => { window.__ex = new RegExp(x); }, EX);
      await pg.addInitScript(o => { if (localStorage.getItem('ml_me')) return;
        const items = (o.many ? 'Zucchini Apple Leeks Onions Garlic Pears Plums Lemons Limes Kale Celery Carrots Grapes Figs Mango Beans Peas Corn Radish Fennel Dates Quince Melon Turnip Beetroot Spinach Rocket Lettuce Cabbage Parsnip'.split(' ') : ['Zucchini', 'Apple']).map((n, i) => ({ id: 'i' + i, name: n, cat: ['vegetable', 'fruit'][i % 2], qty: 1, weight: '', checked: false, tags: [] }));
        const d = new Date(), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        localStorage.setItem('ml_cache_v101', JSON.stringify({ items, buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ['O', 'P'], name: 'Groceries', v: 2, mv: 2,
          ...(o.prices ? { prices: { milk: { home: { p: 3, at: 1 } } }, spend: [] } : {}), plan: { days: { [k]: [{ id: 'm1', kind: 'food', name: 'Leeks', cat: 'vegetable', slot: '' }] }, recipes: [], saved: [{ id: 's1', name: 'Holiday week', days: { 0: [{ id: 'x', kind: 'food', name: 'Peas', cat: 'vegetable' }] } }] },
          ...(o.styles ? { looks: { '*': { keys: { ml_theme: 'light' }, at: 1 }, '#styles': { at: 1, by: 'O', def: 'a', defAt: 1, tomb: {}, list: o.styles.map(([id, name, th]) => ({ id, name, at: 1, by: 'O', keys: Object.assign({ ml_theme: th }, o.old && id === 'b' ? { ml_sound: '0', ml_smart: '1', ml_sorts: '{"shop":"location"}', ml_sort: 'location', ml_histgroup: 'month', ml_useloc: '0' } : {}) })) } } } : {}) }));
        localStorage.setItem('ml_lists', JSON.stringify([{ code: 'v101', name: 'Groceries' }, { code: 'v102', name: 'Beach house' }]));
        const L = { ml_lastlist: 'v101', ml_me: 'O', ml_shop: '1', ml_appmig163: '1', ml_onb: '{"done":1}', ml_installhint: '1', ml_theme: 'light', ml_fill_v141: '1', ml_fill: 'empty', ml_store: 'home', ...(o.keys || {}) };
        for (const k in L) localStorage.setItem(k, L[k]); }, { styles: STYLES.slice(0, 2), ...o });
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1800); return pg; };
    const tap = async (p, s, w) => { await p.locator(s).first().click(); await p.waitForTimeout(w || 500); };
    const seen = (p, s) => p.evaluate(s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length > 0), s);
    const title = p => p.evaluate(() => document.querySelector('.topfix [role="heading"]').textContent.trim());
    const shot = async (p, n) => { if (out) await p.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }); };
    const at = p => p.evaluate(() => ({ t: document.querySelector('.topfix [role="heading"]').textContent.trim(), a: (document.querySelector('[data-lk-area].on') || { dataset: {} }).dataset.lkArea || '', y: Math.round(scrollY) }));
    const down = async (p, y) => { await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(250); return (await at(p)).y; };
    const SHOP = '[id^="cartNav"]', PLAN = '[id^="planNav"]', same = (x, y) => x.t === y.t && x.a === y.a && Math.abs(x.y - y.y) <= 2;

    const ls = (p, ...k) => p.evaluate(k => k.map(x => localStorage.getItem(x)).join(), k);
    const on = p => p.evaluate(() => { const e = [...document.querySelectorAll('.stylechips .on')].find(e => e.getClientRects().length); return e ? e.textContent.replace('★', '').trim() : ''; });

    await Promise.all([(async () => {
      const p = await open(390); await tap(p, '#shopMenu', 900); await tap(p, '.optsect[data-sect="Shopping"]'); await p.waitForTimeout(300);
      const groups = () => p.evaluate(() => { const g = []; for (const k of document.querySelectorAll('.optgrpbody[data-sc="Shopping"] > *')) { if (!k.getClientRects().length || !k.matches('.optcell')) continue; const n = (k.querySelector('.optsname, .optlabel') || k).childNodes[0].textContent.trim(), t = parseFloat(getComputedStyle(k).borderTopLeftRadius) > 4; if (t || !g.length) g.push([]); g[g.length - 1].push(n); } return g.map(x => x.join()).join(' | '); });
      let G = await groups(); ok('Shopping: Your shop with Adding in it, Prices, Membership, each a card; no Tools', G === "Your shop,Your shopsYou’re at: Home,Behaviour,Adding | Prices | Membership", G); await shot(p, 'shopping');
      await tap(p, '[data-optfold="Membership"]'); G = await groups(); ok('Membership opens to the 10%, the cards, the question and the copy', /\| Membership,Monthly 10% off,\+?.*Add a card,Ask for a card after a shop,Copy of my cards$/.test(G), G); await shot(p, 'membership'); await tap(p, '#lookBack');
      for (const [q, s] of [['cheaper', '#optCompare'], ['spend', '#optSpend'], ['memberships', '[data-memb-on]'], ['cards at the till', '#optCardAdd'], ['receipt', '[data-opt-rcptask]'], ['siri', '#optSiri']]) { await p.fill('#optSearch', q); await p.waitForTimeout(250); ok(`the search finds "${q}"`, await seen(p, s)); }
      await p.context().close();
    })(), (async () => {
      const p = await open(390, { many: 1 });
      const sy = await down(p, 300); await tap(p, '#shopMenu', 900); let a = await at(p);
      ok('the first time, Settings opens on its first screen, at its top', a.t === 'Settings' && a.y === 0 && await seen(p, '.optstytop'), JSON.stringify(a));
      await tap(p, '.optsect[data-sect="Look"]'); const ly = await down(p, 200);
      await p.evaluate(() => document.querySelector('#optLook').click()); await p.waitForTimeout(600); await tap(p, '[data-lk-area="sheets"]');
      const set = await p.evaluate(() => { const b = [...document.querySelectorAll('.optpage .seg:not(.lkareaseg) button:not(.on)')].filter(e => e.getClientRects().length && e.parentElement.querySelectorAll('.on').length === 1).pop(); if (!b) return '';
        const k = [...b.attributes].find(x => x.name.startsWith('data-')); b.scrollIntoView({ block: 'center' }); b.click(); return `[${k.name}="${k.value}"]`; }); await p.waitForTimeout(500);
      const was = await at(p); ok('(in Advanced look, on Sliders, scrolled down, and something was changed)', was.t === 'Advanced look' && was.a === 'sheets' && was.y > 60 && set && await p.locator(set + '.on').count() > 0, JSON.stringify({ was, set })); await shot(p, 'left');
      await tap(p, SHOP, 900); a = await at(p); ok('Shop is where it was too', await seen(p, '#shopMenu') && sy > 0 && Math.abs(a.y - sy) <= 2, a.y + ' ' + sy);
      await tap(p, '#shopMenu', 900); a = await at(p); ok('back from Shop: the same page, area and place, and the change is there', same(a, was) && await p.locator(set + '.on').count() > 0, JSON.stringify(a)); await shot(p, 'back');
      await tap(p, PLAN, 900); await tap(p, '#shopMenuP', 900); a = await at(p); ok('back from Plan: the same again', same(a, was), JSON.stringify(a));
      await tap(p, '#lookBack', 600); a = await at(p); ok('‹ goes to Look, where Advanced look was opened', a.t === 'Look' && Math.abs(a.y - ly) <= 2, JSON.stringify(a) + ' ' + ly);
      await tap(p, '#lookBack', 600); a = await at(p); ok('‹ again: the first screen', a.t === 'Settings' && a.y === 0, JSON.stringify(a));
      await tap(p, '#setBack', 900); ok('‹ once more: Plan, where the gear was', await seen(p, '#shopMenuP'), '');
      await tap(p, '#shopMenuP', 900); a = await at(p); ok('left from the first screen, it opens on the first screen', a.t === 'Settings' && a.y === 0, JSON.stringify(a)); await p.context().close();
    })(), (async () => {
      const p = await open(390); await tap(p, '#shopMenu', 900); await tap(p, '.optsect[data-sect="Shopping"]'); await tap(p, '[data-optfold="Behaviour"]'); await tap(p, '[data-optfold="Fly to cart"]');
      const y = await down(p, 150), open2 = () => p.evaluate(() => [...document.querySelectorAll('[data-optfold][aria-expanded="true"]')].filter(e => e.getClientRects().length).map(e => e.dataset.optfold).join());
      const o = await open2(); await tap(p, SHOP, 900); await tap(p, '#shopMenu', 900); let a = await at(p);
      ok('Shopping comes back with its open rows open', a.t === 'Shopping' && o === 'Behaviour,Fly to cart' && await open2() === o && Math.abs(a.y - y) <= 2, JSON.stringify(a) + ' ' + await open2());
      await tap(p, '#lookBack'); await tap(p, '.optsect[data-sect="Account"]'); await tap(p, '[data-optgo="Leave or erase"]'); await tap(p, PLAN, 900); await tap(p, '#shopMenuP', 900);
      ok('so does a page inside Account', await title(p) === 'Leave or erase', await title(p)); await tap(p, '#lookBack'); ok('…and its ‹ goes to Account', await title(p) === 'Account', await title(p));
      await tap(p, '#lookBack'); await p.fill('#optSearch', 'corner'); await p.waitForTimeout(400); const res = () => p.evaluate(() => document.querySelector('.optpage').innerText.trim());
      const r = await res(); await tap(p, SHOP, 900); await tap(p, '#shopMenu', 900); ok('a search comes back with its words and results', await p.inputValue('#optSearch') === 'corner' && r.length > 0 && await res() === r && await seen(p, '#optSearchClear'), r.slice(0, 60));
      await tap(p, '#setBack', 900); await tap(p, '#shopMenu', 900); ok('‹ on the first screen puts the search away', await p.inputValue('#optSearch') === '' && await seen(p, '.optstytop'), '');
      await tap(p, '.optsect[data-sect="Planning"]'); await tap(p, SHOP, 900); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1800); await tap(p, '#shopMenu', 900);
      ok('the app opened again: Settings starts on its first screen', await title(p) === 'Settings', await title(p));
      await tap(p, '.optsect[data-sect="Account"]'); await tap(p, SHOP, 900); await tap(p, '#shopMenu', 900); await tap(p, '[data-optfold="People"]');
      const who = p.locator('[data-switch-user="P"]'); if (await who.count()) { await who.first().evaluate(e => e.click()); await p.waitForTimeout(700); await tap(p, '#shopMenu', 900); ok('after another person was picked: the first screen', await title(p) === 'Settings' && (await at(p)).y === 0, await title(p)); } else ok('(there is a person to pick)', false);
      await p.context().close();
    })(), (async () => {
      /* what a style carries */
      const p = await open(390, { old: 1 }); p.on('dialog', d => d.accept());
      await p.evaluate(() => Object.entries({ ml_sound: '1', ml_smart: '0', ml_histgroup: 'week', ml_useloc: '1' }).forEach(([k, v]) => localStorage.setItem(k, v))); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1800);
      const MINE = ['ml_sorts', 'ml_sound', 'ml_smart', 'ml_histgroup', 'ml_useloc'], all = () => ls(p, ...MINE);
      await tap(p, '#shopMenu', 900); ok('the ★ style is worn', await on(p) === 'Market', await on(p));
      await tap(p, '.optsect[data-sect="Shopping"]'); await tap(p, '[data-optfold="Behaviour"]'); await tap(p, '[data-opt-sound]:not(.on)'); const mine = await all(); await tap(p, '#lookBack');
      ok('Sort picked: the style is still worn', await on(p) === 'Market' && /alpha/.test(mine), mine);
      await tap(p, '.optstytop [data-style-use="b"]', 2600); ok('Night, saved with other ones and an old sort, changes only the look', await ls(p, 'ml_theme') === 'dark' && await all() === mine && await on(p) === 'Night', await all());
      await tap(p, '.optstytop [data-style-use="a"]', 2600); ok('Market, saved with none, resets none of them', await ls(p, 'ml_theme') === 'light' && await all() === mine, await all());
      await tap(p, '.optsect[data-sect="Look"]'); await p.evaluate(() => { const b = [...document.querySelectorAll('.optgrpbody[data-sc="Look"] .seg button:not(.on)')].filter(e => e.getClientRects().length && e.parentElement.querySelectorAll('.on').length === 1)[0]; b.click(); }); await p.waitForTimeout(500); await tap(p, '#lookBack');
      ok('(a change in Look makes it your own, as before)', await on(p) === 'Your own', await on(p));
      await tap(p, '.optstytop .on'); await tap(p, '.optstytop [data-chip="save"]'); await p.locator('.optstytop [data-chip-name]').fill('Mine'); await tap(p, '.optstytop [data-chip="go"]', 900);
      const k = await p.evaluate(() => JSON.parse(localStorage.getItem('ml_cache_v101')).looks['#styles'].list.find(s => s.name === 'Mine').keys); ok('a new style holds none of them', MINE.every(x => !(x in k)) && !('ml_sayshop' in k) && !('ml_fly' in k), Object.keys(k).join());
      ok('the account keeps the person\'s own', /const PREF_KEYS = \[[^\]]*"ml_smart"[^\]]*"ml_sorts","ml_sound","ml_useloc","ml_histgroup"[^\]]*\]/.test(SRC), ''); await p.context().close();
    })(), (async () => {
      /* the update from v4.08: the fingerprint as that version took it */
      for (const own of [0, 1]) {
        const p = await open(390); const r = await p.evaluate(own => { Object.entries({ ml_sound: '1', ml_sorts: '{"shop":"alpha"}', ml_sort: 'alpha' }).forEach(([k, v]) => localStorage.setItem(k, v)); const src = window.__ex, o = {};
          for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('ml_') && !src.test(k)) o[k] = localStorage.getItem(k); }
          let h = 5381; const str = JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]])); for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;   // v4.08 left out the same five by LOOK_NOT
          localStorage.setItem('ml_mystyle', JSON.stringify({ id: '', at: 0, h: own ? '1' : String(h >>> 0), pend: 0 })); }, own);
        let loads = 0; p.on('load', () => loads++); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(2500); await tap(p, '#shopMenu', 900);
        ok(own ? 'the update: a look of your own stays your own' : 'the update: a phone that wore Market still does, sorted as it was, with one start', await on(p) === (own ? 'Your own' : 'Market') && await ls(p, 'ml_sound', 'ml_sorts') === '1,{"shop":"cat","plan":"cat","v":2}' /* grouped by category it was by category all along; once, js/app.js */ && loads === 1, await on(p) + ' ' + loads + await ls(p, 'ml_sorts')); await p.context().close(); }
    })(), (async () => {
      const p = await open(390, { prices: 1 }); await tap(p, '#shopMenu', 900); await tap(p, '.optsect[data-sect="Shopping"]'); await tap(p, '[data-optfold="Prices"]'); const pc = () => p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ml_cache_v101')).prices || {}).length);
      await p.locator('#optPriceClear').scrollIntoViewIfNeeded(); await shot(p, 'prices');
      const c = await p.evaluate(() => { const b = document.querySelector('#optPriceClear'), x = b.closest('.optdanger'), r = x.getBoundingClientRect(), f = document.querySelector('#optFeedOff').getBoundingClientRect(), m = document.querySelector('[data-optfold="Membership"]').getBoundingClientRect(); return { col: getComputedStyle(b).color, below: r.top - f.bottom, before: m.top - r.bottom, t: x.textContent }; });
      ok('Clear prices and spending is red, last in Prices, set apart, and says for whom (O: it "is going to clear everything")', c.col === 'rgb(194, 74, 51)' && c.below >= 6 && c.before >= 6 && /For everyone on this list/.test(c.t), JSON.stringify(c));
      let q = ''; p.once('dialog', d => { q = d.message(); d.dismiss(); }); await tap(p, '#optPriceClear'); ok('…its question says it too, and Cancel clears nothing', /for everyone on this list\?$/.test(q) && await pc() === 1, q); p.once('dialog', d => d.accept()); await tap(p, '#optPriceClear', 700); ok('…and yes clears them', await pc() === 0 && !await seen(p, '.optdanger')); await p.context().close();
    })(), (async () => {
      const p = await open(390, { keys: { ml_onb: '{"fresh":1,"shops":"skip","visits":{"c1":["2026-12-28"]}}' } }), onb = () => p.evaluate(() => localStorage.getItem('ml_onb'));
      ok('(a new phone is shown the first steps)', await seen(p, '#onbGuide')); await tap(p, '#shopMenu', 900); await tap(p, '.optsect[data-sect="Shopping"]'); await tap(p, '[data-optfold="Behaviour"]');
      const sw = () => p.evaluate(() => [...document.querySelectorAll('[data-opt-onb]')].map(b => b.textContent + b.classList.contains('on') + b.closest('.optsw').getAttribute('aria-label')).join());
      await p.locator('[data-opt-onb="0"]').scrollIntoViewIfNeeded(); ok('First-time questions is a switch, and it is on', await sw() === 'OntrueFirst-time questions,OfffalseFirst-time questions', await sw()); await shot(p, 'switch');
      await tap(p, '[data-opt-onb="0"]'); ok('a tap turns it off, and it shows', /^Onfalse.*Offtrue/.test(await sw()), await sw());
      await tap(p, SHOP, 900); ok('off: nothing is asked on Shop', !await seen(p, '[id^="onb"]')); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1800); ok('…nor after a restart, and the answers are kept', !await seen(p, '[id^="onb"]') && /"shops":"skip"/.test(await onb()), await onb());
      await tap(p, '#shopMenu', 900); await tap(p, '.optsect[data-sect="Shopping"]'); await tap(p, '[data-optfold="Behaviour"]'); await tap(p, '[data-opt-onb="1"]');
      ok('on again: what was skipped can be asked, the shop days are kept', await onb() === '{"fresh":1,"visits":{"c1":["2026-12-28"]}}' && /^Ontrue/.test(await sw()), await onb());
      await tap(p, SHOP, 900); ok('…and Shop asks', await seen(p, '#onbShops, #onbGuide')); await p.context().close();
    })()]);
    ok('no console errors anywhere in the run', errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (e) { ok('suite ran to completion', false, String(e && e.message).slice(0, 300)); }
  if (browser) await browser.close();
  let f = 0; for (const [n, c, x] of results) { if (!c) f++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (x ? '   ' + x : '')); }
  console.log(`\n${results.length - f}/${results.length} passed`); process.exit(f ? 1 : 0);
})();
