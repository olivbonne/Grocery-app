/* v4.08 (O, of the empty Shop page, 28 December 2026: "I don't really like to repeat control, so I don't like the microphone and a plus below the list is
   empty"; from the mock-ups O chose 2, Running low):

   WHAT THESE CHECKS HAVE TO PROVE:
   - an empty list has no microphone and no plus of its own: the round + is the only one; Regular items is one row, and opens in place;
   - what is probably due is offered (bought twice or more, six at most, the most bought first), and not: what is not due, what the household stopped
     buying, a name twice; nothing due, or Restock suggestions off: the basket and one line, in the middle;
   - a tap adds the item with its amount, and the tile stays where it was; a second tap takes it off;
   - the usual list comes back when Shop is pressed, after another page, when the app was put away, at a shop, and when anything else is added;
     a list of the same names that this page did not make is never drawn as tiles (a tap there would take things off in the aisles);
   - a hold hides a wrong guess for the week, over a restart, with Undo; a hold on one that is on the list opens its details;
   - a list with no Regulars yet keeps its Ideas; nothing runs off the screen at 320 to 428, in list, grid and dark; French; no console error. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const DAY = 86400000, NOW = Date.now();
const rec = (name, cat, every, n, ago, more) => [name.toLowerCase() + '|' + cat, Object.assign({ name, cat, qty: 1, weight: '', sub: '', ts: Array.from({ length: n }, (_, i) => NOW - (ago + every * (n - 1 - i)) * DAY) }, more)];
/* six due, most bought first: Milk 8, Bread 7, Bananas 6, Eggs 5, Chicken 4, Butter 3; then Rice 2 (the seventh) */
const DUE = [rec('Butter', 'dairy', 21, 3, 22), rec('Milk', 'dairy', 6, 8, 7, { qty: 2 }), rec('Bananas', 'fruit', 7, 6, 8), rec('Bread', 'bakery', 5, 7, 6), rec('Eggs', 'dairy', 9, 5, 10), rec('Chicken', 'meat', 7, 4, 8), rec('Rice', 'pantry', 14, 2, 15)];
const NOT = [rec('Honey', 'pantry', 30, 3, 5), rec('Candles', 'others', 3, 6, 300), rec('Salt', 'pantry', 10, 1, 40), rec('Milk', 'others', 6, 2, 7)];
const REG = [['Lemon', 'fruit'], ['Garlic', 'veg'], ['Milk', 'dairy'], ['Pasta', 'pantry']].map(([name, cat]) => ({ name, cat, qty: 1, weight: '', note: '' }));
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async (o = {}) => {
      const ctx = await browser.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.dpr || 1, serviceWorkers: 'block', hasTouch: true, reducedMotion: 'reduce' });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(({ o, purch, reg }) => { if (localStorage.getItem('ml_me')) return;
        localStorage.setItem('ml_cache_v101', JSON.stringify({ items: o.items || [], buyAgain: reg, baTomb: {}, stores: [], storeMeta: {}, members: ['O', 'P'], name: 'Sandbox', v: 2, mv: 2, purch, plan: { days: {}, weeks: [], recipes: [] } }));
        localStorage.setItem('ml_lists', JSON.stringify([{ code: 'v101', name: 'Sandbox' }]));
        const L = { ml_lastlist: 'v101', ml_me: 'O', ml_shop: '1', ml_appmig163: '1', ml_onb: '{"done":1,"guide":1,"tip":1}', ml_installhint: '1', ml_theme: 'light', ...(o.ls || {}) };
        for (const k in L) localStorage.setItem(k, L[k]); }, { o, purch: Object.fromEntries(o.purch || DUE.concat(NOT)), reg: o.reg || REG });
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1700); return pg; };
    const S = pg => pg.evaluate(() => { const q = s => document.querySelector(s), r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right) }; };
      const T = [...document.querySelectorAll('[data-low]')], nav = q('.bottomnav, .botnav, #cartNav');
      return { low: T.map(e => e.querySelector('.pname').textContent), note: T.map(e => (e.querySelector('.pnote') || {}).textContent || ''), on: T.filter(e => e.getAttribute('aria-pressed') === 'true').map(e => e.querySelector('.pname').textContent),
        box: T.map(r), title: (q('.empty-title') || {}).textContent || '', sub: (q('.empty-sub') || {}).textContent || '', basket: !!q('.empty .emptybasket'), mic: !!q('#emptyMic, .empty [aria-label*="Say"]'), plus: !!q('#emptyAdd'), pluses: [...document.querySelectorAll('.baplus')].length,
        fab: !!q('#shopAddFab'), regrow: !!q('.plansec.regrow'), reg: r(q('.plansec-h')), cats: document.querySelectorAll('.regcat').length, nav: r(nav), pills: [...document.querySelectorAll('[data-pb="shop.list"] .pill .pname')].map(e => e.textContent),
        toast: (q('#toast') || {}).innerText || '', wide: document.documentElement.scrollWidth, over: document.documentElement.scrollHeight - innerHeight }; });
    const items = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('ml_cache_v101')).items.map(i => [i.name, i.qty, i.cat]));
    const tap = async (pg, n) => { await pg.locator('[data-low]', { hasText: n }).first().click(); await pg.waitForTimeout(250); };
    const hold = async (pg, n) => { const b = await pg.locator('[data-low]', { hasText: n }).first().boundingBox(); await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pg.mouse.down(); await pg.waitForTimeout(620); await pg.mouse.up(); await pg.waitForTimeout(350); };
    const shot = (pg, n) => out ? pg.screenshot({ path: out.replace(/\.png$/, '-' + n + '.png') }) : null;

    let p = await open({ dpr: out ? 2 : 1 }), s = await S(p); await shot(p, 'low');
    ok('no microphone and no plus on the empty page; the round + is there', !s.mic && !s.plus && s.pluses === 0 && s.fab, JSON.stringify([s.mic, s.plus, s.pluses, s.fab]));
    ok('six things due, the most bought first', s.low.join() === 'Milk,Bread,Bananas,Eggs,Chicken,Butter', s.low.join());
    ok('how often, in words', s.note.join() === 'every 6 days,every 5 days,every week,every 9 days,every week,every 3 weeks', s.note.join());
    ok('it says the list is empty, and what the tiles are', s.title === 'Your list is empty' && /Probably running low/.test(s.sub), s.title + ' / ' + s.sub);
    ok('Regular items is one row, on the screen, just over the bar; the page is no taller than with any short list (61, the top bar)', s.regrow && s.cats === 0 && s.reg.b <= s.nav.t && s.reg.b > s.nav.t - 40 && s.over <= 61, JSON.stringify([s.regrow, s.cats, s.reg, s.nav, s.over]));
    const b0 = s.box;
    await tap(p, 'Milk'); await tap(p, 'Eggs'); s = await S(p); await shot(p, 'tapped');
    ok('a tap adds, and every tile stays where it was', s.on.join() === 'Milk,Eggs' && JSON.stringify(s.box) === JSON.stringify(b0), s.on.join() + JSON.stringify([s.box[0], b0[0]]));
    ok('added once each, Milk with its usual two', JSON.stringify((await items(p)).map(i => i.slice(0, 2))) === '[["Milk",2],["Eggs",1]]', JSON.stringify(await items(p)));
    ok('the count, and the way to the list', s.title === '2 on your list' && /Tap Shop/.test(s.sub), s.title + ' / ' + s.sub);
    await tap(p, 'Eggs'); s = await S(p); ok('a second tap takes it off', s.on.join() === 'Milk' && (await items(p)).length === 1, s.on.join());
    await p.locator('#cartNav').click(); await p.waitForTimeout(500); s = await S(p);
    ok('Shop pressed again: the usual list', !s.low.length && s.pills.join() === 'Milk' && !s.regrow, JSON.stringify([s.low, s.pills]));
    await p.context().close();

    p = await open(); await tap(p, 'Milk'); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(300);
    s = await S(p); ok('the app put away and back: the usual list', !s.low.length && s.pills.join() === 'Milk', JSON.stringify([s.low, s.pills])); await p.context().close();

    p = await open(); await tap(p, 'Milk'); await p.locator('#planNav').click(); await p.waitForTimeout(800); await p.locator('#cartNavP').click(); await p.waitForTimeout(800);
    s = await S(p); ok('Plan and back: the usual list', !s.low.length && s.pills.join() === 'Milk', JSON.stringify([s.low, s.pills])); await p.context().close();

    p = await open({ items: [{ id: 'a', name: 'Milk', cat: 'dairy', qty: 1, weight: '', checked: false, tags: [] }] }); s = await S(p);
    ok('a list this page did not make is never tiles to take off', !s.low.length && s.pills.join() === 'Milk', JSON.stringify(s.low)); await p.context().close();

    p = await open(); await p.locator('[data-reg-showall]').click(); await p.waitForTimeout(300); s = await S(p);
    ok('Regular items opens in place', s.cats > 3 && !s.regrow && s.low.length === 6, s.cats);
    await p.locator('[data-reg-showall]').click(); await p.waitForTimeout(300); ok('and folds again', (await S(p)).regrow, '');
    await p.locator('[data-reg-showall]').click(); await p.waitForTimeout(300); await p.locator('[data-regc]').first().click(); await p.waitForTimeout(300);
    await tap(p, 'Milk'); const c = p.locator('[data-reg-add]').first(); if (!await c.count()) for (const x of await p.locator('[data-regc]').all()) { await x.click(); await p.waitForTimeout(150); if (await c.count()) break; }
    await c.click(); await p.waitForTimeout(400); s = await S(p);
    ok('something else added: the usual list, with both, and Regular items still open', !s.low.length && s.pills.length === 2 && s.cats > 3, JSON.stringify([s.low, s.pills, s.cats])); await p.context().close();

    p = await open(); await hold(p, 'Bread'); s = await S(p);
    ok('a hold hides a wrong guess, adds nothing, and says so with Undo', !s.low.includes('Bread') && !(await items(p)).length && /Bread hidden/.test(s.toast) && /Undo/.test(s.toast), JSON.stringify([s.low, s.toast]));
    await p.locator('#undoBtn').click(); await p.waitForTimeout(300); s = await S(p); ok('Undo brings it back', s.low.includes('Bread'), s.low.join());
    await hold(p, 'Bread'); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1700); s = await S(p);
    ok('hidden over a restart; the next one due takes the sixth place', !s.low.includes('Bread') && s.low.includes('Rice') && s.low.length === 6, s.low.join());
    await tap(p, 'Milk'); await hold(p, 'Milk'); ok('a hold on one that is on the list opens its details', await p.evaluate(() => !!document.querySelector('#sheetBg')), ''); await p.context().close();

    for (const [n, o] of [['nothing due', { purch: NOT.slice(0, 3) }], ['Restock suggestions off', { ls: { ml_predict: '{"on":false}' } }]]) {
      p = await open(o); s = await S(p); if (n === 'nothing due') await shot(p, 'calm');
      ok(n + ': the basket and one line, nothing to press but the + and Regular items', !s.low.length && s.basket && s.title === 'Your list is empty' && !s.sub && !s.mic && !s.plus && s.regrow && s.over <= 61, JSON.stringify(s)); await p.context().close(); }
    p = await open({ purch: [], reg: [] }); s = await S(p); await shot(p, 'new');
    ok('a list with no Regulars yet keeps its Ideas in view', s.basket && !s.regrow && s.cats > 3 && await p.evaluate(() => !!document.querySelector('[data-ideas]')), s.cats); await p.context().close();

    const G = v => JSON.stringify({ shop: v, plan: v });
    for (const [n, o] of [['320', { w: 320, h: 568 }], ['428', { w: 428, h: 926 }], ['3 across', { ls: { ml_displays: G('grid3'), ml_fill: 'full' } }], ['4 across at 320', { w: 320, h: 640, ls: { ml_displays: G('grid4') } }], ['a list', { ls: { ml_displays: G('list') } }], ['dark', { ls: { ml_theme: 'dark', ml_displays: G('grid3') } }]]) {
      p = await open(Object.assign({ dpr: out ? 2 : 1 }, o)); await tap(p, 'Milk'); s = await S(p); await shot(p, n.replace(/ /g, ''));
      ok(n + ': six tiles, inside the screen, none over another', s.low.length === 6 && s.wide <= (o.w || 390) && s.box.every(b => b.l >= 0 && b.r <= (o.w || 390) && b.b > b.t) && s.box.every((a, i) => s.box.every((b, j) => j <= i || a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1)), JSON.stringify([s.wide, s.box]));
      ok(n + ': Regular items below them', s.reg.t >= Math.max(...s.box.map(b => b.b)), JSON.stringify(s.reg)); await p.context().close(); }
    p = await open({ ls: { ml_lang: 'fr' } }); s = await S(p); ok('in French', /Touchez pour ajouter/.test(s.sub) && s.note[2] === 'chaque semaine' && s.note[5] === 'toutes les 3 semaines', s.sub + s.note.join()); await p.context().close();
    ok('no console error', !errors.length, errors.join(' | '));
  } catch (e) { ok('suite ran to the end', false, (e.stack || e.message).slice(0, 400)); }
  finally { if (browser) await browser.close(); }
  let f = 0; for (const [n, c, x] of results) { if (!c) f++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  → ' + x)); }
  console.log(`${results.length - f}/${results.length}`); process.exit(f ? 1 : 0);
})();
