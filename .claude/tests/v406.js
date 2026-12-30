/* v4.06 (O, of Shop with the "Which shop are you in?" card: "This screen doesn't look good", and of an empty week: "That plan Monday looks off"; from
   the Shop and Week mock-ups O chose 2 and A):

   WHAT THESE CHECKS HAVE TO PROVE:
   - the question is under the list's name, not a card: the list starts where it starts with nothing asked, and the bar is as tall;
   - it has its own tap (the name's own reaches down over a shop's name), and opens the shops in two even columns under the bar, on the screen, at 320 to 428;
   - the pin says it is asked and opens the same shops; a tap beside, Escape, the name again and anything else in the bar close it;
   - Not now holds for the day, over a restart, and not the day after; Don't ask again holds; Another shop opens the whole list of shops;
   - with the shop known, or nothing in the cart, nothing is asked;
   - no name shows behind the bars: with the list scrolled, the screen from the cart down is the same as with no list, with and without a wallpaper;
     half way up the fade it is not (or the check proves nothing); the last tile can still be scrolled clear of the fade;
   - an empty week has no card and no button, in a list that has planned; one that never has gets the sentence; seven days fit a tall phone; a small one is as it was. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const NAMES = [['Lemon', 'fruit'], ['Arugula leaves', 'veg'], ['Fresh basil leaf', 'veg'], ['Garlic', 'veg'], ['Beef stock', 'meat'], ['Fontina cheese', 'dairy'], ['Fresh mozzarella', 'dairy'], ['Mozzarella', 'dairy'], ['Parmesan', 'dairy'], ['Butter', 'dairy'], ['Yeast', 'pantry'], ['Flour', 'pantry'], ['Oregano', 'pantry'], ['Sugar', 'pantry'], ['Broth', 'pantry'], ['Milk', 'dairy'], ['Eggs', 'dairy'], ['Bread', 'bakery'], ['Rice', 'pantry'], ['Pasta', 'pantry'], ['Yogurt', 'dairy'], ['Apple', 'fruit'], ['Banana', 'fruit'], ['Carrot', 'veg']];
const SHOPS = ['Coles', 'Woolworths', 'Aldi', 'Asian Richmond', 'Asian Glenferrie', 'Dandenong market'];   // SUPERSEDED by v4.11 (one name for each shop, the big ones always there)
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async (w = 390, o = {}) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: o.h || 844 }, deviceScaleFactor: o.dpr || 1, serviceWorkers: 'block', hasTouch: true, geolocation: { latitude: 0, longitude: 0 }, permissions: ['geolocation'], reducedMotion: 'reduce' });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(({ o, NAMES }) => { if (localStorage.getItem('ml_me')) return;
        const items = (o.none ? [] : NAMES).map(([n, c], i) => ({ id: 'i' + i, name: n, cat: c, qty: 1, weight: '', checked: i < (o.done === undefined ? 3 : o.done), checkedAt: Date.now() - 60000 - i, checkedStore: '', tags: [] }));
        localStorage.setItem('ml_cache_v101', JSON.stringify({ items, buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ['O', 'P'], name: 'Sandbox', v: 2, mv: 2, plan: { days: o.days || {}, weeks: [], recipes: [] } }));
        localStorage.setItem('ml_lists', JSON.stringify([{ code: 'v101', name: 'Sandbox' }]));
        const L = { ml_lastlist: 'v101', ml_me: 'O', ml_shop: '1', ml_appmig163: '1', ml_onb: '{"done":1}', ml_installhint: '1', ml_theme: 'light', ml_store: 'auto', ml_useloc: '1', ...(o.ls || {}) };
        for (const k in L) localStorage.setItem(k, L[k]); }, { o, NAMES });
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1900); return pg; };
    const has = (pg, s) => pg.evaluate(s => !!document.querySelector(s), s);
    const box = (pg, s) => pg.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; }, s);
    const tap = async (pg, s) => { await pg.locator(s).first().click(); await pg.waitForTimeout(350); };
    const pic = async (pg, n) => { if (out) await pg.screenshot({ path: out.replace(/\.png$/, '') + '-' + n + '.png' }); };

    /* ── where it is asked ── */
    let pg = await open(390, { dpr: 2, ls: { ml_wall: 'wall-4' } });
    const first = '#zoomer .pill:not(.baadd)';
    ok('"Which shop?" is under the list\'s name, and no card is over the list', await has(pg, '.hsub #hWhich') && !(await has(pg, '.installcard')), '');
    const asked = { bar: (await box(pg, '#topfix')).h, list: (await box(pg, first)).t }; await pic(pg, 'ask');
    const off = await open(390, { ls: { ml_wall: 'wall-4', ml_store: 'home' } });
    ok('the bar is as tall, and the list starts at the same place, as with nothing asked', Math.abs(asked.bar - (await box(off, '#topfix')).h) < 1 && Math.abs(asked.list - (await box(off, first)).t) < 1, JSON.stringify(asked) + ' ' + (await box(off, '#topfix')).h + ' ' + (await box(off, first)).t);
    await off.context().close();
    ok('the pin says it is asked, to the eye', await pg.evaluate(() => { const p = document.querySelector('#tcShop'); return p.matches('.ask') && getComputedStyle(p, '::after').content !== 'none'; }), '');
    const hit = await pg.evaluate(() => { const b = document.querySelector('#hWhich').getBoundingClientRect(), n = document.querySelector('.lsname').getBoundingClientRect(), at = (x, y) => { const e = document.elementFromPoint(x, y); return e && (e.closest('#hWhich') ? 'which' : e.closest('#listSwitch') ? 'lists' : e.id || e.className); };
      return [at(b.left + 20, b.top + b.height / 2), at(b.left + 20, b.bottom + 6), at(b.left + 20, b.top + 1), at(n.left + 20, n.top + n.height / 2)].join(); });
    ok('a tap on it, and just under it, is its own; the name still opens the lists', hit === 'which,which,which,lists', hit);

    /* ── its shops ── */
    await tap(pg, '#hWhich');
    ok('a tap opens the shops, and says so', await has(pg, '#whPan') && await pg.getAttribute('#hWhich', 'aria-expanded') === 'true', ''); await pic(pg, 'open');
    const names = await pg.evaluate(() => [...document.querySelectorAll('#whPan [data-onb-here]')].map(b => b.textContent));
    ok('they are this list\'s shops, all of them', names.slice().sort().join() === SHOPS.slice().sort().join(), names.join());
    await tap(pg, '#hWhich'); ok('a second tap closes them', !(await has(pg, '#whPan')) && await has(pg, '#hWhich'), '');
    await tap(pg, '#tcShop'); ok('the pin opens the same', await has(pg, '#whPan') && !(await has(pg, '#spSheet')), '');
    await pg.mouse.click(195, 760); await pg.waitForTimeout(300); ok('a tap beside closes them, and it is still asked', !(await has(pg, '#whPan')) && await has(pg, '#hWhich'), '');
    await tap(pg, '#hWhich'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300); ok('so does Escape', !(await has(pg, '#whPan')), '');
    await tap(pg, '#hWhich'); await tap(pg, '#listSwitch'); ok('something else in the bar closes them and does its own thing', !(await has(pg, '#whPan')) && await pg.getAttribute('#listSwitch', 'aria-expanded') === 'true', '');
    await pg.reload(); await pg.waitForTimeout(1700);
    await tap(pg, '#hWhich'); await tap(pg, '#whOther'); ok('Another shop opens every shop, with Home and New shop', await has(pg, '#spSheet [data-sm-store="home"]') && await has(pg, '#spSheet [data-sm-storeadd]') && !(await has(pg, '#whPan')), '');
    await tap(pg, '#spClose');

    /* ── the answers ── */
    await tap(pg, '#hWhich'); await tap(pg, '#onbWhichLater');
    ok('Not now: gone, and a word says for how long', !(await has(pg, '#hWhich')) && !(await has(pg, '.hic.ask')) && /today/.test(await pg.textContent('#toast')), '');
    await pg.reload(); await pg.waitForTimeout(1700); ok('…also after the app is opened again that day', !(await has(pg, '#hWhich')), '');
    await pg.evaluate(() => { const o = JSON.parse(localStorage.getItem('ml_onb')); o.whichDay = '2026-01-01'; localStorage.setItem('ml_onb', JSON.stringify(o)); });
    await pg.reload(); await pg.waitForTimeout(1700); ok('…and asked again another day', await has(pg, '#hWhich'), '');
    await tap(pg, '#hWhich'); const vic = await pg.evaluate(() => [...document.querySelectorAll('#whPan [data-onb-here]')].find(b => b.textContent === 'Coles').dataset.onbHere); await tap(pg, `#whPan [data-onb-here="${vic}"]`); await pg.waitForTimeout(900);
    ok('a shop: it is saved here, its name takes the question\'s place', /^Coles$/.test((await pg.textContent('.hsub')).trim()) && !(await has(pg, '#hWhich')) && await pg.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ml_storelocs'))).length === 1 && JSON.parse(localStorage.getItem('ml_cache_v101')).items.some(i => i.checked && i.checkedStore && i.checkedStore === Object.keys(JSON.parse(localStorage.getItem('ml_storelocs')))[0])) /* a shop of that name, kept behind it */, await pg.textContent('.hsub').catch(() => 'no line'));
    await pic(pg, 'known'); await pg.context().close();
    pg = await open(); await tap(pg, '#hWhich'); await tap(pg, '#onbWhichNever'); await pg.reload(); await pg.waitForTimeout(1700);
    ok('Don\'t ask again is kept, and the pin opens every shop as before', !(await has(pg, '#hWhich')) && await tap(pg, '#tcShop').then(() => has(pg, '#spSheet')), ''); await pg.context().close();
    pg = await open(390, { done: 0 }); ok('nothing in the cart: nothing asked', !(await has(pg, '#hWhich')), ''); await pg.context().close();

    /* ── every width, both languages, dark ── */
    for (const [w, more] of [[320, { ml_lang: 'fr' }], [360, { ml_theme: 'dark' }], [428, { ml_theme: 'ink' }]]) {
      pg = await open(w, { ls: more }); await tap(pg, '#hWhich'); await pic(pg, 'w' + w);
      const g = await pg.evaluate(() => { const r = e => e.getBoundingClientRect(), b = [...document.querySelectorAll('#whPan .whgrid button')].map(r), f = [...document.querySelectorAll('#whPan .whfoot button')], p = r(document.querySelector('#whPan')), bar = r(document.querySelector('#topfix'));
        const rgb = c => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); }, lum = c => { const [a, b, d] = rgb(c).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * a + .7152 * b + .0722 * d; };
        const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); }, paper = getComputedStyle(document.body).getPropertyValue('--paper').trim();
        return { even: new Set(b.map(x => Math.round(x.width))).size === 1 && new Set(b.map(x => Math.round(x.left))).size === 2, tall: [...b, ...f.map(r)].every(x => x.height >= 44), in: p.left >= 0 && p.right <= innerWidth && p.bottom < innerHeight, under: Math.abs(p.top - bar.bottom) <= 1.5,
          foot: f.every(x => x.scrollWidth <= x.clientWidth + 1) && f.slice(1).every((x, i) => r(x).left >= r(f[i]).right), one: new Set(f.map(x => Math.round(r(x).height))).size === 1, wide: document.documentElement.scrollWidth <= innerWidth, bar: document.elementFromPoint(r(document.querySelector('#hWhich')).left + 10, r(document.querySelector('#hWhich')).top + 5).closest('#hWhich') !== null, cr: Math.round(cr(getComputedStyle(document.querySelector('#hWhich')).color, paper) * 10) / 10 }; });
      ok(`at ${w} px: two even columns under the bar, on the screen, every button 44 or taller and whole`, g.even && g.tall && g.in && g.under && g.foot && g.wide && g.bar, JSON.stringify(g));
      ok(`…and the question reads clearly on the bar (4.5 to 1)`, g.cr >= 4.5, g.cr); await pg.context().close(); }

    /* ── nothing half hidden behind the bars ── */
    const strip = (p, y, h) => p.screenshot({ clip: { x: 0, y, width: 390, height: h } });
    const same = async (p, a, b) => p.evaluate(async ([a, b]) => { const im = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
      const [m, n] = [await im(a), await im(b)]; let d = 0; for (let i = 0; i < m.length; i += 4) if (Math.max(Math.abs(m[i] - n[i]), Math.abs(m[i + 1] - n[i + 1]), Math.abs(m[i + 2] - n[i + 2])) > 6) d++; return d; }, [a.toString('base64'), b.toString('base64')]);
    for (const [nm, ls] of [['a wallpaper', { ml_wall: 'wall-4' }], ['none', { ml_wall: '' }], ['a plain colour', { ml_wall: '#7BA05B' }], ['none, in the dark', { ml_theme: 'dark', ml_wall: '' }]]) {
      pg = await open(390, { ls: { ...ls, ml_store: 'home' } }); await pg.evaluate(() => window.scrollTo(0, 60) /* v4.11: the regulars left the end of the list, so it is shorter */); await pg.waitForTimeout(400);
      const top = Math.round((await box(pg, '#checkedbar')).t);
      const a = await strip(pg, top, 844 - top), a2 = await strip(pg, top - 40, 34); if (nm === 'a wallpaper') await pic(pg, 'fade');
      await pg.evaluate(() => { document.querySelector('.zoomwrap').style.visibility = 'hidden'; }); await pg.waitForTimeout(200);
      const b = await strip(pg, top, 844 - top), b2 = await strip(pg, top - 40, 34);
      const d = await same(pg, a, b), d2 = await same(pg, a2, b2);
      ok(`with ${nm}: from the cart down the screen is the same with the list and without it; just above, it is not`, d <= 20 && d2 > 500, d + ' / ' + d2);
      await pg.evaluate(() => { document.querySelector('.barfade').style.display = 'none'; }); await pg.waitForTimeout(200);
      const d3 = await same(pg, b, await strip(pg, top, 844 - top)); ok(`…and what fades into is the page's own background, to the pixel`, d3 <= 20, d3);
      if (nm === 'a wallpaper') { await pg.evaluate(() => { document.querySelector('.zoomwrap').style.visibility = ''; document.querySelector('.barfade').style.display = ''; window.scrollTo(0, 99999); }); await pg.waitForTimeout(500);
        const last = await pg.evaluate(() => Math.max(...[...document.querySelectorAll('#zoomer .pill')].map(e => e.getBoundingClientRect().bottom))), cart = (await box(pg, '#checkedbar'));
        ok('the last tile scrolls clear of the fade', last <= cart.t - 24, last + ' ' + cart.t); ok('the cart\'s row is slimmer (it was 58), its buttons still 44', cart.h <= 53 && (await box(pg, '#sweepBtn')).h >= 44 && (await box(pg, '#checkedHead')).h >= 44, cart.h); }
      await pg.context().close(); }

    /* ── the empty week ── */
    const D = n => { const d = new Date(Date.now() + n * 86400000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const PLANNED = { [D(-20)]: [{ id: 'p1', kind: 'food', name: 'Pizza', slot: 'dinner' }] };
    pg = await open(390, { dpr: 2, days: PLANNED, ls: { ml_wall: 'wall-4' } }); await tap(pg, '#planNav'); await RF.week(pg); await tap(pg, '#pwNext'); await pg.waitForTimeout(300); await pic(pg, 'week');
    const wk = await pg.evaluate(() => { const r = [...document.querySelectorAll('.planday')].map(e => e.getBoundingClientRect()), l = document.querySelector('.planweek').getBoundingClientRect(), n = document.querySelector('#bottomnav').getBoundingClientRect();
      return { n: r.length, card: !!document.querySelector('.wklead, #pwHint'), text: /Plan Monday|Plan today|one tap/.test(document.querySelector('#zoomer').textContent), gap: Math.round(r[0].top - l.bottom), h: r.map(x => Math.round(x.height)), clear: Math.round(n.top - r[6].bottom), box: document.querySelector('.pgbox').getBoundingClientRect().width }; });
    ok('next week, empty: the days right under the week\'s name, no card, no Plan Monday', wk.n === 7 && !wk.card && !wk.text && wk.gap <= 14, JSON.stringify(wk));
    ok('all seven days are in view on a tall phone, clear of the bar, with a little more room each (they were 53)', wk.clear >= 0 && wk.h.every(h => h >= 60 && h <= 66) && wk.box === 48, JSON.stringify(wk));
    await tap(pg, '.planday .pghost'); ok('a day\'s own + still starts it', await has(pg, '.prview .prfor'), ''); await pg.context().close();
    pg = await open(390, {}); await tap(pg, '#planNav'); await RF.week(pg);
    ok('a list that has never planned a meal gets the sentence, with no button', await has(pg, '.wklead') && !(await has(pg, '.wklead button')) /* v4.11: new words, .planhint before */, ''); await pic(pg, 'never'); await pg.context().close();
    pg = await open(375, { h: 667, days: PLANNED }); await tap(pg, '#planNav'); await RF.week(pg); await tap(pg, '#pwNext');
    ok('a small phone keeps its rows', (await box(pg, '.planday')).h <= 54, (await box(pg, '.planday')).h); await pg.context().close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
