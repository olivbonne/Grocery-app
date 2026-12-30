/* v3.60 — the rest of the Plan redesign: this week's past days fold into one line, the week strip's own ⋯ is gone (the
   header ⋯ › Saved plans opens the same sheet), an empty day still to come offers "+ Dinner", Your recipes opens the Recipes
   view, and meal chips and "+ Dinner" are 44 px.

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Thursday 24 Dec 2026, so three days are past):
   - this week shows Thursday to Sunday, with one line above them, "Mon – Wed · 2 meals ▸"; a tap opens Monday to Wednesday
     (dimmed, Tuesday says "Nothing planned") and a second tap folds them again;
   - Friday (empty) and Saturday (breakfast, no dinner) offer "+ Dinner"; Thursday (dinner) and Sunday (a meal with no time
     of day) do not; no day still to come says "Nothing planned";
   - next week has no folded line and every empty day offers "+ Dinner"; last week has no folded line, no "+ Dinner", and
     each day says "Nothing planned";
   - the week strip is ‹, the week, › and nothing else; the header ⋯ › Saved plans opens the week sheet, whose Your recipes
     opens the Recipes view (not a sheet);
   - the add sheet's "Recipes ›" opens the Recipes view too;
   - meal chips and "+ Dinner" are at least 44 px tall.

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.60: drive the real control; the seed is only a precondition.
   - v1.91: assert WHICH value appeared, never merely that something appeared.
   - v2.00: addInitScript re-runs on every navigation, so the seed returns early once seeded.
   - v3.60: past days depend on the weekday; the browser's clock is fixed so this suite means the same on every day. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);

const seed = `(() => {
  if(localStorage.getItem("ml_me")) return;
  const days={
    "2026-12-21":[{id:"a1",kind:"food",name:"pasta",emoji:"",cat:"others",rid:"",slot:"dinner",serves:0}],
    "2026-12-23":[{id:"a2",kind:"food",name:"soup",emoji:"",cat:"others",rid:"",slot:"lunch",serves:0}],
    "2026-12-24":[{id:"a3",kind:"recipe",name:"Curry",emoji:"",cat:"",rid:"r1",slot:"dinner",serves:0}],
    "2026-12-26":[{id:"a4",kind:"food",name:"pancakes",emoji:"",cat:"others",rid:"",slot:"breakfast",serves:0}],
    "2026-12-27":[{id:"a5",kind:"food",name:"roast",emoji:"",cat:"others",rid:"",serves:0}] };
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    plan:{ days, saved:[], recipes:[
      {id:"r1",name:"Curry",emoji:"",servings:4,src:"",steps:["Cook."],ing:[{name:"rice",cat:"",qty:1,weight:""}]},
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
  ok('the new words have their French', ['"Show past days"','"Hide past days"'].every(k=>fr.includes(k+':')), '');

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));   // Thursday 24 Dec 2026, midday
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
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
  const week = ()=>page.evaluate(()=>({
    fold: (()=>{ const b=document.querySelector('#pdPast'); return b ? { text:b.textContent.replace(/\s+/g,' ').trim(), open:b.getAttribute('aria-expanded') } : null; })(),
    days:[...document.querySelectorAll('.planday')].map(d=>({ day:(d.querySelector('.pdname')||{}).textContent||'', past:d.classList.contains('past'),
      meals:[...d.querySelectorAll('.pchip')].map(c=>(c.querySelector('.pcname')||c).textContent.trim()),
      ghost:!!d.querySelector('.pghost'), empty:!!d.querySelector('.pdempty') })) }));

  try{
    ok('precondition: the page\'s clock reads Thursday 24 Dec', (await page.evaluate(()=>{ const d=new Date(); return d.getDay()===4 && d.getDate()===24; })), '');
    await tap('#planNav, #pvRecipes'); await require('./_recipe-form.js').week(page);

    /* ── A. this week's past days fold into one line ───────────────────── */
    let w = await week();
    ok('this week shows Thursday to Sunday under one folded line', w.days.map(d=>d.day).join()==='Today,Fri,Sat,Sun' && !w.days.some(d=>d.past) /* SUPERSEDED by v3.88 (O's picks, the week as a simple list): today's row says Today */, JSON.stringify(w.days.map(d=>d.day)));
    ok('…which reads "Mon – Wed · 2 meals ▸", closed', w.fold && w.fold.text==='Mon – Wed · 2 meals▸' && w.fold.open==='false', JSON.stringify(w.fold));
    /* SUPERSEDED by v3.88 (O's picks, the week as a simple list): today comes first, and the days already gone are after Sunday. */
    const under = () => page.evaluate(()=>{ const b=document.querySelector('#pdPast').getBoundingClientRect(), y=s=>[...document.querySelectorAll(s)].map(d=>d.getBoundingClientRect());
      return y('.planday:not(.past)').every(r=>r.bottom<=b.top+1) && y('.planday.past').every(r=>r.top>=b.bottom-1); });
    ok('…and sits under the days', await under(), '');
    await tap('#pdPast');
    w = await week();
    ok('a tap opens Monday to Wednesday, dimmed, under that line', (await under()) && w.days.map(d=>d.day).join()==='Mon,Tue,Wed,Today,Fri,Sat,Sun' && w.days.slice(0,3).every(d=>d.past) && w.fold && w.fold.open==='true' && /▾$/.test(w.fold.text), JSON.stringify(w));
    ok('…Monday keeps its meal, Tuesday says "Nothing planned", and no past day offers "+ Dinner"', w.days[0].meals.join()==='Pasta' && w.days[1].empty && !w.days.slice(0,3).some(d=>d.ghost), JSON.stringify(w.days.slice(0,3)));
    await tap('#pdPast');
    w = await week();
    ok('a second tap folds them again', w.days.length===4 && w.fold && w.fold.open==='false', JSON.stringify(w.days.map(d=>d.day)));

    /* ── B. "+ Dinner" on days still to come ───────────────────────────── */
    ok('Friday (empty) and Saturday (breakfast only) offer "+ Dinner"; Thursday (dinner) and Sunday (no time of day) do not',
       JSON.stringify(w.days.map(d=>d.ghost))==='[false,true,true,false]', JSON.stringify(w.days));
    ok('…and no day still to come says "Nothing planned"', !w.days.some(d=>d.empty), JSON.stringify(w.days));
    const sz = await page.evaluate(()=>({ chip:Math.min(...[...document.querySelectorAll('.planday .pchip')].map(c=>c.getBoundingClientRect().height)),
      ghost:Math.min(...[...document.querySelectorAll('.planday .pghost')].map(c=>c.getBoundingClientRect().height)) }));
    ok('meal chips and "+ Dinner" are at least 44 px tall', sz.chip>=44 && sz.ghost>=44, JSON.stringify(sz));

    /* ── C. other weeks ────────────────────────────────────────────────── */
    await tap('#pwNext');
    w = await week();
    ok('next week: no folded line, seven days, each empty one offering "+ Dinner"', !w.fold && w.days.length===7 && w.days.every(d=>d.ghost && !d.empty), JSON.stringify(w));
    await tap('#pwPrev'); await tap('#pwPrev');
    w = await week();
    ok('last week: no folded line, no "+ Dinner", and each day says "Nothing planned"', !w.fold && w.days.length===7 && w.days.every(d=>!d.ghost && d.empty), JSON.stringify(w));
    await tap('#pwNow');

    /* ── D. the week strip, the week sheet and Your recipes ────────────── */
    const strip = await page.evaluate(()=>[...document.querySelectorAll('.planweek button')].map(b=>b.id));
    ok('the week strip is ‹, the week and › — its own ⋯ is gone', JSON.stringify(strip)==='["pwPrev","pwNow","pwNext"]', JSON.stringify(strip));
    /* SUPERSEDED by v4.11 (O: "save this week, clear this week, and that's it"): Save week and Clear week are on the page, under the days */ 
    const rb = await page.evaluate(()=>{ const b=document.querySelector('#pwRecipes'); return b ? b.textContent.trim() : null; });
    ok('the week\'s own things are Save week and Clear week, and no more', rb===null && await has('#pwSave') && await has('#pwClear'), String(rb));
    await tap('#pvRecipes');
    const rv = await page.evaluate(()=>({ sel:(document.querySelector('#pvRecipes')||{getAttribute:()=>null}).getAttribute('aria-selected'), sheet:!!document.querySelector('.sheet-bg'),
      rows:[...document.querySelectorAll('#prList .rwt b')].filter(e=>!e.closest('#libList, .rwslide')).map(b=>b.textContent.trim()).sort() }));
    ok('…which opens the Recipes view, not a sheet', rv.sel==='true' && !rv.sheet && JSON.stringify(rv.rows)==='["Curry","Lemon tart"]', JSON.stringify(rv));
    await tap('#pvWeek');

    /* ── E. the add sheet's way to the Recipes view ────────────────────── */
    /* SUPERSEDED by v3.63: "+ Dinner" opens Recipes picking for its day; its Add recipe opens the add sheet */
    await tap('.pghost'); await require('./_recipe-form.js').add(page);
    ok('precondition: "+ Dinner" opens the add sheet', await has('#paSheet'), '');
    /* SUPERSEDED by v3.66 (O's ask): the add sheet has no Your recipes fold and no "Recipes ›"; it opens over the Recipes view */
    ok('…which no longer carries "Recipes ›"', !(await has('#paRecView')), '');
    await page.evaluate(()=>{ const b=document.querySelector('#paBg'); if(b) b.click(); }); await page.waitForTimeout(500);
    await tap('#pvRecipes');
    ok('…and the Recipes view is one tap away', (await page.getAttribute('#pvRecipes','aria-selected'))==='true', '');
    await tap('#pvWeek');
    if(out) await page.screenshot({ path: out });
  }catch(e){ ok('the suite ran to the end', false, e.message); }

  ok('no console errors anywhere in the run', errors.length===0, errors.join(' | '));
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
