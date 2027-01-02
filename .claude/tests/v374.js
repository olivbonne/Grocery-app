/* v3.74 (the household, trying the new Settings on a phone, 25 December 2026): "when I change the style, it goes back to the
   setting page instead of staying inside the look page"; "the star one should be the first"; the ready looks under Start from
   removed; "I want to make the market the factory default, across everything" (Market is their ★ style); "can it be saved
   automatically?"; "For style, why do we need another screen?"; "it should be style, theme, tile";
   Store, Sort, Fly to cart: "I'd like it to drop down below"; the wallpapers "all on one line"; "put the variable as the first choice"; "all the
   sliders come out of the screen". "Your own" and the chips' menus are built from the mock-ups they picked.

   WHAT THESE CHECKS HAVE TO PROVE:
   - a style picked on Look leaves the person on Look, at the same place on the page, wearing the style; Back still goes back;
   - an update the app takes by itself while a section (or a page inside one) is open comes back to that page too;
   - a style picked in the ⋯ menu stays in Shop, and Settings opened after it starts on its first screen;
   - closing and opening the app still opens Settings on its first screen (only the app's own reloads keep the page);
   - the ★ style comes first, the others keep their order; moving the ★ moves it; the order the lists share is not rewritten by looking at it;
   - Manage styles, Start from, its ready looks and Factory default are gone; everything they did is on Look: Reset look, and the
     menu of the style that is on (Make default, or "This is the default"; Update with Your own; Delete, tapped twice);
   - Reset look puts the ★ style on whatever the phone wears, takes away what was set by hand, and the phone follows the ★ again;
     wearing it already, it says so; on a list with no ★ it gives the app's own Market; a new phone takes the ★ style by itself;
   - "Your own": not there until a setting is changed by hand (also straight after a style was put on, with Settings still open);
     then lit, with nothing to save; another style put on leaves it there, not lit; a tap puts the same look back; a second tap
     opens its menu; Save as a new style (an empty or taken name is refused, in words), Update the style it came from, Discard;
     it stays on this phone, never in the list; the same in the ⋯ menu;
   - Delete keeps the last style, and the ★ passes to the next one, which the button names first;
   - Group by category counts as part of the look, and stays with Tiles;
   - the first screen: Language; Look, Shopping, Planning and Account; Help on its own;
   - Look is Style with Reset look, Theme (Light/Dark, Wallpaper, Text size), then Advanced look; Shopping is Tiles (the looks, the two groupings, Show
     all info, Icons, Convert amounts), Your shop, Adding, Restock suggestions, Prices & cards; Planning is Meal slots and Recipes from other apps;
     Account is Your account, Lists & people, Siri, then Save a copy, Restore, Privacy and Leave or erase, in red; the backups fold under Restore; a group is one card with its name at the top, set the same on every page;
   - Wallpaper is one line: None, purple, teal, peach, green, any colour; a phone that wears a dropped one keeps it, shown as chosen; a colour
     of your own has Darker and Lighter on a row of their own;
   - Help is Send feedback and Diagnostics, its checks tucked under their row; Location diagnostics says how far each shop is;
   - Privacy opens inside Settings, with the text of /privacy.html word for word, in the app's colours; with no signal it says so;
   - on Shopping, Store, Sort and Fly to cart (and History, in Account) drop down below their row and fold away again: no page opens, nothing scrolls away when something is
     picked, the row says the pick, and the search still finds what is inside;
   - Rows and Choices: Variable first, no Default or Classic, on every slider;
   - nothing in Settings or Advanced look runs past its frame: 360 and 390 px, French, text at 130%.
   This suite never stores ml_optcoll "[]" (the one-page view), so it meets the pages a person meets: the check v3.72 lacked. 
   SUPERSEDED by v4.12: the row of styles also holds two that come with the app (claude-light, claude-dark; v412.js). Still protects: the list's own, in their order. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ST = require('./_styles.js'), WIDE = require('./_wide.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const T = Date.now(), MKT = { ml_fill_v141: '1', ml_fill: 'empty', ml_theme: 'light' };   // as a saved style is: with its theme
const LOOKS = { '#styles': { at: T, by: 'O', def: 'm', list: [
  { id: 'p', name: 'Paper', keys: { ml_fill_v141: '1', ml_linew: 'thin', ml_theme: 'light' }, at: T }, { id: 'a', name: 'Airy', keys: { ml_fill_v141: '1', ml_linew: 'bold', ml_theme: 'light' }, at: T },
  { id: 'm', name: 'Market', keys: MKT, at: T }, { id: 'd', name: 'Dark', keys: { ml_fill_v141: '1', ml_theme: 'dark' }, at: T }] }, '*': { at: T, by: 'O', keys: MKT } };
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 560 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
    pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 160)); });
    pg.on('pageerror', e => errors.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
    await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
      localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"i1",name:"Milk",cat:"fresh",qty:1,weight:"",checked:false,tags:[]}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O","P"], name:"Groceries", v:2, mv:2, looks:${JSON.stringify(LOOKS)} }));
      localStorage.setItem("ml_hist_v101", JSON.stringify([{t:Date.now()-60000,a:"add",n:"milk"}])); localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_fill_v141","1"); })()`);
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(3000);
    const shot = async n => { if (out) await pg.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }); };
    /* where the person is: the title, a way back, how far down, and the styles on screen (* = the lit one) */
    const at = () => pg.evaluate(() => { const v = e => e.getClientRects().length > 0; const tt = document.querySelector('#topfix .title');
      return { title: tt ? tt.textContent.trim() : '', back: !!document.querySelector('#lookBack'), y: Math.round(scrollY), left: sessionStorage.getItem('ml_backto'),
        chips: [...document.querySelectorAll('[data-style-use]')].filter(b => !/^claude-/.test(b.dataset.styleUse || '')).filter(v).map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')),
        menu: [...document.querySelectorAll('.optpage .chipmenu > *')].filter(v).map(e => e.textContent.trim()).join('|') }; });
    const ls = k => pg.evaluate(k => localStorage.getItem(k), k);
    const tap = async s => { await pg.locator(s).filter({ visible: true }).first().click(); await pg.waitForTimeout(450); };
    /* a control that reloads the app: tapped where it is, then the new page is waited for by a mark the old one carries */
    const tapReload = async (sel, text) => { await pg.evaluate(() => { window.__old = 1; });
      const y = await pg.evaluate(({ sel, text }) => { const b = [...document.querySelectorAll(sel)].find(e => e.getClientRects().length && (!text || e.textContent.trim() === text)); const y = Math.round(scrollY); b.click(); return y; }, { sel, text });
      await pg.waitForFunction(() => !window.__old && document.querySelector('#topfix'), null, { timeout: 8000 }); await pg.waitForTimeout(2500); return y; };
    const home = async () => { await openSettings(pg, true); await pg.waitForTimeout(500); };

    /* ── A. Look ── */
    await home(); await tap('.optsect[data-sect="Look"]');
    const a0 = await at(); await shot('look');
    ok('Look shows the ★ style first, the others in their order', JSON.stringify(a0.chips) === '["★ Market*","Paper","Airy","Dark"]', JSON.stringify(a0.chips));
    await pg.evaluate(() => scrollTo(0, 60)); await pg.waitForTimeout(150);
    const y1 = await tapReload('[data-style-use="a"]'); const a1 = await at(); await shot('look-after');
    ok('a style picked on Look: the person is still on Look, with its way back', a1.title === 'Look' && a1.back, JSON.stringify(a1));
    ok('…the style is worn, and lit', await ls('ml_linew') === 'bold' && a1.chips.includes('Airy*'), JSON.stringify(a1.chips));
    ok('…at the same place on the page', y1 === 60 && Math.abs(a1.y - y1) <= 2, `${y1} → ${a1.y}`);
    ok('…and nothing is left written down for later', a1.left === null, String(a1.left));
    await tapReload('[data-style-use="m"]'); const a2 = await at();
    ok('…again, back to the ★ style: still on Look', a2.title === 'Look' && a2.chips[0] === '★ Market*', JSON.stringify(a2));
    await tap('#lookBack'); const a3 = await at();
    ok('Back goes to the first screen', a3.title === 'Settings' && !a3.back, JSON.stringify(a3));

    /* ── B. no page of their own; Reset look ── */
    await tap('.optsect[data-sect="Look"]');
    ok('Manage styles, Start from, its ready looks and Factory default are gone', await pg.evaluate(() => !document.querySelector('#optStyles,#styleSave,#styleBox,[data-preset],#optAppFactory,.optrow-slots') && !/Start from|Manage styles/.test(document.querySelector('.optpage').textContent)), '');
    const worn = () => pg.evaluate(() => { const g = k => localStorage.getItem(k), m = JSON.parse(g('ml_mystyle') || '{}'); return { theme:g('ml_theme'), fill:g('ml_fill'), lw:g('ml_linew'), acc:g('ml_accent'), id:m.id, own:!!document.querySelector('[data-style-own].on') }; });
    const isMarket = w => w.theme === 'light' && w.fill === 'empty' && w.lw === null && w.acc === null && w.id === '' && !w.own;
    await tapReload('[data-style-use="d"]'); await tapReload('#styleReset'); const r1 = await at(), w1 = await worn(); await shot('look-reset');
    ok('Reset look from another style: the ★ style, followed, still on Look', isMarket(w1) && r1.title === 'Look' && r1.chips[0] === '★ Market*', JSON.stringify({ w1, r1 }));
    await pg.evaluate(() => { localStorage.setItem('ml_accent', 'black'); localStorage.setItem('ml_linew', 'bold'); });
    await tapReload('#styleReset'); const w2 = await worn();
    ok('Reset look from a look changed by hand: the ★ style, nothing of the old look left', isMarket(w2), JSON.stringify(w2));
    await pg.evaluate(() => { window.__old = 1; document.querySelector('#styleReset').click(); }); await pg.waitForTimeout(500);
    ok('…wearing it already, it says so and nothing reloads', await pg.evaluate(() => window.__old === 1 && /already wears “Market”/.test(document.body.textContent)), '');
    await pg.evaluate(() => { delete window.__old; });

    /* ── C. an update taken while Settings is open ── */
    const isIdx = u => u.pathname === '/index.html' && !u.search;
    const update = async () => { await ctx.route(isIdx, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<script src="/js/app.js?v=99.99"></script>' }));
      await pg.evaluate(() => { window.__old = 1; const real = Date.now; let hid = true; Object.defineProperty(document, 'hidden', { configurable: true, get: () => hid });
        document.dispatchEvent(new Event('visibilitychange')); Date.now = () => real() + 61000; hid = false; document.dispatchEvent(new Event('visibilitychange')); });
      await pg.waitForFunction(() => !window.__old && document.querySelector('#topfix'), null, { timeout: 8000 }); await pg.waitForTimeout(1500); await ctx.unroute(isIdx); };
    await home(); await tap('.optsect[data-sect="Shopping"]'); await tap('[data-optfold="Behaviour"]'); const c0 = await at(), sortOpen = () => pg.evaluate(() => [...document.querySelectorAll('[data-opt-sound]')].some(e => e.getClientRects().length));
    await update(); const c1 = await at();
    ok('an update taken on Shopping with Behaviour open comes back to it, still open', c0.title === 'Shopping' && c1.title === 'Shopping' && c1.back && await sortOpen(), JSON.stringify([c0.title, c1.title]));
    await home(); await tap('.optsect[data-sect="Account"]'); await tap('.optgo[data-optgo="Leave or erase"]'); await update(); const c2 = await at();
    ok('…and on a page inside a page, that page', c2.title === 'Leave or erase', c2.title);
    await tap('#lookBack'); ok('…whose Back goes to its section', (await at()).title === 'Account', '');

    /* ── D. an ordinary start, and the ⋯ menu ── */
    await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); const d1 = await at();
    ok('the app opened again: Settings starts on its first screen', d1.title === 'Settings' && !d1.back, JSON.stringify(d1));
    await pg.evaluate(() => document.querySelector('[id^="cartNav"]').click()); await pg.waitForTimeout(700); await tap('#shopMenu', 900);   /* SUPERSEDED by v4.04 (O: the gear opens Settings at once; there is no ⋯ menu): its styles are the first row of Settings */
    const m = await pg.evaluate(() => [...document.querySelectorAll('.optstytop [data-style-use]')].filter(b => !/^claude-/.test(b.dataset.styleUse || '')).map(b => b.textContent.trim()));
    ok('the first row of Settings shows the ★ style first too', m[0] === '★ Market' && m.length === 4 /* Your own is not a style */, JSON.stringify(m));
    await tapReload('.optstytop [data-style-use="d"]'); const d2 = { title: (await at()).title };
    ok('a style picked there stays on the first screen of Settings', d2.title === 'Settings' && await ls('ml_theme') === 'dark', JSON.stringify(d2));
    await home(); ok('…and Settings opened next starts on its first screen', (await at()).title === 'Settings', '');

    /* ── O. Your own ── */
    const own = root => pg.evaluate(root => { const r = [...document.querySelectorAll(root)].find(e => e.getClientRects().length), o = r && r.querySelector('[data-style-own]'); const mn = r && r.parentElement.querySelector('.chipmenu');
      return { there: !!o, on: !!o && o.getAttribute('aria-pressed') === 'true', lit: r ? [...r.querySelectorAll('.on')].map(b => b.textContent.trim()).join() : '', menu: mn ? [...mn.children].map(b => b.textContent.trim()).join('|') : '', save: !!document.querySelector('[data-style-save]') }; }, root);
    const look = async () => { await home(); await tap('.optsect[data-sect="Look"]'); }, CH = '.optpage .stylechips';
    await look(); await tapReload('[data-style-use="m"]'); await pg.evaluate(() => localStorage.removeItem('ml_myown')); await look(); const o0 = await own(CH);
    ok('wearing a style as it is: no "Your own", nothing to save', !o0.there && o0.lit === '★ Market' && !o0.save, JSON.stringify(o0));
    const cat0 = await ls('ml_caton'); await home(); await tap('.optsect[data-sect="Look"]'); /* the tiles are in Look (v3.92), and still part of the look */ await pg.evaluate(() => { const b = [...document.querySelectorAll('.optrow')].find(r => r.getClientRects().length && /^Group by category/.test(r.textContent.trim())); [...b.querySelectorAll('button')].find(x => !x.classList.contains('on') && !x.classList.contains('infobtn')).click(); }); await pg.waitForTimeout(500);
    await look(); const o1 = await own(CH), cat1 = await ls('ml_caton'); await shot('own');
    ok('Group by category changed (with Tiles, as before): "Your own" is there and lit', cat1 !== cat0 && o1.on && o1.lit === 'Your own', JSON.stringify({ o1, cat0, cat1 }));
    await tapReload('[data-style-use="a"]'); const o2 = await own(CH);
    ok('another style put on: "Your own" stays, not lit; still on Look', o2.there && !o2.on && o2.lit === 'Airy' && (await at()).title === 'Look' && await ls('ml_linew') === 'bold', JSON.stringify(o2));
    await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2500); await look();
    ok('…also after the app is closed and opened', (await own(CH)).there, '');
    await tapReload('[data-style-own]'); const o3 = await own(CH);
    ok('a tap puts the same look back', o3.on && o3.lit === 'Your own' && o3.menu === '' && await ls('ml_caton') === cat1 && await ls('ml_linew') === null && await ls('ml_fill') === 'empty', JSON.stringify(o3));
    await tap('[data-style-own]'); const o4 = await own(CH); await shot('own-menu');
    ok('a second tap opens its menu', o4.menu === 'Save as a new style|Update Market with this look|Discard my changes', JSON.stringify(o4));
    await tapReload('[data-chip="drop"]'); const o5 = await own(CH);
    ok('Discard my changes: the style it was made from (★ Market), and "Your own" is gone', !o5.there && o5.lit === '★ Market' && await ls('ml_caton') !== cat1 && await ls('ml_myown') === null, JSON.stringify(o5));
    await tapReload('[data-style-use="a"]'); await pg.evaluate(() => localStorage.setItem('ml_accent', 'black')); await look();
    await tap('[data-style-own]'); await tapReload('[data-chip="drop"]'); const o6 = await own(CH);
    ok('…made from another style, that one', o6.lit === 'Airy' && !o6.there && await ls('ml_accent') === null, JSON.stringify(o6));
    await pg.evaluate(() => localStorage.setItem('ml_accent', 'black')); await look(); await tap('[data-style-own]'); await tap('[data-chip="save"]'); await shot('own-name');
    const err = () => pg.evaluate(() => [...document.querySelectorAll('.chiperr')].find(e => e.getClientRects().length)?.textContent || '');
    const field = pg.locator('[data-chip-name]').filter({ visible: true }).first();
    ok('Save as a new style asks for a name, ready to type', await field.evaluate(e => document.activeElement === e), '');
    await tap('[data-chip="go"]'); const e1 = await err(); await field.fill('paper'); await tap('[data-chip="go"]'); const e2 = await err();
    ok('an empty name and a taken one are refused, in words', /Enter a name/.test(e1) && /taken/.test(e2), JSON.stringify([e1, e2]));
    await field.fill('Cosy'); await field.press('Enter'); await pg.waitForTimeout(700); const o7 = await own(CH);
    const saved = await pg.evaluate(() => { const L = JSON.parse(localStorage.getItem('ml_cache_v101')).looks; return { s: L['#styles'].list.find(s => s.name === 'Cosy'), leak: JSON.stringify(L).includes('ml_myown') }; });
    ok('…a new one makes it a style of the list, worn; "Your own" is gone', !o7.there && o7.lit === 'Cosy' && saved.s && saved.s.keys.ml_accent === 'black' && saved.s.keys.ml_linew === 'bold' && !saved.leak, JSON.stringify({ o7, saved }));
    await pg.evaluate(() => localStorage.setItem('ml_accent', 'green')); await look(); await tapReload('#styleReset'); const o8 = await own(CH);
    ok('Reset look keeps it too: ★ Market worn, "Your own" beside it', o8.lit === '★ Market' && o8.there && !o8.on, JSON.stringify(o8));
    await pg.evaluate(() => document.querySelector('[id^="cartNav"]').click()); await pg.waitForTimeout(700); await tap('#shopMenu', 900); await home();   // SUPERSEDED by v4.11: the gear opens Settings where it was left, here Look
    await tapReload('.optstytop [data-style-own]'); await tap('.optstytop [data-style-own]'); const o9 = await own('.optstytop .stylechips'); await shot('own-menu-shop');
    ok('the first row of Settings does the same: back on with a tap, its menu with the next', o9.on && o9.menu === 'Save as a new style|Update Cosy with this look|Discard my changes' && await ls('ml_accent') === 'green', JSON.stringify(o9));
    await tapReload('.optstytop [data-chip="drop"]'); await pg.evaluate(() => { const L = JSON.parse(localStorage.getItem('ml_cache_v101')); L.looks['#styles'].list = L.looks['#styles'].list.filter(s => s.name !== 'Cosy'); localStorage.setItem('ml_cache_v101', JSON.stringify(L)); localStorage.removeItem('ml_stylelib'); localStorage.setItem('ml_mystyle', JSON.stringify({ id:'', at:0, h:'', pend:1 })); });
    await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2500);

    /* ── E. the menu of a style, and the ★ ── */
    const kept = () => pg.evaluate(() => JSON.parse(localStorage.getItem('ml_cache_v101')).looks['#styles'].list.map(s => s.id).join());
    ok('the order the lists share is as it was', await kept() === 'p,a,m,d', await kept());
    await look(); await pg.evaluate(() => { localStorage.removeItem('ml_myown'); }); await look(); await tap('[data-style-use="m"]'); const k0 = await at(); await shot('style-menu');
    ok('a tap on the style that is on opens its menu; the ★ one says it is the default', k0.menu === 'This is the default|Update with Your own|Delete' && k0.title === 'Look', JSON.stringify(k0));
    await tap('[data-chip="updown"]'); ok('Update with nothing of your own: it says so, and changes nothing', await pg.evaluate(() => /Nothing to update with yet/.test(document.body.textContent)), '');
    await tap('[data-style-use="m"]'); ok('another tap closes it', (await at()).menu === '', '');
    await tapReload('[data-style-use="d"]'); await tap('[data-style-use="d"]'); const k1 = await at();
    ok('another style\'s menu has Make default', k1.menu === 'Make default|Update with Your own|Delete', JSON.stringify(k1));
    await tap('[data-chip="def"]'); await pg.waitForTimeout(500); const k2 = await at();
    ok('…which moves the ★: that style first, still on Look', k2.title === 'Look' && k2.chips.join() === '★ Dark*,Paper,Airy,Market' && await pg.evaluate(() => JSON.parse(localStorage.getItem('ml_cache_v101')).looks['*'].keys.ml_theme) === 'dark', JSON.stringify(k2));
    await tapReload('[data-style-use="m"]'); await tapReload('#styleReset'); const w3 = await worn();
    ok('…and Reset look gives the new ★ style', w3.theme === 'dark' && w3.lw === null && w3.id === '', JSON.stringify(w3));
    /* an own look made from Paper: into Paper from its menu, then into Airy from Airy's */
    const keyOf = (id, k) => pg.evaluate(({ id, k }) => (JSON.parse(localStorage.getItem('ml_cache_v101')).looks['#styles'].list.find(s => s.id === id) || { keys: {} }).keys[k], { id, k });
    await tapReload('[data-style-use="p"]'); await pg.evaluate(() => localStorage.setItem('ml_accent', 'green')); await look(); await tap('[data-style-own]'); await tap('[data-chip="upd"]'); await pg.waitForTimeout(500); const k3 = await own(CH);
    ok('Update Paper with this look: the style has it, worn; "Your own" is gone', await keyOf('p', 'ml_accent') === 'green' && k3.lit === 'Paper' && !k3.there, JSON.stringify(k3));
    await pg.evaluate(() => localStorage.setItem('ml_accent', 'black')); await look(); await tapReload('[data-style-use="a"]'); await tap('[data-style-use="a"]'); await tapReload('[data-chip="updown"]'); const k4 = await own(CH);
    ok('Update with Your own, from another style\'s menu: that style has it, worn; Paper is as it was', await keyOf('a', 'ml_accent') === 'black' && await ls('ml_accent') === 'black' && await keyOf('p', 'ml_accent') === 'green' && k4.lit === 'Airy' && !k4.there, JSON.stringify(k4));
    await tap('[data-style-use="a"]'); await tap('[data-chip="del"]'); const k5 = await at();
    ok('Delete asks once more, on its own line', /Tap again to delete Airy$/.test(k5.menu) && await kept() === 'p,a,m,d', JSON.stringify(k5));
    await tapReload('[data-chip="delgo"]'); const k6 = await at();
    ok('…then it is gone, and the phone wears the ★ style, on Look', await kept() === 'p,m,d' && k6.title === 'Look' && k6.chips.join() === '★ Dark*,Paper,Market', JSON.stringify(k6));
    await tap('[data-style-use="d"]'); await tap('[data-chip="del"]'); const k7 = await at(); await shot('style-delete');
    ok('deleting the ★ style: it says which one takes the ★', /Tap again to delete Dark\. Paper becomes the default\./.test(k7.menu), JSON.stringify(k7));
    await tapReload('[data-chip="delgo"]'); const k8 = await at();
    ok('…and it does', await kept() === 'p,m' && k8.chips.join() === '★ Paper*,Market' && await ls('ml_accent') === 'green', JSON.stringify(k8));
    await tapReload('[data-style-use="m"]'); await tap('[data-style-use="m"]'); await tap('[data-chip="del"]'); await tapReload('[data-chip="delgo"]'); await tap('[data-style-use="p"]'); await tap('[data-chip="del"]'); await tap('[data-chip="delgo"]');
    ok('the last style is kept, and it says so', await kept() === 'p' && await pg.evaluate(() => /Keep at least one style/.test(document.body.textContent)), await kept());

    /* ── G. the order of Look, the wallpapers ── */
    await look(); await shot('look-final');
    /* a page's cards, each as its rows; the first word of each is its name */
    const cards = async (sect, still) => { if (!still) { await home(); await tap(`.optsect[data-sect="${sect}"]`); } return pg.evaluate(sect => { const g = []; for (const k of document.querySelector(`.optgrpbody[data-sc="${sect}"]`).children) { if (!k.getClientRects().length) continue; if (k.classList.contains('cdtop')) g.push([]);
      if (k.matches('.optsub, .optrow, .optgo, .optaction') && !k.matches('#accessBox') && (k.matches(':not(.optrow)') || k.querySelector('.optlabel'))) g[g.length - 1].push((k.querySelector('.optlabel, .optsname, .olb-t > span') || k).textContent.trim().replace(/i$/, '')); } return g.map(x => x.join(', ')); }, sect); };
    const order = await cards('Look', true);
    ok('Look: Style, then Theme, then the tiles, then Advanced look', /* SUPERSEDED by v3.92: the tiles came back from Shopping, and Advanced tile look with them */ order.length === 4 && order[0] === 'Style' && order[1] === 'Theme, Wallpaper, Text size' && order[2].startsWith('Tiles, Different look for Recipes and Shop, Items on Shop') && order[3] === 'Advanced look, Advanced tile look', JSON.stringify(order));
    /* a group's name looks the same on every page, at the top of its card */
    const names = async () => pg.evaluate(() => [...document.querySelectorAll('.optgrpbody .optcell.cdtop:is(.optttl, .optsub)')].filter(e => e.getClientRects().length).map(e => { const s = getComputedStyle(e.querySelector('.optlabel') || e); return [s.fontSize, s.fontWeight, s.color, Math.round((e.querySelector('.optlabel') || e).getBoundingClientRect().left + (e.matches('.optsub') ? parseFloat(getComputedStyle(e).paddingLeft) : 0))].join(' '); }));
    const nm = []; for (const p of ['Look', 'Shopping', 'Planning', 'Account']) { await cards(p); nm.push(await names()); }
    ok('every group has its name at the top of its card, set the same on every page, and no coloured icons', nm.map(x => x.length).join() === '3,1,1,3' /* v4.11: Shopping's is Your shop alone; v3.96: Shopping has Tools; v3.92: Tiles is a group of Look; v3.77: Account has three groups, and Shopping two with a name: Adding and Prices & cards are rows that fold */ && new Set(nm.flat()).size === 1 && await pg.evaluate(() => !document.querySelector('.optgrpbody .optic')), JSON.stringify(nm));
    await look();
    const wall = () => pg.evaluate(() => { const r = document.querySelector('.wallrow'), b = [...r.children]; return { v: b.map(x => x.classList.contains('wallcustom') ? 'any' : x.dataset.optWall).join(), on: b.filter(x => x.classList.contains('on')).map(x => x.dataset.optWall || (x.classList.contains('wallcustom') ? 'any' : 'none')).join(), lines: new Set(b.map(x => Math.round(x.getBoundingClientRect().top))).size, steps: [...document.querySelectorAll('.wallstep')].map(x => x.textContent.trim()).join() }; });
    const g1 = await wall(); ok('the wallpapers are one line: None, purple, teal, peach, green, any colour', g1.v === ',wall-4,wall-1,wall-2,wall-3,any' && g1.lines === 1 && g1.on === 'none' && !g1.steps, JSON.stringify(g1));
    await pg.evaluate(() => localStorage.setItem('ml_wall', 'wall-pink')); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); await look(); const g2 = await wall();
    ok('a phone that wears a dropped one keeps it, shown as chosen', g2.v === ',wall-4,wall-1,wall-2,wall-3,wall-pink,any' && g2.on === 'wall-pink' && g2.lines === 1, JSON.stringify(g2));
    await tap('[data-opt-wall="wall-4"]'); const g3 = await wall(); ok('…until another is picked', g3.v === ',wall-4,wall-1,wall-2,wall-3,any' && g3.on === 'wall-4', JSON.stringify(g3));
    await pg.evaluate(() => localStorage.setItem('ml_wall', '#7BA05B')); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); await look(); const g4 = await wall(); await shot('wall-colour');
    ok('a colour of your own: still one line, Darker and Lighter below it', g4.on === 'any' && g4.lines === 1 && g4.steps === 'Darker,Lighter', JSON.stringify(g4));
    await tap('[data-opt-wall=""]');

    /* ── H. Shopping's rows drop down ── */
    await home(); await tap('.optsect[data-sect="Shopping"]');
    const fold = n => pg.evaluate(n => { const b = document.querySelector(`[data-optfold="${n}"]`), v = e => e.getClientRects().length > 0, sel = { Behaviour: '[data-opt-sound]', 'Fly to cart': '[data-opt-fly]' }[n]; const x = [...document.querySelectorAll(sel)].filter(v);
      return { open: b.getAttribute('aria-expanded') === 'true', n: x.length, below: x.length ? x[0].getBoundingClientRect().top >= b.getBoundingClientRect().bottom - 1 : null, val: ((b.querySelector('.optval') || {}).textContent || '').trim(), title: document.querySelector('#topfix .title').textContent.trim(), y: Math.round(scrollY) }; }, n);
    for (const [n, pick, says] of [/* SUPERSEDED by v4.11: Store and Sort were rows here; the shops have a page, the sort a button on the list (v411h, v411i) */ ['Fly to cart', '[data-opt-fly="slow"]', 'Slow']]) {
      if (n === 'Fly to cart') await tap('[data-optfold="Behaviour"]'); /* v3.77 */ const h0 = await fold(n); await tap(`[data-optfold="${n}"]`); const h1 = await fold(n); await shot('drop-' + n.toLowerCase().replace(/ /g, '-'));
      ok(`${n} drops down below its row, on Shopping`, !h0.open && !h0.n && h1.open && h1.n > 1 && h1.below && h1.title === 'Shopping', JSON.stringify([h0, h1]));
      const y = await pg.evaluate(() => { scrollTo(0, 90); return Math.round(scrollY); }); await pg.evaluate(s => document.querySelector(s).click(), pick); await pg.waitForTimeout(500); const h2 = await fold(n);
      ok('…a pick shows on the row, stays open and stays in place', h2.val === says && h2.open && h2.n > 1 && Math.abs(h2.y - y) <= 2 && h2.title === 'Shopping', JSON.stringify({ y, h2 })); }
    await home(); const first = await pg.evaluate(() => [...document.querySelectorAll('.optpage > :is(.optstytop, .optsect, .optgo)')].filter(e => e.getClientRects().length).map(e => (e.dataset.sect || 'Styles') + (parseFloat(getComputedStyle(e).borderTopLeftRadius) ? '^' : '') + (parseFloat(getComputedStyle(e).borderBottomLeftRadius) ? '_' : '')).join()); await shot('home');
    ok('the first screen: the styles (SUPERSEDED by v4.04: it was Language), then Look, Shopping, Planning and Account in one card, then Help on its own', first === 'Styles^_,Look^,Shopping,Planning,Account_,Help^_', first);
    const gs = await cards('Shopping'); await shot('shopping');
    /* SUPERSEDED by v3.77 ("I would like the setting to be fitting in one page"): Behaviour, Adding and Prices & cards are closed rows; what each holds is checked in v377.js. SUPERSEDED by v3.75: Convert amounts is in Planning, and Advanced tile look ends Tiles */
    ok('Shopping: Your shop with Store, Sort and Behaviour, and Adding, then Prices and Membership, each its own card (SUPERSEDED by v4.11: Adding and Prices & cards shared one)', /* SUPERSEDED by v3.92: the tiles are in Look; still protects the same */ gs.join(' | ') === "Your shop, Your shops, Behaviour, Adding | Prices | Membership", JSON.stringify(gs));
    const spill = await pg.evaluate(() => { const v = e => e.getClientRects().length > 0; return [...document.querySelectorAll('.optgrpbody[data-sc="Shopping"] > .opthint, .optgrpbody[data-sc="Shopping"] > .optinfold')].filter(v).map(e => e.textContent.trim().slice(0, 40)); });
    ok('…and with every row folded, nothing of what they open shows', spill.length === 0, JSON.stringify(spill));
    const gp = await cards('Planning'); await shot('planning'); ok('Planning: Meal slots, Convert amounts (v3.75), How many you cook for (SUPERSEDED by v4.14, O\'s ask), Amounts in the method (SUPERSEDED by v3.79, O\'s ask), Recipe timer (SUPERSEDED by v3.81), then Recipes from other apps', JSON.stringify(gp) === '["Plan & recipes, Meal slots, Convert amounts, How many you cook for, Amounts in the method, Recipe timer, Recipes from other apps"]', JSON.stringify(gp));
    const ga = await cards('Account'); await shot('account');
    /* SUPERSEDED by v3.75: four groups, You, This list, Backup and Privacy, from a mock-up the household picked. Still protects: every group of Account, in order, each one card */
    /* SUPERSEDED by v3.77: Siri & Shortcuts is in Shopping, Backup a row of This list */ ok('Account: You, This list and Privacy, Leave or erase last', JSON.stringify(ga.map(x => x.replace(/, Use the new categories/, ''))) === JSON.stringify(['You, Your account, Your setup, Language, New versions first', 'This list, Invite someone home, Share the list as text, People, History, Backup', 'Privacy, What the app keeps, and where, Leave or erase']), JSON.stringify(ga));
    /* Restore: how many on the row, the list below it, when they are taken behind the (i) */
    const back = () => pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0, val = n => document.querySelector(`[data-optfold="${n}"] .optval`).textContent.trim(); return { phone: val('From this phone'), online: val('From online'), rows: [...document.querySelectorAll('[data-snaprestore]')].filter(v).length, note: [...document.querySelectorAll('.snapnote')].some(e => v(e) && /one a day/.test(e.textContent)), title: document.querySelector('#topfix .title').textContent.trim(), red: getComputedStyle(document.querySelector('.optdel')).color, last: [...document.querySelectorAll('.optgrpbody[data-sc="Account"] .optcell')].filter(v).pop().classList.contains('optdel') }; });
    await tap('[data-optfold="Backup"]'); await tap('[data-optfold="Restore"]'); /* SUPERSEDED by v3.75: the backups are one fold further in, under Restore */ const b0 = await back(); await tap('[data-optfold="From this phone"]'); const b1 = await back(); await shot('restore');
    ok('Restore: the row says how many backups, and drops down to them', /^\d daily backups?$/.test(b0.phone) && b0.rows === 0 && b1.rows === parseInt(b0.phone) && b1.title === 'Account', JSON.stringify([b0, b1]));
    ok('…From online says so when the database cannot be read', b0.online === 'Not reached' || b0.online === 'Looking…' || b0.online === 'None yet', b0.online);
    /* SUPERSEDED by v3.77: Backup is a row, with no name to hold an (i); when they are taken is said under the copies, once their row is open */ ok('…and when they are taken is said only once they are open', !b0.note && b1.note, JSON.stringify([b0.note, b1.note])); await tap('[data-optfold="From this phone"]'); await tap('[data-optfold="Backup"]');
    ok('Leave or erase is last, in red', b0.last && b0.red === 'rgb(194, 74, 51)', JSON.stringify([b0.last, b0.red]));
    const his = () => pg.evaluate(() => ({ t: document.querySelector('#topfix .title').textContent.trim(), on: [...document.querySelectorAll('#optHistClear, .histlist')].some(e => e.getClientRects().length) })); const hh = [await his()]; await tap('[data-optfold="History"]'); hh.push(await his()); await shot('history');
    const hd = await pg.evaluate(() => { const e = document.querySelector('.histhead'); if (e) e.click(); return !!e; }); await pg.waitForTimeout(400); hh.push(await his()); await tap('[data-optfold="History"]'); hh.push(await his());
    ok('History drops down inside Account, stays open while a day is opened, and folds away', hd && hh.every(x => x.t === 'Account') && hh.map(x => x.on).join() === 'false,true,true,false', JSON.stringify(hh));
    /* Help: feedback, and the diagnostics tucked under their row */
    const gh = await cards('Help'); const dx = () => pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0, bg = e => getComputedStyle(e).backgroundColor, f = document.querySelector('#optDiagFold'), k = ['#optDiag', '#optPriceDiag', '#optLocDiag', '#optConnDiag'].map(s => document.querySelector(s)).filter(v).map(e => e.closest('.optcell'));
      const left = e => e.getBoundingClientRect().left + parseFloat(getComputedStyle(e).paddingLeft); const c = document.querySelector('.optconn'), l = c && v(c) && c.querySelector('.optlabel').getBoundingClientRect(), d = c && v(c) && c.querySelector('.optdiag').getBoundingClientRect();
      return { n: k.length, tucked: k.every(e => left(e) > left(f) + 8 && bg(e) !== bg(f)), icons: k.filter(e => e.querySelector('svg')).length, below: l && d ? d.top >= l.bottom - 1 : null, ver: !document.querySelector('#verFoot') /* SUPERSEDED by v3.75: the version is on the first screen, under Help (v375.js) */ }; });
    await tap('#optReport'); await shot('feedback'); await tap('#rptCancel'); const x0 = await dx(); await tap('#optDiagFold'); const x1 = await dx(); await shot('help');
    ok('Help is Send feedback and Diagnostics', JSON.stringify(gh) === '["Send feedback, Diagnostics"]', JSON.stringify(gh));
    ok('…closed, none of the checks show; open, they sit in under Diagnostics, shaded, with no icons', x0.n === 0 && x1.n === 4 && x1.tucked && !x1.icons && x1.ver, JSON.stringify([x0, x1]));
    ok('…and the connection check says its result under its name', x1.below === true, '');
    await tap('#optDiagFold'); await home(); await pg.fill('#optSearch', 'location diagnostics'); await pg.waitForTimeout(300); ok('…the search finds a check while they are folded', await pg.locator('#optLocDiag').isVisible(), ''); await pg.fill('#optSearch', '');
    /* the distances: worked out here another way, from the pin the row itself gives */
    const dist = async (dLat) => { await ctx.setGeolocation({ latitude: -37.8136 + dLat, longitude: 144.9631 }); await pg.evaluate(() => { localStorage.setItem('ml_store', 'auto'); localStorage.setItem('ml_useloc', '1'); }); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); await cards('Help'); await tap('#optDiagFold'); await tap('#optLocDiag'); await pg.waitForTimeout(900);
      return pg.evaluate(() => [...document.querySelectorAll('#ldSheet .pdrow')].map(r => { const m = /Pinned at (-?[\d.]+), (-?[\d.]+)/.exec(r.textContent); return { n: r.querySelector('.pd-n').textContent, s: r.querySelector('.pd-s').textContent, pin: m && [+m[1], +m[2]] }; })); };
    await ctx.grantPermissions(['geolocation']); const ds = await dist(0); await shot('distances'); await tap('#ldClose');
    const flat = (p, at) => Math.hypot((p[0] - at[0]) * 111.195, (p[1] - at[1]) * 111.195 * Math.cos(at[0] * Math.PI / 180));   /* a flat map: within 1% at these distances */
    const withPin = ds.filter(x => x.pin), good = withPin.filter(x => { const m = /^([\d.,]+) (m|km) away$/.exec(x.s); if (!m) return false; const km = parseFloat(m[1].replace(/,/g, '')) / (m[2] === 'm' ? 1000 : 1), want = flat(x.pin, [-37.8136, 144.9631]); return Math.abs(km - want) <= Math.max(0.6, want * 0.02) && (m[2] === 'm') === (want < 1); });
    ok('Location diagnostics: each pinned shop says how far away it is', withPin.length > 0 && good.length === withPin.length, JSON.stringify(ds).slice(0, 400));
    ok('…and one without a pin still says so', ds.filter(x => !x.pin).every(x => x.s === 'no location pin'), '');
    const p1st = withPin[0].pin; await ctx.setGeolocation({ latitude: p1st[0] + 0.0045, longitude: p1st[1] }); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); await cards('Help'); await tap('#optDiagFold'); await tap('#optLocDiag'); await pg.waitForTimeout(900);
    const m1 = await pg.evaluate(() => document.querySelector('#ldSheet .pdrow .pd-s').textContent); ok('…in metres when it is close (0.0045° north of the pin is 500 m)', Math.abs(parseInt(m1) - 500) <= 8 && / m away$/.test(m1), m1); await tap('#ldClose');
    await pg.evaluate(() => localStorage.setItem('ml_store', 'home')); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); await cards('Help'); await tap('#optDiagFold'); await tap('#optLocDiag'); await pg.waitForTimeout(600);
    const by = await pg.evaluate(() => [...document.querySelectorAll('#ldSheet .pd-s')].map(e => e.textContent)); ok('…and with a store chosen by hand, today\'s words', by.length > 0 && by.every(x => /^(can be detected|no location pin)$/.test(x)), by.join()); await tap('#ldClose'); await cards('Account');
    /* Privacy, inside Settings */
    const priv = () => pg.evaluate(() => { const b = document.querySelector('.privbox'), v = e => !!e && e.getClientRects().length > 0; return { title: (document.querySelector('#topfix .title') || {}).textContent, path: location.pathname, text: b ? b.textContent.replace(/\s+/g, ' ').trim() : '', alert: !!(b && b.querySelector('[role="alert"]')), links: b ? b.querySelectorAll('a').length : 0, bg: b && getComputedStyle(b).backgroundColor, ink: b && getComputedStyle(b).color, rows: [...document.querySelectorAll('.optgrpbody .optcell')].filter(v).length }; });
    await pg.route('**/privacy.html*', x => x.abort()); await tap('#optPrivacy'); await pg.waitForTimeout(400); const p0 = await priv();
    ok('Privacy with no signal: it says so, on its page, with Try again', p0.title === 'Privacy' && p0.alert && await pg.locator('#privAgain').isVisible(), JSON.stringify(p0).slice(0, 200));
    await pg.unroute('**/privacy.html*'); await tap('#privAgain'); await pg.waitForTimeout(700); const p1 = await priv(); await shot('privacy');
    const card = await pg.evaluate(() => { const d = document.createElement('i'); d.style.cssText = 'background:var(--card);color:var(--text)'; document.querySelector('.optpage').appendChild(d); const s = getComputedStyle(d), o = [s.backgroundColor, s.color]; d.remove(); return o; });
    const page0 = await pg.evaluate(async () => { const m = new DOMParser().parseFromString(await (await fetch('/privacy.html')).text(), 'text/html').querySelector('main'); m.querySelectorAll('.back').forEach(e => e.remove()); return m.textContent.replace(/\s+/g, ' ').trim(); });
    ok('Privacy opens inside Settings: the same text as /privacy.html, word for word, in the app\'s colours', p1.title === 'Privacy' && p1.path === '/index.html' && p1.rows === 1 && p1.text.length > 5000 && p1.text === page0 && !p1.links && p1.bg === card[0] && p1.ink === card[1], JSON.stringify({ ...p1, text: p1.text.length + '/' + page0.length, card }));
    await tap('#lookBack'); ok('…and its Back is Account', (await at()).title === 'Account', '');
    ok('the text names the places as they are now', /Settings › Account › Leave or erase/.test(page0) && !/Your data ›|Prices & cards/.test(page0), '');
    await home(); await tap('.optsect[data-sect="Shopping"]'); await tap('[data-optfold="Behaviour"]'); await tap('[data-optfold="Behaviour"]'); const h3 = await fold('Behaviour'); ok('another tap folds it away', !h3.open && !h3.n, JSON.stringify(h3));
    await home(); await pg.fill('#optSearch', 'fly to cart'); await pg.waitForTimeout(300); ok('the search finds what is inside', (await fold('Fly to cart')).n === 4, '');
    await pg.fill('#optSearch', 'emoji'); await pg.waitForTimeout(300); ok('…and the icon choices', await pg.evaluate(() => [...document.querySelectorAll('[data-opt-iconstyle="emoji"]')].some(e => e.getClientRects().length)), '');
    for (const q of ['make default', 'save as a new style', 'reset look']) { await pg.fill('#optSearch', q); await pg.waitForTimeout(300); ok(`…and the styles, by "${q}"`, await pg.evaluate(() => [...document.querySelectorAll('#styleReset')].some(e => e.getClientRects().length)), ''); }
    await pg.fill('#optSearch', '');

    await pg.evaluate(() => { localStorage.setItem('ml_wall', 'wall-4'); }); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); await cards('Help'); await tap('#optDiagFold'); await shot('help-purple'); await cards('Account'); await tap('[data-optfold="Backup"]'); await tap('[data-optfold="Restore"]'); await tap('[data-optfold="From this phone"]'); await shot('account-purple');
    await pg.evaluate(() => { localStorage.setItem('ml_wall', ''); localStorage.setItem('ml_theme', 'dark'); }); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); await cards('Help'); await tap('#optDiagFold'); await shot('help-dark'); await cards('Shopping'); await tap('[data-optfold="Behaviour"]'); await shot('sort-dark'); await pg.evaluate(() => localStorage.setItem('ml_theme', 'light')); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500);

    /* ── S. Rows and Choices ── */
    await look(); await tap('#optLook'); await tap('[data-lk-area="sheets"]'); const lay = {};
    for (const k of ['edit', 'smart', 'add', 'card', 'other']) { await tap(`[data-lk-sheet="${k}"]`); lay[k] = await pg.evaluate(() => [...document.querySelectorAll('.lklay')].map(g => [...g.children].map(b => (b.dataset.lkRows || b.dataset.lkChcols).split('|')[1] + (b.classList.contains('on') ? '*' : '')).join(''))); }
    ok('Rows and Choices: Variable first and lit, then 1 to 5, on every slider', ['edit', 'smart'].every(k => lay[k].join() === 'v*12345,v*12345') && ['add', 'card', 'other'].every(k => lay[k].join() === 'v*12345'), JSON.stringify(lay));
    const sig = await pg.evaluate(() => localStorage.getItem('ml_lk_smart_rows')); await tap('[data-lk-sheet="smart"]'); await tap('[data-lk-rows="smart|3"]'); const l3 = await ls('ml_lk_smart_rows'); await tap('[data-lk-rows="smart|v"]');
    ok('…a number is stored, and Variable again is as if never touched', sig === null && l3 === '3' && await ls('ml_lk_smart_rows') === null, JSON.stringify([sig, l3]));

    /* ── F. a new phone, and a list with no ★ ── */
    const other = async looks => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
      await c.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB })); const p = await c.newPage(); p.setDefaultTimeout(9000);
      p.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await p.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return; localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O","P"], name:"Groceries", v:2, mv:2${looks ? `, looks:${JSON.stringify(looks)}` : ''} }));
        localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","P"); localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_fill_v141","1"); })()`);
      await p.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3500); return p; };
    const n = await other(LOOKS); const nw = await n.evaluate(() => [localStorage.getItem('ml_fill'), document.querySelector('.optpage') === null]);
    ok('a new phone on the list wears the ★ style without being asked', nw[0] === 'empty', JSON.stringify(nw)); await n.context().close();
    const q = await other(null); await q.evaluate(() => localStorage.setItem('ml_theme', 'dark')); await openSettings(q, true); await q.waitForTimeout(500);
    await q.locator('.optsect[data-sect="Look"]').click(); await q.waitForTimeout(400);
    await q.evaluate(() => document.querySelector('#styleReset').click()); await q.waitForTimeout(3000);
    const qw = await q.evaluate(() => ['ml_theme', 'ml_accent', 'ml_fill', 'ml_tilerad'].map(k => localStorage.getItem(k)).join());
    ok('a list with no ★ style: Reset look gives the app\'s own Market', qw === 'light,orange,accent,12', qw); await q.context().close();

    /* ── W. nothing past its frame ── */
    for (const [w, lang, dens] of [[360, 'fr', '1'], [390, 'en', '1'], [390, 'en', '1.3']]) { const p = await other(LOOKS); await p.evaluate(({ lang, dens }) => { localStorage.setItem('ml_lang', lang); localStorage.setItem('ml_density', dens); localStorage.removeItem('ml_densities'); localStorage.setItem('ml_accent', 'black'); }, { lang, dens });
      await p.setViewportSize({ width: w, height: 844 }); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2000);
      const bad = await WIDE.walk(p, { shot: async n => { if (out && /Advanced look|^Look$|^Shopping$|^Account|^Help$/.test(n)) await p.screenshot({ path: out.replace(/\.png$/, `-w${w}${lang}${dens}-${n.toLowerCase().replace(/[^a-z]+/g, '-')}.png`) }); } });
      ok(`nothing in Settings or Advanced look runs past its frame: ${w} px, ${lang}, text ${Math.round(+dens * 100)}%`, bad.length === 0, bad.join(' | ')); await p.context().close(); }
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
