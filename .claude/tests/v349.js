/* v3.49 — the household (December 2026), from the settings proposal they accepted: "Advanced look: keep the controls but make
   the page about 70% shorter. Pick the area at the top (Page · Bars · Headings · Tiles · Sheets), then show the same few rows.
   Merge 'Page slides in from' and 'Page change speed' into one Page change row; the direction stays automatic. Give all sheets
   one colour setting instead of five separate ones; existing choices carry over from Edit item's."

   WHAT THESE CHECKS HAVE TO PROVE:
   - the Advanced look page opens with an area picker (Page, Bars, Headings, Tiles, Sheets — Page first and chosen) and shows
     only that area's sections, open (no folds: a header tap writes nothing); every area is under 1,700px tall at 390px wide
     (all six sections open were about 4,500px);
   - a search still reaches every area, and hides the picker while it runs;
   - one "Page change" row (Instant…Slower) that is stored; no direction buttons; an old ml_transdir is ignored (source);
   - the Sheets area: "Every sheet" colours are Edit item's keys, and every sheet takes them — background, buttons and
     Transparency; the sheet picker now chooses only shape and layout; another sheet's old colour stays stored but unused;
   - the new words have their French; no console error.

   TEST-BUG NOTES CARRIED FORWARD: v2.00 the seed returns early once seeded; v2.10 seed ml_appmig163. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const BSTUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const seed = (extra) => `(() => {
  if(localStorage.getItem("t_seeded")) return; localStorage.setItem("t_seeded","1");
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{ id:'i1', name:'Milk', cat:'fresh', qty:1, weight:'', checked:false, tags:[] }], buyAgain:[], members:['O'], name:'Groceries', v:2, mv:2 }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_fill_v141","1"); localStorage.setItem("ml_installhint","1");
  ${extra || ''}
})()`;
const AREAS = { page:['Layout & motion', 'Colour'], bars:['Bars and overlays'], plus:['The + button'] /* v3.94 */, sheets:['Sliders'] };   // SUPERSEDED by v3.50: Sheets → Sliders (still protects the same area)

