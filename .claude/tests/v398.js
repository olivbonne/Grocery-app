/* v3.98 — recipes from a cookbook's pages (O, 27 December 2026, adding French onion soup from a book photographed sideways).

   WHAT THESE CHECKS HAVE TO PROVE:
   - "it doesn't show status of what it is doing while processing the photo": from the moment a photo is chosen the screen is the photo and the three things being
     done, in a role="status" element; a long read says so; a wait ends in words; a failure keeps the photo, and Try again sends the same one;
   - "there is no picture while I provide picture": the dish is cut out of the page and put upright, from a page turned either way, and from a file that carries its
     own turn (EXIF); without a dish in it the whole photo is used, upright; Turn and Whole photo change it; what is saved is that picture, small and large;
   - "it gave me 750 (1lb 10oz) while I have setup the qty to be metric": one amount, the one of the setting, for every kind on that page, in the ingredients, the
     method, the shopping list and a recipe saved before; more servings scale it; the same from a link;
   - "would like to be able to tag it as French": the reader's suggestion is on the page, one tap changes it, Edit has it too, the Cuisine menu and the search find it, and
     a recipe from the library keeps its own until it is given another.

   The photo is drawn here: a page with a "dish" of four colours, so which way up it ended is read from its corners. No page of a book is in the repo. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const path = require('path'), { openRecipes, openEdit } = require('./_recipe-form.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const it = (name, weight, category, qty, said) => Object.assign({ name, weight, category: category || 'others', qty: qty || 1 }, said ? { said } : {});
const SOUP = { title: 'Onion soup', servings: 6, about: '', minutes: 75, minutesEst: true, diet: [], cuisine: 'French',
  items: [it('butter', '50 g (1¾ oz)', 'fresh'), it('onions', '750 g (1 lb 10 oz)', 'vegetable'), it('garlic cloves', '', 'vegetable', 2), it('plain flour', '40 g (⅓ cup)', 'bulk'), it('beef or chicken stock', '2 litres (8 cups)', 'bulk'),
    it('white wine', '250 ml (9 fl oz/1 cup)', 'alcohol'), it('baguette', '12 slices', 'bulk'), it('gruyère', '100 g (3/4 cup)', 'fresh')],
  steps: ['Melt the butter and add the onions for 25 minutes.', 'Preheat the oven to 180°C (350°F/Gas 4) and butter a 23 cm (9 inch) dish.'] };
/* the dish stands at these fractions of the photo */
const BOX = [0.2, 0.15, 0.7, 0.65];
const OLD = { id: 'r0', name: 'Old stew', emoji: '', servings: 4, src: '', pic: '', course: 'main', steps: ['Cook.'], ing: [{ name: 'carrots', cat: 'vegetable', qty: 1, weight: '500 g (1 lb 2 oz)' }] };
const LIBR = { id: 'r9', name: 'Kung pao chicken', emoji: '', servings: 4, src: '', pic: '', course: 'main', lib: 'lib-chinese-kung-pao-chicken', steps: ['Cook.'], ing: [{ name: 'chicken thigh fillets', cat: 'meat', qty: 1, weight: '500 g' }] };

