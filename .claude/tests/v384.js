/* v3.84 — the week's ingredients go on one line when they are the same thing, and the household is asked when that isn't clear (O, 26 Dec 2026).

   WHY: "onion" and "brown onion" came as two lines. A wrong merge loses something from the shop, so what must hold is:
   - js/same.js merges only what it knows (plurals, kitchen words, other names), asks about a word on the kind (red onion), and leaves the rest
     alone, unasked (peanut butter);
   - a merged row keeps every amount, says what it was made from, and can be parted again;
   - an answer is kept: not asked twice, on the review or on the Shop page's Possible duplicates;
   - what is on the list already is never put there twice, and a meal added later brings only what is new;
   - a line already on the list under another name takes the week's amount, on top of its own. */
const path = require('path'), { pathToFileURL } = require('url'), fs = require('fs'), os = require('os');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : typeof x === 'string' ? x : JSON.stringify(x)]);
const I = (name, qty, weight, cat) => ({ name, cat: cat || 'veg', qty: qty || 1, weight: weight || '' });
const seed = o => `(() => { if(localStorage.getItem("ml_me")) return; const o=${JSON.stringify(o)};
  const recipes=o.meals.map((ing,i)=>({ id:"r"+i, name:"Meal "+(i+1), emoji:"", servings:4, src:"", steps:[], ing })), days={};
  recipes.slice(0, o.planned||99).forEach((r,i)=>{ days["2026-12-"+(21+i)]=[{ id:"e"+i, kind:"recipe", name:r.name, emoji:"", cat:"", rid:r.id, slot:"dinner", serves:4 }]; });
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:(o.items||[]).map((x,i)=>Object.assign({ id:"i"+i, sub:"", checked:false, tags:[] }, x)), buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    categories:[{id:"veg",label:"Veg",color:"#3E7D3A",emoji:"v",subs:[]},{id:"others",label:"Others",color:"#888888",emoji:"o",subs:[]}], baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0, purch:o.purch||{}, plan:{ days, recipes, saved:[], ...(o.sent?{sent:o.sent}:{}) } }));
  localStorage.setItem("ml_purch", JSON.stringify(o.purch||{}));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
  if(o.lang) localStorage.setItem("ml_lang", o.lang); })()`;

