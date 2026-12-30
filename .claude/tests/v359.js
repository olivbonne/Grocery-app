/* v3.59 — the Plan redesign: Week | Recipes, where the week stands, Tonight, the sticky add button, on-the-list ticks, the
   "+ Dinner" gap, a shorter meal sheet, and the Recipes view.

   WHAT THESE CHECKS HAVE TO PROVE:
   - the page opens on Week (a Week | Recipes switch at the top);
   - a line under the week says how many meals and which days are free, and how many meals are on the list (none yet);
   - the sticky button says how many review rows are new and opens the week's review; once they are added it goes quiet,
     the line reads "All on the list" and each meal carries a tick;
   - days before today are marked as past; today, with lunch but no dinner, shows "+ Dinner", which opens the add sheet;
   - Tonight shows today's meal with Method and Ingredients; Method opens the meal sheet on its steps;
   - the meal sheet has one "Move or copy" row that opens the days (Move first; Copy one tap away);
   - Recipes lists every recipe with how often and how lately it was planned; the search narrows it; Plan it opens the shown
     week's days and plans the recipe on the day tapped (with Undo); a tap on a recipe opens Edit recipe with its course.

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.60: drive the real control; the seed is only a precondition.
   - v1.86: dismiss whatever is open before opening the next thing.
   - v1.91: assert WHICH value appeared, never merely that something appeared.
   - v2.00: addInitScript re-runs on every navigation, so the seed returns early once seeded.
   - v3.59: the week's days depend on the weekday the suite runs on: expectations are computed from today, not fixed. */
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
  const key=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
  const today=new Date(); today.setHours(0,0,0,0);
  const mon=new Date(today); mon.setDate(mon.getDate()-((mon.getDay()+6)%7));
  const days={};
  days[key(today)]=[{id:"e1",kind:"recipe",name:"Leek stew",emoji:"",cat:"",rid:"r1",slot:"lunch",serves:0}];
  const other = today.getDay()===1 ? new Date(mon.getTime()+86400000) : mon;   // never today: today has lunch only
  const m=key(other); (days[m]=days[m]||[]).push({id:"e2",kind:"food",name:"pizza",emoji:"",cat:"others",rid:"",slot:"dinner",serves:0});
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    plan:{ days, saved:[], recipes:[
      {id:"r1",name:"Leek stew",emoji:"",servings:4,src:"https://example.com/soup",steps:["Chop the leeks.","Simmer in the stock."],ing:[{name:"leeks",cat:"",qty:2,weight:""},{name:"stock",cat:"",qty:1,weight:"1 l"}]},
      {id:"r2",name:"Lemon tart",emoji:"",servings:6,src:"",steps:[],course:"dessert",ing:[{name:"lemons",cat:"",qty:3,weight:""}]} ] } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
})()`;

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[];
  const fr = fs.readFileSync(path.join(ROOT,'js','i18n.js'),'utf8');
  ok('the new words have their French', ['"Recipes"',/* SUPERSEDED by v3.88 (O's picks, the week as a simple list): Tonight, the line of totals and the long button are gone; their words went with them */ '"Add to list"','"{n} new items"','"1 new item"','"Move or copy to another day"','"Search"'   /* v3.86: shorter, beside Add recipe */,'"Plan it"'].every(k=>fr.includes(k+':')), '');

  const now = new Date(), idx = (now.getDay()+6)%7;   // today's place in the week, Monday = 0
  const key = x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
  const todayK = key(now), mealsN = 2, freeN = 5;

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text();
    if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
  page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
  await page.addInitScript(seed);
  await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1600);
  const tap0 = async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||600); };
  /* SUPERSEDED by v3.60: on this week the days before today fold into one line (the household's Plan redesign). Still
     protected: these checks open that line after each tap, so every day of the week is on the page as before. */
  const openPast = async()=>{ const did = await page.evaluate(()=>{ const b=document.querySelector('#pdPast[aria-expanded="false"]');
    if(b && !document.querySelector('.sheet-bg')){ b.click(); return true; } return false; }).catch(()=>false); if(did) await page.waitForTimeout(300); };
  const tap = async(...a)=>{ const r = await tap0(...a); await openPast(); return r; };
  const has = sel=>page.evaluate(s=>!!document.querySelector(s), sel);
  const txt = sel=>page.evaluate(s=>{ const e=document.querySelector(s); return e ? e.textContent.replace(/\s+/g,' ').trim() : null; }, sel);
  const closeSheet = async id=>{ await page.evaluate(i=>{ const b=document.querySelector(i); if(b) b.click(); }, id); await page.waitForTimeout(500); };
  const plan = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan);

  try{
    await tap('#planNav, #pvRecipes'); await require('./_recipe-form.js').week(page);
    /* ── A. Week | Recipes ─────────────────────────────────────────────── */
    ok('the Plan page opens on Week, with a Week | Recipes switch', (await page.getAttribute('#pvWeek','aria-selected'))==='true' && (await has('#pvRecipes')), '');

    /* ── B. where the week stands, the sticky button ───────────────────── */
    /* SUPERSEDED by v3.88 (O's picks, the week as a simple list): no line of totals; the button says Add to list, with how many. Still protects: the count is right and the button stays in reach. */
    const s1 = await page.evaluate(()=>({ l:!!document.querySelector('.plansum'), btn:(document.querySelector('#planAddFab .plusn')||{}).textContent, say:document.querySelector('#planAddFab').getAttribute('aria-label') }));
    ok('the week has no line of totals', !s1.l, JSON.stringify(s1));
    /* SUPERSEDED by v3.94 (O's pick A for Week): it is in the round +, whose number says how much is new */ ok('the + says how much is new (leeks, stock, pizza)', s1.btn==='3' && s1.say==='Plan the week, 3 new items', JSON.stringify(s1));
    await require('./_recipe-form.js').weekWay(page, 'list');
    const rows = await page.evaluate(()=>[...document.querySelectorAll('.smartchip .smartchip-name')].length);
    ok('…and opens the week\'s review', rows===3, String(rows));
    await tap('#smartConfirm', 900);
    /* SUPERSEDED by v3.88 (O's picks, the week as a simple list): with everything on the list the button goes, and the ticks say it. */
    const s2 = await page.evaluate(()=>({ btn:!!document.querySelector('.plusn'), ticks:document.querySelectorAll('.pchip.sent .pctick').length }));
    ok('once added: a tick on each meal, and no number left', !s2.btn && s2.ticks===2, JSON.stringify(s2));
    await page.evaluate(()=>{ const b=document.getElementById('undoBtn'); });

    /* ── C. past days, the "+ Dinner" gap ──────────────────────────────── */
    const c1 = await page.evaluate(k=>({ past:document.querySelectorAll('.planday.past').length, ghost:!!document.querySelector(`.pghost[data-pdg="${k}"]`) }), todayK);
    ok('the days before today are marked as past', c1.past===idx, JSON.stringify(c1));
    ok('today has lunch but no dinner: it shows "+ Dinner"', c1.ghost, JSON.stringify(c1));
    /* SUPERSEDED by v3.63: "+ Dinner" opens Recipes to pick for that day; its Add recipe opens the add sheet */
    await tap(`.pghost[data-pdg="${todayK}"]`); await require('./_recipe-form.js').add(page);
    ok('…which opens the add sheet for that day', await has('#paSheet'), '');
    await closeSheet('#paBg');

    /* ── D. Tonight ────────────────────────────────────────────────────── */
    /* SUPERSEDED by v3.88 (O's picks, the week as a simple list): no Tonight box; today's day is marked, and its meal opens the same three. */
    const d1 = await page.evaluate(()=>({ box:!!document.querySelector('.ptonight'), n:[...document.querySelectorAll('.planday.today .pcname')].map(x=>x.textContent.trim()) }));
    ok('today\'s meal is on today\'s row, and the Tonight box is gone', !d1.box && d1.n.join()==='Leek stew', JSON.stringify(d1));
    await tap('.planday.today .pchip'); await tap('#ppMethod');
    const d2 = await page.evaluate(()=>[...document.querySelectorAll('#ppSheet .ppsteps li')].map(l=>l.textContent));
    /* SUPERSEDED by v3.79 (O's ask): a step carries the amount of what it uses. Still protects: Method opens on the steps, every word there */
    ok('Method opens the meal sheet on its steps', d2.length===2 && d2[0]==='Chop the 2 leeks.' && d2[1]==='Simmer in the 1 l stock.', JSON.stringify(d2));

    /* ── E. the meal sheet ─────────────────────────────────────────────── */
    /* SUPERSEDED by v3.71 (O's ask, one recipe view everywhere): the course is a button on it now; its choices show only when it is tapped. */
    /* SUPERSEDED by v3.86 (O's picks, the new recipe page): the day and the meal are on the sheet behind the Plan button, which names them */
    ok('a planned meal shows no picker until its day is tapped', !(await has('#ppSheet .slotseg')) && !(await has('[data-rdday]')) && (await has('#rpDay')), '');
    await tap('#rpDay');
    const e1 = await page.evaluate(()=>({ days:document.querySelectorAll('[data-rdday]').length, meals:document.querySelectorAll('[data-rdslot]').length, btn:['#rdGo','#rdCopy','#rdRemove'].map(x=>(document.querySelector(x)||{textContent:''}).textContent.trim()) }));
    ok('…which opens the days and four meals, to move, copy or remove', e1.days>=84 /* SUPERSEDED by v4.01: twelve weeks and more in one row */ && e1.meals===4 && e1.btn[1]==='Copy instead' && e1.btn[2]==='Remove from day', JSON.stringify(e1));
    await tap('#rdCancel');
    if(out) await page.screenshot({ path: out });
    await closeSheet('#ppBg');

    /* ── F. Recipes ────────────────────────────────────────────────────── */
    await tap('#pvRecipes');
    const f1 = await page.evaluate(()=>[...document.querySelectorAll('#prList .rwt')].filter(e=>!e.closest('#libList, .rwslide')).map(b=>b.querySelector('b').textContent+' | '+b.querySelector('small').textContent));
    ok('Recipes lists each recipe with how often and how lately it was planned', f1.length===2 && f1[0]==='Leek stew | planned 1×' && f1[1]==='Lemon tart | not planned yet' /* SUPERSEDED by v3.68: a card has room for how often; how lately is on the recipe's page, below */, JSON.stringify(f1));
    await page.fill('#prSearch', 'lem'); await page.waitForTimeout(400);
    const f2 = await page.evaluate(()=>/* SUPERSEDED by v4.11 (O, "Recipes as one page"): the ideas are on the same page, under your own; only your own are read here */ [...document.querySelectorAll('#prList .rwt b')].filter(e=>!e.closest('#libList, .rwslide')).map(b=>b.textContent));
    ok('the search narrows the list as you type', JSON.stringify(f2)==='["Lemon tart"]', JSON.stringify(f2));
    await tap('[data-prdays="r2"]');
    const f3 = await page.evaluate(()=>document.querySelectorAll('#rdSheet [data-rdday]').length);
    ok('the calendar button on a card opens the days, today first', f3===84 /* SUPERSEDED by v4.01: twelve weeks and more in one row */ && (await page.locator('[data-rdday]').first().getAttribute('data-rdday'))===todayK, String(f3));
    await RF.planOn(page, todayK);
    const p1 = await plan();
    ok('…and plans the recipe on the day tapped, with Undo', (p1.days[todayK]||[]).some(e=>e.rid==='r2') && (await has('#undoBtn')), JSON.stringify(p1.days[todayK]));
    await page.fill('#prSearch', ''); await page.waitForTimeout(300);
    await tap('[data-propen="r1"]');
    ok('a recipe\'s page says how often and how lately it was planned', /Main · planned 1× · this week/.test(await page.locator('#lbSheet').textContent()), '');
    await RF.openEdit(page); await page.waitForTimeout(700);
    const f4 = await page.evaluate(()=>({ head:(document.querySelector('#lbSheet.editing')||{getAttribute:()=>''}).getAttribute('aria-label'), course:document.querySelectorAll('#lbSheet.editing [data-pacourse]').length, name:(document.getElementById('paName')||{}).value }));
    ok('Edit on a recipe\'s page opens Edit recipe, where its course is chosen', /Edit recipe/.test(f4.head) && f4.course===4 && f4.name==='Leek stew', JSON.stringify(f4));
    await tap('#edCancel'); await tap('#lbBack');
    await tap('#pvWeek');
    ok('…and Week comes back', (await page.getAttribute('#pvWeek','aria-selected'))==='true' && (await page.locator('.planday').count())===7, '');
  }catch(e){ ok('the suite ran to the end', false, e.message); }

  ok('no console errors anywhere in the run', errors.length===0, errors.join(' | '));
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
