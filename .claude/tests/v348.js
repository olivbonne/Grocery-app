/* v3.48 — the household (December 2026): "The save on this phone slot looks superfluous: doing same as styles... go ahead
   with reorganise the settings... the advanced looks should [be] a feature that could be paid for in future."

   WHAT THESE CHECKS HAVE TO PROVE:
   - everyday Settings is seven sections, in order: Look, Shopping, Adding & planning, Prices & cards, Lists & people,
     Your data, Help — and the Styles section is not among them;
   - Look holds "Tiles" (was Quick look), Convert amounts, "Manage styles" and "Advanced look"; there is no Location row
     (Auto-detect in Store turns location on) and the receipt row is "Offer to read the receipt after a shop" and works;
   - (until v3.74, when the page went) "Manage styles" opens its own page, titled Styles, with ‹ back, only the Styles section and no search box; ‹ returns to
     the seven sections; Reset look (v3.74; was a ready look) puts the default style on, and the reload that puts it on comes
     back to the Styles page (it used to drop the person on the list);
   - styles kept on this phone (ml_mystyles, v3.47) become the list's styles, once: a look the list already has is not
     doubled, a clashing name gets a number, the phone that followed one follows the list's, the old keys are removed;
   - with the extras off (ml_noextras = "1") the Advanced look button is locked and says why, its sections are not drawn,
     and Manage styles still works;
   - ml_noextras is in both exclude lists; the new words have their French; no console error.

   TEST-BUG NOTES CARRIED FORWARD: v2.00 the seed returns early once seeded; v2.10 seed ml_appmig163. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ST = require('./_styles.js');   // v3.74: styles are managed from their chips now
const ROOT = path.resolve(__dirname, '..', '..');
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const BSTUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const T = 1765000000000, MKT = { ml_fill_v141:'1', ml_fill:'empty' }, BOLD = { ml_fill_v141:'1', ml_linew:'bold' };
const DOC = () => ({ items:[{ id:'i1', name:'Milk', cat:'fresh', qty:1, weight:'', checked:false, tags:[] }], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:['O','P'], name:'Groceries', v:2,
  looks:{ '#styles':{ at:T, by:'O', def:'m', list:[{ id:'m', name:'Market', keys:MKT, at:T, by:'O' }, { id:'b', name:'Bold', keys:BOLD, at:T, by:'P' }] }, '*':{ at:T, by:'O', keys:MKT } } });
const seed = (extra) => `(() => {
  if(localStorage.getItem("t_seeded")) return; localStorage.setItem("t_seeded","1");
  const c = ${JSON.stringify(DOC())}; c.mv = 2; localStorage.setItem("ml_cache_v101", JSON.stringify(c));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); if(localStorage.getItem("ml_optcoll")===null) localStorage.setItem("ml_optcoll","[]");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_fill_v141","1"); localStorage.setItem("ml_installhint","1");
  ${extra || ''}
})()`;
const SEVEN = ["Look","Shopping","Planning","Account","Help"]; /* SUPERSEDED by v3.74: five sections (Look, Shopping, Planning, Account, Help). Still protects the same */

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
      pg.on('dialog', d => d.accept());
      await pg.addInitScript(seed(extra)); await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await pg.waitForTimeout(2500); };
    const ls = k => pg.evaluate(k => localStorage.getItem(k), k);
    const settings = async () => { await openSettings(pg, true); await pg.waitForTimeout(700); };
    const view = () => pg.evaluate(() => { const vis = e => !!e && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
      const title = document.querySelector('.title.disp'); return { title:title ? title.textContent.trim() : '', back:!!document.querySelector('#lookBack'), search:vis(document.querySelector('.optsearch')),
        names:[...document.querySelectorAll('.optsect')].filter(vis).map(b => b.dataset.sect),
        look:[...document.querySelectorAll('.optgrpbody')].filter(g => g.previousElementSibling && g.previousElementSibling.dataset && g.previousElementSibling.dataset.sect === 'Look')
          .flatMap(g => [...g.querySelectorAll('.optlabel, .optlookbtn .olb-t > span:first-child')].map(l => l.textContent.trim())),
        labels:[...document.querySelectorAll('.optlabel')].filter(vis).map(l => l.textContent.trim()) }; });
    const tap = async sel => { await pg.evaluate(s => document.querySelector(s).click(), sel); await pg.waitForTimeout(600); };

    /* 1. the seven sections */
    await mk();
    await settings();
    let v = await view();
    ok('everyday Settings is seven sections, in order, the Styles section not among them', JSON.stringify(v.names) === JSON.stringify(SEVEN), JSON.stringify(v.names));
    ok('Look holds the styles, the tiles and Advanced look, and not Convert amounts; no "Quick look"', /* SUPERSEDED by v3.92: the tiles are on Look again, a row for each page */ ['Style', 'Items on Shop', 'Recipes on Plan', 'Advanced look'].every(l => v.look.some(r => r.startsWith(l))) && ['Convert amounts' /* SUPERSEDED by v3.75: in Planning */].every(l => v.labels.some(r => r.startsWith(l)) && !v.look.some(r => r.startsWith(l))) && !v.look.some(r => /^Quick look/.test(r)), JSON.stringify(v.look));
    /* SUPERSEDED by v3.77: shorter, in the household's words */ ok('no Location row; the receipt row is "Read the receipt after a shop"', !v.labels.some(l => /^Location/.test(l)) && v.labels.some(l => /^Read the receipt after a shop/.test(l)), JSON.stringify(v.labels.filter(l => /Location|receipt/i.test(l))));
    await pg.evaluate(() => localStorage.setItem('ml_useloc', '0')); await pg.reload({ waitUntil:'domcontentloaded' }); await pg.waitForTimeout(2200); await settings();
    await tap('#optShops');   /* SUPERSEDED by v4.11 (Your shops): the switch is Find my shop by itself */
    const loc0 = await ls('ml_useloc');
    await tap('#shAuto'); await tap('#shBack');
    ok('Store › Auto-detect turns location on', loc0 !== '1' && await ls('ml_useloc') === '1', JSON.stringify({ loc0, loc1:await ls('ml_useloc') }));
    await tap('[data-opt-rcptask="0"]');
    const r0 = await ls('ml_rcptask'); await tap('[data-opt-rcptask="1"]');
    ok('the receipt row works (Off, then On)', r0 === '0' && await ls('ml_rcptask') === '1', JSON.stringify({ r0, r1:await ls('ml_rcptask') }));

    /* 2. the styles, on Look. SUPERSEDED by v3.74 (the household: "For style, why do we need another screen?"): the Manage styles page is gone, with its title, its
       Back and its "Save my look as a style". Still protects: what puts a look on brings the person back to where they tapped it. */
    ok('no Manage styles page: the chips and Reset look are on Look', await pg.evaluate(() => !document.querySelector('#optStyles,#styleSave,#styleBox,[data-preset],#optAppFactory') && !!document.querySelector('.optgrpbody[data-sc="Look"] #styleReset') && !!document.querySelector('.optgrpbody[data-sc="Look"] .stylechips')), '');
    await pg.evaluate(() => { localStorage.setItem('ml_accent', 'black'); document.querySelector('#styleReset').click(); }); await pg.waitForTimeout(2800);
    const my = JSON.parse(await ls('ml_mystyle') || '{}');
    ok('Reset look takes a change made by hand away: the default style, followed', my.id === '' && my.h !== 'own' && await ls('ml_accent') === null, JSON.stringify({ my, acc:await ls('ml_accent') }));
    v = await view();
    ok('…and Settings is still open after the look is put on', v.title === 'Settings' && JSON.stringify(v.names) === JSON.stringify(SEVEN), JSON.stringify({ t:v.title, n:v.names }));

    /* 3. styles kept on this phone become the list's */
    const MINE = [{ id:'l:a', name:'Mine', keys:BOLD, at:T }, { id:'l:b', name:'Bold', keys:{ ml_fill_v141:'1', ml_theme:'dark' }, at:T }];
    await mk(`localStorage.setItem("ml_mystyles", ${JSON.stringify(JSON.stringify(MINE))}); localStorage.setItem("ml_mystyle", JSON.stringify({ id:"l:a", at:${T}, h:"", pend:0 })); localStorage.setItem("ml_appmig347","1");`);
    const list = (JSON.parse(await ls('ml_cache_v101') || '{}').looks || {})['#styles'] || { list:[] };
    const names = list.list.map(x => x.name), b2 = list.list.find(x => x.name === 'Bold 2');
    ok('this phone\'s styles became the list\'s: a look it already has is not doubled, a clashing name gets a number', names.join() === 'Market,Bold,Bold 2' && b2.by === 'O' && b2.keys.ml_theme === 'dark', JSON.stringify(list.list));
    ok('…the phone that followed one follows the list\'s matching style', JSON.parse(await ls('ml_mystyle')).id === 'b', await ls('ml_mystyle'));
    ok('…once: the old keys are gone and ml_appmig348 is set', await ls('ml_mystyles') === null && await ls('ml_appmig348') === '1', JSON.stringify({ m:await ls('ml_mystyles'), g:await ls('ml_appmig348') }));
    await pg.reload({ waitUntil:'domcontentloaded' }); await pg.waitForTimeout(2200);
    const again = ((JSON.parse(await ls('ml_cache_v101') || '{}').looks || {})['#styles'] || { list:[] }).list.map(x => x.name);
    ok('…and a second start moves nothing again', again.join() === 'Market,Bold,Bold 2', JSON.stringify(again));

    /* 4. the extras off */
    await mk(`localStorage.setItem("ml_noextras","1");`);
    await settings();
    const lk = await pg.evaluate(() => ({ locked:!!document.querySelector('#optLookLocked.optlocked'), open:!!document.querySelector('#optLook'), lookSects:document.querySelectorAll('[data-layer="look"]').length }));
    ok('extras off: Advanced look is a locked button, and its sections are not drawn', lk.locked && !lk.open && lk.lookSects === 0, JSON.stringify(lk));
    await tap('#optLookLocked');
    const toast = await pg.evaluate(() => { const t = document.getElementById('toast'); return t ? t.textContent.trim() : ''; });
    ok('…tapping it says why', /Advanced look will be an extra/.test(toast), toast);
    ok('…and the styles still work', (await ST.menuOf(pg, '.optpage', 'm')).acts === 'updown,del' && !!(await pg.$('#styleReset')), '');
    await pg.evaluate(() => { localStorage.removeItem('ml_noextras'); }); await pg.reload({ waitUntil:'domcontentloaded' }); await pg.waitForTimeout(2200);
    await settings();
    ok('extras on (the default): the Advanced look button opens', !!(await pg.$('#optLook')) && !(await pg.$('#optLookLocked')), '');

    /* 5. the source */
    const src = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8'), fr = fs.readFileSync(path.join(ROOT, 'js/i18n.js'), 'utf8');
    ok('ml_noextras is in both exclude lists', ['APP_EXCLUDE_BOOT', 'APP_EXCLUDE'].every(n => { const x = src.match(new RegExp('const ' + n + ' = (/.*/);')); return x && x[1].includes('ml_noextras'); }), '');
    const words = ['Manage styles', 'An extra — coming later', 'Planning', 'Account', 'Adding', 'Prices' /* SUPERSEDED by v4.11: Prices & cards is two, Prices and Membership */, 'Membership', 'Read the receipt after a shop', 'Tiles'];
    ok('the new words have their French', words.every(w => fr.includes(JSON.stringify(w) + ':')), words.filter(w => !fr.includes(JSON.stringify(w) + ':')).join());
    ok('the on-phone styles code is gone', !/function (localStyles|localStylesSet|slotsToStyles)\b|styleSaveLocal|LOCAL_MAX/.test(src), '');
  } catch (e) { errors.push('SUITE ' + (e && e.stack || e)); }
  finally { if(browser) await browser.close(); }
  ok('no console error', errors.length === 0, errors.slice(0, 4).join(' | '));
  let fail = 0; results.forEach(([n, c, x]) => { if(!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  → ' + x)); });
  console.log(fail ? `${fail} FAILED of ${results.length}` : `ALL ${results.length} PASSED`); process.exit(fail ? 1 : 0);
})();
