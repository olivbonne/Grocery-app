/* v3.29 — the blank band above the list (the household's screenshots, v3.26 on an iPhone): after a tap that shortened the
   page while it was scrolled down (folding "Add from your regulars", Save to Regulars), the tiles started several hundred px
   down the screen and stayed there. The iPhone, mid scroll-clamp, reports the fixed header's rect too low; syncZoomHeight
   used that rect for the list's top margin. It now reads the header's bottom from layout (fixedBottom: CSS top + height +
   the --topy shift).

   WHAT THESE CHECKS HAVE TO PROVE (Chromium cannot clamp like iOS, so the iPhone's wrong reading is planted: #topfix's
   getBoundingClientRect is made to answer 420px too low, as the phone did):
   - normally the list's top margin is the header's real bottom edge, with and without the Advanced look's "Down" (--topy);
   - with the wrong reading planted, scrolled down, folding the Regulars leaves the first tile right under the header;
   - the same after ticking items and tapping Save to Regulars (the cart empties, the page shortens);
   AND the text at a larger Text size (the household's second screenshot, 120%: the Wombok note cut off at the bottom of its
   tile, "Strawberr / y" broken in the middle):
   - at 120% and 130%, 3 across, no tile's name or note reaches past the tile's own bottom edge (a tall corner band and a
     two-line note: the note shows one line, or none — tnote1 / tnote0 from tileFit);
   - a single word too wide for the tile is set smaller, on one line, not broken (Strawberry, Wombok at 130%);
   - at 100% the same tiles keep their two-line note and their size (nothing changes where it fitted);
   - no console error. */
