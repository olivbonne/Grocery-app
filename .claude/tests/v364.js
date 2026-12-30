/* v3.64 — O's second pass on the Plan: the meal's buttons the same size (and on Tonight), Move or copy centred, ingredients
   open when a recipe has nothing else, Add recipe as a list of ways in (social apps, website, take or choose a photo, text,
   search) with no Just a food, YouTube/Instagram/Facebook links, and ingredients to a list of your choice.

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Thursday 24 Dec 2026):
   - a recipe's meal sheet draws Method, Ingredients and Link as three boxes of one width, greyed ones too (the Link with
     no link is a box, not bare text); the same three on Tonight; "Move or copy to another day" is centred;
   - a recipe with only ingredients opens with them listed;
   - Add recipe has no Recipe | Just a food switch; it offers Instagram, TikTok, Facebook and YouTube, then a website, Take a
     photo (camera) and Choose from photos, text and a web search, in that order, with Your recipes after them;
   - tapping TikTok explains how to copy the link, opens TikTok's own address, and "Paste a copied link" reads the clipboard
     and reads the recipe from it; Instagram warns that captions are often hidden;
   - from the Plan, the review lets you pick the list: this one first and chosen; picking another adds the ticked rows to
     THAT list (its Shop page opens), leaves this list as it was, and still marks the week's meal as on the list.

   TEST-BUG NOTES CARRIED FORWARD: as v363.js (drive the real control; assert WHICH value; idempotent seed; fixed clock). */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);

