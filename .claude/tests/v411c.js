/* v4.11, a recipe's page and the Library (O, on a call, 29 December 2026).

   WHAT THESE CHECKS HAVE TO PROVE:
   - "the three dots only got edit … I like to add … feedback": Edit, Print, Feedback on a saved recipe and on one from Ideas; Feedback opens the app's own sheet with the
     recipe's name written where it is seen, sends nothing by itself, and a name with no words of the person's is not sent;
   - "maybe print recipe. People may want to print it": the photo, the ingredients and the method for the servings shown, dark on white whatever the look, no buttons, on as
     many A4 pages as it takes with nothing cut; in a browser through its print window, in an iPhone's Home Screen app as a PDF in the share sheet, where print() may do
     nothing; every way ends in words, never in a button that does nothing. NOT provable here: a real iPhone, a real printer. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const rec = (id, name, o) => Object.assign({ id, name, emoji: '', servings: 4, src: '', pic: '', course: 'main', steps: ['Cook.'], ing: [{ name: 'carrots', cat: 'vegetable', qty: 1, weight: '500 g' }] }, o);
const reply = () => ({});

(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let photos = [];
  const open = async (o = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', hasTouch: true, userAgent: IPHONE });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(6000); pg.sent = []; pg.waiting = []; pg.hold = false; pg.sort = null; pg.read = () => reply('Onion soup');
    await ctx.route('**/api/recipe', async r => { const q = JSON.parse(r.request().postData() || '{}'); pg.sent.push(q); if (pg.hold) await new Promise(z => pg.waiting.push(z));
      const a = q.kind === 'sort' ? pg.sort && { pages: pg.sort } : pg.read(q); await r.fulfill(a && !a.code ? { status: 200, contentType: 'application/json', body: JSON.stringify(a) } : { status: 502, contentType: 'application/json', body: JSON.stringify({ code: (a && a.code) || 'upstream' }) }).catch(() => {}); });
    pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|Content Security Policy|service ?worker/i.test(m.text())) errors.push(m.text().slice(0, 160)); });
    pg.on('pageerror', e => errors.push('PAGEERR ' + e.message)); pg.on('dialog', d => { pg.asked = d.message(); d.accept(); });
    await pg.addInitScript(o => { if (localStorage.getItem('ml_me')) return;
      const L = { ml_cache_v101: JSON.stringify({ items: [], buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ['O'], name: 'Groceries', v: 2, mv: 2, plan: { days: o.days || {}, saved: [], recipes: o.recipes || [] } }), ml_lists: JSON.stringify([{ code: 'v101', name: 'Groceries' }]),
        ml_lastlist: 'v101', ml_me: 'O', ml_shop: '0', ml_appmig163: '1', ml_onb: '{"done":1}', ml_installhint: '1', ml_theme: 'light', ml_units: 'metric', ...(o.fr ? { ml_lang: 'fr' } : {}), ...(o.ls || {}) };
      window.__p = { print: 0, shared: [] };
      for (const k in L) localStorage.setItem(k, L[k]); }, o);
    await pg.addInitScript(o => { window.__p = { print: 0, shared: [] }; window.print = () => { window.__p.print++; };
      if (o.home) { Object.defineProperty(navigator, 'standalone', { value: true }); if (o.home !== 'nofiles') navigator.canShare = d => !!(d && d.files && d.files[0].type === 'application/pdf');
        navigator.share = async d => { if (window.__no) { window.__no = false; throw new DOMException('late', 'NotAllowedError'); } const f = d.files[0]; window.__p.shared.push({ name: f.name, type: f.type, b: btoa([...new Uint8Array(await f.arrayBuffer())].map(c => String.fromCharCode(c)).join('')) }); }; } }, o);
    await ctx.route('**/api/feedback', async r => { pg.fb.push(JSON.parse(r.request().postData())); await r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); }); pg.fb = [];
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); await pg.evaluate(() => document.querySelector('#planNav').click()); await pg.waitForTimeout(700);
    pg.plan = () => pg.evaluate(() => JSON.parse(localStorage.getItem('ml_cache_v101')).plan);
    pg.words = s => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s);
    pg.all = s => pg.evaluate(s => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s+/g, ' ').trim()), s);
    pg.tap = async s => { await pg.locator(s).first().click(); await pg.waitForTimeout(120); };
    pg.choose = async (how, idx) => { const [fc] = await Promise.all([pg.waitForEvent('filechooser'), how()]); pg.multi = fc.isMultiple(); await fc.setFiles(idx.map(i => ({ name: 'P' + i + '.jpeg', mimeType: 'image/jpeg', buffer: photos[i] }))); };
    pg.photo = async (idx, way) => { await pg.locator('#planAddFab').click(); await pg.waitForTimeout(450); await pg.choose(() => require('./_photo.js').pickPhoto(pg, '#addFan [data-way="photo"]', way), idx); };
    return pg; };
  const shot = async (pg, n) => { if (out) await pg.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }); };
  const names = '.rwall .rwt b';

  const toast = pg => pg.words('#toast'), menu = pg => pg.all('.rpmenu button'), DAY = 86400000;
  const LONG = rec('b1', 'Boeuf bourguignon à l\'ancienne de la grand-mère', { servings: 4, minutes: 180, src: 'https://www.stew.example.com/b', cols: ['French cookbook'], pic: 'PIC',
    ing: Array.from({ length: 24 }, (_, i) => ({ name: ['beef chuck', 'carrots', 'onions', 'red wine', 'a bouquet garni of thyme, bay leaf and parsley, tied with string'][i % 5] + (i > 4 ? ' ' + i : ''), cat: 'other', qty: 1, weight: (i + 1) * 100 + ' g' })),
    steps: Array.from({ length: 26 }, (_, i) => `Step ${i + 1}: brown the beef chuck and the carrots, add the onions, then the red wine, and simmer for 20 minutes, stirring, until the sauce coats the back of a spoon and the meat is very tender.`) });

  const paper = async () => { const pic = await (async () => { const p = await browser.newPage(); const u = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 500; const g = c.getContext('2d'); g.fillStyle = '#c33'; g.fillRect(0, 0, 400, 500); return c.toDataURL('image/jpeg'); }); await p.close(); return u; })(), R = Object.assign({}, LONG, { pic });
    const pg = await open({ recipes: [R], ls: { ml_theme: 'dark' } }); await pg.tap('[data-propen="b1"]'); await pg.waitForTimeout(400); await pg.tap('.rpmore'); ok('a saved recipe: Share, Edit, Print, Feedback (O: "I want the share to be on top")', (await menu(pg)).join() === 'Share,Edit,Print,Feedback', (await menu(pg)).join()); await shot(pg, 'menu'); await pg.tap('.rpdim');
    await pg.tap('[data-rpserv="1"]'); await pg.tap('[data-rpserv="1"]'); await pg.tap('[data-rpserv="1"]'); await pg.tap('[data-rpserv="1"]');
    /* what is drawn is words on a canvas: they are caught as they are written */
    await pg.evaluate(() => { window.__t = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, x, y) { const w = this.measureText(t).width; window.__t.push({ t, x, y, r: x + w, c: this.fillStyle }); return f.call(this, t, x, y); }; });
    await pg.tap('.rpmore'); await pg.tap('[data-rpprint]'); await pg.waitForFunction(() => window.__p.print > 0, null, { timeout: 8000 }).catch(() => {});
    const T = await pg.evaluate(() => window.__t), W = T.map(x => x.t).join(' ').replace(/\s+/g, ' ');
    ok('Print opens the browser\'s print window, once', (await pg.evaluate(() => window.__p.print)) === 1, '');
    ok('for the servings shown: 8, twice the amounts', /Serves 8/.test(W) && /200 g\s+beef chuck/.test(W), W.slice(0, 300)); ok('the name, the time and the source are there', /bourguignon/.test(W) && /3 h/.test(W) && /From .*stew/i.test(W), W.slice(0, 200));
    ok('every ingredient and every step', Array.from({ length: 26 }, (_, i) => W.includes(`Step ${i + 1}:`)).every(Boolean) && Array.from({ length: 24 }, (_, i) => W.includes((i + 1) * 200 + ' g')).every(Boolean), W);
    ok('nothing runs off the paper', T.every(x => x.x >= 129 && x.r <= 1654 - 128 && x.y <= 2339 - 100), JSON.stringify(T.filter(x => x.r > 1526 || x.y > 2239).slice(0, 3)));
    ok('dark on white, whatever the look', T.every(x => ['#1b1b1b', '#5a5a5a'].includes(x.c)), JSON.stringify([...new Set(T.map(x => x.c))]));
    const n = await pg.evaluate(() => document.querySelectorAll('#printPages img').length); ok('a long one takes several pages', n >= 2, n); ok('on screen nothing of it shows', await pg.evaluate(() => getComputedStyle(document.querySelector('#printPages')).display === 'none') && await pg.evaluate(() => !!document.querySelector('.rpage')), '');
    const pdf = await pg.pdf({ format: 'A4', printBackground: true }); const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length; ok('the printer gets those pages and nothing else', pages === n, pages + ' of ' + n); if (out) require('fs').writeFileSync(out.replace(/\.png$/, '-browser.pdf'), pdf);
    const src = await pg.evaluate(() => { const im = document.querySelector('#printPages img'), c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const at = (x, y) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3); return { size: [c.width, c.height], corner: at(5, 5), photo: at(1300, 300) }; });
    ok('white paper, with the photo on it', src.corner.every(v => v > 250) && src.photo[0] > 150 && src.photo[1] < 90, JSON.stringify(src)); await pg.context().close();

    const h = await open({ recipes: [R], home: true }); await h.tap('[data-propen="b1"]'); await h.waitForTimeout(300); await h.tap('.rpmore'); await h.tap('[data-rpprint]'); ok('in the Home Screen app it says to choose Print', /choose Print/.test(await toast(h)), await toast(h));
    await h.waitForFunction(() => window.__p.shared.length, null, { timeout: 8000 }).catch(() => {}); const S = await h.evaluate(() => window.__p); ok('…and the share sheet gets one PDF with the recipe\'s name; print() is not used', S.shared.length === 1 && S.print === 0 && /bourguignon.*\.pdf$/.test(S.shared[0].name), JSON.stringify([S.print, (S.shared[0] || {}).name]));
    const f = Buffer.from((S.shared[0] || { b: '' }).b, 'base64'), tx = f.toString('latin1'), xr = +((/startxref\n(\d+)/.exec(tx) || [])[1]); if (out) require('fs').writeFileSync(out.replace(/\.png$/, '-phone.pdf'), f);
    const offs = [...tx.slice(xr).matchAll(/^(\d{10}) 00000 n/gm)].map(m => +m[1]); ok('a sound PDF: every part is where its index says', /^%PDF-1\.4/.test(tx) && tx.slice(xr, xr + 4) === 'xref' && offs.length > 5 && offs.every((o, i) => tx.startsWith((i + 1) + ' 0 obj', o)), offs.length);
    await h.evaluate(() => { window.__no = true; }); await h.tap('.rpmore'); await h.tap('[data-rpprint]'); await h.waitForTimeout(800); ok('refused as too long after the tap: it says the page is ready', /once more/.test(await toast(h)), await toast(h)); await h.tap('.rpmore'); await h.tap('[data-rpprint]'); await h.waitForTimeout(600); ok('…and one more tap sends it', (await h.evaluate(() => window.__p.shared.length)) === 2, ''); await h.context().close();
    const o = await open({ recipes: [R], home: 'nofiles' }); await o.tap('[data-propen="b1"]'); await o.waitForTimeout(300); await o.tap('.rpmore'); await o.tap('[data-rpprint]'); ok('a phone that can do neither says what to do', /Safari/.test(await toast(o)), await toast(o)); await o.context().close(); };

  const ideas = async () => { const pg = await open({ recipes: [] }); await pg.waitForSelector('#libList [data-libopen]'); await pg.tap('[data-libopen="lib-chinese-beef-and-broccoli"]'); await pg.waitForTimeout(500); await pg.tap('.rpmore'); ok('one from Ideas: the same four', (await menu(pg)).join() === 'Share,Edit,Print,Feedback', (await menu(pg)).join());
    await pg.evaluate(() => { window.__t = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, x, y) { window.__t.push(t); return f.call(this, t, x, y); }; });
    await pg.tap('[data-rpprint]'); await pg.waitForFunction(() => window.__p.print > 0, null, { timeout: 8000 }).catch(() => {}); const W = await pg.evaluate(() => window.__t.join(' ')); ok('…printed with its photo\'s credit, and not saved by it', /Photo: /.test(W) && /Method/.test(W) && !(await pg.plan()).recipes.length, W.slice(-160)); await pg.pdf({ format: 'A4', printBackground: true }).then(b => out && require('fs').writeFileSync(out.replace(/\.png$/, '-idea.pdf'), b));
    await pg.tap('.rpmore'); await pg.tap('[data-rpfeed]'); await pg.waitForTimeout(300); const v = () => pg.locator('#rptText').inputValue(); ok('Feedback opens the sheet over the recipe, its name written', /^Recipe: .*Broccoli/i.test(await v()) && await pg.evaluate(() => { const b = document.querySelector('#rptSheet').getBoundingClientRect(), e = document.elementFromPoint(b.left + 60, b.top + 60); return !!e && !!e.closest('#rptSheet'); }), await v()); await shot(pg, 'feedback');
    await pg.tap('#rptSend'); ok('the name alone is not sent', pg.fb.length === 0 && /few words/.test(await pg.words('.rpterr')), await pg.words('#rptSheet')); await pg.locator('#rptText').pressSequentially('Too salty'); await pg.tap('#rptSend'); await pg.waitForTimeout(400);
    ok('with words, it goes with the name', pg.fb.length === 1 && /^Recipe: .*Broccoli\nToo salty$/i.test(pg.fb[0].text) && pg.fb[0].kind === 'feedback', JSON.stringify(pg.fb[0] || {})); await pg.tap('#rptOk'); ok('…and the recipe is still open', await pg.evaluate(() => !!document.querySelector('.rpage')), ''); await pg.context().close(); };

  for (const [n, f] of [['paper', paper], ['ideas', ideas]]) { try { await f(); } catch (e) { ok(n + ' ran to the end', false, String(e.stack || e).slice(0, 500)); } }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5))); await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${!p && x ? '   ' + x : ''}`)); console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`); process.exit(results.every(r => r[1]) ? 0 : 1);
})();
