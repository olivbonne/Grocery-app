/* v4.09 (O, 29 December 2026, on a call: "I had taken pictures of all the cards, and now I've added again the one for Flybuys … all the pictures are now gone"; "in the
   settings it would be nice to be able to add a card in there directly as well"; "is it also saving the picture or just the text"):

   WHAT THESE CHECKS HAVE TO PROVE:
   - the photo store fails to open at start (a stand-in for the 4-second limit, a blocked or a broken store), and a card is added then: at the next good start every
     card has its photo, the new one too, and the store still holds them (v4.08 fails this: it is the loss itself);
   - the store opening again a few seconds later, or when the app comes back to the front, brings the photos up with no restart;
   - a phone v4.08 has already harmed, its cards without the mark and the photos still in the store: they come back, with a word;
   - a card's form opened before the photos were read, and saved, keeps the photo;
   - Remove takes a photo off for good, also while the store is closed; deleting a card deletes its photo, and no other;
   - another window that has not seen a card's photo does not drop it;
   - Settings › Shopping › Membership adds a card in the same panel as Shop's;
   - Settings says how many cards and pictures a copy holds, and one that can't be read; the file holds the pictures; with the store closed no copy is made without them;
   - the texts under Read the receipt, Ask for a card and the copy row are each behind an (i) (O: "Can you make this i button"), a tap shows one, and nothing is cut at 320 in
     French;
   - bringing back a copy puts a picture on the card that lost it, and changes nothing else on it. */
