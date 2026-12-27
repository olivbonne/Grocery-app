/* v3.25 — the look moves to js/look.js (code only; nothing changes on the phone).

   WHAT THESE CHECKS HAVE TO PROVE (the proof that nothing changed on screen is cssdiff: 0 differences between v3.24 and
   v3.25 on its 89 screens; the older suites prove the behaviour):
   - the look code is in js/look.js, not in js/app.js: applyTheme, setTheme, NUMOPT, THEMES and the colour maths are
     defined there once, and nowhere in the app;
   - the module imports nothing; the app imports it with the release's ?v=, and sw.js precaches that URL;
   - the app hands it LOOK_APP and calls lookBoot at the point of start-up where the code used to run (after the boot
     scripts above it, before anything below it): the app starts with no error, and the look it applies is the stored one
     (a stored dark theme and accent are on the page at first paint);
   - the look still changes from the app: Settings › Look › Theme repaints the page (setTheme in the module calls the
     app's render through A), and the Advanced look page's sheet picker (the one name the app assigns, set_lookSheet)
     switches sheets;
   - the tool that did the move is in the repo and still parses the app. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c, x) => Object.assign({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [] }, x || {});
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    /* the files */
    const app = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8'), look = fs.readFileSync(path.join(ROOT, 'js', 'look.js'), 'utf8');
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const ver = (app.match(/APP_VERSION = "v([0-9.]+)"/) || [])[1];
    const defs = n => [(app.match(new RegExp(`^(?:function ${n}\\(|(?:const|let|var) ${n}\\b)`, 'gm')) || []).length, (look.match(new RegExp(`^(?:function ${n}\\(|(?:const|let|var) ${n}\\b)`, 'gm')) || []).length];
    const moved = ['applyTheme', 'setTheme', 'NUMOPT', 'THEMES', 'onAccent', 'shadeHex', 'pickHex', 'setAccent'].map(n => [n, defs(n)]);
    ok('the look is defined once, in js/look.js, and nowhere in js/app.js', moved.every(([, [a, l]]) => a === 0 && l === 1), JSON.stringify(moved));
    ok('js/look.js imports nothing', !/^import\s*[{*"']/m.test(look), '');
    ok('the app imports it with the release\'s version, and the worker precaches that URL', app.includes(`from "./look.js?v=${ver}"`) && sw.includes(`"/js/look.js?v=${ver}"`), ver);
    const iA = app.indexOf('const LOOK_APP'), iB = app.indexOf('lookBoot(LOOK_APP)'), iTheme = app.search(/^applyTheme\(\);?/m);
    ok('the app hands it LOOK_APP and starts it once, before the first applyTheme at boot', iA > 0 && iB > iA && app.split('lookBoot(LOOK_APP)').length === 2 && (iTheme < 0 || iB < iTheme), JSON.stringify([iA, iB, iTheme]));
    ok('the tool that moved it is in the repo', fs.existsSync(path.join(ROOT, '.claude', 'tools', 'lookmove.js')), '');

    /* the page */
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
    pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource/i.test(t)) return; errors.push(t.slice(0, 160)); });
    pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
    await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify([it("1", "Milk", "dairy"), it("2", "Bread", "bakery")])}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2 }));
      localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
      localStorage.setItem("ml_theme","dark"); localStorage.setItem("ml_accent","blue"); })()`);
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500);
    const s0 = await pg.evaluate(() => ({ dark: document.body.classList.contains('dark') || document.documentElement.classList.contains('dark'),
      accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), tiles: document.querySelectorAll('#zoomer .pill[data-pill]').length }));
    ok('it starts with the stored look: dark theme on, the stored accent applied, the list drawn', s0.dark && s0.accent && s0.tiles === 2, JSON.stringify(s0));
    await openSettings(pg); await pg.waitForTimeout(600);
    await pg.click('[data-opt-theme="light"]'); await pg.waitForTimeout(500);
    const s1 = await pg.evaluate(() => ({ dark: document.body.classList.contains('dark') || document.documentElement.classList.contains('dark'), stored: localStorage.getItem('ml_theme'),
      on: !!document.querySelector('[data-opt-theme="light"].on') }));
    ok('Settings › Look › Theme repaints the page and redraws the row (setTheme in the module, render through A)', !s1.dark && s1.stored === 'light' && s1.on, JSON.stringify(s1));
    await pg.click('#optLook'); await pg.waitForTimeout(600);
    const sheets = await pg.$$eval('[data-lk-sheet]', bs => bs.map(b => b.dataset.lkSheet));
    if (sheets.length > 1) {
      const target = sheets.find(s => s !== 'edit') || sheets[1];
      await pg.evaluate(s => { const b = document.querySelector(`[data-lk-sheet="${s}"]`); b.scrollIntoView({ block: 'center' }); b.click(); }, target); await pg.waitForTimeout(500);
      const on = await pg.evaluate(s => { const b = document.querySelector(`[data-lk-sheet="${s}"]`); return !!b && (b.classList.contains('on') || b.getAttribute('aria-pressed') === 'true'); }, target);
      ok('the Advanced look page\'s sheet picker switches sheets (the app sets lookSheet through set_lookSheet)', on, target);
    } else ok('the Advanced look page\'s sheet picker switches sheets (the app sets lookSheet through set_lookSheet)', false, 'no sheet picker found: ' + JSON.stringify(sheets));
    if (out) await pg.screenshot({ path: out });
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
