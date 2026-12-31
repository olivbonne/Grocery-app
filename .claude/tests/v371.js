/* v3.71 — O, on a call: "one integrated view basically that I like, coming from the recipe, and on when I go into the week", with the
   servings, the meal, the course, move or copy, the list and remove on it; Week | Recipes in Plan's top banner; "Reuse a week" beside
   Fill my week ("why do I have to go to the three dots?"); and Course and Main ingredient filters beside Cuisine.

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Thursday 24 Dec 2026):
   A. Week | Recipes is in the banner and stays there while the page scrolls, on both views, with the list name still there;
   B. a recipe opened from the week and from Recipes is the same page: photo, name, meal, course, servings, the three boxes, in the same places;
   C. on the week: servings change the amounts shown, the day and what goes to the list; meal and course are saved; move and copy; Edit
      stays on the page and Cancel comes back to it; Remove, with Undo;
   D. in Recipes: the servings, meal and course picked go with Plan on a day and Add to list, in one step Undo takes back;
   E. a planned food still has its small sheet; a meal whose recipe was deleted does too;
   F. Reuse a week: saved and past weeks, free days first, meals already planned kept, Replace on request, Undo; Save this week on the page;
      nothing offered on a past week or when there is nothing to reuse;
   G. the three filter menus: what each keeps, counts that come true, combined with search and each other, cleared in one tap, on Yours
      and the Library; a recipe's main ingredient is read right. 
   SUPERSEDED by v3.94 (O's pick A for Week): with the round + beside the bar, Fill my week, Add to list and Reuse are in the +, and so is Add recipe (v394.js). They stay on
   the page where the + is over Shop's list, so that place is chosen here and every check below still counts. */
const path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAACAAIBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';
const recipes = [
  {id:"r1",name:"Beef stew",emoji:"",servings:4,course:"main",minutes:95,src:"https://stew.example.com/beef",pic:JPG,steps:["Brown the beef.","Simmer for 90 minutes."],
    ing:[{name:"beef chuck",cat:"meat",qty:1,weight:"800 g"},{name:"onion",cat:"produce",qty:2,weight:""},{name:"stock",cat:"others",qty:1,weight:"500 ml"}]},
  {id:"r2",name:"Roast chicken",emoji:"",servings:4,src:"",steps:["Roast it."],ing:[{name:"chicken",cat:"meat",qty:1,weight:""},{name:"lemon",cat:"produce",qty:1,weight:""}]},
  {id:"r3",name:"Pumpkin soup",emoji:"",servings:4,course:"entree",src:"",steps:[],ing:[{name:"pumpkin",cat:"produce",qty:1,weight:"1 kg"}]},
  {id:"r4",name:"Chocolate cake",emoji:"",servings:8,src:"",steps:[],ing:[{name:"dark chocolate",cat:"others",qty:1,weight:"200 g"}]},
  {id:"r5",name:"Green curry",emoji:"",servings:4,src:"",steps:["Fry the paste."],lib:"lib-thai-green-curry-chicken",ing:[{name:"chicken thigh",cat:"meat",qty:1,weight:"500 g"}]} ];
const M = (id, rid, name, slot) => ({ id, kind:"recipe", name, emoji:"", cat:"", rid, slot:slot||"dinner", serves:0 });
const DAYS = { "2026-12-14":[M("a1","r3","Pumpkin soup")], "2026-12-16":[M("a2","r2","Roast chicken")],
  "2026-12-24":[M("p1","r1","Beef stew")], "2026-12-26":[{id:"f1",kind:"food",name:"Leftovers",emoji:"",cat:"others",rid:"",slot:"lunch",serves:0}, M("x1","gone","Lost pie")] };
