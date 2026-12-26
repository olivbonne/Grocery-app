/* v3.26 — the ⋯ menu's display options under Look; quick looks are 1–4 across; a shorter 2-across tile; the Advanced
   look page lives in js/lookpage.js.

   WHAT THESE CHECKS HAVE TO PROVE (cssdiff v3.25 → v3.26 differs only on the 2-across screens and the ⋯ menu; Settings
   and the Advanced look page are identical, which proves the page's move):
   - in the ⋯ menu, "More display options" comes straight after the Look row, before the card — shown without opening
     At home — and At home no longer holds it;
   - a quick look is exactly a number of tiles across: Simple gives 2 across and leaves item icons as they were (on), and
     then the "2" button and Simple are both the current choice;
   - 2 across, compact, the tile is 172:134 (h/w .78 ± .01); with Show all info it is at least that tall and grows to its
     content (no note cut);
   - the Advanced look page's markup and handlers are defined in js/lookpage.js and nowhere in js/app.js; the module
     imports only js/look.js (versioned), and the worker precaches it; the page draws and a control on it still works
     (Tile appearance › Empty is stored and marked). */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c, x) => Object.assign({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [] }, x || {});
const ITEMS = [it("1", "Milk", "dairy", { note: "Soy, high protein, VitaSoy, the big one from the top shelf", qty: 3 }), it("2", "Bread", "bakery"),
  it("3", "Chicken", "meat", { note: "Drumstick", qty: 3, weight: "500g" }), it("4", "Butter", "dairy")];
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    const app = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8'), lp = fs.readFileSync(path.join(ROOT, 'js', 'lookpage.js'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const ver = (app.match(/APP_VERSION = "v([0-9.]+)"/) || [])[1];
    const def = (s, n) => (s.match(new RegExp(`^function ${n}\\(`, 'gm')) || []).length;
    ok('the Advanced look page (lookPageHTML, wireLookPage) is defined in js/lookpage.js and not in js/app.js',
      def(lp, 'lookPageHTML') === 1 && def(lp, 'wireLookPage') === 1 && def(app, 'lookPageHTML') === 0 && def(app, 'wireLookPage') === 0, '');
    const imps = lp.match(/^import .* from "([^"]+)"/gm) || [];
    ok('js/lookpage.js imports only js/look.js, versioned; the app imports it versioned and the worker precaches it',
      imps.length === 1 && imps[0].includes(`./look.js?v=${ver}`) && app.includes(`from "./lookpage.js?v=${ver}"`) && sw.includes(`"/js/lookpage.js?v=${ver}"`), JSON.stringify(imps));

    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async (ls) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
        localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(ITEMS)}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2 }));
        localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
        localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
        localStorage.setItem("ml_caton","0"); localStorage.setItem("ml_displays", JSON.stringify({shop:"large"}));
        const o=${JSON.stringify(ls || {})}; for(const k in o) localStorage.setItem(k,o[k]); })()`);
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500);
      return { ctx, pg }; };

    /* the ⋯ menu */
    let { ctx, pg } = await open({ ml_largecols: "3" });
    await pg.click('#shopMenu'); await pg.waitForTimeout(400);
    const m0 = await pg.evaluate(() => { const el = document.getElementById('shopMenuEl'); const ids = [...el.querySelectorAll('[id], [data-sm-look]')].map(e => e.id || 'Look');
      const look = ids.indexOf('Look'), more = ids.indexOf('smMore'), card = ids.indexOf('smCard'), home = ids.indexOf('smHome');
      const inHome = !!document.querySelector('#smHomeBox #smMore'); return { look, more, card, home, inHome, homeOpen: document.getElementById('smHome').getAttribute('aria-expanded') }; });
    ok('"More display options" comes after Look, with At home closed — and not inside At home',
      /* SUPERSEDED by v3.57: the card and receipt moved up to follow Sort, and the look rows (More display options among them)
         sit under a Display heading after them — the household's choice. Still protected: More display options comes after
         the looks and before At home, outside it, with At home closed. */
      /* SUPERSEDED by v3.87: the card is in the top bar, not here */
      m0.look >= 0 && m0.more > m0.look && m0.card < 0 && m0.more < m0.home && !m0.inHome && m0.homeOpen === 'false', JSON.stringify(m0));
    /* quick looks = 1–4 */
    await pg.click('[data-sm-look="simple"]'); await pg.waitForTimeout(500);
    const q = await pg.evaluate(() => ({ cols: localStorage.getItem('ml_largecols'), emo: localStorage.getItem('ml_emoji_item'), grid: !!document.querySelector('#zoomer.grid2, .zoomer.grid2'),
      icons: document.querySelectorAll('#zoomer .pill.tile .pemoji').length }));
    ok('Simple is 2 across and leaves item icons as they were (on)', q.cols === '2' && q.grid && q.emo === null && q.icons > 0, JSON.stringify(q));
    if (!(await pg.$('#smMoreBox'))) { const mb = await pg.$('#smMore'); if (mb) { await mb.click(); await pg.waitForTimeout(300); } }
    const q2 = await pg.evaluate(() => ({ simple: !!document.querySelector('[data-sm-look="simple"].on'), two: localStorage.getItem('ml_largecols') === '2' }));
    /* SUPERSEDED by v3.32: the "2" button left the menu with the Tiles row. Still protected: Simple is marked and the setting is 2 across. */
    ok('…and then Simple and the "2" button are both the current choice', q2.simple && q2.two, JSON.stringify(q2));
    await ctx.close();

    /* 2 across */
    ({ ctx, pg } = await open({ ml_largecols: "2" }));
    const t2 = await pg.evaluate(() => [...document.querySelectorAll('#zoomer .pill.tile[data-pill]')].map(p => { const r = p.getBoundingClientRect(); return +(r.height / r.width).toFixed(3); }));
    ok('2 across, compact: every tile is 172:134 (h/w .78 ± .01)', t2.length === 4 && t2.every(x => Math.abs(x - .78) <= .01), JSON.stringify(t2));
    if (out) await pg.screenshot({ path: out.replace(/\.png$/, '-c2.png') });
    await ctx.close();
    ({ ctx, pg } = await open({ ml_largecols: "2", ml_tileall: "1" }));
    const t3 = await pg.evaluate(() => [...document.querySelectorAll('#zoomer .pill.tile[data-pill]')].map(p => { const r = p.getBoundingClientRect(), n = p.querySelector('.pnote');
      return { hw: +(r.height / r.width).toFixed(3), whole: !n || n.scrollHeight <= n.clientHeight + 1 }; }));
    ok('…with Show all info every tile is at least that tall and the long note shows whole', t3.length === 4 && t3.every(x => x.hw >= .77 && x.whole) && t3.some(x => x.hw > .8), JSON.stringify(t3));
    await ctx.close();

    /* the Advanced look page still draws and works */
    ({ ctx, pg } = await open({}));
    await pg.click('#setNav'); await pg.waitForTimeout(600); await pg.click('#optLook'); await pg.waitForTimeout(600);
    /* SUPERSEDED by v3.49: one area at a time — the six sections are gathered across the five areas. Still protects: the page draws them all, and a control works. */
    const secs = [];
    for (const ar of ['page', 'bars', 'sheets', 'heads', 'tiles']) { if (ar === 'heads') { /* SUPERSEDED by v3.75: Headings and Tiles are on Advanced tile look, from Shopping */ await pg.click('#lookBack'); await pg.waitForTimeout(300); await pg.click('#optTileLook'); await pg.waitForTimeout(400); }
      await pg.click(`[data-lk-area="${ar}"]`); await pg.waitForTimeout(300);
      secs.push(...await pg.evaluate(() => [...document.querySelectorAll('.optsect')].filter(e => e.offsetParent !== null).map(e => e.dataset.sect))); }
    await pg.click('[data-lk-area="tiles"]'); await pg.waitForTimeout(300);
    ok('the Advanced look page shows its six sections', ['Layout & motion', 'Colour', 'Bars and overlays', 'Category headings', 'Tile colours and shape', 'Sliders' /* SUPERSEDED by v3.50: Sheets → Sliders */].every(s => secs.includes(s)), JSON.stringify(secs));
    await pg.evaluate(() => { const h = document.querySelector('.optsect[data-sect="Tile colours and shape"]'); if (h && h.getAttribute('aria-expanded') === 'false') h.click(); }); await pg.waitForTimeout(400);
    await pg.evaluate(() => { const b = document.querySelector('[data-opt-fill="empty"]'); b.scrollIntoView({ block: 'center' }); b.click(); }); await pg.waitForTimeout(500);
    const f = await pg.evaluate(() => ({ stored: localStorage.getItem('ml_fill'), on: !!document.querySelector('[data-opt-fill="empty"].on') }));
    ok('a control on it still works: Tile appearance › Empty is stored and marked', f.stored === 'empty' && f.on, JSON.stringify(f));
    if (out) await pg.screenshot({ path: out });
    await ctx.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
