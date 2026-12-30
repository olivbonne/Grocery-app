/* v3.54 — Plan: move or copy a meal, a week sheet with no pop-ups, one tap fewer to plan, copy last week, your recipes.

   WHAT THESE CHECKS HAVE TO PROVE:
   - a day's + opens the add sheet itself (no two-button menu first), on the recipe step, naming the day; Just a food
     switches to the food form and Recipe switches back;
   - a recipe planned twice or more is a one-tap chip there: one tap plans it on that day (as dinner) and closes the sheet,
     and Undo takes it off again; a recipe planned once is not offered;
   - Move to puts the meal on the other day and takes it off this one; Copy to leaves it on both, as two separate meals
     (removing the copy leaves the original); the day it is on cannot be picked; Undo puts a move back;
   - the week sheet raises no browser dialog at all: Save asks for the name inside the sheet, Clear / Apply / Delete act at
     once, and each of those three can be undone;
   - on an empty week, "Copy last week here" copies last week's meals onto the same weekdays; it is not offered on a week
     that already has meals;
   - "Your recipes" in the week sheet lists every recipe ready to edit or delete, and a tap opens the recipe's editor.

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.60: drive the real control; the seed is only a precondition.
   - v1.86: dismiss whatever is open before opening the next thing.
   - v1.91: assert WHICH value appeared, never merely that something appeared.
   - v1.94: read the one surface being tested, never the page's text.
   - v2.00: addInitScript re-runs on every navigation, so the seed returns early once seeded. */
const RF = require('./_recipe-form.js');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);

/* This week: Bolognese on Monday, Tacos (a food) on Wednesday. Last week: Pasta bake on Monday and on Thursday, so it is
   the one recipe planned twice. */