const SAVED = [{ id:"s1", name:"Holiday week", days:{ "0":[M("","r2","Roast chicken")], "3":[M("","r5","Green curry")], "4":[M("","r4","Chocolate cake")] } }];
const seedOf = plan => `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[{id:"i1",name:"milk",qty:1,cat:"fresh",sub:"",weight:"",note:"",where:"",checked:false,by:"O"}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", plan:${JSON.stringify(plan)} }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_addpos","center"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
})()`;
const seed = seedOf({ days:DAYS, saved:SAVED, recipes });

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[]; const shot = n => out.replace(/\.png$/,'')+'-'+n+'.png';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));   // Thursday 24 Dec 2026, midday
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  await ctx.route('**/api/recipe', r => r.fulfill({ status:404, contentType:'application/json', body:'{"code":"no_pic"}' }));
  const page = await ctx.newPage(); await require('./_nav.js').mealPages(page); page.setDefaultTimeout(9000);
  page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
  page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
  await page.addInitScript(seed);
  await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1600);
  const tap = async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||400); };
  const has = sel => page.evaluate(s=>!!document.querySelector(s), sel);
  const plan = () => page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan);
  const rec = async id => (await plan()).recipes.find(r=>r.id===id);
  const day = async k => ((await plan()).days[k]||[]).map(e=>[e.name, e.slot, e.serves||0].join(':'));
  const text = sel => page.evaluate(s=>{ const e=document.querySelector(s); return e ? e.textContent.replace(/\s+/g,' ').trim() : ''; }, sel);
  const texts = sel => page.evaluate(s=>[...document.querySelectorAll(s)].map(e=>e.textContent.replace(/\s+/g,' ').trim()), sel);
  const toWeek = ()=>RF.toWeek(page), toRecipes = ()=>RF.openRecipes(page);
  const chip = async k => { await page.locator(`.pchip[data-pchip^="${k}|"]`).first().click(); await page.waitForTimeout(600); };
  const undo = ()=>tap('#undoBtn', 500);
  try{
    /* ── A. the banner ────────────────────────────────────────────────── */
    await tap('#planNav, #pvRecipes', 800); await require('./_recipe-form.js').week(page);
    const ban = () => page.evaluate(()=>{ const t=document.querySelector('.topfix'), w=document.querySelector('#pvWeek'), r=document.querySelector('#pvRecipes'); if(!t||!w||!r) return null; const b=w.getBoundingClientRect(), c=r.getBoundingClientRect(), v=t.getBoundingClientRect();
      return { inside:!!document.querySelector('#bottomnav').contains(w) && document.querySelector('#bottomnav').contains(r), n:document.querySelectorAll('#pvWeek').length, top:Math.round(b.top), end:Math.round(b.bottom), ban:Math.round(v.bottom), h:Math.round(Math.min(b.height,c.height)), list:!!t.querySelector('#listSwitch'), hit:document.elementFromPoint(b.left+b.width/2, b.top+b.height/2)===w || w.contains(document.elementFromPoint(b.left+b.width/2, b.top+b.height/2)) }; });
    const a1 = await ban(); if(out) await page.screenshot({ path:shot('week') });
    /* SUPERSEDED by v4.11 (O, "One home week"): they are tabs, and the week is every list's */ ok('Week and Recipes are in the bottom bar', a1 && a1.inside && a1.n===1 && !a1.list && a1.h>=36, JSON.stringify(a1));
    await page.evaluate(()=>window.scrollTo(0, 500)); await page.waitForTimeout(400);
    const a2 = await ban(); ok('…and stays there while the week scrolls', a2 && a2.top===a1.top && a2.hit, JSON.stringify(a2));
    await page.evaluate(()=>window.scrollTo(0, 0)); await page.waitForTimeout(300);
    await tap('#pvRecipes', 1500);
    if(out) await page.screenshot({ path:shot('recipes') });
    await page.evaluate(()=>window.scrollTo(0, 300)); await page.waitForTimeout(400);
    const a3 = await ban(); ok('…and while Recipes scrolls, one tap from the week', a3 && a3.top===a1.top && a3.hit, JSON.stringify(a3));
    await page.evaluate(()=>window.scrollTo(0, 0));

    /* ── B. one page, from both places ────────────────────────────────── */
    const look = () => page.evaluate(()=>{ const s=document.querySelector('.rpage'), r=q=>{ const e=s.querySelector(q); if(!e) return null; const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]; };
      return { hero:r('.rphero'), img:!!s.querySelector('.rphero img'), h2:r('h2'), set:r('.rpserv'), tabs:r('.rptabs'), foot:r('.rpfoot'), first:(s.querySelector('.pping')||{textContent:''}).textContent.replace(/\s+/g,' ').trim(), chips:[...s.querySelectorAll('.rptags span:not(.sr)')].map(b=>b.lastChild.textContent.trim()), serves:s.querySelector('.rpserv .qstep2 span').textContent, steps:s.querySelectorAll('.ppsteps li').length,
        tabsT:[...s.querySelectorAll('.rptabs > *')].map(x=>x.textContent.trim()), btn:[...s.querySelectorAll('.rpfoot button')].map(b=>b.textContent.trim()+(b.scrollWidth>b.clientWidth+1?'!':'')), small:[...s.querySelectorAll('.rpserv button, .rptabs > *, .rpfoot button, .rpback')].filter(b=>b.getBoundingClientRect().height<40).length, side:s.scrollWidth-s.clientWidth }; });
    await tap('[data-propen="r1"]', 800); const lb = await look(); if(out) await page.screenshot({ path:shot('from-recipes') });
    await tap('#lbBack'); await toWeek(); await chip('2026-12-24'); const wk = await look(); if(out) await page.screenshot({ path:shot('from-week') });
    const same = ['hero','h2'].every(k=>JSON.stringify(lb[k])===JSON.stringify(wk[k]));
    ok('a recipe opened from the week is the same page as from Recipes: picture and name in the same place', same && wk.img && lb.img, JSON.stringify({ lb, wk }));
    ok(/* SUPERSEDED by v3.86 (O's picks): the meal is in the Plan button's words, the course in Edit; the tags are on the photo */ '…with the same tags, servings and boxes, ingredients first', JSON.stringify([wk.chips,wk.serves,wk.tabsT,wk.first,wk.steps])===JSON.stringify([lb.chips,lb.serves,lb.tabsT,lb.first,lb.steps]) && wk.chips.join()==='Beef,1 h 35 min' && wk.serves==='4' && wk.steps===0 && Math.abs(wk.tabs[1]-lb.tabs[1])<=24, JSON.stringify({ lb, wk }));
    ok('…and the same three actions, the last one naming the day it is on', wk.btn.join()==='Saved,Add to list,Thu · Dinner' && lb.btn.join()===wk.btn.join(), JSON.stringify([wk.btn, lb.btn]));
    ok('…everything is big enough to tap and nothing runs off the side', !wk.small && !lb.small && wk.side<=0 && lb.side<=0, JSON.stringify([wk.small, lb.small, wk.side, lb.side]));

    /* ── C. changing the planned meal, on the page ────────────────────── */
    await tap('[data-rpserv="1"]'); await tap('[data-rpserv="1"]');
    const c1 = await texts('#ppSheet .pping');
    ok('two more servings change the amounts on the page', (await text('.rpserv .qstep2 span'))==='6' && /1200 g/.test(c1[0]) && /3×/.test(c1[1]) && /750 ml/.test(c1[2]) && /serves 4/.test(await text('.ppserves-note')), JSON.stringify(c1));
    ok('…and the day, not the recipe', (await day('2026-12-24')).join()==='Beef stew:dinner:6' && (await rec('r1')).servings===4, JSON.stringify(await day('2026-12-24')));
    /* SUPERSEDED by v3.86 (O's picks, the new recipe page): the day and the meal are on the sheet its Plan button opens, the course in Edit */
    await tap('#rpDay'); if(out) await page.screenshot({ path:shot('meal') });
    ok('the day opens the days and four meals, set to its own, with nothing to press yet', (await texts('[data-rdslot]')).join()==='Breakfast,Lunch,Dinner,Snack' && (await texts('[data-rdslot].on')).join()==='Dinner' && await page.evaluate(()=>document.querySelector('.rddays .on').dataset.rdday==='2026-12-24' && document.querySelector('#rdGo').disabled), await text('#rdSheet'));
    await tap('[data-rdslot="lunch"]'); ok('…another meal is offered in words', (await text('#rdGo'))==='Change to lunch', await text('#rdGo'));
    await tap('#rdGo', 600);
    ok('…and one tap makes it lunch, on the same page', (await day('2026-12-24')).join()==='Beef stew:lunch:6' && !(await has('#rdSheet')) && (await text('#rpDay'))==='Thu · Lunch', JSON.stringify(await day('2026-12-24')));
    await tap('#ppList', 900);
    ok('Add to list opens the review for six', (await texts('.smartchip-name')).some(x=>/1200 g beef chuck/i.test(x)), JSON.stringify(await texts('.smartchip-name')));
    await RF.closeSheets(page);
    await chip('2026-12-24'); await RF.openEdit(page); await page.waitForTimeout(500);
    ok('Edit stays on the page opened from the week', await has('#ppSheet.editing #paName') && (await page.locator('.sheet').count())===1, '');
    if(out) await page.screenshot({ path:shot('edit') });
    await tap('#edCancel'); ok('…and Cancel comes back to the meal', await has('#ppSheet') && !(await has('#ppSheet.editing')), '');
    await RF.openEdit(page); await page.waitForTimeout(500); await page.fill('#paName','Slow beef stew'); await tap('#paGo', 600);
    ok('…Save too, with the new name', (await text('#ppSheet h2'))==='Slow beef stew' && (await rec('r1')).name==='Slow beef stew', await text('.rpage h2'));
    await tap('#rpDay'); await RF.sheetDay(page, '2026-12-25'); if(out) await page.screenshot({ path:shot('move') }); await tap('#rdGo', 600);
    ok('Move takes it to Friday, with its lunch and servings, and the page goes with it', !(await day('2026-12-24')).length && (await day('2026-12-25')).join().endsWith(':lunch:6') && (await text('#rpDay'))==='Fri · Lunch', JSON.stringify(await day('2026-12-25')));
    await undo(); ok('…and Undo puts it back', (await day('2026-12-24')).length===1 && !(await day('2026-12-25')).length, '');
    ok('…on the page too', (await text('#rpDay'))==='Thu · Lunch', await text('.rpfoot')); await RF.takeOff(page);
    ok('Remove takes it off the day and closes the page', !(await day('2026-12-24')).length && !(await has('.rpage')), '');
    await undo(); ok('…and Undo puts it back too', (await day('2026-12-24')).length===1, '');

    /* ── D. from Recipes, onto a day ──────────────────────────────────── */
    await toRecipes(); await tap('[data-propen="r3"]', 600);
    await tap('[data-rpserv="1"]'); await tap('[data-rpserv="1"]');
    ok('in Recipes the servings change the amounts too', /1\.5 kg/.test((await texts('#lbSheet .pping'))[0]), JSON.stringify(await texts('#lbSheet .pping')));
    await tap('#lbSheet [data-prdays], #lbSheet #lbPlan', 600); if(out) await page.screenshot({ path:shot('day') });
    ok('Plan starts on dinner, on the first day without one', (await texts('[data-rdslot].on')).join()==='Dinner' && (await page.evaluate(()=>document.querySelector('.rddays .on').dataset.rdday))==='2026-12-24', await text('#rdSheet'));
    await RF.planOn(page, '2026-12-27', 'snack');
    ok('…and the day, the meal and the servings picked go on the week, the page now naming them', (await day('2026-12-27')).join()==='Pumpkin soup:snack:6' && (await text('#rpDay'))==='Sun · Snack', JSON.stringify([await day('2026-12-27'), await text('.rpfoot')]));
    await undo(); ok('…one Undo takes it back', !(await day('2026-12-27')).length && (await text('.rpfoot .go'))==='Plan', JSON.stringify(await day('2026-12-27')));
    await RF.closeSheets(page); await toRecipes(); await require('./_recipe-form.js').planPick(page, 'r2');
    ok('from a card, Plan is dinner unless another is picked', (await texts('[data-rdslot].on')).join()==='Dinner', '');
    await RF.planOn(page, '2026-12-27'); ok('…and saves it so', (await day('2026-12-27')).join()==='Roast chicken:dinner:0', JSON.stringify(await day('2026-12-27')));
    await undo();
    await RF.closeSheets(page); await toRecipes(); await tap('[data-propen="r1"]', 600); await tap('[data-rpserv="-1"]'); await tap('[data-rpserv="-1"]'); await tap('#rpList', 900);
    ok('Add to list from Recipes uses the servings on the page: six, down two (v3.86: the planned meal the Plan button names changes with it)', (await texts('.smartchip-name')).some(x=>/800 g beef chuck/i.test(x)), JSON.stringify(await texts('.smartchip-name')));
    await RF.closeSheets(page);

    /* ── E. what is not a recipe ──────────────────────────────────────── */
    await toWeek(); await chip('2026-12-26');
    ok('a planned food keeps its small sheet', await has('#ppSheet') && !(await has('.rpage')) && await has('#ppDel') && await has('#ppList'), await text('#ppSheet'));
    await RF.closeSheets(page); await tap('.pchip[data-pchip="2026-12-26|x1"]', 600);
    ok('a meal whose recipe was deleted can still be removed', await has('#ppSheet') && !(await has('.rpage')) && await has('#ppDel'), await text('#ppSheet'));
    await RF.closeSheets(page);

    /* ── F. Reuse a week, and Save this week ──────────────────────────── */
    /* SUPERSEDED by v3.88 (O's picks, the week as a simple list): only Fill my week is on the page, over the bar; Reuse a week, and Save or clear this week, are in the page's ⋯. SUPERSEDED by v4.04: in the sheet under the week's days. Still protects: each is there when it has something to do. */
    const reuse = async w => { /* SUPERSEDED by v4.11 (O, Week pages): Save week and Clear week are under the days, and nothing else; with no round + (this suite's layout) Copy a week is a button there. No Replace: it fills the days that are free */ await tap('#wkReuse', w); }, menu = async() => { return { reuse:await has('#wkReuse'), save:await has('.wkfoot #pwSave') }; };
    const t1 = await texts('#pwStick button'); ok('Fill my week is on the page, and Copy a week and Save week are under the days', t1.some(x=>/^Fill my week/.test(x)) && JSON.stringify(await menu())==='{"reuse":true,"save":true}', JSON.stringify(t1));
    const wt = await page.evaluate(()=>{ const b=[...document.querySelectorAll('#pwStick button')].map(x=>{ const r=x.getBoundingClientRect(); return { h:r.height, r:r.right, over:x.scrollWidth>x.clientWidth+1 }; }); return b.every(x=>x.h>=44 && x.r<=390 && !x.over); }); ok('…all of it readable and in reach', wt, '');
    const before = JSON.stringify((await plan()).days);
    await reuse(); if(out) await page.screenshot({ path:shot('reuse') });
    ok('Reuse a week lists the saved week and last week, with their meals', (await texts('[data-pwapply] b')).join()==='Holiday week' && (await texts('[data-pwcopy] b')).join()==='Last week' && /3 meals · Roast chicken, Green curry, Chocolate cake/.test(await text('[data-pwapply] small')), JSON.stringify([await texts('[data-pwapply]'), await texts('[data-pwcopy]')]));
    ok('…and says it fills the free days', /Days you’ve already planned stay as they are/.test(await text('#ruSheet')) && !(await has('#ruReplace')), '');
    await tap('[data-pwapply="s1"]', 700);
    ok('the saved week goes on its weekdays, and Thursday keeps the meal it had', !(await day('2026-12-21')).length /* SUPERSEDED by v4.11: a day that has passed is left alone */ && (await day('2026-12-24')).join().endsWith(':lunch:4') && (await day('2026-12-24')).length===1 && (await day('2026-12-25')).join()==='Chocolate cake:dinner:0' && (await day('2026-12-26')).length===2, JSON.stringify((await plan()).days));
    await undo(); ok('…and Undo takes it all back', JSON.stringify((await plan()).days)===before, JSON.stringify((await plan()).days));
    await tap('#pwNext'); const t2 = await texts('.wkbtn');
    ok('an empty week offers Copy last week, Fill my week and Copy a week', t2.join()==='Copy last week,Fill my week,Copy a week' && !(await has('#pwStick')), JSON.stringify(t2));
    await reuse(); ok('…with this week and last week to pick from, and no question about replacing', (await texts('[data-pwcopy] b')).join()==='This week,Last week' && !(await has('#ruReplace')), JSON.stringify(await texts('[data-pwcopy] b')));
    await tap('[data-pwcopy="-1"]', 700); ok('a past week that was never saved can be reused', (await day('2026-12-28')).join()==='Pumpkin soup:dinner:0' && (await day('2026-12-30')).join()==='Roast chicken:dinner:0', JSON.stringify((await plan()).days));
    const ids = Object.values((await plan()).days).flat().map(e=>e.id); ok('…as new meals', new Set(ids).size===ids.length, JSON.stringify(ids));
    await undo(); await tap('#pwNow');
    await tap('#pwSave'); ok('Save this week asks for a name', await has('#pwName'), '');
    await page.fill('#pwName','Stew week'); await tap('#pwNameGo', 600); await RF.closeSheets(page); await reuse();
    ok('…and it is there to reuse at once, first', (await texts('[data-pwapply] b')).join()==='Stew week,Holiday week', JSON.stringify(await texts('[data-pwapply] b')));
    await tap('#ruCancel'); 
    await tap('#pwPrev'); const pm = await menu(); ok('a past week can be saved, and nothing is put on it', pm.save && !pm.reuse && !(await has('#pwFill')), JSON.stringify(pm)); await tap('#pwNow');

    /* ── G. the filters ───────────────────────────────────────────────── */
    await toRecipes(); await page.waitForTimeout(600);
    const names = () => page.evaluate(()=>[...document.querySelectorAll('.rwall .rwc:not(.rwfind) .rwt b')].filter(e=>!!e.closest('#libList')===!!window.__ideas).map(b=>b.textContent.trim()).sort());
    const menus = () => page.evaluate(()=>[...document.querySelectorAll('.rfrow [data-rfm]')].map(b=>{ const r=b.getBoundingClientRect(), s=b.querySelector('span'); return { t:s.textContent, y:Math.round(r.top), h:r.height, r:r.right, cut:s.scrollWidth>s.clientWidth+1 }; }));
    const m1 = await menus(); /* SUPERSEDED by v3.86 (O's pick): they are in one row that slides, after Saved and Library, so the last ones may be off the edge */ ok('Saved has Cuisine, Course and Main ingredient side by side', m1.map(x=>x.t).join()==='Cuisine,Course,Main ingredient' && m1.every(x=>x.y===m1[0].y && x.h>=44 && !x.cut), JSON.stringify(m1));
    const pick = async(k, v)=>{ await tap(`[data-rfm="${k}"]`); const n = await page.evaluate(v=>{ const b=document.querySelector(`[data-rf="${v}"]`); return b ? +b.querySelector('small').textContent : -1; }, v); await tap(`[data-rf="${v}"]`); return n; };
    const LB = (await import('file://'+path.join(__dirname, '../../js/data/library.js'))).LIBRARY, held = new Set((await plan()).recipes.map(r=>r.lib).filter(Boolean)), IDEAS = m => LB.filter(L=>!held.has(L.id) && L.protein===m).length;
    let n = await pick('main','chicken'); ok('Main ingredient: Chicken keeps the two chicken ones, as its number said', n===2+IDEAS('chicken') /* v4.11: the number counts the ideas too */ && (await names()).join()==='Green curry,Roast chicken', JSON.stringify([n, await names()]));
    ok('…and the menu says Chicken', (await menus())[2].t==='Chicken' && (await has('.rfrow [data-rfm="main"].on')), '');
    n = await pick('cuisine','Thai'); ok('…with Cuisine: Thai, the one that came from the library', n>=1 && (await names()).join()==='Green curry', JSON.stringify([n, await names()]));
    await tap('[data-rfm="course"]'); const gr = await page.evaluate(()=>[...document.querySelectorAll('[data-rf]')].map(b=>b.textContent.trim()+(b.disabled?' off':''))); ok('a choice that would show nothing is greyed', gr.includes('Dessert 0 off') && gr.includes('Main 1'), JSON.stringify(gr)); await tap('[data-rfm="course"]');
    await page.fill('#prSearch','zzz'); await page.waitForTimeout(300); await page.keyboard.press('Enter');
    await tap('[data-rfclear]'); await page.fill('#prSearch',''); await page.waitForTimeout(300);
    ok('Clear the filters brings everything back', (await names()).length===5, JSON.stringify(await names()));
    n = await pick('cuisine','-'); ok('recipes with no cuisine saved can be found', n===4 && (await names()).length===4, JSON.stringify([n, await names()])); await pick('cuisine','');
    n = await pick('main','veg'); ok('Vegetarian is read from the ingredients', n>2 && (await names()).join()==='Chocolate cake,Pumpkin soup', JSON.stringify([n, await names()])); await pick('main','');
    await tap('[data-rfm="main"]'); await page.locator('#prSearch').click(); await page.keyboard.type('stew'); await page.waitForTimeout(300);
    ok('typing closes an open menu and keeps the keyboard', !(await has('#rfPanel')) && await page.evaluate(()=>document.activeElement.id==='prSearch') && (await names()).join()==='Slow beef stew', JSON.stringify(await names())); await page.fill('#prSearch','');
    await page.waitForTimeout(300); await RF.ideas(page); await page.evaluate(()=>{ window.__ideas = 1; }); /* SUPERSEDED by v4.11 (O, "Recipes as one page"): the ideas are on the same page, under your own */ 
    const { LIBRARY } = await import('file://'+path.join(__dirname, '../../js/data/library.js')); const { mainOf } = await import('file://'+path.join(__dirname, '../../js/fill.js'));
    ok('the Library has the same three, and keeps Under 30 min and Under 600 kcal', (await menus()).map(x=>x.t).join()==='Cuisine,Course,Main ingredient' && await has('[data-libquick]') && await has('[data-liblight]'), JSON.stringify(await menus()));
    n = await pick('course','dessert'); const des = LIBRARY.filter(L=>L.course==='dessert').map(L=>L.name).sort(); ok('Course: Dessert keeps the library\'s desserts', n===des.length+1 /* and the cake of your own */ && (await names()).join()===des.join(), JSON.stringify([n, await names()])); await pick('course','');
    await tap('[data-rfm="main"]'); if(out) await page.screenshot({ path:shot('filters') }); ok('the library\'s main ingredients have no Other', !(await has('[data-rf="other"]')) && (await page.locator('[data-rf]').count())===7, ''); await tap('[data-rfm="main"]');
    const g = p => p==='vegan'||p==='vegetarian' ? 'veg' : p==='seafood' ? 'fish' : p, wrong = LIBRARY.filter(L=>mainOf({ name:L.name, ing:L.ing }, null)!==g(L.protein)).map(L=>L.name);
    ok('reading a main ingredient from names alone agrees with the library, but for one dish', wrong.length<=1, wrong.join(', '));
    const guess = { 'Spaghetti bolognese':'beef', 'Tuna steak':'fish', 'Vegetarian chilli':'veg', 'Turkey burgers':'other', 'Agneau rôti':'lamb' }; ok('…and a few others', Object.keys(guess).every(k=>mainOf({ name:k, ing:[{ name:'onion', cat:'produce' }] })===guess[k]) && mainOf({ name:'Pumpkin soup', ing:['pumpkin','chicken stock'] })==='other', JSON.stringify(Object.keys(guess).map(k=>mainOf({ name:k, ing:[{ name:'onion' }] }))));

    /* ── on a narrow phone ────────────────────────────────────────────── */
    await page.setViewportSize({ width:320, height:640 }); await page.waitForTimeout(400);
    const nm = await menus(); ok('the menus fit a narrow phone', nm.every(x=>x.y===nm[0].y && !x.cut), JSON.stringify(nm));
    await RF.toWeek(page); await chip('2026-12-24'); const nw = await look(); if(out) await page.screenshot({ path:shot('narrow') });
    ok('…and so does the recipe opened from the week', nw.side<=0 && !nw.btn.some(b=>/!$/.test(b)), JSON.stringify(nw)); await RF.closeSheets(page);
    ok('…and the week, with nothing off the side', await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), ''); if(out) await page.screenshot({ path:shot('narrow-week') });

    /* nothing to reuse: not offered */
    const p2 = await ctx.newPage(); await require('./_nav.js').mealPages(p2); await p2.addInitScript('localStorage.clear();'+seedOf({ days:{}, saved:[], recipes:[] })); await p2.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await p2.waitForTimeout(1500);
    await p2.locator('#planNav, #pvRecipes').first().click(); await p2.waitForTimeout(700); await require('./_recipe-form.js').week(p2);
    ok('with nothing planned or saved, Copy a week is not offered, nor Save', await p2.evaluate(()=>!document.querySelector('#wkReuse') && !document.querySelector('#pwSave') && !!document.querySelector('.planweek')), ''); await p2.close();
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,300)); if(out) await page.screenshot({ path:shot('stopped') }).catch(()=>{}); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(c||!x?'':'   '+x)); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
