/* v3.50 — the household (December 2026): "In advance look rename sheet to sliders; remove 6 rows and choice so layout is on
   one row."

   WHAT THESE CHECKS HAVE TO PROVE:
   - Advanced look calls the sliding sheets "Sliders": the area button, the section, "Every slider", the "Slider" picker and
     its "Other sliders" choice — no "Sheet" word left in that area;
   - Layout › Rows and Choices offer Default, 1–5 and variable (no 6), each on ONE line at 390px wide;
   - a 6 chosen before becomes 5, so a button is lit;
   - the new words have their French and the old keys are gone; no console error.

   TEST-BUG NOTES CARRIED FORWARD: v2.00 the seed returns early once seeded; v2.10 seed ml_appmig163. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const BSTUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const seed = (extra) => `(() => {
  if(localStorage.getItem("t_seeded")) return; localStorage.setItem("t_seeded","1");
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{ id:'i1', name:'Milk', cat:'fresh', qty:1, weight:'', checked:false, tags:[] }], buyAgain:[], members:['O'], name:'Groceries', v:2, mv:2 }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); if(localStorage.getItem("ml_optcoll")===null) localStorage.setItem("ml_optcoll","[]");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_fill_v141","1"); localStorage.setItem("ml_installhint","1");
  ${extra || ''}
})()`;

(async () => {
  const [port] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium' });
    const ctx = await browser.newContext({ viewport:{ width:390, height:844 } });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body:BSTUB }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
    pg.on('console', m => { if(m.type() !== 'error') return; const t = m.text(); if(/Failed to load resource|Content Security Policy/i.test(t)) return; errors.push(t.slice(0, 160)); });
    pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
    await pg.addInitScript(seed('localStorage.setItem("ml_lk_edit_rows","6"); localStorage.setItem("ml_lk_edit_chcols","6");'));
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await pg.waitForTimeout(2500);
    const ls = k => pg.evaluate(k => localStorage.getItem(k), k);

    ok('a 6 chosen before becomes 5 (Rows and Choices)', await ls('ml_lk_edit_rows') === '5' && await ls('ml_lk_edit_chcols') === '5', JSON.stringify({ r:await ls('ml_lk_edit_rows'), c:await ls('ml_lk_edit_chcols') }));
    await pg.evaluate(() => document.querySelector('#setNav,#setNavL,#setNavP').click()); await pg.waitForTimeout(700);
    await pg.click('#optLook'); await pg.waitForTimeout(600);
    await pg.click('[data-lk-area="sheets"]'); await pg.waitForTimeout(500);
    const w = await pg.evaluate(() => { const vis = e => e.getClientRects().length > 0;
      const body = [...document.querySelectorAll('.optgrpbody')].find(g => vis(g) && g.dataset.layer === 'look');
      const txt = body ? body.innerText : '';
      return { btn:document.querySelector('[data-lk-area="sheets"]').textContent.trim(), sect:[...document.querySelectorAll('.optsect')].filter(vis).map(h => h.dataset.sect),
        subs:body ? [...body.querySelectorAll('.optsub')].map(s => s.textContent.trim()) : [], picker:[...document.querySelectorAll('.optlabel')].filter(vis).map(l => l.textContent.trim()).includes('Slider'),
        other:(document.querySelector('[data-lk-sheet="other"]') || {}).textContent, sheetWord:/\bsheets?\b/i.test(txt) }; });
    ok('the area is "Sliders": its button, its section, "Every slider", the "Slider" picker and "Other sliders"', w.btn === 'Sliders' && JSON.stringify(w.sect) === '["Sliders"]' && w.subs[0] === 'Every slider' && w.picker && /Other\s*sliders/.test(w.other || ''), JSON.stringify(w));
    ok('…and no "sheet" word is left in that area', !w.sheetWord, '');
    const lay = await pg.evaluate(() => [...document.querySelectorAll('.lklay')].map(g => ({ v:[...g.children].map(b => (b.getAttribute('data-lk-rows') || b.getAttribute('data-lk-chcols') || '').split('|')[1]),
      lines:new Set([...g.children].map(c => Math.round(c.getBoundingClientRect().top))).size, lit:[...g.children].filter(b => b.classList.contains('on')).map(b => b.textContent.trim()) })));
    ok('Rows and Choices offer Default, 1–5 and variable — no 6', lay.length === 2 && /* SUPERSEDED by v3.51: Edit item's Rows start with Classic ("d"), Variable being the default; still protects 1–5 and variable, no 6 */ lay.every((l, k) => JSON.stringify(l.v) === (k === 0 ? '["d","1","2","3","4","5","v"]' : '["","1","2","3","4","5","v"]')), JSON.stringify(lay));
    ok('…each on one line', lay.every(l => l.lines === 1), JSON.stringify(lay.map(l => l.lines)));
    ok('…and the 6 that became 5 is lit', lay.every(l => l.lit.join() === '5'), JSON.stringify(lay.map(l => l.lit)));

    const fr = fs.readFileSync(path.join(ROOT, 'js/i18n.js'), 'utf8');
    ok('the new words have their French; the old keys are gone', ['Sliders', 'Slider', 'Every slider', 'Other sliders'].every(k => fr.includes(JSON.stringify(k) + ':')) && !['Sheets', 'Sheet', 'Every sheet', 'Other sheets'].some(k => fr.includes(JSON.stringify(k) + ':')), '');
  } catch (e) { errors.push('SUITE ' + (e && e.stack || e)); }
  finally { if(browser) await browser.close(); }
  ok('no console error', errors.length === 0, errors.slice(0, 4).join(' | '));
  let fail = 0; results.forEach(([n, c, x]) => { if(!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  → ' + x)); });
  console.log(fail ? `${fail} FAILED of ${results.length}` : `ALL ${results.length} PASSED`); process.exit(fail ? 1 : 0);
})();
