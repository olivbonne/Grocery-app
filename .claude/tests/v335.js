/* v3.35 — Settings › Look, tidied (the household, December 2026: "remove Tiles across and Preview from Settings, bring Group by
   category below Quick look").

   WHAT THESE CHECKS HAVE TO PROVE:
   - Settings › Look has no Tiles across row and no Preview: the five Quick look pictures say and set it;
   - Group by category is the row right after Quick look and its hint; with it on, Group by subcategory follows it;
   - it still works: tapping Off makes the Shop one list, and the Quick look pictures lose their headings;
   - no console error. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: what the ⋯ held is reached where it is now
const path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c) => ({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [] });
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
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify([it('1', 'Bananas', 'fruit'), it('2', 'Milk', 'fresh')])}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2 }));
      localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
      localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_displays", JSON.stringify({shop:"large"})); localStorage.setItem("ml_caton","1"); })()`);
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1400);
    await openSettings(pg, true); await pg.waitForTimeout(800);
    const s = await pg.evaluate(() => { const labels = [...document.querySelectorAll('.optpage .optlabel')].map(l => l.textContent.trim());
      const ql = labels.findIndex(l => l.startsWith('Items on Shop')); /* v3.92: named after its page, with the recipes' row under it */ /* SUPERSEDED by v3.48: Quick look is called Tiles, as in the ⋯ menu */ return { labels: labels.slice(Math.max(0, ql), ql + 8), tiles: labels.includes('Tiles across'), preview: labels.includes('Preview') || !!document.querySelector('.optpage .tlprev'), cols: !!document.querySelector('.optpage [data-opt-cols]') }; });
    ok('Settings › Look has no Tiles across row and no Preview', !s.tiles && !s.preview && !s.cols, JSON.stringify(s));
    ok('Group by category is the row right after Quick look; with it on, Group by subcategory follows', /* SUPERSEDED by v3.92: the tiles are in Look; still protects the same */ /* SUPERSEDED by v4.11: the Regulars' two rows come first */ s.labels[0].startsWith('Items on Shop') && s.labels[1].startsWith('Recipes on Plan') && s.labels.indexOf('Group by category') > 1 && s.labels.indexOf('Group by subcategory') === s.labels.indexOf('Group by category') + 1, JSON.stringify(s.labels));
    if (out) { await pg.evaluate(() => document.querySelector('[data-opt-qlook]').scrollIntoView({ block: 'start' })); await pg.evaluate(() => window.scrollBy(0, -120)); await pg.screenshot({ path: out }); }
    await pg.click('[data-opt-caton="0"]'); await pg.waitForTimeout(500);
    const off = await pg.evaluate(() => ({ caton: localStorage.getItem('ml_caton'), heads: [...document.querySelectorAll('[data-opt-qlook] svg.lookpic [fill="var(--lkh)"]')].length }));
    ok('it still works: Off makes the Shop one list, and the Quick look pictures lose their headings', off.caton === '0' && off.heads === 0, JSON.stringify(off));
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
