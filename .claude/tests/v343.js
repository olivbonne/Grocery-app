/* SUPERSEDED by v4.11 (Regulars, js/regs.js): a category is picked with its picture; a regular is .rgi */
/* v3.43 — the household (December 2026): "after undoing an item taken off the list, when the undo message disappears the list
   jumps back up; the '“item” taken off the list — Undo' message is jittery, moving slightly up and down while removing items
   from Regulars; remove the undo when an item is taken off the list: not useful"; "all my cards disappeared and the appearance
   looks right, so add a card backup".

   WHAT THESE CHECKS HAVE TO PROVE:
   - a tap on a Regular that is on the list takes it off with no message and no Undo;
   - a message already on screen does not slide in again (nor move) when the page is redrawn under it;
   - the cards get a second copy on the phone (IndexedDB, ml-cards › copy) as soon as the app starts and on every change;
   - when ml_cards comes back empty while the copy has cards, the app puts them back by itself and says so;
   - cards deleted on purpose stay deleted (the copy follows every change);
   - Settings › Your data saves a copy as a file (JSON, the numbers, kind "market-list-cards") and brings cards back from one,
     without doubles; a file that is not such a copy is refused with a word;
   - the urgent-release mark is gone (it was for v3.41 / v3.42 only);
   - no console error. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: what the ⋯ held is reached where it is now
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c) => ({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [] });
const CARDS = [{ id: "c1", name: "Woolworths Rewards", num: "9300601234567" }, { id: "c2", name: "Coles flybuys", num: "6014359000123456" }];
(async () => {
  const [port] = process.argv.slice(2); const errors = []; let browser;
  try {
    const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
    ok('the urgent-release mark is gone (it was for v3.41 and v3.42 only)', !/<meta name="ml-release"/.test(html), '');
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
    pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy/i.test(t)) return; errors.push(t.slice(0, 160)); });
    pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
    const items = [it('i0', 'Meat reg 1', 'meat'), it('i1', 'Meat reg 2', 'meat'), it('i2', 'Milk', 'fresh')];
    const ba = []; ['fruit', 'meat'].forEach(c => { for (let i = 0; i < 8; i++) ba.push({ name: c + ' reg ' + i, cat: c, qty: 1, ts: 1 }); });
    await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
      localStorage.setItem("ml_cards", ${JSON.stringify(JSON.stringify(CARDS))});
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(items)}, buyAgain:${JSON.stringify(ba)}, baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2 }));
      localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); if(localStorage.getItem("ml_optcoll")===null) localStorage.setItem("ml_optcoll","[]");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_caton","1"); })()`);
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1800);
    const copy = () => pg.evaluate(() => new Promise(res => { const r = indexedDB.open('ml-cards'); r.onerror = () => res('ERR');
      r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('copy')) { db.close(); return res('NOSTORE'); }
        const g = db.transaction('copy').objectStore('copy').get('cards'); g.onsuccess = () => { db.close(); res(g.result === undefined ? null : g.result); }; g.onerror = () => { db.close(); res('ERR'); }; }; }));
    const c0 = await copy();
    ok('the cards get a second copy on the phone as soon as the app starts', typeof c0 === 'string' && JSON.parse(c0).length === 2, String(c0).slice(0, 80));
    /* 1 — taking a Regular off the list: no message */
    await pg.evaluate(() => { const s = document.querySelector('[data-rgcat="a|meat"]'); if (s) s.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(300);
    /* v3.46 (test bug, CI): an element handle goes stale when a render rebuilds the markup between finding and clicking it — a locator finds it again */
    const lab = pg.locator('[data-rgcat="a|meat"]').first(); if (await lab.count()) { await lab.click(); await pg.waitForTimeout(500); }
    const rm = pg.locator('[data-reg-rm]').first(); await rm.scrollIntoViewIfNeeded(); await rm.click(); await pg.waitForTimeout(400);
    const t1 = await pg.evaluate(() => ({ toast: !!document.getElementById('toast'), undo: !!document.getElementById('undoBtn'), n: JSON.parse(localStorage.getItem('ml_cache_v101')).items.length }));
    ok('a tap on a Regular on the list takes it off with no message and no Undo', !t1.toast && !t1.undo && t1.n === 2, JSON.stringify(t1));
    /* 2 — a message already showing stays still when the page is redrawn */
    const t2 = pg.locator('.rgi.reg-out').first(); const b2 = await t2.boundingBox();
    await t2.dispatchEvent('pointerdown', { pointerId: 1, clientX: b2.x + 5, clientY: b2.y + 5 }); await pg.waitForTimeout(700); await t2.dispatchEvent('pointerup', { pointerId: 1 }); await pg.waitForTimeout(700);
    await pg.click('#saveBtn'); await pg.waitForTimeout(400);   // "“X” saved and added to the list"
    const s1 = await pg.evaluate(() => { const e = document.getElementById('toast'); return e ? { top: Math.round(e.getBoundingClientRect().top), anim: e.style.animationName } : null; });
    await pg.locator('.rgi.reg-out').nth(1).click(); await pg.waitForTimeout(150);   // a redraw under the message
    const s2 = await pg.evaluate(() => { const e = document.getElementById('toast'); return e ? { top: Math.round(e.getBoundingClientRect().top), anim: e.style.animationName } : null; });
    ok('a message already on screen does not slide in again, nor move, when the page is redrawn', s1 && s2 && s2.anim === 'none' && s2.top === s1.top, JSON.stringify({ s1, s2 }));
    /* 3 — the cards come back by themselves when they go missing */
    await pg.evaluate(() => localStorage.setItem('ml_cards', '[]'));
    await pg.reload({ waitUntil: 'domcontentloaded' });
    let r3 = null; for (let k = 0; k < 20; k++) { await pg.waitForTimeout(100);   // the message shows for 1.7 s once the copy is read
      r3 = await pg.evaluate(() => ({ n: JSON.parse(localStorage.getItem('ml_cards') || '[]').length, toast: (document.getElementById('toast') || {}).textContent || '' }));
      if (/brought back/.test(r3.toast)) break; }
    ok('cards gone from the phone\'s storage come back from the copy by themselves, with a word', r3.n === 2 && /2 cards brought back/.test(r3.toast), JSON.stringify(r3));
    /* 4 — a copy as a file */
    const openData = async () => { await openSettings(pg, true); await pg.waitForTimeout(800); };
    await openData();
    const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 6000 }), pg.evaluate(() => document.getElementById('optCardsCopy').click())]);
    const fileTxt = fs.readFileSync(await dl.path(), 'utf8'); let fo = null; try { fo = JSON.parse(fileTxt); } catch (e) {}
    ok('Save a copy of my cards gives a file with the cards and their numbers', fo && fo.kind === 'market-list-cards' && fo.cards.length === 2 && fo.cards[0].num === '9300601234567' && /^market-list-cards-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()), dl.suggestedFilename());
    const tmp = path.join(path.dirname(await dl.path()), 'cards-copy.json'); fs.writeFileSync(tmp, fileTxt);
    /* 5 — deleted on purpose stays deleted */
    const delAll = async () => { for (let k = 0; k < 2; k++) {
      await pg.evaluate(() => document.getElementById('cartNav') && document.getElementById('cartNav').click()); await pg.waitForTimeout(600);
      await pg.click('#tcCard'); await pg.waitForTimeout(600);
      const pick = pg.locator('[data-card-pick]').first(); if (await pick.count()) { await pick.click(); await pg.waitForTimeout(500); }   // a locator (v3.46): see above
      await pg.click('[data-card-edit]'); await pg.waitForTimeout(500); await pg.click('#ceDel'); await pg.waitForTimeout(500);
      await pg.evaluate(() => { const c = document.getElementById('cardClose'); if (c) c.click(); }); await pg.waitForTimeout(300); } };
    await delAll(); await pg.waitForTimeout(500);
    const c5 = await copy();
    await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2000);
    const n5 = await pg.evaluate(() => JSON.parse(localStorage.getItem('ml_cards') || '[]').length);
    ok('cards deleted on purpose stay deleted (the copy follows every change)', c5 === '[]' && n5 === 0, JSON.stringify({ c5, n5 }));
    /* 6 — bring them back from the file, then again: no doubles; a wrong file is refused */
    await openData();
    const back = async (file) => { const [fc] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 6000 }), pg.evaluate(() => document.getElementById('optCardsBack').click())]);
      await fc.setFiles(file); await pg.waitForTimeout(800);
      return pg.evaluate(() => ({ n: JSON.parse(localStorage.getItem('ml_cards') || '[]').length, toast: (document.getElementById('toast') || {}).textContent || '' })); };
    const b1 = await back(tmp);
    ok('Bring back cards from a copy puts them back, with a word', b1.n === 2 && /2 cards brought back/.test(b1.toast), JSON.stringify(b1));
    await pg.waitForTimeout(1900);
    const b2r = await back(tmp);
    ok('…and the same copy again adds no doubles', b2r.n === 2 && /already on this phone/.test(b2r.toast), JSON.stringify(b2r));
    await pg.waitForTimeout(1900);
    const bad = path.join(path.dirname(tmp), 'not-cards.json'); fs.writeFileSync(bad, JSON.stringify({ items: [] }));
    const b3 = await back(bad);
    ok('a file that is not a copy of the cards is refused with a word', b3.n === 2 && /isn.t a copy of your cards/.test(b3.toast), JSON.stringify(b3));
    await ctx.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
