/* v3.65 — O's pick: our own recipe library, "based on best of websites across different cuisine". Sixty home recipes
   across eleven cuisines, each with ingredients, a method in our own words and a link to the original, browsed in the
   Recipes view beside your own recipes, with filters for cuisine, vegetarian, the main meat, under 30 minutes and calories.

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Thursday 24 Dec 2026):
   - the data: 60 recipes, 11 cuisines, unique ids, every one with ingredients, steps, a calorie figure, a known protein and an
     https link to its original page, and no pictures copied from the sites;
   - Recipes has a Your recipes | Library switch; the library lists all sixty, and each filter keeps exactly the recipes it
     names (Vegetarian includes vegan; filters combine), and the search finds by name or ingredient;
   - a library recipe's sheet shows Method first, then Ingredients, and Link opens the original in a new tab;
   - planning a library recipe puts it on that day and makes it one of your recipes ONCE (a second plan reuses it), marked Yours;
   - picking for a day from the week, the library's button is Add and puts it on that day; Save to my recipes saves it once.

   TEST-BUG NOTES CARRIED FORWARD: as v363.js (drive the real control; assert WHICH value; idempotent seed; fixed clock). */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);

const seed = `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[{id:"i1",name:"milk",qty:1,cat:"fresh",sub:"",weight:"",note:"",where:"",checked:false,by:"O"}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    plan:{ days:{}, saved:[], recipes:[
      {id:"r1",name:"Cheesecake",emoji:"",servings:8,src:"",steps:[],ing:[{name:"cream cheese",cat:"fresh",qty:1,weight:"900 g"}]},
      {id:"r2",name:"Curry",emoji:"",servings:4,src:"",steps:["Cook."],ing:[{name:"rice",cat:"bulk",qty:1,weight:""}]} ] } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
})()`;

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[];
  /* ── A. the data ─────────────────────────────────────────────────────── */
  const { LIBRARY } = await import('data:text/javascript;base64,'+fs.readFileSync(path.join(ROOT,'js','data','library.js')).toString('base64'));   // a data: URL, so Node reads it as a module whatever the package says
  const PROT = ['chicken','beef','lamb','pork','fish','seafood','vegetarian','vegan'];
  const cuisines = [...new Set(LIBRARY.map(L=>L.cuisine))];
  ok('the library has 60 recipes across 11 cuisines', LIBRARY.length===60 && cuisines.length===11, LIBRARY.length+' / '+cuisines.join(','));
  ok('every id is unique', new Set(LIBRARY.map(L=>L.id)).size===LIBRARY.length, '');
  const bad = LIBRARY.filter(L=>!(L.name && Array.isArray(L.ing) && L.ing.length>=2 && L.ing.every(x=>x.name) && Array.isArray(L.steps) && L.steps.length>=2
    && typeof L.kcal==='number' && L.kcal>0 && typeof L.minutes==='number' && L.minutes>0 && PROT.includes(L.protein) && /^https:\/\/[^\s]+$/.test(L.src) && L.servings>0));
  ok('every recipe has ingredients, a method, calories, minutes, servings, a known protein and an https link', bad.length===0, bad.map(L=>L.id).join(','));
  ok('no pictures were copied from the sites', LIBRARY.every(L=>!L.pic && !L.image), '');
  const fr = fs.readFileSync(path.join(ROOT,'js','i18n.js'),'utf8');
  ok('the new words have their French', ['"Library":','"Search the library":','"Under 30 min":','"Save to my recipes":','"Middle Eastern":','"Fish & seafood":'].every(k=>fr.includes(k)), '');
  const sw = fs.readFileSync(path.join(ROOT,'sw.js'),'utf8');
  ok('the library is kept for offline use', /"\/js\/data\/library\.js\?v=\d+\.\d+"/.test(sw), '');

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));   // Thursday 24 Dec 2026, midday
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  await ctx.route('**/api/recipe', r => r.fulfill({ status:404, contentType:'application/json', body:JSON.stringify({ error:'No picture found', code:'no_pic' }) }));
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text();
    if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
  page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
  await page.addInitScript(seed);
  await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1600);
  const tap = async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||600); };
  const closeSheet = async id=>{ await page.evaluate(i=>{ const b=document.querySelector(i); if(b) b.click(); }, id); await page.waitForTimeout(500); };
  const cache = code=>page.evaluate(c=>JSON.parse(localStorage.getItem('ml_cache_'+c)||'null'), code);
  const names = ()=>page.evaluate(()=>[...document.querySelectorAll('#libList [data-libopen] b')].map(b=>b.firstChild.textContent.trim()));
  const sameSet = (a,b)=>a.length===b.length && [...a].sort().join('|')===[...b].sort().join('|');

  try{
    await tap('#planNav, #planNavP');
    await tap('#pvRecipes', 1000);

    /* ── B. Your recipes | Library, and the filters ─────────────────────── */
    const b0 = await page.evaluate(()=>[...document.querySelectorAll('.prsrc [data-prsrc]')].map(b=>b.textContent.trim()+(b.classList.contains('on')?'*':'')));
    ok('Recipes has a Your recipes | Library switch, on your recipes', b0.length===2 && /^Your recipes · 2\*$/.test(b0[0]) && /^Library/.test(b0[1]), JSON.stringify(b0));
    const order = await page.evaluate(()=>{ const a=document.querySelector('.prtop'), s=document.querySelector('.prsrc'); return !!(a && s && (a.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING)); });
    ok('…under Add recipe', order, '');
    await tap('[data-prsrc="library"]', 1500);
    await page.waitForSelector('#libList [data-libopen]');
    const all = await names();
    ok('the library lists all sixty recipes', sameSet(all, LIBRARY.map(L=>L.name)), all.length+'');
    const tryFilter = async(label, sel, want)=>{ await tap(sel, 500); const got = await names();
      ok(label, sameSet(got, want.map(L=>L.name)), got.length+' vs '+want.length); };
    await tryFilter('Thai keeps the six Thai recipes', '[data-libcuisine="Thai"]', LIBRARY.filter(L=>L.cuisine==='Thai'));
    await tryFilter('All brings them all back', '[data-libcuisine=""]', LIBRARY);
    await tryFilter('Vegetarian keeps vegetarian and vegan recipes', '[data-libdiet="veg"]', LIBRARY.filter(L=>L.protein==='vegetarian'||L.protein==='vegan'));
    await tryFilter('…with Under 30 min, only the quick ones', '[data-libquick]', LIBRARY.filter(L=>(L.protein==='vegetarian'||L.protein==='vegan') && L.minutes<=30));
    await tap('[data-libquick]', 300); await tap('[data-libdiet="veg"]', 300);
    await tryFilter('Fish & seafood keeps fish and seafood', '[data-libdiet="fish"]', LIBRARY.filter(L=>L.protein==='fish'||L.protein==='seafood'));
    await tap('[data-libdiet="fish"]', 300);
    await tryFilter('Chicken with Under 600 kcal combines', '[data-libdiet="chicken"]', LIBRARY.filter(L=>L.protein==='chicken'));
    await tryFilter('…', '[data-liblight]', LIBRARY.filter(L=>L.protein==='chicken' && L.kcal<600));
    await tap('[data-liblight]', 300); await tap('[data-libdiet="chicken"]', 300);
    const ingWord = LIBRARY[0].ing[LIBRARY[0].ing.length-1].name.split(/\s+/).pop().toLowerCase();
    await page.fill('#libSearch', ingWord); await page.waitForTimeout(400);
    const s1 = await names();
    ok('the search finds by ingredient', sameSet(s1, LIBRARY.filter(L=>L.name.toLowerCase().includes(ingWord)||L.cuisine.toLowerCase().includes(ingWord)||L.ing.some(x=>x.name.toLowerCase().includes(ingWord))).map(L=>L.name)) && s1.includes(LIBRARY[0].name), ingWord+': '+s1.length);
    ok('…and the search box keeps focus as you type', await page.evaluate(()=>document.activeElement && document.activeElement.id==='libSearch'), '');
    await page.fill('#libSearch', ''); await page.waitForTimeout(400);

    /* ── C. a library recipe's sheet ────────────────────────────────────── */
    const L = LIBRARY.find(x=>x.cuisine==='Italian');
    await tap(`[data-libopen="${L.id}"]`, 700);
    const c1 = await page.evaluate(()=>{ const s=document.querySelector('#lbSheet'); if(!s) return null;
      const a=s.querySelector('.pptabs a.ppsrc');
      return { m:(s.querySelector('#lbMethod')||{}).getAttribute && s.querySelector('#lbMethod').getAttribute('aria-selected'), steps:s.querySelectorAll('.ppsteps li').length,
               href:a && a.getAttribute('href'), target:a && a.getAttribute('target'), facts:s.querySelectorAll('.libfacts span').length, days:s.querySelectorAll('[data-libplan]').length }; });
    ok('a library recipe opens on its method', c1 && c1.m==='true' && c1.steps===L.steps.length, JSON.stringify(c1));
    ok('…Link opens the original page in a new tab', c1 && c1.href===L.src && c1.target==='_blank', JSON.stringify(c1));
    ok('…with its time, calories, servings and protein, and the week\'s seven days to plan it on', c1 && c1.facts===4 && c1.days===7, JSON.stringify(c1));
    await tap('#lbIng', 500);
    ok('Ingredients lists them all', (await page.locator('#lbSheet .pping').count())===L.ing.length, '');

    /* ── D. planning it makes it yours, once ───────────────────────────── */
    await tap(`#lbSheet [data-libplan="${L.id}|2026-12-25"]`, 900);
    let g = await cache('v101');
    const mine = g.plan.recipes.filter(r=>r.lib===L.id);
    const e25 = (g.plan.days['2026-12-25']||[]);
    ok('planning it puts it on Friday', e25.length===1 && mine.length===1 && e25[0].rid===mine[0].id, JSON.stringify(e25));
    ok('…as one of your recipes, with its ingredients, method and link', mine.length===1 && mine[0].ing.length===L.ing.length && mine[0].steps.length===L.steps.length && mine[0].src===L.src, JSON.stringify(mine[0]&&{i:mine[0].ing.length,s:mine[0].steps.length}));
    ok('…and the sheet closes', !(await page.evaluate(()=>!!document.querySelector('#lbSheet'))), '');
    await tap(`[data-libdays="${L.id}"]`, 500);
    await tap(`[data-libplan="${L.id}|2026-12-27"]`, 900);
    g = await cache('v101');
    ok('planning it again reuses your copy', g.plan.recipes.length===3 && (g.plan.days['2026-12-27']||[]).length===1 && g.plan.days['2026-12-27'][0].rid===mine[0].id, g.plan.recipes.length+'');
    ok('…and the library marks it Yours', await page.evaluate(id=>{ const b=document.querySelector(`[data-libopen="${id}"] .libmine`); return !!b; }, L.id), '');

    /* ── E. picking for a day from the week ─────────────────────────────── */
    await tap('#pvWeek', 700);
    await tap('.pdmore[data-pd="2026-12-26"]', 1000);
    const L2 = LIBRARY.find(x=>x.cuisine==='Korean');
    const e1 = await page.evaluate(id=>{ const b=document.querySelector(`#libList [data-libplan^="${id}|"]`); return b && { text:b.textContent.trim(), v:b.dataset.libplan }; }, L2.id);
    ok('picking for Saturday, the library shows Add on each recipe', e1 && e1.text==='Add' && e1.v===L2.id+'|2026-12-26', JSON.stringify(e1));
    await tap(`#libList [data-libplan="${L2.id}|2026-12-26"]`, 1000);
    g = await cache('v101');
    ok('…and Add puts it on Saturday', (g.plan.days['2026-12-26']||[]).some(e=>{ const r=g.plan.recipes.find(x=>x.id===e.rid); return r && r.lib===L2.id; }), JSON.stringify(g.plan.days['2026-12-26']));
    ok('…back on the week', await page.evaluate(()=>!!document.querySelector('.pdmore')), '');

    /* ── F. Save to my recipes ─────────────────────────────────────────── */
    await tap('#pvRecipes', 900);
    const L3 = LIBRARY.find(x=>x.cuisine==='Greek');
    await tap(`[data-libopen="${L3.id}"]`, 700);
    await tap('#lbSave', 800);
    g = await cache('v101');
    ok('Save to my recipes saves it once', g.plan.recipes.filter(r=>r.lib===L3.id).length===1, g.plan.recipes.length+'');
    ok('…and the button then says it is in your recipes', await page.evaluate(()=>{ const b=[...document.querySelectorAll('#lbSheet .optaction')].pop(); return !!b && b.disabled && /In your recipes/.test(b.textContent); }), '');
    await closeSheet('#lbBg');
    await tap('[data-prsrc="mine"]', 600);
    ok('Your recipes now lists the library ones too', /^Your recipes · 5/.test(await page.evaluate(()=>document.querySelector('[data-prsrc="mine"]').textContent.trim())), '');

    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,300)); }
  if(out){ try{ await page.screenshot({ path:out }); }catch(e){} }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
