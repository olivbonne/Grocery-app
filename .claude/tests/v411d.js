/* v4.11, ingredients in their category (O, 29 December 2026: "why is it under others? It shouldn't be … look at through all the recipe").

   WHAT THESE CHECKS HAVE TO PROVE, through ingCatId, the app's own way:
   - no ingredient of the sixty library recipes is under Others, on a list with the thirteen categories or with the older nine: a new library recipe that puts one there fails here;
   - it holds for a recipe already saved, whose ingredients were stored as "others", with an unknown category or with none, and nothing stored is rewritten;
   - a word does not take what isn't its own: garlic cloves stay garlic, chicken stock is no chicken, strawberry jam is a jam; French names, with their accents;
   - a category that is the person's own, or that the list has, still wins. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const WANT = { vegetable: "Fresh bay leaves|Garlic cloves|3 cloves garlic|Dill|Fresh thyme|Green beans|Snow peas|Butternut pumpkin|Butter lettuce|Cherry tomatoes|Eschalots|Jalapeño|Baby spinach|Lemongrass stalk|Kaffir lime leaves|Pommes de terre|Oignons|Épinards|Gousses d’ail",
  fruit: "Lemon|Lemon juice|Limes|Avocado|Watermelon|Figs|Strawberries|Pommes|Fraises", bakery: "Flatbreads|Crusty bread|Blueberry muffins|Apple pie", meat: "Lemon sole fillets|Whole bream or snapper|Rump|Beef or lamb mince|Corned beef|Bœuf haché|Crevettes",
  deli: "Guanciale|Sundried tomatoes, chopped|Jambon", dairy: "Ghee|Gruyère|Paneer|Peach yoghurt|Almond milk|Œufs|Crème fraîche",
  pantry: "Cloves|Ground cloves|Oil|Peanut oil|Olive oil spray|Chicken stock|Vegetable stock|Garlic powder|Ground coriander|Dried red chillies|Cornflour|Crushed tomatoes|Tomatoes, canned|Tomato passata|Strawberry jam|Sweet chilli sauce|Tahini|Capers|Nutmeg|Peanut butter|Chicken soup|Rolled oats|White vinegar or lemon juice|Huile d'olive|Farine|Pâtes|Noix de muscade|Pois chiches",
  snacks: "Peanuts|Sultanas|Dried apricots|Orange juice|Ginger beer|Rice crackers", frozen: "Puff pastry sheets|Shortcrust pastry sheets|Filo pastry|Frozen peas|Frozen berries|Pâte feuilletée", asian: "Mirin|Tamarind puree|Shaoxing wine|Dried kelp|Fried shallots, to serve|Soy sauce|Lait de coco",
  household: "Skewers|Toilet paper|Foil|Kitchen roll", liquor: "Dry red wine|Sake", others: "Mystery widget|Codeine" };
(async () => {
  const [port] = process.argv.slice(2); const errors = []; const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const open = async (thirteen, recipes) => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB })); const pg = await ctx.newPage(); pg.setDefaultTimeout(8000); pg.on('pageerror', e => errors.push(e.message));
    const cat = await (await fetch(`http://127.0.0.1:${port}/js/data/catalog.js`)).text(), C13 = Function(cat.replace(/export const /g, 'var ').replace(/export \{[^}]*\};?/g, '') + ';return CATS13')();
    await pg.addInitScript(o => { if (localStorage.getItem('ml_me')) return; const L = { ml_cache_v101: JSON.stringify({ items: [], buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ['O'], name: 'G', v: 2, mv: 2, ...(o.c ? { categories: o.c } : {}), plan: { days: {}, saved: [], recipes: o.r } }),
      ml_lists: JSON.stringify([{ code: 'v101', name: 'G' }]), ml_lastlist: 'v101', ml_me: 'O', ml_onb: '{"done":1}', ml_installhint: '1', ml_appmig163: '1', ml_ingsort: 'cat' }; for (const k in L) localStorage.setItem(k, L[k]); }, { c: thirteen ? C13 : null, r: recipes || [] });
    await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500);
    pg.cats = rows => pg.evaluate(async rows => { const v = /app\.js\?v=([\d.]+)/.exec(document.documentElement.innerHTML)[1], P = await import('/js/plan.js?v=' + v); if (!rows) { const L = (await import('/js/data/library.js?v=' + v)).LIBRARY; rows = L.flatMap(r => r.ing); } return rows.map(x => [x.name || x, P.ingCatId(typeof x === 'string' ? { name: x } : x)]); }, rows || null); return pg; };
  try {
    const RY = [{ id: 'r1', name: 'Pies', servings: 6, src: '', pic: '', course: 'main', steps: ['Bake.'], ing: [{ name: 'Shortcrust pastry sheets', cat: 'others', qty: 3, weight: '' }, { name: 'Puff pastry sheets', qty: 3, weight: '' }, { name: 'Bay leaves', cat: 'spices-old', qty: 2, weight: '' }, 'Beef chuck'] }];
    const a = await open(true, RY); const lib = await a.cats(), left = lib.filter(x => x[1] === 'others').map(x => x[0]);
    ok('the library: every ingredient of every recipe, none under Others', lib.length > 700 && !left.length, lib.length + ' lines; ' + left.join(' | '));
    for (const [c, w] of Object.entries(WANT)) { const bad = (await a.cats(w.split('|'))).filter(x => x[1] !== c); ok(`${c}: what belongs there`, !bad.length, bad.map(x => x.join(' → ')).join(' | ')); }
    ok('stored as "others", with a category the list doesn\'t have, or with none: put right as it is shown', JSON.stringify((await a.cats(RY[0].ing)).map(x => x[1])) === '["frozen","frozen","pantry","meat"]' /* the mock-up's choice, Dec 29: dried bay leaves are with the spices; fresh ones stay with the vegetables */, JSON.stringify(await a.cats(RY[0].ing)));
    ok('a category of the list\'s own stays', JSON.stringify((await a.cats([{ name: 'Lemon', cat: 'vegetable' }, { name: 'Bay leaves', cat: 'pantry' }, { name: 'Mystery widget', cat: 'deli' }])).map(x => x[1])) === '["vegetable","pantry","deli"]', '');
    await a.evaluate(() => document.querySelector('#planNav').click()); await a.waitForTimeout(700); await a.locator('[data-propen="r1"]').click(); await a.waitForTimeout(500); const page = await a.evaluate(() => document.querySelector('.rppart').innerText);
    ok('on the recipe\'s page, by category: no Others', /Frozen/.test(page) && /Pantry/.test(page) && !/Others/.test(page), page.slice(0, 200)); ok('…and what is stored is as it was', await a.evaluate(() => JSON.parse(localStorage.getItem('ml_cache_v101')).plan.recipes[0].ing[0].cat) === 'others', '');
    const n = await open(false), l9 = (await n.cats()).filter(x => x[1] === 'others').map(x => x[0]); ok('on a list with the nine categories too', !l9.length, l9.slice(0, 20).join(' | '));
    const t9 = (await n.cats(['Bay leaves', 'Lemon', 'Beef chuck', 'Butter', 'Flour', 'Soy sauce', 'Dry red wine', 'Mystery widget', { name: 'Lemon', cat: 'vegetable' }])).map(x => x[1]).join(); ok('…each in the right one', t9 === 'bulk,fruit,meat,fresh,bulk,asian,alcohol,others,vegetable', t9);
  } catch (e) { ok('suite ran to the end', false, String(e.stack || e).slice(0, 400)); }
  ok('no page errors', !errors.length, errors.join(' | ').slice(0, 300)); await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${!p && x ? '   ' + x : ''}`)); console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`); process.exit(results.every(r => r[1]) ? 0 : 1);
})();