(async () => {
  /* ── the amounts themselves ── */
  const A = await import('file://' + path.join(__dirname, '../../js/amounts.js')), P = (w, m) => A.pickAmt(w, m);
  const T = [['750 g (1 lb 10 oz)', '750 g', '1 lb 10 oz'], ['750 (1lb 10oz)', '750 g', '1lb 10oz'], ['750 g (1 lb 10 o', '750 g', '750 g'], ['50 g (1¾ oz)', '50 g', '1 3/4 oz'], ['40 g (⅓ cup)', '40 g', '1/3 cup'], ['2 litres (8 cups)', '2 litres', '8 cups'],
    ['250 ml (9 fl oz/1 cup)', '250 ml', '9 fl oz'], ['1 lb 10 oz (750 g)', '750 g', '1 lb 10 oz'], ['500 g/1 lb 2 oz', '500 g', '1 lb 2 oz'], ['1 tbsp (15 ml)', '1 tbsp', '1 tbsp'], ['1 (400 g)', '1 (400 g)', '1 (400 g)'], ['400 g (2 tins)', '400 g (2 tins)', '400 g (2 tins)'],
    ['2 cloves', '2 cloves', '2 cloves'], ['1/2 cup', '1/2 cup', '1/2 cup'], ['a pinch', 'a pinch', 'a pinch'], ['', '', '']].filter(([w, m, i]) => P(w, 'metric') !== m || P(w, 'imperial') !== i);
  ok('of an amount in two systems the one of the setting is kept, and a single amount is left alone', !T.length, JSON.stringify(T.map(([w]) => [w, P(w, 'metric'), P(w, 'imperial')])));
  ok('with Convert amounts off, the first one as printed', P('1 cup (250 ml)', 'off') === '1 cup' && P('750 g (1 lb 10 oz)', 'off') === '750 g');
  const X = [['750 g (1 lb 10 oz)', 2, '1500 g'], ['1 lb 10 oz', 2, '3 lb 4 oz'], ['1/2 cup', 2, '1 cup'], ['½ cup', 3, '1.5 cups'], ['2-3 tbsp', 2, '4–6 tbsp'], ['1 1/2 cups', 2, '3 cups'], ['500 g', 1.5, '750 g'], ['2 cloves', 2, '4 cloves']].filter(([w, f, v]) => A.scaleAmt(w, f) !== v);
  ok('more servings scale the whole amount, "1/2 cup" and "1 lb 10 oz" too', !X.length, JSON.stringify(X.map(([w, f]) => [w, A.scaleAmt(w, f)])));
  ok('two halves of a cup make one', A.mergeAmt('1/2 cup', '1/2 cup') === '1 cup' && A.mergeAmt('750 g (1 lb 10 oz)', '250 g') === '1 kg', A.mergeAmt('1/2 cup', '1/2 cup'));
  const O = [['Heat to 180°C (350°F/Gas 4).', 'Heat to 180°C.', 'Heat to 350°F.'], ['Heat to 180°C/350°F/Gas 4 and', 'Heat to 180°C and', 'Heat to 350°F and'], ['a 23 cm (9 inch) tin', 'a 23 cm tin', 'a 9 inch tin'], ['180°C (160°C fan)', '180°C (160°C fan)', '180°C (160°C fan)'],
    ['grill (broil) for 2–3 minutes (or 5)', 'grill (broil) for 2–3 minutes (or 5)', 'grill (broil) for 2–3 minutes (or 5)'], ['add 1/2 cup stock', 'add 1/2 cup stock', 'add 1/2 cup stock']].filter(([s, m, i]) => A.oneSystem(s, 'metric') !== m || A.oneSystem(s, 'imperial') !== i || A.oneSystem(s, 'off') !== s);
  ok('a method\'s temperatures and sizes are in one system too, and nothing else in a bracket goes', !O.length, JSON.stringify(O.map(([s]) => [A.oneSystem(s, 'metric'), A.oneSystem(s, 'imperial')])));
  const W = A.ingWords('750 g (1 lb 10 oz) onions, finely sliced', 'onions', '750 g', []);
  ok('a link\'s own words for an ingredient lose both amounts', W.main === 'onions' && W.more === ', finely sliced', JSON.stringify(W));

  const [port, out] = process.argv.slice(2); const errors = []; const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let photos = {};
  const open = async (o = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: 'block', hasTouch: true, userAgent: IPHONE });
    if (o.clock) await ctx.clock.install({ time: new Date(2026, 11, 29, 12, 0, 0) });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(8000); pg.sent = []; pg.reply = o.reply || SOUP; pg.hold = !!o.hold; pg.waiting = [];
    await ctx.route('**/api/recipe', async r => { const q = JSON.parse(r.request().postData() || '{}'); pg.sent.push(q); if (pg.hold) await new Promise(z => pg.waiting.push(z));
      const a = pg.reply; await r.fulfill(a.code ? { status: 502, contentType: 'application/json', body: JSON.stringify({ error: 'no', code: a.code }) } : { status: 200, contentType: 'application/json', body: JSON.stringify(a) }).catch(() => {}); });
    pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 160)); });
    pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
    await pg.addInitScript(o => { if (localStorage.getItem('ml_me')) return;
      const L = { ml_cache_v101: JSON.stringify({ items: [], buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ['O'], name: 'Groceries', v: 2, mv: 2, plan: { days: {}, saved: [], recipes: o.recipes || [] } }), ml_lists: JSON.stringify([{ code: 'v101', name: 'Groceries' }]),
        ml_lastlist: 'v101', ml_me: 'O', ml_shop: '0', ml_appmig163: '1', ml_onb: '{"done":1}', ml_installhint: '1', ml_theme: 'light', ml_units: o.units || 'metric', ...(o.fr ? { ml_lang: 'fr' } : {}) };
      for (const k in L) localStorage.setItem(k, L[k]); }, { recipes: o.recipes, units: o.units, fr: o.fr });
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); if (o.clock) await ctx.clock.runFor(2500); await pg.waitForTimeout(o.clock ? 500 : 1700);
    await pg.evaluate(() => { const b = document.querySelector('#planNav'); if (b) b.click(); }); if (o.clock) await ctx.clock.runFor(800); await pg.waitForTimeout(600);
    pg.w = async ms => { if (o.clock) await ctx.clock.runFor(ms); await pg.waitForTimeout(o.clock ? 250 : ms); };
    pg.photo = async f => { await pg.locator('#planAddFab').click(); await pg.w(450); const [fc] = await Promise.all([pg.waitForEvent('filechooser'), require('./_photo.js').pickPhoto(pg, '#addFan [data-way="photo"]')]);   /* v4.03: Camera, Photo library, File first, as on Shop */ await fc.setFiles({ name: 'IMG.jpeg', mimeType: 'image/jpeg', buffer: photos[f] }); };
    pg.free = () => { pg.waiting.splice(0).forEach(z => z()); };
    pg.words = s => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s);
    pg.amts = () => pg.evaluate(() => [...document.querySelectorAll('.rpage .pping')].map(e => (e.querySelector('.ppingamt') || {}).textContent || ''));
    pg.saved = n => pg.evaluate(n => JSON.parse(localStorage.getItem('ml_cache_v101')).plan.recipes.find(r => r.name === n) || null, n);
    return pg; };
  const shot = async (pg, n) => { if (out) await pg.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }); };
  /* which colour is in each corner of a picture: R G B Y upright, reading left to right and down */
  const corners = (pg, sel) => pg.evaluate(async sel => { const e = document.querySelector(sel); if (!e) return 'none'; const im = new Image(); im.src = e.getAttribute('src'); await im.decode();
    const c = document.createElement('canvas'), w = c.width = im.naturalWidth, h = c.height = im.naturalHeight, x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const at = (a, b) => { const [r, g, bl] = x.getImageData(Math.round(a * w), Math.round(b * h), 1, 1).data; return r > 170 && g > 170 && bl > 170 ? 'w' : r > 150 && g > 150 ? 'Y' : r > 150 ? 'R' : g > 120 ? 'G' : bl > 120 ? 'B' : '?'; };
    return at(.06, .06) + at(.94, .06) + at(.06, .94) + at(.94, .94) + (w > h ? ' wide' : w < h ? ' tall' : ' square'); }, sel);

  try {
    /* the photos: a white page on a table, with a dish 4:3 of four colours, the page upright, turned a quarter each way and over, and one whose file says "turn me" */
    { const pg = await browser.newPage(); photos = await pg.evaluate(async () => { const mk = turn => { const W = 1200, H = 900, side = turn % 180 !== 0, c = document.createElement('canvas'); c.width = side ? H : W; c.height = side ? W : H; const x = c.getContext('2d');
          x.translate(c.width / 2, c.height / 2); x.rotate(turn * Math.PI / 180); x.translate(-W / 2, -H / 2); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
          const [l, t, r, b] = [240, 135, 840, 585], mx = (l + r) / 2, my = (t + b) / 2; [['#d01010', l, t], ['#109010', mx, t], ['#1010d0', l, my], ['#d0c010', mx, my]].forEach(([f, a, d]) => { x.fillStyle = f; x.fillRect(a, d, 300, 225); });
          return c.toDataURL('image/jpeg', .92).split(',')[1]; };
        return { across: mk(0), down: mk(90), over: mk(180), up: mk(270) }; }); await pg.close();
      for (const k in photos) photos[k] = Buffer.from(photos[k], 'base64');
      const exif = Buffer.from('ffe1002245786966000049492a0008000000010012010300010000000600000000000000', 'hex');   // orientation 6: show me turned a quarter clockwise
      photos.exif = Buffer.concat([photos.up.subarray(0, 2), exif, photos.up.subarray(2)]);   // turned back by the file, it is shown upright
    }
    const boxOf = { across: [.2, .15, .7, .65], down: [.35, .2, .85, .7], over: [.3, .35, .8, .85], up: [.15, .3, .65, .8] };
    const with_ = (reads, box) => Object.assign({}, SOUP, { photo: box ? { reads, box } : { reads } });

    /* ── what is being done ── */
    { const pg = await open({ hold: true, reply: with_('down', boxOf.down) }); await pg.photo('down'); await pg.waitForSelector('.shotsteps'); const first = await pg.words('.shotsteps');
      ok('the moment a photo is chosen, the page says what is being done', /Preparing the photo|Photo ready/.test(first) && !(await pg.$('.pways')), first);
      await pg.waitForSelector('.shotsteps .now:has-text("Reading the recipe…")');
      const v = await pg.evaluate(() => { const s = document.querySelector('.shotsteps'), i = document.querySelector('.rphero.shot img'), r = s.getBoundingClientRect(); return { role: s.getAttribute('role'), spin: !!s.querySelector('.now .spin'), done: s.querySelector('.ok').innerText.trim(), pic: !!i && i.naturalWidth > 0, seen: r.top > 0 && r.bottom < innerHeight }; });
      ok('the photo itself is there, "Photo ready" ticked, a spinner at Reading the recipe, in a status element', v.role === 'status' && v.spin && v.done === 'Photo ready' && v.pic && v.seen, JSON.stringify(v)); await shot(pg, 'reading');
      ok('the reader is asked for both amounts of an ingredient', pg.sent.length === 1 && pg.sent[0].both === true && pg.sent[0].full === true && /^data:image\/jpeg/.test(pg.sent[0].image || ''));
      pg.free(); await pg.waitForSelector('#paSaveOnly'); await pg.w(300);

      /* ── its picture ── */
      ok('the picture is the dish alone, turned upright (the page was sideways)', (await corners(pg, '.rphero img')) === 'RGBY wide', await corners(pg, '.rphero img')); await shot(pg, 'read');
      await pg.locator('[data-shotfix="turn"]').click(); await pg.w(700); ok('Turn turns it a quarter', (await corners(pg, '.rphero img')).startsWith('B') , await corners(pg, '.rphero img'));
      for (let i = 0; i < 3; i++) { await pg.locator('[data-shotfix="turn"]').click(); await pg.w(500); } ok('…and four times is where it was', (await corners(pg, '.rphero img')) === 'RGBY wide');
      await pg.locator('[data-shotfix="whole"]').click(); await pg.w(700); ok('Whole photo shows the page, upright, and offers the dish again', (await corners(pg, '.rphero img')) === 'wwww wide' && /Only the dish/.test(await pg.words('.shotfix')), (await corners(pg, '.rphero img')) + await pg.words('.shotfix'));
      await pg.locator('[data-shotfix="whole"]').click(); await pg.w(700);

      /* ── one amount, and the tag ── */
      ok('every amount is metric alone', JSON.stringify(await pg.amts()) === '["50 g","750 g","2×","40 g","2 litres","250 ml","12 slices","100 g"]', JSON.stringify(await pg.amts()));
      await pg.locator('#paTabMethod').click(); await pg.w(300); ok('the method too', /oven to 180°C and butter a 23 cm dish/.test(await pg.words('.rppart')), await pg.words('.rppart')); await pg.locator('#paTabIng').click(); await pg.w(300);
      ok('it is tagged French, on the photo and in Cuisine', /French/.test(await pg.words('.rptags')) && (await pg.inputValue('#paCuisine')) === 'French', await pg.words('.rptags'));
      ok('soup made with "beef or chicken stock" isn\'t tagged Beef', !/Beef|Chicken/.test(await pg.words('.rptags')), await pg.words('.rptags'));
      const opts = await pg.evaluate(() => [...document.querySelectorAll('#paCuisine option')].map(o => o.textContent)); ok('the library\'s eleven cuisines, six more, and None', opts.length === 18 && opts[0] === 'None' && ['Vietnamese', 'Spanish', 'Middle Eastern', 'Australian'].every(x => opts.includes(x)), opts.join());
      const big = await pg.evaluate(() => [...document.querySelectorAll('.shotfix button, #paCuisine')].map(e => e.getBoundingClientRect().height)); ok('the new controls are big enough to tap', big.every(h => h >= 44), big.join());
      await pg.selectOption('#paCuisine', 'Spanish'); await pg.w(300); ok('another is one choice away', /Spanish/.test(await pg.words('.rptags'))); await pg.selectOption('#paCuisine', 'French'); await pg.w(300);
      await pg.locator('#paSaveOnly').click(); await pg.w(1500); const r = await pg.saved('Onion soup');
      ok('saved with its picture, small and large, one amount each, and its cuisine', r && r.cuisine === 'French' && /^data:image\/jpeg/.test(r.pic) && !!r.ph && r.ing[1].weight === '750 g' && !JSON.stringify(r).includes('lb'), r && JSON.stringify(Object.assign({}, r, { pic: r.pic.length })));
      ok('the saved recipe\'s page shows the dish upright', (await corners(pg, '.rphero img')).startsWith('RGBY'), await corners(pg, '.rphero img'));
      for (let i = 0; i < 6; i++) await pg.locator('[data-rpserv="1"]').click(); await pg.w(300); ok('twice the servings, twice the amounts', JSON.stringify((await pg.amts()).slice(0, 5)) === '["100 g","1500 g","4×","80 g","4 litres"]', JSON.stringify(await pg.amts()));
      await pg.locator('#lbBack').click(); await pg.w(500); ok('its card on the wall has the picture', (await pg.$$('.rwall .rwc:has-text("Onion soup") img')).length === 1); await shot(pg, 'wall');
      await pg.locator('[data-rfm="cuisine"]').click(); await pg.w(300); ok('the Cuisine menu has French', /French 7/.test(await pg.words('#rfPanel')) /* SUPERSEDED by v4.11: yours and the six ideas */, await pg.words('#rfPanel')); await pg.locator('#rfPanel [data-rf="French"]').click(); await pg.w(300); ok('…and finds it', (await pg.$$('.rwopen')).length === 7 && (await pg.words('.rwall .rwt b')) === 'Onion soup');

      /* a second page straight after the first */
      pg.hold = false; pg.reply = Object.assign(with_('up', boxOf.up), { title: 'Second page', cuisine: '' }); await pg.photo('up'); await pg.waitForSelector('#paSaveOnly'); await pg.w(300);
      ok('another page can be added straight after, turned the other way, with nothing of the first left', (await corners(pg, '.rphero img')) === 'RGBY wide' && (await pg.inputValue('#paName')) === 'Second page' && (await pg.amts()).length === 8 && (await pg.inputValue('#paCuisine')) === '', await corners(pg, '.rphero img'));
      await pg.context().close(); }

    /* ── other photos, side by side ── */
    await Promise.all([['over', with_('over', boxOf.over), 'RGBY wide', 'a page upside down is put right'], ['across', with_('across', boxOf.across), 'RGBY wide', 'an upright page is only cut'], ['exif', with_('across', boxOf.across), 'RGBY wide', 'a file with a turn of its own is cut as it is shown'],
      ['down', with_('down'), 'wwww wide', 'with no dish on the page the whole photo is the picture, upright'], ['across', Object.assign({}, SOUP), 'wwww wide', 'an answer without a photo part (another reader) still leaves the photo'], ['across', with_('sideways', [0, 5, 'x', 1]), 'wwww wide', 'and so does an answer that makes no sense']]
      .map(async ([f, reply, want, name]) => { const pg = await open({ reply }); await pg.photo(f); await pg.waitForSelector('#paSaveOnly'); await pg.w(400); const c = await corners(pg, '.rphero img'); ok(name, c === want, c); await pg.context().close(); }));

    /* ── the other settings, a recipe from before, a link ── */
    await Promise.all([
      (async () => { const pg = await open({ units: 'imperial', reply: with_('across', boxOf.across) }); await pg.photo('across'); await pg.waitForSelector('#paSaveOnly'); const a = await pg.amts(); ok('with Imperial chosen, the book\'s own imperial', JSON.stringify(a) === '["1 3/4 oz","1 lb 10 oz","2×","1/3 cup","8 cups","9 fl oz","12 slices","3/4 cup"]', JSON.stringify(a)); await pg.context().close(); })(),
      (async () => { const pg = await open({ units: 'off', reply: with_('across', boxOf.across) }); await pg.photo('across'); await pg.waitForSelector('#paSaveOnly'); const a = await pg.amts(); ok('with it off, the first as printed', a[1] === '750 g' && a[5] === '250 ml', JSON.stringify(a));
        await pg.locator('#paTabMethod').click(); await pg.w(300); ok('…and the method as written', /180°C \(350°F\/Gas 4\)/.test(await pg.words('.rppart'))); await pg.context().close(); })(),
      (async () => { const pg = await open({ recipes: [OLD, LIBR] }); await openRecipes(pg); await pg.locator('.rwopen', { hasText: 'Old stew' }).click(); await pg.w(500);
        ok('a recipe saved with both amounts shows one now', JSON.stringify(await pg.amts()) === '["500 g"]', JSON.stringify(await pg.amts()));
        await openEdit(pg); await pg.waitForSelector('#lbSheet.editing #paCuisine'); ok('Edit has Cuisine, None for one that has none', (await pg.inputValue('#paCuisine')) === ''); await pg.selectOption('#paCuisine', 'French'); await pg.w(300);
        ok('changing it doesn\'t offer to go back to the original', !(await pg.$('#edOrig')));
        await pg.locator('#edCancel').click(); await pg.w(400); ok('Cancel drops it, and says so', !(await pg.saved('Old stew')).cuisine && /not saved/i.test(await pg.words('#toast')), await pg.words('#toast'));
        await openEdit(pg); await pg.waitForSelector('#lbSheet.editing #paCuisine'); await pg.selectOption('#paCuisine', 'French'); await pg.locator('#paGo').click(); await pg.w(600); ok('Save keeps it, on the page too', (await pg.saved('Old stew')).cuisine === 'French' && /French/.test(await pg.words('.rptags')));
        await pg.locator('#rpList').click(); await pg.w(600); const s = await pg.words('#smartSheetEl'); ok('the shopping list gets one amount', /500 g/.test(s) && !/lb/.test(s), s.slice(0, 200)); await pg.evaluate(() => { const b = document.querySelector('#smartBg'); if (b) b.click(); }); await pg.w(400);
        await pg.locator('#lbBack').click(); await pg.w(400); await pg.locator('.rwopen', { hasText: 'Kung pao' }).click(); await pg.w(700); ok('one from the library has the library\'s cuisine', /Chinese/.test(await pg.words('.rptags')), await pg.words('.rptags'));
        await openEdit(pg); await pg.waitForSelector('#lbSheet.editing #paCuisine'); ok('…chosen in Edit already', (await pg.inputValue('#paCuisine')) === 'Chinese'); await pg.locator('#paGo').click(); await pg.w(500); ok('…and nothing is written for it unless changed', !('cuisine' in (await pg.saved('Kung pao chicken'))));
        await openEdit(pg); await pg.waitForSelector('#lbSheet.editing #paCuisine'); await pg.selectOption('#paCuisine', ''); await pg.locator('#paGo').click(); await pg.w(500); ok('None takes it off', !/Chinese/.test(await pg.words('.rptags')) && (await pg.saved('Kung pao chicken')).cuisine === '', await pg.words('.rptags'));
        await pg.locator('#lbBack').click(); await pg.w(400); const q = pg.locator('#prQ, .rwsearch input, input[type="search"]').first(); await q.fill('french'); await pg.w(500); ok('searching "french" finds what is tagged so', /Old stew/.test(await pg.words('#prList')) && !/Kung pao/.test(await pg.words('#prList')), (await pg.words('#prList')).slice(0, 120)); await pg.context().close(); })(),
      (async () => { const pg = await open({ fr: true, reply: with_('across', boxOf.across), hold: true }); await pg.photo('across'); await pg.waitForSelector('.shotsteps .now:has-text("Lecture de la recette…")'); ok('in French: what is being done', /Photo prête/.test(await pg.words('.shotsteps')), await pg.words('.shotsteps')); pg.free(); await pg.waitForSelector('#paSaveOnly'); await pg.w(300);
        ok('…the tag and the buttons', /Française/.test(await pg.words('.rptags')) && /Tourner.*Photo entière/.test(await pg.words('.shotfix')), await pg.words('.shotfix')); await pg.context().close(); })(),

      /* ── when it goes wrong ── */
      (async () => { const pg = await open({ reply: { code: 'busy' } }); await pg.photo('across'); await pg.waitForSelector('#paShotAgain'); ok('a busy reader is named, with the photo still there and nothing spinning', /busy/i.test(await pg.words('.shoterr')) && !!(await pg.$('.rphero.shot img')) && !(await pg.$('.rpage .spin')), await pg.words('.shoterr')); await shot(pg, 'busy');
        pg.reply = with_('across', boxOf.across); await pg.locator('#paShotAgain').click(); await pg.waitForSelector('#paSaveOnly'); ok('Try again sends the same photo, and it is read', pg.sent.length === 2 && pg.sent[0].image === pg.sent[1].image); await pg.context().close(); })(),
      (async () => { const pg = await open({ reply: Object.assign({}, SOUP, { items: [] }) }); await pg.photo('across'); await pg.waitForSelector('#paShotOther'); ok('a photo without a recipe is said so', /No recipe found in that photo/.test(await pg.words('.shoterr')), await pg.words('.shoterr'));
        pg.reply = with_('down', boxOf.down); const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.locator('#paShotOther').click()]); await fc.setFiles({ name: 'b.jpeg', mimeType: 'image/jpeg', buffer: photos.down }); await pg.waitForSelector('#paSaveOnly'); await pg.w(300); ok('Choose another photo reads that one', (await corners(pg, '.rphero img')) === 'RGBY wide'); await pg.context().close(); })(),
      (async () => { photos.junk = Buffer.from('not a picture'); const pg = await open({}); await pg.photo('junk'); await pg.waitForSelector('.shoterr'); ok('a file that can\'t be opened is said so, and nothing is sent', /Couldn't open that photo/.test(await pg.words('.shoterr')) && !pg.sent.length && !(await pg.$('#paShotAgain'))); await pg.context().close(); })(),
      (async () => { const pg = await open({ hold: true, reply: with_('across', boxOf.across) }); await pg.photo('across'); await pg.waitForSelector('.shotsteps .now:has-text("Reading")'); await pg.locator('#paBack').click(); await pg.w(300); pg.free(); await pg.w(900); ok('Back while it reads: the answer fills nothing', !(await pg.$('#paSaveOnly')) && /* SUPERSEDED by v4.03 (O's ask): Back is the recipes, never the old list of ways */ !(await pg.$('.pways')) && !(await pg.$('.sheet'))); await pg.context().close(); })(),
      (async () => { const pg = await open({ hold: true, clock: true }); await pg.photo('across'); for (let i = 0; i < 20 && !pg.sent.length; i++) await pg.w(100); await pg.w(12500); ok('after twelve seconds it says that a page can take a minute', /up to a minute/.test(await pg.words('.rpage')), await pg.words('.rpage')); await pg.w(65000); ok('and a reader that never answers ends in words', /took too long/.test(await pg.words('.shoterr')) && !!(await pg.$('#paShotAgain')), await pg.words('.rpage')); await pg.context().close(); })(),
    ]);
  } catch (e) { errors.push('CRASH ' + (e && e.message || e).slice(0, 400)); }
  ok('no console errors anywhere in the run', errors.length === 0, errors.join(' | '));
  await browser.close(); let pass = 0; for (const [n, c, x] of results) { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${!c && x ? '   ' + x : ''}`); if (c) pass++; }
  console.log(`\n${pass}/${results.length} passed`); process.exit(pass === results.length ? 0 : 1);
})();
