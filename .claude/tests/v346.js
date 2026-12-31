/* v3.46 — the household (December 2026): "show all styles in the ⋯ menu"; "a person's own look is never overwritten by the
   default" (ok); "everyone can make their own styles; only the one who made a style can change or delete it, and only I choose
   the default" (ok); "remove looks and call it styles".

   SUPERSEDED by v3.74 (the household: "can it be saved automatically?"): "＋ Save mine" is gone from the menu. A look changed by
   hand keeps itself, as the chip "Your own", whose menu saves it as a style. Still protects: anyone can save their own style
   there, nobody takes another's name, and a style picked is followed again.

   WHAT THESE CHECKS HAVE TO PROVE:
   - the ⋯ menu has a Style row: every style on the list (★ the default, the one this phone wears lit) and "＋ Save mine"; the
     tile-layout row under it is called Tiles now;
   - a look changed by hand is this phone's own: the menu lights "Your own", and when the owner changes the default the phone
     keeps its own look (the new default is marked seen, never put on);
   - picking a style in the menu puts it on and the phone follows it again;
   - any member saves their own style from the menu (made by them, and their phone follows it); they can change or delete
     their own style but not someone else's, cannot take another's style's name, and never see Make default;
   - the owner can change or delete anyone's style and make any one the default;
   - no console error. 
   SUPERSEDED by v4.12: the row of styles also holds two that come with the app (claude-light, claude-dark; v412.js). Still protects: the list's own, in their order. */