(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser, ctx, pg;
  try {
    /* ── the names, in Node ── */
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'same-')); for (const f of ['same', 'amounts']) fs.copyFileSync(path.join(ROOT, 'js', f + '.js'), path.join(tmp, f + '.mjs'));
    const S = await import(pathToFileURL(path.join(tmp, 'same.mjs'))), { mergeAmt } = await import(pathToFileURL(path.join(tmp, 'amounts.mjs')));
    const wrong = (L, f) => L.map(s => s.split(' ~ ')).filter(([a, b]) => !f(a, b) || !f(b, a)).map(x => x.join(' ~ '));
    const same = ['onion ~ Brown onion', 'Tomatoes ~ tomato', 'large potato ~ potatoes', 'Chillies ~ chili', 'ground beef ~ beef mince', 'chicken broth ~ chicken stock', 'yogurt ~ yoghurts', 'bay leaves ~ bay leaf', 'garlic cloves ~ garlic',
      'tinned chickpeas ~ canned chick peas', 'jalapeño ~ jalapenos', 'Oignons ~ oignon jaune', 'all-purpose flour ~ plain flour', 'finely chopped onion ~ onion', 'ginger, finely chopped ~ ginger', 'scallions ~ green shallots (spring onions)',
      'beef stock, low salt ~ low-sodium beef stock', 'eggs (optional) ~ egg', 'coriander leaves ~ fresh coriander, chopped', 'œufs ~ oeuf', 'courgettes ~ zucchini'];
    const apart = ['butter ~ peanut butter', 'milk ~ coconut milk', 'lemon ~ lemon juice', 'chicken ~ chicken stock', 'cream ~ sour cream', 'cheese ~ cream cheese', 'sugar ~ brown sugar', 'garlic ~ garlic powder', 'tomato ~ tomato paste',
      'tomatoes ~ canned tomatoes', 'beef ~ beef mince', 'parsley or coriander ~ parsley', 'rice ~ rice vinegar', 'egg ~ egg noodles', 'bean ~ green beans', 'potato ~ sweet potato', 'pepper ~ cayenne pepper', 'milk chocolate ~ chocolate milk',
      'onion ~ spring onion', 'red onion ~ white onion', 'coriander seeds ~ ground coriander', 'basil ~ thai basil leaves', 'soy sauce ~ dark soy sauce', 'chocolate ~ white chocolate'];
    const maybe = ['onion ~ red onions', 'butter ~ unsalted butter', 'flour ~ plain flour', 'olive oil ~ extra virgin olive oil', 'milk ~ full cream milk', 'oignon ~ oignon rouge', 'beurre ~ beurre doux', 'peas ~ frozen peas', 'chicken thighs ~ chicken thighs, bone-in', 'coriander ~ ground coriander'];
    ok('names for one thing are the same, both ways round', !wrong(same, (a, b) => S.sameNames(a, b, {})).length, wrong(same, (a, b) => S.sameNames(a, b, {})));
    ok('different things stay apart, and are not asked about', !wrong(apart, (a, b) => !S.sameNames(a, b, {}) && !S.maybeSame(a, b, {})).length, wrong(apart, (a, b) => !S.sameNames(a, b, {}) && !S.maybeSame(a, b, {})));
    ok('a word on the kind is asked about, never merged by itself', !wrong(maybe, (a, b) => S.maybeSame(a, b, {}) && !S.sameNames(a, b, {})).length, wrong(maybe, (a, b) => S.maybeSame(a, b, {}) && !S.sameNames(a, b, {})));
    const yes = S.answerSame({}, 'onions', 'red onion', true), no = S.answerSame({}, 'onion', 'brown onion', false);
    ok('"the same" holds for the group ("yellow onion" too), and is not asked again', S.sameNames('red onions', 'yellow onion', yes) && !S.maybeSame('onion', 'red onion', yes), yes);
    ok('"different" parts even names the file holds to be one', !S.sameNames('Onions', 'brown onion', no) && !S.maybeSame('onion', 'brown onion', no), no);
    const white = S.answerSame(yes, 'onion', 'white onion', true), nw = S.answerSame(white, 'red onion', 'white onion', false);
    ok('two said to be different never meet through a third', S.groupNames(['red onion', 'white onion', 'onion'], white).length === 1 && S.groupNames(['red onion', 'white onion', 'onion'], nw).every(g => !(g.includes(0) && g.includes(1))), S.groupNames(['red onion', 'white onion', 'onion'], nw));
    const f = L => S.asRow(S.foldParts(L.map(([name, q, w]) => ({ name, q, w })), mergeAmt));
    ok('no amount drops out of a merge', JSON.stringify([f([['onion', 2, ''], ['brown onion', 3, '']]), f([['onion', 2, ''], ['onion, minced', 1, '125 ml']]), f([['garlic', 1, '2 cloves'], ['garlic cloves', 3, '']]), f([['carrots', 2, '300 g'], ['carrot', 1, '']])])
      === JSON.stringify([{ q: 5, w: '' }, { q: 1, w: '2 + 125 ml' }, { q: 1, w: '5 cloves' }, { q: 1, w: '1 + 2 × 300 g' }]), f([['garlic', 1, '2 cloves'], ['garlic cloves', 3, '']]));
    ok('what is new of an amount', S.lessAmt('1.2 kg', '500 g') === '700 g' && S.lessAmt('2 + 125 ml', '125 ml') === '2' && S.lessAmt('3 cups', '1 cup') === '2 cups' && S.lessAmt('500 g', '500 g') === '' && S.lessAmt('300 g', '500 g') === '', [S.lessAmt('1.2 kg', '500 g'), S.lessAmt('3 cups', '1 cup')]);

    /* ── the review, on a phone ── */
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const open = async o => { if (ctx) await ctx.close(); ctx = await browser.newContext({ viewport: { width: o.w || 390, height: 844 }, deviceScaleFactor: 2 });
      await ctx.clock.setFixedTime(new Date(2026, 11, 21, 12, 0, 0));   // a Monday: every day of the week is still to come
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB })); pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if (m.type() !== 'error' || /Failed to load resource/i.test(m.text())) return; errors.push(m.text().slice(0, 160)); }); pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(seed(o)); await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1400); await tap('#planNav, #pvRecipes'); await require('./_recipe-form.js').week(pg); };
    const tap = async s => { await pg.locator(s).first().click(); await pg.waitForTimeout(500); };
    /* SUPERSEDED by v3.88 (O's picks, the week as a simple list): with nothing new to add the button goes; the page's ⋯ keeps the way to the week's review. */
    const toList = async () => { if (await pg.locator('#pwToList').count()) return tap('#pwToList'); await require('./_recipe-form.js').weekWay(pg, 'list'); /* SUPERSEDED by v4.04: the gear took the ⋯'s place; the week's own things are in the sheet under its days */ };
    const rows = () => pg.evaluate(() => [...document.querySelectorAll('.smartchip')].map(c => { const n = c.querySelector('.smartchip-name').cloneNode(true), w = n.querySelector('.smartchip-with'); if (w) w.remove();
      return [n.textContent.trim().replace(/\s+/g, ' '), w ? w.textContent.trim() : '', c.querySelector('.smartcheck').getAttribute('aria-checked') === 'true', [...c.querySelectorAll('.smartchip-have')].map(t => t.textContent.trim()).join()]; }));
    const asks = () => pg.evaluate(() => [...document.querySelectorAll('.smartasks .mergerow-names')].map(x => x.textContent.trim()));
    const list = () => pg.evaluate(() => { const L = JSON.parse(localStorage.getItem('ml_cache_v101')); return L.items.filter(i => !i.checked).map(i => [i.name.toLowerCase(), i.qty || 1, i.weight || '']).sort((a, b) => a[0] < b[0] ? -1 : 1); });
    const is = (a, b) => JSON.stringify(a) === JSON.stringify(b);

    const week = { meals: [[I('onion', 2), I('garlic cloves', 3), I('butter', 1, '50 g'), I('peanut butter', 1, '2 tbsp')], [I('brown onions', 3), I('garlic', 1, '2 cloves'), I('unsalted butter', 1, '100 g'), I('red onion')]] };
    await open(week);
    const btn = await pg.locator('#planAddFab .plusn').textContent();   /* SUPERSEDED by v3.94 (O's pick A for Week): it is in the round +, whose number says how much is new */
    await toList(); const r1 = await rows(), a1 = await asks();
    ok('onion and brown onion are one row with both counts, and it says so', r1.some(r => r[0] === '5× Onion' && r[1] === 'with brown onions'), r1);
    ok('garlic and garlic cloves are one row of 5 cloves', r1.some(r => /^5 cloves Garlic$/.test(r[0])) && r1.filter(r => /garlic/i.test(r[0])).length === 1, r1);
    ok('the + counts the merged rows', btn === String(r1.length) && r1.length === 6, btn);
    ok('it asks about onion and red onion, and butter and unsalted butter, and about nothing else', is(a1.slice().sort(), ['Butter · Unsalted butter', 'Onion · Red onion']), a1);
    ok('until they are answered they stay two rows', r1.some(r => r[0] === '1× Red onion' || r[0] === 'Red onion') && r1.some(r => r[0] === '50 g Butter') && r1.some(r => r[0] === '100 g Unsalted butter'), r1);
    const box = await pg.evaluate(() => [...document.querySelectorAll('.smartsame')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.height), r.right <= innerWidth && r.left >= 0]; }));
    ok('the answers are easy to tap (44px) and inside the screen', box.length === 4 && box.every(b => b[0] >= 44 && b[1]), box);
    if (out) await pg.screenshot({ path: out });
    await tap('[data-smart-sel="' + r1.findIndex(r => /Peanut/.test(r[0])) + '"]');
    await tap('[data-smart-same="' + a1.indexOf('Butter · Unsalted butter') + '|1"]'); const r2 = await rows(), a2 = await asks();
    ok('Same puts them on one row, under the name that says more, with the total', r2.some(r => r[0] === '150 g Unsalted butter' && r[1] === 'with butter') && r2.length === 5, r2);
    ok('a row the answer does not touch keeps its tick', (r2.find(r => /Peanut/.test(r[0])) || [])[2] === false, r2);
    await tap('[data-smart-same="' + a2.indexOf('Onion · Red onion') + '|0"]');
    ok('Different leaves two rows and the question goes', !(await asks()).length && (await rows()).length === 5, await rows());
    await tap('#smartConfirm'); const l1 = await list();
    ok('the list gets one line each', is(l1, [['garlic', 1, '5 cloves'], ['onion', 5, ''], ['red onion', 1, ''], ['unsalted butter', 1, '150 g']]), l1);
    ok('both meals but the unticked one show as on the list', (await pg.locator('.pctick').count()) === 1, await pg.locator('.pctick').count());
    await toList(); const r3 = await rows();
    ok('a second tap offers none of it again', r3.filter(r => r[2]).length === 1 && r3.filter(r => r[3].includes('already added')).length === 4 && !(await asks()).length, r3);
    await tap('#smartCancel'); await tap('#cartNavP');
    ok('Possible duplicates does not ask about red onion again', !/onion/i.test(await pg.evaluate(() => (document.querySelector('.mergecard') || { textContent: '' }).textContent)), await pg.evaluate(() => (document.querySelector('.mergecard') || { textContent: '' }).textContent));

    /* a meal added after the week went on the list */
    const again = Object.assign({}, week, { planned: 1, meals: [[I('onion', 2), I('flour', 1, '500 g')], [I('brown onion', 3), I('flour', 1, '300 g')]] });
    await open(again); await toList(); await tap('#smartConfirm');
    await pg.evaluate(() => { const L = JSON.parse(localStorage.getItem('ml_cache_v101')); L.plan.days['2026-12-22'] = [{ id: 'e9', kind: 'recipe', name: 'Meal 2', emoji: '', cat: '', rid: 'r1', slot: 'dinner', serves: 4 }]; localStorage.setItem('ml_cache_v101', JSON.stringify(L)); });
    await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1400); await tap('#planNav, #pvRecipes'); await require('./_recipe-form.js').week(pg); await toList(); const r4 = await rows();
    ok('a meal added later brings only the 3 new onions, onto the line that is there', r4.some(r => r[0] === '3× Onion' && r[2]), r4);
    await tap('#smartConfirm'); const l2 = await list();
    ok('the list then holds the week\'s 5 onions and 800 g of flour, once', is(l2, [['flour', 1, '800 g'], ['onion', 5, '']]), l2);
    await toList(); ok('and nothing is left to add', (await rows()).every(r => !r[2] && r[3].includes('already added')), await rows());

    /* what was there before: by hand, by an older version, and at home */
    await open({ items: [{ name: 'Onions', cat: 'veg', qty: 1, weight: '' }, { name: 'Zucchini', cat: 'veg', qty: 1, weight: '400 g' }], meals: [[I('brown onion', 2), I('courgettes', 2)]] });
    await toList(); const r5 = await rows(); await tap('#smartConfirm'); const l3 = await list();
    ok('a line already on the list takes the week\'s amount on top of its own, and loses nothing', is(l3, [['onions', 3, ''], ['zucchini', 1, '2 + 400 g']]) && r5.every(r => r[3] === 'in list'), [r5, l3]);
    await open({ items: [{ name: 'Onion', cat: 'veg', qty: 2 }, { name: 'Brown onion', cat: 'veg', qty: 3 }], sent: { '2026-12-21': { 'onion': { q: 2, w: '' }, 'brown onion': { q: 3, w: '' } } }, meals: [[I('onion', 2)], [I('brown onion', 3)]] });
    await toList(); const r6 = await rows();
    /* SUPERSEDED by v4.11: with nothing new the + says so and opens nothing */ ok('two lines this week already put on the list stay two, and there is nothing to add', !r6.length && (await list()).length === 2 && await pg.evaluate(() => /Everything is on the list already/.test(document.body.textContent)), [r6, await list()]);
    await open({ purch: { 'brown onion|veg': { name: 'brown onion', cat: 'veg', qty: 1, weight: '', sub: '', ts: [new Date(2026, 11, 20, 12).getTime()] } }, meals: [[I('onion', 2)], [I('brown onion')]] });
    await toList(); const r7 = await rows();
    ok('bought yesterday under one of its names: probably at home, unticked', r7.length === 1 && !r7[0][2] && r7[0][3] === 'probably have', r7);

    /* parting a merged row, small phone, French */
    await open({ w: 320, lang: 'fr', meals: [[I('oignon', 2), I('beurre', 1, '50 g')], [I('oignons jaunes'), I('beurre doux', 1, '20 g')]] });
    await toList(); const r8 = await rows();
    ok('in French: oignon and oignons jaunes are one row, and beurre doux is asked about', r8.some(r => r[0] === '3× Oignon' && r[1] === 'avec oignons jaunes') && is(await asks(), ['Beurre · Beurre doux']), [r8, await asks()]);
    ok('nothing runs off a 320px screen', await pg.evaluate(() => [...document.querySelectorAll('.smartasks *, .smartchip *')].every(e => { const r = e.getBoundingClientRect(); return !r.width || r.right <= innerWidth + 1; })), '');
    await tap('[data-smart-edit="' + r8.findIndex(r => /Oignon/.test(r[0])) + '"]'); await tap('[data-smart-part]'); const r9 = await rows();
    ok('Keep separate parts a merged row, and it stays parted', r9.filter(r => /Oignon/.test(r[0])).length === 2 && !(await asks()).some(a => /Oignon/.test(a)), r9);
    await tap('#smartCancel'); await toList(); ok('also when the review is opened again', (await rows()).filter(r => /Oignon/.test(r[0])).length === 2, await rows());
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, errors.slice(0, 5));
  if (browser) await browser.close();
  let pass = 0; for (const [n, c, x] of results) { console.log((c ? 'PASS' : 'FAIL') + '  ' + n + (c ? '' : '   ' + x)); if (c) pass++; }
  console.log(`\n${pass}/${results.length} passed`); process.exit(pass === results.length ? 0 : 1);
})();
