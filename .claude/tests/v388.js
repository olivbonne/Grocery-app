/* v3.88 — O's picks from "Market List next ideas" (Dec 26, "go with all your picks. But also when on methods, make sure the screen stays on as well").

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Tuesday 29 Dec 2026):
   A. the week is a list: no line of totals, no Tonight box, no row of three buttons; today first, larger and named Today; each meal with its picture;
      today to Sunday fit above the buttons on a small iPhone; the past day is one line under the last day, and opens under it;
      a day's name adds to that day, and says so; a tick on a meal that is on the list;
   B. Fill my week and Add to list stand side by side over the bar, say how many, and go when they have nothing to do; Reuse, Save and Clear are in the ⋯;
   C. the screen is asked for while a recipe is open on Method, and in Cook view, given back on Ingredients and on leaving, and never with Keep screen on off;
   D. Cook view: one step at a time, large, with its amounts for the servings shown; a time is a button of its own; a timer left running shows on the
      other steps and leads back; Ingredients on a sheet; closed half-way it opens there again; Finish keeps the day, Back takes that away;
      a recipe of the Library that isn't saved can be cooked and nothing is kept; a long step can be read to its end;
   E. the sort button: today's order until it is used, remembered after a reload; Not had lately (Longest ago until v4.11) goes by the last day planned or cooked, then coming up,
      then never planned, and says so on each tile; an appearance slot does not wipe it (both exclusion lists);
   F. French, a narrow phone and a dark theme: nothing cut or off the side; every button big enough. 
   SUPERSEDED by v3.94 (O's pick A for Week): with the round + beside the bar, Fill my week, Add to list and Reuse are in the +, and so is Add recipe (v394.js). They stay on
   the page where the + is over Shop's list, so that place is chosen here and every check below still counts. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const JPG = 'data:image/jpeg;base64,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';
const LONG = 'Lower the heat and let the sauce bubble gently, stirring from the bottom now and then so that it does not catch, and adding a splash of water whenever it looks dry; '.repeat(4)+'the very last words.';
const R = (id, name, o) => Object.assign({ id, name, emoji:"", servings:4, course:"main", src:"", steps:["Cook it."], ing:[{name:"rice",cat:"others",qty:1,weight:"200 g"}] }, o||{});
const recipes = [
  R("r1","Shakshuka",{ pic:JPG, minutes:30, steps:["Warm the olive oil and cook the onion for 2 minutes.","Stir in the stock and simmer for 5 minutes.","Serve with bread."], ing:[{name:"olive oil",cat:"others",qty:1,weight:"2 tbsp"},{name:"onion",cat:"produce",qty:2,weight:""},{name:"stock",cat:"others",qty:1,weight:"125 ml"}] }),
  R("r2","Butter chicken",{ lib:"lib-indian-butter-chicken" }), R("r3","Fish tacos"), R("r4","Moussaka"), R("r5","Never tried"), R("r6","Goulash",{ steps:[LONG,"Eat."] }), R("r7","Old favourite",{ cooked:"2026-12-28" }) ];
const M = (id, rid, name, slot) => ({ id, kind:"recipe", name, emoji:"", cat:"", rid, slot:slot||"dinner", serves:0 });
const F = (id, name, slot) => ({ id, kind:"food", name, emoji:"", cat:"others", rid:"", slot, serves:0 });
const DAYS = { "2026-12-28":[M("p0","r3","Fish tacos")], "2026-12-29":[M("p1","r1","Shakshuka")], "2026-12-30":[M("p2","r2","Butter chicken")], "2026-12-31":[F("p3","leftovers","lunch"), M("p4","r3","Fish tacos")],
  "2027-01-02":[M("p5","r1","Shakshuka")], "2026-10-13":[M("q1","r4","Moussaka")], "2026-10-20":[M("q2","r7","Old favourite")], "2027-01-07":[M("q3","r6","Goulash")], "2026-09-01":[M("q4","r1","Shakshuka"), M("q5","r1","Shakshuka","lunch")] };
const seedOf = (plan, more) => `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", plan:${JSON.stringify(plan)} }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_addpos","center"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");${more||""}
})()`;
const WAKE = `(()=>{ window.__wl={req:0,rel:0}; Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{ request:async()=>{ window.__wl.req++; const l=new EventTarget(); l.release=async()=>{ window.__wl.rel++; l.dispatchEvent(new Event('release')); }; return l; } }}); })()`;

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[]; const shot = n => out.replace(/\.png$/,'')+'-'+n+'.png';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let page, ctx;
  const open = async (o)=>{ o = o||{}; ctx = await browser.newContext({ viewport:o.size||{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
    await ctx.clock.setFixedTime(new Date(2026, 11, 29, 12, 0, 0));
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    await ctx.route('**/api/**', r => r.fulfill({ status:404, contentType:'application/json', body:'{"code":"no"}' }));
    page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(seedOf({ days:DAYS, saved:[{ id:"s1", name:"Holiday week", days:{ "0":[M("","r2","Butter chicken")] } }], recipes }, o.more)); await page.addInitScript(WAKE);
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await page.waitForTimeout(1600);
    await tap('#planNav, #pvRecipes', 1200); };
  const tap = async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||400); };
  const has = sel => page.evaluate(s=>!!document.querySelector(s), sel);
  const plan = () => page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan);
  const rec = async id => (await plan()).recipes.find(r=>r.id===id);
  const text = sel => page.evaluate(s=>{ const e=document.querySelector(s); return e ? e.textContent.replace(/\s+/g,' ').trim() : ''; }, sel);
  const texts = sel => page.evaluate(s=>[...document.querySelectorAll(s)].map(e=>e.textContent.replace(/\s+/g,' ').trim()), sel);
  const pic = async n => { if(out) await page.screenshot({ path:shot(n) }); };
  const held = () => page.evaluate(()=>window.__wl.req-window.__wl.rel);
  const small = root => page.evaluate(s=>[...document.querySelectorAll(s+' button')].filter(b=>{ const r=b.getBoundingClientRect(); return r.width && (r.height<43.5 || r.width<43.5) && !b.matches('.rpbarback'); }).map(b=>b.id||b.className+' '+b.textContent.trim().slice(0,20)), root);
  const cut = sel => page.evaluate(s=>[...document.querySelectorAll(s)].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent.trim()), sel);
  const side = () => page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  const week = () => page.evaluate(()=>[...document.querySelectorAll('.planday')].map(d=>({ n:d.querySelector('.pdname').textContent.trim(), d:d.querySelector('.pddate').textContent.trim(), y:Math.round(d.getBoundingClientRect().top), b:Math.round(d.getBoundingClientRect().bottom), today:d.classList.contains('today'),
    m:[...d.querySelectorAll('.pchip')].map(c=>c.querySelector('.pcname').textContent.trim()+(c.querySelector('.pcslot')?'/'+c.querySelector('.pcslot').textContent.trim():'')+(c.querySelector('.pctick')?' ✓':'')), pic:[...d.querySelectorAll('.pcpic')].map(p=>p.querySelector('img')?'photo':p.querySelector('svg')?'drawing':p.textContent.trim()?'emoji':'none'), g:!!d.querySelector('.pghost') })));
  try{
    /* ── A. the week ──────────────────────────────────────────────────── */
    await open({ size:{width:390,height:844} }); await RF.week(page); await pic('week');
    let w = await week();
    ok('the week is Today, then Wednesday to Sunday', w.map(x=>x.n).join()==='Today,Wed,Thu,Fri,Sat,Sun' && w[0].d==='Tue 29' && w[0].today, JSON.stringify(w.map(x=>[x.n,x.d])));
    ok('…with each day\'s meals, each named as lunch or dinner,' /* SUPERSEDED by v3.97 (the household: "it doesn't show dinner below name of meal"): a dinner says so too */+' and + Dinner on the free days', w[0].m.join()==='Shakshuka/Dinner' && w[2].m.join()==='Leftovers/Lunch,Fish tacos/Dinner' && w[3].g && w[5].g && !w[4].g, JSON.stringify(w));
    ok('…each meal has a picture: a photo when its recipe has one', w[0].pic[0]==='photo' && w[1].pic[0]==='photo' && w[2].pic.every(p=>p!=='none'), JSON.stringify(w.map(x=>x.pic)));
    ok('the totals line, the Tonight box and the three buttons are gone', !(await has('.plansum')) && !(await has('.ptonight')) && !(await has('.wktools')), '');
    const top = await page.evaluate(()=>{ const s=document.querySelector('#pwStick').getBoundingClientRect(), a=document.querySelector('.planday.today .pcpic').getBoundingClientRect(), b=document.querySelectorAll('.planday')[1].querySelector('.pcpic').getBoundingClientRect(); return { stick:Math.round(s.top), today:a.width, other:b.width }; });
    ok('today to Sunday fit above the buttons', w[5].b<=top.stick, w[5].b+' <= '+top.stick); ok('today\'s meal is the larger one', top.today>top.other, JSON.stringify(top));
    const fold = await page.evaluate(()=>{ const f=document.querySelector('#pdPast'), l=[...document.querySelectorAll('.planday')].pop(); return { t:f.textContent.replace(/\s+/g,' ').trim(), under:f.getBoundingClientRect().top>=l.getBoundingClientRect().bottom-1 }; });
    ok('the day already gone is one line under Sunday', /^Mon · 1 meal/.test(fold.t) && fold.under, JSON.stringify(fold));
    await tap('#pdPast'); w = await week(); const mon = w.find(x=>x.n==='Mon'), sun = w.find(x=>x.n==='Sun');
    ok('…and opens under it, with no + Dinner', mon && mon.y>sun.y && mon.m.join()==='Fish tacos/Dinner' && !mon.g, JSON.stringify(w.map(x=>[x.n,x.y]))); await tap('#pdPast');
    const add = await page.evaluate(()=>{ const b=document.querySelector('[data-pd="2026-12-31"]'); return { a:b.getAttribute('aria-label'), t:b.textContent.replace(/\s+/g,' ').trim() }; });
    ok('a day\'s name says that it adds to it', add.a==='Add to Thursday' && /Thu/.test(add.t), JSON.stringify(add));
    await tap('[data-pd="2026-12-31"]'); ok('…and a tap picks a recipe for that day', (await text('.prfor span'))==='Adding to Thursday', await text('.prfor')); await tap('#prForCancel'); await RF.week(page);
    ok('every button in the week is big enough, and nothing runs off the side', !(await small('.wklist')).length && !(await small('.planweek')).length && !(await small('.pwstick')).length && (await side())<=0, JSON.stringify([await small('.wklist'), await small('.planweek'), await side()]));

    /* ── B. the two buttons ───────────────────────────────────────────── */
    const two = await page.evaluate(()=>[...document.querySelectorAll('#pwStick button')].map(b=>{ const r=b.getBoundingClientRect(); return { id:b.id, t:b.textContent.replace(/\s+/g,' ').trim(), y:Math.round(r.top), x:Math.round(r.left) }; }));
    ok('Fill my week and Add to list are side by side over the bar, each with its number', two.map(x=>x.id).join()==='pwFill,pwToList' && two[0].y===two[1].y && /2 free dinners/.test(two[0].t) && /^Add to list\s?\d+ new items$/.test(two[1].t), JSON.stringify(two));
    await tap('#pwToList', 800); await tap('#smartConfirm', 900); await page.waitForTimeout(400); w = await week();
    ok('once the week is on the list: a tick on each meal, and Add to list is gone', w.every(x=>x.m.every(m=>/✓$/.test(m))) && !(await has('#pwToList')) && (await has('#pwFill')), JSON.stringify(w.map(x=>x.m))); await pic('week-added');
    /* SUPERSEDED by v4.11 (O: "save this week, clear this week, and that's it"): no sheet; the two are under the days */ ok('Save week and Clear week are under the days', (await has('.wkfoot #pwSave')) && (await has('.wkfoot #pwClear')) && !(await has('#pwMore')), '');

    /* ── C. the screen stays on ───────────────────────────────────────── */
    ok('on the week, nothing keeps the screen on', (await held())===0, String(await held()));
    await tap('.planday.today .pchip', 700); ok('a recipe open on Ingredients doesn\'t either', (await has('#ppSheet')) && (await held())===0, String(await held()));
    await tap('#ppMethod', 500); ok('open on Method, the screen is kept on', (await held())===1, String(await held())); await pic('method');
    await tap('#ppIng', 500); ok('…and given back on Ingredients', (await held())===0, String(await held())); await tap('#ppMethod', 500);

    /* ── D. Cook view ─────────────────────────────────────────────────── */
    const cb = await page.evaluate(()=>{ const b=document.querySelector('#rpCook').getBoundingClientRect(), s=document.querySelector('.rppart .ppsteps').getBoundingClientRect(); return b.bottom<=s.top && b.height>=48; });
    ok('Cook is above the method', cb, ''); await tap('#rpCook', 600); await pic('cook-1');
    const step = () => page.evaluate(()=>({ t:(document.querySelector('#ckText')||{textContent:''}).textContent.trim(), a:[...document.querySelectorAll('#ckText .ppamt')].map(x=>x.textContent), tm:[...document.querySelectorAll('.ckbig .cktimer')].map(x=>x.textContent.trim()), seg:(document.querySelector('.ckseg')||{getAttribute:()=>''}).getAttribute('aria-label'), then:(document.querySelector('.ckthen')||{textContent:''}).textContent.trim(), next:(document.querySelector('#ckNext')||{textContent:''}).textContent, back:(document.querySelector('#ckBack')||{}).disabled, fs:document.querySelector('#ckText')?parseFloat(getComputedStyle(document.querySelector('#ckText')).fontSize):0 }));
    let s = await step();
    ok('it opens on step 1, in large type, with its amounts in the words', s.seg==='Step 1 of 3' && s.t==='Warm the 2 tbsp olive oil and cook the 2 onion for 2 minutes.' && s.fs>=28 && s.back===true, JSON.stringify(s));
    ok('its time is one big button, not a second one in the words', s.tm.length===1 && /2 minutes/.test(s.tm[0]) && (await page.locator('#ckText .ptimer').count())===0, JSON.stringify(s.tm));
    ok('…it says what comes then, and that the screen stays on, which it does', s.then==='Then: Stir in the stock and simmer for 5 minutes.' && /Screen stays on/.test(await text('.ckbar')) && (await held())===1, s.then+' / '+(await text('.ckbar')));
    ok('it covers the whole screen, and every button is big enough', (await page.evaluate(()=>{ const r=document.querySelector('#ckView').getBoundingClientRect(); return r.top<=0 && r.left<=0 && r.bottom>=innerHeight && r.right>=innerWidth && document.elementFromPoint(195, innerHeight-40).closest('#ckView')!==null; })) && !(await small('#ckView')).length, JSON.stringify(await small('#ckView')));
    await tap('.ckbig .cktimer', 500); ok('the timer starts on a tap', /■ 2:00/.test((await step()).tm[0]), JSON.stringify((await step()).tm));
    await tap('#ckNext'); s = await step(); ok('Next is step 2', s.seg==='Step 2 of 3' && /125 ml/.test(s.a.join()) && s.back===false, JSON.stringify(s)); await pic('cook-2');
    ok('…with step 1\'s timer still in sight', (await texts('.ckstrip')).join()==='Step 1 timer2:00', JSON.stringify(await texts('.ckstrip')));
    await tap('.ckstrip'); s = await step(); ok('…and a tap on it goes back there', s.seg==='Step 1 of 3' && !(await has('.ckstrip')), JSON.stringify(s)); await tap('.ckbig .cktimer'); await tap('#ckNext');
    await tap('#ckIng'); ok('Ingredients open on a sheet, with their amounts', (await texts('#ckIngSheet .pping')).length===3 && /2 tbsp/.test(await text('#ckIngSheet')), await text('#ckIngSheet')); await pic('cook-ing'); await tap('#ckIngOk');
    await tap('#ckClose', 500); ok('closed, the recipe is there on its method, screen still kept on', !(await has('#ckView')) && (await has('#rpCook')) && (await held())===1, String(await held()));
    await tap('#rpCook', 500); ok('…and Cook opens where it was left', (await step()).seg==='Step 2 of 3', (await step()).seg);
    await tap('#ckNext'); s = await step(); ok('the last step says so, and its button is Finish', s.then==='Last step' && s.next==='Finish', JSON.stringify(s));
    await tap('#ckNext', 600); await pic('cook-done'); ok('Finish says the dish is ready and keeps the day', /Shakshuka is ready/.test(await text('.ckfin')) && /Marked as cooked today/.test(await text('.ckfin')) && (await rec('r1')).cooked==='2026-12-29', JSON.stringify((await rec('r1')).cooked));
    await tap('#ckBack'); ok('Back takes that away, and is on the last step', !(await rec('r1')).cooked && (await step()).seg==='Step 3 of 3', JSON.stringify((await rec('r1')).cooked)); await tap('#ckNext', 500);
    await tap('#ckDone', 500); ok('Done is back on the recipe', !(await has('#ckView')) && (await has('#ppSheet')), '');
    await tap('#rpCook', 500); ok('…and the next time it starts at step 1', (await step()).seg==='Step 1 of 3', (await step()).seg); await page.keyboard.press('Escape'); await page.waitForTimeout(400); ok('Escape closes it', !(await has('#ckView')) && (await has('#ppSheet')), '');
    await tap('#lbBack', 500); ok('leaving the recipe gives the screen back', (await held())===0, String(await held()));
    await tap('#pvRecipes', 600); await RF.editRecipe(page, 'Shakshuka'); await page.locator('.rptabs [id$="Method"]').click(); await page.waitForTimeout(400); ok('while a recipe is edited Cook is greyed, and the screen may go off', !(await has('#rpCook')) && (await has('.rpcook[disabled]')) && (await held())===0, String(await held()));
    await page.locator('#paName').fill('Shakshuka two'); await tap('#paGo', 700); ok('an edit keeps the day it was cooked', (await rec('r1')).cooked==='2026-12-29' && (await rec('r1')).name==='Shakshuka two', JSON.stringify((await rec('r1')).cooked)); await tap('#lbBack', 500);
    await tap('[data-propen="r6"]', 600); await tap('#lbMethod'); await tap('#rpCook', 500);
    const lg = await page.evaluate(()=>{ const b=document.querySelector('.ckbig'), t=document.querySelector('#ckText'); b.scrollTop=0; const first=t.getBoundingClientRect().top>=b.getBoundingClientRect().top-1; b.scrollTop=99999; const last=t.getBoundingClientRect().bottom<=b.getBoundingClientRect().bottom+1; return { first, last, over:b.scrollHeight>b.clientHeight, nav:document.querySelector('#ckNext').getBoundingClientRect().bottom<=innerHeight }; });
    ok('a very long step can be read from its first word to its last, with Next still there', lg.first && lg.last && lg.nav, JSON.stringify(lg)); await pic('cook-long'); await tap('#ckClose'); await tap('#lbBack', 500);
    await RF.ideas(page); await tap('[data-libopen="lib-chinese-beef-and-broccoli"]', 600); await tap('#lbMethod'); await tap('#rpCook', 500); const nr = (await plan()).recipes.length;
    for(let i=0;i<8;i++) await tap('#ckNext', 150); ok('a Library recipe can be cooked without saving it, and nothing is kept', /is ready/.test(await text('.ckfin')) && !/Marked/.test(await text('.ckfin')) && (await plan()).recipes.length===nr, await text('.ckfin'));
    await tap('#ckDone'); await tap('#lbBack', 500); await ctx.close();

    /* ── E. the sort button ───────────────────────────────────────────── */
    await open(); const OWN = s => page.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>!e.closest('#libList, .rwslide')).map(e=>e.textContent.replace(/\s+/g,' ').trim()), s), names = () => OWN('#prList .rwt b'), agos = async () => (await OWN('#prList .rwt small')).map(x=>x.split(' · ').pop().replace(/^t/, 'T')).filter(x=>/ago$|^This week$|^Coming up$|^Not planned yet$|^Last week$/.test(x)) /* v4.11: under the name, as the photo has the one + */; /* SUPERSEDED by v4.11 (O, "Recipes as one page"): the ideas are on the same page, under your own; only your own are read here */ 
    ok('Saved starts in today\'s order, the most planned first, with its bookmarks', (await names())[0]==='Shakshuka' && (await names())[1]==='Fish tacos' && !(await agos()).length && (await has('#prList .rwsaved')), JSON.stringify(await names()));
    ok('the sort button is beside Search and says its order', (await page.getAttribute('#prSort','aria-label'))==='Sort: Most planned' && await page.evaluate(()=>{ const a=document.querySelector('.rwq').getBoundingClientRect(), b=document.querySelector('#prSort').getBoundingClientRect(), c=document.querySelector('#prNew').getBoundingClientRect(); return a.right<=b.left && b.right<=c.left && Math.abs(a.top-b.top)<2 && a.width>=100; }), '');
    await tap('#prSort'); ok('it opens its orders, the one in use ticked', (await texts('.rwsortm button')).join()==='Not had lately,Most planned,Newest,Oldest,A to Z' /* v4.11: Longest ago renamed; Newest and Oldest new */ && (await text('.rwsortm [aria-checked="true"]'))==='Most planned', JSON.stringify(await texts('.rwsortm button'))); await pic('sort-menu');
    await page.mouse.click(60, 600); await page.waitForTimeout(300); ok('a tap beside it closes it and opens nothing', !(await has('.rwsortm')) && !(await has('.rpage')), '');
    await tap('#prSort'); await tap('[data-prsort="old"]', 500); await pic('sorted'); const o1 = await names(), a1 = await agos();
    ok('Not had lately (SUPERSEDED by v4.11: Longest ago): the last day planned decides; then coming up; then never planned', o1.join()==='Moussaka,Old favourite,Butter chicken,Fish tacos,Shakshuka,Goulash,Never tried', JSON.stringify(o1));
    ok('…and each tile says how long it has been', a1[0]==='11 weeks ago' && a1.slice(1,5).every(x=>x==='This week') && a1[5]==='Coming up' && a1[6]==='Not planned yet', JSON.stringify(a1));
    await page.fill('#prSearch','ta'); await page.waitForTimeout(400); ok('the search keeps the order', (await names()).join()==='Fish tacos', JSON.stringify(await names())); await page.fill('#prSearch',''); await page.waitForTimeout(300);
    await page.reload({ waitUntil:'domcontentloaded' }); await page.waitForTimeout(1600); await tap('#planNav, #pvRecipes', 1000); ok('the choice is remembered', (await names())[0]==='Moussaka' && (await page.getAttribute('#prSort','aria-label'))==='Sort: Not had lately', JSON.stringify(await names()));
    await tap('#prSort'); await tap('[data-prsort="az"]', 500); ok('A to Z is A to Z', (await names()).join()===[...(await names())].sort().join() && (await names()).length===7, JSON.stringify(await names()));
    /* v4.11 (O: "newest, oldest … when you have the newer recipe, you want to show it on top"): by when each came to the Library */
    const ids = async () => (await plan()).recipes.filter(r=>!r.hid).map(r=>r.name), was = await ids(); await tap('#prSort'); await tap('[data-prsort="new"]', 500);
    ok('Newest: the last one added is first', (await names()).join()===[...was].reverse().join() && (await page.getAttribute('#prSort','aria-label'))==='Sort: Newest', JSON.stringify([await names(), was]));
    await tap('#prSort'); await tap('[data-prsort="first"]', 500); ok('Oldest: the other way round', (await names()).join()===was.join(), JSON.stringify(await names()));
    await RF.editRecipe(page, was[1]); await page.locator('#paName').fill(was[1]+' again'); await tap('#paGo', 700); await tap('#lbBack', 500);
    ok('…and editing a recipe leaves it where it was', (await ids()).join()===was.map((n,i)=>i===1 ? n+' again' : n).join() && (await names())[1]===was[1]+' again', JSON.stringify([await ids(), await names()]));
    const src = fs.readFileSync(path.join(__dirname,'../../js/app.js'),'utf8'); ok('the choice is in both exclusion lists', (src.match(/ml_recby\$\|/g)||[]).length===2, ''); await ctx.close();

    /* ── C again. the setting ─────────────────────────────────────────── */
    await open({ more:'localStorage.setItem("ml_wakelock","0");' }); await tap('[data-propen="r1"]', 600); await tap('#lbMethod', 500); await tap('#rpCook', 500);
    ok('with Keep screen on off, nothing asks for it and Cook view doesn\'t claim it', (await page.evaluate(()=>window.__wl.req))===0 && !/Screen stays on/.test(await text('.ckbar')), await text('.ckbar')); await ctx.close();

    /* ── F. French, narrow, dark ──────────────────────────────────────── */
    await open({ size:{width:320,height:640}, more:'localStorage.setItem("ml_lang","fr"); localStorage.setItem("ml_theme","dark"); localStorage.setItem("ml_recby","old");' });
    ok('French: the tiles and the sort button fit a narrow phone', (await side())<=0 && !(await cut('.rwago, .rwadd')).length, JSON.stringify([await side(), await cut('.rwago, .rwadd'), await agos()])); await pic('fr-sorted');
    await RF.week(page); await pic('fr-week'); ok('…so does the week', (await side())<=0 && !(await cut('.pdname, .pddate, .pwstick button, .pwstick span, .pwstick small')).length && (await week())[0].n==='Auj.', JSON.stringify([await side(), await cut('.pdname, .pddate, .pwstick button, .pwstick span, .pwstick small'), (await week())[0]]));
    await tap('.planday.today .pchip', 600); await tap('#ppMethod'); await tap('#rpCook', 500); await pic('fr-cook'); ok('…and Cook view, with no English in it', (await side())<=0 && !(await cut('.cknav button, .cktimer')).length && !/Next|Back|Then|Step|Screen/.test(await page.evaluate(()=>{ const v=document.querySelector('#ckView'); return v.textContent+' '+[...v.querySelectorAll('[aria-label]')].map(x=>x.getAttribute('aria-label')).join(' ').replace(/Stop the|Start a/g,'BAD'); })), await text('.cknav'));
    await ctx.close();
  }catch(e){ ok('the suite ran to the end', false, e.message.slice(0,400)); if(out) try{ await page.screenshot({ path:shot('stopped') }); }catch(x){} }
  ok('no console errors anywhere in the run', errors.length===0, errors.join(' | '));
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
