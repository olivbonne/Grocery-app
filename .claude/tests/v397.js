/* The household's list of 27 December 2026, after trying v3.93 on an iPhone.

   WHAT THESE CHECKS HAVE TO PROVE:
   - "when pressing photo, show camera on top, photo (for photo library) below, and file below (make it same order when pressing receipt)": the round +'s
     Photo and every way to read a receipt open the same sheet, Camera, Photo library, File in that order; Camera asks the phone for its camera, Photo library
     for pictures, and File, on an iPhone, for any file (a picture type would bring back the iPhone's own menu); a picture from each is read;
   - a file that isn't a picture is turned away in words and nothing is sent; Cancel, the dimmed page and Escape close the sheet;
   - "when pressing text, I don't want to see photo and camera": Type shows neither; the wide Add items button, which has no Photo of its own, keeps one;
   - "show home below the list when at home": Home is under the name, the bar no taller for it, and nothing there when the app doesn't know where you are;
   - "on plan page remove card next to 3 dots": no card there; Shop keeps it;
   - "when sort by category it give me different result than when I add recipe to list": the same ingredients under the same headings in both, on a list with
     thirteen categories and on one with the nine;
   - "when dinner is selected it doesn't show dinner below name of meal": the word is there, to be seen, for every meal, and not with Meal slots off;
   - "Remove the search on web tile on recipe page": gone from Saved, Library and an empty Saved; the web search still opens from the +, and from a search that finds
     nothing. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const { openRecipes, week } = require('./_recipe-form.js');
const fs = require('fs'), path = require('path');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const I = (name, weight, qty, cat) => ({ name, cat: cat || '', qty: qty || 1, weight: weight || '' });
/* the recipe in the household's screenshots */
const PIE = { id: 'r1', name: 'Aussie beef meat pies', emoji: '', servings: 4, course: 'main', src: 'https://www.recipetineats.com/meat-pies/', steps: ['Cook it.'],
  ing: [I('Olive oil', '3 tbsp', 1, 'pantry'), I('Plain flour', '5 tbsp', 1, 'pantry'), I('Shortcrust pastry sheets', '', 3), I('Puff pastry sheets', '', 3), I('Beef chuck, diced', '1.25 kg'), I('Garlic cloves', '', 4), I('Onion'), I('Egg'),
    I('Beef stock, low salt', '315 ml'), I('Dry red wine', '750 ml'), I('Tomato paste', '2 tbsp'), I('Worcestershire sauce', '1 tsp'), I('Black pepper, coarse', '2 tsp'), I('Bay leaves', '', 2)] };
