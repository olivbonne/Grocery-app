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
   O's phone test of v3.64, same update:
   - Add recipe offers one Photo among its ways in;
   - Edit recipe has no Search · Link · Photo · Paste text;
   - Add to shopping list has no "recipe makes … quantities scale" note, and Add to list with the lists sits right under Serves;
   - in the iPhone's Home Screen app, a recipe's Link asks: Open in the app (the page itself) or Open in Safari
     (x-safari-https://); in an ordinary browser it does not ask.

   TEST-BUG NOTES CARRIED FORWARD: as v363.js (drive the real control; assert WHICH value; idempotent seed; fixed clock). */
const fs = require('fs'), path = require('path');
const RF = require('./_recipe-form.js');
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
  localStorage.setItem("ml_cache_v102", JSON.stringify({ items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Costco", plan:{days:{},recipes:[]} }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"},{code:"v102",name:"Costco"}]));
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
  ok('the new words have their French', [/* SUPERSEDED by v4.11 (O): the Library is Your recipes */ '"Your recipes":','"More ideas":','"Under 30 min":','"Save to my recipes":','"Middle Eastern":','"Fish & seafood":'].every(k=>fr.includes(k)), '');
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
  const names = ()=>page.evaluate(()=>[...document.querySelectorAll('#libList [data-libopen] .rwt b')].map(b=>b.textContent.trim()));
  const sameSet = (a,b)=>a.length===b.length && [...a].sort().join('|')===[...b].sort().join('|');

  try{
    await tap('#planNav, #pvRecipes'); await require('./_recipe-form.js').week(page);
    await tap('#pvRecipes', 1000);

    /* ── B. Your recipes | Library, and the filters ─────────────────────── */
    const b0 = await page.evaluate(()=>[...document.querySelectorAll('.rwsh')].map(b=>b.textContent.trim()+(b.classList.contains('on')?'*':'')));
    ok(/* SUPERSEDED by v3.86 (O's ask): Yours is Saved, the first of one row of filters */ /* SUPERSEDED by v4.05 (O's pick, "Covers on top"): what is saved is the Library, the app's sixty are Ideas */ 'Recipes has your own, then the ideas, each with how many', b0.length===2 && /^Your recipes\s*2$/.test(b0[0]) && /^More ideas\s*60$/.test(b0[1]), JSON.stringify(b0));
    const order = await page.evaluate(()=>{ const a=document.querySelector('.rwfindrow'), s=document.querySelector('.rfrow'); return !!(a && s && (a.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING)); });
    ok('…under Add recipe', order, '');
    await RF.ideas(page); /* SUPERSEDED by v4.11 (O, "Recipes as one page"): the ideas are on the same page, under your own */ 
    await page.waitForSelector('#libList [data-libopen]');
    const all = await names();
    ok('the library lists all sixty recipes', sameSet(all, LIBRARY.map(L=>L.name)), all.length+'');
    const tryFilter = async(label, sel, want)=>{ await tap(sel, 500); const got = await names();
      ok(label, sameSet(got, want.map(L=>L.name)), got.length+' vs '+want.length); };
    /* SUPERSEDED by v3.68 (O's photo wall): the cuisines open from one Cuisine chip, so all the filters are one row. */
    /* SUPERSEDED by v3.71 (O's ask): the filters are three menus, Cuisine, Course and Main ingredient. Still protected: what each choice keeps, and that they combine. */
    const menu = k => tap(`[data-rfm="${k}"]`, 400);
    await menu('cuisine');
    await tryFilter('Thai keeps the six Thai recipes', '[data-rf="Thai"]', LIBRARY.filter(L=>L.cuisine==='Thai'));
    await menu('cuisine');
    await tryFilter('All brings them all back', '[data-rf=""]', LIBRARY);
    await menu('main');
    await tryFilter('Vegetarian keeps vegetarian and vegan recipes', '[data-rf="veg"]', LIBRARY.filter(L=>L.protein==='vegetarian'||L.protein==='vegan'));
    await tryFilter('…with Under 30 min, only the quick ones', '[data-libquick]', LIBRARY.filter(L=>(L.protein==='vegetarian'||L.protein==='vegan') && L.minutes<=30));
    await tap('[data-libquick]', 300); await menu('main');
    await tryFilter('Fish & seafood keeps fish and seafood', '[data-rf="fish"]', LIBRARY.filter(L=>L.protein==='fish'||L.protein==='seafood'));
    await menu('main');
    await tryFilter('Chicken with Under 600 kcal combines', '[data-rf="chicken"]', LIBRARY.filter(L=>L.protein==='chicken'));
    await tryFilter('…', '[data-liblight]', LIBRARY.filter(L=>L.protein==='chicken' && L.kcal<600));
    await tap('[data-liblight]', 300); await menu('main'); await tap('[data-rf=""]', 300);
    const ingWord = LIBRARY[0].ing[LIBRARY[0].ing.length-1].name.split(/\s+/).pop().toLowerCase();
    await page.fill('#prSearch', ingWord); await page.waitForTimeout(400);
    const s1 = await names();
    ok('the search finds by ingredient', sameSet(s1, LIBRARY.filter(L=>L.name.toLowerCase().includes(ingWord)||L.cuisine.toLowerCase().includes(ingWord)||L.ing.some(x=>x.name.toLowerCase().includes(ingWord))).map(L=>L.name)) && s1.includes(LIBRARY[0].name), ingWord+': '+s1.length);
    ok('…and the search box keeps focus as you type', await page.evaluate(()=>document.activeElement && document.activeElement.id==='prSearch'), '');
    await page.fill('#prSearch', ''); await page.waitForTimeout(400);

    /* ── C. a library recipe's sheet ────────────────────────────────────── */
    const L = LIBRARY.find(x=>x.cuisine==='Italian');
    await tap(`[data-libopen="${L.id}"]`, 700);
    /* SUPERSEDED by v3.68 (O's photo wall): a recipe opens on its own page, on Ingredients, and Plan on a day opens the week's days. */
    await tap('#lbMethod', 400);
    const c1 = await page.evaluate(()=>{ const s=document.querySelector('#lbSheet'); if(!s) return null;
      const a=s.querySelector('.rptabs a.ppsrc');
      return { m:(s.querySelector('#lbMethod')||{}).getAttribute && s.querySelector('#lbMethod').getAttribute('aria-selected'), steps:s.querySelectorAll('.ppsteps li').length,
               href:a && a.getAttribute('href'), target:a && a.getAttribute('target'), facts:s.querySelectorAll('.rptags > div > span').length, time:!!s.querySelector('.rptags > .t'), plan:!!s.querySelector('.rpfoot [data-libdays]') }; });
    ok('a library recipe\'s page has its method', c1 && c1.m==='true' && c1.steps===L.steps.length, JSON.stringify(c1));
    ok('…Link opens the original page in a new tab', c1 && c1.href===L.src && c1.target==='_blank', JSON.stringify(c1));
    /* SUPERSEDED by v3.86 (O's picks, the new recipe page): the facts are tags on the photo, the time at its right */
    ok('…with its cuisine, main ingredient and calories, its time apart, and Plan', c1 && c1.facts===3 && c1.time && c1.plan /* v3.71: the servings are a − 4 + beside the meal and course */, JSON.stringify(c1));
    await tap('#lbIng', 500);
    ok('Ingredients lists them all, under how many it serves', (await page.locator('#lbSheet .pping').count())===L.ing.length && +(await page.textContent('.rpserv .qstep2 span'))===L.servings, '');

    /* ── D. planning it makes it yours, once ───────────────────────────── */
    await tap('#lbSheet [data-libdays]', 600);
    ok('Plan shows the days', (await page.locator('#rdSheet [data-rdday]').count())===84 /* SUPERSEDED by v4.01: twelve weeks and more in one row */, '');
    await RF.planOn(page, '2026-12-25');
    let g = await cache('v101');
    const mine = g.plan.recipes.filter(r=>r.lib===L.id);
    const e25 = (g.plan.days['2026-12-25']||[]);
    ok('planning it puts it on Friday', e25.length===1 && mine.length===1 && e25[0].rid===mine[0].id, JSON.stringify(e25));
    ok('…as one of your recipes, with its ingredients, method and link', mine.length===1 && mine[0].ing.length===L.ing.length && mine[0].steps.length===L.steps.length && mine[0].src===L.src, JSON.stringify(mine[0]&&{i:mine[0].ing.length,s:mine[0].steps.length}));
    ok('…and the days close', !(await page.evaluate(()=>!!document.querySelector('#rdSheet'))), '');
    await tap('#lbBack', 400);
    await require('./_recipe-form.js').planPick(page, `${mine[0].id}`);
    await RF.planOn(page, '2026-12-27');
    g = await cache('v101');
    ok('planning it again reuses your copy', g.plan.recipes.length===3 && (g.plan.days['2026-12-27']||[]).length===1 && g.plan.days['2026-12-27'][0].rid===mine[0].id, g.plan.recipes.length+'');
    ok('…and it is among your own, no longer an idea (v4.11)', await page.evaluate(id=>{ const b=document.querySelector(`[data-libopen="${id}"]`); return !b; }, L.id) && await page.evaluate(id=>!!document.querySelector(`#prList [data-propen="${id}"]`), mine[0].id), '');

    /* ── E. picking for a day from the week ─────────────────────────────── */
    await tap('#pvWeek', 700);
    await tap('.pdmore[data-pd="2026-12-26"]', 1000);
    const L2 = LIBRARY.find(x=>x.cuisine==='Korean');
    const e1 = await page.evaluate(id=>{ const b=document.querySelector(`#libList [data-libplan^="${id}|"]`); return b && { text:b.getAttribute('aria-label'), v:b.dataset.libplan }; }, L2.id);
    ok('picking for Saturday, the library shows + on each recipe, which says what it does', e1 && e1.text==='Add '+L2.name+' to Saturday' && e1.v===L2.id+'|2026-12-26', JSON.stringify(e1));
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
    ok('…and the button then says it is in your recipes', await page.evaluate(()=>{ const b=document.querySelector('#lbSheet .rpfoot .kept'); return !!b && b.textContent.trim()==='Saved'; }   /* v3.86: a tap on it takes it out again (v386.js) */), '');
    await tap('#lbBack', 400);
    ok('Your recipes now lists the saved ones too', /^Your recipes\s*5$/.test(await page.evaluate(()=>document.querySelector('.rwsh').textContent.trim())), '');

    /* ── G. O's phone test of v3.64 ─────────────────────────────────────── */
    
    await require('./_recipe-form.js').add(page);
    const g1 = await page.evaluate(()=>{ const s=document.querySelector('#paSheet'); if(!s) return null;
      const f=[...s.querySelectorAll('input[type=file]')]; return { ways:[...s.querySelectorAll('[data-pimp]')].map(b=>b.dataset.pimp), files:f.length, capture:f.some(x=>x.hasAttribute('capture')) }; });
    // SUPERSEDED by v3.66: four ways became five, From social media is a tile too, first in the list (O's ask, Dec 23).
    /* SUPERSEDED by v4.03 (O's pick, one page): Type, Talk and Photo. */
    ok('Add recipe offers one Photo among three ways in', g1 && JSON.stringify(g1.ways)==='["type","talk","photo"]', JSON.stringify(g1));
    /* SUPERSEDED by v4.03: Photo asks Camera, Photo library or File first, as on Shop (js/photoask.js), so the sheet has no input of its own */
    ok('…and no photo input of its own', g1 && g1.files===0 && !g1.capture, JSON.stringify(g1));
    await closeSheet('#paBg');
    await tap('#prList .rwopen', 500); await RF.openEdit(page); await page.waitForTimeout(700);   // v3.68: Edit is on the recipe's page
    const g2 = await page.evaluate(()=>{ const s=document.querySelector('#lbSheet.editing'); return s && { head:s.getAttribute('aria-label')||'', ways:s.querySelectorAll('[data-pimp]').length }; });
    ok('Edit recipe has no Search · Link · Photo · Paste text', g2 && /Edit recipe/.test(g2.head) && g2.ways===0, JSON.stringify(g2));
    await tap('#edCancel', 400); await tap('#lbBack', 400);
    await tap('#pvWeek', 700);
    await tap('.pchip[data-pchip^="2026-12-25|"]', 900);
    ok('in a browser, Link opens the page directly (no question)', await page.evaluate(()=>{ const a=document.querySelector('#ppSheet a.ppsrc'); return !!a && a.target==='_blank'; }), '');
    await tap('#ppList', 900);
    const g3 = await page.evaluate(()=>{ const s=document.querySelector('#smartSheet') || document.querySelector('.sheet'); const r=document.querySelector('.servrow');
      const lab=r && r.nextElementSibling, box=lab && lab.nextElementSibling;
      return { note:!!document.querySelector('.servnote') || /quantities scale/.test(s ? s.textContent : ''), serv:!!r, lab:lab && lab.textContent.trim(), box:!!(box && box.classList.contains('smartto')),
        lists:[...document.querySelectorAll('.smartto button')].map(b=>b.textContent.trim()+(b.classList.contains('on')?'*':'')) }; });
    ok('Add to shopping list has no "recipe makes … quantities scale" note under Serves', g3.serv && !g3.note, JSON.stringify(g3));
    /* SUPERSEDED by v4.11: the list was asked before (v411n.js), so the review has no choice of lists */ ok('…and the review does not ask the list a second time', !g3.box && !g3.lists.length, JSON.stringify(g3));
    await closeSheet('#smartBg');

    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,300)); }
  if(out){ try{ await page.screenshot({ path:out }); }catch(e){} }

  /* ── H. the iPhone's Home Screen app: a recipe's Link asks first ───────── */
  try{
    const ctx2 = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true,
      userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
    await ctx2.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));
    await ctx2.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    await ctx2.route('**/api/recipe', r => r.fulfill({ status:404, contentType:'application/json', body:'{}' }));
    const p2 = await ctx2.newPage(); p2.setDefaultTimeout(9000);
    const err2=[]; p2.on('pageerror',e=>err2.push(e.message));
    await p2.addInitScript(()=>{ try{ Object.defineProperty(navigator, 'standalone', { get:()=>true }); }catch(e){} });
    await p2.addInitScript(seed);
    await p2.addInitScript(()=>{ const c=JSON.parse(localStorage.getItem('ml_cache_v101')); if(c && !c.plan.days['2026-12-25']){
      c.plan.recipes.push({id:"rl",name:"Ragu",emoji:"",servings:4,src:"https://www.example.com/ragu/",steps:["Cook."],ing:[{name:"beef",cat:"meat",qty:1,weight:""}]});
      c.plan.days['2026-12-25']=[{id:"e1",kind:"recipe",name:"Ragu",emoji:"",cat:"",rid:"rl",slot:"dinner",serves:0}]; localStorage.setItem('ml_cache_v101', JSON.stringify(c)); } });
    await p2.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
    await p2.waitForTimeout(1600);
    await p2.locator('#planNav, #pvRecipes').first().click(); await p2.waitForTimeout(700); await require('./_recipe-form.js').week(p2);
    await p2.locator('.pchip[data-pchip="2026-12-25|e1"]').first().click(); await p2.waitForTimeout(900);
    const pages0 = ctx2.pages().length;
    await p2.locator('#ppSheet a.ppsrc').first().click(); await p2.waitForTimeout(700);
    const h1 = await p2.evaluate(()=>{ const s=document.querySelector('#lxSheet'); return s && { app:(s.querySelector('#lxApp')||{}).getAttribute && s.querySelector('#lxApp').getAttribute('href'),
      appT:s.querySelector('#lxApp') && s.querySelector('#lxApp').getAttribute('target'), saf:s.querySelector('#lxSafari') && s.querySelector('#lxSafari').getAttribute('href'),
      labels:[...s.querySelectorAll('.lxgo')].map(a=>a.textContent.trim()) }; });
    ok('in the iPhone Home Screen app, Link asks: Open in the app or Open in Safari', h1 && JSON.stringify(h1.labels)==='["Open in the app","Open in Safari"]', JSON.stringify(h1));
    ok('…the app choice opens the page itself, and Safari gets the x-safari-https address', h1 && h1.app==='https://www.example.com/ragu/' && h1.appT==='_blank' && h1.saf==='x-safari-https://www.example.com/ragu/', JSON.stringify(h1));
    ok('…and nothing opened before the choice', ctx2.pages().length===pages0, String(ctx2.pages().length));
    await p2.locator('#lxCancel').click(); await p2.waitForTimeout(400);
    ok('Cancel closes the question', !(await p2.evaluate(()=>!!document.querySelector('#lxSheet'))), '');
    ok('no page errors in the Home Screen app', err2.length===0, err2.join(' | '));
  }catch(e){ ok('the Home Screen app part ran to the end', false, String(e && e.message || e).slice(0,300)); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
