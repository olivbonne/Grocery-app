/* v3.33 — the first-week guide, and Ideas never offer back what was removed.

   WHAT THESE CHECKS HAVE TO PROVE:
   - a new phone (onb.fresh) on the Shop page, after the shops question, sees "Getting started" with three steps, none
     ticked, Show me / Try it on the first two and Hide; a phone already in use never sees it;
   - Show me brings the Regulars (with their Ideas) into view; Try it opens the + sheet;
   - each step ticks itself when it has happened: 3 Regulars (Ideas tapped), Smart add used once (onb.smart, set by Smart
     add), a first shop saved (state.purch); with all three the card reads "You're all set" and Done hides it for good —
     after a reload it is gone; Hide does the same at any time;
   - Ideas never offer what the household removed from its Regulars (a tombstone in state.baTomb: no Bananas idea);
   - no console error. */
const path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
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
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async (doc, onb) => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      await ctx.route('**/api/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [{ name: 'baguette', cat: 'fresh', qty: 1 }] }) }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
        localStorage.setItem("ml_cache_v101", JSON.stringify(${JSON.stringify(Object.assign({ items: [], buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ["O"], name: "Groceries", categories: C13, v: 2, mv: 2 }, doc))}));
        localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
        localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify(${JSON.stringify(onb)}));
        localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_displays", JSON.stringify({shop:"large"})); })()`);
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); return { ctx, pg }; };
    const guide = pg => pg.evaluate(() => { const c = document.getElementById('onbGuide'); if (!c) return null;
      return { title: c.querySelector('.ic-t').textContent, steps: [...c.querySelectorAll('.onbsteps li')].map(l => l.classList.contains('done')), ideas: !!c.querySelector('#onbGuideIdeas'), smart: !!c.querySelector('#onbGuideSmart'), hide: !!c.querySelector('#onbGuideHide'), done: !!c.querySelector('#onbGuideDone') }; });
    const onb = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('ml_onb') || '{}'));

    let { ctx, pg } = await open({}, { fresh: 1, shops: 'done' });
    const g0 = await guide(pg);
    ok('a new phone sees Getting started: three steps, none ticked, Show me, Try it and Hide', g0 && g0.title === 'Getting started' && JSON.stringify(g0.steps) === '[false,false,false]' && g0.ideas && g0.smart && g0.hide && !g0.done, JSON.stringify(g0));
    if (out) await pg.screenshot({ path: out });
    await pg.click('#onbGuideIdeas'); await pg.waitForTimeout(900);
    const top = await pg.evaluate(() => Math.round(document.querySelector('.plansec').getBoundingClientRect().top));
    ok('Show me brings the Regulars, with More groceries (SUPERSEDED by v4.11: were Ideas), into view', top >= 0 && top < 400 && !!(await pg.$('[data-idea]')), String(top));
    for (const n of ['Bananas', 'Apples', 'Strawberries']) { if (n === 'Bananas') { await pg.click('[data-rgcat="a|fruit"]'); await pg.waitForTimeout(300); }
      await pg.evaluate(s => { const b = document.querySelector(s); if (b) b.scrollIntoView({ block: 'center' }); }, `[data-idea="${n}|fruit"]`); await pg.click(`[data-idea="${n}|fruit"]`); await pg.waitForTimeout(400); }
    await pg.evaluate(() => window.scrollTo(0, 0)); await pg.waitForTimeout(200);
    const g1 = await guide(pg);
    ok('three Ideas tapped tick step 1', g1 && JSON.stringify(g1.steps) === '[true,false,false]', JSON.stringify(g1));
    await pg.click('#onbGuideSmart'); await pg.waitForTimeout(1500);
    ok('Try it opens the + sheet', !!(await pg.$('#addSheet')), '');
    await pg.locator('#mainInput').fill('Can you get baguette on your way back'); await pg.locator('#mainInput').press('Enter'); await pg.waitForTimeout(1500);
    ok('using Smart add once marks it (onb.smart)', (await onb(pg)).smart === 1, JSON.stringify(await onb(pg)));
    await ctx.close();

    ({ ctx, pg } = await open({ buyAgain: [{ name: 'milk', cat: 'dairy', qty: 1, ts: 1 }, { name: 'eggs', cat: 'dairy', qty: 1, ts: 1 }, { name: 'bread', cat: 'bakery', qty: 1, ts: 1 }],
      purch: { 'milk|dairy': { name: 'milk', cat: 'fresh', qty: 1, weight: '', sub: '', ts: [1700000000000] } } }, { fresh: 1, shops: 'done', smart: 1 }));
    const g2 = await guide(pg);
    ok('with all three done the card reads You\'re all set, with Done', g2 && g2.title === "You're all set" && JSON.stringify(g2.steps) === '[true,true,true]' && g2.done && !g2.hide, JSON.stringify(g2));
    await pg.click('#onbGuideDone'); await pg.waitForTimeout(400); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1300);
    ok('…Done hides it for good (gone after a reload)', !(await guide(pg)) && (await onb(pg)).guide === 1, JSON.stringify(await onb(pg)));
    await ctx.close();

    ({ ctx, pg } = await open({}, { fresh: 1, shops: 'done' }));
    await pg.click('#onbGuideHide'); await pg.waitForTimeout(400); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1300);
    ok('Hide hides it for good, at any step', !(await guide(pg)) && (await onb(pg)).guide === 1, '');
    await ctx.close();

    ({ ctx, pg } = await open({ baTomb: { 'bananas|fruit': 1700000000000 } }, { done: 1 }));
    ok('a phone already in use never sees the guide', !(await guide(pg)), '');
    await pg.click('[data-rgcat="a|fruit"]'); await pg.waitForTimeout(400);
    const f = await pg.evaluate(() => [...document.querySelectorAll('[data-idea$="|fruit"]')].map(b => b.dataset.idea.split('|')[0]));
    ok('Ideas never offer what the household removed from its Regulars (Bananas)', f.length >= 6 && !f.includes('Bananas') && f[0] === 'Apples', JSON.stringify(f));
    await ctx.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
