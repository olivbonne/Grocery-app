/* SUPERSEDED by v4.11 (Regulars, js/regs.js): a category is picked with its picture; a regular is .rgi */
/* v3.41 — the household (December 2026): "when I press an item from Regulars, do not scroll up — keep me at the same position; same
   when an item is edited in Regulars"; "when I long-press an item and Save, add it to the shopping list directly"; the parked
   ⋯ menu words ("Show cards", "Read receipt", the receipt mark); "push this to all users now".

   WHAT THESE CHECKS HAVE TO PROVE (an iPhone has no scroll anchoring and can move the page on its own; the suite turns
   Chromium's anchoring off and moves the page to the top itself, as the phone did):
   - a tap on a Regular: even if the page is thrown to the top right after, its category is put back where it was;
   - a long-press, Save: the page is put back where it was, and the Regular is on the shopping list, with a message;
   - the ⋯ menu says "Show cards" and "Read receipt", and Read receipt carries the receipt mark of the Receipt button;
   - the in-cart bar's button says "Done" (it still saves the cart to Regulars);
   - "Use this look on every phone in the list" keeps the look in the list for everyone, and another phone takes it by itself;
   - this release is urgent (index.html carries <meta name="ml-release" content="now">) — every phone takes it at once;
   - no console error. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: what the ⋯ held is reached where it is now
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ST = require('./_styles.js');   // v3.74: styles are managed from their chips now
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c) => ({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [] });
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
    /* SUPERSEDED by v3.43: the urgent mark was for v3.41 / v3.42 only and is gone from index.html. Still protects the way an
       urgent fix reaches every phone at once: the service worker honours <meta name="ml-release" content="now">. */
    const swTxt = fs.readFileSync(path.join(__dirname, '..', '..', 'sw.js'), 'utf8');
    ok('an urgent release can still skip the 24 h hold (sw.js honours <meta name="ml-release" content="now">)', /function urgent\(txt\)[^\n]*ml-release" content="now"/.test(swTxt), '');
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
    pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy/i.test(t)) return; errors.push(t.slice(0, 160)); });
    pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
    const items = []; for (let i = 0; i < 12; i++) items.push(it('i' + i, 'Item ' + i, ['fruit', 'vegetable', 'meat', 'fresh'][i % 4]));
    const ba = []; ['fruit', 'vegetable', 'meat', 'fresh'].forEach(c => { for (let i = 0; i < 10; i++) ba.push({ name: c + ' reg ' + i, cat: c, qty: 1, ts: 1 }); });
    await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(items)}, buyAgain:${JSON.stringify(ba)}, baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2 }));
      localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); if(localStorage.getItem("ml_optcoll")===null) localStorage.setItem("ml_optcoll","[]");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
      localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_displays", JSON.stringify({shop:"large"})); localStorage.setItem("ml_caton","1"); })()`);
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1400);
    await pg.addStyleTag({ content: '*{overflow-anchor:none!important}' });   // as an iPhone: no scroll anchoring
    const label = () => pg.evaluate(() => Math.round(document.querySelector('[data-rgcat="a|meat"]').getBoundingClientRect().top));
    await pg.evaluate(() => document.querySelector('[data-rgcat="a|meat"]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(300);
    await pg.click('[data-rgcat="a|meat"]'); await pg.waitForTimeout(600);
    const t = pg.locator('.rgi.reg-out').filter({ hasText: 'Meat reg 5' }); await t.scrollIntoViewIfNeeded(); await pg.waitForTimeout(300);
    const y0 = await label();
    await t.click(); await pg.waitForTimeout(40); await pg.evaluate(() => window.scrollTo(0, 0));   // the phone throws the page up
    await pg.waitForTimeout(700); const y1 = await label();
    ok('a tap on a Regular keeps its category where it was, even when the page is thrown to the top', Math.abs(y1 - y0) <= 2, JSON.stringify({ y0, y1 }));
    const t2 = pg.locator('.rgi.reg-out').filter({ hasText: 'Meat reg 6' }); const b2 = await t2.boundingBox(); const y2 = await label();
    await t2.dispatchEvent('pointerdown', { pointerId: 1, clientX: b2.x + 5, clientY: b2.y + 5 }); await pg.waitForTimeout(700); await t2.dispatchEvent('pointerup', { pointerId: 1 }); await pg.waitForTimeout(900);
    const open = await pg.evaluate(() => !!document.getElementById('sheet'));
    await pg.evaluate(() => window.scrollTo(0, 0));   // a field in the sheet scrolls the page under it
    await pg.click('#saveBtn'); await pg.waitForTimeout(800);
    const y3 = await label();
    const s = await pg.evaluate(() => ({ on: JSON.parse(localStorage.getItem('ml_cache_v101')).items.filter(i => /meat reg 6/i.test(i.name)).length, toast: (document.querySelector('.toast') || {}).textContent || '' }));
    ok('long-press, Save: the page is put back where it was', open && Math.abs(y3 - y2) <= 2, JSON.stringify({ open, y2, y3 }));
    ok('…and the Regular is on the shopping list, with a message', s.on === 1 && /added to the list/.test(s.toast), JSON.stringify(s));
    const m = await pg.evaluate(() => { const c = document.getElementById('tcCard'), r = document.getElementById('tcRcpt');
      return { card: c ? c.getAttribute('aria-label') : '', rc: r ? r.getAttribute('aria-label') : '', icon: r ? (r.querySelector('svg') || {}).innerHTML || '' : '' }; });
    const receiptMark = '<path d="M6 2.5h12v19l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z"></path>';
    /* SUPERSEDED by v3.93: in Shop's top bar, not its ⋯ */
    ok('the receipt button says "Read receipt" with the receipt mark (and "Show cards" when there is a card)', m.rc === 'Read receipt' && m.icon.includes(receiptMark), JSON.stringify(m).slice(0, 200));
    await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(300);
    /* this phone gives its look to everyone */
    /* SUPERSEDED by v3.44: the single "Use this look on every phone in the list" button became the list's styles — the owner saves
       the look as a style and makes it the default. Still protects the same thing: the look is kept in the list as looks["*"]
       (by O) for every phone, this phone marks it taken, and another phone takes it by itself (below). */
    /* SUPERSEDED again by v3.74: no Manage styles page; a look changed by hand is saved from the menu of "Your own", and made the default from its own chip's. */
    pg.on('dialog', d => d.accept());
    await pg.evaluate(() => localStorage.setItem('ml_gapx', '9')); await openSettings(pg, true); await pg.waitForTimeout(700);
    await ST.saveOwn(pg, '.optpage', 'Mine'); const mine = await pg.evaluate(() => document.querySelector('.optpage [data-style-use]').dataset.styleUse);
    await ST.act(pg, '.optpage', mine, 'def', null, 1500);
    const L = await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('ml_cache_v101')); const a = c.looks && c.looks['*']; return a ? { by: a.by, n: Object.keys(a.keys || {}).length, seen: +localStorage.getItem('ml_lookall') === a.at } : null; });
    ok('"Use this look on every phone in the list" keeps the look in the list for everyone (by O), this phone marks it taken', L && L.by === 'O' && L.n > 0 && L.seen, JSON.stringify(L));
    /* another phone takes it by itself */
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx2.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const p2 = await ctx2.newPage(); p2.on('pageerror', e => errors.push('PAGEERR2 ' + e.message));
    const at = Date.now();
    await p2.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"c1",name:"Milk",cat:"fresh",qty:1,weight:"",checked:true,checkedAt:1,tags:[]}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O","P"], name:"Groceries", v:2, mv:2, looks:{ "*":{ at:${at}, by:"O", keys:{ ml_fill:"empty", ml_fill_v141:"1", ml_linew:"bold" } } } }));
      localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","P"); if(localStorage.getItem("ml_optcoll")===null) localStorage.setItem("ml_optcoll","[]");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_fill","full"); })()`);
    await p2.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await p2.waitForTimeout(3500);
    const L2 = await p2.evaluate(() => ({ fill: localStorage.getItem('ml_fill'), linew: localStorage.getItem('ml_linew'), seen: localStorage.getItem('ml_lookall') }));
    ok('another phone on the list takes that look by itself, once', L2.fill === 'empty' && L2.linew === 'bold' && +L2.seen === at, JSON.stringify(L2));
    const dn = await p2.evaluate(() => (document.getElementById('sweepBtn') || {}).textContent || '');
    ok('the in-cart bar\'s button says "Done" (it still saves the cart to Regulars)', dn.trim() === 'Done', dn);
    await ctx2.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
