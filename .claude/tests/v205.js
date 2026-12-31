/* v2.05 — Your recipes: folded away, A–Z or by course; one search instead of Web / TikTok.

   WHY THIS EXISTS: two household requests. "Remove web and TikTok option as both are presented as
   result anyway" — every result already carries a web button and a TikTok button. "Allow your recipes
   to be collapsed and organised by alphabetical order or categories: drinks, entrée, main, dessert."
   Courses are new DATA (recipe.course), so this also checks the normaliser trap: a course chosen in
   the form must survive being saved.

   WHAT THESE CHECKS HAVE TO PROVE:
   - the search has no scope switch and only ever asks for the web scope;
   - A–Z is the default, really alphabetical, and keeps its six-then-"Show all";
   - Course groups in Drinks · Entrée · Main · Dessert order, with older recipes placed by a guess
     from their name (cheesecake → Dessert, soup and salad → Entrée, spritz → Drinks), and no cap;
   - the sort and the fold are remembered on the device, across closing the sheet;
   - neither control is drawn in the commit colour (the choose step has none — v2.03);
   - the form offers the course, pre-selected; a changed course is SAVED on the recipe and moves it;
   - both new keys are kept out of appearance slots (APP_EXCLUDE_BOOT and APP_EXCLUDE — CLAUDE.md).

   TEST-BUG NOTES CARRIED FORWARD: v1.86 dismiss before opening; v1.91 assert WHICH value; v2.00 the
   seed returns early once seeded. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');   // v3.66: how a recipe is written or opened now
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const NAMES=["Chicken in soya sauce with choysum","quesadillas","Pad Thai","onion soup","Vietnamese Chicken Salad",
             "Seafood Spaghetti","Traditional Basque Burnt Cheesecake","mushrooms pizza","40 cloves garlic chicken","Aperol spritz"];
const SEED = `(() => {
  if(localStorage.getItem("ml_me")) return;
  const recipes=${JSON.stringify(NAMES)}.map((n,i)=>({id:"r"+i,name:n,emoji:"",servings:4,src:"",steps:[],
    ing:[{name:"garlic",cat:"vegetable",qty:1,weight:""}]}));
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"],
    name:"Sandbox", baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0, purch:{}, plan:{days:{},recipes,saved:[]} }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Sandbox"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]");
})()`;
const IDEAS = { source:"model", provider:"", results:[{ title:"Mushroom pizza", url:"", site:"", note:"Earthy" }] };

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[], calls=[];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  await ctx.route('**/api/recipe-search', r => { try{ calls.push(JSON.parse(r.request().postData()||'{}')); }catch(e){}
    r.fulfill({ status:200, contentType:'application/json', body:JSON.stringify(IDEAS) }); });
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
  page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
  await page.addInitScript(SEED);
  await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1600);
  const tap = async(sel)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(550); };
  const open = async()=>{ await page.evaluate(()=>{ const b=document.querySelector('#paBg'); if(b) b.click(); }); await page.waitForTimeout(400);
    await tap('.pdmore'); await require('./_recipe-form.js').add(page); };
  const rows = ()=>page.evaluate(()=>/* SUPERSEDED by v4.11 (O, "Recipes as one page"): the ideas are on the same page, under your own; only your own are read here */ [...document.querySelectorAll('#prList .rwt b')].filter(e=>!e.closest('#libList, .rwslide')).map(b=>b.textContent.trim()));
  const has = (sel)=>page.evaluate(s=>!!document.querySelector(s), sel);
  const accent = ()=>page.evaluate(()=>{ const s=document.querySelector('#paSheet, #lbSheet.editing'); if(!s) return null;
    return [...s.querySelectorAll('button')].filter(b=>{ const m=getComputedStyle(b).backgroundColor.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/);
      return m && Math.abs(+m[1]-226)<40 && Math.abs(+m[2]-80)<45 && Math.abs(+m[3]-44)<45; }).map(b=>b.id||b.textContent.trim().slice(0,16)); });

  try{
    await tap('#planNav, #pvRecipes'); await require('./_recipe-form.js').week(page); await open();

    /* ── A. one search ─────────────────────────────────────────────────── */
    /* SUPERSEDED by v3.68 (O's photo wall): Search the web is its own screen, and the approved design has All sites | TikTok | Saved on it. Still protected:
       it starts on the whole web, and a web search and TikTok are both one tap away. */
    await RF.webSearch(page, 'pizza');
    ok('the search starts on Google (All sites until v3.70), and asks for the web scope', calls.length===1 && calls[0].scope==='web' && await page.evaluate(()=>(document.querySelector('[data-webscope].on')||{dataset:{}}).dataset.webscope)==='web', JSON.stringify(calls));
    const doors = await RF.webOut(page);
    ok('…with Google and TikTok one tap away', doors.every(Boolean) && /google\.com\/search/.test(doors[0].href) && /tiktok\.com\/search/.test(doors[1].href), JSON.stringify(doors));
    await tap('#webBack');

    /* ── B–D. the saved recipes ─────────────────────────────────────────── */
    /* SUPERSEDED by v3.66 (O's ask): the add sheet has no Your recipes fold, so its A–Z | Course sort, "Show all" and folding went
       with it. The Recipes view (v3.59) is where saved recipes are, with the course as a filter. Still protected: all of them are
       listed, and older recipes are placed in a course by a guess from their name. */
    await RF.openRecipes(page);
    ok('the Recipes view lists every saved recipe', JSON.stringify((await rows()).sort())===JSON.stringify(NAMES.slice().sort()), JSON.stringify(await rows()));
    const inCourse = async k=>{ await tap('[data-rfm="course"]'); await tap(`[data-rf="${k}"]`); const r=await rows(); await tap('[data-rfm="course"]'); await tap('[data-rf=""]'); return r; };   // SUPERSEDED by v3.71: Course is a menu beside Cuisine and Main ingredient
    const placed = { dessert:await inCourse('dessert'), entree:await inCourse('entree'), drinks:await inCourse('drinks'), main:await inCourse('main') };
    ok('older recipes are placed by a guess from their name',
       placed.dessert.includes('Traditional Basque Burnt Cheesecake') && placed.entree.includes('onion soup')
       && placed.entree.includes('Vietnamese Chicken Salad') && placed.drinks.includes('Aperol spritz') && placed.main.includes('Pad Thai'), JSON.stringify(placed));
    if(out) await page.screenshot({ path: out });

    /* ── E. the course, set in the form and saved ──────────────────────── */
    await RF.editRecipe(page, 'Pad Thai');
    const pre = await page.evaluate(()=>[...document.querySelectorAll('[data-pacourse].on')].map(b=>b.dataset.pacourse));
    ok('the form offers the course, with the guess selected', JSON.stringify(pre)==='["main"]', JSON.stringify(pre));
    ok('…drawn as a state, not a commit button', JSON.stringify(await accent())==='["paGo"]', JSON.stringify(await accent()));
    await tap('[data-pacourse="dessert"]');
    await tap('#paGo');
    const saved = await page.evaluate(()=>{ const c=JSON.parse(localStorage.getItem('ml_cache_v101')||'{}');
      return ((c.plan||{}).recipes||[]).filter(r=>r.name==='Pad Thai').map(r=>r.course); });
    ok('the chosen course is saved on the recipe', JSON.stringify(saved)==='["dessert"]', JSON.stringify(saved));
    await tap('#lbBack');   // v3.68: the recipe's page is still open under the editor
    ok('…and the recipe moves to that course', (await inCourse('dessert')).includes('Pad Thai') && !(await inCourse('main')).includes('Pad Thai'), '');

    /* ── F. kept out of appearance slots ───────────────────────────────── */
    /* SUPERSEDED by v2.19: the app's module lives in js/app.js now (the module split, byte for byte) — read from there. */
    const src = fs.readFileSync(path.join(__dirname,'..','..','js','app.js'),'utf8');
    const boot = (src.match(/const APP_EXCLUDE_BOOT = (\/.*\/);/)||[])[1]||'', main = (src.match(/const APP_EXCLUDE = (\/.*\/);/)||[])[1]||'';
    ok('ml_recopen and ml_recsort are in BOTH exclusion lists', ['ml_recopen','ml_recsort'].every(k=>new RegExp(boot.slice(1,-1)).test(k) && new RegExp(main.slice(1,-1)).test(k)),
       JSON.stringify({boot:boot.slice(-60), main:main.slice(-60)}));
  }catch(e){ ok('the suite ran to the end', false, e.message); }

  ok('no console errors anywhere in the run', errors.length===0, errors.join(' | '));
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
