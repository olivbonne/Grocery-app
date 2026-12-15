/* v3.45 — the household (December 2026): "when editing an item in the shopping list it shall also not scroll up after the edit";
   "add a + tile for the user to add directly from the shopping list, show it at the end of the list".

   WHAT THESE CHECKS HAVE TO PROVE (an iPhone has no scroll anchoring and can move the page on its own; the suite turns
   Chromium's anchoring off and moves the page to the top itself, as the phone did):
   - a list item opened in Edit item (long press), kept open a while, then saved: the page is put back where it was, even
     when it is thrown up during the edit and again after;
   - the same when the item is deleted from Edit item (its neighbour holds the place);
   - a "+" tile sits at the end of the list, after the last item, in a row of its own, and opens the + sheet;
   - an empty list has no such tile (it has its own "+");
   - the "+" beside a category name (the household: "scroll so the category name is on top of the screen") puts that
     category just under the top bar, with its box open and focused;
   - no console error. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c) => ({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [] });
(async () => {
  const [port] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const phone = async (items) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
        localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(items)}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2 }));
        localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
        localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_caton","1"); })()`);
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500);
      await pg.addStyleTag({ content: '*{overflow-anchor:none!important}' });   // as an iPhone: no scroll anchoring
      return { ctx, pg };
    };
    const items = []; const cats = ['fruit', 'vegetable', 'meat', 'fresh', 'pantry'];
    for (let i = 0; i < 40; i++) items.push(it('i' + i, 'Item ' + i, cats[i % 5]));
    const { ctx, pg } = await phone(items);
    const top = sel => pg.evaluate(s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : null; }, sel);
    const longEdit = async (id, act) => {
      const sel = `[data-pill="${id}"]`;
      await pg.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await pg.waitForTimeout(300);
      const b = await pg.locator(sel).boundingBox();
      await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pg.mouse.down(); await pg.waitForTimeout(700); await pg.mouse.up(); await pg.waitForTimeout(500);
      const open = await pg.evaluate(() => !!document.getElementById('sheet'));
      await pg.waitForTimeout(3000);   // a while in Edit item
      await pg.evaluate(() => window.scrollTo(0, 0));   // a field in the sheet scrolls the page under it
      await act(); await pg.waitForTimeout(250);
      await pg.evaluate(() => window.scrollTo(0, 0));   // and the keyboard going away throws it up once more
      await pg.waitForTimeout(900);
      return { open, closed: await pg.evaluate(() => !document.getElementById('sheet')) };
    };
    /* 1 — edit, Save */
    await pg.evaluate(() => document.querySelector('[data-pill="i30"]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(300);
    const y0 = await top('[data-pill="i30"]');
    const r1 = await longEdit('i30', async () => { await pg.fill('#editName', 'Item 30 edited'); await pg.click('#saveBtn'); });
    const y1 = await top('[data-pill="i30"]'), nm = await pg.evaluate(() => (document.querySelector('[data-pill="i30"] .pname') || {}).textContent || '');
    ok('a list item edited for a while, then saved: the page is put back where it was', r1.open && r1.closed && /edited/i.test(nm) && Math.abs(y1 - y0) <= 2, JSON.stringify({ r1, y0, y1, nm }));
    /* 2 — edit, Delete: the neighbour holds the place */
    const nb = await pg.evaluate(() => { const e = document.querySelector('[data-pill="i35"]'), p = e.previousElementSibling; return p && p.dataset.pill; });
    await pg.evaluate(() => document.querySelector('[data-pill="i35"]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(300);
    const n0 = await top(`[data-pill="${nb}"]`);
    const r2 = await longEdit('i35', async () => { await pg.click('#delBtn'); });
    const n1 = await top(`[data-pill="${nb}"]`), gone = await pg.evaluate(() => !document.querySelector('[data-pill="i35"]'));
    ok('…and when the item is deleted from Edit item, its neighbour stays where it was', r2.open && gone && n0 !== null && Math.abs(n1 - n0) <= 2, JSON.stringify({ nb, n0, n1, gone }));
    /* 3 — the + tile */
    const t3 = await pg.evaluate(() => { const a = document.getElementById('listAdd'); if (!a) return null;
      const all = [...document.querySelectorAll('.zoomer [data-pill], #listAdd')].filter(e => !e.closest('.plansec, .elsewhere, #checkedbar'));
      const last = [...document.querySelectorAll('.zoomer section.cat [data-pill]')].filter(e => !e.closest('.plansec')).pop();
      return { lastIs: all[all.length - 1] === a, own: a.closest('section').querySelectorAll('[data-pill]').length === 0, below: last ? a.getBoundingClientRect().top >= last.getBoundingClientRect().bottom - 1 : false }; });
    ok('a "+" tile sits at the end of the list, after the last item, in a row of its own', t3 && t3.lastIs && t3.own && t3.below, JSON.stringify(t3));
    await pg.evaluate(() => document.getElementById('listAdd').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(200);
    await pg.click('#listAdd'); await pg.waitForTimeout(900);
    ok('…and opens the + sheet', await pg.evaluate(() => !!document.getElementById('addSheet')), '');
    await ctx.close();
    /* 5 — the "+" beside a category name puts that name at the top of the screen, and keeps it there */
    const C = await phone(items);
    const c5 = await C.pg.evaluate(async () => { const bs = [...document.querySelectorAll('section.cat [data-add]')].filter(b => !b.closest('.plansec'));
      const b = bs[Math.min(3, bs.length - 1)]; const id = b.dataset.add; window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 200));
      const before = Math.round(b.closest('section.cat').getBoundingClientRect().top);
      b.click(); await new Promise(r => setTimeout(r, 900));
      const sec = document.querySelector(`[data-add="${id}"]`).closest('section.cat'), bar = document.querySelector('.topfix').getBoundingClientRect().bottom;
      return { id, before, top: Math.round(sec.getBoundingClientRect().top), bar: Math.round(bar), input: !!sec.querySelector('#catInput'), focused: document.activeElement && document.activeElement.id };
    });
    ok('the "+" beside a category name puts that category at the top of the screen, under the top bar, with its box open', c5.input && c5.focused === 'catInput' && c5.before > c5.bar + 100 && Math.abs(c5.top - (c5.bar + 4)) <= 3, JSON.stringify(c5));
    await C.ctx.close();
    /* 4 — an empty list has its own "+" */
    const E = await phone([]);
    const e4 = await E.pg.evaluate(() => ({ list: !!document.getElementById('listAdd'), empty: !!document.getElementById('emptyAdd') }));
    ok('an empty list has no end "+" tile (it has its own)', !e4.list && e4.empty, JSON.stringify(e4));
    await E.ctx.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
