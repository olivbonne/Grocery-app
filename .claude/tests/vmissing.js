/* v4.09 — one photo, and what's probably missing (js/missing.js, api/fridge.js). O, 28 December 2026: "I don't want you to tell me what's in there ... I want you to
   tell me what's missing", "I don't want to go to the menu to say what's in the fridge. I want you to directly know"; of three mock-ups, "Build 1".

   WHAT THESE CHECKS HAVE TO PROVE:
   - Photo on Shop and on Recipes sends a small copy to be looked at, and nothing else, first; a fridge comes to the page, a list, a recipe and a receipt go to
     their own readers; not sure asks with four ways; a look that fails or hangs leaves the photo to the page's own reader, as before; picking a dish for a day is not looked at;
   - a tile is something not seen AND due or needed by a dinner in the next seven days, six at most; what is not due waits folded; what was seen, what isn't kept in a
     fridge, what is in the cart or hidden as a wrong guess is nowhere; nothing the app wasn't asked about is said to be in the photo;
   - a tap adds with its amount, a second takes it off; a dinner's thing counts as sent by its week, and no longer once taken off;
   - another photo is read with the first: what turns up leaves; four at most; a failure there keeps the page;
   - what is on the list but in the photo can be taken off, with Undo, and is never recorded as bought;
   - nothing to compare with: the photo isn't sent; failures say why, with Try again; every wait shows; French; 320 to 428 wide, dark; no console error. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const DAY = 86400000, NOW = Date.now(), PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const rec = (name, cat, every, n, ago, more) => [name.toLowerCase() + '|' + cat, Object.assign({ name, cat, qty: 1, weight: '', sub: '', ts: Array.from({ length: n }, (_, i) => NOW - (ago + every * (n - 1 - i)) * DAY) }, more)];
const DUE = [rec('Milk', 'dairy', 6, 8, 7, { qty: 2 }), rec('Yoghurt', 'dairy', 7, 7, 8), rec('Eggs', 'dairy', 9, 5, 10), rec('Butter', 'dairy', 21, 3, 22), rec('Rice', 'pantry', 14, 4, 15), rec('Spinach', 'vegetable', 7, 3, 8)];
const NOT = [rec('Cheddar', 'dairy', 30, 3, 5), rec('Carrots', 'vegetable', 14, 4, 3), rec('Candles', 'others', 3, 6, 300), rec('Salt', 'pantry', 10, 1, 40)];
const dk = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const TACOS = { id: 'r1', name: 'Fish tacos', emoji: '', servings: 4, steps: ['Cook.'], src: '', ing: [{ name: 'lime', cat: 'fruit', qty: 2, weight: '' }, { name: 'coriander', cat: 'vegetable', qty: 1, weight: '' }, { name: 'water', cat: '', qty: 1, weight: '' }] };
const PLAN = { days: { [dk(1)]: [{ id: 'e1', kind: 'recipe', rid: 'r1', name: 'Fish tacos', serves: 4, slot: 'dinner' }] }, weeks: [], recipes: [TACOS] };
const it = (id, name, cat, more) => Object.assign({ id, name, cat, qty: 1, weight: '', checked: false, tags: [] }, more);
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    /* ai: { what, seen:[names], away:[names], fail:{kind:code}, hold } — the reader answers by name, so a check says what is in the photo */
    const open = async (o = {}) => {
      const ctx = await browser.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: out ? 2 : 1, serviceWorkers: 'block', hasTouch: true, reducedMotion: 'reduce' });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(8000); pg.sent = []; pg.ai = Object.assign({ what: 'fridge', seen: [], away: [] }, o.ai);
      await ctx.route('**/api/**', async r => { const b = JSON.parse(r.request().postData() || '{}'), u = new URL(r.request().url()).pathname.replace('/api/', ''); pg.sent.push(Object.assign({ u }, b));
        const send = (s, j) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(j) }).catch(() => {}), bad = (pg.ai.fail || {})[b.kind || u];
        if (pg.ai.hold) await new Promise(z => { pg.go = z; });
        if (bad) return send(502, { error: 'no', code: bad });
        if (u === 'fridge' && b.kind === 'sort') return send(200, { what: pg.ai.what });
        const at = L => L.map(n => b.names.indexOf(n)).filter(i => i >= 0);
        if (u === 'fridge' && b.kind === 'missing') return send(200, { seen: at(pg.ai.seen), away: at(pg.ai.away) });
        if (u === 'receipt') return send(200, { store: '', place: '', date: '', total: 3, items: [{ raw: 'MILK', name: 'Milk', qty: 1, weight: '', note: '', unit_price: 3, per: '', price: 3, category: 'fresh' }], discounts: [] });
        if (u === 'recipe') return send(200, { title: b.kind === 'list' ? '' : 'Lemon cake', servings: 4, items: [{ name: 'flour', qty: 1, weight: '200g', category: 'bulk' }], steps: ['Bake.'] });
        return send(404, {}); });
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 200)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(({ o, purch, plan }) => { if (localStorage.getItem('ml_me')) return;
        localStorage.setItem('ml_cache_v101', JSON.stringify({ items: o.items || [], buyAgain: o.reg || [], baTomb: {}, stores: [], storeMeta: {}, members: ['O', 'P'], name: 'Sandbox', v: 2, mv: 2, purch, plan }));
        localStorage.setItem('ml_lists', JSON.stringify([{ code: 'v101', name: 'Sandbox' }]));
        const L = { ml_lastlist: 'v101', ml_me: 'O', ml_shop: '1', ml_appmig163: '1', ml_onb: '{"done":1,"guide":1,"tip":1}', ml_installhint: '1', ml_theme: 'light', ...(o.ls || {}) };
        for (const k in L) localStorage.setItem(k, L[k]); }, { o, purch: Object.fromEntries(o.purch || DUE.concat(NOT)), plan: o.plan || PLAN });
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1700); return pg; };
    const choose = async (pg, press, n) => { await press(); const fc = pg.waitForEvent('filechooser'); await pg.locator('#photoAsk [data-ph="library"]').click(); await (await fc).setFiles(Array.from({ length: n || 1 }, (_, i) => ({ name: 'f' + i + '.png', mimeType: 'image/png', buffer: PNG }))); };
    const shopPhoto = pg => choose(pg, async () => { await pg.locator('#shopAddFab').click(); await pg.waitForTimeout(350); await pg.locator('#addFan [data-way="photo"]').click(); });
    const recipes = async pg => { await pg.locator('#planNav').click(); await pg.waitForTimeout(700); await require('./_recipe-form.js').recipes?.(pg); };
    const recPhoto = (pg, n) => choose(pg, async () => { await pg.locator('#planAddFab').click(); await pg.waitForTimeout(350); await pg.locator('#addFan [data-way="photo"]').click(); }, n);
    const done = async pg => { await pg.waitForSelector('#msDone, #msAgain, [data-ms]'); await pg.waitForTimeout(150); };
    const S = pg => pg.evaluate(() => { const q = s => document.querySelector(s), T = [...document.querySelectorAll('#msSheet .pill.tile')]; return { title: (q('#msTitle') || {}).textContent || '', sub: (q('.mssub') || {}).textContent || '', say: (q('.mssay') || {}).textContent || '', tiles: T.map(e => e.querySelector('.pname').textContent), note: T.map(e => (e.querySelector('.pnote') || {}).textContent || ''),
      on: T.filter(e => e.getAttribute('aria-pressed') === 'true').map(e => e.querySelector('.pname').textContent), chips: [...document.querySelectorAll('.mschips button')].map(b => b.textContent), found: (q('.msnote') || {}).textContent || '', spare: (q('.msspare span') || {}).textContent || '', done: (q('#msDone') || {}).textContent || '', text: (q('#msSheet') || {}).innerText || '', wide: document.documentElement.scrollWidth, toast: (q('#toast') || {}).innerText || '' }; });
    const cache = pg => pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('ml_cache_v101')); return { items: c.items.map(i => [i.name, i.qty]), sent: (c.plan || {}).sent || {}, purch: JSON.stringify(c.purch) }; });
    const shot = (pg, n) => out ? pg.screenshot({ path: out.replace(/\.png$/, '-' + n + '.png') }) : null;
    const tap = async (pg, n) => { await pg.locator('#msSheet .pill.tile', { hasText: n }).first().click(); await pg.waitForTimeout(250); };

    /* 1. a fridge, from Shop */
    let p = await open({ ai: { seen: ['Yoghurt', 'Eggs'], away: ['Rice'] }, items: [it('a', 'Ham', 'deli'), it('b', 'Butter', 'dairy', { checked: true })] }), s;
    await shopPhoto(p); await done(p); s = await S(p); await shot(p, 'result');
    ok('first a small copy to be looked at, then the photo with the names of what is bought', p.sent.length === 2 && p.sent[0].kind === 'sort' && !p.sent[0].names && p.sent[1].kind === 'missing' && p.sent[1].images.length === 1, JSON.stringify(p.sent.map(x => [x.u, x.kind])));
    ok('asked about: the list, the dinner, what is due, then the rest; never the cart, water, one-offs or what was given up', p.sent[1].names.join() === 'Ham,lime,coriander,Milk,Yoghurt,Eggs,Rice,Spinach,Carrots,Cheddar', p.sent[1].names.join());
    ok('missing: due or for a dinner, and not seen; nothing from the cupboard', s.title === 'Probably missing' && s.tiles.join() === 'Milk,Spinach,Lime,Coriander', s.tiles.join());
    ok('each says why', /every 6 days/.test(s.note[0]) && /^Fish tacos, /.test(s.note[2]), s.note.join(' | '));
    ok('what is in the photo is not said', !/yoghurt|eggs|rice/i.test(s.text), s.text.replace(/\n/g, ' '));
    await p.locator('#msFold').click(); await p.waitForTimeout(150); s = await S(p); await shot(p, 'maybe'); ok('what is not due waits folded', s.chips.join() === 'Carrots,Cheddar', s.chips.join());
    await tap(p, 'Milk'); await tap(p, 'Lime'); s = await S(p); await shot(p, 'added'); let c = await cache(p);
    ok('a tap adds, with its amount, and the tile stays', s.on.join() === 'Milk,Lime' && s.tiles.length === 4 && c.items.some(i => i[0] === 'Milk' && i[1] === 2) && c.items.some(i => /lime/i.test(i[0]) && i[1] === 2) && /2 added/.test(s.done), JSON.stringify(c.items));
    ok('the dinner\'s lime counts as sent by its week', Object.values(c.sent).some(w => w.lime), JSON.stringify(c.sent));
    await tap(p, 'Lime'); c = await cache(p); ok('a second tap takes it off, and its week offers it again', !c.items.some(i => /lime/i.test(i[0])) && !Object.values(c.sent).some(w => w.lime), JSON.stringify(c));
    /* the door */
    p.ai.seen = ['Spinach', 'coriander']; p.ai.hold = true; await choose(p, () => p.locator('#msMore').click()); await p.waitForTimeout(500); ok('the second photo\'s wait shows, over the page', await p.locator('#msSheet .rcbusy[role="status"]').count() === 1 && (await S(p)).tiles.length === 4, ''); p.ai.hold = false; p.go(); await p.waitForTimeout(600);
    s = await S(p); await shot(p, 'door'); ok('another photo goes with the first, and what turns up leaves', p.sent[2].images.length === 2 && s.tiles.join() === 'Milk,Lime' && /Found: .*Spinach/.test(s.found) && /coriander/i.test(s.found), s.tiles.join() + ' / ' + s.found);
    p.ai.fail = { missing: 'busy' }; await choose(p, () => p.locator('#msMore').click()); await p.waitForTimeout(700); s = await S(p); ok('one that can\'t be read says so and keeps the page', /busy/i.test(s.found) && s.tiles.length === 2, s.found);
    p.ai.fail = null; p.ai.seen = []; await choose(p, () => p.locator('#msMore').click(), 3); await p.waitForTimeout(900); ok('four photos at most, then the button is gone', p.sent[p.sent.length - 1].images.length === 4 && !(await p.locator('#msMore').count()), '');
    await p.locator('#msDone').click(); await p.waitForTimeout(300); ok('Done leads back to Shop, with what was added', !(await p.locator('#msSheet').count()) && (await cache(p)).items.some(i => i[0] === 'Milk'), ''); await p.context().close();

    /* 2. on the list, and at home */
    p = await open({ items: [it('a', 'Yoghurt', 'dairy'), it('b', 'Ham', 'deli')], ai: { seen: ['Yoghurt'] } }); const before = (await cache(p)).purch;
    await shopPhoto(p); await done(p); s = await S(p); await shot(p, 'spare'); ok('on the list but in the photo: it says which', /Yoghurt/.test(s.spare) && !/Ham/.test(s.spare), s.spare);
    await p.locator('#msOff').click(); await p.waitForTimeout(300); c = await cache(p); ok('Take off: off the list, never a purchase', c.items.map(i => i[0]).join() === 'Ham' && c.purch === before, JSON.stringify(c.items)); await shot(p, 'off');
    await p.locator('#undoBtn').click(); await p.waitForTimeout(400); ok('…with Undo', (await cache(p)).items.some(i => i[0] === 'Yoghurt'), ''); await p.context().close();

    /* 3. six at most, a dinner's things among them */
    const many = Array.from({ length: 8 }, (_, i) => rec('Due ' + 'abcdefgh'[i], 'dairy', 7, 9 - (i >> 1), 8)), big = JSON.parse(JSON.stringify(PLAN)); big.recipes[0].ing = ['lime', 'coriander', 'cod', 'cabbage', 'tortillas'].map(name => ({ name, cat: 'others', qty: 1, weight: '' }));
    p = await open({ purch: many, plan: big }); await shopPhoto(p); await done(p); s = await S(p); ok('six tiles at most, half of them the dinner\'s', s.tiles.length === 6 && s.tiles.filter(x => /^Due/.test(x)).length === 3, s.tiles.join()); await p.context().close();

    /* 4. the other photos */
    p = await open({ ai: { what: 'list' } }); await shopPhoto(p); await p.waitForSelector('#smartSheet, #smartBg'); await p.waitForTimeout(300); ok('Shop, a list: the list reader', p.sent.map(x => x.u + ':' + (x.kind || '')).join() === 'fridge:sort,recipe:list', JSON.stringify(p.sent.map(x => [x.u, x.kind]))); await p.context().close();
    p = await open({ ai: { what: 'receipt' } }); await shopPhoto(p); await p.waitForTimeout(900); ok('Shop, a receipt: the receipt check', p.sent[1] && p.sent[1].u === 'receipt' && !(await p.locator('#msSheet').count()), JSON.stringify(p.sent.map(x => x.u))); await p.context().close();
    p = await open({ ai: { what: 'recipe' } }); await recipes(p); await recPhoto(p); await p.waitForTimeout(1200); ok('Recipes, a recipe: read as a recipe', p.sent[1] && p.sent[1].u === 'recipe' && p.sent[1].full && /Lemon cake/.test(await p.evaluate(() => document.body.innerText + [...document.querySelectorAll('input')].map(i => i.value).join())), JSON.stringify(p.sent.map(x => [x.u, x.kind]))); await p.context().close();
    p = await open({ ai: { seen: ['Milk'] } }); await recipes(p); await recPhoto(p); await done(p); s = await S(p); ok('Recipes, the fridge: what is missing, there too', s.title === 'Probably missing' && !s.tiles.includes('Milk'), s.tiles.join());
    await tap(p, 'Yoghurt'); await p.locator('#msDone').click(); await p.waitForTimeout(400); ok('…added from there', (await cache(p)).items.some(i => i[0] === 'Yoghurt') && await p.locator('#planAddFab').count() === 1, ''); await p.context().close();
    p = await open(); await recipes(p); await recPhoto(p, 3); await done(p); ok('Recipes, the fridge in three photos: read together', p.sent[1].images.length === 3, p.sent.length); await p.context().close();
    p = await open({ ai: { what: 'recipe' } }); await recipes(p); await recPhoto(p, 2); await p.waitForSelector('#btSheet'); await p.waitForTimeout(500); ok('…and cookbook pages go to their own page', p.sent[1] && p.sent[1].u === 'recipe' && p.sent[1].kind === 'sort', JSON.stringify(p.sent.map(x => [x.u, x.kind]))); await p.context().close();

    /* 5. not sure, wrong, failing */
    p = await open({ ai: { what: 'unsure' } }); await shopPhoto(p); await p.waitForSelector('[data-ms]'); await shot(p, 'ask'); ok('not sure: it asks, once, with four ways', (await p.locator('[data-ms]').allTextContents()).join() === 'Fridge or freezer,Recipe,Shopping list,Receipt' && p.sent.length === 1, '');
    await p.locator('[data-ms="fridge"]').click(); await done(p); ok('…and goes on with the answer', (await S(p)).title === 'Probably missing', '');
    await p.locator('#msNot').click(); await p.waitForTimeout(200); await p.locator('[data-ms="list"]').click(); await p.waitForTimeout(700); ok('Not a fridge?: the same photo to another reader', p.sent[p.sent.length - 1].kind === 'list' && !(await p.locator('#msSheet').count()), ''); await p.context().close();
    p = await open({ ai: { fail: { sort: 'quota' } } }); await shopPhoto(p); await p.waitForTimeout(900); ok('the look fails: read as a list, as before', p.sent[1] && p.sent[1].kind === 'list', JSON.stringify(p.sent.map(x => x.kind))); await p.context().close();
    p = await open({ ai: { fail: { missing: 'busy' } } }); await shopPhoto(p); await done(p); s = await S(p); await shot(p, 'error'); ok('the reading fails: why, and Try again', /busy/i.test(s.say) && /Reason: busy/.test(s.text), s.text); p.ai.fail = null; await p.locator('#msAgain').click(); await p.waitForSelector('#msFold, #msMore'); ok('…which works', (await S(p)).tiles.length > 3, ''); await p.context().close();
    p = await open({ ai: { hold: true } }); await shopPhoto(p); await p.waitForTimeout(500); ok('the wait shows, and can be left', await p.locator('#msSheet .rcbusy[role="status"]').count() === 1, ''); await p.locator('#msClose').click(); p.ai.hold = false; p.go(); await p.waitForTimeout(600); ok('…and an answer that comes later opens nothing', !(await p.locator('#msSheet, #smartBg').count()) && p.sent.length === 1, ''); await p.context().close();
    p = await open({ purch: [], plan: { days: {}, weeks: [], recipes: [] } }); await shopPhoto(p); await done(p); s = await S(p); await shot(p, 'none'); ok('nothing to compare with: it says so, and the photo isn\'t sent to be read', /nothing to compare/i.test(s.say) && p.sent.length === 1, s.say); await p.context().close();
    p = await open({ ai: { seen: ['lime', 'coriander'].concat(DUE.map(d => d[1].name)) } }); await shopPhoto(p); await done(p); s = await S(p); ok('all there: it says that nothing due seems missing', !s.tiles.length && /seems to be missing/.test(s.sub), s.sub); await p.context().close();

    /* 6. looks: three across and each with its reason, whatever Shop's layout is, and Shop keeps its own */
    const G = v => JSON.stringify({ shop: v, plan: v });
    for (const [w, ls, n] of [[320, {}, '320'], [428, { ml_theme: 'dark' }, 'dark'], [390, { ml_lang: 'fr' }, 'fr'], [390, { ml_displays: G('grid3'), ml_fill: 'full' }, 'three'], [390, { ml_displays: G('list') }, 'list'], [390, { ml_displays: G('grid4'), ml_theme: 'dark', ml_fill: 'full' }, 'four']]) { p = await open({ w, ls, ai: { seen: ['Butter'], away: ['Rice'] }, items: [it('a', 'Butter', 'dairy')] }); await shopPhoto(p); await done(p); await p.locator('#msFold').click(); await p.waitForTimeout(200); s = await S(p); await shot(p, n);
      const cut = await p.evaluate(() => [...document.querySelectorAll('#msSheet button, #msSheet .pill')].filter(e => { const b = e.getBoundingClientRect(); return b.left < -1 || b.right > innerWidth + 1; }).length);
      const row = await p.evaluate(() => { const T = [...document.querySelectorAll('#msSheet .pill.tile')].map(e => e.getBoundingClientRect()); return [T.filter(b => Math.abs(b.top - T[0].top) < 3).length, [...document.querySelectorAll('#msSheet .pnote')].filter(e => e.getBoundingClientRect().height > 5).length, document.querySelector('#zoomer').className]; });
      ok(`${n}: three across, each with its reason; nothing off the screen`, row[0] === 3 && row[1] === s.tiles.length && !(n === 'list' && /gridmode/.test(row[2])) && !(n === 'four' && !/grid4/.test(row[2])) && s.wide <= w && !cut && s.tiles.length > 3, JSON.stringify([s.wide, cut, s.tiles.length, row])); if (n === 'fr') ok('French', /Sans doute manquant/.test(s.title) && /Touchez/.test(s.sub), s.title); await p.context().close(); }
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'js', 'app.js'), 'utf8'); ok('the old way through Settings is gone', !/optFridge|fridgeSheet/.test(src), '');
  } catch (e) { ok('suite ran to the end', false, (e.stack || e.message).slice(0, 500)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
