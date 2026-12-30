/* v3.63 — the Recipes view first: Add recipe at the top, a day's + picks from it, the meal sheet's tabs always there, and
   pictures for recipes saved without one.

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Thursday 24 Dec 2026):
   - in Recipes, "+ Add recipe" is the first control, above the search and the saved recipes;
   - a day's + opens Recipes picking for that day: "Adding to Friday", Add recipe and Just a food at the top, an Add on every
     row; a tap on a recipe plans it on THAT day (not today) and goes back to the week; Cancel and the Week tab leave without adding;
   - from there, Add recipe opens the add sheet on that day with Search · Link · Photo · Paste text and Write it yourself,
     and Just a food opens the food form on that day;
   - "+ Dinner" picks the same way;
   - a recipe's meal sheet always shows Method, Ingredients and Link: one it lacks is disabled and greyed, never a link;
   - a recipe with a link and no picture gets one: the app asks /api/recipe with picOnly for that link only, saves the
     thumbnail on the recipe (in place, order kept), and shows it; it asks once per visit, not on every redraw.

   TEST-BUG NOTES CARRIED FORWARD: as v362.js (drive the real control; assert WHICH value; idempotent seed; fixed clock). */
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
  const days={ "2026-12-24":[{id:"a1",kind:"recipe",name:"Curry",emoji:"",cat:"",rid:"r1",slot:"dinner",serves:0},
                             {id:"a2",kind:"recipe",name:"Toast",emoji:"",cat:"",rid:"r3",slot:"lunch",serves:0}] };
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    plan:{ days, saved:[], recipes:[
      {id:"r1",name:"Curry",emoji:"",servings:4,src:"https://www.tiktok.com/@cook/video/123",pic:${JSON.stringify(JPG)},steps:["Cook."],ing:[{name:"rice",cat:"",qty:1,weight:""}]},
      {id:"r2",name:"Sourdough loaf",emoji:"",servings:4,src:"https://bread.example.com/loaf",steps:["Mix.","Bake."],ing:[{name:"flour",cat:"",qty:1,weight:"500 g"}]},
      {id:"r3",name:"Toast",emoji:"",servings:1,src:"",steps:[],ing:[{name:"bread",cat:"",qty:1,weight:""}]} ] } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
})()`;

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[], calls=[];
  const fr = fs.readFileSync(path.join(ROOT,'js','i18n.js'),'utf8');
  ok('the new words have their French', ['"Adding to {d}":','"No method yet":','"No link saved":'].every(k=>fr.includes(k)), '');

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));   // Thursday 24 Dec 2026, midday
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  let PNG = '';
  await ctx.route('**/api/recipe', r => {
    let b = {}; try{ b = JSON.parse(r.request().postData()||'{}'); }catch(e){}
    calls.push(b);
    const send = (st, body)=>r.fulfill({ status:st, contentType:'application/json', body:JSON.stringify(body) });
    if(b.picOnly && b.url==='https://bread.example.com/loaf') return send(200, { pic:PNG });
    if(b.picOnly) return send(404, { error:'No picture found', code:'no_pic' });
    return send(400, { error:'?', code:'missing' });
  });
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text();
    if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
  page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
  await page.addInitScript(seed);
  await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1600);
  const tap = async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||600); };
  const has = sel=>page.evaluate(s=>!!document.querySelector(s), sel);
  const closeSheet = async id=>{ await page.evaluate(i=>{ const b=document.querySelector(i); if(b) b.click(); }, id); await page.waitForTimeout(500); };
  const plan = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan);
  const view = ()=>page.evaluate(()=>({ recipes:(document.getElementById('pvRecipes')||{getAttribute:()=>null}).getAttribute('aria-selected')==='true',
    week:!!document.querySelector('.planday'), forD:((document.querySelector('.prfor span')||{}).textContent||'').trim() }));

  try{
    PNG = await page.evaluate(()=>{ const c=document.createElement('canvas'); c.width=300; c.height=400; const x=c.getContext('2d');
      x.fillStyle='#E2502C'; x.fillRect(0,0,300,400); return c.toDataURL('image/png'); });
    await tap('#planNav, #pvRecipes'); await require('./_recipe-form.js').week(page);

    /* ── A. Add recipe at the top of Recipes ───────────────────────────── */
    await tap('#pvRecipes', 1200);
    const a1 = await page.evaluate(()=>{ const v=document.querySelector('.prview'); if(!v) return null;
      const y=sel=>{ const e=v.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().top) : null; };
      const first=v.querySelector('button, input');
      return { first:first && first.id, label:(document.querySelector('#planAddFab')||{getAttribute:()=>''}).getAttribute('aria-label'), add:y('#prNew'), search:y('#prSearch'), row:y('#prList .rwc'),
        food:!!v.querySelector('#prFood'), forLine:!!v.querySelector('.prfor') }; });
    ok('in Recipes, the search is at the top, above the saved recipes, and the round + is Add recipe', a1 && a1.first==='prSearch' && a1.label==='Add recipe' && a1.add===null /* SUPERSEDED by v3.94 (O's ask): the round + adds a recipe, in place of the button beside Search */ && a1.search < a1.row /* SUPERSEDED by v3.68: Add recipe is at the top beside the search, on one row */, JSON.stringify(a1));
    ok('…and browsing on its own shows no day line and no Just a food', a1 && !a1.food && !a1.forLine, JSON.stringify(a1));

    /* ── G. a recipe with a link and no picture gets one ───────────────── */
    await page.waitForTimeout(1200);
    const g1 = calls.filter(c=>c.picOnly);
    ok('the app asks for the picture of the recipe saved with a link and none, and the larger one of the recipe that has only its small one', g1.length===2 && g1.some(c=>c.url==='https://bread.example.com/loaf') && g1.some(c=>c.url==='https://www.tiktok.com/@cook/video/123') /* SUPERSEDED by v3.68: a card needs a larger picture than the 120-point one, so a recipe with only that asks once too */, JSON.stringify(g1));
    const r2 = (await plan()).recipes;
    const loaf = r2.find(r=>r.id==='r2');
    ok('…saves the thumbnail on the recipe, in place (the list keeps its order)', loaf && /^data:image\/jpeg;base64,/.test(loaf.pic||'') && r2.map(r=>r.id).join()==='r1,r2,r3', JSON.stringify(r2.map(r=>[r.id, String(r.pic||'').slice(0,23)])));
    ok('…and shows it in Recipes', await page.evaluate(()=>[...document.querySelectorAll('#prList .rwc')].some(r=>/Sourdough loaf/.test(r.textContent) && r.querySelector('img[src^="data:image/jpeg;base64,"]'))), '');
    await tap('#pvWeek'); await tap('#pvRecipes', 1200);
    ok('…asking once per visit, not on every redraw', calls.filter(c=>c.picOnly).length===2, JSON.stringify(calls.filter(c=>c.picOnly)));
    await tap('#pvWeek');

    /* ── B. a day's + picks from Recipes ───────────────────────────────── */
    await tap('.pdmore[data-pd="2026-12-25"]', 900);
    const b1 = await view();
    const b2 = await page.evaluate(()=>({ add:/* SUPERSEDED by v4.11 (O, "Recipes as one page"): the ideas are on the same page, under your own; only your own are read here */ [...document.querySelectorAll('#prList .rwpin.add')].filter(e=>!e.closest('#libList, .rwslide')).map(b=>/^Add .+ to Friday$/.test(b.getAttribute('aria-label')) ? 'Add' : b.getAttribute('aria-label')), food:!!document.querySelector('#prFood'), first:(document.querySelector('.prview button')||{}).id }));
    ok('a day\'s + opens Recipes, picking for that day', b1.recipes && !b1.week && b1.forD==='Adding to Friday', JSON.stringify(b1));
    ok('…with Add recipe and Just a food at the top, and Add on every recipe', b2.food && b2.add.length===3 && b2.add.every(x=>x==='Add'), JSON.stringify(b2));
    await page.locator('#prList .rwopen', { hasText:'Curry' }).first().click(); await page.waitForTimeout(800);
    const p1 = await plan();
    ok('a tap on a recipe plans it on that day, not today', (p1.days['2026-12-25']||[]).some(e=>e.rid==='r1') && (p1.days['2026-12-24']||[]).filter(e=>e.rid==='r1').length===1, JSON.stringify(p1.days));
    const b3 = await view();
    ok('…and goes back to the week, where it shows', b3.week && !b3.recipes && await has('.pchip[data-pchip^="2026-12-25|"]'), JSON.stringify(b3));

    await tap('.pdmore[data-pd="2026-12-26"]', 900);
    await tap('#prForCancel');
    ok('Cancel goes back to the week and adds nothing', (await view()).week && !((await plan()).days['2026-12-26']||[]).length, '');
    await tap('.pdmore[data-pd="2026-12-26"]', 900);
    await tap('#pvWeek');
    await tap('#pvRecipes', 900);
    ok('leaving by the Week tab ends the pick: Recipes opens on its own again', (await view()).forD==='' && !(await has('#prFood')), JSON.stringify(await view()));
    await tap('#pvWeek');

    /* ── C. Add recipe and Just a food from a pick ─────────────────────── */
    await tap('.pdmore[data-pd="2026-12-26"]', 900);
    await require('./_recipe-form.js').add(page);
    const c1 = await page.evaluate(()=>{ const s=document.querySelector('#paSheet'); return s ? { head:((s.querySelector('.disp')||{}).textContent||'').trim(),
      imports:[...s.querySelectorAll('[data-pimp]')].map(b=>b.dataset.pimp), write:!!s.querySelector('#paWrite') } : null; });
    ok('Add recipe opens the add sheet on that day', c1 && /Saturday/.test(c1.head), JSON.stringify(c1));
    /* SUPERSEDED by v3.65 (O's ask on the phone): one From a photo, whose tap opens the iPhone's own menu (Photo Library, Take Photo, Choose File), in place of Take a photo and Choose from photos, so four. */
    /* SUPERSEDED by v3.66 (O's ask): social media is a tile too, and Write it yourself is gone */
    /* SUPERSEDED by v4.03 (O's pick, one page): Type, Talk and Photo, so three. */
    ok('…with Type, Talk and Photo', c1 && JSON.stringify(c1.imports)==='["type","talk","photo"]' && !c1.write, JSON.stringify(c1));
    await closeSheet('#paBg');
    ok('…and closing it leaves the week on screen', (await view()).week, '');
    await tap('.pdmore[data-pd="2026-12-27"]', 900);
    await tap('#prFood', 900);
    const c2 = await page.evaluate(()=>({ head:((document.querySelector('#paSheet .disp')||{}).textContent||'').trim(), ph:(document.getElementById('paName')||{}).placeholder }));
    ok('Just a food opens the food form on that day', /Sunday/.test(c2.head||'') && c2.ph==='What are you eating?', JSON.stringify(c2));
    await closeSheet('#paBg');

    /* ── D. "+ Dinner" picks the same way ──────────────────────────────── */
    if(await has('.pghost[data-pdg="2026-12-28"]')){ await tap('.pghost[data-pdg="2026-12-28"]', 900); }
    else { await tap('.pghost', 900); }
    ok('"+ Dinner" opens Recipes picking for its day', (await view()).recipes && /^Adding to /.test((await view()).forD), JSON.stringify(await view()));
    await tap('#prForCancel');

    /* ── F. the meal sheet's tabs are always there ─────────────────────── */
    await tap('.pchip[data-pchip="2026-12-24|a2"]', 900);
    const f1 = await page.evaluate(()=>{ const s=document.querySelector('#ppSheet'); if(!s) return null; const m=s.querySelector('#ppMethod'), l=s.querySelector('.ppsrc');
      return { m:m && { dis:m.disabled, op:getComputedStyle(m).opacity, t:m.textContent.trim() }, i:(s.querySelector('#ppIng')||{}).disabled,
        l:l && { tag:l.tagName, href:l.getAttribute('href'), op:getComputedStyle(l).opacity, t:l.textContent.trim() }, steps:s.querySelectorAll('.ppsteps li').length }; });
    ok('a recipe with no method and no link still shows Method and Link, greyed out', f1 && f1.m && f1.m.dis && +f1.m.op < 0.6 && f1.l && f1.l.tag!=='A' && !f1.l.href && +f1.l.op < 0.6 && f1.l.t==='Link', JSON.stringify(f1));
    ok('…and Method does nothing (no steps open)', f1 && f1.steps===0 && f1.i===false, JSON.stringify(f1));
    await closeSheet('#ppBg');
    await tap('.pchip[data-pchip="2026-12-24|a1"]', 900);
    const f2 = await page.evaluate(()=>{ const s=document.querySelector('#ppSheet'); const m=s && s.querySelector('#ppMethod'), l=s && s.querySelector('a.ppsrc');
      return { m:m && !m.disabled && m.textContent.trim(), href:l && l.getAttribute('href'), pic:!!(s && s.querySelector('.rphero img')) }; });
    ok('a recipe with both shows them working, Link beside its picture', f2.m==='1 stepMethod' && /* v3.71: the recipe page's boxes */ f2.href==='https://www.tiktok.com/@cook/video/123' && f2.pic, JSON.stringify(f2));
    await closeSheet('#ppBg');

    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,300)); }
  if(out){ try{ await page.screenshot({ path:out }); }catch(e){} }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
