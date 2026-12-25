/* v3.75 (the household's second review of Settings, 26 December 2026): "Can we keep the advanced look on for page, bar and sliders?";
   "Move the headings and tiles into shopping as an advanced tile setting … In the tile section"; Convert amounts: "Move it to planning then";
   Leave or erase "under Privacy"; saving a backup file is "the action before restoring", so the two are one group, with Share the list as text.

   WHAT THESE CHECKS HAVE TO PROVE:
   - Look › Advanced look has Page, Bars and Sliders, and no heading or tile setting shows on any of them;
   - Shopping › Tiles ends with Advanced tile look: a page of its own, Tiles then Headings, every setting those areas had still there;
     Back returns to Shopping, at the same place; each of the two pages opens on its own first area;
   - what is set there is worn by the tiles, counts as part of the look ("Your own"), and Reset look takes it away;
   - the app's own reload (an update) comes back to it; the search finds what is on it and says where it is;
   - Convert amounts is in Planning, between Meal slots and Recipes from other apps, nowhere else, and still converts;
   - Account has five groups: Backup holds Share the list as text, Save a backup file and the three ways to restore; Leave or erase is a red row under
     Privacy, opens the same page, and the search still finds it by its name;
   - with the extra off, neither page is offered; French has the new words.
   This suite never stores ml_optcoll "[]" (the one-page view), so it meets the pages a person meets. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const T = Date.now(), MKT = { ml_fill_v141: '1', ml_fill: 'empty', ml_theme: 'light' };   // as a saved style is: with its theme
const LOOKS = { '#styles': { at: T, by: 'O', def: 'm', list: [
  { id: 'p', name: 'Paper', keys: { ml_fill_v141: '1', ml_linew: 'thin', ml_theme: 'light' }, at: T }, { id: 'a', name: 'Airy', keys: { ml_fill_v141: '1', ml_linew: 'bold', ml_theme: 'light' }, at: T },
  { id: 'm', name: 'Market', keys: MKT, at: T }, { id: 'd', name: 'Dark', keys: { ml_fill_v141: '1', ml_theme: 'dark' }, at: T }] }, '*': { at: T, by: 'O', keys: MKT } };
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 560 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
    pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 160)); });
    pg.on('pageerror', e => errors.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
    await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"i1",name:"Milk",cat:"fresh",qty:1,weight:"",checked:false,tags:[]}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O","P"], name:"Groceries", v:2, mv:2, looks:${JSON.stringify(LOOKS)} }));
      localStorage.setItem("ml_hist_v101", JSON.stringify([{t:Date.now()-60000,a:"add",n:"milk"}])); localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_fill_v141","1"); })()`);
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(3000);
    const shot = async n => { if (out) await pg.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }); };
    /* where the person is: the title, a way back, how far down, and the styles on screen (* = the lit one) */
    const at = () => pg.evaluate(() => { const v = e => e.getClientRects().length > 0; const tt = document.querySelector('#topfix .title');
      return { title: tt ? tt.textContent.trim() : '', back: !!document.querySelector('#lookBack'), y: Math.round(scrollY), left: sessionStorage.getItem('ml_backto'),
        chips: [...document.querySelectorAll('[data-style-use]')].filter(v).map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')),
        menu: [...document.querySelectorAll('.optpage .chipmenu > *')].filter(v).map(e => e.textContent.trim()).join('|') }; });
    const ls = k => pg.evaluate(k => localStorage.getItem(k), k);
    const tap = async s => { await pg.locator(s).filter({ visible: true }).first().click(); await pg.waitForTimeout(450); };
    /* a control that reloads the app: tapped where it is, then the new page is waited for by a mark the old one carries */
    const tapReload = async (sel, text) => { await pg.evaluate(() => { window.__old = 1; });
      const y = await pg.evaluate(({ sel, text }) => { const b = [...document.querySelectorAll(sel)].find(e => e.getClientRects().length && (!text || e.textContent.trim() === text)); const y = Math.round(scrollY); b.click(); return y; }, { sel, text });
      await pg.waitForFunction(() => !window.__old && document.querySelector('#topfix'), null, { timeout: 8000 }); await pg.waitForTimeout(2500); return y; };
    const home = async () => { await pg.evaluate(() => document.querySelector('#setNav,#setNavP,#setNavS').click()); await pg.waitForTimeout(500); };

    const title = async () => (await at()).title, open = async s => { await home(); await tap(`.optsect[data-sect="${s}"]`); };
    const areas = () => pg.evaluate(() => [...document.querySelectorAll('[data-lk-area]')].filter(e => e.getClientRects().length).map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')).join());
    const sects = () => pg.evaluate(() => [...document.querySelectorAll('.optsect')].filter(e => e.getClientRects().length).map(e => e.dataset.sect).join());
    const seen = s => pg.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).length, s);
    const TILE = '[data-opt-fill],[data-opt-tilebg],[data-opt-utilebg],[data-opt-num="rad"],[data-opt-num="gapx"]', HEAD = '[data-opt-cathdbg],[data-opt-reghdbg],[data-opt-num="chdr"],[data-opt-num="rhdg"]';

    /* ── A. Advanced look keeps Page, Bars and Sliders ── */
    await open('Look'); await shot('look'); const cap = await pg.evaluate(() => document.querySelector('#optLook .olb-s').textContent);
    ok('the row on Look says what is behind it now', cap === 'Layout, colours, bars and sliders', cap);
    await tap('#optLook'); const pa = await areas(); await shot('advanced');
    ok('Advanced look: Page, Bars and Sliders, Page first', await title() === 'Advanced look' && pa === 'Page*,Bars,Sliders', pa);
    const s = [], stray = []; for (const a of ['page', 'bars', 'sheets']) { await tap(`[data-lk-area="${a}"]`); s.push(await sects()); stray.push(await seen(TILE + ',' + HEAD)); }
    ok('…with exactly their sections, and no tile or heading setting on any', s.join('|') === 'Layout & motion,Colour|Bars and overlays|Sliders' && stray.join() === '0,0,0', JSON.stringify([s, stray]));
    await tap('#lookBack'); ok('…and Back goes to Look', await title() === 'Look', await title());

    /* ── B. Shopping › Tiles › Advanced tile look ── */
    await open('Shopping'); await pg.evaluate(() => document.querySelector('#optTileLook').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(200); await shot('shopping');
    const near = await pg.evaluate(() => { const v = e => e.getClientRects().length > 0, k = [...document.querySelectorAll('.optgrpbody[data-sc="Shopping"] > *')].filter(v), i = k.findIndex(e => e.id === 'optTileLook'); return { i, last: k[i].classList.contains('cdend'), next: k[i + 1].textContent.trim(), card: k.slice(0, i).every((e, j) => !j || !e.classList.contains('cdtop')) }; });
    ok('Advanced tile look is the last row of the Tiles card', near.i > 0 && near.last && near.card && near.next === 'Your shop', JSON.stringify(near));
    const y0 = (await at()).y; await tap('#optTileLook'); const b1 = await at(); await shot('tile-tiles');
    ok('it opens a page of its own: Tiles, then Headings', b1.title === 'Advanced tile look' && b1.back && b1.y === 0 && await areas() === 'Tiles*,Headings', JSON.stringify([b1, await areas()]));
    const n1 = [await sects(), await seen(TILE), await seen(HEAD)]; await tap('[data-lk-area="heads"]'); await shot('tile-heads'); const n2 = [await sects(), await seen(TILE), await seen(HEAD)];
    ok('…each area with its own settings only', n1[0] === 'Tile colours and shape' && n1[1] > 20 && n1[2] === 0 && n2[0] === 'Category headings' && n2[1] === 0 && n2[2] > 20, JSON.stringify([n1, n2]));
    await tap('#lookBack'); const b2 = await at(); ok('Back goes to Shopping, at the same place', b2.title === 'Shopping' && Math.abs(b2.y - y0) <= 2, `${y0} → ${b2.y} ${b2.title}`);
    await open('Look'); await tap('#optLook'); const pa2 = await areas(); await open('Shopping'); await tap('#optTileLook'); const ta2 = await areas();
    ok('each page opens on an area of its own after the other was used', pa2 === 'Page*,Bars,Sliders' && ta2 === 'Tiles*,Headings', JSON.stringify([pa2, ta2]));

    /* ── C. what is set there is part of the look ── */
    const rad = () => pg.evaluate(() => document.querySelector('[data-opt-num="rad"]').closest('.numcell').querySelector('.numval').textContent.trim());
    const r0 = await rad(); await tap('[data-opt-num="rad"][data-opt-delta="1"]'); const r1 = await rad(); await tap('[data-opt-fill="full"]');
    ok('a tile setting works, and the page stays', r1 !== r0 && await ls('ml_fill') === 'full' && await title() === 'Advanced tile look', JSON.stringify([r0, r1, await ls('ml_fill')]));
    await tap('[data-lk-area="heads"]'); await pg.evaluate(() => document.querySelector('[data-opt-cathdbg="blue"]').click()); await pg.waitForTimeout(400);
    await open('Look'); ok('…it counts as “Your own” look', await pg.evaluate(() => !!document.querySelector('[data-style-own].on')), '');
    await tapReload('#styleReset'); await open('Shopping'); await tap('#optTileLook'); const r2 = await rad();
    ok('…and Reset look takes it away', r2 === r0 && await ls('ml_fill') === 'empty' && !(await ls('ml_cathdbg')), JSON.stringify([r2, await ls('ml_fill'), await ls('ml_cathdbg')]));

    /* ── D. the app's own reload, and the search ── */
    await tap('[data-lk-area="heads"]'); await pg.evaluate(() => sessionStorage.setItem('ml_backto', JSON.stringify({ pg: 'Shopping', look: true, area: 'heads', folds: [], y: 0, ly: 0 })));
    await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2500); const d1 = await at();
    ok('an update taken there comes back to it, on the same area', d1.title === 'Advanced tile look' && await areas() === 'Tiles,Headings*', JSON.stringify([d1.title, await areas()]));
    await tap('#lookBack'); ok('…and Back still goes to Shopping', await title() === 'Shopping', await title());
    await home(); const find = async q => { await pg.fill('#optSearch', q); await pg.waitForTimeout(400); return pg.evaluate(() => [...document.querySelectorAll('.optsect')].filter(e => e.getClientRects().length).map(e => { const g = e.querySelector('.optlayertag'); return e.dataset.sect + (g ? ' · ' + g.textContent : ''); })); };
    const f1 = await find('tile roundness'), f2 = await find('category headings'); await shot('search'); const f3 = await find('bottom bar'), f4 = await find('convert amounts');
    ok('the search finds them, and says they are on Advanced tile look', f1.join() === 'Tile colours and shape · Advanced tile look' && f2.includes('Category headings · Advanced tile look') && f3.includes('Bars and overlays · Advanced look'), JSON.stringify([f1, f2, f3]));
    ok('…and Convert amounts under Planning', f4.join() === 'Planning', JSON.stringify(f4));

    /* ── E. Convert amounts ── */
    await open('Planning'); await shot('planning'); const pl = await pg.evaluate(() => [...document.querySelectorAll('.optgrpbody[data-sc="Planning"] > .optrow')].filter(e => e.getClientRects().length).map(e => e.querySelector('.optlabel').childNodes[0].textContent.trim()).join());
    ok('Planning: Meal slots, Convert amounts, Recipes from other apps', pl === 'Meal slots,Convert amounts,Recipes from other apps', pl);
    await tap('[data-opt-units="imperial"]'); const u = await pg.evaluate(() => document.querySelector('[data-opt-units="imperial"]').classList.contains('on')); await open('Shopping');
    ok('…a pick is kept, and it is not in Shopping any more', u && await seen('[data-opt-units]') === 0 && await pg.evaluate(() => document.querySelectorAll('[data-opt-units]').length) === 3, String(u)); 

    /* ── E2. Account ── */
    await open('Account'); await pg.evaluate(() => document.querySelector('#optBackup').scrollIntoView({ block: 'center' })); await shot('account');
    const ac = await pg.evaluate(() => { const g = []; for (const k of document.querySelectorAll('.optgrpbody[data-sc="Account"] > .optcell')) { if (!k.getClientRects().length) continue; const n = (k.querySelector('.optsname, .optlabel, .olb-t > span') || k).childNodes[0].textContent.trim(); if (k.classList.contains('cdtop')) g.push([n]); else g[g.length - 1].push(n); } return g; });
    ok('Account: Backup is one card, sharing and saving first, then the ways to restore', JSON.stringify(ac[ac.length - 2]) === '["Backup","Share the list as text","Save a backup file","Restore from this phone","Restore from online","Restore from a file"]', JSON.stringify(ac));
    ok('…and Privacy is the last, ending with Leave or erase', JSON.stringify(ac[ac.length - 1]) === '["Privacy","What the app keeps, and where","Leave or erase"]' && ac.length === 5, JSON.stringify(ac[ac.length - 1]));
    await pg.evaluate(() => scrollTo(0, 9999)); await pg.waitForTimeout(200); await shot('account-end');
    await tap('.optgo[data-optgo="Leave or erase"]'); await shot('erase'); const er = await pg.evaluate(() => [...document.querySelectorAll('.optdanger .optaction')].filter(e => e.getClientRects().length).map(e => e.id).join());
    ok('Leave or erase opens its page, with its four buttons, and Back is Account', await title() === 'Leave or erase' && er === 'optLeave,optEmpty,optForget,acctDel', er); await tap('#lookBack'); ok('…', await title() === 'Account', await title());
    await home(); const dng = async q => { await find(q); return pg.evaluate(() => [...document.querySelectorAll('.optdanger .optaction')].filter(e => e.getClientRects().length).length); };
    const q1 = await dng('leave or erase'), q2 = await dng('delete my account'); await find('restore'); const q3 = await pg.evaluate(() => [...document.querySelectorAll('#optRestoreFile')].filter(e => e.getClientRects().length).length); await pg.fill('#optSearch', ''); await pg.waitForTimeout(300);
    ok('the search finds Leave or erase by its name, one of its buttons by its own, and Restore', q1 === 4 && q2 === 1 && q3 === 1, JSON.stringify([q1, q2, q3]));

    /* ── F. French, dark, narrow; and the extra off ── */
    await pg.evaluate(() => { localStorage.setItem('ml_lang', 'fr'); localStorage.setItem('ml_theme', 'dark'); }); await pg.setViewportSize({ width: 360, height: 760 }); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2200);
    await open('Shopping'); const fr = await pg.evaluate(() => document.querySelector('#optTileLook').innerText.replace(/\n+/g, ' / ')); await pg.locator('#optTileLook').scrollIntoViewIfNeeded(); await shot('fr-shopping'); await tap('#optTileLook'); await shot('fr-tile'); const ft = [await title(), await areas()];
    ok('French has the words', fr === 'Apparence avancée des tuiles / Couleurs et forme des tuiles et des titres de catégorie' && ft.join() === 'Apparence avancée des tuiles,Tuiles*,Titres', JSON.stringify([fr, ft]));
    await open('Account'); await pg.evaluate(() => scrollTo(0, 9999)); await pg.waitForTimeout(200); await shot('fr-account');
    await pg.evaluate(() => localStorage.setItem('ml_noextras', '1')); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2200);
    await open('Shopping'); ok('with the extra off, Advanced tile look is not offered and nothing of it is drawn', await pg.evaluate(() => !document.querySelector('#optTileLook,[data-opt-tilebg],[data-opt-cathdbg]')), '');
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
