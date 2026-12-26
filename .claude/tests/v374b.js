/* v3.74, the second suite: the "+" that jumped up on Shop (the household's Screen log, 24 December 2026).

   What the log said: "+" 510, 96 and 59px above the bar, where it belongs 12px above it: 498, 84 and 47px too high. The views it wrote down were 879 (the
   whole screen), 491 (the keyboard), 428 and 381 (no field had the focus), 0 and -47. 879 - 381 = 498: the "+" was placed from a screen height of 879 and a
   bar still laid out for 381. The app read the two at different moments, wrote the difference down, and it stayed.

   WHAT THESE CHECKS HAVE TO PROVE:
   - with the bar reported where an old screen size had it (each difference in the log), the app measures, and the "+" is still 12px above the bar;
     the same for the Plan page's button and for tiles of your own; v3.73 fails each of these with exactly the log's numbers;
   - through real size changes (keyboard height, the phone turned, back) the "+" is on the bar at once, before anything is measured again;
   - a bar moved or made taller in Advanced look still carries the "+" with it;
   - the page still ends clear of what floats over it;
   - a view with no height (the app put away) is not logged and moves nothing; a "+" really out of place is still put back and logged (v232). */
/* v3.88: the + is a round button beside the bar now (v388b.js). SUPERSEDED by v3.88 only as the default: the wide button over the list is still a choice
   (ml_addpos), so it is chosen here and every check of it below still counts. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const mk = async extra => { const ctx = await browser.newContext({ viewport: { width: 428, height: 879 }, serviceWorkers: 'block' });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      const pg = await ctx.newPage(); pg.setDefaultTimeout(9000); pg.on('pageerror', e => errors.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
      const items = Array.from({ length: 40 }, (_, i) => ({ id: 'i' + i, name: 'Item ' + i, cat: 'fresh', qty: 1, weight: '', checked: false, tags: [] }));
      const wk = new Date(), k = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
        localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(items)}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2,
          plan:{ days:{ "${k(wk)}":[{id:"m1",kind:"recipe",rid:"r1",name:"Soup"}] }, recipes:[{id:"r1",name:"Soup",ing:[{name:"Carrot",qty:1,weight:"",cat:"fresh"}]}], saved:[] } }));
        localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_addpos","center"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
        ${extra || ''} })()`);
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1600); return pg; };
    const gap = (pg, id = 'shopAddFabWrap') => pg.evaluate(id => { const f = document.getElementById(id), b = document.getElementById('bottomnav'); return f && f.getBoundingClientRect().height ? Math.round(b.getBoundingClientRect().top - f.getBoundingClientRect().bottom) : null; }, id);
    /* the app measures while the bar's place is still the one of a screen `off` px shorter; then the bar is where it is */
    const stale = (pg, off) => pg.evaluate(off => { const b = document.getElementById('bottomnav'), real = b.getBoundingClientRect.bind(b);
      b.getBoundingClientRect = () => { const r = real(); return new DOMRect(r.x, r.y - off, r.width, r.height); }; window.dispatchEvent(new Event('resize')); delete b.getBoundingClientRect; }, off);
    const log = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('ml_stucklog') || '[]').length);

    let pg = await mk(); const g0 = await gap(pg); ok('the "+" sits 12px above the bar', g0 === 12, g0);
    for (const [off, what] of [[498, 'a bar laid out for 381 and a screen of 879 (the log\'s 510)'], [84, 'the log\'s 96'], [47, 'the safe area at the top (the log\'s 59)'], [388, 'the keyboard, 491 and 879']]) {
      await stale(pg, off); const g = await gap(pg); ok(`measured with ${what}: still 12px`, g === 12, g + 'px'); }
    if (out) await pg.screenshot({ path: out });
    ok('nothing was written in the Screen log', await log(pg) === 0, await log(pg));
    /* real changes of size: looked at in the same frame, before any handler has run */
    for (const [w, h, what] of [[428, 561, 'a shorter screen'], [428, 879, 'and down'], [879, 381, 'the phone turned'], [428, 879, 'and turned back']]) {
      await pg.evaluate(() => { window.__stop = e => e.stopImmediatePropagation(); window.addEventListener('resize', window.__stop, true); });   /* the app is not told */
      await pg.setViewportSize({ width: w, height: h }); const g = await gap(pg); await pg.evaluate(() => window.removeEventListener('resize', window.__stop, true));
      if (h < 520) ok(`${what} (${w} × ${h}): the app shows its turn-it-back page, no "+"`, g === null, g); else ok(`${what} (${w} × ${h}): 12px, with nothing measured again`, g === 12, g + 'px'); }
    /* the last row can be scrolled clear of it */
    const end = await pg.evaluate(async () => { window.dispatchEvent(new Event('resize')); window.scrollTo(0, document.documentElement.scrollHeight); await new Promise(r => setTimeout(r, 300)); const t = [...document.querySelectorAll('#zoomer .pill')].pop().getBoundingClientRect(), f = document.getElementById('shopAddFabWrap').getBoundingClientRect(); return Math.round(f.top - t.bottom); });
    ok('the end of the page scrolls clear of the "+"', end >= 0, end + 'px');
    /* the app put away: a view with no height */
    const away = await pg.evaluate(async () => { const f = document.getElementById('shopAddFabWrap'); f.style.bottom = '420px'; Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: () => -47 }); window.visualViewport.dispatchEvent(new Event('resize')); await new Promise(r => setTimeout(r, 500));
      const n = JSON.parse(localStorage.getItem('ml_stucklog') || '[]').length; delete window.visualViewport.height; window.visualViewport.dispatchEvent(new Event('resize')); await new Promise(r => setTimeout(r, 500)); return [n, JSON.parse(localStorage.getItem('ml_stucklog') || '[]').length]; });
    ok('a view of -47 (the app put away) is not logged; back on screen, a "+" out of place is put back and logged', away.join() === '0,1' && await gap(pg) === 12, JSON.stringify([away, await gap(pg)]));
    /* the Plan page's button */
    await pg.click('#planNav'); await pg.waitForTimeout(900); await require('./_recipe-form.js').week(pg); const p0 = await gap(pg, 'pwStick'); await stale(pg, 498); const p1 = await gap(pg, 'pwStick');
    ok('the Plan page\'s button sits 10px above the bar, and stays', p0 === 10 && p1 === 10, JSON.stringify([p0, p1])); await pg.context().close();
    /* a bar moved up and made taller, and a tile of one's own */
    pg = await mk(`localStorage.setItem("ml_navy","-40"); localStorage.setItem("ml_barpadb","10"); localStorage.setItem("ml_tiles", JSON.stringify([{id:"t1",label:"Hi",emoji:"",act:"add",x:0,y:0,w:0,h:0,r:0,col:"auto",alpha:100,shade:0}]));`);
    const m0 = await gap(pg), bar = await pg.evaluate(() => Math.round(innerHeight - document.getElementById('bottomnav').getBoundingClientRect().bottom)); await stale(pg, 498);
    ok('a bar moved up and made taller carries the "+" with it', m0 === 12 && bar === 50 && await gap(pg) === 12, JSON.stringify([m0, bar, await gap(pg)]));
    const ut = await pg.evaluate(() => { const u = document.getElementById('utiles'), f = document.getElementById('shopAddFabWrap'); return u ? Math.round(f.getBoundingClientRect().top - u.getBoundingClientRect().bottom) : 'none'; });
    ok('…and your own tiles sit 10px above the "+"', ut === 10, ut); await pg.context().close();
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no page errors', errors.length === 0, JSON.stringify(errors.slice(0, 3)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
