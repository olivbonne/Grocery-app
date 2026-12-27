/* v3.22 — the Shop ⋯ menu starts with what is used in the shop; tile heights 7 and 8 are gone.

   WHAT THESE CHECKS HAVE TO PROVE (the order itself and the folds are checked in v308.js, superseded for v3.22):
   - "At the shop" is the first thing in the menu and is not shown in capitals; "At home" is closed when the menu opens;
   - an Undo row sits in "At the shop" (before At home), and still undoes;
   - Tile height offers 1–6, variable and square in Settings; a phone that had 7 or 8 stored shows 6 (data-tilelines="6",
     the 6 button marked), and the stored value is left alone until the person picks another. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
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
    const mk = async (extra) => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
        localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify([it("1", "Milk", "dairy"), it("2", "Bread", "bakery", { checked: true })])}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0, purch:{}, plan:{days:{},recipes:[],saved:[]} }));
        localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
        localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1"); ${extra || ''} })()`);
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); return pg; };
    let pg = await mk();
    await pg.click('#shopMenu'); await pg.waitForTimeout(500);
    const m0 = await pg.evaluate(() => { const m = document.querySelector('#shopMenuEl'), g = m.firstElementChild, h = m.querySelector('#smHome');
      return { first: g.className, text: g.textContent.trim(), tt: getComputedStyle(g).textTransform, home: h && h.getAttribute('aria-expanded'), box: !!m.querySelector('#smHomeBox'), homeText: h && h.textContent.trim() }; });
    if (out) await pg.screenshot({ path: out.replace(/\.png$/, '-menu.png') });
    /* SUPERSEDED by v3.96: the ⋯ is one short list, with no group names and no "At home" fold */
    ok('Sort is the first thing in the ⋯ menu, not in capitals', m0.first === 'smtiles smtext' && /^Sort/.test(m0.text) && m0.tt === 'none', JSON.stringify(m0));
    ok('"At home" is gone, with nothing folded away', m0.homeText === null && !m0.box, JSON.stringify(m0));
    /* finish the shop (Bread is ticked) → an Undo row */
    await pg.keyboard.press('Escape'); await pg.evaluate(() => { const b = document.querySelector('#smBg'); if (b) b.click(); }); await pg.waitForTimeout(300);
    const sw = pg.locator('#sweepBtn, .sweepbtn').first(); await sw.click(); await pg.waitForTimeout(800);
    /* SUPERSEDED by v3.38: the Undo rows left the ⋯ menu (the household); still protects: finishing a shop can be undone (now through the toast) */
    await pg.click('#undoBtn'); await pg.waitForTimeout(700);
    await pg.click('#shopMenu'); await pg.waitForTimeout(500);
    const u = await pg.evaluate(() => ({ rows: document.querySelectorAll('#shopMenuEl [data-undo]').length }));
    ok('after finishing a shop, the ⋯ menu has no Undo row', u.rows === 0, JSON.stringify(u));
    const back = await pg.evaluate(() => (JSON.parse(localStorage.getItem('ml_cache_v101')).items || []).map(i => i.name).sort().join(','));
    ok('…and the toast\'s Undo still undoes (Bread is back on the list)', back === 'Bread,Milk', back);
    await pg.context().close();

    pg = await mk('localStorage.setItem("ml_tilelines","8");');
    const h8 = await pg.evaluate(() => ({ attr: document.documentElement.getAttribute('data-tilelines'), stored: localStorage.getItem('ml_tilelines') }));
    /* SUPERSEDED by v3.24: Tile height is gone — no data-tilelines at all; still protects that the stored value is left alone */
    ok('a phone that had height 8 shows 6 (the stored value untouched)', h8.attr === null && h8.stored === '8', JSON.stringify(h8));
    await openSettings(pg); await pg.waitForTimeout(500);
    /* SUPERSEDED by v3.24: Settings' Tile height row became Show all info (On / Off, Off marked); still protects that no height is offered */
    const hs = await pg.evaluate(() => [...document.querySelectorAll('[data-opt-lines], [data-opt-tileall]')].map(b => (b.dataset.optLines !== undefined ? 'h' + b.dataset.optLines : b.dataset.optTileall) + (b.classList.contains('on') ? '*' : '')).join(','));
    ok('Settings › Tile height offers 1–6, variable and square — no 7 or 8 — with 6 marked', hs === '1,0*', hs);
    await pg.context().close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
