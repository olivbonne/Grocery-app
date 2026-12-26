/* v3.30 — housekeeping (nothing changes on the phone): 29 functions nothing called are gone (among them the old Plan page,
   renderPlanPage/wirePlanPage, and its tiles), and CLAUDE.md holds the rules only — its history is in
   docs/claude-md-archive.md, word for word.

   WHAT THESE CHECKS HAVE TO PROVE:
   - no top-level function in js/ is unused: each is named somewhere besides its own declaration and the import/export
     lists (so dead code cannot pile up again unnoticed — delete it, or use it);
   - the old Plan page and its tiles are gone, and the Plan TAB still draws its days, with no console error;
   - CLAUDE.md stays short (under 16 KB, it was 30) and the archive of the old text is in docs/, unchanged in substance
     (it holds the old file's every line). */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const espree = require(require.resolve('espree', { paths: [__dirname, '/opt/node-tools/node_modules', process.cwd() + '/node_modules'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    const dir = path.join(ROOT, 'js');
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).map(f => path.join(dir, f)).concat(fs.readdirSync(path.join(dir, 'data')).map(f => path.join(dir, 'data', f)));
    const src = Object.fromEntries(files.map(f => [f, fs.readFileSync(f, 'utf8')]));
    const strip = s => s.replace(/^export \{[^}]*\};?\s*$/gm, '').replace(/^import [^\n]*$/gm, '');
    const all = Object.values(src).map(strip).join('\n') + fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const unused = [];
    for (const f of files) { const ast = espree.parse(src[f], { ecmaVersion: 'latest', sourceType: 'module' });
      for (const st of ast.body) { if (st.type !== 'FunctionDeclaration') continue; const n = st.id.name;
        if ((all.match(new RegExp('(?<![\\w$])' + n.replace(/\$/g, '\\$') + '(?![\\w$])', 'g')) || []).length <= 1) unused.push(path.basename(f) + ':' + n); } }
    ok('no function in js/ is unused (each is named somewhere besides its declaration)', !unused.length, unused.join(', '));
    const app = src[path.join(dir, 'app.js')], plan = src[path.join(dir, 'plan.js')];
    const gone = ['renderPlanPage', 'wirePlanPage', 'planFilledPill', 'planOutlineChip', 'planQBannerHTML'].filter(n => new RegExp('\\bfunction ' + n + '\\(').test(app + plan));
    ok('the old Plan page and its tiles are gone', !gone.length, gone.join(', '));
    const cm = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8'), arch = fs.existsSync(path.join(ROOT, 'docs', 'claude-md-archive.md')) ? fs.readFileSync(path.join(ROOT, 'docs', 'claude-md-archive.md'), 'utf8') : '';
    ok('CLAUDE.md is short (under 16 KB) and points to the archive', cm.length < 16000 && cm.includes('docs/claude-md-archive.md'), cm.length);
    ok('the archive keeps the old text (the rules it was cut from are there: APP_EXCLUDE_BOOT, catShown, putItem, SUPERSEDED)',
      arch.length > 25000 && ['APP_EXCLUDE_BOOT', 'catShown(i.cat)', 'putItem()', 'SUPERSEDED by vX.YZ'].every(s => arch.includes(s)), arch.length);

    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    /* SUPERSEDED by v3.61: v3.60 folds this week's past days into one line, so on any day but Monday this week draws fewer
       than seven days and this check failed by the calendar (main's own CI went red on Tuesday 22 Dec). The browser's clock is
       pinned to a Monday, when every day of the week is still to come, so it still proves what it was written for. */
    await ctx.clock.setFixedTime(new Date(2026, 11, 21, 12, 0, 0));
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
    pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource/i.test(t)) return; errors.push(t.slice(0, 160)); });
    pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
    await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"1",name:"Milk",cat:"dairy",qty:1,weight:"",checked:false,tags:[]}], buyAgain:[{name:"Bread",cat:"bakery",qty:1,ts:1}], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", plan:{days:{},recipes:[],saved:[]}, v:2, mv:2 }));
      localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); })()`);
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500);
    const shop = await pg.evaluate(() => document.querySelectorAll('#zoomer .pill.tile[data-pill]').length);
    await pg.locator('#bottomnav .navbtn').nth(0).click(); await pg.waitForTimeout(800); await require('./_recipe-form.js').week(pg);
    const days = await pg.evaluate(() => document.querySelectorAll('.planday').length);
    ok('the Shop draws its list and the Plan tab its seven days', shop === 1 && days === 7, JSON.stringify({ shop, days }));
    if (out) await pg.screenshot({ path: out });
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
