/* v3.32 — the household's four items: (1) a tap in the Regulars kept the page where it was (it fell back to the top on the
   iPhone); (2) the ⋯ menu: Group by category right under Look, the Tiles row gone (the looks set it), and a fifth look,
   Variable, right of Compact; (3) a pasted message ("Can you get baguette  , feta cheeese, our fav cheese on your way back")
   was split at its commas and added at once, unseen — it now goes to Smart add.

   WHAT THESE CHECKS HAVE TO PROVE:
   - ⋯ menu: Look offers List, Simple, Comfortable, Compact, Variable in that order; Group by category is the row right after
     Look, outside More display options; there is no Tiles row; Variable gives the variable-width tiles and is shown chosen;
   - Settings › Appearance › Quick look has the same five, and its five buttons fit inside the row;
   - the page keeps the tapped Regulars control in place: with Chromium's own scroll anchoring switched off (as iOS has none)
     and the page clamped to the top during the redraw (what the iPhone did), the category label is where it was;
   - looksLikeSentence (js/parse.js, pure) says yes to the household's text, to "Could you grab milk?" and to a long phrase,
     and no to "milk, eggs, 2kg rice", "Rice: jasmine 5kg" and one word;
   - pasting the household's text into + opens Smart add with it and adds nothing raw; the blue tick on it does the same;
     a plain comma list pasted still goes on the list at once, as before; with Smart add off, the message stays in the box;
   - no console error. */
