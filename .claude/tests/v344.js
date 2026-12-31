/* v3.44 — the household (December 2026): "I want to be able to define different styles and push them to all phones. And make a
   default style."

   WHAT THESE CHECKS HAVE TO PROVE:
   - the owner saves named styles from the look on their phone (Advanced look › List styles), kept in the list for everyone
     (state.looks["#styles"]);
   - the owner makes one the default: it becomes looks["*"] (what every phone, and the v3.41–v3.43 apps, take) and the owner's
     phone wears it;
   - another phone takes the default by itself, sees the styles in Settings › Look (★ on the default) and can pick another;
   - a phone that picked a style keeps it when the default changes, takes the owner's changes to that style, and goes back
     to the default when its style is deleted;
   - only the owner can add or change styles (others are told who can); the v3.41 single button is gone;
   - no console error. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: what the ⋯ held is reached where it is now
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ST = require('./_styles.js');   // v3.74: styles are managed from their chips now
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const MKT = { ml_fill_v141: "1", ml_fill: "empty" }, BOLD = { ml_fill_v141: "1", ml_linew: "bold" };
(async () => {
  const [port] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const phone = async (me, looks, extra) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy/i.test(t)) return; errors.push(me + ': ' + t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push(me + ' PAGEERR ' + e.message));
      await pg.addInitScript(`(() => { const tl = sessionStorage.getItem("t_looks");   // the owner's later changes, as the list would bring them (put in before the app starts: it saves its own copy on the way out)
        if(tl){ const c = JSON.parse(localStorage.getItem("ml_cache_v101")); c.looks = JSON.parse(tl); localStorage.setItem("ml_cache_v101", JSON.stringify(c)); sessionStorage.removeItem("t_looks"); }
        if(localStorage.getItem("ml_me")) return;
        localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"i1",name:"Milk",cat:"fresh",qty:1,weight:"",checked:false,tags:[]}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O","P"], name:"Groceries", v:2, mv:2, looks:${JSON.stringify(looks || {})} }));
        localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me",${JSON.stringify(me)}); if(localStorage.getItem("ml_optcoll")===null) localStorage.setItem("ml_optcoll","[]");
        localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); ${extra || ''} })()`);
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2500);
      return { ctx, pg };
    };
    const looksOf = p => p.evaluate(() => (JSON.parse(localStorage.getItem('ml_cache_v101')).looks) || {});
    const advanced = async p => { await openSettings(p, true); await p.waitForTimeout(700); await p.click('#optLook'); await p.waitForTimeout(700); };
    /* the owner */
    const O = await phone('O', {}, 'localStorage.setItem("ml_fill_v141","1");');
    O.pg.on('dialog', d => d.accept());
    await O.pg.evaluate(() => localStorage.setItem('ml_gapx', '9')); await advanced(O.pg);   // SUPERSEDED by v3.74: styles are saved and made the default from their chips (_styles.js)
    ok('the v3.41 single button is gone', !(await O.pg.$('#optLookAll')), '');
    await ST.saveOwn(O.pg, '.optpage', 'Market');
    await O.pg.evaluate(() => { localStorage.setItem('ml_linew', 'bold'); }); await O.pg.reload({ waitUntil: 'domcontentloaded' }); await O.pg.waitForTimeout(1500);
    await advanced(O.pg);
    await ST.saveOwn(O.pg, '.optpage', 'Bold');
    const L1 = await looksOf(O.pg), S1 = L1['#styles'] || {}, mk = (S1.list || []).find(s => s.name === 'Market'), bd = (S1.list || []).find(s => s.name === 'Bold');
    ok('the owner saves named styles from the look on their phone, kept in the list', mk && bd && S1.list.length === 2 && bd.keys.ml_linew === 'bold' && mk.keys.ml_linew !== 'bold', JSON.stringify((S1.list || []).map(s => [s.name, s.keys.ml_linew || '-'])));
    await ST.act(O.pg, '.optpage', mk.id, 'def', null, 2500);
    const L2 = await looksOf(O.pg), lw = await O.pg.evaluate(() => localStorage.getItem('ml_linew'));
    ok('…makes one the default: every phone takes it (looks["*"]), and the owner\'s phone wears it', L2['#styles'].def === mk.id && L2['*'] && L2['*'].by === 'O' && JSON.stringify(L2['*'].keys) === JSON.stringify(mk.keys) && lw !== 'bold', JSON.stringify({ def: L2['#styles'].def, by: L2['*'] && L2['*'].by, lw }));
    await O.ctx.close();
    /* another phone */
    const T = Date.now();
    const styles = (over) => Object.assign({ '#styles': { at: T, by: 'O', def: 'm', list: [{ id: 'm', name: 'Market', keys: MKT, at: T }, { id: 'b', name: 'Bold', keys: BOLD, at: T }] }, '*': { at: T, by: 'O', keys: MKT } }, over || {});
    const P = await phone('P', styles());
    const p1 = await P.pg.evaluate(() => ({ fill: localStorage.getItem('ml_fill'), seen: +localStorage.getItem('ml_lookall') }));
    ok('another phone takes the default style by itself', p1.fill === 'empty' && p1.seen === T, JSON.stringify(p1));
    await openSettings(P.pg, true); await P.pg.waitForTimeout(800);
    const chips = await P.pg.evaluate(() => [...document.querySelectorAll('.optgrpbody [data-style-use]')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')));
    ok('Settings › Look shows the list\'s styles, ★ on the default, which this phone uses', JSON.stringify(chips.filter(c => !/^Claude /.test(c)) /* v4.12: two more come with the app */) === JSON.stringify(['★ Market*', 'Bold']), JSON.stringify(chips));
    await P.pg.evaluate(() => document.querySelector('[data-style-use="b"]').click()); await P.pg.waitForTimeout(2500);
    const p2 = await P.pg.evaluate(() => ({ lw: localStorage.getItem('ml_linew'), mine: JSON.parse(localStorage.getItem('ml_mystyle') || '{}').id }));
    ok('…and can pick another style for this phone', p2.lw === 'bold' && p2.mine === 'b', JSON.stringify(p2));
    /* the owner's later changes, as they would arrive in the list */
    const setLooks = async (looks) => { await P.pg.evaluate(l => sessionStorage.setItem('t_looks', JSON.stringify(l)), looks);
      await P.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pg.waitForTimeout(1200);
      await P.pg.evaluate(() => { const c = document.getElementById('cartNav'); if (c) c.click(); }); await P.pg.waitForTimeout(2800); };   // a look changes only when Settings is not open
    const T2 = T + 1000, NEWMKT = { ml_fill_v141: '1', ml_fill: 'full' };
    await setLooks(styles({ '#styles': { at: T2, by: 'O', def: 'm', list: [{ id: 'm', name: 'Market', keys: NEWMKT, at: T2 }, { id: 'b', name: 'Bold', keys: BOLD, at: T }] }, '*': { at: T2, by: 'O', keys: NEWMKT } }));
    const p3 = await P.pg.evaluate(() => ({ lw: localStorage.getItem('ml_linew'), fill: localStorage.getItem('ml_fill') }));
    ok('a phone that picked a style keeps it when the default changes', p3.lw === 'bold' && p3.fill !== 'full', JSON.stringify(p3));
    const T3 = T + 2000, NEWBOLD = { ml_fill_v141: '1', ml_linew: 'bold', ml_fill: 'empty' };
    await setLooks(styles({ '#styles': { at: T3, by: 'O', def: 'm', list: [{ id: 'm', name: 'Market', keys: NEWMKT, at: T2 }, { id: 'b', name: 'Bold', keys: NEWBOLD, at: T3 }] }, '*': { at: T2, by: 'O', keys: NEWMKT } }));
    const p4 = await P.pg.evaluate(() => ({ lw: localStorage.getItem('ml_linew'), fill: localStorage.getItem('ml_fill') }));
    ok('…takes the owner\'s changes to its style', p4.lw === 'bold' && p4.fill === 'empty', JSON.stringify(p4));
    await setLooks(styles({ '#styles': { at: T3 + 1, by: 'O', def: 'm', list: [{ id: 'm', name: 'Market', keys: NEWMKT, at: T2 }] }, '*': { at: T2, by: 'O', keys: NEWMKT } }));
    const p5 = await P.pg.evaluate(() => ({ lw: localStorage.getItem('ml_linew'), fill: localStorage.getItem('ml_fill'), mine: JSON.parse(localStorage.getItem('ml_mystyle') || '{}').id }));
    ok('…and goes back to the default when its style is deleted', p5.lw !== 'bold' && p5.fill === 'full' && p5.mine === '', JSON.stringify(p5));
    await advanced(P.pg);
    const m6 = await ST.menuOf(P.pg, '.optpage', 'm'); await P.pg.evaluate(() => localStorage.setItem('ml_accent', 'green')); await openSettings(P.pg, true); await P.pg.waitForTimeout(500);
    const p6 = { save: /save/.test((await ST.menuOf(P.pg, '.optpage', 'own') || {}).acts), def: /\bdef\b/.test(m6.acts), who: m6.note };
    /* SUPERSEDED by v3.46 (the household: anyone can make styles; only the owner picks the default): another member now has
       "Save my look as a style", still no "Make default", and is told who chooses the default. Still protects: the default is
       the owner's alone, and the page names the owner. v346.js covers who may change or delete a style. */
    ok('others can save styles but not make one the default; they are told who chooses it', p6.save && !p6.def && /Only O chooses/.test(p6.who), JSON.stringify(p6));
    await P.ctx.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