const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAACAAIBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';
const seed = `(() => {
  if(localStorage.getItem("ml_me")) return;
  const days={ "2026-12-24":[{id:"a1",kind:"recipe",name:"Cheesecake",emoji:"",cat:"",rid:"r1",slot:"dinner",serves:0}],
               "2026-12-25":[{id:"a2",kind:"recipe",name:"Curry",emoji:"",cat:"",rid:"r2",slot:"dinner",serves:0}] };
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[{id:"i1",name:"milk",qty:1,cat:"fresh",sub:"",weight:"",note:"",where:"",checked:false,by:"O"}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    plan:{ days, saved:[], recipes:[
      {id:"r1",name:"Cheesecake",emoji:"",servings:8,src:"",steps:[],ing:[{name:"cream cheese",cat:"fresh",qty:1,weight:"900 g"},{name:"eggs",cat:"fresh",qty:5,weight:""}]},
      {id:"r2",name:"Curry",emoji:"",servings:4,src:"https://www.tiktok.com/@cook/video/123",pic:${JSON.stringify(JPG)},steps:["Cook."],ing:[{name:"rice",cat:"bulk",qty:1,weight:""}]} ] } }));
  localStorage.setItem("ml_cache_v102", JSON.stringify({ items:[{id:"c1",name:"paper towels",qty:1,cat:"others",sub:"",weight:"",note:"",where:"",checked:false,by:"O"}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Costco", plan:{days:{},recipes:[]} }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"},{code:"v102",name:"Costco"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
})()`;

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[], calls=[];
  const fr = fs.readFileSync(path.join(ROOT,'js','i18n.js'),'utf8');
  ok('the new words have their French', ['"A dish, a link or a recipe":','"Added {n} items to {x}":','"Add to":'].every(k=>fr.includes(k)), '');

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));   // Thursday 24 Dec 2026, midday
  try{ await ctx.grantPermissions(['clipboard-read','clipboard-write'], { origin:`http://127.0.0.1:${port}` }); }catch(e){}
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  await ctx.route('**/api/recipe', r => {
    let b = {}; try{ b = JSON.parse(r.request().postData()||'{}'); }catch(e){}
    calls.push(b);
    const send = (st, body)=>r.fulfill({ status:st, contentType:'application/json', body:JSON.stringify(body) });
    if(b.picOnly) return send(404, { error:'No picture found', code:'no_pic' });
    if(b.url==='https://vt.tiktok.com/ZSnoodle/') return send(200, { title:'Garlic noodles', servings:2, items:[{ name:'noodles', qty:1, weight:'200 g', category:'bulk' }], steps:['Boil.'] });
    return send(400, { error:'?', code:'missing' });
  });
  const page = await ctx.newPage(); await require('./_nav.js').mealPages(page); page.setDefaultTimeout(9000);
  page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text();
    if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
  page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
  await page.addInitScript(seed);
  await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1600);
  const tap = async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||600); };
  const has = sel=>page.evaluate(s=>!!document.querySelector(s), sel);
  const closeSheet = async id=>{ await page.evaluate(i=>{ const b=document.querySelector(i); if(b) b.click(); }, id); await page.waitForTimeout(500); };
  const cache = code=>page.evaluate(c=>JSON.parse(localStorage.getItem('ml_cache_'+c)||'null'), code);

  try{
    await tap('#planNav, #pvRecipes'); await require('./_recipe-form.js').week(page);

    /* ── A. the meal's three buttons ───────────────────────────────────── */
    await tap('.pchip[data-pchip="2026-12-24|a1"]', 900);
    const a1 = await page.evaluate(()=>{ const s=document.querySelector('#ppSheet'); const kids=[...s.querySelectorAll('.rptabs > *')];
      const foot=[...s.querySelectorAll('.rpfoot > button')].map(b=>{ const r=b.getBoundingClientRect(); return { t:b.textContent.trim(), h:Math.round(r.height), y:Math.round(r.top), over:b.scrollWidth>b.clientWidth+1 }; });
      return { n:kids.length, w:kids.map(k=>Math.round(k.getBoundingClientRect().width)), h:kids.map(k=>Math.round(k.getBoundingClientRect().height)),
        bord:kids.map(k=>getComputedStyle(k).borderTopWidth), linkTag:kids[2] && kids[2].tagName, linkOp:kids[2] && +getComputedStyle(kids[2]).opacity,
        ing:s.querySelectorAll('.pping').length, ingOn:(s.querySelector('#ppIng')||{}).getAttribute && s.querySelector('#ppIng').getAttribute('aria-selected'), foot }; });
    ok('Method, Ingredients and Link are three boxes of the same size', a1.n===3 && Math.max(...a1.w)-Math.min(...a1.w)<=2 && Math.max(...a1.h)-Math.min(...a1.h)<=2 && a1.bord.every(b=>parseFloat(b)>0), JSON.stringify(a1));
    ok('…the Link with no link is a greyed box, not a link', a1.linkTag!=='A' && a1.linkOp<0.6, JSON.stringify(a1));
    ok('a recipe with only ingredients opens with them listed', a1.ing===2 && a1.ingOn==='true', JSON.stringify(a1));
    /* SUPERSEDED by v3.71 (O's ask, one recipe view everywhere): Move or copy sits between Edit and Add to list at the bottom of the page. */
    ok('Edit, Move or copy and Add to list are one row of buttons, words whole', a1.foot.map(b=>b.t).join()==='Saved,Add to list,Thu · Dinner'   /* SUPERSEDED by v3.86 (O's picks): Save, Add to list and Plan, on every recipe */ && a1.foot.every(b=>b.y===a1.foot[0].y && b.h===a1.foot[0].h && b.h>=44 && !b.over), JSON.stringify(a1.foot));
    await closeSheet('#ppBg');
    /* SUPERSEDED by v3.88 (O's picks, the week as a simple list): there is no Tonight box with a second set of the three; the meal's own page, checked above, is the one place. */
    ok('the week has no second set of the three', !(await page.evaluate(()=>!!document.querySelector('.ptonight, .ptbtns'))), '');

    /* ── D. Add recipe ─────────────────────────────────────────────────── */
    await tap('.pdmore[data-pd="2026-12-26"]', 800);
    await require('./_recipe-form.js').add(page);
    const d1 = await page.evaluate(()=>{ const s=document.querySelector('#paSheet'); if(!s) return null;
      const y=e=>e ? Math.round(e.getBoundingClientRect().top) : null;
      return { kind:!!s.querySelector('.pakind, #pmFood, #pmRecipe'),
        ways:[...s.querySelectorAll('[data-pimp]')].map(b=>b.dataset.pimp), cam:(s.querySelector('#paCamera')||{getAttribute:()=>null}).getAttribute('capture') }; });
    ok('Add recipe has no Recipe | Just a food switch', d1 && !d1.kind, JSON.stringify(d1));
    /* SUPERSEDED by v3.65 (one From a photo) and v3.66 (O's ask): Instagram, TikTok, Facebook and YouTube are one tile, first in the
       same list. v366.js drives it. */
    /* SUPERSEDED by v4.03 (O's pick, one page): Type, Talk and Photo. The sites are filters under Type's box (v403b.js). */
    ok('…it offers Type, Talk and Photo', d1 && JSON.stringify(d1.ways)==='["type","talk","photo"]', JSON.stringify(d1 && d1.ways));
    ok('…the photo opens the phone\'s own menu (no camera-only input)', d1 && d1.cam===null, JSON.stringify(d1));
    /* SUPERSEDED by v3.66 (O's ask): "Paste a copied link" is gone and the link box stays. Still protected: a pasted sentence with a
       link in it, or a bare link, is read in. */
    await tap('[data-pimp="type"]');
    await page.fill('#webQ', 'https://vt.tiktok.com/ZSnoodle/'); await tap('#webGo', 1400);
    const d3 = await page.evaluate(()=>({ name:(document.getElementById('paName')||{}).value }));
    ok('a TikTok link put in the box is read', calls.some(c=>c.url==='https://vt.tiktok.com/ZSnoodle/') && d3.name==='Garlic noodles', JSON.stringify({ d3, calls:calls.map(c=>c.url) }));
    await closeSheet('#paBg'); await require('./_recipe-form.js').week(page); /* v4.03: closing what was read leaves the page it was typed on */ 

    /* ── E. a list of your choice ──────────────────────────────────────── */
    /* the week's "Add N new items to the list" — the shortcut O named — and a meal's own Add to shopping list both lead here */
    await tap('.pchip[data-pchip="2026-12-24|a1"]', 900);
    await tap('#ppList', 900);
    /* SUPERSEDED by v4.11 ("Add to list asks which"): asked first, on a sheet of its own */ ok('a meal\'s Add to shopping list offers the lists too', (await page.locator('#laSheet [data-lapick]').count())===2, '');
    await closeSheet('#laBg'); await require('./_recipe-form.js').closeSheets(page); await page.evaluate(()=>{ const b=document.querySelector('.rpage .rpback, .rpage .rwback'); if(b) b.click(); }); await page.waitForTimeout(400);
    await require('./_recipe-form.js').weekWay(page, 'list'); /* SUPERSEDED by v3.94: in the round + on Week */
    const e1 = await page.evaluate(()=>[...document.querySelectorAll('#laSheet [data-lapick]')].map(b=>b.textContent.trim()));
    ok('from the Plan, your lists are offered first, the last used on top', /^Groceries/.test(e1[0]) && /^Costco/.test(e1[1]) && e1.length===2, JSON.stringify(e1));
    await tap('[data-lapick="v102"]', 900);
    await tap('#smartConfirm', 1500);
    const g = await cache('v101'), c = await cache('v102');
    const where = await page.evaluate(()=>({ list:new URLSearchParams(location.search).get('list'), shop:!!document.querySelector('#mainInput, .addbar, [data-add-photo]') }));
    ok('picking Costco adds the week\'s ingredients to Costco', c && ['cream cheese','eggs','rice'].every(n=>c.items.some(i=>i.name.toLowerCase()===n)) && c.items.some(i=>i.name==='paper towels'), JSON.stringify(c && c.items.map(i=>i.name)));
    ok('…and leaves Groceries as it was', g && g.items.length===1 && g.items[0].name==='milk', JSON.stringify(g && g.items.map(i=>i.name)));
    ok('…opening Costco\'s Shop page', where.list==='v102', JSON.stringify(where));
    const sent = g && g.plan && g.plan.sent && g.plan.sent['2026-12-21'];
    ok('…while the plan still marks the meal as on a list', !!(sent && sent['cream cheese']), JSON.stringify(g && g.plan && g.plan.sent));

    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,300)); }
  if(out){ try{ await page.screenshot({ path:out }); }catch(e){} }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
