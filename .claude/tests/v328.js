/* v3.28 — five features in modules of their own (code only): the cards' screens (js/cardsui.js), reading a receipt
   (js/receiptui.js), Smart add (js/smart.js), three At home sheets (js/homesheets.js: spending, fridge, occasions) and the
   first-time questions (js/onboarding.js). Settings stays in js/app.js on purpose: it reaches ~300 app names.

   WHAT THESE CHECKS HAVE TO PROVE (cssdiff v3.27 → v3.28: 0 differences on 89 screens; the older suites of each feature —
   63 of them, run before shipping — prove the behaviour; names.js proves every A.x is offered):
   - each feature's key functions are defined in its module and nowhere in js/app.js;
   - no new module imports anything; the app imports each, versioned, and the worker precaches each;
   - each module's boot call comes before the look's and the rest of start-up;
   - on the phone, from the Shop ⋯ menu: the card sheet, What we spend and Occasions each open (the fridge asks for a photo first, so its sheet is proved by v294) (their
     markup now comes from the modules), with no console error. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const MODS = { cardsui: ['cardShowHTML', 'wireCards', 'cardEditHTML', 'renderCardEdit'], receiptui: ['rcptSheet', 'wireRcptSheet', 'renderRcpt', 'rcSave'],
  smart: ['smartSheet', 'wireSmartSheet', 'renderSmart'], homesheets: ['spendSheetHTML', 'wireSpend', 'fridgeSheet', 'wireFridge', 'occSheetHTML', 'wireOcc'],
  onboarding: ['onbCardHTML', 'onbGet', 'onbSet'] };
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'); const app = rd('js/app.js'), sw = rd('sw.js');
    const ver = (app.match(/APP_VERSION = "v([0-9.]+)"/) || [])[1];
    const def = (s, n) => (s.match(new RegExp(`^function ${n}\\(`, 'gm')) || []).length;
    const bad = [], imp = [], boots = [];
    for(const [m, fns] of Object.entries(MODS)){ const src = rd(`js/${m}.js`);
      fns.forEach(n => { if(def(src, n) !== 1 || def(app, n) !== 0) bad.push(`${m}.${n} (${def(app, n)}/${def(src, n)})`); });
      if(/^import\s*[{*"']/m.test(src) || !app.includes(`from "./${m}.js?v=${ver}"`) || !sw.includes(`"/js/${m}.js?v=${ver}"`)) imp.push(m);
      boots.push(app.indexOf(`${m}Boot(${m.toUpperCase()}_APP)`)); }
    ok('each feature\'s key functions are defined in its own module and nowhere in js/app.js', !bad.length, bad.join(', '));
    ok('no new module imports anything; the app imports each versioned and the worker precaches each', !imp.length, imp.join(', '));
    const lookAt = app.indexOf('lookBoot(LOOK_APP)');
    ok('each module starts (its boot) before the look and the rest of start-up', boots.every(b => b > 0 && b < lookAt), JSON.stringify(boots.concat(lookAt)));

    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
    pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource/i.test(t)) return; errors.push(t.slice(0, 160)); });
    pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
    await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"1",name:"Milk",cat:"dairy",qty:1,weight:"",checked:false,tags:[]}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2 }));
      localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
      localStorage.setItem("ml_cards", JSON.stringify([{id:"c1",name:"Flybuys",chain:"coles",num:"6008123412341234",photo:""}])); })()`);
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500);
    const openFrom = async (btn, home) => { await pg.click('#shopMenu'); await pg.waitForTimeout(400); if (home) { await pg.click('#smHome'); await pg.waitForTimeout(300); }
      await pg.click(btn); await pg.waitForTimeout(700); };
    const close = async () => { await pg.keyboard.press('Escape'); await pg.waitForTimeout(300); await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1200); };
    await pg.click('#tcCard'); await pg.waitForTimeout(700); /* SUPERSEDED by v3.89: the card icon in the top bar */ ok('the card button opens the card sheet (js/cardsui.js)', !!(await pg.$('#cardSheet')), ''); if (out) await pg.screenshot({ path: out }); await close();
    await openFrom('#smSpend', true); ok('What we spend opens (js/homesheets.js)', !!(await pg.$('#spendSheet')), ''); await close();
    await openFrom('#smOcc', true); ok('Occasions opens (js/homesheets.js)', !!(await pg.$('#occSheet')), '');
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
