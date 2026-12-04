/* v3.24 — the one tile: one function, a fixed size per layout, the amount top right, the marks top left, Show all info.

   WHAT THESE CHECKS HAVE TO PROVE:
   - js/tile.js decides from the text alone: the amount text ("3 × 500g", "3", "700g", ""), the columns (5 and 6 show as 4),
     and tileFit's stack/band for a 3-across tile;
   - 3 across: every tile is square; the amount is one white pill "3 × 500g" in the top right corner; two marks that would
     reach the amount stack and push the content down (--t-band), one mark and a short amount do neither; the note sits
     right under the name; the sale tag has no hole;
   - 2 across: tiles are 172:162 (SUPERSEDED by v3.26: 172:134); 4 across: square, and a tile short of room leaves its icon out;
   - Show all info: the zoomer has tileall, tiles are at least square, a row's tiles share one height, a long note is whole;
   - 1 across: 44px rows with the note beside the name; with Show all info at least 56px, the note under the name;
   - Variable width: no note and tiles narrower than the row; with Show all info the note shows, under the name;
   - Settings › Look: no Tile height or Icon size, no Count and unit on the Advanced look page, columns 1–4 + Variable,
     a Show all info switch that sets ml_tileall and the zoomer's tileall; the ⋯ menu has the same switch and columns;
   - a phone stored at 6 across shows 4 (grid4);
   - the new words have their French; no console or page errors. */
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c, x) => Object.assign({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [], ts: 1000 }, x || {});
const ITEMS = [it("1","Eggs","dairy",{qty:3,weight:"12 pack"}),it("2","Yogurt","dairy"),it("3","Milk","dairy",{note:"Soy, high protein, VitaSoy",qty:3}),
 it("4","Yogurt","dairy",{note:"Blueberrie, calcium, Pouch",qty:3}),it("5","Yogurt","dairy",{note:"Mango, Pouch",qty:3,tags:["urgent"],starred:true}),it("6","Butter","dairy",{tags:["discount"]}),
 it("7","Yogurt","dairy",{note:"Blueberrie, calcium, Pouch",tags:["urgent","discount"],starred:true}),it("8","Cheese","dairy",{note:"Parmesan, Shredded"}),
 it("9","Chicken","meat",{qty:3,weight:"500g"}),it("10","Chicken","meat",{note:"Drumstick",qty:3,weight:"500g"}),it("11","Chicken","meat",{note:"Drumstick, free range, skin on",qty:3,weight:"500g"}),
 it("12","Chicken","meat",{note:"Drumstick, free range, skin on",tags:["discount"]}),it("13","Chicken","meat",{note:"Drumstick",qty:3,weight:"500g",tags:["urgent","discount"],starred:true}),
 it("14","Beef mince","meat",{note:"Lean mince",weight:"700g"}),it("15","Sausages","meat")];
