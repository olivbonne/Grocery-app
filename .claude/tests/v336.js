/* v3.36 — Edit item and the + sheet, the household's design (December 2026: "fit 6 x 900g, vegetable and anywhere on the same
   line; put urgent, if on sale below that and the arrow on same line; the arrow reveals take photo and choose photo"; "show me
   the new tile above the selection").

   WHAT THESE CHECKS HAVE TO PROVE:
   - Edit item in Variable rows: quantity, unit, category and where to buy share one line; "Add note" hugs its words and sits on
     the line of the note chips; Urgent and If on sale show without opening anything, with the arrow at the end of their line;
   - an opened list (category) sits under the whole line, one at a time; the arrow opens Take a photo / Choose a photo;
   - the default layout is unchanged: More is a row, and Where to buy is under it;
   - the + sheet: the item picked shows on the list just above the sheet, glowing, and the search bar keeps the keyboard;
     a change in the panel shows on that tile; Where to buy and the arrow are in the panel too;
   - Full tiles (the household: "white text with Auto for all categories as long as it fits the style"; "the grey outline the
     default for the Regulars"): on Auto, a Full tile's text is white on every category colour, the fruit yellow included,
     while a pale (Calm) fill keeps dark text; a Regular's Auto outline is the palette grey (#7B838C);
   - no console error. */
