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
   - no console error. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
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
    const menu = async p => { await p.evaluate(() => { const c = document.getElementById('cartNav'); if (c && !document.getElementById('zoomer')) c.click(); }); await p.waitForTimeout(500);
      if (!(await p.$('#shopMenuEl'))) { await p.click('#shopMenu'); await p.waitForTimeout(500); } };
    const menuChips = p => p.evaluate(() => { const r = document.querySelector('#shopMenuEl .smstylerow'); return r ? [...r.querySelectorAll('.colbtn')].map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')) : null; });
    const advanced = async p => { await p.evaluate(() => document.getElementById('setNav').click()); await p.waitForTimeout(700); await p.click('#optLook'); await p.waitForTimeout(700); };
    const T = Date.now();
    const styles = (over) => Object.assign({ '#styles': { at: T, by: 'O', def: 'm', list: [{ id: 'm', name: 'Market', keys: MKT, at: T }, { id: 'b', name: 'Bold', keys: BOLD, at: T }] }, '*': { at: T, by: 'O', keys: MKT } }, over || {});

    /* another member's phone */
    const P = await phone('P', styles());
    let nextName = 'Mine P'; P.pg.on('dialog', d => d.type() === 'prompt' ? d.accept(nextName) : d.accept());
    await menu(P.pg);
    const m1 = await menuChips(P.pg), tilesLbl = await P.pg.evaluate(() => { const r = document.querySelector('#shopMenuEl .smlookrow .smtlabel'); return r ? r.textContent.trim() : ''; });
    ok('the ⋯ menu shows every style (★ the default, lit: this phone wears it) and nothing else while no look is its own; the row below is Tiles', JSON.stringify(m1) === JSON.stringify(['★ Market*', 'Bold']) && tilesLbl === 'Tiles', JSON.stringify({ m1, tilesLbl }));

    /* a change by hand: the theme, from the same menu */
    await P.pg.click('#smMore'); await P.pg.waitForTimeout(400);
    await P.pg.click('[data-sm-theme="dark"]'); await P.pg.waitForTimeout(700);
    await menu(P.pg);
    const m2 = await menuChips(P.pg);
    ok('a look changed by hand is this phone\'s own: the menu lights "Your own", no style', m2 && m2.includes('Your own*') && !m2.some(c => /Market\*|Bold\*/.test(c)), JSON.stringify(m2));

    /* the owner changes the default */
    const T2 = T + 1000, NEWMKT = { ml_fill_v141: '1', ml_fill: 'full' };
    await P.pg.evaluate(l => sessionStorage.setItem('t_looks', JSON.stringify(l)), styles({ '#styles': { at: T2, by: 'O', def: 'm', list: [{ id: 'm', name: 'Market', keys: NEWMKT, at: T2 }, { id: 'b', name: 'Bold', keys: BOLD, at: T }] }, '*': { at: T2, by: 'O', keys: NEWMKT } }));
    await P.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pg.waitForTimeout(3000);
    const p3 = await P.pg.evaluate(() => ({ theme: localStorage.getItem('ml_theme'), fill: localStorage.getItem('ml_fill'), seen: +localStorage.getItem('ml_lookall') }));
    ok('…and when the owner changes the default, the phone keeps its own look (the new default is seen, not put on)', p3.theme === 'dark' && p3.fill !== 'full' && p3.seen === T2, JSON.stringify(p3));

    /* picking a style from the menu */
    await menu(P.pg);
    await P.pg.evaluate(() => document.querySelector('#shopMenuEl [data-style-use="b"]').click()); await P.pg.waitForTimeout(3000);
    await menu(P.pg);
    const p4 = await P.pg.evaluate(() => ({ lw: localStorage.getItem('ml_linew'), theme: localStorage.getItem('ml_theme'), mine: JSON.parse(localStorage.getItem('ml_mystyle') || '{}').id }));
    const m4 = await menuChips(P.pg);
    ok('picking a style in the menu puts it on, and the phone follows it again; its own look stays beside it, not lit', p4.lw === 'bold' && p4.theme !== 'dark' && p4.mine === 'b' && m4 && m4.includes('Bold*') && m4.includes('Your own'), JSON.stringify({ p4, m4 }));

    /* v3.74: "＋ Save mine" is gone; a changed look keeps itself as "Your own", whose menu saves it as a style */
    const saveOwn = async (p, root, name) => { const c = async q => { await p.evaluate(q => document.querySelector(q).click(), root + q); await p.waitForTimeout(400); };
      await c(' [data-style-own]'); await c(' [data-own="save"]'); await p.evaluate(({ q, name }) => { document.querySelector(q).value = name; }, { q:root + ' [data-own-name]', name }); await c(' [data-own="go"]'); await p.waitForTimeout(800); };
    /* a member saves their own style */
    await P.pg.evaluate(() => document.querySelector('#shopMenuEl [data-style-own]').click()); await P.pg.waitForTimeout(3000); await menu(P.pg);
    await saveOwn(P.pg, '#shopMenuEl', 'Mine P');
    let L = await looksOf(P.pg); const mine = (L['#styles'].list || []).find(s => s.name === 'Mine P');
    const p5 = await P.pg.evaluate(() => JSON.parse(localStorage.getItem('ml_mystyle') || '{}').id);
    ok('any member saves their own style from the menu: made by them, and their phone follows it', mine && mine.by === 'P' && mine.keys.ml_theme === 'dark' && p5 === mine.id, JSON.stringify({ mine, p5 }));
    await P.pg.evaluate(() => { document.getElementById('smBg').click(); localStorage.setItem('ml_accent', 'green'); }); await P.pg.waitForTimeout(400); await menu(P.pg);
    await saveOwn(P.pg, '#shopMenuEl', 'bold'); const er = await P.pg.evaluate(() => (document.querySelector('#shopMenuEl .ownerr') || {}).textContent);
    L = await looksOf(P.pg); const bold = L['#styles'].list.find(s => s.id === 'b');
    ok('…but cannot take another person\'s style\'s name, and is told so', /taken/.test(er) && bold && !bold.by && JSON.stringify(bold.keys) === JSON.stringify(BOLD) && L['#styles'].list.filter(s => /^bold$/i.test(s.name)).length === 1, JSON.stringify({ er, bold }));
    await P.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pg.waitForTimeout(2000);   // the menu closed
    await advanced(P.pg);
    const rows = await P.pg.evaluate(() => [...document.querySelectorAll('#styleBox .stylerow')].map(r => ({ n: r.querySelector('.stylename').textContent.trim(), upd: !!r.querySelector('[data-style-upd]'), del: !!r.querySelector('[data-style-del]'), def: !!r.querySelector('[data-style-def]') })));
    const rm = rows.find(r => /^Mine P/.test(r.n)), rk = rows.find(r => /Market/.test(r.n));
    ok('on the Advanced look page they can change or delete their own style, not the owner\'s, and never make a default', rm && rm.upd && rm.del && !rm.def && /by P/.test(rm.n) && rk && !rk.upd && !rk.del && !rk.def && /by O/.test(rk.n), JSON.stringify(rows));
    await P.ctx.close();

    /* the owner */
    const O = await phone('O', styles({ '#styles': { at: T, by: 'O', def: 'm', list: [{ id: 'm', name: 'Market', keys: MKT, at: T }, { id: 'p', name: 'Mine P', keys: BOLD, at: T, by: 'P' }] } }));
    O.pg.on('dialog', d => d.accept());
    await advanced(O.pg);
    const orow = await O.pg.evaluate(() => { const r = [...document.querySelectorAll('#styleBox .stylerow')].find(x => /Mine P/.test(x.textContent)); return r && { upd: !!r.querySelector('[data-style-upd]'), del: !!r.querySelector('[data-style-del]'), def: !!r.querySelector('[data-style-def]') }; });
    ok('the owner can change, delete or make the default any style, someone else\'s included', orow && orow.upd && orow.del && orow.def, JSON.stringify(orow));
    await O.pg.evaluate(() => document.querySelector('#styleBox [data-style-def="p"]').click()); await O.pg.waitForTimeout(2500);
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