const path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c, x) => Object.assign({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [] }, x || {});
const ITEMS = [...Array(26)].map((_, i) => it(String(i + 1), 'Item ' + (i + 1), ['fruit', 'vegetable', 'dairy'][i % 3]));
const BA = [...Array(30)].map((_, i) => ({ name: 'Regular ' + (i + 1), cat: ['fruit', 'vegetable', 'dairy', 'meat'][i % 4], qty: 1, weight: '', ts: 1 }));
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
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(ITEMS)}, buyAgain:${JSON.stringify(BA)}, baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Sandbox", v:2, mv:2 }));
      localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Sandbox"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); })()`);
    const load = async () => { await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); };
    const geo = () => pg.evaluate(() => { const tf = document.getElementById('topfix'), z = document.getElementById('zoomer'), t = z.querySelector('.pill.tile[data-pill]');
      const real = HTMLElement.prototype.__realRect ? HTMLElement.prototype.__realRect.call(tf) : tf.getBoundingClientRect();
      const cb = document.getElementById('checkedbar'), tt = document.getElementById('tillTop');
      const want = Math.ceil(cb ? Math.floor(real.bottom) + cb.offsetHeight : real.bottom) + (tt ? tt.offsetHeight : 0);
      return { head: Math.round(real.bottom), want, mt: parseFloat(z.parentElement.style.marginTop), tile: t ? Math.round((HTMLElement.prototype.__realRect || HTMLElement.prototype.getBoundingClientRect).call(t).top - (window.scrollY ? 0 : 0)) : null, sy: Math.round(scrollY) }; });
    await load();
    const g0 = await geo();
    ok('normally the list starts at the header\'s real bottom edge', Math.abs(g0.mt - g0.want) <= 1, JSON.stringify(g0));
    await pg.evaluate(() => localStorage.setItem('ml_topy', '30')); await load();
    const g1 = await geo(); await pg.evaluate(() => localStorage.removeItem('ml_topy'));
    ok('with the header moved down (Advanced look › Down), the list still starts at its real bottom edge', Math.abs(g1.mt - g1.want) <= 1 && g1.head > g0.head + 20, JSON.stringify(g1));
    await load();
    /* plant the iPhone's stale reading: the fixed header's rect answers 420px too low */
    const plant = () => pg.evaluate(() => { if (HTMLElement.prototype.__realRect) return; const real = Element.prototype.getBoundingClientRect; HTMLElement.prototype.__realRect = real;
      Element.prototype.getBoundingClientRect = function () { const r = real.call(this); if (this.id !== 'topfix') return r; return new DOMRect(r.x, r.y + 420, r.width, r.height); }; });
    await pg.evaluate(() => document.querySelector('[data-reg-showall]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(300);
    await plant(); await pg.click('[data-reg-showall]'); await pg.waitForTimeout(600);
    const g2 = await geo();
    ok('scrolled down, folding the Regulars (the iPhone\'s wrong reading planted) leaves the list right under the header', Math.abs(g2.mt - g2.want) <= 1, JSON.stringify(g2));
    if (out) await pg.screenshot({ path: out });
    await pg.evaluate(() => { Element.prototype.getBoundingClientRect = HTMLElement.prototype.__realRect; delete HTMLElement.prototype.__realRect; });
    /* the cart: tick four, scroll down, Save to Regulars */
    await load();
    for (let k = 0; k < 4; k++) { await pg.locator('#zoomer .pill.tile[data-pill]').nth(0).click(); await pg.waitForTimeout(350); }
    await pg.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await pg.waitForTimeout(300);
    await plant(); const sw = await pg.$('#sweepBtn');
    if (sw) { await pg.evaluate(() => document.getElementById('sweepBtn').click()); await pg.waitForTimeout(700); }
    const g3 = await geo();
    ok('Save to Regulars with the wrong reading planted leaves the list right under the header', !!sw && Math.abs(g3.mt - g3.want) <= 1, JSON.stringify(Object.assign({ sweep: !!sw }, g3)));
    /* the text at Text size 120% and 130% */
    const TX = [it('1', 'Wombok', 'vegetable', { qty: 6, weight: '900g', note: 'Organic, white, Cabbage', tags: ['urgent', 'discount'], starred: true }), it('2', 'Strawberry', 'fruit', { weight: '2 kg', qty: 2 }),
      it('3', 'Chilli', 'vegetable', { qty: 2, note: 'Large, Green' }), it('4', 'Coriander', 'vegetable', { weight: 'cup', note: 'Organic' })];
    const tx = async d => { const c2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await c2.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const p2 = await c2.newPage(); p2.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await p2.addInitScript(`(() => { localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(TX)}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Sandbox", v:2, mv:2 }));
        localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Sandbox"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_density","${d}");
        localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_displays", JSON.stringify({shop:"large"}));
        localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); })()`);
      await p2.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await p2.waitForTimeout(1400);
      const r = await p2.evaluate(() => [...document.querySelectorAll('#zoomer .pill.tile[data-pill]')].map(t => { const b = t.getBoundingClientRect(), n = t.querySelector('.pname'), o = t.querySelector('.pnote');
        const lh = parseFloat(getComputedStyle(n).lineHeight) * (b.width / t.offsetWidth);
        const past = [n, o].filter(e => e && getComputedStyle(e).display !== 'none').map(e => Math.round(e.getBoundingClientRect().bottom - b.bottom)).reduce((a, x) => Math.max(a, x), -99);
        return { name: n.textContent, past, lines: Math.round(n.getBoundingClientRect().height / lh), cls: t.className.replace(/.*hasnote ?/, '') }; }));
      if (out && d === 1.2) await p2.screenshot({ path: out.replace(/\.png$/, '-120.png') });
      await c2.close(); return r; };
    for (const d of [1.2, 1.3]) { const r = await tx(d);
      ok(`at ${Math.round(d * 100)}%, no name or note reaches past its tile's bottom edge`, r.length >= 4 && r.every(x => x.past <= 0), JSON.stringify(r));
      const sb = r.find(x => x.name === 'Strawberry'), wb = r.find(x => x.name === 'Wombok');
      ok(`at ${Math.round(d * 100)}%, Strawberry and Wombok stay on one line (set smaller, not broken in the middle)`, sb && sb.lines === 1 && wb && wb.lines === 1, JSON.stringify([sb, wb])); }
    const r1 = await tx(1);
    ok('at 100% nothing changes where it fitted: the Wombok note keeps two lines, no name is set smaller', r1.every(x => !/tnote/.test(x.cls)), JSON.stringify(r1));
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