const { openSettings } = require('./_nav.js');
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const PIC = k => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==#' + k;
const CARDS = [['c1', 'Flybuys', '6008123412341234'], ['c2', 'Everyday Rewards', '9355123412345'], ['c3', 'Library', 'A1234567']].map(([id, name, num]) => ({ id, name, chain: '', num, photo: PIC(id) }));
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const page = async ctx => { const p = await ctx.newPage(); p.setDefaultTimeout(8000);
      p.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 160)); });
      p.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await p.addInitScript(cards => { const real = indexedDB.open.bind(indexedDB);   // t_shut: the card store does not open while it is set; t_slow: it opens that much later
        IDBFactory.prototype.open = function (n, v) { const slow = +sessionStorage.getItem('t_slow');
          if (n === 'ml-cards' && localStorage.getItem('t_shut')) { const r = {}; setTimeout(() => r.onerror && r.onerror(), 5); return r; }
          if (n === 'ml-cards' && slow) { const r = {}; setTimeout(() => { const q = real(n, v); q.onupgradeneeded = e => { r.result = q.result; r.onupgradeneeded(e); }; q.onsuccess = () => { r.result = q.result; r.onsuccess(); }; q.onerror = () => r.onerror(); }, slow); return r; }
          return v === undefined ? real(n) : real(n, v); };
        if (localStorage.getItem('ml_me')) return;
        localStorage.setItem('ml_cache_v101', JSON.stringify({ items: [{ id: 'i1', name: 'Milk', cat: 'dairy', qty: 1, weight: '', checked: false, tags: [] }], buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ['O'], name: 'Groceries', v: 2, mv: 2 }));
        const L = { ml_lists: '[{"code":"v101","name":"Groceries"}]', ml_lastlist: 'v101', ml_me: 'O', ml_shop: '1', ml_appmig163: '1', ml_onb: '{"done":1}', ml_installhint: '1', ml_theme: 'light', ml_store: 'home', ml_cards: JSON.stringify(cards) };
        for (const k in L) localStorage.setItem(k, L[k]); }, CARDS); return p; };
    const go = async p => { await p.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1700); };
    const open = async () => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB })); const p = await page(ctx); await go(p); return p; };
    const again = async p => { await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1700); };
    const shut = (p, on) => p.evaluate(on => on ? localStorage.setItem('t_shut', '1') : localStorage.removeItem('t_shut'), on);
    const marks = p => p.evaluate(() => JSON.parse(localStorage.getItem('ml_cards')).map(c => c.id.slice(0, 2) + ':' + (c.photo || '').slice(0, 4)).join());
    const inStore = p => p.evaluate(() => new Promise(res => { const r = indexedDB.open('ml-cards'); r.onsuccess = () => { const db = r.result, g = db.transaction('photos').objectStore('photos').getAllKeys(); g.onsuccess = () => { db.close(); res(g.result.map(k => k.slice(0, 2)).sort().join()); }; }; r.onerror = () => res('shut'); }));
    const tap = async (p, s, w) => { await p.locator(s).first().click(); await p.waitForTimeout(w || 400); };
    const seen = (p, s) => p.evaluate(s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length > 0), s);
    const grid = async p => { await tap(p, '#tcCard'); if (await p.locator('#cardAll').count()) await tap(p, '#cardAll'); };
    const pic = async (p, id) => { await grid(p); await tap(p, `[data-card-pick="${id}"]`); const v = p.locator('[data-card-view="photo"]'); if (await v.count()) await tap(p, '[data-card-view="photo"]'); const s = await p.evaluate(() => (document.querySelector('.cardface img') || { src: '' }).src); await tap(p, '#cardClose'); return s; };
    const type = async (p, name, num) => { await tap(p, '#cardTypeGo'); await p.fill('#ceName', name); await p.fill('#ceNum', num); await tap(p, '#ceSave', 700); };
    const addOnShop = async (p, name, num) => { await grid(p); await tap(p, '[data-card-addpanel]'); await type(p, name, num); await tap(p, '#cardClose'); };
    const toast = async (p, re) => { for (let i = 0; i < 40; i++) { const t = await p.evaluate(() => (document.getElementById('toast') || {}).textContent || ''); if (re.test(t)) return t; await p.waitForTimeout(100); } return ''; };
    const cardsRow = async p => { await openSettings(p); await tap(p, '.optsect[data-sect="Shopping"]'); await tap(p, '[data-optfold="Membership"]'); await tap(p, '[data-optfold="Prices"]'); };

    await Promise.all([(async () => {
      const p = await open(); ok('(three cards with a photo, in the store)', await marks(p) === 'c1:idb,c2:idb,c3:idb' && await inStore(p) === 'c1,c2,c3', await marks(p));
      await shut(p, 1); await again(p); await addOnShop(p, 'Priceline', '5551234'); const m = await marks(p);
      ok('the store does not open, and a card is added: the others keep their mark', /^c1:idb,c2:idb,c3:idb,/.test(m), m);
      await shut(p, 0); await again(p); ok('at the next start every photo is there', await inStore(p) === 'c1,c2,c3' && await pic(p, 'c2') === PIC('c2') && await pic(p, 'c1') === PIC('c1'), await inStore(p));
      await shut(p, 1); await again(p); ok('(closed again: no photo to show)', await pic(p, 'c1') === ''); await shut(p, 0); await p.waitForTimeout(4500); ok('the store opening a few seconds later brings them up with no restart', await pic(p, 'c1') === PIC('c1'));
      await shut(p, 1); await again(p); await shut(p, 0); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(400); ok('…so does coming back to the app', await pic(p, 'c3') === PIC('c3')); await p.context().close();
    })(), (async () => {
      const p = await open(); await p.evaluate(() => { const a = JSON.parse(localStorage.getItem('ml_cards')); a.forEach(c => { c.photo = ''; }); localStorage.setItem('ml_cards', JSON.stringify(a)); });
      await p.reload({ waitUntil: 'domcontentloaded' }); const t = await toast(p, /brought back/); ok('cards v4.08 left without their mark get the photos back, with a word', /3 card photos brought back/.test(t) && await marks(p) === 'c1:idb,c2:idb,c3:idb' && await pic(p, 'c2') === PIC('c2'), t + await marks(p));
      await p.waitForTimeout(1500); await p.evaluate(() => sessionStorage.setItem('t_slow', '1500')); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(900); await grid(p); await tap(p, '[data-card-pick="c1"]'); await tap(p, '#cardEditThis', 200); const early = await p.locator('.cethumb').count();
      await p.waitForTimeout(3200); await p.fill('#ceName', 'Flybuys mine'); await tap(p, '#ceSave', 700); ok('a form opened before the photos were read keeps the photo', early === 0 && /^c1:idb/.test(await marks(p)) && /c1/.test(await inStore(p)), early + ' ' + await marks(p));
      await p.evaluate(() => sessionStorage.removeItem('t_slow')); await again(p);
      await grid(p); await tap(p, '[data-card-pick="c1"]'); await tap(p, '#cardEditThis'); await tap(p, '#ceNoPhoto'); await shut(p, 1); await tap(p, '#ceSave', 700); await shut(p, 0); await again(p); await again(p);
      ok('Remove takes a photo off for good, even with the store closed at that moment', /^c1:,c2:idb,c3:idb/.test(await marks(p)) && await inStore(p) === 'c2,c3', await marks(p) + ' ' + await inStore(p));
      await grid(p); await tap(p, '[data-card-pick="c3"]'); await tap(p, '#cardEditThis'); await tap(p, '#ceDel', 700); ok('a deleted card takes its own photo only', await inStore(p) === 'c2', await inStore(p));
      await p.evaluate(x => new Promise(res => { const a = JSON.parse(localStorage.getItem('ml_cards')); a.push({ id: 'c9', name: 'Other', chain: '', num: '777', photo: 'idb' }); localStorage.setItem('ml_cards', JSON.stringify(a)); const r = indexedDB.open('ml-cards'); r.onsuccess = () => { const tx = r.result.transaction('photos', 'readwrite'); tx.objectStore('photos').put(x, 'c9'); tx.oncomplete = () => { r.result.close(); res(); }; }; }), PIC('c9'));   // as another window would have written it
      await p.evaluate(() => { const c = document.querySelector('#cardClose'); if (c) c.click(); }); await p.waitForTimeout(300); await addOnShop(p, 'Priceline', '5551234'); ok('a photo added in another window is not dropped by this one', /c9:idb/.test(await marks(p)) && await inStore(p) === 'c2,c9', await marks(p)); await p.context().close();
    })(), (async () => {
      const p = await open(); await cardsRow(p); ok('Settings says what a copy holds', /In the copy: cards 3, pictures 3$/.test(await p.locator('#optCardsN').textContent()), await p.locator('#optCardsN').textContent());
      await p.locator('#optCardAdd').scrollIntoViewIfNeeded(); if (out) await p.screenshot({ path: out.replace(/\.png$/, '-cards.png') });
      const T = [/remember|remembered price/, /A card comes up when you finish/, /second copy the app brings back/], shown = () => p.evaluate(() => [...document.querySelectorAll('.optpage .opthint, .optpage div')].filter(e => e.getClientRects().length && !e.children.length).map(e => e.textContent).join('|'));
      let tx = await shown(); ok('the three long texts are not on the page at first', T.every(r => !r.test(tx)), tx.slice(0, 200));
      for (const [sel, r] of [['[data-opt-rcptask]', T[0]], ['[data-opt-cardask]', T[1]], ['#optCardsBack', T[2]]]) { await p.evaluate(s => document.querySelector(s).closest('.optrow').querySelector('.infobtn').click(), sel); await p.waitForTimeout(200); tx = await p.evaluate(() => [...document.querySelectorAll('.opthint-open')].filter(e => e.getClientRects().length).map(e => e.textContent).join('|')); ok('…its (i) shows ' + r, r.test(tx), tx.slice(-80)); }
      if (out) await p.screenshot({ path: out.replace(/\.png$/, '-cards-i.png') });
      await tap(p, '#optCardAdd'); ok('Add a card in Settings opens the panel Shop has', await seen(p, '#cardSwipe.cardadd') && await seen(p, '#cardPhotoGo') && await seen(p, '#cardTypeGo')); await type(p, 'Priceline', '5551234'); await tap(p, '#cardClose');
      ok('…the card is in the list there, and you are still in Settings', /Priceline/.test(await p.locator('.optpage').innerText()) && /cards 4, pictures 3/.test(await p.locator('#optCardsN').textContent()) && await seen(p, '#optCardAdd'));
      const save = async () => { const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 6000 }), p.locator('#optCardsCopy').click()]); return dl.path(); };
      const f = await save(), t = await toast(p, /In the copy/), o = JSON.parse(fs.readFileSync(f, 'utf8')); ok('the file holds the pictures, and a word says so', o.cards.length === 4 && o.cards.filter(c => /^data:image/.test(c.photo)).length === 3 && /cards 4, pictures 3/.test(t), t);
      const file = path.join(path.dirname(f), 'cards-409.json'); fs.copyFileSync(f, file);
      await p.evaluate(() => new Promise(res => { const a = JSON.parse(localStorage.getItem('ml_cards')); a[1].stores = ['s1']; a[0].photo = ''; localStorage.setItem('ml_cards', JSON.stringify(a)); const r = indexedDB.open('ml-cards'); r.onsuccess = () => { const tx = r.result.transaction('photos', 'readwrite'); tx.objectStore('photos').clear(); tx.oncomplete = () => { r.result.close(); res(); }; }; }));   // the phone lost the photos themselves
      await again(p); await cardsRow(p); ok('a picture that is not there is said', /cards 4, pictures 0 · pictures that can't be read: 2$/.test(await p.locator('#optCardsN').textContent()), await p.locator('#optCardsN').textContent());
      const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 6000 }), p.locator('#optCardsBack').click()]); await fc.setFiles(file); const t2 = await toast(p, /brought back/); await p.waitForTimeout(600);
      const st = await p.evaluate(() => JSON.parse(localStorage.getItem('ml_cards'))); ok('bringing back the copy puts the pictures on the cards that lost them, and leaves the rest', /3 card photos brought back/.test(t2) && st.length === 4 && await inStore(p) === 'c1,c2,c3' && (st[1].stores || []).join() === 's1', t2 + await marks(p));
      await tap(p, '#cartNav', 800); ok('…and they show', await pic(p, 'c1') === PIC('c1'));
      await p.evaluate(() => localStorage.setItem('ml_lang', 'fr')); await p.setViewportSize({ width: 320, height: 800 }); await again(p); await cardsRow(p); await p.locator('#optCardsBack').scrollIntoViewIfNeeded();
      const w = await p.evaluate(() => { const r = document.querySelector('#optCardsBack').getBoundingClientRect(), l = document.querySelector('#optCardsN').getBoundingClientRect(), s = document.querySelector('#optCardsCopy').getBoundingClientRect(); return { r: Math.round(r.right), over: [s, document.querySelector('#optCardsBack').closest('.optrow').querySelector('.infobtn').getBoundingClientRect()].some(x => l.right > x.left + 1 && l.bottom > x.top && l.top < x.bottom) || l.width < 90, sw: document.documentElement.scrollWidth, t: document.querySelector('#optCardsN').textContent }; });
      ok('it fits at 320 in French', w.r <= 308 && !w.over && w.sw <= 320 && /^Dans la copie : cartes 4, photos 3$/.test(w.t), JSON.stringify(w)); if (out) await p.screenshot({ path: out.replace(/\.png$/, '-fr.png') }); await p.evaluate(() => localStorage.setItem('ml_lang', 'en'));
      await shut(p, 1); await again(p); await cardsRow(p); let got = false; p.on('download', () => { got = true; }); await p.locator('#optCardsCopy').click(); const t3 = await toast(p, /can't be read/); await p.waitForTimeout(600); ok('with the store closed no copy is made without its pictures, and it says why', /photos can't be read just now/.test(t3) && !got, t3); await p.context().close();
    })()]);
    ok('no console errors anywhere in the run', errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (e) { ok('suite ran to completion', false, String(e && e.message).slice(0, 300)); }
  if (browser) await browser.close();
  let f = 0; for (const [n, c, x] of results) { if (!c) f++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (x ? '   ' + x : '')); }
  console.log(`\n${results.length - f}/${results.length} passed`); process.exit(f ? 1 : 0);
})();
