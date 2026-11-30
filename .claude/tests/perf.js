/* Market List — the start-up check (v3.27): how much the phone loads before the list shows, and how long it takes.

   node .claude/tests/perf.js <port> [--record]

   - Bytes: every script and stylesheet of our own the page fetches before the first tile is drawn, uncompressed — exact and
     the same on every machine. It fails above the budget in .claude/tests/perf-budget.json (set to the measured size plus
     a margin): code may grow, but on purpose — raise the budget in the same PR and say why.
   - Time: from navigation to the first tile, on a phone-like profile (390×844, the CPU slowed 4× through DevTools), the
     median of three cold loads. Machines differ, so this fails only past a generous budget; the number is printed so a
     slow trend shows. --record writes both measured values (and the budgets, with their margins) to the budget file.
   The real Firebase SDK never loads: it is stubbed, as in every suite. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp', process.cwd() + '/node_modules'] }));
const ROOT = path.resolve(__dirname, '..', '..'), BUDGET = path.join(__dirname, 'perf-budget.json');
const SUITE = fs.readFileSync(path.join(__dirname, 'v297.js'), 'utf8');
const FSTUB = eval('`' + SUITE.match(/const FSTUB = `([\s\S]*?)`;\nconst AUTHSTUB/)[1] + '`');
const AUTHSTUB = SUITE.match(/const AUTHSTUB = `([\s\S]*?)`;/)[1];
const it = (id, n, c, x) => Object.assign({ id, name: n, cat: c, qty: 1, weight: "", checked: false, tags: [], ts: 1000 }, x || {});
const ITEMS = ['Milk', 'Bread', 'Eggs', 'Butter', 'Chicken', 'Rice', 'Apples', 'Bananas', 'Yogurt', 'Cheese', 'Tomatoes', 'Onions', 'Pasta', 'Coffee', 'Tea', 'Sugar', 'Flour', 'Olive oil', 'Salt', 'Pepper',
  'Carrots', 'Potatoes', 'Garlic', 'Lemons', 'Oranges', 'Beef mince', 'Sausages', 'Fish', 'Cereal', 'Juice'].map((n, i) => it(String(i + 1), n, ['dairy', 'bakery', 'meat', 'fruit', 'vegetable', 'pantry'][i % 6], i % 3 ? {} : { note: 'Large, the usual one', qty: 2 }));
const DOC = { items: ITEMS, itemTomb: {}, buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ['O'], name: 'Groceries', baMeta: { label: 'Buy again', emoji: 'b', img: '', pos: 99 }, predictReset: 0, purch: {}, plan: { days: {}, recipes: [], saved: [] }, v: 2 };
const seed = `(()=>{ window.__srv={docs:{"lists/v101":${JSON.stringify(DOC)}},subs:[],writes:[],refuse:false}; if(localStorage.getItem("t_seeded")) return; localStorage.setItem("t_seeded","1");
  localStorage.setItem("ml_lists",JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_cache_v101",JSON.stringify(Object.assign(${JSON.stringify(DOC)},{mv:2})));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_installhint","1"); localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_onb",JSON.stringify({done:1}));
  localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_displays",JSON.stringify({shop:"large"})); })()`;
(async () => {
  const [port, flag] = process.argv.slice(2); const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const runs = []; let bytes = 0, files = [];
  for(let k = 0; k < 3; k++){
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: /firebase-auth\.js/.test(r.request().url()) ? AUTHSTUB : FSTUB }));
    const pg = await ctx.newPage(); await pg.addInitScript(seed);
    const cdp = await ctx.newCDPSession(pg); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const got = new Map(); let firstTile = false;
    pg.on('response', async r => { if(firstTile) return; const u = new URL(r.url()); if(u.port !== String(port) || !/\.(js|css)$/.test(u.pathname) || /firebasejs/.test(u.pathname)) return;
      try{ const b = await r.body(); got.set(u.pathname, b.length); }catch(e){} });
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' });   // seeds the cache on the first load
    if(k === 0){ await pg.waitForTimeout(1200); got.clear(); }
    const t = await (async () => { if(k === 0) await pg.reload({ waitUntil: 'domcontentloaded' }); else await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('#zoomer .pill.tile[data-pill]', { timeout: 20000 }); firstTile = true;
      return pg.evaluate(() => Math.round(performance.now())); })();
    runs.push(t); if(k === 0){ bytes = [...got.values()].reduce((a, b) => a + b, 0); files = [...got.keys()]; }
    await ctx.close(); }
  await browser.close();
  const med = runs.slice().sort((a, b) => a - b)[1];
  const budget = fs.existsSync(BUDGET) ? JSON.parse(fs.readFileSync(BUDGET, 'utf8')) : null;
  console.log(`start-up: ${(bytes / 1024).toFixed(0)} KB of our scripts and styles in ${files.length} files before the first tile; ${med} ms to the first tile (CPU 4× slower; runs ${runs.join(', ')} ms)`);
  if(flag === '--record'){ const rec = { measured: { bytes, ms: med, on: new Date().toISOString().slice(0, 10) }, budget: { bytes: Math.ceil(bytes * 1.05), ms: Math.max(3000, med * 3) },
      why: 'bytes: measured +5% (exact, so a jump is a real change — raise it in the PR that adds code, and say why); ms: 3x measured, at least 3 s (machines differ, so only a big slowdown fails)' };
    fs.writeFileSync(BUDGET, JSON.stringify(rec, null, 2) + '\n'); console.log('recorded', JSON.stringify(rec.budget)); process.exit(0); }
  if(!budget){ console.log('PERF_FAIL — no budget yet: run with --record'); process.exit(1); }
  const fails = [];
  if(bytes > budget.budget.bytes) fails.push(`loads ${bytes} bytes before the first tile, the budget is ${budget.budget.bytes}`);
  if(med > budget.budget.ms) fails.push(`the first tile took ${med} ms, the budget is ${budget.budget.ms}`);
  fails.forEach(f => console.log('FAIL  ' + f));
  console.log(fails.length ? 'PERF_FAIL' : `PERF_OK — within ${budget.budget.bytes} bytes and ${budget.budget.ms} ms`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('PERF_FAIL — ' + e.message); process.exit(1); });
