/* O, 27 December 2026: "for our search service would be useful in diagnostic to add search number done vs remaining on that free plan".

   WHAT THESE CHECKS HAVE TO PROVE:
   - Settings › Help › Diagnostics has one line, Web searches, with what is used and left; it is asked only when Diagnostics is opened;
   - the wait shows, and ends; when the service doesn't say, the line is this phone's own count, said as such, and never a made-up number;
   - a balance above the free amount says only what is left; the line fits at 320 in French. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const { openSettings } = require('./_nav.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const run = async (o) => {
      const ctx = await browser.newContext({ viewport: { width: o.w || 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB })); const sent = [];
      await ctx.route('**/api/**', async r => { sent.push(r.request().postData()); await new Promise(f => setTimeout(f, 700)); return o.net ? r.abort() : r.fulfill({ status: o.status || 200, contentType: 'application/json', body: JSON.stringify(o.body || {}) }); });
      const pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy|service ?worker/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(o => { if (localStorage.getItem('ml_me')) return; localStorage.setItem('ml_cache_v101', JSON.stringify({ items: [], buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ['O'], name: 'Groceries', v: 2, mv: 2 }));
        const L = { ml_lists: JSON.stringify([{ code: 'v101', name: 'Groceries' }]), ml_lastlist: 'v101', ml_me: 'O', ml_shop: '1', ml_appmig163: '1', ml_onb: '{"done":1}', ml_installhint: '1', ml_theme: 'light', ml_store: 'home', ml_optcoll: '[]', ...(o.keys || {}) }; for (const k in L) localStorage.setItem(k, L[k]); }, { keys: o.keys });
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1800);
      const line = () => pg.evaluate(() => { const e = document.querySelector('#optWebLeft'); if (!e) return null; const r = e.getBoundingClientRect(), row = e.closest('.optrow').getBoundingClientRect(); return { t: e.textContent.trim(), seen: r.width > 0 && r.height > 0, fits: e.scrollWidth <= e.clientWidth + 1 && r.right <= row.right + 1 && r.left >= 0, h: Math.round(r.height) }; });
      await openSettings(pg); const before = sent.length; await pg.locator('#optDiagFold').click(); await pg.waitForTimeout(150); const wait = await line(); await pg.waitForTimeout(1300); const end = await line();
      if (out && o.shot) { await pg.locator('#optWebLeft').scrollIntoViewIfNeeded(); await pg.screenshot({ path: out.replace(/\.png$/, `-${o.shot}.png`) }); }
      return { before, sent, wait, end }; };
    const [a, more, dumb, off, fr] = await Promise.all([{ body: { left: 2180, free: 2500 }, shot: 'left' }, { body: { left: 52180, free: 2500 } }, { body: { left: null, free: 2500 }, keys: { ml_webcount: '12' }, shot: 'own' }, { net: 1 }, { w: 320, keys: { ml_lang: 'fr', ml_webcount: '12' }, body: { left: null }, shot: 'fr' }].map(run));
    ok('nothing is asked before Diagnostics is opened, then once', a.before === 0 && a.sent.join() === '{"left":true}', a.sent.join());
    ok('the wait shows', a.wait && a.wait.seen && /Checking/.test(a.wait.t), JSON.stringify(a.wait));
    ok('what is used and left is one line', a.end.seen && a.end.fits && a.end.t === '320 used, 2,180 left of 2,500 free' && a.end.h < 26, JSON.stringify(a.end));
    ok('above the free amount, only what is left', more.end.t === '52,180 left', more.end.t);
    ok('when the service doesn\'t say, the phone\'s own count, said as such', dumb.end.t === '12 made on this phone (the app\'s own count)' && dumb.end.h < 26, dumb.end.t);
    ok('…also with no connection', /^0 made on this phone/.test(off.end.t), off.end.t);
    ok('in French at 320 it stays inside its card', fr.end.fits && /^12 faites sur ce téléphone/.test(fr.end.t), JSON.stringify(fr.end));
    ok('no page errors', !errors.length, errors.join(' | '));
  } catch (e) { ok('the suite ran to the end', false, e.message.slice(0, 400)); }
  finally { if (browser) await browser.close(); }
  let bad = 0; for (const [n, c, x] of results) { if (!c) bad++; console.log((c ? 'PASS' : 'FAIL') + ' — ' + n + (c || !x ? '' : '  → ' + x)); }
  console.log(`${results.length - bad}/${results.length}`); process.exit(bad ? 1 : 0);
})();