const seed = `(() => {
  if(localStorage.getItem("ml_me")) return;
  const mon=new Date(); mon.setHours(0,0,0,0); mon.setDate(mon.getDate()-((mon.getDay()+6)%7));
  const key=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
  const at=n=>key(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate()+n));
  const recipes=[{id:"r1",name:"Bolognese",emoji:"",servings:4,src:"",steps:[],ing:[{name:"mince",cat:"",qty:1,weight:"500 g"}]},
                 {id:"r2",name:"Pasta bake",emoji:"",servings:4,src:"",steps:[],ing:[{name:"pasta",cat:"",qty:1,weight:""}]}];
  const days={};
  days[at(0)]=[{id:"e1",kind:"recipe",name:"Bolognese",emoji:"",cat:"",rid:"r1",slot:"dinner",serves:0}];
  days[at(2)]=[{id:"e2",kind:"food",name:"Tacos",emoji:"",cat:"",slot:"dinner"}];
  days[at(-7)]=[{id:"e3",kind:"recipe",name:"Pasta bake",emoji:"",cat:"",rid:"r2",slot:"dinner",serves:0}];
  days[at(-4)]=[{id:"e4",kind:"recipe",name:"Pasta bake",emoji:"",cat:"",rid:"r2",slot:"dinner",serves:0}];
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"],
    name:"Groceries", plan:{ days, recipes, saved:[{id:"pl1",name:"Old week",days:{"4":[{kind:"food",name:"Soup",emoji:"",cat:"",rid:"",slot:"dinner",serves:0}]}}] } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1}));
})()`;

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[], dialogs=[];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text();
    if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
  page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
  page.on('dialog', d=>{ dialogs.push(d.message().slice(0,80)); d.dismiss().catch(()=>{}); });
  await page.addInitScript(seed);
  await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1600);

  const tap0 = async(sel)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(600); };
  /* SUPERSEDED by v3.60: on this week the days before today fold into one line (the household's Plan redesign). Still
     protected: these checks open that line after each tap, so every day of the week is on the page as before. */
  const openPast = async()=>{ const did = await page.evaluate(()=>{ const b=document.querySelector('#pdPast[aria-expanded="false"]');
    if(b && !document.querySelector('.sheet-bg')){ b.click(); return true; } return false; }).catch(()=>false); if(did) await page.waitForTimeout(300); };
  const tap = async(...a)=>{ const r = await tap0(...a); await openPast(); return r; };
  const has = sel=>page.evaluate(s=>!!document.querySelector(s), sel);
  const dismiss = async()=>{ await page.evaluate(()=>{ for(const id of ['#ppBg','#paBg','#pwBg']){
      const b=document.querySelector(id); if(b){ b.click(); return; } } }); await page.waitForTimeout(500); };
  /* the week on screen: each day's key and the names on its chips */
  const week = ()=>page.evaluate(()=>[...document.querySelectorAll('.planday')].map(d=>({
    key:(d.querySelector('[data-pd]')||{dataset:{}}).dataset.pd,
    meals:[...d.querySelectorAll('.pchip')].map(c=>(c.querySelector('.pcname')||c).textContent.trim()) })));
  const meals = async()=>(await week()).flatMap(d=>d.meals);
  const plan = ()=>page.evaluate(()=>(JSON.parse(localStorage.getItem('ml_cache_v101')||'{}').plan)||{});

  try{
    await tap('#planNav, #pvRecipes'); await require('./_recipe-form.js').week(page); await openPast();
    let w = await week();
    ok('the seed is on screen: Bolognese on Monday, Tacos on Wednesday',
       w[0].meals.join()==='Bolognese' && w[2].meals.join()==='Tacos', JSON.stringify(w.map(d=>d.meals)));

    /* ── A. one tap fewer ──────────────────────────────────────────────── */
    await page.locator('.planday').nth(4).locator('[data-pd]').click(); await page.waitForTimeout(500); await require('./_recipe-form.js').add(page); /* SUPERSEDED by v3.63: + opens Recipes to pick for the day; its Add recipe opens this sheet */ await page.waitForTimeout(700);
    const sheet = await page.evaluate(()=>{ const s=document.querySelector('#paSheet');
      return s ? { head:(s.querySelector('.disp')||{}).textContent.trim(), kinds:[...s.querySelectorAll('.pakind button')].map(b=>b.textContent.trim()+(b.classList.contains('on')?'*':'')),
        imports:s.querySelectorAll('[data-pimp]').length, quick:[...s.querySelectorAll('[data-paquick]')].map(b=>b.textContent.trim()) } : null; });
    const friday = await page.evaluate(k=>new Date(k+'T00:00:00').toLocaleDateString(undefined,{weekday:'long'}), w[4].key);
    /* SUPERSEDED by v3.64: Add recipe has no Recipe | Just a food switch; Just a food is beside Add recipe in Recipes */
    /* SUPERSEDED by v3.65 (O's ask on the phone): one From a photo, whose tap opens the iPhone's own menu (Photo Library, Take Photo, Choose File), in place of Take a photo and Choose from photos, so four. */
    /* SUPERSEDED by v3.66 (O's ask): From social media is a tile like the others, so five. */
    /* SUPERSEDED by v4.03 (O's pick, one page): Type, Talk and Photo, so three. */
    ok('a day\'s + opens the add sheet straight away, on the recipe step', sheet && sheet.imports===3 && !(await has('#pmSheet')), JSON.stringify(sheet));
    ok('…naming the day it adds to', sheet && sheet.head.includes(friday), sheet && sheet.head);
    ok('…with no Recipe | Just a food switch (v3.64)', sheet && sheet.kinds.length===0, JSON.stringify(sheet && sheet.kinds));
    /* SUPERSEDED by v3.62: O asked for the "Plan again in one tap" chips to go; Your recipes (folded) sits right under Recipe |
       Just a food instead. Still protected: a saved recipe is planned on the day, as dinner, and can be taken off again. */
    ok('the add sheet has no "Plan again" chips (v3.62)', sheet && JSON.stringify(sheet.quick)==='[]', JSON.stringify(sheet && sheet.quick));
    await page.evaluate(()=>{ const b=document.querySelector('#paBg'); if(b) b.click(); }); await page.waitForTimeout(500);
    await page.locator('.planday').nth(4).locator('[data-pd]').click(); await page.waitForTimeout(600); await tap('#prFood');
    ok('Just a food opens the food form', (await has('#paName')) && (await has('#paGo')) && !(await has('[data-pimp]')), '');
    await page.evaluate(()=>{ const b=document.querySelector('#paBg'); if(b) b.click(); }); await page.waitForTimeout(500);
    await page.locator('.planday').nth(4).locator('[data-pd]').click(); await page.waitForTimeout(600); await require('./_recipe-form.js').add(page);
    /* SUPERSEDED by v3.65 (O's ask on the phone): one From a photo, whose tap opens the iPhone's own menu (Photo Library, Take Photo, Choose File), in place of Take a photo and Choose from photos, so four. */
    ok('…and Add recipe opens the recipe sheet again', (await page.locator('#paSheet [data-pimp]').count())===3 && !(await has('#paName')), '');
    /* SUPERSEDED by v3.66 (O's ask): no Your recipes on the add sheet; the day's + lists them and a tap plans one */
    await page.evaluate(()=>{ const b=document.querySelector('#paBg'); if(b) b.click(); }); await page.waitForTimeout(500);
    await page.locator('.planday').nth(4).locator('[data-pd]').click(); await page.waitForTimeout(600);
    await tap('#prList [data-prplan^="r2|"]');
    w = await week();
    ok('picking Pasta bake from Your recipes and adding it plans it on Friday and closes the sheet', w[4].meals.join()==='Pasta bake' && !(await has('#paSheet')), JSON.stringify(w[4].meals));
    const pf = (await plan()).days[w[4].key] || [];
    ok('…as dinner', pf.length===1 && pf[0].rid==='r2' && pf[0].slot==='dinner', JSON.stringify(pf));
    await tap(`[data-pchip^="${w[4].key}|"]`); await RF.takeOff(page);   // v3.86: behind the day on the page's Plan button
    w = await week();
    ok('Remove takes it off again', w[4].meals.length===0, JSON.stringify(w[4].meals));

    /* ── B. move and copy ──────────────────────────────────────────────── */
    /* SUPERSEDED by v3.59: Move and Copy share one "Move or copy" row, which opens the days (Move first, Copy one tap away). */
    /* SUPERSEDED by v3.86 (O's picks, the new recipe page): the day on the Plan button opens one sheet to move, copy or remove. Still protects: seven days, and nothing to press while the day and meal are the ones it has */
    await tap('[data-pchip$="|e1"]'); await tap('#rpDay');
    const nDays = await page.locator('[data-rdday]').count(), stay = await page.evaluate(k=>{ const b=document.querySelector(`[data-rdday="${k}"]`); return !!b && b.classList.contains('on') && document.querySelector('#rdGo').disabled && document.querySelector('#rdCopy').disabled; }, w[0].key);
    ok('the sheet offers the days, the meal\'s own chosen, and nothing to move to yet', nDays>=84 /* SUPERSEDED by v4.01: twelve weeks and more in one row */ && stay===true, JSON.stringify({ nDays, stay }));
    await RF.planOn(page, w[1].key); await RF.closeSheets(page);
    w = await week();
    ok('Move to Tuesday puts Bolognese on Tuesday and takes it off Monday', w[0].meals.length===0 && w[1].meals.join()==='Bolognese', JSON.stringify(w.map(d=>d.meals)));
    await tap('#undoBtn');
    w = await week();
    ok('…and Undo puts it back on Monday', w[0].meals.join()==='Bolognese' && w[1].meals.length===0, JSON.stringify(w.map(d=>d.meals)));
    await tap('[data-pchip$="|e1"]'); await tap('#rpDay'); await RF.planOn(page, w[5].key, '', '#rdCopy'); await RF.closeSheets(page);
    w = await week();
    ok('Copy to Saturday leaves Bolognese on Monday and adds it to Saturday', w[0].meals.join()==='Bolognese' && w[5].meals.join()==='Bolognese', JSON.stringify(w.map(d=>d.meals)));
    await page.locator('.planday').nth(5).locator('.pchip').first().click(); await page.waitForTimeout(600);
    await RF.takeOff(page);
    w = await week();
    ok('…as a separate meal: removing the copy leaves the original', w[0].meals.join()==='Bolognese' && w[5].meals.length===0, JSON.stringify(w.map(d=>d.meals)));

    /* ── C. the week sheet, with no pop-ups ────────────────────────────── */
    /* SUPERSEDED by v3.60: the week strip's own ⋯ is gone (the household's Plan redesign); the same week sheet opens from the
       header ⋯ › Saved plans. Still protected: everything the sheet does, checked below as before. */
    const openWeekSheet = async()=>{ /* SUPERSEDED by v4.11 (O: "save this week, clear this week, and that's it"): Save week and Clear week are on the page, under the days */ /* SUPERSEDED by v4.04: the gear took the ⋯'s place; the week's own things are in the sheet under its days */ };
    /* SUPERSEDED by v3.71 (O's ask): the saved weeks, and Copy last week here, are now Reuse a week: saved and past weeks in one list, filling
       the free days or replacing the week. Still protected: everything they did, checked below through it. */
    const openReuse = async()=>{ await require('./_recipe-form.js').weekWay(page, 'reuse'); /* SUPERSEDED by v3.94: in the round + on Week */ };
    const savedNames = ()=>page.evaluate(()=>[...document.querySelectorAll('[data-pwapply] b')].map(b=>b.textContent.trim()));
    await openWeekSheet();
    await require('./_nav.js').weekDo(page, 'save');
    const nameVal = await page.evaluate(()=>{ const f=document.querySelector('#pwName'); return f ? f.value : null; });
    ok('Save asks for the name inside the sheet, filled with the week\'s label', /* SUPERSEDED by v4.11: the week's dates, so two saved weeks are not both This week */ /^\d+ [A-Z][a-z]+ to \d+ [A-Z][a-z]+$|^[A-Z][a-z]+ \d+ to [A-Z][a-z]+ \d+$/.test(nameVal), String(nameVal));
    await page.fill('#pwName', 'Pasta week');
    await tap('#pwNameGo');
    await openReuse();
    let saved = await savedNames();
    ok('…and the week is saved under that name', saved.includes('Pasta week') && saved.includes('Old week'), JSON.stringify(saved));
    await tap('#ruCancel'); await openWeekSheet();
    await require('./_nav.js').weekDo(page, 'clear');
    ok('Clear empties the week at once', (await meals()).length===0, JSON.stringify(await meals()));
    await tap('#undoBtn');
    ok('…and Undo brings both meals back', JSON.stringify((await meals()).sort())==='["Bolognese","Tacos"]', JSON.stringify(await meals()));
    /* SUPERSEDED by v4.11: Copy a week has no Replace: it fills the days that are free and leaves what is planned */ await openReuse();
    await page.locator('[data-pwapply]', { hasText:'Old week' }).first().click(); await page.waitForTimeout(700);
    w = await week();
    ok('a saved week lands at once on its free day: Soup on Friday, the week\'s own meals as they were', JSON.stringify(w.map(d=>d.meals))==='[["Bolognese"],[],["Tacos"],[],["Soup"],[],[]]', JSON.stringify(w.map(d=>d.meals)));
    await tap('#undoBtn');
    ok('…and Undo puts the week back', JSON.stringify((await meals()).sort())==='["Bolognese","Tacos"]', JSON.stringify(await meals()));
    await openReuse();
    await page.locator('.rurow', { hasText:'Old week' }).locator('[data-pwdel]').click(); await page.waitForTimeout(700);
    saved = ((await plan()).saved||[]).map(x=>x.name);
    ok('Delete removes the saved plan at once', JSON.stringify(saved)==='["Pasta week"]', JSON.stringify(saved));
    await tap('#undoBtn');
    saved = ((await plan()).saved||[]).map(x=>x.name);
    ok('…and Undo brings it back', saved.includes('Old week') && saved.includes('Pasta week'), JSON.stringify(saved));
    ok('the week sheet raised no browser dialog at all', dialogs.length===0, JSON.stringify(dialogs));

    /* ── D. copy last week ─────────────────────────────────────────────── */
    await tap('#pwNext');
    ok('next week starts empty', (await meals()).length===0, JSON.stringify(await meals()));
    await openReuse();
    const cl = await page.evaluate(()=>{ const b=document.querySelector('[data-pwcopy="0"]'); return b ? b.textContent.trim() : null; });
    ok('an empty week offers the week before it, counting its meals', /^This week2 meals · /.test(cl||''), String(cl));
    await tap('[data-pwcopy="0"]');
    w = await week();
    ok('…which copies them onto the same weekdays', w[0].meals.join()==='Bolognese' && w[2].meals.join()==='Tacos' && (await meals()).length===2, JSON.stringify(w.map(d=>d.meals)));
    const ids = Object.values((await plan()).days).flat().map(e=>e.id);
    ok('…as new meals with their own ids', new Set(ids).size===ids.length, JSON.stringify(ids));
    await tap('#pwNow');

    /* ── E. your recipes ───────────────────────────────────────────────── */
    const rb = await page.evaluate(()=>{ const b=document.querySelector('#pwRecipes'); return b ? b.textContent.trim() : null; });
    ok('Saved recipes is not among the week\'s own things (v4.11): Recipes is beside Week', rb===null, String(rb));
    await tap('#pvRecipes');
    /* SUPERSEDED by v3.60: Your recipes opens the Recipes view beside Week (the household's Plan redesign), not a sheet. Still
       protected: both recipes are listed, nothing there adds to a day by itself, and a tap opens the recipe's editor. */
    const rs = await page.evaluate(()=>({ view:!!document.querySelector('#prList'), sheet:!!document.querySelector('#paSheet'),
      rows:/* SUPERSEDED by v4.11 (O, "Recipes as one page"): the ideas are on the same page, under your own; only your own are read here */ [...document.querySelectorAll('#prList .rwt b')].filter(e=>!e.closest('#libList, .rwslide')).map(b=>b.textContent.trim()).sort() }));
    ok('…the Recipes view listing both', rs.view && !rs.sheet && JSON.stringify(rs.rows)==='["Bolognese","Pasta bake"]', JSON.stringify(rs));
    ok('…and nothing for adding to a day until the calendar button is tapped', (await page.locator('[data-prplan]').count())===0, '');
    await RF.editRecipe(page, 'Pasta bake');   // v3.68: a tap opens the recipe's page, whose Edit opens the editor
    const ed = await page.evaluate(()=>({ head:(document.querySelector('#lbSheet.editing')||{getAttribute:()=>''}).getAttribute('aria-label'), name:(document.querySelector('#paName')||{}).value }));
    ok('Edit on the recipe\'s page opens its editor', /^Edit recipe/.test(ed.head) && ed.name==='Pasta bake', JSON.stringify(ed));
    if(out) await page.screenshot({ path: out });
    await dismiss();
  }catch(e){ ok('the suite ran to the end', false, e.message); }

  ok('no console errors anywhere in the run', errors.length===0, errors.join(' | '));
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
