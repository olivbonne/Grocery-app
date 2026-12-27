/* v3.27 — Plan & recipes lives in js/plan.js (code only); the name and start-up checks are in CI.

   WHAT THESE CHECKS HAVE TO PROVE (cssdiff v3.26 → v3.27: 0 differences on 89 screens; the older Plan suites — v182 onwards
   — prove the sheets still behave):
   - the Plan functions (planAddSheet, planPickSheet, planWeekSheet, writePlan, planIngNorm…) are defined in js/plan.js and
     nowhere in js/app.js, while the page-level drawing (renderPlanTab, wirePlanTab) stays in app.js;
   - plan.js imports nothing; the app imports it with the release's ?v= and the worker precaches it; planBoot runs right
     after the imports, before any other start-up code;
   - the gather and move tools are in the repo; names.js and perf.js exist and the budget file is there;
   - on the phone: the Plan tab draws its days, and a day's ⋯ opens the Plan menu sheet (a plan.js function, through
     PLAN_APP), with no console error. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
    const app = rd('js/app.js'), plan = rd('js/plan.js'), sw = rd('sw.js');
    const ver = (app.match(/APP_VERSION = "v([0-9.]+)"/) || [])[1];
    const def = (s, n) => (s.match(new RegExp(`^function ${n}\\(`, 'gm')) || []).length;
    const moved = ['planAddSheet', 'planPickSheet', 'planWeekSheet', 'writePlan', 'planIngNorm', 'recipeScale', 'takeSharedRecipe'];
    ok('the Plan functions are defined once, in js/plan.js, and not in js/app.js', moved.every(n => def(plan, n) === 1 && def(app, n) === 0), JSON.stringify(moved.map(n => [n, def(app, n), def(plan, n)])));
    /* SUPERSEDED by v3.30: renderPlanPage and wirePlanPage were the old Plan page, which nothing opened any more — v3.30
       deleted them with the other unused functions. What this still protects: the Plan TAB's drawing stays in js/app.js. */
    ok('the page-level drawing stays in js/app.js (renderPlanTab, wirePlanTab)', ['renderPlanTab', 'wirePlanTab'].every(n => def(app, n) === 1 && def(plan, n) === 0), '');
    /* SUPERSEDED by v3.79: plan.js reads two modules of pure words (amounts.js, stepamts.js), which take nothing from the app. Still protects: it imports nothing
       else, so it can't run before the app has booted it, and each module it needs is versioned and precached. */
    const imps = src => [...src.matchAll(/^import\s[^;]*?from\s+"\.\/([\w-]+\.js)\?v=([\d.]+)"/gm)].map(m => [m[1], m[2]]), words = ['amounts.js', 'stepamts.js'], word = f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
    ok('plan.js imports only the two word modules, and they nothing of the app', imps(plan).length === (plan.match(/^import\s*[{*"']/gm) || []).length && imps(plan).every(([f, v]) => words.includes(f) && v === ver) && words.every(f => imps(word(f)).every(([g]) => words.includes(g)) && !/\b(document|window|localStorage)\b/.test(word(f).replace(/\/\*[\s\S]*?\*\//g, '')) && sw.includes(`"/js/${f}?v=${ver}"`)), JSON.stringify(imps(plan)));
    ok('the app imports it versioned and the worker precaches it', app.includes(`from "./plan.js?v=${ver}"`) && sw.includes(`"/js/plan.js?v=${ver}"`), ver);
    const lastImp = app.lastIndexOf('\nimport '), boot = app.indexOf('planBoot(PLAN_APP)'), firstOther = app.indexOf('lookBoot(LOOK_APP)');
    ok('planBoot runs right after the imports, before the look and every other start-up statement', boot > lastImp && boot < firstOther && app.split('planBoot(PLAN_APP)').length === 2, JSON.stringify([lastImp, boot, firstOther]));
    ok('the tools and checks are in the repo (gather.js, lookmove.js, names.js, perf.js and its budget)',
      ['.claude/tools/gather.js', '.claude/tools/lookmove.js', '.claude/tests/names.js', '.claude/tests/perf.js', '.claude/tests/perf-budget.json'].every(f => fs.existsSync(path.join(ROOT, f))), '');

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
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"1",name:"Milk",cat:"dairy",qty:1,weight:"",checked:false,tags:[]}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", plan:{days:{},recipes:[],saved:[]}, v:2, mv:2 }));
      localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); })()`);
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500);
    await pg.locator('#bottomnav .navbtn').nth(0).click(); await pg.waitForTimeout(900); await require('./_recipe-form.js').week(pg);
    const days = await pg.evaluate(() => document.querySelectorAll('.planday').length);
    ok('the Plan tab draws its days', days >= 7, String(days));
    await pg.locator('.planday').nth(2).locator('[data-pd]').click(); await pg.waitForTimeout(700); /* SUPERSEDED by v3.64: Add recipe has no Recipe | Just a food switch; Just a food is beside Add recipe in Recipes */
    /* SUPERSEDED by v3.54: a day's + opens the add sheet straight away (#paSheet), with Recipe / Just a food at its top
       (#pmRecipe, #pmFood) — the two-button Plan menu sheet is gone. Still protected: a plan.js sheet opens from the Plan
       tab through PLAN_APP, with no console error. */
    const menu = await pg.evaluate(() => { const s = document.querySelector('.prview'); return s ? { open: true, food: !!s.querySelector('#prFood'), recipe: !!document.querySelector('#planAddFab') /* SUPERSEDED by v3.94 (O's ask): the round + adds a recipe, in place of the button beside Search */ } : { open: false }; });
    await require('./_recipe-form.js').add(pg); await pg.waitForTimeout(700);
    menu.sheet = await pg.evaluate(() => !!document.querySelector('#paSheet [data-pimp="social"]'));   // the add sheet, drawn by plan.js
    ok('a day\'s ⋯ opens the add sheet (drawn by plan.js through PLAN_APP)', menu.open && menu.food && menu.recipe && menu.sheet, JSON.stringify(menu));
    if (out) await pg.screenshot({ path: out });
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
