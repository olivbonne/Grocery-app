/* v2.03 — Add recipe is two steps: choose, then the recipe. No keyboard until a box is tapped.

   WHY THIS EXISTS: the household's screenshots showed the Add recipe sheet opening with the keyboard
   already up over it (the name field took focus on open), under a screen of eleven things: four
   start buttons, a search, nine saved-recipe chips each with its own ×, four meal slots, a name,
   servings, an ingredient box and the commit. The fix is a claim about what is on screen at each
   moment, so each check reads what is actually there.

   WHAT THESE CHECKS HAVE TO PROVE:
   - opening the sheet focuses nothing — no keyboard;
   - the first step is a choice: saved recipes as rows (six, then "Show all"), the new-recipe starts,
     and nothing from the form (no name box, no meal slots, no commit);
   - the choice step has no commit-coloured button; the form has exactly one;
   - deleting is behind "Edit", not a × on every recipe;
   - picking a recipe lands on the form, filled, still with no focused field;
   - Back returns to the choice without losing what was typed; "Write it yourself" opens an empty form;
   - a search replaces the recipe list rather than stacking under it, and has its own way back;
   - adding still puts the recipe on the day;
   - Add food is untouched: its name box still takes focus, because typing is all it asks for.

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.77: each page's nav carries its own ids.  v1.86: dismiss before opening the next thing.
   - v1.91: assert WHICH value appeared.  v2.00: the seed returns early once seeded. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');   // v3.66: how a recipe is written or opened now
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const NAMES=["Chicken in soya sauce with choysum","quesadillas","Pad Thai","onion soup","Vietnamese Chicken Salad",
             "Seafood Spaghetti","Traditional Basque Burnt Cheesecake","mushrooms pizza","40 cloves garlic chicken"];
const SEED = `(() => {
  if(localStorage.getItem("ml_me")) return;
  const recipes=${JSON.stringify(NAMES)}.map((n,i)=>({id:"r"+i,name:n,emoji:"",servings:4,src:i===2?"https://example.com/pad-thai":"",steps:[],
    ing:[{name:"garlic",cat:"vegetable",qty:1,weight:""},{name:"chicken",cat:"meat",qty:1,weight:"1 kg"}]}));
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"],
    categories:[{id:"meat",label:"Meat",color:"#B5402B",emoji:"🥩",subs:[]},{id:"vegetable",label:"Vegetable",color:"#3E7C3A",emoji:"🥦",subs:[]}],
    name:"Sandbox", baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0, purch:{}, plan:{days:{},recipes,saved:[]} }));
  localStorage.setItem("ml_collapse_v101", JSON.stringify({cats:[],ba:false,regAll:true,regOpen:[]}));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Sandbox"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]");
})()`;
const IDEAS = { source:"model", provider:"", results:[{ title:"Mushroom pizza", url:"", site:"", note:"Earthy" }] };

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  await ctx.route('**/api/recipe-search', r => r.fulfill({ status:200, contentType:'application/json', body:JSON.stringify(IDEAS) }));
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
  page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
  await page.addInitScript(SEED);
  await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1600);
  const tap = async(sel)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(550); };
  const focusedField = ()=>page.evaluate(()=>{ const a=document.activeElement; return (a && /INPUT|TEXTAREA/.test(a.tagName)) ? (a.id||a.tagName) : null; });
  const accentButtons = ()=>page.evaluate(()=>{ const s=document.querySelector('#paSheet, #lbSheet.editing'); if(!s) return null;
    return [...s.querySelectorAll('button')].filter(b=>{ const m=getComputedStyle(b).backgroundColor.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/);
      return m && Math.abs(+m[1]-226)<40 && Math.abs(+m[2]-80)<45 && Math.abs(+m[3]-44)<45; }).map(b=>b.id||b.textContent.trim().slice(0,20)); });
  const has = (sel)=>page.evaluate(s=>!!document.querySelector(s), sel);

  try{
    await tap('#planNav, #pvRecipes'); await require('./_recipe-form.js').week(page); await tap('.pdmore'); await require('./_recipe-form.js').add(page); /* SUPERSEDED by v3.63: + opens Recipes to pick for the day; its Add recipe opens this sheet */ /* SUPERSEDED by v3.64: Add recipe has no Recipe | Just a food switch; Just a food is beside Add recipe in Recipes */

    /* ── A. opening: a choice, no keyboard ─────────────────────────────── */
    ok('opening Add recipe focuses nothing, so no keyboard comes up', (await focusedField())===null, String(await focusedField()));
    /* SUPERSEDED by v3.62: the whole choice is measured as the sheet opens, with Your recipes folded (O's pick); the list is
       opened after, for the row checks. Still protected: nothing focused, and the ways in fit on one screen. */
    /* SUPERSEDED by v3.66 (O's ask): Write it yourself and the Your recipes fold are gone, so the choice ends with its last tile. */
    const fits = await page.evaluate(()=>{ const w=[...document.querySelectorAll('#paSheet [data-pimp]')].pop(); if(!w) return null;
      const r=w.getBoundingClientRect(); return { bottom:Math.round(r.bottom), vh:innerHeight }; });
    ok('the whole choice fits on one iPhone screen, down to its last way in', fits && fits.bottom<=fits.vh, JSON.stringify(fits));
    ok('the choice step has no form in it — no name box, no meal slots, no commit',
       !(await has('#paName')) && !(await has('.slotseg')) && !(await has('#paGo')), '');
    ok('…and no button in the commit colour', JSON.stringify(await accentButtons())==='[]', JSON.stringify(await accentButtons()));
    if(out) await page.screenshot({ path: out.replace(/\.png$/,'-choose.png') });

    /* ── B. a search replaces the ways in and has its own way back ────── */
    /* SUPERSEDED by v3.68 (O's photo wall): Search the web is its own screen; the sheet closes for it, and ‹ goes back to the recipes. */
    await RF.webSearch(page, 'mushroom pizza');
    ok('Search has its own screen rather than stacking under the ways in', !(await has('#paSheet')) && (await has('#webQ')), '');
    ok('…results arrive', (await RF.webCards(page)).length>0, '');
    await tap('#webBack');
    ok('Back brings the recipes back', (await has('#prList')) && !(await has('#webQ')), '');

    /* ── C. pick a recipe → the form, filled, still no keyboard ───────── */
    /* SUPERSEDED by v3.66: a saved recipe opens from the Recipes view, in the editor; a new one from an empty form. */
    await RF.editRecipe(page, 'Pad Thai');
    ok('opening a recipe shows the form with its name', (await page.inputValue('#paName'))==='Pad Thai', await page.inputValue('#paName').catch(()=>''));
    ok('…still with no field focused', (await focusedField())===null, String(await focusedField()));
    ok('…with its ingredients', (await page.locator('#lbSheet.editing [data-pining]').count())===2, String(await page.locator('#lbSheet.editing [data-pining]').count()));
    ok('the form has exactly one commit-coloured button, and it is Save', JSON.stringify(await accentButtons())==='["paGo"]', JSON.stringify(await accentButtons()));
    const from = await page.evaluate(()=>{ const s=document.querySelector('#lbSheet.editing'); return s ? s.textContent : ''; });   // v3.70: on the recipe's own page
    ok('…and says where the recipe came from', /example\.com/.test(from), '');
    if(out) await page.screenshot({ path: out.replace(/\.png$/,'-form.png') });
    await RF.toWeek(page);
    await tap('.pdmore'); await require('./_recipe-form.js').add(page);
    await RF.blankRecipe(page);
    ok('an empty form opens without raising the keyboard', (await focusedField())===null, String(await focusedField()));
    await tap('#paBack');
    /* SUPERSEDED by v4.03 (O's pick, one page): Back is the page it was typed on, with the box as it was. */
    ok('Back returns to the box', (await has('#webQ')) && !(await has('#paSheet')), '');
    await tap('#webBack'); await require('./_recipe-form.js').add(page);
    await RF.blankRecipe(page);
    await page.fill('#paName','Pad Thai for six');

    await tap('#paGo');
    const day = await page.evaluate(()=>[...document.querySelectorAll('[data-pchip]')].map(b=>b.textContent.trim()));
    ok('Add puts it on the day and closes the sheet', !(await has('#paSheet')) && day.some(t=>/Pad Thai for six/i.test(t)), JSON.stringify(day));

    /* ── D. Add food is untouched ─────────────────────────────────────── */
    await tap('.pdmore'); await tap('#prFood'); /* SUPERSEDED by v3.64: Add recipe has no Recipe | Just a food switch; Just a food is beside Add recipe in Recipes */
    ok('Add food still focuses its name box — typing is all it asks for', (await focusedField())==='paName', String(await focusedField()));
  }catch(e){ ok('the suite ran to the end', false, e.message); }

  ok('no console errors anywhere in the run', errors.length===0, errors.join(' | '));
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