(async () => {
  const [port] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium' });
    let ctx = null, pg = null;
    const mk = async (extra) => { if(ctx) await ctx.close(); ctx = await browser.newContext({ viewport:{ width:390, height:844 } });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body:BSTUB }));
      pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if(m.type() !== 'error') return; const t = m.text(); if(/Failed to load resource|Content Security Policy/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(seed(extra)); await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await pg.waitForTimeout(2500); };
    const ls = k => pg.evaluate(k => localStorage.getItem(k), k);
    const look = async () => { await openSettings(pg, true); await pg.waitForTimeout(700);
      /* SUPERSEDED by v3.72: Advanced look is on Look's own page, one tap further */ if(!(await pg.locator('#optLook').isVisible())){ await pg.click('.optsect[data-sect="Look"]'); await pg.waitForTimeout(500); }
      await pg.click('#optLook'); await pg.waitForTimeout(600); };
    const area = async a => { await pg.click(`[data-lk-area="${a}"]`); await pg.waitForTimeout(400); };
    const shown = () => pg.evaluate(() => [...document.querySelectorAll('.optsect')].filter(e => e.getClientRects().length > 0).map(e => ({ n:e.dataset.sect, open:e.getAttribute('aria-expanded') === 'true',
      body:!!e.nextElementSibling && getComputedStyle(e.nextElementSibling).display !== 'none' })));
    const root = (v) => pg.evaluate(v => document.documentElement.style.getPropertyValue(v).trim(), v);

    /* 1. the area picker */
    await mk(`localStorage.setItem("ml_lk_card_bg","#123456"); localStorage.setItem("ml_transdir","left");`);
    await look();
    const pick = await pg.evaluate(() => [...document.querySelectorAll('[data-lk-area]')].map(b => ({ k:b.dataset.lkArea, t:b.textContent.trim(), on:b.classList.contains('on') })));
    ok('the Advanced look page opens with an area picker: Page, Bars, Headings, Tiles, Sheets — Page chosen', pick.map(p => p.t).join() === 'Page,Bars,+ button,Sliders' /* v3.50; SUPERSEDED by v3.75: Headings and Tiles are on Advanced tile look, from Shopping (v375.js) */ && pick[0].on && pick.filter(p => p.on).length === 1, JSON.stringify(pick));
    const per = {}, tall = {};
    for(const a of Object.keys(AREAS)){ await area(a); per[a] = await shown(); tall[a] = await pg.evaluate(() => document.documentElement.scrollHeight); }
    ok('each area shows exactly its own sections, open', Object.keys(AREAS).every(a => JSON.stringify(per[a].map(s => s.n)) === JSON.stringify(AREAS[a]) && per[a].every(s => s.open && s.body)), JSON.stringify(per));
    ok('…and every area is short (under 1,700px; all the sections open were about 4,500px)', Object.values(tall).every(h => h < 1700), JSON.stringify(tall));
    const coll0 = await ls('ml_optcoll');
    await pg.click('.optsect[data-sect="Sliders"]'); await pg.waitForTimeout(400);
    const after = await shown();
    ok('a header tap folds nothing and writes nothing', await ls('ml_optcoll') === coll0 && after.every(s => s.open && s.body), JSON.stringify({ coll0, now:await ls('ml_optcoll') }));

    /* 2. search reaches every area */
    await area('page');
    const srch = await pg.evaluate(() => ({ field:(() => { const e = document.querySelector('.optsearch'); return !!e && e.getClientRects().length > 0; })(), picker:(() => { const e = document.querySelector('.lkarea'); return !!e && e.getClientRects().length > 0; })() }));
    ok('the look page shows its picker and no search box (the search is on everyday Settings)', !srch.field && srch.picker, JSON.stringify(srch));
    await pg.click('#lookBack'); await pg.waitForTimeout(500); await pg.click('#lookBack'); await pg.waitForTimeout(500);   // v3.72: back to Look, then to the first screen, where the search is
    await pg.fill('#optSearch', 'roundness'); await pg.waitForTimeout(500);
    const found = await pg.evaluate(() => ({ names:[...document.querySelectorAll('.optsect')].filter(e => e.getClientRects().length > 0).map(e => e.dataset.sect), picker:(() => { const e = document.querySelector('.lkarea'); return !!e && e.getClientRects().length > 0; })() }));
    ok('a search reaches the areas not chosen ("roundness" finds Tiles and Sheets), with no picker in the results', found.names.includes('Tile colours and shape') && found.names.includes('Sliders') /* v3.50 */ && !found.picker, JSON.stringify(found));
    await pg.click('#optSearchClear'); await pg.waitForTimeout(400);

    /* 3. one Page change row */
    await pg.click('.optsect[data-sect="Look"]'); await pg.waitForTimeout(500); await pg.click('#optLook'); await pg.waitForTimeout(500); await area('page');
    const pc = await pg.evaluate(() => { const r = [...document.querySelectorAll('.optrow')].find(x => /^Page change/.test((x.querySelector('.optlabel') || {}).textContent || ''));
      return { row:!!r, spd:r ? [...r.querySelectorAll('[data-opt-transspd]')].map(b => b.dataset.optTransspd) : [], dirs:document.querySelectorAll('[data-opt-transdir]').length,
        old:[...document.querySelectorAll('.optlabel')].some(l => /Page slides in from|Page change speed/.test(l.textContent)) }; });
    ok('one "Page change" row with the five speeds; no direction buttons, no old rows', pc.row && pc.spd.join() === 'instant,fast,normal,slow,slower' && pc.dirs === 0 && !pc.old, JSON.stringify(pc));
    await pg.click('[data-opt-transspd="slow"]'); await pg.waitForTimeout(400);
    ok('…and a speed tapped is stored', await ls('ml_transspd') === 'slow', await ls('ml_transspd'));

    /* 4. one colour setting for every sheet */
    await area('sheets');
    const sh = await pg.evaluate(() => { const subs = [...document.querySelectorAll('.optgrpbody:not(.areaoff) .optsub')].map(s => s.textContent.trim());
      return { subs, edit:['bg', 'text'].every(p => !!document.querySelector(`[data-opt-lk-edit-${p}]`)), pills:['epilltext', 'epillbg', 'epillbrd'].every(p => !!document.querySelector(`[data-opt-${p}]`)),
        others:document.querySelectorAll('[data-opt-lk-smart-bg],[data-opt-lk-add-bg],[data-opt-lk-card-bg],[data-opt-lk-other-bg]').length }; });
    ok('the Sheets area: "Every sheet" and "Buttons and tiles" colours are Edit item\'s, no other sheet\'s colour rows; then "Shape and layout"', sh.subs.filter(x => x !== 'Tiles' /* v3.92: everyday Look's group, above them on the one page this suite draws */).slice(0, 3).join('|') === 'Every slider|Buttons and tiles|Shape and layout' /* v3.50 */ && sh.edit && sh.pills && sh.others === 0, JSON.stringify(sh));
    await pg.click('[data-opt-lk-edit-bg="green"]'); await pg.waitForTimeout(500);
    await pg.click('[data-opt-epillbg="yellow"]'); await pg.waitForTimeout(500);
    for(let i = 0; i < 4; i++){ await pg.click('[data-opt-num="lk_edit_alpha"][data-opt-delta="-1"]'); await pg.waitForTimeout(200); }
    const v = {}; for(const s of ['edit', 'smart', 'add', 'card', 'other']) v[s] = { bg:await root(`--lk-${s}-bg`), pbg:await root(`--lk-${s}-pbg`), a:await root(`--lk-${s}-alpha`), on:await pg.evaluate(s => document.documentElement.hasAttribute('data-lka-' + s), s) };
    ok('a colour set there is every sheet\'s: background and buttons', await ls('ml_lk_edit_bg') === 'green' && !!v.edit.bg && !!v.edit.pbg && ['smart', 'add', 'card', 'other'].every(s => v[s].bg === v.edit.bg && v[s].pbg === v.edit.pbg), JSON.stringify(v));
    ok('…and so is its Transparency', v.edit.on && !!v.edit.a && ['smart', 'add', 'card', 'other'].every(s => v[s].on && v[s].a === v.edit.a), JSON.stringify(v));
    ok('…another sheet\'s old colour stays stored, unused (My card shows Edit item\'s)', await ls('ml_lk_card_bg') === '#123456' && v.card.bg === v.edit.bg && !/123456/i.test(v.card.bg), JSON.stringify({ stored:await ls('ml_lk_card_bg'), card:v.card.bg }));
    await pg.click('[data-lk-sheet="smart"]'); await pg.waitForTimeout(500);
    const smart = await pg.evaluate(() => ({ rad:!!document.querySelector('[data-opt-num="lk_smart_rad"]'), edit:!!document.querySelector('[data-opt-lk-edit-bg]'), own:!!document.querySelector('[data-opt-lk-smart-bg]') }));
    ok('the sheet picker now chooses shape and layout only (Smart add: its Roundness; the colours stay every sheet\'s)', smart.rad && smart.edit && !smart.own, JSON.stringify(smart));

    /* 5. the source */
    const src = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8'), fr = fs.readFileSync(path.join(ROOT, 'js/i18n.js'), 'utf8');
    ok('an old page direction is ignored: the direction is automatic', /const transDir = "auto";/.test(src) && !/function setTransDir|data-opt-transdir/.test(src + fs.readFileSync(path.join(ROOT, 'js/lookpage.js'), 'utf8')), '');
    const words = ['Page', 'Bars', 'Headings', 'Tiles', 'Sliders', 'Page change', 'Every slider', /* v3.50 */ 'Shape and layout'];
    ok('the new words have their French', words.every(w => fr.includes(JSON.stringify(w) + ':')), words.filter(w => !fr.includes(JSON.stringify(w) + ':')).join());
  } catch (e) { errors.push('SUITE ' + (e && e.stack || e)); }
  finally { if(browser) await browser.close(); }
  ok('no console error', errors.length === 0, errors.slice(0, 4).join(' | '));
  let fail = 0; results.forEach(([n, c, x]) => { if(!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  → ' + x)); });
  console.log(fail ? `${fail} FAILED of ${results.length}` : `ALL ${results.length} PASSED`); process.exit(fail ? 1 : 0);
})();