const { openSettings, openLook } = require('./_nav.js');   // SUPERSEDED by v3.96: what the ⋯ held is reached where it is now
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
    const phone = async (me, looks) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy/i.test(t)) return; errors.push(me + ': ' + t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push(me + ' PAGEERR ' + e.message));
      await pg.addInitScript(`(() => { const tl = sessionStorage.getItem("t_looks");   // the owner's later changes, as the list would bring them
        if(tl){ const c = JSON.parse(localStorage.getItem("ml_cache_v101")); c.looks = JSON.parse(tl); localStorage.setItem("ml_cache_v101", JSON.stringify(c)); sessionStorage.removeItem("t_looks"); }
        if(localStorage.getItem("ml_me")) return;
        localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"i1",name:"Milk",cat:"fresh",qty:1,weight:"",checked:false,tags:[]}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O","P"], name:"Groceries", v:2, mv:2, looks:${JSON.stringify(looks || {})} }));
        localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me",${JSON.stringify(me)}); if(localStorage.getItem("ml_optcoll")===null) localStorage.setItem("ml_optcoll","[]");
        localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_fill_v141","1"); })()`);
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2500);
      return { ctx, pg };
    };
    const looksOf = p => p.evaluate(() => (JSON.parse(localStorage.getItem('ml_cache_v101')).looks) || {});
    /* SUPERSEDED by v4.04 (O: the gear opens Settings at once; there is no ⋯ menu): its styles are the first row of Settings, .optstytop; "the menu" below is that row */
    const menu = async p => { await openSettings(p, true); await p.waitForTimeout(500); };
    const menuChips = p => p.evaluate(() => { const r = document.querySelector('.optstytop'); return r ? [...r.querySelectorAll('.stylechips > button')].filter(b => !/^claude-/.test(b.dataset.styleUse || '')).map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')) : null; });
    const advanced = async p => { await openSettings(p, true); await p.waitForTimeout(700); await p.click('#optLook'); await p.waitForTimeout(700); };
    const T = Date.now();
    const styles = (over) => Object.assign({ '#styles': { at: T, by: 'O', def: 'm', list: [{ id: 'm', name: 'Market', keys: MKT, at: T }, { id: 'b', name: 'Bold', keys: BOLD, at: T }] }, '*': { at: T, by: 'O', keys: MKT } }, over || {});

    /* another member's phone */
    const P = await phone('P', styles());
    P.pg.on('dialog', d => d.accept());
    await menu(P.pg);
    const m1 = await menuChips(P.pg), tilesLbl = '';
    ok('the ⋯ menu shows every style (★ the default, lit: this phone wears it) and nothing else while no look is its own (SUPERSEDED by v3.96: no Tiles row below)', JSON.stringify(m1) === JSON.stringify(['★ Market*', 'Bold']) && tilesLbl === '', JSON.stringify({ m1, tilesLbl }));

    /* a change by hand: the theme (SUPERSEDED by v3.96: in Settings › Look, no longer in the menu) */
    await openLook(P.pg); await P.pg.click('[data-opt-theme="dark"]'); await P.pg.waitForTimeout(700); await P.pg.click('#cartNav'); await P.pg.waitForTimeout(900);
    await menu(P.pg);
    const m2 = await menuChips(P.pg);
    ok('a look changed by hand is this phone\'s own: the menu lights "Your own", no style', m2 && m2.includes('Your own*') && !m2.some(c => /Market\*|Bold\*/.test(c)), JSON.stringify(m2));

    /* the owner changes the default */
    const T2 = T + 1000, NEWMKT = { ml_fill_v141: '1', ml_fill: 'full' };
    await P.pg.evaluate(l => sessionStorage.setItem('t_looks', JSON.stringify(l)), styles({ '#styles': { at: T2, by: 'O', def: 'm', list: [{ id: 'm', name: 'Market', keys: NEWMKT, at: T2 }, { id: 'b', name: 'Bold', keys: BOLD, at: T }] }, '*': { at: T2, by: 'O', keys: NEWMKT } }));
    await P.pg.click('#setBack'); await P.pg.waitForTimeout(700);   /* v4.04: back on Shop, where the ⋯ was: the list's look is looked at with Settings closed */
    await P.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pg.waitForTimeout(3000);
    const p3 = await P.pg.evaluate(() => ({ theme: localStorage.getItem('ml_theme'), fill: localStorage.getItem('ml_fill'), seen: +localStorage.getItem('ml_lookall') }));
    ok('…and when the owner changes the default, the phone keeps its own look (the new default is seen, not put on)', p3.theme === 'dark' && p3.fill !== 'full' && p3.seen === T2, JSON.stringify(p3));

    /* picking a style from the menu */
    await menu(P.pg);
    await P.pg.evaluate(() => document.querySelector('.optstytop [data-style-use="b"]').click()); await P.pg.waitForTimeout(3000);
    await menu(P.pg);
    const p4 = await P.pg.evaluate(() => ({ lw: localStorage.getItem('ml_linew'), theme: localStorage.getItem('ml_theme'), mine: JSON.parse(localStorage.getItem('ml_mystyle') || '{}').id }));
    const m4 = await menuChips(P.pg);
    ok('picking a style in the menu puts it on, and the phone follows it again; its own look stays beside it, not lit', p4.lw === 'bold' && p4.theme !== 'dark' && p4.mine === 'b' && m4 && m4.includes('Bold*') && m4.includes('Your own'), JSON.stringify({ p4, m4 }));

    /* a member saves their own style */
    await ST.saveOwn(P.pg, '.optstytop', 'Mine P', () => menu(P.pg));
    let L = await looksOf(P.pg); const mine = (L['#styles'].list || []).find(s => s.name === 'Mine P');
    const p5 = await P.pg.evaluate(() => JSON.parse(localStorage.getItem('ml_mystyle') || '{}').id);
    ok('any member saves their own style from the menu: made by them, and their phone follows it', mine && mine.by === 'P' && mine.keys.ml_theme === 'dark' && p5 === mine.id, JSON.stringify({ mine, p5 }));
    await P.pg.evaluate(() => { localStorage.setItem('ml_accent', 'green'); }); await P.pg.waitForTimeout(400); await menu(P.pg);
    const er = await ST.saveOwn(P.pg, '.optstytop', 'bold');
    L = await looksOf(P.pg); const bold = L['#styles'].list.find(s => s.id === 'b');
    ok('…but cannot take another person\'s style\'s name, and is told so', /taken/.test(er) && bold && !bold.by && JSON.stringify(bold.keys) === JSON.stringify(BOLD) && L['#styles'].list.filter(s => /^bold$/i.test(s.name)).length === 1, JSON.stringify({ er, bold }));
    await P.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pg.waitForTimeout(2000);   // the menu closed
    await advanced(P.pg);
    /* SUPERSEDED by v3.74: the rows of the Manage styles page became the menu of each style's chip */
    const rm = await ST.menuOf(P.pg, '.optpage', mine.id), rk = await ST.menuOf(P.pg, '.optpage', 'm');
    ok('they can change or delete their own style, not the owner\'s, and never make a default', rm && rm.acts === 'updown,del' && rk && rk.acts === '' && /Made by O/.test(rk.note) && /Only O chooses/.test(rk.note), JSON.stringify({ rm, rk }));
    await P.ctx.close();

    /* the owner */
    const O = await phone('O', styles({ '#styles': { at: T, by: 'O', def: 'm', list: [{ id: 'm', name: 'Market', keys: MKT, at: T }, { id: 'p', name: 'Mine P', keys: BOLD, at: T, by: 'P' }] } }));
    O.pg.on('dialog', d => d.accept());
    await advanced(O.pg);
    const orow = await ST.menuOf(O.pg, '.optpage', 'p');
    ok('the owner can change, delete or make the default any style, someone else\'s included', orow && orow.acts === 'def,updown,del', JSON.stringify(orow));
    await ST.act(O.pg, '.optpage', 'p', 'def', null, 2500);
    L = await looksOf(O.pg);
    ok('…and making it the default gives it to every phone (looks["*"])', L['#styles'].def === 'p' && L['*'] && L['*'].keys.ml_linew === 'bold', JSON.stringify({ def: L['#styles'].def, star: L['*'] }));
    await O.ctx.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
