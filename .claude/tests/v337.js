/* v3.37 — the category headings' shape (the household, December 2026: "change category headings shape, roundness, spacing
   across and vertical, especially for the Regulars — in Advanced look").

   WHAT THESE CHECKS HAVE TO PROVE:
   - untouched, both headings look exactly as before (13px corners; the list heading 4px/7px inside, no gap added; the Regulars
     heading 11px/7px inside when it has a background, 10px above);
   - Advanced look › Category headings has a Shape row under "On the list" and under "In Regulars", each Corner, Across, Height, Gap;
   - the steppers change the headings: corner is the radius, Across / Height add inside, Gap adds above;
   - the category "+" chips (the household's screenshot: five "Yogurt" chips that could not be told apart): a Regular's chip shows
     its note and amount, and tapping it adds that Regular with its note — not a bare "Yogurt";
   - no console error. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: what the ⋯ held is reached where it is now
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
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify([it('1', 'Bananas', 'fruit'), it('2', 'Milk', 'fresh')])}, buyAgain:[{name:"apples",cat:"fruit",qty:1,ts:1},{name:"bread",cat:"fresh",qty:1,ts:1},{name:"yogurt",cat:"fresh",qty:1,note:"Greek",ts:1},{name:"yogurt",cat:"fresh",qty:1,note:"Mango, pouch",weight:"1kg",ts:1}], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2 }));
      localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); if(localStorage.getItem("ml_optcoll")===null) localStorage.setItem("ml_optcoll","[]");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
      localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_displays", JSON.stringify({shop:"large"})); localStorage.setItem("ml_caton","1");
      localStorage.setItem("ml_reghdbg","sand"); localStorage.setItem("ml_regcat","heads"); })()`);
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1400);
    const m = () => pg.evaluate(() => { const r = document.querySelector('.rgch h3') /* SUPERSEDED by v4.11: the categories' names in Regulars, with Headings */, c = document.querySelector('.catheadchip.catcalm');
      const g = x => { const s = getComputedStyle(x); return { rad: s.borderTopLeftRadius, pl: s.paddingLeft, pt: s.paddingTop, mt: s.marginTop }; };
      return { reg: r && g(r), cat: c && g(c), chead: c && getComputedStyle(c.closest('.chead')).marginTop }; });
    const a = await m();
    ok('untouched, both headings look as before', a.reg && a.cat && a.reg.rad === '13px' && a.reg.pl === '11px' && a.reg.pt === '7px' && a.reg.mt === '0px'
      && a.cat.rad === '13px' && a.cat.pl === '4px' && a.cat.pt === '7px' && a.chead === '0px', JSON.stringify(a));
    await openSettings(pg, true); await pg.waitForTimeout(700);
    await pg.click('#optTileLook') /* SUPERSEDED by v3.75: Advanced tile look, from Shopping */; await pg.waitForTimeout(700); /* SUPERSEDED by v3.49: the Headings area, not a folded header */ await pg.click('[data-lk-area="heads"]'); await pg.waitForTimeout(500);
    const rows = await pg.evaluate(() => ['chdr', 'chdx', 'chdy', 'chdg', 'rhdr', 'rhdx', 'rhdy', 'rhdg'].map(k => { const b = document.querySelector(`[data-opt-num="${k}"]`); return b ? b.closest('.numcell').querySelector('span').textContent.trim() : null; }));
    ok('Advanced look › Category headings: a Shape row for the list and for Regulars — Corner, Across, Height, Gap', rows.join('|') === 'Corner|Across|Height|Gap|Corner|Across|Height|Gap', rows.join('|'));
    if (out) { await pg.evaluate(() => document.querySelector('[data-opt-num="rhdr"]').scrollIntoView({ block: 'center' })); await pg.screenshot({ path: out }); }
    const tap = async (k, d, n) => { for (let i = 0; i < n; i++) { await pg.click(`[data-opt-num="${k}"][data-opt-delta="${d}"]`); await pg.waitForTimeout(120); } };
    await tap('rhdr', -1, 9); await tap('rhdx', 1, 5); await tap('rhdy', 1, 3); await tap('rhdg', 1, 6);
    await tap('chdr', -1, 13); await tap('chdx', 1, 6); await tap('chdy', 1, 2); await tap('chdg', 1, 8);
    await pg.evaluate(() => document.getElementById('cartNav').click()); await pg.waitForTimeout(900);
    const b = await m();
    ok('the steppers change the Regulars heading: corner 4, inside 16/10, 6px above', b.reg && b.reg.rad === '4px' && b.reg.pl === '16px' && b.reg.pt === '10px' && b.reg.mt === '6px', JSON.stringify(b.reg));
    ok('…and the list heading: square, inside 10/9, 8px above', b.cat && b.cat.rad === '0px' && b.cat.pl === '10px' && b.cat.pt === '9px' && b.chead === '8px', JSON.stringify(b));
    await pg.click('.chead .plus[data-add="fresh"]'); await pg.waitForTimeout(600);
    const chips = await pg.evaluate(() => [...document.querySelectorAll('.catsugchip')].filter(b => /^Yogurt/.test(b.textContent)).map(b => b.textContent.trim()));
    ok('the category + chips: each Yogurt shows its note (and amount)', chips.includes('YogurtGreek') && chips.includes('YogurtMango, pouch · 1kg'), JSON.stringify(chips));
    await pg.evaluate(() => [...document.querySelectorAll('.catsugchip')].find(b => b.textContent.trim() === 'YogurtGreek').click()); await pg.waitForTimeout(600);
    const added = await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('ml_cache_v101') || '{}'); return (c.items || []).filter(i => /yogurt/i.test(i.name)).map(i => i.note || ''); });
    ok('…and tapping one adds that Regular with its note', added.length === 1 && added[0] === 'Greek', JSON.stringify(added));
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