/* v3.86: the + is a round button beside the bar now (v386b.js). SUPERSEDED by v3.86 only as the default: the wide button over the list is still a choice
   (ml_addpos), so it is chosen here and every check of it below still counts. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const it = (id, n, c) => ({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [] });
const MSG = "Can you get baguette  , feta cheeese, our fav cheese on your way back ";
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    const { looksLikeSentence } = await import(path.join(ROOT, 'js', 'parse.js').replace(/^/, 'file://'));
    const yes = [MSG, 'Could you grab milk?', 'and also the big bag of jasmine rice from the asian shop'].map(looksLikeSentence);
    const no = ['milk, eggs, 2kg rice', 'Rice: jasmine 5kg', 'milk'].map(looksLikeSentence);
    ok('looksLikeSentence: yes to a message, a question and a long phrase; no to a list, a "Category:" line and one word', yes.every(Boolean) && !no.some(Boolean), JSON.stringify({ yes, no }));

    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async (extra, items, ba) => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      await ctx.route('**/api/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [{ name: 'baguette', cat: 'fresh', qty: 1 }, { name: 'feta cheese', cat: 'fresh', qty: 1 }] }) }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
        localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(items || [it('1', 'Milk', 'fresh')])}, buyAgain:${JSON.stringify(ba || [])}, baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2 }));
        localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_addpos","center"); localStorage.setItem("ml_me","O");
        localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
        localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_displays", JSON.stringify({shop:"large"})); ${extra || ''} })()`);
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); return { ctx, pg }; };

    /* the ⋯ menu */
    let { ctx, pg } = await open();
    await pg.click('#shopMenu'); await pg.waitForTimeout(500);
    const m = await pg.evaluate(() => { const rows = [...document.querySelectorAll('.smtiles .smtlabel')].map(l => l.textContent);
      const look = [...document.querySelectorAll('[data-sm-look]')].map(b => b.textContent);
      const lookRow = document.querySelector('[data-sm-look]').closest('.smtiles'), next = lookRow.nextElementSibling;
      const prev = lookRow.previousElementSibling; return { rows, look, nextIsGroup: !!(next && next.querySelector('[data-sm-caton]')), prevIsGroup: !!(prev && prev.querySelector('[data-sm-caton]')), groupInMore: !!document.querySelector('#smMoreBox [data-sm-caton]') }; });
    await pg.click('#smMore'); await pg.waitForTimeout(400);
    /* SUPERSEDED by v3.46: the looks row itself is labelled "Tiles" now ("Style" is a saved whole look). Still protects: no
       separate tiles-across row (data-sm-cols), and only one row says Tiles — the looks' own. */
    const tilesRow = await pg.evaluate(() => [...document.querySelectorAll('.smtiles .smtlabel')].filter(l => l.textContent === 'Tiles' && !l.closest('.smlookrow')).length > 0 || !!document.querySelector('[data-sm-cols]'));
    ok('⋯ menu: Look offers List, Simple, Comfortable, Compact, Variable; Group by category is the row right after it, outside More',
      /* SUPERSEDED by v3.34: the short label Comfy, and Group by category is a switch right ABOVE Look (the pictures follow it). Still
         protected: the five looks in order, Group by category beside Look, outside More */
      JSON.stringify(m.look) === '["List","Simple","Comfy","Compact","Variable"]' && m.nextIsGroup /* SUPERSEDED by v3.35: below Look again */ && !m.groupInMore, JSON.stringify(m));
    ok('⋯ menu: no Tiles row (the looks set the tiles), even with More display options open', !tilesRow, '');
    await pg.click('[data-sm-look="variable"]'); await pg.waitForTimeout(600);
    const v = await pg.evaluate(() => ({ var: !!document.querySelector('#zoomer.largevar'), grid: !!document.querySelector('#zoomer.gridmode'), on: !!document.querySelector('[data-sm-look="variable"].on'), cols: localStorage.getItem('ml_largecols') }));
    ok('Variable gives the variable-width tiles, and is shown chosen', v.var && !v.grid && v.on && v.cols === '0', JSON.stringify(v));
    await pg.keyboard.press('Escape'); await pg.evaluate(() => document.getElementById('setNav').click()); await pg.waitForTimeout(700);
    const q = await pg.evaluate(() => { const bs = [...document.querySelectorAll('[data-opt-qlook]')]; const row = bs[0] && bs[0].parentElement.getBoundingClientRect();
      return { labels: bs.map(b => b.textContent), fit: bs.every(b => { const r = b.getBoundingClientRect(); return r.left >= row.left - 1 && r.right <= row.right + 1 && b.scrollWidth <= b.clientWidth + 1; }) }; });
    ok('Settings › Quick look has the same five, and they fit in the row', q.labels.length === 5 && q.labels[4] === 'Variable' && q.fit, JSON.stringify(q));
    if (out) { await pg.evaluate(() => document.querySelector('[data-opt-qlook]').scrollIntoView({ block: 'center' })); await pg.screenshot({ path: out.replace(/\.png$/, '-settings.png') }); }
    await ctx.close();

    /* Regulars keep their place (no scroll anchoring, a clamp to the top during the redraw — as on the iPhone) */
    const many = [...Array(24)].map((_, i) => it(String(i + 1), 'Item ' + (i + 1), ['fruit', 'vegetable', 'fresh'][i % 3]));
    const regs = [...Array(16)].map((_, i) => ({ name: 'Reg ' + i, cat: ['fruit', 'vegetable', 'fresh', 'meat'][i % 4], qty: 1, ts: 1 }));
    ({ ctx, pg } = await open('', many, regs));
    await pg.addStyleTag({ content: 'html,body{overflow-anchor:none !important}' });
    await pg.evaluate(() => { const ih = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'); const app = document.getElementById('app');
      Object.defineProperty(app, 'innerHTML', { set(v) { ih.set.call(this, ''); window.scrollTo(0, 0); ih.set.call(this, v); }, get() { return ih.get.call(this); } }); });
    const place = async sel => { await pg.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await pg.waitForTimeout(300);
      const a = await pg.evaluate(s => Math.round(document.querySelector(s).getBoundingClientRect().top), sel); await pg.click(sel); await pg.waitForTimeout(500);
      const z = await pg.evaluate(s => ({ top: Math.round(document.querySelector(s).getBoundingClientRect().top), sy: Math.round(scrollY) }), sel); return { before: a, after: z.top, sy: z.sy }; };
    const p1 = await place('[data-regc="vegetable"]');
    const p2 = await place('[data-regc="meat"]');
    ok('a tap on a Regulars category keeps it where it was, even when the redraw drops the page to the top (iPhone)', Math.abs(p1.before - p1.after) <= 2 && p1.sy > 300 && Math.abs(p2.before - p2.after) <= 2, JSON.stringify({ p1, p2 }));
    const r1 = await pg.evaluate(() => { const b = document.querySelector('[data-reg-add^="Reg 1|"]'); b.scrollIntoView({ block: 'center' }); return Math.round(b.closest('.regcat').querySelector('[data-regc]').getBoundingClientRect().top); });
    await pg.click('[data-reg-add^="Reg 1|"]'); await pg.waitForTimeout(600);
    const r2 = await pg.evaluate(() => Math.round(document.querySelector('[data-regc="vegetable"]').getBoundingClientRect().top));
    ok('…and tapping a Regular (it goes on the list, the page grows above) keeps its category where it was', Math.abs(r1 - r2) <= 2, JSON.stringify({ r1, r2 }));
    await ctx.close();

    /* pasting a message */
    const paste = async (pg, text) => { await pg.click('#shopAddFab'); await pg.waitForTimeout(1500);
      await pg.evaluate(t => { const m = document.getElementById('mainInput'); m.focus(); const dt = new DataTransfer(); dt.setData('text/plain', t);
        const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }); const done = m.dispatchEvent(ev);
        if (done) { m.value = t; m.dispatchEvent(new Event('input', { bubbles: true })); } }, text); await pg.waitForTimeout(1200); };
    const items = pg => pg.evaluate(() => (JSON.parse(localStorage.getItem('ml_cache_v101') || '{}').items || []).map(i => i.name));
    ({ ctx, pg } = await open());
    await paste(pg, MSG);
    const s1 = await pg.evaluate(() => ({ smart: !!document.querySelector('#smartSheetEl'), text: (document.querySelector('#smartSheetEl') || {}).innerText || '' }));
    const i1 = await items(pg);
    ok('pasting the household\'s message opens Smart add, and nothing is added raw', s1.smart && /baguette/i.test(s1.text) && i1.length === 1, JSON.stringify({ smart: s1.smart, text: s1.text.slice(0, 160), items: i1 }));
    if (out) await pg.screenshot({ path: out });
    await ctx.close();
    ({ ctx, pg } = await open('localStorage.setItem("ml_smart","0");'));
    await paste(pg, MSG);
    const s2 = await pg.evaluate(() => ({ smart: !!document.querySelector('#smartSheetEl'), box: (document.getElementById('mainInput') || {}).value || '' }));
    ok('with Smart add off, the message stays in the box (nothing split, nothing added)', !s2.smart && /our fav cheese/.test(s2.box) && (await items(pg)).length === 1, JSON.stringify(s2));
    await ctx.close();
    ({ ctx, pg } = await open());
    await pg.click('#shopAddFab'); await pg.waitForTimeout(1500);
    await pg.locator('#mainInput').fill(MSG); await pg.waitForTimeout(300); await pg.locator('#mainInput').press('Enter'); await pg.waitForTimeout(1200);
    const s3 = await pg.evaluate(() => !!document.querySelector('#smartSheetEl'));
    ok('the blue tick on a typed message reads it with Smart add, and adds nothing raw', s3 && (await items(pg)).length === 1, JSON.stringify({ s3, items: await items(pg) }));
    await ctx.close();
    ({ ctx, pg } = await open());
    await paste(pg, 'bread, eggs, butter');
    const i4 = await items(pg);
    ok('a plain comma list pasted still goes on the list at once, as before', ['bread', 'eggs', 'butter'].every(n => i4.some(x => x.toLowerCase() === n)), JSON.stringify(i4));
    await ctx.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
