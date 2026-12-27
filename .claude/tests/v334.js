/* v3.34 — the ⋯ menu's looks with pictures, and Group by category as one switch above them (the household, December 2026: "keep
   the 5 looks with a button to toggle between category on/off which changes the 5 looks directly, with category shown as a
   different colour than tile").

   WHAT THESE CHECKS HAVE TO PROVE:
   - the ⋯ menu: a Group by category switch (role switch, aria-checked) sits right above Look, with a line saying what it does;
     the five looks each show a picture and the short label (List, Simple, Comfy, Compact, Variable; the full name stays the
     aria-label); the chosen look is outlined;
   - with the switch on, every picture has grey category headings (--lkh) above the accent tiles (--lkt); off, none; flipping
     the switch flips the list's grouping, the line under it, and all five pictures, and the menu stays open;
   - Settings › Quick look shows the same five pictures, following the same setting;
   - the colours come from the theme: in Dark, the tiles' colour is the accent, not a fixed colour; the switch's on colour too;
   - the new words have their French; no console error. */
const { openSettings, openLook } = require('./_nav.js');   // SUPERSEDED by v3.96: what the ⋯ held is reached where it is now
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c) => ({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [] });
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    const fr = fs.readFileSync(path.join(ROOT, 'js', 'i18n.js'), 'utf8');
    ok('the new words have their French', ['"Comfy"' /* SUPERSEDED by v3.96: the switch's own line went with the ⋯'s row */].every(k => fr.includes(k + ':')), '');
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async (extra) => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
        localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify([it('1', 'Bananas', 'fruit'), it('2', 'Milk', 'fresh')])}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2 }));
        localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
        localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
        localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_displays", JSON.stringify({shop:"large"})); ${extra || ''} })()`);
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1400); return { ctx, pg }; };
    /* SUPERSEDED by v3.96: the looks and Group by category left the ⋯; they are in Settings › Look only. Still protects: the pictures, their short labels and full names, the
       chosen one outlined, and that they follow Group by category. */
    const menu = pg => pg.evaluate(() => { const btns = [...document.querySelectorAll('[data-opt-qlook]')];
      return { cat: (document.querySelector('[data-opt-caton].on') || { dataset: {} }).dataset.optCaton, labels: btns.map(b => b.querySelector('span').textContent), aria: btns.map(b => b.getAttribute('aria-label')),
        pics: btns.map(b => { const s = b.querySelector('svg.lookpic'); return s ? { tiles: s.querySelectorAll('[fill="var(--lkt)"]').length, heads: s.querySelectorAll('[fill="var(--lkh)"]').length } : null; }),
        on: btns.filter(b => b.classList.contains('on')).map(b => ({ id: b.dataset.optQlook, border: getComputedStyle(b).backgroundColor !== getComputedStyle(btns.find(x => !x.classList.contains('on'))).backgroundColor })) }; });

    let { ctx, pg } = await open('localStorage.setItem("ml_caton","1");');
    await openLook(pg); const m1 = await menu(pg);
    ok('the five looks show a picture and the short label; the full name is the aria-label; the chosen one stands out',
      m1.labels.join() === 'List,Simple,Comfy,Compact,Variable' && m1.aria[2] === 'Comfortable' && m1.pics.every(p => p && p.tiles >= 4) && m1.on.length === 1 && m1.on[0].id === 'comfy' && m1.on[0].border, JSON.stringify({ labels: m1.labels, aria: m1.aria, on: m1.on }));
    ok('grouped: every picture has grey headings above the tiles', m1.pics.every(p => p.heads === 2), JSON.stringify(m1.pics));
    if (out) await pg.screenshot({ path: out, clip: { x: 0, y: 0, width: 390, height: 560 } });
    await pg.click('[data-opt-caton="0"]'); await pg.waitForTimeout(500);
    const m2 = await menu(pg);
    ok('turning it off: every picture loses its headings', m1.cat === '1' && m2.cat === '0' && await pg.evaluate(() => localStorage.getItem('ml_caton')) === '0' && m2.pics.every(p => p.heads === 0 && p.tiles >= 4), JSON.stringify([m1.cat, m2.cat, m2.pics]));
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1200);
    await openSettings(pg, true); await pg.waitForTimeout(800);
    const s1 = await pg.evaluate(() => [...document.querySelectorAll('[data-opt-qlook]')].map(b => { const s = b.querySelector('svg.lookpic'); return { l: (b.querySelector('span') || {}).textContent, heads: s ? s.querySelectorAll('[fill="var(--lkh)"]').length : -1 }; }));
    ok('Settings › Quick look shows the same five pictures, following the setting (now one list: no headings)', s1.length === 5 && s1.every(x => x.heads === 0) && s1[2].l === 'Comfy', JSON.stringify(s1));
    await ctx.close();

    ({ ctx, pg } = await open('localStorage.setItem("ml_caton","1"); localStorage.setItem("ml_theme","dark");'));
    await openLook(pg);
    const c = await pg.evaluate(() => { const r = document.querySelector('svg.lookpic [fill="var(--lkt)"]'), sw = document.querySelector('.optsw:has([data-opt-caton="1"].on)'), probe = document.createElement('div'); probe.style.color = 'var(--accent)'; document.body.appendChild(probe);
      const acc = getComputedStyle(probe).color; probe.remove(); return { tile: getComputedStyle(r).fill, acc, sw: getComputedStyle(sw).backgroundColor }; });
    ok('in Dark the tiles and the switch take the theme\'s accent (no fixed colour)', c.tile === c.acc && c.sw === c.acc, JSON.stringify(c));
    await ctx.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
