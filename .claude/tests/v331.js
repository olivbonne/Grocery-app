/* v3.31 — Ideas: typical items at the end of each Regulars category, so a blank list does not start blank (the household,
   December 2026: "the tile before last in each category, expanding to other items").

   WHAT THESE CHECKS HAVE TO PROVE:
   - a blank list (the thirteen categories, no Regulars, never opened or closed) shows every category open, each with ONE
     Ideas tile right before its "+" — the tile before last — counting that category's typical items; Others has none;
   - tapping Ideas shows the first 7 typical items, most bought first, as suggestion tiles, and the tile becomes More ideas
     with the rest counted; tapping More ideas shows them all and the tile goes;
   - tapping an idea puts it on the list AND keeps it as a Regular (a solid tile now); untapped ideas leave no trace (the
     stored Regulars are only what was tapped); the next idea moves up;
   - what the household already has (a Regular "banana") is never offered again (Bananas / banana are one);
   - a long press on Ideas hides that category's ideas, with Undo; Settings › Shopping › Ideas Off hides them all, and On
     brings back the hidden ones;
   - a category with 8 Regulars offers no ideas;
   - a list on the nine categories gets them where those fall (Fresh: bakery, deli and dairy ideas; Others: frozen);
   - in French the ideas are French (Bananes), and that is the name stored when tapped;
   - no console error. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const C13 = [["fruit","Fruit","#C98A06"],["vegetable","Vegetables","#3E7C3A"],["bakery","Bakery","#9C6B30"],["meat","Meat & seafood","#B5402B"],["deli","Deli","#7C8A2E"],["dairy","Dairy, eggs & fridge","#2E5FA3"],["pantry","Pantry","#6B5CA5"],["snacks","Snacks & drinks","#D2691E"],["frozen","Frozen","#1F8FB3"],["asian","Asian & international","#C73B5B"],["health","Health & beauty","#2E8C7F"],["household","Household","#5B6770"],["liquor","Liquor","#8E2C5E"],["others","Others","#8A8178"]]
  .map(([id, label, color]) => ({ id, label, color, emoji: "", subs: id === "meat" ? [{ id: "beef", label: "Beef" }] : [] }));
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    const cat = fs.readFileSync(path.join(ROOT, 'js', 'data', 'catalog.js'), 'utf8');
    const IDEAS = eval('(' + cat.match(/export const IDEAS = (\{[\s\S]*?\});\n/)[1] + ')');
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async (doc, extra) => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
        localStorage.setItem("ml_cache_v101", JSON.stringify(${JSON.stringify(Object.assign({ items: [], buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ["O"], name: "Groceries", v: 2, mv: 2 }, doc))}));
        localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
        localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
        localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_displays", JSON.stringify({shop:"large"})); ${extra || ''} })()`);
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); return { ctx, pg }; };
    const row = (pg, id) => pg.evaluate(id => { const b = document.querySelector(`[data-regc="${id}"]`); const rc = b && b.closest('.regcat'); const r = rc && rc.querySelector('.pills');
      return r ? [...r.children].map(t => t.matches('.baadd') ? '+' : t.matches('[data-ideas]') ? 'IDEAS:' + t.querySelector('.pname').textContent + '/' + (t.querySelector('.pnote') || {}).textContent
        : t.matches('[data-idea]') ? 'idea:' + t.querySelector('.pname').textContent : 'reg:' + ((t.querySelector('.pname') || {}).textContent || '')) : null; }, id);
    const stored = pg => pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('ml_cache_v101') || '{}'); return { regs: (c.buyAgain || []).map(e => e.name), items: (c.items || []).map(i => i.name) }; });

    /* a blank list on the thirteen */
    let { ctx, pg } = await open({ categories: C13 });
    const rows = {}; for (const c of C13) rows[c.id] = await row(pg, c.id);
    const bad = C13.filter(c => { const r = rows[c.id]; const n = (IDEAS[c.id] || []).length;
      return c.id === 'others' ? !(r && r.length === 1 && r[0] === '+') : !(r && r.length === 2 && r[1] === '+' && r[0] === `IDEAS:Ideas/${n} typical`); });
    ok('a blank list: every category open, ONE Ideas tile right before its "+", counting its typical items (Others: none)', !bad.length, JSON.stringify(bad.map(c => [c.id, rows[c.id]])));
    await pg.click('[data-ideas="fruit"]'); await pg.waitForTimeout(500);
    const f1 = await row(pg, 'fruit'), want7 = IDEAS.fruit.slice(0, 7).map(x => 'idea:' + x[0]);
    ok('tapping Ideas shows the first 7, most bought first, and the tile becomes More ideas with the rest counted',
      JSON.stringify(f1) === JSON.stringify(want7.concat([`IDEAS:More ideas/${IDEAS.fruit.length - 7} typical`, '+'])), JSON.stringify(f1));
    if (out) await pg.screenshot({ path: out });
    await pg.click('[data-idea="Bananas|fruit"]'); await pg.waitForTimeout(600);
    const f2 = await row(pg, 'fruit'), s2 = await stored(pg);
    ok('tapping an idea puts it on the list and keeps it as a Regular; the next idea moves up',
      s2.items.length === 1 && /^bananas$/i.test(s2.items[0]) && f2[0] === 'reg:Bananas' && f2.filter(x => x.startsWith('idea:')).length === 7 && !f2.includes('idea:Bananas') && f2.includes('idea:' + IDEAS.fruit[7][0]), JSON.stringify({ f2, s2 }));
    ok('untapped ideas leave no trace: the stored Regulars are only what was tapped', s2.regs.length === 1 && /^bananas$/i.test(s2.regs[0]), JSON.stringify(s2.regs));
    await pg.click('[data-ideas="fruit"]'); await pg.waitForTimeout(500);
    const f3 = await row(pg, 'fruit');
    ok('More ideas shows them all and the Ideas tile goes', f3.filter(x => x.startsWith('idea:')).length === IDEAS.fruit.length - 1 && !f3.some(x => x.startsWith('IDEAS')) && f3[f3.length - 1] === '+', JSON.stringify(f3));
    /* long press hides, Undo brings back */
    await pg.evaluate(() => document.querySelector('[data-ideas="vegetable"]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(300);
    const ib = await pg.$('[data-ideas="vegetable"]'); const bx = await ib.boundingBox();
    await pg.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await pg.mouse.down(); await pg.waitForTimeout(650); await pg.mouse.up(); await pg.waitForTimeout(500);
    const v1 = await row(pg, 'vegetable'), toast = await pg.evaluate(() => { const t = document.getElementById('toast'); return t ? t.textContent : ''; });
    ok('a long press on Ideas hides that category\'s ideas and offers Undo', JSON.stringify(v1) === '["+"]' && /Ideas hidden for Vegetables/.test(toast) && /Undo/.test(toast), JSON.stringify({ v1, toast }));
    await pg.click('#undoBtn'); await pg.waitForTimeout(500);
    ok('Undo brings them back', (await row(pg, 'vegetable'))[0] === `IDEAS:Ideas/${IDEAS.vegetable.length} typical`, JSON.stringify(await row(pg, 'vegetable')));
    /* Settings: Off hides all, On brings back the hidden */
    await pg.evaluate(() => localStorage.setItem('ml_ideashide', JSON.stringify(['bakery'])));
    await openSettings(pg); await pg.waitForTimeout(600);
    const hasRow = await pg.$('[data-opt-ideas="0"]'); if (hasRow) { await pg.evaluate(() => document.querySelector('[data-opt-ideas="0"]').click()); await pg.waitForTimeout(300); }
    await pg.locator('#bottomnav .navbtn').nth(1).click(); await pg.waitForTimeout(700);
    const offN = await pg.evaluate(() => document.querySelectorAll('[data-ideas], [data-idea]').length);
    await openSettings(pg); await pg.waitForTimeout(600); await pg.evaluate(() => document.querySelector('[data-opt-ideas="1"]').click()); await pg.waitForTimeout(300);
    await pg.locator('#bottomnav .navbtn').nth(1).click(); await pg.waitForTimeout(700);
    const bk = await row(pg, 'bakery');
    ok('Settings › Shopping › Ideas Off hides every idea; On brings back the hidden ones', !!hasRow && offN === 0 && bk[0] === `IDEAS:Ideas/${IDEAS.bakery.length} typical`, JSON.stringify({ hasRow: !!hasRow, offN, bk }));
    await ctx.close();

    /* 8 Regulars, an existing "banana", and the nine categories */
    const regs8 = ['milk', 'eggs', 'butter', 'cheese', 'yoghurt', 'cream', 'tofu', 'custard'].map(n => ({ name: n, cat: 'dairy', qty: 1, ts: 1 }));
    ({ ctx, pg } = await open({ categories: C13, buyAgain: regs8.concat([{ name: 'banana', cat: 'fruit', qty: 1, ts: 1 }]) }, `localStorage.setItem("ml_collapse_v101", JSON.stringify({cats:[],ba:false,regAll:true,regOpen:${JSON.stringify(C13.map(c => c.id))}}));`));
    await pg.click('[data-reg-showall]'); await pg.waitForTimeout(400);   // SUPERSEDED by v4.08: with Regulars, the empty page starts with them as one row; what is inside is as it was
    const d8 = await row(pg, 'dairy'); await pg.click('[data-ideas="fruit"]'); await pg.waitForTimeout(500); const fb = await row(pg, 'fruit');
    ok('a category with 8 Regulars offers no ideas', !d8.some(x => /^IDEAS|^idea:/.test(x)), JSON.stringify(d8));
    ok('what the household has is never offered again (a Regular "banana": no Bananas idea)', !fb.includes('idea:Bananas') && fb.includes('idea:Apples'), JSON.stringify(fb));
    await ctx.close();
    ({ ctx, pg } = await open({}));   // the nine (no categories stored: an old list)
    const fr9 = await row(pg, 'fresh'), ot9 = await row(pg, 'others');
    const nFresh = IDEAS.bakery.length + IDEAS.deli.length + IDEAS.dairy.length;
    ok('a list on the nine gets them where they fall (Fresh: bakery, deli and dairy; Others: frozen)', fr9 && fr9[0] === `IDEAS:Ideas/${nFresh} typical` && ot9 && ot9[0] === `IDEAS:Ideas/${IDEAS.frozen.length} typical`, JSON.stringify({ fr9, ot9 }));
    await ctx.close();
    /* French */
    ({ ctx, pg } = await open({ categories: C13 }, 'localStorage.setItem("ml_lang","fr");'));
    await pg.click('[data-ideas="fruit"]'); await pg.waitForTimeout(500); const ff = await row(pg, 'fruit');
    await pg.click('[data-idea="Bananes|fruit"]'); await pg.waitForTimeout(600); const sf = await stored(pg);
    ok('in French the ideas are French, and that is the name stored', ff[0] === 'idea:Bananes' && /Plus d'idées/.test(ff.join()) && /^bananes$/i.test(sf.regs[0] || ''), JSON.stringify({ ff: ff.slice(0, 3).concat(ff.slice(-2)), sf }));
    await ctx.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
