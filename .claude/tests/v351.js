/* v3.51 — the household (December 2026), items 4–8 of the remaining list: "Do 4 to 8".

   WHAT THESE CHECKS HAVE TO PROVE:
   - untouched, Edit item uses Variable rows (the household's v3.36 design): the layout attribute is "v", no More row, the
     arrow at the end of the flags, Where to buy on the line;
   - Advanced look › Sliders › Rows starts with Classic ("d") instead of Default, Variable is lit; Classic brings back the
     old layout (no attribute, More is a row, no arrow) and is stored;
   - Settings › Look has ONE Icons row — Items, Categories, Style — with the same buttons, inside the screen, and the old
     three labels are gone; a tap still switches;
   - Advanced look names rows alike: the bars' rows say Background (three, none says Colour), Page says Text;
   - the + sheet: changing the amount redraws only that item's tile (every other tile is the same node), changing its
     category redraws the list; the tile still glows;
   - the new words have their French; no console error.

   TEST-BUG NOTES CARRIED FORWARD: v2.00 the seed returns early once seeded; v2.10 seed ml_appmig163; v3.49 a suite touching
   a look control taps [data-lk-area=…] first. */
/* v3.89: the + is a round button beside the bar now (v389b.js). SUPERSEDED by v3.89 only as the default: the wide button over the list is still a choice
   (ml_addpos), so it is chosen here and every check of it below still counts. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c, x) => Object.assign({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [] }, x || {});
const C13 = [["fruit", "Fruit", "#C98A06"], ["vegetable", "Vegetables", "#3E7C3A"], ["dairy", "Dairy, eggs & fridge", "#2E5FA3"], ["others", "Others", "#8A8178"]].map(([id, label, color]) => ({ id, label, color, emoji: "", subs: [] }));
const ITEMS = [it('1', 'Apple', 'fruit'), it('d1', 'Yogurt', 'dairy'), it('o1', 'Beef', 'others'), it('2', 'Banana', 'fruit'), it('3', 'Berries', 'fruit')];
for (let k = 0; k < 9; k++) ITEMS.push(it('x' + k, 'Item ' + k, 'fruit'));
ITEMS.push(it('4', 'wombok', 'vegetable', { qty: 6, weight: '900g', note: 'Organic, white, Cabbage' }));
async function page(browser, port, rows, errors, extra) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });   // a context each: the layout is stored
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
  const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
  pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource/i.test(t)) return; errors.push(t.slice(0, 160)); });
  pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
  await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
    localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(ITEMS)}, buyAgain:[{name:"lemon",cat:"fruit",qty:1,ts:1},{name:"lime",cat:"fruit",qty:1,ts:1}], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", categories:${JSON.stringify(C13)}, v:2, mv:2 }));
    localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_addpos","center"); localStorage.setItem("ml_me","O"); if(localStorage.getItem("ml_optcoll")===null) localStorage.setItem("ml_optcoll","[]");
    localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
    localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_displays", JSON.stringify({shop:"large"})); localStorage.setItem("ml_caton","0");
    ${Object.entries(extra || {}).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join('')}
    ${rows ? `localStorage.setItem("ml_lk_edit_rows","${rows}"); localStorage.setItem("ml_lk_edit_names","0");` : ''} })()`);
  await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1400);
  return pg; }
async function openEdit(pg) {
  const t = pg.locator('#zoomer .pill.tile[data-pill="4"]'); await t.scrollIntoViewIfNeeded(); const bx = await t.boundingBox();
  await pg.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await pg.mouse.down(); await pg.waitForTimeout(700); await pg.mouse.up(); await pg.waitForTimeout(900); }
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    /* 1. untouched: Variable rows */
    let pg = await page(browser, port, '', errors);
    const attr = await pg.evaluate(() => document.documentElement.getAttribute('data-lk-edit-rows'));
    await openEdit(pg);
    const e1 = await pg.evaluate(() => ({ more: !!document.querySelector('#sheet .edcell[data-row="more"]'), arrow: !!document.querySelector('#sheet .edarrow'), where: !!document.querySelector('#sheet .edrows .edcell[data-row="where"]'), disp: getComputedStyle(document.querySelector('#sheet .edrows')).display }));
    ok('untouched, Edit item uses Variable rows: no More row, the arrow, Where to buy on the line', attr === 'v' && !e1.more && e1.arrow && e1.where && e1.disp === 'flex', JSON.stringify({ attr, e1 }));
    if (out) await pg.screenshot({ path: out.replace(/\.png$/, '-edit.png') });
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1400);   /* Escape does not close Edit item */

    /* 2. Settings › Look: one Icons row */
    await openSettings(pg, true); await pg.waitForTimeout(800);
    const iconsRow = () => pg.evaluate(() => { const r = [...document.querySelectorAll('.optrow')].find(x => /^Icons\s*i?$/.test(((x.querySelector('.optlabel') || {}).textContent || '').trim()));
      const labels = [...document.querySelectorAll('.optlabel')].map(l => l.textContent.trim());
      if (!r) return { found: false, old: labels.filter(l => /^(Item icons|Category icons|Icon style)$/.test(l)) };
      if (!r.getClientRects().length) { const h = r.closest('.optgrpbody') && r.closest('.optgrpbody').previousElementSibling; if (h) h.click(); }
      return { found: true, caps: [...r.querySelectorAll('.numcell > span')].map(s => s.textContent.trim()), it: r.querySelectorAll('[data-opt-itememoji]').length, ca: r.querySelectorAll('[data-opt-catemoji]').length,
        st: r.querySelectorAll('[data-opt-iconstyle]').length, old: labels.filter(l => /^(Item icons|Category icons|Icon style)$/.test(l)) }; });
    const ic = await iconsRow(); await pg.waitForTimeout(400);
    ok('Settings › Look has one Icons row: Items, Categories, Style, with their two buttons each; the three old rows are gone', ic.found && JSON.stringify(ic.caps) === '["Items","Categories","Style"]' && ic.it === 2 && ic.ca === 2 && ic.st === 2 && ic.old.length === 0, JSON.stringify(ic));
    const fit = await pg.evaluate(() => { const r = [...document.querySelectorAll('.optrow')].find(x => /^Icons\s*i?$/.test(((x.querySelector('.optlabel') || {}).textContent || '').trim())); if (!r || !r.getClientRects().length) return null;
      return { right: Math.max(...[...r.querySelectorAll('button')].map(b => b.getBoundingClientRect().right)), page: document.documentElement.scrollWidth }; });
    ok('…its buttons sit inside the screen', fit && fit.right <= 390 && fit.page <= 390, JSON.stringify(fit));
    if (out) { await pg.evaluate(() => { const r = [...document.querySelectorAll('.optrow')].find(x => /^Icons\s*i?$/.test(((x.querySelector('.optlabel') || {}).textContent || '').trim())); if (r) r.scrollIntoView({ block: 'center' }); }); await pg.screenshot({ path: out.replace(/\.png$/, '-icons.png') }); }
    await pg.click('[data-opt-itememoji="0"]'); await pg.waitForTimeout(400);
    const off = await pg.evaluate(() => document.querySelector('[data-opt-itememoji="0"]').classList.contains('on') && document.querySelectorAll('#app .optrow').length > 0);
    await pg.click('[data-opt-itememoji="1"]'); await pg.waitForTimeout(400);
    const on = await pg.evaluate(() => document.querySelector('[data-opt-itememoji="1"]').classList.contains('on'));
    ok('…and a tap still switches (Items Off, then On)', off && on, JSON.stringify({ off, on }));

    /* 3. Advanced look: the same row names */
    await pg.click('#optLook'); await pg.waitForTimeout(700);
    const labs = () => pg.evaluate(() => [...document.querySelectorAll('.optlabel')].filter(e => e.getClientRects().length > 0).map(l => l.textContent.trim()));
    const pl = await labs();
    ok('Advanced look › Page calls the text colour "Text"', pl.includes('Text') && !pl.includes('Text colour'), JSON.stringify(pl));
    await pg.click('[data-lk-area="bars"]'); await pg.waitForTimeout(500);
    const bl = await labs();
    await pg.click('[data-lk-area="plus"]'); await pg.waitForTimeout(500); bl.push(...await labs());   /* SUPERSEDED by v3.94: the wide + button's colour is on its own page, + button */
    ok('Advanced look › Bars: the three bars\' colour rows say Background, none says Colour', bl.filter(l => l === 'Background').length === 3 && !bl.includes('Colour'), JSON.stringify(bl));

    /* 4. Sliders › Rows: Variable first and lit */
    await pg.click('[data-lk-area="sheets"]'); await pg.waitForTimeout(500);
    const rows = () => pg.evaluate(() => { const b = [...document.querySelectorAll('[data-lk-rows^="edit|"]')]; return { v: b.map(x => x.dataset.lkRows.split('|')[1]), lit: b.filter(x => x.classList.contains('on')).map(x => x.dataset.lkRows.split('|')[1]), first: b[0] ? b[0].textContent.trim() : '' }; });
    const r1 = await rows();
    /* SUPERSEDED by v3.74 (the household: "remove classic and default because it does nothing"): Variable is the first button, lit untouched; a phone or a style that kept "d" shows Variable. */
    ok('Sliders › Rows starts with Variable, lit untouched, and has no Classic', JSON.stringify(r1.v) === '["v","1","2","3","4","5"]' && r1.lit.join() === 'v', JSON.stringify(r1));
    await pg.evaluate(() => localStorage.setItem('ml_lk_edit_rows', 'd')); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1400);
    const st2 = await pg.evaluate(() => document.documentElement.getAttribute('data-lk-edit-rows')); await pg.evaluate(() => localStorage.setItem('ml_lk_edit_rows', '1'));
    ok('…a phone that kept Classic shows Variable', st2 === 'v', String(st2));
    await pg.evaluate(() => sessionStorage.clear());   /* Settings would reopen where it was */
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1400);
    await pg.evaluate(() => { const b = document.querySelector('[id^="cartNav"]'); if (b) b.click(); }); await pg.waitForTimeout(900);   /* the reload reopens Settings */
    await openEdit(pg);
    const e2 = await pg.evaluate(() => ({ more: !!document.querySelector('#sheet .edcell[data-row="more"] #edMore'), arrow: !!document.querySelector('#sheet .edarrow'), disp: getComputedStyle(document.querySelector('#sheet .edrows')).display }));
    ok('…and Rows 1 still puts one row to a line: More is a row, no arrow (SUPERSEDED by v3.74: it was Classic)', e2.more && !e2.arrow && e2.disp === 'grid', JSON.stringify(e2));
    await pg.context().close();

    /* 5. the + sheet redraws only the item's tile */
    pg = await page(browser, port, '', errors);
    await pg.click('#shopAddFab'); await pg.waitForTimeout(1500); await pg.keyboard.type('cucumber'); await pg.waitForTimeout(600);
    await pg.click('[data-add-typed]'); await pg.waitForTimeout(1200);
    await pg.evaluate(() => document.querySelectorAll('#app [data-pill]').forEach(e => { e._keep = 1; }));
    await pg.click('#addSheetBody [data-ae-plus]'); await pg.click('#addSheetBody [data-ae-plus]'); await pg.waitForTimeout(600);
    const q = await pg.evaluate(() => { const g = document.querySelector('#app .aeglow'), all = [...document.querySelectorAll('#app [data-pill]')];
      return { glow: !!g, fresh: g ? !g._keep : false, amt: g ? g.textContent.replace(/\s+/g, ' ').trim() : '', kept: all.filter(e => e !== g && e._keep).length, others: all.filter(e => e !== g).length }; });
    ok('the + sheet: two taps on + redraw only the item\'s tile (it shows 3, still glowing); every other tile is the same node', q.glow && q.fresh && /3/.test(q.amt) && q.others > 5 && q.kept === q.others, JSON.stringify(q));
    if (out) await pg.screenshot({ path: out.replace(/\.png$/, '-add.png') });
    await pg.click('#addSheetBody [data-ae-sechead="cat"]'); await pg.waitForTimeout(400);
    const moved = await pg.evaluate(() => { const b = [...document.querySelectorAll('#addSheetBody [data-ae-cat]')].find(x => /\|fruit$/.test(x.dataset.aeCat)); if (!b) return false; b.click(); return true; });
    await pg.waitForTimeout(700);
    const c = await pg.evaluate(() => { const all = [...document.querySelectorAll('#app [data-pill]')]; return { glow: !!document.querySelector('#app .aeglow'), kept: all.filter(e => e._keep).length }; });
    ok('…a new category redraws the list (the tile moves), and it still glows', moved && c.glow && c.kept === 0, JSON.stringify({ moved, c }));

    const fr = fs.readFileSync(path.join(ROOT, 'js/i18n.js'), 'utf8');
    ok('the new words have their French', ['Icons', 'Items'].every(k => fr.includes(JSON.stringify(k) + ':')), '');
  } catch (e) { errors.push('SUITE ' + (e && e.stack || e)); }
  finally { if (browser) await browser.close(); }
  ok('no console error', errors.length === 0, errors.slice(0, 4).join(' | '));
  let fail = 0; results.forEach(([n, c, x]) => { if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  → ' + x)); });
  console.log(fail ? `${fail} FAILED of ${results.length}` : `ALL ${results.length} PASSED`); process.exit(fail ? 1 : 0);
})();
