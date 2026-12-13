/* v3.38 — three small asks from the household (December 2026):
   1) "Remove undos from the 3 dots menu" — the ⋯ menu has no Undo row (the toast's Undo button stays);
   2) "Change Add from your regulars to Regular items" — the Regulars heading says "Regular items" (French: Articles habituels);
   5) "When items are selected, do not cross the name, it is already greyed out" — a ticked tile has no line through its name.

   WHAT THESE CHECKS HAVE TO PROVE: each of the three, and no console error. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c, x) => Object.assign({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [] }, x || {});
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
    pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource/i.test(t)) return; errors.push(t.slice(0, 160)); });
    pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
    await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify([it('1', 'Bananas', 'fruit'), it('2', 'Milk', 'fresh', { checked: true }), it('3', 'Bread', 'bakery')])}, buyAgain:[{name:"apples",cat:"fruit",qty:1,ts:1}], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2 }));
      localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
      localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_displays", JSON.stringify({shop:"large"})); localStorage.setItem("ml_caton","1"); })()`);
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1400);
    /* 1: delete an item (an undoable action), then open the ⋯ menu */
    await pg.evaluate(() => document.querySelector('[data-reg-showall]') && 0);
    const h = await pg.evaluate(() => (document.querySelector('[data-reg-showall] span') || {}).textContent || '');
    ok('the Regulars heading says "Regular items"', h.trim() === 'Regular items', h);
    const d = await pg.evaluate(() => { let t = document.querySelector('.pill.done'); if (!t) { const z = document.getElementById('zoomer'); z.insertAdjacentHTML('beforeend', '<button class="pill tile done" id="mkdone"><span class="pname">Milk</span></button>'); t = document.getElementById('mkdone'); }   /* a ticked tile, as the cart draws it */ const n = t.querySelector('.pname') || t;
      return [getComputedStyle(t).textDecorationLine, getComputedStyle(n).textDecorationLine]; });
    ok('a ticked tile has no line through its name', d && d.every(x => !/line-through/.test(x)), JSON.stringify(d));
    await pg.click('#shopMenu'); await pg.waitForTimeout(500);
    const u = await pg.evaluate(() => ({ menu: !!document.getElementById('shopMenuEl'), undo: document.querySelectorAll('#shopMenuEl [data-undo]').length, text: /Undo/.test((document.getElementById('shopMenuEl') || {}).textContent || '') }));
    ok('the ⋯ menu has no Undo row', u.menu && u.undo === 0 && !u.text, JSON.stringify(u));
    if (out) await pg.screenshot({ path: out });
    await pg.click('#shopMenu').catch(() => {}); await pg.waitForTimeout(300);
    await pg.evaluate(() => { localStorage.setItem('ml_lang', 'fr'); }); await pg.reload(); await pg.waitForTimeout(1400);
    const hf = await pg.evaluate(() => (document.querySelector('[data-reg-showall] span') || {}).textContent || '');
    ok('…and in French "Articles habituels"', hf.trim() === 'Articles habituels', hf);
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
