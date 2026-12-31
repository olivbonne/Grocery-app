/* v3.89 (the household picked "bar and round +" from the mock-ups, 26 December 2026: "I definitely like the plus beside the … your pick is good"):
   the + is a round button beside the bottom bar on Shop, in one row with it.

   WHAT THESE CHECKS HAVE TO PROVE:
   - on Shop the bar and the + share one row: same height, a small gap, centred together, inside the screen at 360, 390 and 428 px, and the pill is gone;
   - with the bar's own Width, Height and Down set (the household's bar is narrower than the default) that still holds;
   - every tab still has a finger's width and its whole name; the list's last row can still be scrolled clear;
   - SUPERSEDED by v3.94 (O: "Change the shop too"): the three stand in a column over the + with their words beside them, and a hold opens the one used last; where the
     button sits, and the order, are in Advanced look. The checks below ask the same of the column: in O's order from the bottom, clear of each other, its x on the +;
   - a tap opens Type, Talk and Photo round the + ("I want f2 with type, talk, photo in that order starting from the bottom"): Type level with it, Talk at
     45 degrees, Photo straight above, at one distance, a thumb wide, clear of each other and of the screen's edges; its x stands exactly on the +;
   - Type opens the add sheet with its field focused (the keyboard rule), Talk listens on an iPhone (it was the box to dictate in), Photo the three ways to one (v397.js); the x, the
     dimmed page and Escape close it; a change from another phone does not; a hold asks where the + should sit, and the old places still work;
   - "make that an option. To say to have the plus on the left or the right": on the left everything is mirrored; the order can be changed; both are this phone's own,
     and no look carries them;
   - a place saved under the old key (ml_srchalign) does not bring the pill back; Plan and Settings keep the full bar and have no +;
   - Settings shows only what does something: beside the bar, no size, transparency or background rows for the button. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const { pickPhoto } = require('./_photo.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const ITEMS = ['Milk', 'Butter', 'Eggs', 'Feta', 'Tomato', 'Onion', 'Carrot', 'Apple', 'Banana', 'Bread', 'Rice', 'Pasta', 'Chicken', 'Beef', 'Salmon', 'Yogurt', 'Cheese', 'Garlic', 'Lemon', 'Spinach', 'Coffee', 'Tea', 'Flour', 'Sugar', 'Salt'].map((n, i) => ({ id: 'i' + i, name: n, cat: 'others', qty: 1, weight: '', checked: false, tags: [] }));
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async (w, keys = {}, ua) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', ...(ua ? { userAgent: ua } : {}) });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
      await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
        localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(ITEMS)}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O","P"], name:"Groceries", v:2, mv:2 }));
        localStorage.setItem("ml_hist_v101", JSON.stringify([{t:Date.now()-60000,a:"add",n:"milk"}])); localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
        localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_fill_v141","1"); localStorage.setItem("ml_fill","empty"); localStorage.setItem("ml_theme","light"); localStorage.setItem("ml_optcoll","[]");
        for(const [k,v] of Object.entries(${JSON.stringify(keys)})) localStorage.setItem(k, v); })()`);
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2200); return pg; };
    const geo = pg => pg.evaluate(() => { const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left * 10) / 10, r: Math.round(b.right * 10) / 10, t: Math.round(b.top * 10) / 10, b: Math.round(b.bottom * 10) / 10, w: Math.round(b.width), h: Math.round(b.height) }; };
      const bar = document.querySelector('#bottomnav'), p = document.querySelector('#shopAddFab');
      return { vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth, bar: r(bar), plus: r(p), inBar: !!(p && bar.contains(p)), pill: !!document.querySelector('#shopAddFabWrap'), bg: p ? getComputedStyle(p).backgroundColor : '',
        acc: (() => { const d = document.createElement('i'); d.style.color = 'var(--accent)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; })(),
        tabs: [...bar.querySelectorAll('.navbtn')].map(b => { const s = b.querySelector(':scope > span:last-child'); return { n: s.textContent, w: Math.round(b.getBoundingClientRect().width), fits: s.scrollWidth <= b.clientWidth }; }) }; });
    const row = g => g.plus && g.inBar && !g.pill && Math.abs(g.plus.t - g.bar.t) <= 1 && Math.abs(g.plus.b - g.bar.b) <= 1 && Math.abs(g.plus.w - g.plus.h) <= 1.5 && g.plus.l - g.bar.r >= 6 && g.plus.l - g.bar.r <= 10;
    const middle = g => Math.abs((g.bar.l + g.plus.r) / 2 - g.vw / 2) <= 1.5;
    const shot = async (pg, n) => { if (out) await pg.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }); };

    const sizes = await Promise.all([360, 390, 428].map(async w => { const pg = await open(w), g = await geo(pg); await shot(pg, w); return { pg, g, w }; }));
    for (const { g, w } of sizes) {
      ok(`${w}: the + is a round button in the bar's row, and the pill is gone`, row(g), JSON.stringify(g));
      ok(`${w}: …centred with the bar, 10 px or more from both edges, nothing sideways`, middle(g) && g.bar.l >= 10 && g.vw - g.plus.r >= 10 && g.sw <= g.vw, JSON.stringify([g.bar.l, g.plus.r, g.sw]));
      ok(`${w}: …every tab a finger wide with its whole name`, g.tabs.length === 3 /* v4.11: Recipes, Week, Shop */ /* SUPERSEDED by v3.96: Settings is in the ⋯ */ && g.tabs.every(t => t.w >= 60 && t.fits), JSON.stringify(g.tabs)); }
    const { pg, g } = sizes[1];
    ok('it wears the accent colour', g.bg === g.acc, g.bg + ' ' + g.acc);
    const end = await pg.evaluate(async () => { window.scrollTo(0, document.documentElement.scrollHeight); await new Promise(r => setTimeout(r, 300)); const t = [...document.querySelectorAll('#zoomer .pill')].filter(e => e.getClientRects().length).pop().getBoundingClientRect(), b = document.querySelector('#bottomnav').getBoundingClientRect(); window.scrollTo(0, 0); return Math.round(b.top - t.bottom); });
    ok('the last row can be scrolled clear of the bar', end >= 0, end);

    const own = await open(428, { ml_navw: '280', ml_barpadb: '6', ml_navy: '20', ml_srchalign: 'left' }), o = await geo(own); await shot(own, 'own');
    ok('a narrower, taller, lower bar of their own: same row, centred together', row(o) && middle(o) && o.bar.w === 280, JSON.stringify(o));
    ok('…and a place saved under the old key does not bring the pill back', !o.pill, '');

    /* the fan */
    const fan = p => p.evaluate(() => { const c = e => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, l: b.left, r: b.right, t: b.top, b: b.bottom }; }, f = document.querySelector('#addFan');
      if (!f) return null; const B = [...f.querySelectorAll('[data-way]')], x = c(f.querySelector('#fanX')), p = c(document.querySelector('#shopAddFab')), m = B.map(c);
      let near = 1e9; [...m, x].forEach((a, i, all) => all.forEach((z, j) => { if (j > i) near = Math.min(near, Math.hypot(a.x - z.x, a.y - z.y) - (a.w + z.w) / 2); }));
      return { order: B.map(b => b.dataset.way).join(), words: B.map(b => b.querySelector('.fanw').textContent.trim()).join(), side: Math.sign(B[0].querySelector('.fanw').getBoundingClientRect().left - m[0].l), fits: B.every(b => { const s = b.querySelector('.fanw').getBoundingClientRect(); return s.left >= 6 && s.right <= innerWidth - 6; }), w: Math.min(...m.map(a => a.w)), on: Math.hypot(x.x - p.x, x.y - p.y),
        at: m.map(a => [Math.round(a.x - p.x), Math.round(p.y - a.y)]), near: Math.round(near * 10) / 10, edges: m.map(a => [a.l, a.r, a.t, a.b].map(Math.round)), inside: m.every(a => a.l >= 6 && a.r <= innerWidth - 6 && a.t > 0 && a.b <= Math.max(innerHeight, p.b)), focus: (document.activeElement || {}).dataset?.way || '' }; });
    const press = async p => { await p.locator('#shopAddFab').click(); await p.waitForTimeout(450); return fan(p); };
    const good = (f, s) => f && f.on < 1 && f.w === 68 && f.near >= 4 && f.inside && f.fits && f.side === s && f.at.every(a => Math.abs(a[0]) <= 1) && f.at[0][1] >= 76 && f.at[0][1] < f.at[1][1] && f.at[1][1] < f.at[2][1] && f.at[2][1] <= 240;
    for (const { pg: p, w } of sizes) { const f = await press(p); await shot(p, 'fan-' + w); ok(`${w}: + opens Type at the bottom, Talk, then Photo at the top, over it`, good(f, -1) && f.order === 'type,talk,photo' && f.words === 'Type,Talk,Photo', JSON.stringify(f)); }
    await pg.locator('#fanX').click(); await pg.waitForTimeout(150); const x1 = await fan(pg); await press(pg); await pg.mouse.click(60, 200); await pg.waitForTimeout(150); const x2 = await fan(pg); await press(pg); await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
    ok('the ×, the dimmed page and Escape close it, and the page did nothing', !x1 && !x2 && !(await fan(pg)) && !(await pg.evaluate(() => document.querySelector('.sheet'))), '');
    const fo = await press(own); await shot(own, 'fan-own'); ok('…round their own bar too', good(fo, -1), JSON.stringify(fo));
    await press(pg); const ch = pg.waitForEvent('filechooser', { timeout: 4000 }).catch(() => null); await pickPhoto(pg, '[data-way="photo"]'); const fc = await ch;   /* v3.97: Camera, Photo library, File first; Photo library is the phone's own choice */
    ok('Photo asks the phone for a picture, camera or album', !!fc && await fc.element().evaluate(e => e.accept === 'image/*' && !e.hasAttribute('capture')) && !(await fan(pg)), String(!!fc));

    await press(pg); await pg.locator('[data-way="type"]').click(); await pg.waitForTimeout(1500);
    const add = await pg.evaluate(() => ({ sheet: !!document.querySelector('#addSheet'), f: document.activeElement && document.activeElement.id }));
    ok('Type opens the add sheet, its field focused', add.sheet && add.f === 'mainInput', JSON.stringify(add));
    await pg.locator('#addDone').click(); await pg.waitForTimeout(1500);
    ok('…and it is back in its row afterwards', row(await geo(pg)), JSON.stringify(await geo(pg)));
    const hold = async () => { const b = await pg.locator('#shopAddFab').boundingBox(); await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pg.mouse.down(); await pg.waitForTimeout(700); await pg.mouse.up(); await pg.waitForTimeout(500); };
    await hold(); ok('a hold opens the one used last, with no column', await pg.evaluate(() => !!document.querySelector('#addSheet') && !document.querySelector('.addfan')), ''); await pg.locator('#addDone').click(); await pg.waitForTimeout(1500);
    /* where it sits is in Advanced look now; the wide button over the list keeps its hold */
    const place = async q => { await openSettings(pg, true); await pg.waitForTimeout(900); await pg.evaluate(() => document.querySelector('#optLook').click()); await pg.waitForTimeout(500); await pg.evaluate(() => document.querySelector('[data-lk-area="plus"]').click()); await pg.waitForTimeout(400); await pg.evaluate(q => document.querySelector(q).click(), q); await pg.waitForTimeout(500); await pg.evaluate(() => document.querySelector('#cartNav, #cartNavP, #cartNavS').click()); await pg.waitForTimeout(900); };
    await place('.addplace [data-opt-srchalign="left"]'); await hold();
    const places = await pg.evaluate(() => [...document.querySelectorAll('[data-fabside], [data-fabalign]')].map(b => (b.dataset.fabside || b.dataset.fabalign) + (b.classList.contains('on') ? '*' : '')).join());
    ok('…and a hold on the wide one still asks where it should sit', places === 'l,r,left*,center,right' && !(await fan(pg)), places); await shot(pg, 'hold');
    await pg.locator('[data-fabalign="center"]').click(); await pg.waitForTimeout(600);
    const c = await geo(pg); ok('Centre brings the wide button back over a full bar', c.pill && !c.inBar && c.plus.w > 300 && c.bar.w > 340 && c.bar.t - c.plus.b >= 10, JSON.stringify([c.pill, c.plus, c.bar]));
    await pg.locator('#shopAddFab').click(); await pg.waitForTimeout(1300); ok('…and that one opens the add sheet straight away, as before', await pg.evaluate(() => !!document.querySelector('#addSheet') && !document.querySelector('#addFan')), ''); await pg.locator('#addDone').click(); await pg.waitForTimeout(1500);
    await hold(); await pg.locator('[data-fabside="l"]').click(); await pg.waitForTimeout(600); const lg = await geo(pg), lf = await press(pg); await shot(pg, 'fan-left');
    ok('beside the bar on the left: the same row, mirrored, centred together', lg.plus && lg.inBar && !lg.pill && lg.bar.l - lg.plus.r >= 6 && lg.bar.l - lg.plus.r <= 10 && Math.abs((lg.plus.l + lg.bar.r) / 2 - lg.vw / 2) <= 1.5 && Math.abs(lg.plus.t - lg.bar.t) <= 1, JSON.stringify(lg));
    ok('…and the three open the other way, in the same order', good(lf, 1) && lf.order === 'type,talk,photo', JSON.stringify(lf)); await pg.locator('#fanX').click();
    await pg.locator('#planNav').click(); await pg.waitForTimeout(900); const pl = await geo(pg);
    ok('Plan has its + in the same place (v3.94; it had none)', !pl.plus && !pl.pill && Math.abs(pl.bar.l - lg.bar.l) < 1 && await pg.evaluate(l => Math.abs(document.querySelector('#planAddFab').getBoundingClientRect().left - l) < 1, lg.plus.l), JSON.stringify([pl.bar, lg.bar]));
    await openSettings(pg); await pg.waitForTimeout(900); const st = await geo(pg);
    ok('Settings too', !st.plus && st.bar.w > 340, JSON.stringify(st.bar));
    const opt = s => pg.evaluate(q => { const e = document.querySelector(q); e.click(); }, s);
    const adding = await pg.evaluate(() => document.querySelectorAll('.optctrl > .seg > [data-opt-addside]').length); await opt('#optLook'); await pg.waitForTimeout(500); await opt('[data-lk-area="plus"]'); await pg.waitForTimeout(400); const say = () => pg.evaluate(() => [...document.querySelectorAll('.optctrl > .seg > [data-opt-addside]')].filter(b => b.classList.contains('on')).map(b => b.dataset.optAddside).join() + '|' + [...document.querySelectorAll('.addord')].pop().textContent.replace(/\d/g, ' ').trim().split(/\s+/).join());
    const s0 = await say(); await opt('[data-opt-addup="shop|photo"]'); await pg.waitForTimeout(200); await opt('[data-opt-addup="shop|photo"]'); await pg.waitForTimeout(200); await opt('[data-opt-addside="r"]'); await pg.waitForTimeout(300); const s1 = await say(); await pg.evaluate(() => { const e = document.querySelector('.addord'); for (let n = e; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).display === 'none') n.dataset.hid = 1; e.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(200); await shot(pg, 'settings');
    ok('Settings: the side in Shopping › Adding, the order in Advanced look › + button, both kept', adding === 2 && s0 === 'l|Type,Talk,Photo' && s1 === 'r|Photo,Type,Talk', JSON.stringify([s0, s1]));
    await pg.evaluate(() => document.querySelector('#cartNav, #cartNavP, #cartNavS').click()); await pg.waitForTimeout(900); const f2 = await press(pg); ok('…and the + follows', good(f2, -1) && f2.order === 'photo,type,talk', JSON.stringify(f2)); await pg.locator('#fanX').click();
    const appjs = fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'app.js'), 'utf8'); ok('they are this phone\'s own: no look carries them', (appjs.match(/\|ml_addside\$\|ml_addorder\[23\]\?\$\|ml_addlast\[23\]\?\$\|ml_addslid\$[|)]/g) || []).length === 2, '');
    const M = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'addfan.js'), 'utf8')));
    ok('whatever was stored, each way is there once', M.addOrder('shop', 'talk,talk,x').join() === 'talk,type,photo' && M.addOrder('shop', '').join() === 'type,talk,photo' && M.addOrder('plan', 'search,photo,social').join() === 'photo,type,talk' /* v4.03: three on Recipes; what an older version stored drops out */, '');
    /* an iPhone: Talk listens by itself (SUPERSEDED, O, 27 December 2026: it was the box with the keyboard's microphone); and in French */
    const ip = await open(390, { ml_lang: 'fr' }, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.3 Mobile/15E148 Safari/604.1'), ff = await press(ip); await shot(ip, 'fan-fr');
    ok('in French, each word fits its button', good(ff, -1) && ff.words === 'Écrire,Parler,Photo', JSON.stringify(ff)); await ip.locator('[data-way="talk"]').click(); await ip.waitForTimeout(600);
    ok('Talk on an iPhone opens the sheet that listens, with no keyboard, and the box to dictate in one press away', await ip.evaluate(() => !!document.querySelector('#talkSheet') && !document.querySelector('#dictBox')), ''); await ip.locator('#talkKbd').click(); await ip.waitForTimeout(300);
    ok('…focused, so the keyboard and its microphone come up', await ip.evaluate(() => (document.activeElement || {}).id) === 'dictBox', '');
    const src = await pg.evaluate(async () => { const u = [...performance.getEntriesByType('resource')].map(e => e.name).find(n => /js\/lookpage\.js/.test(n)); return (await fetch(u)).text(); });
    ok('beside the bar, Settings leaves out the rows that would do nothing', /srchAlign\(\)==="bar" \?/.test(src), '');
  } catch (e) { ok('the suite ran to the end', false, e.message.slice(0, 300)); }
  if (browser) await browser.close();
  ok('no console or page errors', !errors.length, errors.join(' | '));
  for (const [n, c, x] of results) console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  → ' + x));
  const bad = results.filter(r => !r[1]).length; console.log(`${results.length - bad}/${results.length}`); process.exit(bad ? 1 : 0);
})();
