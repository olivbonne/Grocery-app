/* v3.77 (the household's third review of Settings, 26 December 2026), Shopping › Prices & cards: "the description … are fairly long"; "maybe read receipt after a shop";
   "share my prices, with others"; shelf prices "to be grayed out and the user can't do anything with it … below the cards"; "I want to rename the cards at the till … cards. That's it."

   WHAT THESE CHECKS HAVE TO PROVE:
   - the group is, in order: Read the receipt after a shop, Memberships, Cards, Share my prices with others, Weekly shelf prices; each on one line at 390 px;
   - the texts are the short ones, and each switch still does what it did;
   - Weekly shelf prices is last, greyed, says why, and nothing happens when it is tapped; a phone that had it on is off, Edit item offers no Shelf prices, and nothing is asked;
   - Siri & Shortcuts is under Adding, next to Smart add ("maybe you should bring it to shopping"), not in Account, and opens its set-up;
   - Shopping fits one screen ("I would like the setting to be fitting in one page if we can"): "the tile size group by category show all info should be always unfolded", "I want to see all the time store and sort";
     Behaviour (Fly to cart, Sound, Keep screen on, Say when I'm shopping, First-time questions), Adding and Prices & cards are closed rows that open in place;
   - Icons is one row under Tiles, closed at first ("something that's folded"), which opens in place;
   - in Account, Backup is a row of This list, after History, opening to Save a backup file and Restore; Share the list as text is right under Invite someone;
   - the search still finds Cards by its old name; French has the words; the Privacy page still says what is shared. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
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
        chips: [...document.querySelectorAll('[data-style-use]')].filter(v).map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')),
        menu: [...document.querySelectorAll('.optpage .chipmenu > *')].filter(v).map(e => e.textContent.trim()).join('|') }; });
    const ls = k => pg.evaluate(k => localStorage.getItem(k), k);
    const tap = async s => { await pg.locator(s).filter({ visible: true }).first().click(); await pg.waitForTimeout(450); };
    /* a control that reloads the app: tapped where it is, then the new page is waited for by a mark the old one carries */
    const tapReload = async (sel, text) => { await pg.evaluate(() => { window.__old = 1; });
      const y = await pg.evaluate(({ sel, text }) => { const b = [...document.querySelectorAll(sel)].find(e => e.getClientRects().length && (!text || e.textContent.trim() === text)); const y = Math.round(scrollY); b.click(); return y; }, { sel, text });
      await pg.waitForFunction(() => !window.__old && document.querySelector('#topfix'), null, { timeout: 8000 }); await pg.waitForTimeout(2500); return y; };
    const home = async () => { await openSettings(pg, true); await pg.waitForTimeout(500); };

    const areas = () => pg.evaluate(() => [...document.querySelectorAll('[data-lk-area]')].filter(e => e.getClientRects().length).map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')).join());
    const sects = () => pg.evaluate(() => [...document.querySelectorAll('.optsect')].filter(e => e.getClientRects().length).map(e => e.dataset.sect).join());
    const seen = s => pg.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).length, s);
    const TILE = '[data-opt-fill],[data-opt-tilebg],[data-opt-utilebg],[data-opt-num="rad"],[data-opt-num="gapx"]', HEAD = '[data-opt-cathdbg],[data-opt-reghdbg],[data-opt-num="chdr"],[data-opt-num="rhdg"]';

    const title = async () => (await at()).title, open = async s => { await home(); await tap(`.optsect[data-sect="${s}"]`); };
    const v = s => pg.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).length, s);
    await open('Shopping'); await tap('[data-optfold="Prices"]'); await pg.evaluate(() => document.querySelector('[data-optfold="Prices"]').scrollIntoView({ block: 'start' })); await pg.evaluate(() => scrollBy(0, -90)); await pg.waitForTimeout(250); await shot('prices');
    const rows = () => pg.evaluate(() => { const k = [...document.querySelectorAll('.optgrpbody[data-sc="Shopping"] > .optcell')].filter(e => e.getClientRects().length), i = k.findIndex(e => e.dataset.optfold === 'Prices'), z = k.findIndex(e => e.dataset.optfold === 'Membership'), o = [];
      for (const e of k.slice(i + 1, z)) { const n = e.querySelector('.optsname, .optlabel') || (e.matches('.optaction') && e); if (n) { const t = n.childNodes[0], r = document.createRange(); r.selectNodeContents(t); o.push({ n: t.textContent.trim(), h: r.getClientRects().length }); } } return { o, end: k[z - 1].id }; });   // SUPERSEDED by v4.09: Membership comes after it
    const r0 = await rows();
    ok('Prices, in the order asked for (SUPERSEDED by v4.09: Prices & cards is two, and the two rows of Tools are first here)', r0.o.map(x => x.n).join('|') === "Which store is cheaper|What we spend|Read the receipt after a shop|Share my prices with others|Weekly shelf prices", JSON.stringify(r0));
    ok('…each name on one line', r0.o.every(x => x.h === 1), JSON.stringify(r0.o)); ok('…and shelf prices is the last of Prices', r0.end === 'optFeedOff', r0.end);
    const dim = await pg.evaluate(() => { const e = document.querySelector('#optFeedOff'), s = e.querySelector('.optsw'); return { off: [...s.querySelectorAll('button')].every(b => b.disabled), on: s.querySelector('.on').textContent, op: +getComputedStyle(s).opacity, why: e.querySelector('.olb-s').textContent, grey: getComputedStyle(e.querySelector('.optlabel')).color !== getComputedStyle(document.querySelector('[data-optfold="Prices"] .optsname')).color }; });
    ok('Weekly shelf prices is greyed, off, and says why', dim.off && dim.on === 'Off' && dim.op < .6 && dim.grey && dim.why === 'Not set up yet', JSON.stringify(dim));
    const bx = await pg.evaluate(() => { const e = document.querySelector('#optFeedOff .optsw'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await pg.waitForTimeout(150); await shot('prices-end'); await pg.mouse.click(...bx); await pg.waitForTimeout(400);
    ok('…a tap on it does nothing', await ls('ml_feed') === null && await title() === 'Shopping', String(await ls('ml_feed')));
    await tap('[data-opt-sharepx="1"]'); const sp = await pg.evaluate(() => { const r = document.querySelector('[data-opt-sharepx]').closest('.optrow'), h = r.nextElementSibling; return { on: localStorage.getItem('ml_sharepx'), t: h.textContent }; });
    ok('Share my prices with others still switches, its text short', sp.on === '1' && sp.t === 'Shares receipt prices, never your list or your card.', JSON.stringify(sp)); await tap('[data-opt-sharepx="0"]');
    await tap('[data-opt-rcptask]:not(.on)'); const ra = await pg.evaluate(() => document.querySelector('[data-opt-rcptask].on').dataset.optRcptask); await tap('[data-opt-rcptask]:not(.on)'); ok('…and so does the receipt row', ra !== await pg.evaluate(() => document.querySelector('[data-opt-rcptask].on').dataset.optRcptask), ra);
    await tap('[data-optfold="Membership"]'); await tap('[data-optfold="Memberships"]'); await shot('memberships'); ok('Memberships has its short text', await pg.evaluate(() => [...document.querySelectorAll('.optinfold')].some(e => e.getClientRects().length && e.textContent.trim() === "10% off one shop a month. Match these to your membership's rules.")), '');
    await tap('[data-optfold="Memberships"]'); await shot('cards'); ok('Membership holds the cards too (SUPERSEDED by v4.09: Cards was a row that opened)', await v('[data-opt-cardask]') === 2 && await v('#optCardAdd') === 1 && await v('#optCardsBack') === 1 && await title() === 'Shopping', '');
    await home(); const find = async q => { await pg.fill('#optSearch', q); await pg.waitForTimeout(400); return v('[data-opt-cardask]'); }; ok('the search finds Cards by its old name too', await find('cards at the till') === 2 && await find('cards') === 2, ''); await pg.fill('#optSearch', '');

    /* Siri & Shortcuts */
    await open('Account'); const s0 = await v('#optSiri'); await open('Shopping'); await tap('[data-optfold="Adding"]'); const ad = await pg.evaluate(() => { const k = [...document.querySelectorAll('.optgrpbody[data-sc="Shopping"] > .optcell')].filter(e => e.getClientRects().length), i = k.findIndex(e => e.dataset.optfold === 'Adding'), j = k.findIndex(e => e.dataset.optfold === 'Prices'); return k.slice(i + 1, j).filter(e => e.querySelector('.optlabel')).slice(0, 8).map(e => e.querySelector('.optlabel').childNodes[0].textContent.trim()).join('|'); });
    await pg.evaluate(() => document.querySelector('#optSiri').scrollIntoView({ block: 'center' })); await shot('adding');
    ok('Siri & Shortcuts is in Shopping, under Adding, its last row, and no longer in Account', s0 === 0 && /* SUPERSEDED by v3.89: the + button's side and order come first in Adding */ ad === 'The + sits on the|Smart add|New items in Regulars|Ideas for each category|Restock suggestions|Remind me|Day|Siri & Shortcuts' /* SUPERSEDED by v4.09: the last row (O) */ /* v3.94: the order moved to Advanced look */, JSON.stringify([s0, ad]));
    await tap('#optSiri'); ok('…and still opens its set-up', await pg.evaluate(() => /Shortcut/.test((document.querySelector('.sheet, [role="dialog"]') || {}).textContent || '')), ''); await shot('siri'); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2000);

    /* the whole page: what is used less is folded */
    await open('Shopping'); const line = () => pg.evaluate(() => [...document.querySelectorAll('.optgrpbody[data-sc="Shopping"] > .optcell')].filter(e => e.getClientRects().length).map(e => (e.querySelector('.optsname, .optlabel, .olb-t > span') || e).childNodes[0].textContent.trim()).join('|'));
    const l0 = await line(), L0 = /* SUPERSEDED by v3.92: the tiles are in Look (v392.js) */ "Your shop|Store|Sort|Behaviour|Adding|Prices|Membership|Tools|What's in the fridge?";   // v4.09: Prices & cards is two, with two rows of Tools; v3.96: Tools
    ok('Shopping: Store and Sort always show; Behaviour, Adding, Prices and Membership are closed rows', l0 === L0, l0);
    /* the iPhone in the household's pictures is 428 by 926, less 47 at the top and 34 at the bottom that this browser has not; 390 by 844 is the smaller one of that year */
    const fit = []; for (const [w, h] of [[428, 845], [390, 763]]) { await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(350); fit.push(await pg.evaluate(() => { const e = document.querySelector('#optFridge').getBoundingClientRect(), n = document.querySelector('.bottomnav').getBoundingClientRect(); return { last: Math.round(e.bottom + scrollY), nav: Math.round(n.top) }; })); await shot('one-screen-' + w); }
    ok('…on one screen, clear of the tabs, on a phone of 428 by 926', fit[0].last <= fit[0].nav, JSON.stringify(fit)); await pg.setViewportSize({ width: 390, height: 844 });
    await tap('[data-optfold="Behaviour"]'); const l1 = await line(); await shot('behaviour');
    ok('Behaviour opens in place to Fly to cart, Sound, Keep screen on, Say when I\'m shopping and First-time questions', l1 === L0.replace('Behaviour', "Behaviour|Fly to cart|Sound|Keep screen on|Say when I'm shopping|First-time questions") && await title() === 'Shopping', l1);
    const sd = await ls('ml_sound'); await tap('[data-opt-sound]:not(.on)'); ok('…its switches work, and it stays open', await ls('ml_sound') !== sd && await v('[data-opt-sound]') === 2, `${sd} ${await ls('ml_sound')}`);
    await tap('[data-optfold="Fly to cart"]'); const f1 = await v('[data-opt-fly]'); await shot('behaviour-fly'); await tap('[data-optfold="Behaviour"]'); ok('…and closing it closes what is in it', f1 === 4 && await v('[data-opt-fly]') === 0 && await line() === L0, `${f1} ${await line()}`);
    const wk = '[data-opt-smart]', i9 = await v('.optgrpbody[data-sc="Shopping"] .opthint'); await tap('[data-optfold="Adding"]'); await shot('adding-open'); const i8 = await v('.optgrpbody[data-sc="Shopping"] .opthint'), ib = await pg.evaluate(s => !!document.querySelector(s).closest('.optrow').querySelector('.infobtn').getClientRects().length, wk); ok('Adding opens with its explanations still behind their (i)', i8 === i9 && ib && await v(wk) === 2, JSON.stringify([i9, i8, ib]));
    await home(); await pg.fill('#optSearch', 'behaviour'); await pg.waitForTimeout(400); const s1 = [await v('[data-opt-sound]'), await v('[data-opt-wake]')]; await pg.fill('#optSearch', 'restock'); await pg.waitForTimeout(400); const s2 = await v('[data-pred-on]'); await pg.fill('#optSearch', ''); ok('the search finds what is in the closed rows', s1.join() === '2,2' && s2 === 2, JSON.stringify([s1, s2]));

    /* Icons folds, under Tiles (v3.92: in Look) */
    await open('Look'); const i0 = await v('[data-opt-iconstyle]'), iv = await pg.evaluate(() => document.querySelector('[data-optfold="Icons"] .optval').textContent); await shot('icons-closed'); await tap('[data-optfold="Icons"]'); const i1 = await v('[data-opt-iconstyle]'); await shot('icons-open');
    await tap('[data-opt-iconstyle="emoji"]'); const i2 = [await v('[data-opt-iconstyle]'), await pg.evaluate(() => document.querySelector('[data-optfold="Icons"] .optval').textContent), await title()]; await tap('[data-opt-iconstyle="drawn"]');
    ok('Icons is closed at first and says the style; it opens in place, and a pick keeps it open and shows on the row', i0 === 0 && iv === 'Drawn' && i1 === 2 && i2.join() === '2,Emoji,Look', JSON.stringify([i0, iv, i1, i2]));

    /* Backup, in This list */
    await open('Account'); await tap('[data-optfold="Backup"]'); const k0 = [await v('#optBackup'), await v('[data-optfold="Restore"]'), await v('#optRestoreFile'), await v('#optExport')];
    ok('Backup opens to Save a backup file and Restore, and no more', k0.join() === '1,1,0,1' && await pg.evaluate(() => { const a = document.querySelector('#optShare'), b = document.querySelector('#optExport'); return b.previousElementSibling === a && !b.classList.contains('optinfold'); }), JSON.stringify(k0));
    const dl = pg.waitForEvent('download', { timeout: 6000 }).catch(() => null); await tap('#optBackup'); ok('…and Save a backup file still gives the file', /\.json$/.test(((await dl) || { suggestedFilename: () => '' }).suggestedFilename()), '');

    /* a phone that had shelf prices on */
    await pg.evaluate(() => localStorage.setItem('ml_feed', '1')); const asked = []; pg.on('request', q => { if (/\/api\/prices/.test(q.url())) asked.push(q.url()); });
    await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(6000);
    ok('a phone that had shelf prices on: off, and nothing is asked', await ls('ml_feed') === null && asked.length === 0, JSON.stringify([await ls('ml_feed'), asked]));
    const pr = await pg.evaluate(async () => (await (await fetch('/privacy.html')).text()).replace(/<[^>]+>/g, '').replace(/\s+/g, ' '));
    ok('the Privacy page still says what is shared, with whom, and that shelf prices send nothing', /the chain, the item's name, the unit price and the day/.test(pr) && /Other households that turned it on can read them/.test(pr) && /needs your email in Your account/.test(pr) && /not set up yet, so it is off on every phone and nothing is sent/.test(pr), '');

    await pg.evaluate(() => { localStorage.setItem('ml_lang', 'fr'); localStorage.setItem('ml_theme', 'dark'); }); await pg.setViewportSize({ width: 360, height: 760 }); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2200);
    await open('Look'); await shot('fr-closed'); await tap('[data-optfold="Icons"]'); await shot('fr-icons');
    const ig = await pg.evaluate(() => { const g = document.querySelector('.numgrid.icongrid'), b = g.getBoundingClientRect(); return [...g.querySelectorAll('button')].map(e => Math.round(b.bottom - e.getBoundingClientRect().bottom)); }); ok('Icons shows all three of its choices on a narrow phone, none cut off', ig.length === 6 && Math.min(...ig) >= 0, JSON.stringify(ig)); await tap('[data-optfold="Icons"]'); await open('Shopping'); await tap('[data-optfold="Prices"]'); const rf = await rows(); await pg.evaluate(() => scrollTo(0, 99999)); await pg.waitForTimeout(250); await shot('fr');
    ok('French has the words', rf.o.map(x => x.n).join('|') === 'Quel magasin est moins cher|Nos dépenses|Lire le ticket après les courses|Partager mes prix|Prix en rayon chaque semaine' /* v4.09: Prices alone */, JSON.stringify(rf));
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