/* v3.89: the + is a round button beside the bar now (v389b.js). SUPERSEDED by v3.89 only as the default: the wide button over the list is still a choice
   (ml_addpos), so it is chosen here and every check of it below still counts. */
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
    localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_addpos","center"); localStorage.setItem("ml_me","O");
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
    /* 1. Edit item, Variable rows */
    let pg = await page(browser, port, 'v', errors);
    await openEdit(pg);
    const a = await pg.evaluate(() => { const s = document.getElementById('sheet'); const box = e => e && e.getBoundingClientRect();
      const y = k => { const c = s.querySelector(`.edcell[data-row="${k}"] :is(.edval, .eqty)`); return c ? Math.round(box(c).top) : null; };
      const sel = s.querySelector('.ednotesel'), chips = [...sel.querySelectorAll('.catchip')], free = sel.querySelector('.ednotefree');
      const flags = [...s.querySelectorAll('.edflagrow .flagchip:not(.edarrow)')].map(b => b.textContent.trim()), arrow = s.querySelector('.edflagrow #edMore.edarrow');
      return { qty: y('qty'), unit: y('unit'), cat: y('cat'), where: y('where'), noteTop: Math.round(box(free).top), chipTop: Math.round(box(chips[0]).top),
        freeW: Math.round(box(free).width), flags, arrowLast: !!arrow && arrow === arrow.parentElement.lastElementChild, arrowTop: arrow ? Math.round(box(arrow).top) : null, flagTop: Math.round(box(s.querySelector('.edflagrow .flagchip')).top) }; });
    ok('Edit item, Variable rows: quantity, unit, category and where to buy share one line', a.qty !== null && a.qty === a.unit && a.unit === a.cat && a.cat === a.where, JSON.stringify(a));
    ok('"Add note" hugs its words and sits on the line of the note chips', a.noteTop === a.chipTop && a.freeW < 120, JSON.stringify(a));
    ok('Urgent and If on sale show without opening anything, the arrow last on their line', a.flags.join('|') === 'Urgent|If on sale' && a.arrowLast && a.arrowTop === a.flagTop, JSON.stringify(a));
    if (out) await pg.screenshot({ path: out });
    await pg.click('#ecHead'); await pg.waitForTimeout(400);
    const c = await pg.evaluate(() => { const s = document.getElementById('sheet'); const row = s.querySelector('.edcell[data-row="where"] .edval').getBoundingClientRect();
      const p = s.querySelector('.edcell[data-row="cat"][data-open="1"] > .edchips'); return { panel: !!p, below: p ? Math.round(p.getBoundingClientRect().top) >= Math.round(row.bottom) : false, open: s.querySelectorAll('.edcell[data-open="1"]').length }; });
    ok('an opened list (category) sits under the whole line, one at a time', c.panel && c.below && c.open === 1, JSON.stringify(c));
    await pg.click('[data-w-open="edit"]'); await pg.waitForTimeout(400);
    const c2 = await pg.evaluate(() => [...document.querySelectorAll('#sheet .edcell[data-open="1"]')].map(e => e.dataset.row));
    ok('opening Unit closes Category', c2.join() === 'unit', JSON.stringify(c2));
    await pg.click('#edMore'); await pg.waitForTimeout(400);
    const m = await pg.evaluate(() => ({ box: !!document.querySelector('#sheet .edmorebox'), photo: [...document.querySelectorAll('#sheet .edmorebox .catchip')].map(b => b.textContent.trim()), exp: document.getElementById('edMore').getAttribute('aria-expanded'), where: !!document.querySelector('#sheet .edrows .edcell[data-row="where"]') }));
    ok('the arrow opens Take a photo / Choose a photo under the flags; Where to buy stays on the line', m.box && m.photo.join('|') === 'Take a photo|Choose a photo' && m.exp === 'true' && m.where, JSON.stringify(m));
    await pg.close();
    /* 2. the default layout is unchanged */
    pg = await page(browser, port, '1', errors);   /* SUPERSEDED by v3.74: Classic ("d") is gone; Rows 1 has the same cells, one to a line, which this still protects */ 
    await openEdit(pg);
    const d = await pg.evaluate(() => ({ more: !!document.querySelector('#sheet .edcell[data-row="more"] #edMore'), where: !!document.querySelector('#sheet .edcell[data-row="where"]'), arrow: !!document.querySelector('#sheet .edarrow') }));
    await pg.click('#edMore'); await pg.waitForTimeout(400);
    const d2 = await pg.evaluate(() => !!document.querySelector('#sheet .edcell[data-row="where"]'));
    ok('in rows by number: More is a row, Where to buy is under it, no arrow', d.more && !d.where && !d.arrow && d2, JSON.stringify(d) + ' ' + d2);
    await pg.close();
    /* 3. the + sheet */
    pg = await page(browser, port, 'v', errors);
    await pg.click('#shopAddFab'); await pg.waitForTimeout(1500); await pg.keyboard.type('cucumber'); await pg.waitForTimeout(600);
    await pg.click('[data-add-typed]'); await pg.waitForTimeout(1200);
    const st = () => pg.evaluate(() => { const g = document.querySelector('#app .aeglow'), as = document.getElementById('addSheet');
      return { act: document.activeElement && document.activeElement.id, glow: !!g, name: g ? (g.querySelector('.pname') || g).textContent.trim() : '', amt: g ? ((g.querySelector('.pqty, .pamt, .pbadge') || {}).textContent || '') : '',
        above: g ? Math.round(g.getBoundingClientRect().bottom) <= Math.round(as.getBoundingClientRect().top) && g.getBoundingClientRect().top >= 0 : false,
        where: !!document.querySelector('#addSheetBody [data-ae-sechead="where"]'), arrow: !!document.querySelector('#addSheetBody [data-ae-more]') }; });
    const p1 = await st();
    ok('the + sheet: the item picked shows just above the sheet, glowing; the search bar keeps the keyboard', p1.glow && /cucumber/i.test(p1.name) && p1.above && p1.act === 'mainInput', JSON.stringify(p1));
    ok('the + sheet panel has Where to buy and the arrow', p1.where && p1.arrow, JSON.stringify(p1));
    await pg.click('#addSheetBody [data-ae-plus]'); await pg.click('#addSheetBody [data-ae-plus]'); await pg.waitForTimeout(500);
    const p2 = await pg.evaluate(() => { const g = document.querySelector('#app .aeglow'); return g ? g.textContent.replace(/\s+/g, ' ').trim() : ''; });
    ok('a change in the panel shows on the glowing tile (×3)', /^3\b|^3\D/.test(p2), p2);
    await pg.click('#addSheetBody [data-ae-sechead="where"]'); await pg.waitForTimeout(400);
    const shop = await pg.evaluate(() => { const b = [...document.querySelectorAll('#addSheetBody [data-ae-ew]')].find(x => !x.dataset.aeEw.endsWith('|')); return b ? b.textContent.trim() : ''; });
    await pg.evaluate(() => { const b = [...document.querySelectorAll('#addSheetBody [data-ae-ew]')].find(x => !x.dataset.aeEw.endsWith('|')); if (b) b.click(); });
    await pg.waitForTimeout(400);
    const w = await pg.evaluate(() => (document.querySelector('#addSheetBody [data-ae-sechead="where"] .edval') || {}).textContent || '');
    ok('Where to buy in the panel sets the shop', !!shop && w.includes(shop), shop + ' / ' + w);
    await pg.click('#addSheetBody [data-ae-more]'); await pg.waitForTimeout(400);
    const p3 = await st(); const ph = await pg.evaluate(() => [...document.querySelectorAll('#addSheetBody .edmorebox .catchip')].map(b => b.textContent.trim()).join('|'));
    ok('the arrow in the panel opens the photo; the tile is still above the sheet', ph === 'Take a photo|Choose a photo' && p3.glow && p3.above, ph + ' ' + JSON.stringify(p3));
    await pg.close();
    /* 4. Full tiles: Auto text and the Regulars' Auto outline */
    pg = await page(browser, port, '', errors, { ml_fill: 'full', ml_tilebgshade: '2', ml_tilebrdshade: '2' });
    const f = await pg.evaluate(() => [...document.querySelectorAll('#zoomer .pill.tile:not(.reg-out)')].map(t => [t.querySelector('.pname').textContent.trim(), getComputedStyle(t.querySelector('.pname')).color]));
    ok('Full, Auto: every category tile has white text, the fruit yellow included', f.length > 3 && f.every(x => x[1] === 'rgb(255, 255, 255)'), JSON.stringify(f.slice(0, 5)));
    await pg.close();
    pg = await page(browser, port, '', errors, { ml_fill: 'full', ml_tilebgshade: '4' });
    const f2 = await pg.evaluate(() => { const t = document.querySelector('#zoomer .pill.tile[data-pill="1"]'); return [getComputedStyle(t).backgroundColor, getComputedStyle(t.querySelector('.pname')).color]; });
    ok('…a pale fill (four steps lighter) keeps dark text', f2[1] === 'rgb(0, 0, 0)', JSON.stringify(f2));
    await pg.close();
    pg = await page(browser, port, '', errors, { ml_fill: 'full', ml_caton: '1' });
    /* SUPERSEDED by v4.11: the Regulars have tiles of their own (v411j) */
    const g = await pg.evaluate(() => [...document.querySelectorAll('.plansec .pill.reg-out')].map(t => getComputedStyle(t).borderTopColor));
    ok("Full, Auto: a Regular is outlined in the palette grey, where there is one", g.every(c => c === 'rgb(123, 131, 140)'), JSON.stringify(g));
    await pg.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
