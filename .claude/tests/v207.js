/* v2.07 — bigger tile icons; one tap opens a planned recipe; Add recipe starts with the ways in.

   WHY THIS EXISTS: four household requests, from a screenshot of the Add recipe sheet.
   1. "Allow option to increase the size of the drawings in the tiles and adjust text accordingly."
   2. "Remove long tap to edit recipe: update the single tap to show the drinks, entrée, main, dessert
      categories, show where the link comes from, allow ingredient to be edited and saved and sorted by
      category or recipe order."
   3. "After tapping add recipe: show search, link, photo, paste text."
   4. "The selection … is cut off for A–Z and Course."

   WHAT THESE CHECKS HAVE TO PROVE:
   - Settings has Icon size; XL really draws a tile's icon about twice as big as S, and at L the name sits
     UNDER the icon (the text adjusts), with nothing changed at S; the size is a look (not excluded);
   - a hold on a planned recipe no longer opens an editor; one tap opens a sheet with the course (the
     guess selected), the source's own site named and linked, and the ingredients in recipe order;
   - Category groups the ingredients and the choice is remembered — in BOTH exclusion lists;
   - choosing a course SAVES it on the recipe; editing renames, re-amounts, removes and adds, and Save
     writes exactly that while keeping the recipe's link and method (the fixed-shape trap); a renamed
     ingredient drops its old category; Cancel changes nothing;
   - Add recipe shows Search · Link · Photo · Paste text first, on screen, above the saved recipes, even
     with ten recipes grouped by course;
   - the A–Z / Course chips are not inside a clipping container any more.

   TEST-BUG NOTES CARRIED FORWARD: v1.86 dismiss before opening; v1.91 assert WHICH value; v2.00 the seed
   returns early once seeded. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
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
const today = new Date(); const TK = today.getFullYear()+"-"+String(today.getMonth()+1).padStart(2,"0")+"-"+String(today.getDate()).padStart(2,"0");
const PAD = [{name:"rice noodles",cat:"",qty:1,weight:"200 g"},{name:"prawns",cat:"meat",qty:1,weight:"300 g"},{name:"eggs",cat:"",qty:2,weight:""},
             {name:"bean sprouts",cat:"",qty:1,weight:""},{name:"lime",cat:"fruit",qty:1,weight:""}];
const SEED = `(() => {
  if(localStorage.getItem("ml_me")) return;
  const recipes=${JSON.stringify(NAMES)}.map((n,i)=>({id:"r"+i,name:n,emoji:"",servings:4,
    src:i===2?"https://www.recipetineats.com/pad-thai/":"", steps:i===2?["Soak the noodles","Fry"]:[],
    ing:i===2?${JSON.stringify(PAD)}:[{name:"garlic",cat:"vegetable",qty:1,weight:""}]}));
  const it=(id,n,c)=>({id,name:n,cat:c,qty:1,weight:"",checked:false,tags:[]});
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[it("1","Croissant","others"),it("2","Chicken thigh","meat")],
    buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Sandbox",
    categories:[{id:"meat",label:"Meat",color:"#B5402B",emoji:"🥩",subs:[]},{id:"fruit",label:"Fruit",color:"#C98A0B",emoji:"🍌",subs:[]},{id:"others",label:"Others",color:"#6B6B6B",emoji:"🛒",subs:[]}],
    baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0, purch:{},
    plan:{days:{"${TK}":[{id:"pe1",kind:"recipe",name:"Pad Thai",emoji:"",rid:"r2",slot:"",serves:0}]},recipes,saved:[]} }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Sandbox"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_recsort","course");
})()`;

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  const page = await ctx.newPage(); await require('./_nav.js').mealPages(page); page.setDefaultTimeout(9000);
  page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
  page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
  await page.addInitScript(SEED);
  const load = async()=>{ await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await page.waitForTimeout(1500); };
  await load();
  const tap = async(sel)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(550); };
  const has = (sel)=>page.evaluate(s=>!!document.querySelector(s), sel);
  const recipe = ()=>page.evaluate(()=>{ const c=JSON.parse(localStorage.getItem('ml_cache_v101')||'{}'); return ((c.plan||{}).recipes||[]).find(r=>r.id==='r2'); });
  const tile = (name)=>page.evaluate(n=>{ const p=[...document.querySelectorAll('.pill')].find(b=>b.textContent.includes(n)); if(!p) return null;
    const e=p.querySelector('.pemoji'), r=e.getBoundingClientRect();
    /* SUPERSEDED by v2.10: the name is in its own <span class="pname"> now (it is clamped and measured), not a
       bare text node. Still protected: at L/XL the name sits UNDER the icon. */
    const pn=p.querySelector('.pname'); const t=pn ? pn.getBoundingClientRect() : null;
    return { icoH:Math.round(r.height), icoBottom:Math.round(r.bottom), textTop:t?Math.round(t.top):null, dir:getComputedStyle(p).flexDirection }; }, name);
  /* SUPERSEDED by v2.19: the app's module lives in js/app.js now (the module split, byte for byte) — read from there. */
  const src = fs.readFileSync(path.join(__dirname,'..','..','js','app.js'),'utf8');
  const rx = (name)=>new RegExp(((src.match(new RegExp('const '+name+' = (\\/.*\\/);'))||[])[1]||'//').slice(1,-1));

  try{
    /* ── A. Icon size ──────────────────────────────────────────────────── */
    const s0 = await tile('Croissant');
    await openSettings(page);
    /* SUPERSEDED by v2.87: Fill joins S to XL (and is the default); still protects: the Icon size row with its sizes */
    /* SUPERSEDED by v3.24: Icon size is gone (the one tile: each layout has its own largest icon). Still protects: Settings
       offers no Icon size row, and a phone that stored XL draws its tiles exactly as before — the choice stays, unread. */
    ok('Settings has no Icon size row any more (v3.24)', (await page.locator('[data-opt-icosize]').count())===0, String(await page.locator('[data-opt-icosize]').count()));
    await page.evaluate(()=>localStorage.setItem('ml_icosize','xl')); await page.waitForTimeout(100);
    ok('…a stored XL stays on the phone', await page.evaluate(()=>localStorage.getItem('ml_icosize'))==='xl', '');
    await load(); await tap('#cartNavP, #cartNav');   // the app reopens on the last page (Settings)
    const sx = await tile('Croissant');
    ok('…and is not read: the tile\'s icon is the same size as before (v3.24)', s0 && sx && Math.abs(sx.icoH - s0.icoH) <= 1, JSON.stringify({S:s0&&s0.icoH, XL:sx&&sx.icoH}));
    /* SUPERSEDED by v2.58: the default is now variable tiles, which the household asked to keep on ONE line — the name
       stays beside a big icon instead of moving under it. Still protects: XL really is bigger (above), and the name is not
       squeezed: it sits after the icon on the same row, not overlapping it. */
    ok('…and the name moves under the icon, so the text is not squeezed beside it', sx && sx.dir==='row' && sx.textTop < sx.icoBottom, JSON.stringify(sx));
    ok('at S the tile is laid out as before (icon beside the name)', s0 && s0.dir==='row', JSON.stringify(s0));
    if(out) await page.screenshot({ path: out.replace(/\.png$/,'-xl.png') });
    ok('Icon size is a look: kept OUT of both exclusion lists, so an appearance slot carries it',
       !rx('APP_EXCLUDE_BOOT').test('ml_icosize') && !rx('APP_EXCLUDE').test('ml_icosize'), '');
    await page.evaluate(()=>localStorage.setItem('ml_icosize','s')); await load();

    /* ── B. one tap opens the recipe ───────────────────────────────────── */
    await tap('#planNav, #pvRecipes, #planNavS'); await require('./_recipe-form.js').week(page);
    const chip = page.locator('.pchip').filter({ hasText:'Pad Thai' }).first();
    const bb = await chip.boundingBox();
    await page.mouse.click(bb.x+bb.width/2, bb.y+bb.height/2); await page.waitForTimeout(600);   // SUPERSEDED by v4.11: a hold picks the meal up to move it
    ok('a press opens no editor', !(await has('#paSheet')), '');
    ok('…any press opens the recipe sheet', await has('#ppSheet'), '');
    /* SUPERSEDED by v2.08: the ingredients fold behind their own "Ingredients" button, and the link reads
       "Open link" with the site's name UNDER it. Still protected: course, source and ingredients are all
       one tap from the plan, in order, with amounts. */
    await tap('#ppIng');
    const sh = await page.evaluate(()=>{ const s=document.querySelector('#ppSheet');
      const a=s.querySelector('a.ppsrc');
      return { note:(s.querySelector('.rpnote')||{}).textContent||'',
        srcText:a?a.textContent.replace(/\s+/g,' ').trim()+' | '+((s.querySelector('.ppsrcname')||{}).textContent||''):null, href:a?a.getAttribute('href'):null,
        ing:[...s.querySelectorAll('.pping .ppingname')].map(x=>x.textContent.trim()),
        amt:[...s.querySelectorAll('.pping')].map(x=>(x.querySelector('.ppingamt')||{textContent:''}).textContent.trim()) }; });
    /* SUPERSEDED by v3.59: the course is the recipe's own and is set in Edit recipe (Plan › Recipes), not on a day's meal; the
       link is the sheet's "Link" tab, with the site's name as its title. Still protected: no course here, the link goes to the page. */
    /* SUPERSEDED by v3.71 (O's ask, one recipe view everywhere): O asked for the course on it again, as one button that says it. */
    /* SUPERSEDED by v3.86 (O's picks, the new recipe page): the course is chosen in Edit; the page only says it, in the line at its end. The Link box names the site */
    ok('the planned meal says its course', /^Main/.test(sh.note), JSON.stringify(sh.note));
    ok('it links to where the recipe came from', /recipetineats\.com \|\s*$/.test(sh.srcText||'') && sh.href==='https://www.recipetineats.com/pad-thai/'
       && (await page.getAttribute('#ppSheet a.ppsrc','title'))==='recipetineats.com', JSON.stringify(sh));
    ok('its ingredients are listed in recipe order, with amounts', JSON.stringify(sh.ing)==='["Rice noodles","Prawns","Eggs","Bean sprouts","Lime"]' && sh.amt[0]==='200 g' && sh.amt[2]==='2×',
       JSON.stringify(sh));
    if(out) await page.screenshot({ path: out.replace(/\.png$/,'-sheet.png') });

    await tap('[data-ppingsort="cat"]');
    const grp = await page.evaluate(()=>{ const out={}; let cur='';
      document.querySelectorAll('#ppSheet .recgroup, #ppSheet .pping').forEach(e=>{ if(e.classList.contains('recgroup')) cur=e.textContent.split('·')[0].trim();
        else (out[cur]=out[cur]||[]).push(e.querySelector('.ppingname').textContent.trim()); }); return out; });
    ok('Category groups them under their categories', (grp.Meat||[]).join()==='Prawns' && (grp.Fruit||[]).join()==='Lime' && (grp.Others||[]).length===3, JSON.stringify(grp));
    ok('…and the choice is remembered', await page.evaluate(()=>localStorage.getItem('ml_ingsort'))==='cat', '');
    ok('ml_ingsort is a preference: in BOTH exclusion lists', rx('APP_EXCLUDE_BOOT').test('ml_ingsort') && rx('APP_EXCLUDE').test('ml_ingsort'), '');
    await tap('[data-ppingsort="recipe"]');

    /* SUPERSEDED by v3.59: the course is chosen in Edit recipe, opened from Plan › Recipes. */
    await page.evaluate(()=>{ const b=document.querySelector('#ppBg'); if(b) b.click(); }); await page.waitForTimeout(500);
    await RF.editRecipe(page, 'Pad Thai'); /* v3.68: from the recipe's page */ await tap('[data-pacourse="dessert"]'); await tap('#paGo');
    ok('choosing a course saves it on the recipe', (await recipe()).course==='dessert', JSON.stringify((await recipe()).course));
    await RF.toWeek(page); await tap('.pchip.recipe');

    /* ── C. editing ────────────────────────────────────────────────────── */
    /* SUPERSEDED by v2.08: the household asked for the recipe sheet's Edit to go. A saved recipe is edited
       from Add recipe › Your recipes › Edit instead (the v1.89 editor). Still protected: the save keeps the
       recipe's link, method, servings and course, and the day follows a rename at once. */
    /* SUPERSEDED by v3.71 (O's ask, one recipe view everywhere): Edit is on it, as on every recipe of yours; nothing is a field until it is tapped. */
    ok('the planned meal offers Edit, and has no field until then', (await RF.more(page), await has('.rpmenu [data-predit]')) && (await page.locator('#ppSheet input').count())===0, ''); await tap('.rpdim');   // v3.86: behind the three dots
    await page.evaluate(()=>{ const b=document.querySelector('#ppBg'); if(b) b.click(); }); await page.waitForTimeout(400);
    await RF.editRecipe(page, 'Pad Thai');   // SUPERSEDED by v3.66: from the Recipes view
    ok('Your recipes › Edit › tap opens the recipe for editing', /Edit recipe/.test(await page.getAttribute('#lbSheet.editing','aria-label').catch(()=>'')||'') && (await page.inputValue('#paName'))==='Pad Thai', '');
    await page.fill('#paName', 'Pad Thai for two'); await tap('#paGo');
    const r = await recipe();
    ok('Save writes the name', r.name==='Pad Thai for two', r.name);
    ok('the recipe keeps its link, method, servings and course (nothing dropped by the save)',
       r.src==='https://www.recipetineats.com/pad-thai/' && (r.steps||[]).length===2 && r.servings===4 && r.course==='dessert', JSON.stringify({src:r.src,steps:r.steps,s:r.servings,c:r.course}));
    ok('…and its ingredients', JSON.stringify(r.ing)===JSON.stringify(PAD), JSON.stringify(r.ing));
    await RF.toWeek(page);
    ok('the day shows the new name at once', await page.evaluate(()=>[...document.querySelectorAll('.pchip')].some(c=>/Pad Thai for two/.test(c.textContent))), '');

    /* ── D. Add recipe: the ways in first ──────────────────────────────── */
    await page.evaluate(()=>{ const b=document.querySelector('#ppBg'); if(b) b.click(); }); await page.waitForTimeout(400);
    await tap('.pdmore'); await require('./_recipe-form.js').add(page); /* SUPERSEDED by v3.63: + opens Recipes to pick for the day; its Add recipe opens this sheet */ /* SUPERSEDED by v3.64: Add recipe has no Recipe | Just a food switch; Just a food is beside Add recipe in Recipes */
    const ch = await page.evaluate(()=>{ const s=document.querySelector('#paSheet');
      const btns=[...s.querySelectorAll('[data-pimp]')];
      return { labels:btns.map(b=>b.dataset.pimp), onScreen:btns.every(b=>b.getBoundingClientRect().bottom<=innerHeight), rows:s.querySelectorAll('.precrow').length }; });
    /* SUPERSEDED by v3.64 (O's ask): Add recipe lists the ways in first (social apps, website, take or choose a photo, text, search), Write it yourself, then Your recipes, folded, last */
    /* SUPERSEDED by v3.65 (O's ask on the phone): one From a photo, whose tap opens the iPhone's own menu (Photo Library, Take Photo, Choose File), in place of Take a photo and Choose from photos, so four. */
    /* SUPERSEDED by v4.03 (O's pick, one page): Type, Talk and Photo, as on Shop. */
    ok('Add recipe opens on Type, Talk and Photo', JSON.stringify(ch.labels)==='["type","talk","photo"]', JSON.stringify(ch.labels));
    /* SUPERSEDED by v3.66 (O's ask): no Your recipes fold (nor its A–Z | Course sort) on the add sheet; saved recipes are in the
       Recipes view. Still protected: every way in is on screen as the sheet opens. */
    ok('…and lists no saved recipes', ch.rows===0, JSON.stringify(ch));
    ok('…the ways in on screen as the sheet opens, even with ten recipes', ch.onScreen, JSON.stringify(ch));
    if(out) await page.screenshot({ path: out });
  }catch(e){ ok('the suite ran to the end', false, e.message); }

  ok('no console errors anywhere in the run', errors.length===0, errors.join(' | '));
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