const day = n => { const d = new Date(2026, 11, 29 + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const M = (id, slot) => ({ id, kind: 'recipe', name: PIE.name, emoji: '', cat: '', rid: 'r1', slot, serves: 0 });
const PLAN = { days: { [day(0)]: [M('m1', 'dinner')], [day(1)]: [M('m2', 'lunch'), M('m3', 'dinner')] }, saved: [], recipes: [PIE] };
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const src = fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'data', 'catalog.js'), 'utf8');
    const CATS13 = (await import('data:text/javascript,' + encodeURIComponent(src))).CATS13.map(({ id, label, color, emoji }) => ({ id, label, color, emoji }));
    const open = async (o = {}) => {
      const ctx = await browser.newContext({ viewport: { width: o.w || 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', ...(o.pc ? {} : { userAgent: IPHONE, hasTouch: true }) });
      await ctx.clock.setFixedTime(new Date(2026, 11, 29, 12, 0, 0));
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(8000); pg.sent = [];
      await ctx.route('**/api/**', r => { pg.sent.push(new URL(r.request().url()).pathname); return r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"no","code":"busy"}' }); });
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(o => { window.__in = []; const c = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') window.__in.push([this.accept, this.getAttribute('capture') || '', document.contains(this)].join('|')); return c.call(this); };
        if (localStorage.getItem('ml_me')) return;
        localStorage.setItem('ml_cache_v101', JSON.stringify({ items: [{ id: 'i1', name: 'Milk', cat: 'others', qty: 1, weight: '', checked: false, tags: [] }], buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ['O', 'P'], name: 'Groceries', v: 2, mv: 2, plan: o.plan, ...(o.cats ? { categories: o.cats } : {}) }));
        const L = { ml_lists: JSON.stringify([{ code: 'v101', name: 'Groceries' }]), ml_lastlist: 'v101', ml_me: 'O', ml_shop: '1', ml_appmig163: '1', ml_onb: '{"done":1}', ml_installhint: '1', ml_theme: 'light', ml_fill_v141: '1', ml_fill: 'empty', ml_store: 'home', ...(o.keys || {}) };
        for (const k in L) localStorage.setItem(k, L[k]); }, { plan: o.plan || PLAN, cats: o.nine ? null : CATS13, keys: o.keys });
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1900); return pg; };
    const shot = async (pg, n) => { if (out) await pg.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }); };
    const tap = async (pg, s, w) => { await pg.locator(s).first().click(); await pg.waitForTimeout(w || 350); };
    const has = (pg, s) => pg.evaluate(s => !!document.querySelector(s), s);
    const sheet = pg => pg.evaluate(() => { const d = document.querySelector('#photoAsk'); if (!d) return null; const b = [...d.querySelectorAll('[data-ph]')], r = b.map(x => x.getBoundingClientRect());
      return { title: d.querySelector('#phTitle').textContent, ways: b.map(x => x.textContent.trim()), down: r.every((x, i) => !i || x.top >= r[i - 1].bottom - 1), big: r.every(x => x.height >= 44), fits: b.every(x => x.scrollWidth <= x.clientWidth), inside: r.every(x => x.left >= 0 && x.right <= innerWidth && x.bottom <= innerHeight) }; });
    const good = (s, title, ways) => s && s.title === title && s.ways.join() === (ways || 'Camera,Photo library,File') && s.down && s.big && s.fits && s.inside;
    /* what the round + opens: Photo, however it is drawn */
    const photo = async pg => { await tap(pg, '#shopAddFab'); await tap(pg, '#addFan [data-way="photo"]'); };
    const choose = async (pg, way, file) => { const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.locator(`[data-ph="${way}"]`).click()]); await fc.setFiles(file); await pg.waitForTimeout(900); return pg.evaluate(() => window.__in.pop()); };
    const img = (n, t) => ({ name: n, mimeType: t === undefined ? 'image/png' : t, buffer: PNG });

    /* every page at once: opening one is most of the wait */
    const NINE = JSON.parse(JSON.stringify(PLAN)); NINE.recipes[0].ing.forEach(x => { x.cat = /beef chuck/i.test(x.name) ? 'meat' : /garlic|onion/i.test(x.name) ? 'vegetable' : ''; });
    const [pg, auto, pc, small, ty, wide, pl, off, none, rec13, rec9] = await Promise.all([{}, { keys: { ml_store: 'auto' } }, { pc: 1 }, { w: 320, keys: { ml_lang: 'fr' } }, {}, { keys: { ml_addpos: 'center' } }, {}, { keys: { ml_mealslots: '0' } }, { plan: { days: {}, saved: [], recipes: [] } }, { keys: { ml_ingsort: 'cat' } }, { nine: 1, plan: NINE, keys: { ml_ingsort: 'cat' } }].map(open));
    await shot(pg, 'home');
    /* ── Home under the list's name, and no card on Plan ── */
    const top = p => p.evaluate(() => { const q = s => document.querySelector('.topfix ' + s), s = q('.hsub'); return { sub: s ? s.textContent.trim() : '', h: Math.round(document.querySelector('#topfix').getBoundingClientRect().height), card: !!q('#tcCard'), n: document.querySelectorAll('.topfix .hic').length,
      ok: !s || (s.getBoundingClientRect().bottom <= document.querySelector('#topfix').getBoundingClientRect().bottom && s.getBoundingClientRect().height > 5) }; });
    const home = await top(pg), away = await top(auto);
    ok('at home, Shop says Home under the list\'s name, and the bar is no taller for it', home.sub === 'Home' && home.ok && home.h === away.h, JSON.stringify([home, away]));
    ok('…and nothing when the app does not know where you are', away.sub === '', away.sub);
    ok('Shop keeps its three buttons, the cards among them', home.card && home.n === 3, JSON.stringify(home));

    /* ── Photo ── */
    await photo(pg); let s = await sheet(pg); await shot(pg, 'photo');
    ok('the +, Photo: Camera, Photo library, File, from top to bottom', good(s, 'PhotoA list, a recipe, a receipt or your fridge'), JSON.stringify(s));
    ok('…and nothing has been opened on the phone yet', (await pg.evaluate(() => window.__in.length)) === 0);
    await tap(pg, '#phClose'); const c1 = await has(pg, '#photoAsk'); await photo(pg); await pg.mouse.click(195, 120); await pg.waitForTimeout(200); const c2 = await has(pg, '#photoAsk'); await photo(pg); await pg.keyboard.press('Escape'); const c3 = await has(pg, '#photoAsk');
    ok('Cancel, a tap outside and Escape each close it', !c1 && !c2 && !c3, [c1, c2, c3].join());
    for (const [way, want] of [['camera', 'image/*|environment|true'], ['library', 'image/*||true'], ['file', 'application/octet-stream||true']]) {
      await photo(pg); pg.sent.length = 0; const got = await choose(pg, way, img('list.png')); await pg.waitForTimeout(300);
      ok(`…${way}: asks the phone for the right thing, and the picture is read`, got === want && pg.sent.join() === '/api/fridge,/api/recipe' /* SUPERSEDED by v4.10: what the photo shows is looked at first (vmissing.js) */, got + ' ' + pg.sent.join());
      await pg.evaluate(() => { const b = document.querySelector('#smartBg'); if (b) b.click(); }); await pg.waitForTimeout(300); }
    await photo(pg); pg.sent.length = 0; await choose(pg, 'file', { name: 'receipt.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
    ok('a file that isn\'t a picture is turned away in words, and nothing is sent', pg.sent.length === 0 && !(await has(pg, '#smartBg')) && /isn't a picture/.test(await pg.locator('#toast').textContent()), pg.sent.join());
    await photo(pg); pg.sent.length = 0; await choose(pg, 'file', img('IMG_1.HEIC', '')); ok('a picture the phone gives no type for goes by its name', pg.sent.join() === '/api/fridge,/api/recipe' /* SUPERSEDED by v4.10: what the photo shows is looked at first (vmissing.js) */, pg.sent.join());
    await pg.evaluate(() => { const b = document.querySelector('#smartBg'); if (b) b.click(); }); await pg.waitForTimeout(300);

    /* ── the receipt, the same ── */
    await tap(pg, '#tcRcpt'); s = await sheet(pg); await shot(pg, 'receipt'); ok('the receipt button: the same three, in the same order', good(s, 'Read a receipt'), JSON.stringify(s));
    pg.sent.length = 0; const rin = await choose(pg, 'camera', img('r.png')); ok('…and the picture goes to the receipt reader', rin === 'image/*|environment|true' && pg.sent.join() === '/api/receipt', rin + ' ' + pg.sent.join());
    await tap(pc, '#tcRcpt'); ok('not on an iPhone, File asks for pictures', (await choose(pc, 'file', img('r.png'))) === 'image/*||true');
    await photo(small); s = await sheet(small); ok('in French at 320 wide it fits', good(s, 'PhotoUne liste, une recette, un ticket ou votre frigo', 'Appareil photo,Photothèque,Fichier'), JSON.stringify(s)); await shot(small, 'fr');

    /* ── Type ── */
    await tap(ty, '#shopAddFab'); await tap(ty, '#addFan [data-way="type"]', 1200); await shot(ty, 'type');
    const row = await ty.evaluate(() => [...document.querySelectorAll('#addBg .addstart')].map(b => b.textContent.trim()));
    ok('Type: no camera and no photos above the keyboard, Smart add stays', await has(ty, '#mainInput') && row.length === 1 && /Smart add/.test(row[0]) && !(await has(ty, '[data-add-photo]')), row.join());
    if (await has(wide, '#shopAddFabWrap')) { await tap(wide, '#shopAddFab', 1200); const n = await wide.evaluate(() => document.querySelectorAll('[data-add-photo]').length); await tap(wide, '[data-add-photo]'); s = await sheet(wide); ok('the wide Add items button has no Photo of its own, so its sheet keeps one, with the same three', n === 1 && good(s, 'PhotoA list, a recipe, a receipt or your fridge'), n + JSON.stringify(s)); }
    else ok('the wide Add items button can be chosen (the key it is stored under)', false);

    /* ── Plan: the top row, the week, the wall ── */
    await tap(pl, '#planNav, #pvRecipes', 900);
    const pt = await top(pl); ok('Plan: no card beside the gear', !pt.card && pt.n === 0 && await has(pl, '#shopMenuP'), JSON.stringify(pt));
    await openRecipes(pl); await shot(pl, 'recipes');
    const wall = async p => p.evaluate(() => ({ web: /on the web/i.test((document.querySelector('.rwall') || {}).textContent || ''), n: [...document.querySelectorAll('.rwall .rwc')].filter(e=>!e.closest('#libList, .rwslide')).length, find: !!document.querySelector('.rwfind') }));
    const mine = await wall(pl); /* SUPERSEDED by v4.11 (O, "Recipes as one page"): the ideas are on the same page, under your own */ await require('./_recipe-form.js').ideas(pl); const lib = await pl.evaluate(() => ({ web: /on the web/i.test(document.querySelector('#libList').textContent), n: document.querySelectorAll('#libList .rwc').length, find: !!document.querySelector('.rwfind') }));
    ok('Recipes: no Search the web tile, in Saved or in the Library', !mine.web && !mine.find && mine.n === 1 && !lib.web && !lib.find && lib.n === 60, JSON.stringify([mine, lib]));
    await pl.fill('#prSearch', 'zzzz'); await pl.waitForTimeout(400); ok('…a search that finds nothing still offers the web', await has(pl, '[data-webq="zzzz"]'));
    await pl.locator('#planAddFab').click(); await pl.waitForTimeout(400); await pl.evaluate(() => document.querySelector('#addFan [data-way="type"]').click()); await pl.waitForTimeout(500); ok('…and Search is still in the +', await has(pl, '#webQ')); await tap(pl, '#webBack');
    await week(pl); await pl.waitForTimeout(400); await shot(pl, 'week');
    const slots = p => p.evaluate(() => [...document.querySelectorAll('.pchip')].map(c => { const s = c.querySelector('.pcslot'), n = c.querySelector('.pcname').getBoundingClientRect(), r = s && s.getBoundingClientRect(); return s ? s.textContent.trim() + (r.width > 20 && r.height > 8 && r.top >= n.bottom - 1 ? '' : ' (unseen)') : '-'; }).join());
    ok('Week: Dinner is under the name of the meal, as Lunch is', (await slots(pl)) === 'Dinner,Lunch,Dinner', await slots(pl));
    await tap(off, '#planNav, #pvRecipes', 900); await week(off); ok('…and not with Meal slots off', (await slots(off)) === '-,-,-', await slots(off));
    await tap(none, '#planNav, #pvRecipes', 900); await openRecipes(none); const nw = await wall(none); ok('with nothing saved: the words, and no tile', nw.n === 0 && !nw.web && /Pick a few you like/.test(await none.locator('#prList').textContent()), JSON.stringify(nw));

    /* ── the same categories on the recipe as in Add to list ── */
    for (const nine of [false, true]) {
      const p = nine ? rec9 : rec13; await tap(p, '#planNav, #pvRecipes', 900); await openRecipes(p); await tap(p, '#prList .rwopen', 700);
      const page = await p.evaluate(() => { const o = {}; document.querySelectorAll('.rpage .recgroup').forEach(h => { o[h.textContent.split(' · ')[0].trim()] = [...h.nextElementSibling.querySelectorAll('.ppingname')].map(x => x.textContent.trim().toLowerCase()).sort(); }); return o; });
      if (!nine) { await p.evaluate(() => { const h = document.querySelector('.rpage .recgroup'); if (h) h.scrollIntoView(); }); await p.waitForTimeout(200); await shot(p, 'recipe'); }
      await p.locator('.rpage').getByRole('button', { name: 'Add to list' }).first().click(); await p.waitForTimeout(700); if (!nine) await shot(p, 'addtolist');
      const add = await p.evaluate(() => { const o = {}; let k = ''; document.querySelectorAll('#smartBg .smartchips > *').forEach(e => { if (e.matches('.recgroup')) { k = e.textContent.split(' · ')[0].trim(); o[k] = []; } else o[k].push(e.querySelector('.smartchip-name').lastChild.textContent.trim().toLowerCase()); }); for (const k in o) o[k].sort(); return o; });
      ok(`${nine ? 'nine' : 'thirteen'} categories: the recipe groups its ingredients exactly as Add to list does`, Object.keys(page).length > 1 && JSON.stringify(page) === JSON.stringify(add), JSON.stringify([page, add]));
      if (!nine) ok('…so the beef is meat, the garlic a vegetable and the wine liquor, not Others', /beef chuck/.test(page['Meat & seafood']) && /garlic/.test(page.Vegetables) && /wine/.test(page.Liquor), JSON.stringify(page)); }
    ok('no page errors', !errors.length, errors.join(' | '));
  } catch (e) { ok('the suite ran to the end', false, e.message.slice(0, 400)); }
  finally { if (browser) await browser.close(); }
  let bad = 0; for (const [n, c, x] of results) { if (!c) bad++; console.log((c ? 'PASS' : 'FAIL') + ' — ' + n + (c || !x ? '' : '  → ' + x)); }
  console.log(`${results.length - bad}/${results.length}`); process.exit(bad ? 1 : 0);
})();
