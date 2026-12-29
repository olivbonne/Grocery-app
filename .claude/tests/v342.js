/* SUPERSEDED by v4.11 (Regulars, js/regs.js): a category is picked with its picture; a regular is .rgi */
/* v3.42 — the household (December 2026): "after editing an item in Regulars, do not scroll up to the shopping list — stay in the same
   position"; "only allow the owner (me) to push a new look to every phone".

   WHAT THESE CHECKS HAVE TO PROVE (an iPhone has no scroll anchoring and can move the page on its own; the suite turns
   Chromium's anchoring off and moves the page to the top itself, as the phone did):
   - v3.41 held a Regular's place for 2 s after the press, and while Edit item was open only as long as something redrew it — so
     an edit that took longer (typing a name, a note) came back with the hold expired and the page left at the top. Now the hold
     lasts as long as Edit item is open, and 2 s after it closes, whether by Save or by tapping outside;
   - a jump that comes a moment after the sheet closes (the keyboard going away) is put back too;
   - only the list's owner sees "Use this look on every phone in the list": the person who first sent a look to every phone, or,
     until someone has, the list's first member. Anyone else sees who can, instead of the button;
   - this release is urgent too (every phone must stop offering the button to everyone);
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
  const [port] = process.argv.slice(2); const errors = []; let browser;
  try {
    const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
    /* SUPERSEDED by v3.43: the urgent mark was for v3.41 / v3.42 only and is gone from index.html. Still protects the way an
       urgent fix reaches every phone at once: the service worker honours <meta name="ml-release" content="now">. */
    const swTxt = fs.readFileSync(path.join(__dirname, '..', '..', 'sw.js'), 'utf8');
    ok('an urgent release can still skip the 24 h hold (sw.js honours <meta name="ml-release" content="now">)', /function urgent\(txt\)[^\n]*ml-release" content="now"/.test(swTxt), '');
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const phone = async (me, members, looks) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy/i.test(t)) return; errors.push(me + ': ' + t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push(me + ' PAGEERR ' + e.message));
      const items = []; for (let i = 0; i < 12; i++) items.push(it('i' + i, 'Item ' + i, ['fruit', 'vegetable', 'meat', 'fresh'][i % 4]));
      const ba = []; ['fruit', 'vegetable', 'meat', 'fresh'].forEach(c => { for (let i = 0; i < 10; i++) ba.push({ name: c + ' reg ' + i, cat: c, qty: 1, ts: 1 }); });
      await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
        localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(items)}, buyAgain:${JSON.stringify(ba)}, baTomb:{}, stores:[], storeMeta:{}, members:${JSON.stringify(members)}, name:"Groceries", v:2, mv:2, looks:${JSON.stringify(looks || {})} }));
        localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me",${JSON.stringify(me)}); if(localStorage.getItem("ml_optcoll")===null) localStorage.setItem("ml_optcoll","[]");
        localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
        localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_displays", JSON.stringify({shop:"large"})); localStorage.setItem("ml_caton","1"); })()`);
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1400);
      return { ctx, pg };
    };
    /* 1 — Regulars keep their place after a long edit */
    const { ctx, pg } = await phone('O', ['O', 'P']);
    await pg.addStyleTag({ content: '*{overflow-anchor:none!important}' });   // as an iPhone: no scroll anchoring
    const label = () => pg.evaluate(() => Math.round(document.querySelector('[data-rgcat="a|meat"]').getBoundingClientRect().top));
    await pg.evaluate(() => document.querySelector('[data-rgcat="a|meat"]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(300);
    await pg.click('[data-rgcat="a|meat"]'); await pg.waitForTimeout(600);
    const longEdit = async (name, close) => {
      const t = pg.locator('.rgi.reg-out').filter({ hasText: name }); await t.scrollIntoViewIfNeeded(); await pg.waitForTimeout(300);
      const b = await t.boundingBox(); const y0 = await label();
      await t.dispatchEvent('pointerdown', { pointerId: 1, clientX: b.x + 5, clientY: b.y + 5 }); await pg.waitForTimeout(700); await t.dispatchEvent('pointerup', { pointerId: 1 }); await pg.waitForTimeout(500);
      const open = await pg.evaluate(() => !!document.getElementById('sheet'));
      await pg.waitForTimeout(3200);   // a while in Edit item: longer than v3.41's 2 s
      await pg.evaluate(() => window.scrollTo(0, 0));   // a field in the sheet scrolls the page under it
      await close(); await pg.waitForTimeout(250);
      await pg.evaluate(() => window.scrollTo(0, 0));   // and the keyboard going away throws it up once more
      await pg.waitForTimeout(900);
      const closed = await pg.evaluate(() => !document.getElementById('sheet'));
      return { open, closed, y0, y1: await label() };
    };
    const r1 = await longEdit('Meat reg 5', () => pg.click('#saveBtn'));
    ok('a Regular edited for longer than 2 s, then Save: the page is put back where it was', r1.open && r1.closed && Math.abs(r1.y1 - r1.y0) <= 2, JSON.stringify(r1));
    const r2 = await longEdit('Meat reg 7', () => pg.mouse.click(195, 20));
    ok('…and the same when Edit item is closed by tapping outside it', r2.open && r2.closed && Math.abs(r2.y1 - r2.y0) <= 2, JSON.stringify(r2));
    const y4 = await label(); await pg.waitForTimeout(2300); await pg.evaluate(() => window.scrollBy(0, 120)); await pg.waitForTimeout(500);
    ok('the hold ends 2 s after the sheet closes (the page scrolls freely again)', Math.abs((await label()) - (y4 - 120)) <= 2, '');
    /* 2 — only the owner gives a look to every phone */
    const look = async (p) => { await p.evaluate(() => localStorage.setItem('ml_gapx', '9')); await openSettings(p, true); await p.waitForTimeout(700); /* SUPERSEDED by v3.44: the owner's "Use this look on every phone" button became the list's styles. SUPERSEDED by v3.74: "the button" is "Make default"
         in the menu of a style (here one just saved from this phone's look). Still protects who the owner is and that others are told who can. */
      p.on('dialog', d => d.accept());
      await ST.saveOwn(p, '.optpage', 'Look 1'); const id = await p.evaluate(() => document.querySelector('.optpage [data-style-use]').dataset.styleUse), m = await ST.menuOf(p, '.optpage', id);
      return { btn: !!id, def: /\bdef\b/.test(m.acts), hint: m.note.trim() }; };
    const a = await look(pg);
    ok('the list\'s first member (nobody has sent a look to every phone yet) sees the button', a.btn && a.def && !a.hint, JSON.stringify(a));
    await ctx.close();
    const P = await phone('P', ['O', 'P']); const b = await look(P.pg);
    /* SUPERSEDED by v3.46 (anyone can save a style; the owner alone picks the default): another member has the button too and
       is told who chooses the default. Still protects: the owner is named to the others. */
    ok('another member has it too (v3.46), and is told who chooses the default', b.btn && /Only O /.test(b.hint), JSON.stringify(b)); await P.ctx.close();
    const P2 = await phone('P', ['O', 'P'], { '*': { at: 5, by: 'P', keys: { ml_fill_v141: '1' } } }); const c = await look(P2.pg);
    ok('the person who already sent a look to every phone is the owner, even when not the first member', c.btn && !c.hint, JSON.stringify(c)); await P2.ctx.close();
    const O2 = await phone('O', ['O', 'P'], { '*': { at: 5, by: 'P', keys: { ml_fill_v141: '1' } } }); const d = await look(O2.pg);
    ok('…and then the first member is told P chooses the default (SUPERSEDED by v3.46: they keep the button)', d.btn && /Only P /.test(d.hint), JSON.stringify(d));
    const sent = await O2.pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('ml_cache_v101')); return c.looks['*'].by; });
    ok('nothing is sent from a phone that is not the owner\'s', sent === 'P', sent); await O2.ctx.close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
