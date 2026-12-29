/* v4.04 (O, 27 December 2026: "Still not satisfied with 3 dots, make some proposal, go directly to settings page?"; from the mock-ups, "Do 1, but also move
   language into account below your account setting"):

   WHAT THESE CHECKS HAVE TO PROVE:
   - the top bar of Shop, Recipes and Week has a gear, named Settings, a finger wide; one tap opens Settings on its first screen, with no menu in between;
   - the styles are the first row there, above Look, ★ first; one tap puts one on and stays on that screen, and the ‹ still goes back to the page it was opened from;
     a tap on the one that is on opens its menu under the row, and the chips do not move; it fits at 320 in French with four styles; a list with no style has no row;
     a search shows Look's Style row, not this one too;
   - Language is in Account, just under Your account, not on the first screen; it changes the language there; the search finds it by Language and by Langue;
   - Share stands on the row of the list you are on, in Your lists: a tap, or Enter, opens Share list and does not pick the list; the other lists keep it in their ⋯;
   - Save or clear this week is under the week's days, above the bottom bar's reach, also on an empty week; its sheet has what the ⋯ had: Add this week to the list,
     Save, Reuse, Clear; it is not on Recipes;
   - nothing of the old menu is left on the page. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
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
      await pg.addInitScript(o => { if (localStorage.getItem('ml_me')) return;
        const items = ['Zucchini', 'Apple'].map((n, i) => ({ id: 'i' + i, name: n, cat: ['vegetable', 'fruit'][i], qty: 1, weight: '', checked: false, tags: [] }));
        const d = new Date(), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        localStorage.setItem('ml_cache_v101', JSON.stringify({ items, buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ['O', 'P'], name: 'Groceries', v: 2, mv: 2,
          plan: { days: { [k]: [{ id: 'm1', kind: 'food', name: 'Leeks', cat: 'vegetable', slot: '' }] }, recipes: [], saved: [{ id: 's1', name: 'Holiday week', days: { 0: [{ id: 'x', kind: 'food', name: 'Peas', cat: 'vegetable' }] } }] },
          ...(o.styles ? { looks: { '*': { keys: { ml_theme: 'light' }, at: 1 }, '#styles': { at: 1, by: 'O', def: 'a', defAt: 1, tomb: {}, list: o.styles.map(([id, name, th]) => ({ id, name, at: 1, by: 'O', keys: { ml_theme: th } })) } } } : {}) }));
        localStorage.setItem('ml_lists', JSON.stringify([{ code: 'v101', name: 'Groceries' }, { code: 'v102', name: 'Beach house' }]));
        const L = { ml_lastlist: 'v101', ml_me: 'O', ml_shop: '1', ml_appmig163: '1', ml_onb: '{"done":1}', ml_installhint: '1', ml_theme: 'light', ml_fill_v141: '1', ml_fill: 'empty', ml_store: 'home', ...(o.keys || {}) };
        for (const k in L) localStorage.setItem(k, L[k]); }, { styles: STYLES.slice(0, 2), ...o });
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1800); return pg; };
    const tap = async (p, s, w) => { await p.locator(s).first().click(); await p.waitForTimeout(w || 500); };
    const seen = (p, s) => p.evaluate(s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length > 0), s);
    const title = p => p.evaluate(() => document.querySelector('.topfix [role="heading"]').textContent.trim());
    const shot = async (p, n) => { if (out) await p.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }); };
    const first = p => p.evaluate(() => [...document.querySelectorAll('.optpage > :is(.optstytop, .optlang, .optsect, .optgo)')].filter(e => e.getClientRects().length).map(e => e.dataset.sect || (e.matches('.optstytop') ? 'Styles' : 'other')).join());
    const chips = p => p.evaluate(() => [...document.querySelectorAll('.optstytop .stylechips > button')].map(b => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), on: b.classList.contains('on'), x: Math.round(r.x), y: Math.round(r.y), h: r.height, r: r.right }; }));
    const old = p => p.evaluate(() => document.querySelectorAll('#shopMenuEl, .smenu, .smbg, #smSettings, [data-sm-sort], [role="menu"]').length);
    const gear = (p, s) => p.evaluate(s => { const b = document.querySelector(s), r = b.getBoundingClientRect(); return { l: b.getAttribute('aria-label'), w: r.width, h: r.height, right: r.right, pop: b.hasAttribute('aria-haspopup'), c: b.querySelectorAll('svg circle').length, n: b.parentElement.querySelectorAll('button').length }; }, s);

    await Promise.all([(async () => {
      /* the gear, on the three pages; the styles */
      const p = await open(390); let g = await gear(p, '#shopMenu'); await shot(p, 'shop');
      ok('Shop has a gear named Settings, a finger wide, and it is no menu', g.l === 'Settings' && g.w >= 44 && g.h >= 44 && g.right <= 390 && !g.pop && g.c === 1 && g.n === 1, JSON.stringify(g));
      await tap(p, '#shopMenu', 800); ok('one tap opens Settings, with nothing of the old menu', await title(p) === 'Settings' && await old(p) === 0, await title(p)); await shot(p, 'settings');
      ok('its first screen: the styles, then the five sections, and no Language', await first(p) === 'Styles,Look,Shopping,Planning,Account,Help', await first(p));
      let c = await chips(p); ok('the ★ style first, worn, every one a finger high', c.map(x => x.t).join() === '★ Market,Night' && c[0].on && !c[1].on && c.every(x => x.h >= 44), JSON.stringify(c));
      const place = await p.evaluate(() => { const a = document.querySelector('.optstytop').getBoundingClientRect(), s = document.querySelector('.optsearch').getBoundingClientRect(), l = document.querySelector('.optsect[data-sect="Look"]').getBoundingClientRect(); return [s.bottom, a.top, a.bottom, l.top]; });
      ok('…between the search and Look', place[0] <= place[1] && place[2] <= place[3], place.join());
      await tap(p, '.optstytop .on'); const c2 = await chips(p), m = await p.evaluate(() => { const e = document.querySelector('.optstytop .chipmenu'), r = e && e.getBoundingClientRect(); return e ? { top: r.top, w: r.width, y: scrollY, n: e.querySelectorAll('button').length } : null; });
      ok('a tap on the style that is on opens its menu under the row, and nothing moves', m && m.top >= c[0].y + c[0].h && m.w > 280 && m.y === 0 && c2[0].x === c[0].x && c2[0].y === c[0].y, JSON.stringify({ m, c: c[0], c2: c2[0] })); await shot(p, 'style-menu');
      await tap(p, '.optstytop .on'); ok('…and the next tap closes it', !await seen(p, '.chipmenu'), '');
      await tap(p, '.optstytop [data-style-use="b"]', 2600); c = await chips(p);
      ok('a tap on a style puts it on, and you are still on the first screen of Settings', await title(p) === 'Settings' && await p.evaluate(() => localStorage.getItem('ml_theme')) === 'dark' && c[1].on && !await seen(p, '#lookBack'), JSON.stringify(c)); await shot(p, 'settings-night');
      await p.fill('#optSearch', 'style'); await p.waitForTimeout(400); ok('a search for style shows Look\'s row, not both', !await seen(p, '.optstytop') && await seen(p, '.optgrpbody[data-sc="Look"] .stylechips'), '');
      await tap(p, '#optSearchClear'); await tap(p, '#setBack', 900); ok('the ‹ goes back to Shop', await seen(p, '#shopMenu') && !await seen(p, '.optpage'), '');
      await tap(p, '#planNav', 900); g = await gear(p, '#shopMenuP'); ok('Recipes has the gear too', g.l === 'Settings' && g.w >= 44 && !await seen(p, '#pwMore'), JSON.stringify(g));
      await tap(p, '#shopMenuP', 800); ok('…which opens Settings, and its ‹ says Back to Plan', await title(p) === 'Settings' && await p.getAttribute('#setBack', 'aria-label') === 'Back to Plan', await title(p));
      await tap(p, '.optstytop [data-style-use="a"]', 2600); await tap(p, '#setBack', 900); ok('…also after a style was put on there', await seen(p, '#shopMenuP'), '');
      await tap(p, '#pvWeek'); ok('Week has it as well', await seen(p, '#shopMenuP'), '');

      /* what the ⋯ had for the week */
      const f = await p.evaluate(() => { const b = document.querySelector('#pwMore'), r = b.getBoundingClientRect(), l = document.querySelector('.wklist').getBoundingClientRect(); return { t: b.textContent, h: r.height, under: r.top >= l.bottom, nav: r.bottom < document.querySelector('#bottomnav').getBoundingClientRect().top }; });
      ok('Save or clear this week is under the days, in reach', f.t === 'Save or clear this week' && f.h >= 44 && f.under && f.nav, JSON.stringify(f)); await shot(p, 'week');
      await tap(p, '#pwMore'); ok('its sheet can add the week to the list, save it, reuse one, and clear it', await seen(p, '#pwAll') && await seen(p, '#pwSave') && await seen(p, '#pwReuse') && await seen(p, '#pwClear'), ''); await shot(p, 'week-sheet');
      await tap(p, '#pwAll', 800); ok('Add this week to the list opens the review, with the sheet put away', !await seen(p, '#pwSheet') && /Leeks/.test(await p.locator('.smartchip').first().textContent()), '');
      await p.evaluate(() => document.querySelector('#smartCancel').click()); await p.waitForTimeout(500); await tap(p, '#pwNext'); await tap(p, '#pwMore');
      ok('on an empty week there is nothing to add or save, and Reuse is there', !await seen(p, '#pwAll') && await p.evaluate(() => document.querySelector('#pwSave').disabled && document.querySelector('#pwClear').disabled) && await seen(p, '#pwReuse'), ''); await p.context().close();
    })(), (async () => {
      /* Language */
      const p = await open(390); await tap(p, '#shopMenu', 800); await tap(p, '.optsect[data-sect="Account"]'); await shot(p, 'account');
      const a = await p.evaluate(() => [...document.querySelectorAll('.optgrpbody[data-sc="Account"] > .optcell')].filter(e => e.getClientRects().length).slice(0, 4).map(e => (e.querySelector('.optsname, .optlabel') || e).textContent.replace(/i$/, '').trim()));
      ok('Account: You, Your account, then Language just under it, then New versions first', a.join() === 'You,Your account,Language,New versions first', a.join());
      const s = await p.evaluate(() => [...document.querySelectorAll('.optlang .seg button')].map(b => { const r = b.getBoundingClientRect(); return [b.textContent, b.classList.contains('on'), r.right <= innerWidth - 12].join(); }).join(' '));
      ok('…with a button a language, the one in use lit', s === 'English,true,true Français,false,true', s);
      await tap(p, '[data-opt-lang="fr"]', 900); ok('a tap changes the language, and Account stays open', await title(p) === 'Compte' && await seen(p, '.optlang') && /Langue/.test(await p.locator('.optlang').textContent()), await title(p)); await shot(p, 'account-fr');
      await tap(p, '[id^="cartNav"]', 900); await tap(p, '#shopMenu', 800); ok('left there and opened again by the gear, Settings is on Account still (SUPERSEDED by v4.09: it was on its first screen), and ‹ brings the styles', await title(p) === 'Compte', await title(p)); await tap(p, '#lookBack'); ok('…', await title(p) === 'Réglages' && await seen(p, '.optstytop'), await title(p));
      for (const q of ['language', 'langue']) { await p.fill('#optSearch', q); await p.waitForTimeout(400); ok(`the search finds it by "${q}"`, await seen(p, '.optlang [data-opt-lang="en"]'), ''); }
      await tap(p, '[data-opt-lang="en"]', 900); ok('…and it can be changed right there', await p.evaluate(() => localStorage.getItem('ml_lang')) === 'en', ''); await p.context().close();
    })(), (async () => {
      /* Share, on the list's row */
      const p = await open(390); await tap(p, '#listSwitch'); await shot(p, 'lists');
      const r = await p.evaluate(() => { const b = [...document.querySelectorAll('.listpick .lp-share')], x = b[0].getBoundingClientRect(); return { n: b.length, cur: !!b[0].closest('.listpick.cur'), t: b[0].textContent.trim(), h: x.height, right: x.right <= b[0].nextElementSibling.getBoundingClientRect().left + 1 }; });
      ok('Your lists: Share stands on the row of the list you are on, only there', r.n === 1 && r.cur && r.t === 'Share' && r.h >= 44 && r.right, JSON.stringify(r));
      await tap(p, '.listpick.cur .lp-more'); ok('its ⋯ does not repeat it', await p.evaluate(() => { const o = document.querySelector('.lp-opts'); return !!o && !o.querySelector('[data-lo-share]') && !!o.querySelector('[data-lo-rename]'); }), '');
      await tap(p, '.listpick:not(.cur) .lp-more'); ok('another list keeps Share in its ⋯', await p.evaluate(() => !!document.querySelector('.lp-opts [data-lo-share="v102"]')), '');
      await tap(p, '.lp-share', 700); ok('a tap opens Share list, still on this list', await seen(p, '#shareSheet') && /Share list/.test(await p.locator('#shareT').textContent()) && await p.evaluate(() => localStorage.getItem('ml_lastlist')) === 'v101', '');
      await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1600); await tap(p, '#listSwitch'); await p.focus('.lp-share'); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
      ok('…and so does Enter on it', await seen(p, '#shareSheet'), ''); await p.context().close();
    })(), (async () => {
      /* small, French, four styles; no style at all */
      const p = await open(320, { styles: STYLES, keys: { ml_lang: 'fr' } }); await tap(p, '#shopMenu', 800); const c = await chips(p); await shot(p, 'settings-320-fr');
      ok('320, French, four styles: all of them inside the row, and no two rows with one name', c.length === 4 && c.every(x => x.r <= 308 && x.h >= 44) && await p.evaluate(() => document.querySelector('.optstytop .optlabel').textContent === 'Mes styles' && document.documentElement.scrollWidth <= innerWidth), JSON.stringify(c));
      await tap(p, '#setBack', 900); await tap(p, '#listSwitch'); ok('…and Share fits beside the list\'s name', await p.evaluate(() => { const n = document.querySelector('.listpick.cur .lp-name').getBoundingClientRect(), s = document.querySelector('.lp-share').getBoundingClientRect(); return n.width > 60 && n.right <= s.left && s.right <= innerWidth; }), ''); await shot(p, 'lists-320-fr'); await p.context().close();
      const q = await open(390, { styles: null }); await tap(q, '#shopMenu', 800); ok('a list with no style has no empty row', await first(q) === 'Look,Shopping,Planning,Account,Help', await first(q)); await q.context().close();
    })()]);
    ok('no console errors anywhere in the run', errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (e) { ok('suite ran to completion', false, String(e && e.message).slice(0, 300)); }
  if (browser) await browser.close();
  let f = 0; for (const [n, c, x] of results) { if (!c) f++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (x ? '   ' + x : '')); }
  console.log(`\n${results.length - f}/${results.length} passed`); process.exit(f ? 1 : 0);
})();
