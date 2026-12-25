/* v3.74 (the household, trying the new Settings on a phone, 25 December 2026): "when I change the style, it goes back to the
   setting page instead of staying inside the look page"; "the star one should be the first".

   WHAT THESE CHECKS HAVE TO PROVE:
   - a style picked on Look leaves the person on Look, at the same place on the page, wearing the style; Back still goes back;
   - on Manage styles a style, a ready look and Factory default stay on Manage styles; its Back returns to Look;
   - an update the app takes by itself while a section (or a page inside one) is open comes back to that page too;
   - a style picked in the ⋯ menu stays in Shop, and Settings opened after it starts on its first screen;
   - closing and opening the app still opens Settings on its first screen (only the app's own reloads keep the page);
   - the ★ style comes first in the buttons and in the list on Manage styles, the others keep their order; moving the ★ moves it;
     the order the lists share is not rewritten by looking at it.
   This suite never stores ml_optcoll "[]" (the one-page view), so it meets the pages a person meets: the check v3.72 lacked. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const T = Date.now(), MKT = { ml_fill_v141: '1', ml_fill: 'empty' };
const LOOKS = { '#styles': { at: T, by: 'O', def: 'm', list: [
  { id: 'p', name: 'Paper', keys: { ml_fill_v141: '1', ml_linew: 'thin' }, at: T }, { id: 'a', name: 'Airy', keys: { ml_fill_v141: '1', ml_linew: 'bold' }, at: T },
  { id: 'm', name: 'Market', keys: MKT, at: T }, { id: 'd', name: 'Dark', keys: { ml_fill_v141: '1', ml_theme: 'dark' }, at: T }] }, '*': { at: T, by: 'O', keys: MKT } };
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 560 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
    pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 160)); });
    pg.on('pageerror', e => errors.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
    await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"i1",name:"Milk",cat:"fresh",qty:1,weight:"",checked:false,tags:[]}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O","P"], name:"Groceries", v:2, mv:2, looks:${JSON.stringify(LOOKS)} }));
      localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_fill_v141","1"); })()`);
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(3000);
    const shot = async n => { if (out) await pg.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }); };
    /* where the person is: the title, a way back, how far down, and the styles on screen (* = the lit one) */
    const at = () => pg.evaluate(() => { const v = e => e.getClientRects().length > 0; const tt = document.querySelector('#topfix .title');
      return { title: tt ? tt.textContent.trim() : '', back: !!document.querySelector('#lookBack'), y: Math.round(scrollY), left: sessionStorage.getItem('ml_backto'),
        chips: [...document.querySelectorAll('[data-style-use]')].filter(v).map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')),
        rows: [...document.querySelectorAll('.stylerow .stylename')].filter(v).map(b => b.firstChild.textContent.trim()) }; });
    const ls = k => pg.evaluate(k => localStorage.getItem(k), k);
    const tap = async s => { await pg.locator(s).filter({ visible: true }).first().click(); await pg.waitForTimeout(450); };
    /* a control that reloads the app: tapped where it is, then the new page is waited for by a mark the old one carries */
    const tapReload = async (sel, text) => { await pg.evaluate(() => { window.__old = 1; });
      const y = await pg.evaluate(({ sel, text }) => { const b = [...document.querySelectorAll(sel)].find(e => e.getClientRects().length && (!text || e.textContent.trim() === text)); const y = Math.round(scrollY); b.click(); return y; }, { sel, text });
      await pg.waitForFunction(() => !window.__old && document.querySelector('#topfix'), null, { timeout: 8000 }); await pg.waitForTimeout(2500); return y; };
    const home = async () => { await pg.evaluate(() => document.querySelector('#setNav,#setNavP,#setNavS').click()); await pg.waitForTimeout(500); };

    /* ── A. Look ── */
    await home(); await tap('.optsect[data-sect="Look"]');
    const a0 = await at(); await shot('look');
    ok('Look shows the ★ style first, the others in their order', JSON.stringify(a0.chips) === '["★ Market*","Paper","Airy","Dark"]', JSON.stringify(a0.chips));
    await pg.evaluate(() => scrollTo(0, 60)); await pg.waitForTimeout(150);
    const y1 = await tapReload('[data-style-use="a"]'); const a1 = await at(); await shot('look-after');
    ok('a style picked on Look: the person is still on Look, with its way back', a1.title === 'Look' && a1.back, JSON.stringify(a1));
    ok('…the style is worn, and lit', await ls('ml_linew') === 'bold' && a1.chips.includes('Airy*'), JSON.stringify(a1.chips));
    ok('…at the same place on the page', y1 === 60 && Math.abs(a1.y - y1) <= 2, `${y1} → ${a1.y}`);
    ok('…and nothing is left written down for later', a1.left === null, String(a1.left));
    await tapReload('[data-style-use="m"]'); const a2 = await at();
    ok('…again, back to the ★ style: still on Look', a2.title === 'Look' && a2.chips[0] === '★ Market*', JSON.stringify(a2));
    await tap('#lookBack'); const a3 = await at();
    ok('Back goes to the first screen', a3.title === 'Settings' && !a3.back, JSON.stringify(a3));

    /* ── B. Manage styles ── */
    await tap('.optsect[data-sect="Look"]'); await tap('#optStyles'); const b0 = await at(); await shot('styles');
    ok('Manage styles: the ★ style first in the buttons', JSON.stringify(b0.chips) === '["★ Market*","Paper","Airy","Dark"]', JSON.stringify(b0.chips));
    ok('…and first in the list under them', JSON.stringify(b0.rows) === '["★ Market","Paper","Airy","Dark"]', JSON.stringify(b0.rows));
    for (const [n, sel, text] of [['a style', '[data-style-use="d"]'], ['a ready look', '[data-preset]', 'Paper'], ['Factory default', '#optAppFactory']]) {
      await tapReload(sel, text); const b = await at(); ok(`${n} on Manage styles leaves the person there`, b.title === b0.title && b.back && b.rows.length === 4, JSON.stringify(b)); }
    await tap('#lookBack'); const b2 = await at();
    ok('…and its Back still goes to Look', b2.title === 'Look' && b2.back, JSON.stringify(b2));

    /* ── C. an update taken while Settings is open ── */
    const isIdx = u => u.pathname === '/index.html' && !u.search;
    const update = async () => { await ctx.route(isIdx, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<script src="/js/app.js?v=99.99"></script>' }));
      await pg.evaluate(() => { window.__old = 1; const real = Date.now; let hid = true; Object.defineProperty(document, 'hidden', { configurable: true, get: () => hid });
        document.dispatchEvent(new Event('visibilitychange')); Date.now = () => real() + 61000; hid = false; document.dispatchEvent(new Event('visibilitychange')); });
      await pg.waitForFunction(() => !window.__old && document.querySelector('#topfix'), null, { timeout: 8000 }); await pg.waitForTimeout(1500); await ctx.unroute(isIdx); };
    await home(); await tap('.optsect[data-sect="Shopping"]'); await tap('.optgo[data-optgo="Sort"]'); const c0 = await at();
    await update(); const c1 = await at();
    ok('an update taken on Shopping › Sort comes back to Sort', c0.title === c1.title && c1.title !== 'Settings' && c1.back, JSON.stringify([c0.title, c1.title]));
    await tap('#lookBack'); ok('…whose Back goes to Shopping', (await at()).title === 'Shopping', '');

    /* ── D. an ordinary start, and the ⋯ menu ── */
    await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); const d1 = await at();
    ok('the app opened again: Settings starts on its first screen', d1.title === 'Settings' && !d1.back, JSON.stringify(d1));
    await pg.evaluate(() => document.querySelector('[id^="cartNav"]').click()); await pg.waitForTimeout(700); await tap('#shopMenu');
    const m = await pg.evaluate(() => [...document.querySelectorAll('#shopMenuEl [data-style-use]')].map(b => b.textContent.trim()));
    ok('the ⋯ menu shows the ★ style first too', m[0] === '★ Market' && m.length === 4, JSON.stringify(m));
    await tapReload('#shopMenuEl [data-style-use="d"]'); const d2 = await pg.evaluate(() => ({ shop: !!document.getElementById('zoomer'), opt: !!document.querySelector('.optpage') }));
    ok('a style picked there stays in Shop', d2.shop && !d2.opt && await ls('ml_theme') === 'dark', JSON.stringify(d2));
    await home(); ok('…and Settings opened next starts on its first screen', (await at()).title === 'Settings', '');

    /* ── E. the ★ moves ── */
    const kept = () => pg.evaluate(() => JSON.parse(localStorage.getItem('ml_cache_v101')).looks['#styles'].list.map(s => s.id).join());
    ok('the order the lists share is as it was', await kept() === 'p,a,m,d', await kept());
    await tap('.optsect[data-sect="Look"]'); await tap('#optStyles'); await pg.evaluate(() => document.querySelector('[data-style-def="d"]').click()); await pg.waitForTimeout(2800);
    const e = await at();
    ok('another style made the default comes first, in the buttons and the list, still on Manage styles', e.title === b0.title && e.chips[0].startsWith('★ Dark') && e.rows.join() === '★ Dark,Paper,Airy,Market', JSON.stringify(e));
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