const DOC = { items: ITEMS, itemTomb: {}, buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ["O"], name: "Groceries", baMeta: { label: "Buy again", emoji: "b", img: "", pos: 99 }, predictReset: 0, purch: {}, plan: { days: {}, recipes: [], saved: [] }, v: 2, mv: 2 };
const seed = ls => `(() => { if(localStorage.getItem("t_seeded")) return; localStorage.setItem("t_seeded","1");
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_cache_v101", ${JSON.stringify(JSON.stringify(DOC))});
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_installhint","1"); localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]");
  localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_store","home"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_caton","0");
  localStorage.setItem("ml_displays", JSON.stringify({shop:"large"}));
  const o = ${JSON.stringify(ls)}; for(const k in o) localStorage.setItem(k, o[k]); })()`;
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    /* the pure module */
    const tmp = path.join(os.tmpdir(), 'v324-tile-' + process.pid + '.mjs'); fs.copyFileSync(path.join(ROOT, 'js', 'tile.js'), tmp);
    const T = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
    ok('amtText: "3 × 500g", "3", "700g", ""', T.amtText(3, "500g") === "3 × 500g" && T.amtText(3, "") === "3" && T.amtText(1, "700g") === "700g" && T.amtText(1, "") === "",
      JSON.stringify([T.amtText(3, "500g"), T.amtText(3, ""), T.amtText(1, "700g"), T.amtText(1, "")]));
    ok('tileCols: 6 shows as 4, 0 stays variable', T.tileCols(6) === 4 && T.tileCols(0) === 0, '');
    const f1 = T.tileFit({ cols: 3, W: 112, kinds: ["star", "tag"], amt: "3 × 500g", icon: true }), f2 = T.tileFit({ cols: 3, W: 112, kinds: ["star"], amt: "3", icon: true }), f3 = T.tileFit({ cols: 3, W: 112, kinds: ["star"], amt: "", icon: false });
    ok('tileFit: star + tag beside "3 × 500g" stack, band 53', f1.stack === true && f1.band === 53, JSON.stringify(f1));
    ok('tileFit: one star and "3" — no stack, no band', f2.stack === false && f2.band === 0, JSON.stringify(f2));
    ok('tileFit: a star with icons off — band 31', f3.band === 31, JSON.stringify(f3));

    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async ls => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(seed(ls));
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500);
      return { pg, ctx }; };
    const probe = pg => pg.evaluate(() => { const z = document.querySelector('#zoomer'); const r = e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
      const tiles = {}; document.querySelectorAll('#zoomer .pill.tile[data-pill]').forEach(p => { const q = p.querySelector('.pill-meta'), n = p.querySelector('.pname'), no = p.querySelector('.pnote'), mk = p.querySelector('.pmarks'), ic = p.querySelector('.pemoji');
        tiles[p.dataset.pill] = { t: r(p), name: n && r(n), note: no && r(no), noteDisp: no && getComputedStyle(no).display, noteSH: no && no.scrollHeight, noteCH: no && no.clientHeight,
          meta: q && r(q), qty: q && q.querySelector('.qty') && q.querySelector('.qty').textContent, qtyCol: q && getComputedStyle(q.querySelector('.qty')).color,
          stack: mk && mk.classList.contains('tstack'), marks: !!mk, band: p.style.getPropertyValue('--t-band'), hole: !!p.querySelector('.ptag circle[r="1"]'),
          ic: ic && r(ic), icDisp: ic && getComputedStyle(ic).display, icKids: ic && [...ic.children].map(c => getComputedStyle(c).display) }; });
      return { cls: z ? z.className : '', rowW: z ? z.querySelector('.pills').getBoundingClientRect().width : 0, tiles }; });
    const all = o => Object.values(o.tiles);

    /* 3 across */
    let s = await open({ ml_largecols: "3" }); let p = await probe(s.pg);
    if (out) await s.pg.screenshot({ path: out.replace(/\.png$/, '-c3.png'), fullPage: true });
    const sq = all(p).filter(x => Math.abs(x.t.h - x.t.w) > 1);
    ok('3 across: every tile is square', all(p).length === 15 && sq.length === 0, JSON.stringify(sq.map(x => [x.t.w, x.t.h])));
    const t9 = p.tiles["9"];
    ok('3 across: item 9\'s amount is in the top right corner', t9.meta && t9.t.r - t9.meta.r <= 9 && t9.t.r - t9.meta.r >= 0 && t9.meta.y - t9.t.y <= 9 && t9.meta.y - t9.t.y >= 0, JSON.stringify([t9.t, t9.meta]));
    ok('…one pill "3 × 500g", in white', t9.qty === "3 × 500g" && t9.qtyCol === 'rgb(255, 255, 255)', JSON.stringify([t9.qty, t9.qtyCol]));
    ok('item 13 (urgent + sale + 3 × 500g): the marks stack and the content moves below the band', p.tiles["13"].stack && !!p.tiles["13"].band, JSON.stringify([p.tiles["13"].stack, p.tiles["13"].band]));
    ok('item 5 (urgent, "3"): marks side by side, no band', p.tiles["5"].marks && !p.tiles["5"].stack && !p.tiles["5"].band, JSON.stringify([p.tiles["5"].stack, p.tiles["5"].band]));
    const t4 = p.tiles["4"];
    ok('item 4: the note starts right under the name (≤ 4px)', t4.note && t4.note.y - t4.name.b <= 4 && t4.note.y - t4.name.b >= -1, JSON.stringify([t4.name.b, t4.note && t4.note.y]));
    ok('the sale tag has no hole', !all(p).some(x => x.hole) && !!(await s.pg.$('#zoomer .ptag')), '');
    await s.ctx.close();

    /* 2 across */
    s = await open({ ml_largecols: "2" }); p = await probe(s.pg);
    /* SUPERSEDED by v3.26: 2 across compact is shorter, 172:134 (h/w .78); still protects one fixed size for every tile */
    const bad2 = all(p).filter(x => Math.abs(x.t.h / x.t.w - .78) > .01);
    ok('2 across: tiles are 172:134', all(p).length === 15 && bad2.length === 0, JSON.stringify(all(p).slice(0, 2).map(x => [x.t.w, x.t.h])));
    await s.ctx.close();

    /* 4 across */
    s = await open({ ml_largecols: "4" }); p = await probe(s.pg);
    const sq4 = all(p).filter(x => Math.abs(x.t.h - x.t.w) > 1);
    ok('4 across: every tile is square', all(p).length === 15 && sq4.length === 0, JSON.stringify(sq4.map(x => [x.t.w, x.t.h])));
    const t13 = p.tiles["13"]; const gone = !t13.ic || t13.icDisp === 'none' || t13.ic.h <= 15.5 || (t13.icKids.length && t13.icKids.every(d => d === 'none'));
    ok('4 across: item 13 leaves its icon out', gone, JSON.stringify([t13.ic, t13.icDisp, t13.icKids]));
    await s.ctx.close();

    /* Show all info, 3 across */
    s = await open({ ml_largecols: "3", ml_tileall: "1" }); p = await probe(s.pg);
    if (out) await s.pg.screenshot({ path: out.replace(/\.png$/, '-c3-all.png'), fullPage: true });
    ok('Show all info: the zoomer has tileall', /\btileall\b/.test(p.cls), p.cls);
    ok('…every tile at least square', all(p).every(x => x.t.h >= x.t.w - 1), JSON.stringify(all(p).map(x => [Math.round(x.t.w), Math.round(x.t.h)])));
    const rows = {}; all(p).forEach(x => { const k = Math.round(x.t.y); (rows[k] = rows[k] || []).push(x.t.h); });
    ok('…tiles in one row share one height', Object.values(rows).every(hs => Math.max(...hs) - Math.min(...hs) <= 1), JSON.stringify(rows));
    ok('…item 11\'s long note is whole', p.tiles["11"].note && p.tiles["11"].noteSH <= p.tiles["11"].noteCH + 1, JSON.stringify([p.tiles["11"].noteSH, p.tiles["11"].noteCH]));
    await s.ctx.close();

    /* 1 across */
    s = await open({ ml_largecols: "1" }); p = await probe(s.pg);
    const c = b => b.y + b.h / 2;
    ok('1 across: rows are 44px', all(p).length === 15 && all(p).every(x => Math.abs(x.t.h - 44) <= 1), JSON.stringify(all(p).map(x => x.t.h)));
    ok('…the note is on the name\'s line', c(p.tiles["4"].note) - c(p.tiles["4"].name) <= 4 && c(p.tiles["4"].name) - c(p.tiles["4"].note) <= 4, JSON.stringify([p.tiles["4"].name, p.tiles["4"].note]));
    await s.ctx.close();
    s = await open({ ml_largecols: "1", ml_tileall: "1" }); p = await probe(s.pg);
    ok('1 across + Show all info: rows at least 56px, the note under the name', all(p).every(x => x.t.h >= 55.5) && p.tiles["4"].note.y >= p.tiles["4"].name.b - 1, JSON.stringify([all(p).map(x => x.t.h), p.tiles["4"].name, p.tiles["4"].note]));
    await s.ctx.close();

    /* Variable width */
    s = await open({ ml_largecols: "0" }); p = await probe(s.pg);
    ok('Variable: no note shown', all(p).filter(x => x.note).every(x => x.noteDisp === 'none'), JSON.stringify(all(p).map(x => x.noteDisp)));
    ok('Variable: "Yogurt" (item 2) is narrower than the row', p.tiles["2"].t.w < p.rowW - 20, JSON.stringify([p.tiles["2"].t.w, p.rowW]));
    await s.ctx.close();
    s = await open({ ml_largecols: "0", ml_tileall: "1" }); p = await probe(s.pg);
    ok('Variable + Show all info: the note shows, under the name', p.tiles["4"].noteDisp !== 'none' && p.tiles["4"].note.y >= p.tiles["4"].name.b - 1, JSON.stringify([p.tiles["4"].noteDisp, p.tiles["4"].name, p.tiles["4"].note]));
    await s.ctx.close();

    /* a phone stored at 6 across */
    s = await open({ ml_largecols: "6" }); p = await probe(s.pg);
    ok('a phone set to 6 across shows 4 (grid4)', /\bgrid4\b/.test(p.cls), p.cls);
    await s.ctx.close();

    /* Settings › Look and the ⋯ menu */
    s = await open({ ml_largecols: "3" }); const pg = s.pg;
    await pg.click('#setNav'); await pg.waitForTimeout(600);
    const st = await pg.evaluate(() => { const shown = e => e.offsetParent !== null; const labels = [...document.querySelectorAll('.optpage .optlabel')].filter(shown).map(e => e.textContent.trim());
      return { labels, cols: [...document.querySelectorAll('[data-opt-cols]')].map(b => b.dataset.optCols), all: document.querySelectorAll('[data-opt-tileall]').length }; });
    ok('Settings › Look: no Tile height or Icon size row', !st.labels.some(l => /^(Tile height|Icon size)/.test(l)), JSON.stringify(st.labels.slice(0, 20)));
    /* SUPERSEDED by v3.35: the "Tiles across" buttons left Settings; Quick look's five looks are 1, 2, 3, 4 across and Variable.
       Still protected: the column choices Settings offers are exactly those five. */
    const qlk = await pg.evaluate(() => [...document.querySelectorAll('[data-opt-qlook]')].map(b => b.dataset.optQlook));
    ok('…the columns are 1, 2, 3, 4 and Variable', st.cols.length === 0 && qlk.join(',') === 'list,simple,comfy,compact,variable', qlk.join(','));
    ok('…a Show all info row', st.labels.some(l => /^Show all info/.test(l)) && st.all === 2, JSON.stringify(st.all));
    await pg.click('[data-opt-tileall="1"]'); await pg.waitForTimeout(400);
    const on1 = await pg.evaluate(() => localStorage.getItem('ml_tileall'));
    await pg.click('#optLook'); await pg.waitForTimeout(500);
    const cu = await pg.evaluate(() => [...document.querySelectorAll('.optsect')].filter(e => e.offsetParent !== null).map(e => e.dataset.sect || e.textContent.trim()));
    ok('the Advanced look page has no Count and unit section', cu.length > 0 && !cu.some(x => /Count and unit/.test(x)), JSON.stringify(cu));
    await pg.evaluate(() => { const b = document.querySelector('#lookBack'); if (b) b.click(); }); await pg.waitForTimeout(300);
    await pg.click('#cartNav'); await pg.waitForTimeout(600);
    const z1 = await pg.evaluate(() => { const z = document.querySelector('#zoomer'); return z ? z.className : ''; });
    ok('…tapping On sets ml_tileall "1" and the Shop zoomer gets tileall', on1 === "1" && /\btileall\b/.test(z1), JSON.stringify([on1, z1]));
    await pg.click('#shopMenu'); await pg.waitForTimeout(400);
    if (!(await pg.$('#smMore'))) { await pg.click('#smHome'); await pg.waitForTimeout(300); }
    if ((await pg.getAttribute('#smMore', 'aria-expanded')) !== 'true') { await pg.click('#smMore'); await pg.waitForTimeout(300); }
    const sm = await pg.evaluate(() => ({ all: [...document.querySelectorAll('[data-sm-tileall]')].map(b => b.dataset.smTileall), lines: document.querySelectorAll('[data-sm-lines]').length,
      cols: [...document.querySelectorAll('[data-sm-look]')].map(b => ({list:'1',simple:'2',comfy:'3',compact:'4',variable:'0'})[b.dataset.smLook]) }));
    /* SUPERSEDED by v3.32: the menu's Tiles row is gone; the columns are the five quick looks. Still protected: Show all info pair, no Height row, 1–4 + Variable offered. */
    ok('⋯ menu: a Show all info pair, no Height row, columns 1–4 + Variable', sm.all.join(',') === '1,0' && sm.lines === 0 && sm.cols.join(',') === '1,2,3,4,0', JSON.stringify(sm));
    await pg.click('[data-sm-tileall="0"]'); await pg.waitForTimeout(400);
    const off = await pg.evaluate(() => ({ ls: localStorage.getItem('ml_tileall'), z: document.querySelector('#zoomer').className }));
    ok('…Off removes ml_tileall and the zoomer\'s tileall', off.ls === null && !/\btileall\b/.test(off.z), JSON.stringify(off));
    await s.ctx.close();

    const fr = fs.readFileSync(path.join(ROOT, 'js', 'i18n.js'), 'utf8');
    ok('the new words have their French', /"Show all info":/.test(fr) && /"Every tile at its full size: the whole note and the full icon\. A row grows to fit its tallest tile\.":/.test(fr), '');
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
