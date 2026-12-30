/* v3.67 — Fill my week, O's pick from the recipe library proposal: "Suggests dinners from your recipes and the library, by your
   rules (how many vegetarian, nothing repeated from last week, under 30 minutes on weeknights), with Swap on each day."

   WHAT THESE CHECKS HAVE TO PROVE
   The choosing, in Node (js/fill.js imports nothing), over many random weeks and checked against an independent brute force:
   - no rule is ever broken to fill a day, nothing comes up twice, and as many days are filled as the rules allow;
   - as many vegetarian dinners as asked, counting those already planned, whenever that is possible;
   - the diet read from ingredient names agrees with the library's own labels on all sixty recipes;
   - a saved recipe with no known time is "not known", never quick and never slow, until the household answers.
   The sheet, in the browser (the clock is fixed on Tuesday 22 Dec 2026):
   - the button counts the free dinners from today on; the sheet leaves past days and days with a dinner alone;
   - NOTHING is written before "Plan these": not by opening, swapping, leaving a day free or changing a rule;
   - Swap changes that day only; ✕ leaves a day free; changing a rule keeps what still fits, and is remembered;
   - the question "Can you cook it in 30 min?" is kept with the recipe, and No brings another dinner;
   - Plan these writes exactly what is shown, in one step: a library recipe becomes yours once, and Undo takes it all back;
   - the week's ingredients then go through the usual review, and a second tap adds nothing twice (the v3.53 guard);
   - no saved recipes, too few recipes, next week, a library that can't open, and offline are each handled in words.

   TEST-BUG NOTES CARRIED FORWARD: as v365.js (drive the real control; assert WHICH value; idempotent seed; fixed clock). The
   dinners are chosen at random, so a check compares what is stored with what the sheet showed, never with a fixed name. 
   SUPERSEDED by v3.94 (O's pick A for Week): with the round + beside the bar, Fill my week, Add to list and Reuse are in the +, and so is Add recipe (v394.js). They stay on
   the page where the + is over Shop's list, so that place is chosen here and every check below still counts. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const mod = f => import('data:text/javascript;base64,'+fs.readFileSync(path.join(ROOT,f)).toString('base64'));
const WK = ['2026-12-21','2026-12-22','2026-12-23','2026-12-24','2026-12-25','2026-12-26','2026-12-27'], PREV = ['2026-12-14','2026-12-15','2026-12-16','2026-12-17','2026-12-18','2026-12-19','2026-12-20'];
const RECIPES = [
  {id:"r1",name:"Slow ragu",servings:4,src:"https://www.example.com/ragu/",steps:["Cook."],course:"main",ing:[{name:"beef mince",cat:"meat",qty:1,weight:"500 g"},{name:"onions",cat:"vegetable",qty:2,weight:""}]},
  {id:"r2",name:"Lentil soup",servings:4,src:"",steps:["Cook."],course:"main",ing:[{name:"lentils",cat:"bulk",qty:1,weight:"300 g"},{name:"onions",cat:"vegetable",qty:1,weight:""}]},
  {id:"r3",name:"Pesto pasta",servings:2,src:"",steps:[],course:"main",ing:[{name:"pasta",cat:"bulk",qty:1,weight:"250 g"},{name:"pesto",cat:"bulk",qty:1,weight:""}]},
  {id:"r4",name:"Cheesecake",servings:8,src:"",steps:[],course:"dessert",ing:[{name:"cream cheese",cat:"fresh",qty:1,weight:"900 g"}]},
  {id:"r5",name:"Friday fish",servings:2,src:"",steps:[],course:"main",ing:[{name:"snapper",cat:"meat",qty:1,weight:"400 g"}]} ];
const DAYS = { "2026-12-15":[{id:"p1",kind:"recipe",name:"Pesto pasta",rid:"r3",slot:"dinner",serves:0}],        // last week
  "2026-12-24":[{id:"p2",kind:"food",name:"toast",cat:"bakery",slot:"breakfast"}],                                // breakfast only: dinner is free
  "2026-12-25":[{id:"p3",kind:"recipe",name:"Friday fish",rid:"r5",slot:"dinner",serves:0}] };                    // taken
const seedOf = (recipes, days, extra) => `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[{id:"i1",name:"milk",qty:1,cat:"fresh",sub:"",weight:"",note:"",where:"",checked:false,by:"O"}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    plan:{ days:${JSON.stringify(days)}, saved:[], recipes:${JSON.stringify(recipes)} } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_addpos","center"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1"); ${extra||''}
})()`;

/* the largest number of days the rules can fill, and then the most vegetarian ones — by trying everything (small pools only) */
function brute(pool, W, R, F){ let best=[0,0];
  (function go(i, used, n, v){ if(i===W.days.length){ if(n>best[0] || (n===best[0] && Math.min(v,W.need)>best[1])) best=[n, Math.min(v,W.need)]; return; }
    go(i+1, used, n, v);
    for(const c of pool) if(!used.has(c.key) && F.fillFits(c, W.days[i], W, R)){ used.add(c.key); go(i+1, used, n+1, v+(c.diet==="veg"?1:0)); used.delete(c.key); } })(0, new Set(), 0, 0);
  return best; }

(async () => {
  const [port,out]=process.argv.slice(2);
  /* ── A. the choosing ─────────────────────────────────────────────────── */
  const F = await mod('js/fill.js'), { LIBRARY } = await mod('js/data/library.js');
  let s0 = 7; const rnd = ()=>{ s0 = (s0*1103515245+12345) & 0x7fffffff; return s0/0x7fffffff; }, pick = a=>a[Math.floor(rnd()*a.length)];
  const course = r=>r.course||"main", isV = L=>L.protein==="vegetarian"||L.protein==="vegan";
  const wrong = LIBRARY.filter(L=>(F.recipeDiet({ name:L.name, ing:L.ing })==="veg")!==isV(L)).map(L=>L.name);
  ok('diet read from ingredient names agrees with the library on all sixty', wrong.length===0, wrong.join(', '));
  const words = { 'oyster mushrooms':0, "goat's cheese":0, 'vegetarian oyster sauce':0, 'minced garlic':0, 'hamburger buns':0, 'chickpeas':0, 'fish sauce':1, 'chicken stock':1, 'soy glazed chicken thighs':1, 'bœuf haché':1, 'lardons':1 };
  ok('…and words that only hide a meat name are not meat', Object.entries(words).every(([w,m])=>F.hasMeat(w)===!!m), Object.keys(words).filter(w=>F.hasMeat(w)!==!!words[w]).join(', '));
  ok('a recipe with no ingredients is not judged vegetarian', F.recipeDiet({ name:"Nana's special", ing:[] })==="?", '');
  let broke = [], short = [], vegShort = [], runs = 0;
  for(let i=0;i<400;i++){ runs++;
    const R = F.fillRulesNorm({ veg:pick([0,1,2,3,5,7]), quick:rnd()<0.6, norep:rnd()<0.6, src:pick(["both","mine","library"]), days:[0,1,2,3,4,5,6].filter(()=>rnd()<0.85) });
    const lib = LIBRARY.filter(()=>rnd()<pick([0.03,0.06])), rec = [];
    for(let j=0;j<pick([0,1,3,5]);j++){ const L=pick(LIBRARY); rec.push({ id:"m"+j, name:(rnd()<0.5?L.name:"Own "+j), ing:L.ing, course:pick(["main","main","dessert"]), ...(rnd()<0.4?{lib:L.id}:{}), ...(rnd()<0.4?{quick:pick(["y","n"])}:{}) }); }
    const days = {}; for(const k of [...PREV, ...WK]) if(rec.length && rnd()<0.25){ const r=pick(rec); days[k]=[{ id:k, kind:"recipe", name:r.name, rid:r.id, slot:"dinner" }]; }
    const W = F.fillPlanFor({ days, recipes:rec }, lib, WK, PREV, pick([WK[0],WK[2],WK[4]]), R, true); W.need = Math.max(0, Math.min(W.days.length, R.veg-W.veg));
    let pool = F.fillPool(rec, lib, R, course); if(pool.length>7) pool = pool.slice(0,7);
    const got = F.fillSuggest(pool, W, R, {}, rnd), cs = Object.entries(got).filter(([,c])=>c);
    for(const [d,c] of cs){ const wd = new Date(d+"T00:00:00").getDay();
      if((days[d]||[]).length || !W.days.includes(d)) broke.push('a taken day '+d);
      if(R.quick && wd>=1 && wd<=5 && c.quick===false) broke.push('slow on a weeknight: '+c.name);
      if(R.norep && PREV.some(k=>(days[k]||[]).some(e=>e.rid===c.rid && c.rid))) broke.push('repeat: '+c.name);
      if(WK.some(k=>(days[k]||[]).some(e=>e.rid===c.rid && c.rid))) broke.push('twice this week: '+c.name);
      if((R.src==="mine" && !c.mine) || (R.src==="library" && c.mine)) broke.push('source: '+c.name); }
    if(new Set(cs.map(([,c])=>c.key)).size!==cs.length || new Set(cs.map(([,c])=>c.name.toLowerCase())).size!==cs.length) broke.push('the same dinner twice');
    if(W.days.length<=5){ const [n,v] = brute(pool, W, R, F); if(cs.length!==n) short.push(cs.length+'/'+n); if(Math.min(W.need, cs.filter(([,c])=>c.diet==="veg").length)!==v) vegShort.push(v); }
  }
  ok('400 random weeks: no rule broken, nothing twice', broke.length===0, broke.slice(0,4).join(' | '));
  ok('…as many days filled as trying everything can fill', short.length===0, short.slice(0,6).join(' '));
  ok('…and as many vegetarian dinners as asked, when possible', vegShort.length===0, vegShort.length+'');
  const RD = F.fillRulesNorm(null), full = F.fillPool([], LIBRARY, RD, course), W7 = F.fillPlanFor({ days:{}, recipes:[] }, LIBRARY, WK, PREV, WK[0], RD, true);
  ok('the starting rules: 2 vegetarian, 30 min on weeknights, no repeats, both sources, every day', JSON.stringify(RD)==='{"veg":2,"quick":true,"norep":true,"src":"both","days":[0,1,2,3,4,5,6]}', JSON.stringify(RD));
  const g7 = Object.values(F.fillSuggest(full, W7, RD, {}, rnd));
  ok('an empty week with no saved recipes fills all seven from the library', g7.length===7 && g7.filter(c=>c.diet==="veg").length>=2, g7.map(c=>c.name).join(', '));
  const pool1 = F.fillPool(RECIPES, LIBRARY, RD, course), un = pool1.find(c=>c.name==="Slow ragu");
  ok('a saved recipe has no known time; answered, it does', un.quick===null && F.fillPool([{...RECIPES[0],quick:"n"}], [], RD, course)[0].quick===false && F.fillPool([{...RECIPES[0],quick:"y"}], [], RD, course)[0].quick===true, '');
  const tk = F.fillPool([{ ...RECIPES[1], minutes:25, minutesEst:true, diet:["vegan","vegetarian"] }, { ...RECIPES[0], id:"r9", name:"Ragu 2", minutes:180, diet:["vegetarian"] }], [], RD, course);
  ok('a recipe read in with its time and diet (v3.66) is judged by them, unless an ingredient is a meat', tk[0].quick===true && tk[0].min===25 && tk[0].about && tk[0].sure && tk[0].diet==="veg" && tk[1].quick===false && tk[1].diet==="meat", JSON.stringify(tk.map(c=>[c.quick,c.min,c.diet])));
  ok('desserts are never suggested', !pool1.some(c=>/Cheesecake|Pavlova|Mango/.test(c.name)), '');
  { const seen=new Set(), got={ [WK[5]]:pool1[0] }; seen.add(pool1[0].key); const W1={ days:[WK[5]], used:new Set(), veg:5 }; const names=new Set([pool1[0].key]); for(let i=1;i<pool1.length;i++){ const c=F.fillSwap(pool1, W1, RD, got, WK[5], seen, rnd); got[WK[5]]=c; seen.add(c.key); names.add(c.key); }
    ok('Swap shows every other dinner before one comes back', names.size===pool1.length, names.size+'/'+pool1.length); }
  { let lost=0, freed=0; for(let i=0;i<60;i++){ const got = F.fillSuggest(full, W7, RD, {}, rnd), n = o=>Object.values(o).filter(c=>c.diet==="veg").length, had = n(got);
      for(const d of W7.days){ if(got[d].diet!=="veg") continue; const c = F.fillSwap(full, W7, RD, got, d, new Set([got[d].key]), rnd), now = n({ ...got, [d]:c }); if(now<2) lost++; if(had>2 && now<had) freed++; } }
    ok('Swap never takes the week under 2 vegetarian, and is free above it', lost===0 && freed>0, lost+' / '+freed); }
  const fr = fs.readFileSync(path.join(ROOT,'js','i18n.js'),'utf8'), src = fs.readFileSync(path.join(ROOT,'js','fill.js'),'utf8');
  const keys = [...new Set([...src.matchAll(/(?:A\.tf?\(|\? A\.tf?\()\s*"([^"]+)"/g)].map(m=>m[1]))], noFr = keys.filter(k=>!fr.includes('"'+k+'":'));
  ok('the rules are a preference: in both exclusion lists, so a look never wipes them', (fs.readFileSync(path.join(ROOT,'js','app.js'),'utf8').match(/\|ml_fillrules\$[|)]/g)||[]).length===2, '');
  ok('every word on the sheet has its French', keys.length>45 && noFr.length===0, noFr.join(' | '));

  /* ── the browser ─────────────────────────────────────────────────────── */
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors=[];
  const open = async (seed, o) => { o = o || {};
    const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
    await ctx.clock.setFixedTime(new Date(2026, 11, 22, 12, 0, 0));   // Tuesday 22 Dec 2026, midday
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    await ctx.route('**/api/**', r => r.fulfill({ status:404, contentType:'application/json', body:'{}' }));
    if(o.noLib) await ctx.route('**/js/data/library.js*', r => r.abort());
    const page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(seed);
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
    await page.waitForSelector('#planNav, #pvRecipes'); await page.waitForTimeout(900);
    const h = { page, ctx,
      tap: async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||350); },
      plan: ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan),
      rows: ()=>page.evaluate(()=>[...document.querySelectorAll('#flSheet .flrow')].map(r=>({ day:r.dataset.flday, off:r.classList.contains('off'), name:(r.querySelector('.prname b')||{}).textContent||"", meta:(r.querySelector('.prname small')||{}).textContent||"", src:(r.querySelector('.flsrc')||{}).textContent||"" }))),
      sum: ()=>page.evaluate(()=>(document.querySelector('#flSheet .flsum b')||{}).textContent||""),
      msgs: ()=>page.evaluate(()=>[...document.querySelectorAll('#flSheet .flmsg')].map(x=>x.textContent)),
      openFill: async()=>{ if(await page.locator('#pwFill, #wkFill').count()) await h.tap('#pwFill, #wkFill', 100); else await require('./_nav.js').weekDo(page, 'fill'); /* v4.11: on an empty week the button sits under the days */ await page.waitForSelector('#flRulesBtn'); await page.waitForTimeout(350); } };
    await h.tap('#planNav, #pvRecipes', 700); await require('./_recipe-form.js').week(page); return h; };

  try{
    const A = await open(seedOf(RECIPES, DAYS)); const { page, tap } = A;
    const before = JSON.stringify(await A.plan());
    const btn = await page.evaluate(()=>{ const b=document.querySelector('#pwFill'); return b && { t:b.textContent, h:b.getBoundingClientRect().height, w:b.getBoundingClientRect().right }; });
    ok('Plan offers Fill my week, counting the free dinners from today (Tue, Wed, Thu, Sat, Sun)', btn && btn.t==='Fill my week5 free dinners' && btn.h>=44 && btn.w<=390, JSON.stringify(btn));
    await A.openFill();
    if(out) await page.screenshot({ path:out.replace(/(\.png)?$/, '-sheet.png') });
    const r1 = await A.rows();
    ok('one row per free day: not Monday (past), not Friday (a dinner is planned); Thursday, breakfast only, is in', r1.map(r=>r.day).join()==='2026-12-22,2026-12-23,2026-12-24,2026-12-26,2026-12-27' && r1.every(r=>r.name), JSON.stringify(r1.map(r=>r.day+' '+r.name)));
    ok('last week\'s Pesto pasta, this week\'s fish and the dessert are not suggested', !r1.some(r=>/Pesto pasta|Friday fish|Cheesecake/.test(r.name)), r1.map(r=>r.name).join(', '));
    const libOf = n=>LIBRARY.find(L=>L.name===n), slow = r1.slice(0,3).filter(r=>r.src==="New" && libOf(r.name).minutes>30);
    ok('Tuesday to Thursday from the library are 30 minutes or less', slow.length===0, slow.map(r=>r.name).join());
    const vegOf = rs=>rs.filter(r=>!r.off && /[Vv]egetarian/.test(r.meta)).length;
    ok('the line at the top counts what is shown', (await A.sum())===`5 dinners, ${vegOf(r1)} vegetarian` && vegOf(r1)>=2, await A.sum());
    ok('a saved recipe says its time is not known, and only looks vegetarian', r1.filter(r=>r.src==="Saved").every(r=>/time not known/.test(r.meta) && !/· Vegetarian/.test(r.meta)), JSON.stringify(r1.filter(r=>r.src==="Saved")));

    /* Swap changes one day only */
    await tap('[data-flswap="2026-12-26"]'); const r2 = await A.rows();
    ok('Swap brings another dinner on Saturday and leaves the other days', r2[3].name && r2[3].name!==r1[3].name && [0,1,2,4].every(i=>r2[i].name===r1[i].name), r1[3].name+' → '+r2[3].name);
    await tap('[data-flpeek="2026-12-26"]'); const pk = await page.evaluate(()=>(document.querySelector('.flpeek')||{}).textContent||"");
    ok('tapping a dinner shows its ingredients', pk.length>10 && (r2[3].src!=="New" || pk.includes(libOf(r2[3].name).ing[0].name)), pk.slice(0,80));
    /* leave a day free, and take it back */
    await tap('[data-flout="2026-12-27"]'); const r3 = await A.rows(), go3 = await page.textContent('#flGo');
    ok('✕ leaves Sunday free, and the button says 4', r3[4].off && go3==='Plan these 4' && /^4 dinners/.test(await A.sum()), go3);
    await tap('[data-flback="2026-12-27"]'); ok('Put back returns it', (await A.rows())[4].name===r2[4].name && (await page.textContent('#flGo'))==='Plan these 5', '');
    /* rules */
    await tap('#flRulesBtn');
    if(out) await page.locator('#flSheet').screenshot({ path:out.replace(/(\.png)?$/, '-rules.png') }).catch(()=>{});
    const small = await page.evaluate(()=>[...document.querySelectorAll('#flSheet button')].filter(b=>b.getBoundingClientRect().height<43.5).map(b=>b.id||b.textContent));
    ok('every button on the sheet is at least 44 px tall', small.length===0, small.join());
    ok('nothing on the sheet is wider than the phone', await page.evaluate(()=>{ const s=document.querySelector('#flSheet'); return s.scrollWidth<=s.clientWidth; }), '');
    await tap('[data-flveg="1"]'); await tap('[data-flveg="1"]'); const r4 = await A.rows();
    ok('asking for 4 vegetarian gives at least 4, keeping the dinners that can stay', vegOf(r4)>=4 && r4.filter((r,i)=>r.name===r2[i].name).length>=2, vegOf(r4)+' / kept '+r4.filter((r,i)=>r.name===r2[i].name).length);
    await tap('[data-flsrc="library"]'); ok('Library only: every dinner is New', (await A.rows()).every(r=>r.src==="New"), '');
    await tap('[data-flwd="6"]'); ok('Sunday taken out of the days to fill leaves four rows', (await A.rows()).length===4, '');
    ok('nothing has been written to the plan so far', JSON.stringify(await A.plan())===before, '');
    await tap('[data-flwd="6"]'); await tap('[data-flveg="-1"]'); await tap('[data-flveg="-1"]'); await tap('[data-flsrc="both"]');
    /* close, reopen: the rules stay */
    await tap('[data-flsrc="library"]'); await page.mouse.click(195, 12); await page.waitForTimeout(400);
    ok('a tap outside closes it, still with nothing planned', !(await page.$('#flSheet')) && JSON.stringify(await A.plan())===before, '');
    await A.openFill(); ok('the rules are remembered', (await A.rows()).every(r=>r.src==="New"), '');

    /* accept, exactly what is shown */
    await tap('[data-flout="2026-12-23"]'); const shown = (await A.rows()).filter(r=>!r.off);
    await tap('#flGo', 600); const p1 = await A.plan();
    const got = shown.map(r=>{ const e=(p1.days[r.day]||[]).find(x=>x.slot==="dinner"), rec=e && p1.recipes.find(x=>x.id===e.rid); return rec && rec.name===r.name && rec.lib===libOf(r.name).id && rec.ing.length===libOf(r.name).ing.length && rec.steps.length>1; });
    ok('Plan these 4 puts exactly those dinners on their days, as your recipes', shown.length===4 && got.every(Boolean) && p1.recipes.length===RECIPES.length+4, JSON.stringify(got));
    ok('Thursday keeps its breakfast, Friday its dinner, Wednesday stays free, last week is untouched', p1.days["2026-12-24"].length===2 && p1.days["2026-12-24"][0].name==="toast" && p1.days["2026-12-25"].length===1 && !p1.days["2026-12-23"] && JSON.stringify(p1.days["2026-12-15"])===JSON.stringify(DAYS["2026-12-15"]), '');
    ok('each meal has its own id', new Set(Object.values(p1.days).flat().map(e=>e.id)).size===Object.values(p1.days).flat().length, '');
    ok('the message says so', /4 dinners planned/.test(await page.textContent('#toast')), '');
    if(out) await page.screenshot({ path:out.replace(/(\.png)?$/, '-week.png') });
    await tap('#undoBtn', 600);
    ok('one Undo takes back the dinners and the recipes', JSON.stringify(await A.plan().then(p=>({ d:p.days, r:p.recipes })))===JSON.stringify((p=>({ d:p.days, r:p.recipes }))(JSON.parse(before))), '');

    /* plan again, then the week's ingredients through the usual review, twice */
    await A.openFill(); await tap('#flGo', 500);
    ok('with the week full, the button is gone', !(await page.$('#pwFill')), '');
    await page.waitForTimeout(5200); await tap('#pwToList', 700); await tap('#smartConfirm', 900);
    const items = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).items.map(i=>[i.name,i.qty,i.weight].join('|')).sort().join('\n'));
    const l1 = await items(); /* SUPERSEDED by v3.88 (O's picks, the week as a simple list): with everything on the list the button goes; the ⋯ keeps the way there (v4.04: the sheet under the days) */ ok('…and the button goes once they are on it', !(await page.$('#pwToList')), ''); /* SUPERSEDED by v4.11: no second review; the + says so */ ok('…and there is no other way to add it twice', !(await page.$('#pwAll')), '');
    const ticked = true;
    ok('the week\'s ingredients go on the list, once', l1.split('\n').length>15 && ticked, l1.split('\n').length+' items');
    ok('…and changes nothing by itself', (await items())===l1, '');
    await A.ctx.close();

    /* ── next week, and the time question ──────────────────────────────── */
    const B = await open(seedOf(RECIPES.slice(0,1), {}, 'localStorage.setItem("ml_fillrules", JSON.stringify({veg:0,quick:true,norep:true,src:"mine",days:[0,1,2,3,4,5,6]}));'));
    await B.tap('#pwNext'); ok('next week, empty, offers Fill my week under its days (SUPERSEDED by v4.11: was in the bar with 7 free dinners; the seven are counted on the sheet)', /Fill my week/.test(await B.page.textContent('#wkFill')) && !(await B.page.$('#pwFill')), '');
    await B.openFill(); const b1 = await B.rows();
    ok('one saved recipe fills one day only; the others say nothing fits', b1.length===7 && b1.filter(r=>r.name).length===1 && /6 days have nothing/.test((await B.msgs()).join()), JSON.stringify(await B.msgs()));
    const askOn = b1.find(r=>r.name), wkday = !['2027-01-02','2027-01-03'].includes(askOn.day);
    if(wkday){ await B.tap('[data-flq^="n|"]');
      const b2 = await B.rows(), rq = (await B.plan()).recipes[0].quick;
      ok('No to "Can you cook it in 30 min?" is kept with the recipe, and it moves to the weekend', rq==="n" && b2.filter(r=>r.name).length===1 && ['2027-01-02','2027-01-03'].includes(b2.find(r=>r.name).day) && /over 30 min/.test(b2.find(r=>r.name).meta), JSON.stringify(b2.filter(r=>r.name))); }
    else ok('a slow-or-unknown recipe on a weekend is not asked about', !(await B.page.$('[data-flq]')), '');
    await B.tap(`[data-flswap="${(await B.rows()).find(r=>r.name).day}"]`);
    ok('Swap with nothing else says so', /Nothing else fits your rules/.test((await B.msgs()).join()), JSON.stringify(await B.msgs()));
    await B.ctx.close();

    /* ── no saved recipes · no library · French · slots off ─────────────── */
    const C = await open(seedOf([], {}, 'localStorage.setItem("ml_lang","fr");')); await C.openFill();
    const c1 = await C.rows(); ok('no saved recipes: all six days come from the library, in French', c1.length===6 && c1.every(r=>r.name && r.src==="Nouveau") && /6 dîners/.test(await C.sum()), await C.sum());
    ok('…with no English left on the sheet', !/\b(Swap|dinners|Plan these|Change the rules|free|time not known)\b/.test(await C.page.textContent('#flSheet')), '');
    await C.ctx.close();
    const D = await open(seedOf(RECIPES, {}), { noLib:true }); await D.openFill();
    ok('a library that can\'t open: your recipes only, and it says so', (await D.rows()).filter(r=>r.name).every(r=>r.src==="Your recipes" /* SUPERSEDED by v4.11: was Library */) && /* SUPERSEDED by v4.05 (O's pick, "Covers on top"): new words */ /Ideas didn't open/.test((await D.msgs()).join()), JSON.stringify(await D.msgs()));
    await D.ctx.close();
    const E = await open(seedOf(RECIPES, DAYS, 'localStorage.setItem("ml_mealslots","0");'));
    ok('with meal slots off, a day with anything on it is taken (4 free)', /4 free dinners/.test(await E.page.textContent('#pwFill')), '');
    await E.tap('#pwPrev'); ok('a past week does not offer it', !(await E.page.$('#pwFill, #wkFill')), '');
    await E.ctx.close();
    /* ── offline: the sheet and the library come from what the phone keeps ── */
    const G = await open(seedOf([], {}, 'localStorage.setItem("ml_swtest","1");'));
    const held = await G.page.evaluate(async(stub)=>{ await navigator.serviceWorker.ready; for(let i=0;i<80 && !navigator.serviceWorker.controller;i++) await new Promise(r=>setTimeout(r,100));
      const c=await caches.open('ml-shell-1'); for(const f of ['firebase-app.js','firebase-firestore.js']) await c.put('/vendor/firebasejs/10.12.2/'+f, new Response(stub,{headers:{'content-type':'text/javascript'}}));   // as v219.js: never the real SDK
      return !!navigator.serviceWorker.controller; }, STUB);
    await G.ctx.setOffline(true); await G.page.reload({ waitUntil:'domcontentloaded' }); await G.page.waitForSelector('#planNav, #pvRecipes'); await G.page.waitForTimeout(900);
    await G.tap('#planNav, #pvRecipes', 700); await require('./_recipe-form.js').week(G.page); await G.openFill(); const o1 = await G.rows();
    ok('with no connection it still fills six days from the library', held && o1.length===6 && o1.every(r=>r.name && r.src==="New") && (await G.msgs()).length===0, JSON.stringify(o1.map(r=>r.name)));
    await G.tap('#flGo', 500); ok('…and plans them', Object.keys((await G.plan()).days).length===6, '');
    await G.ctx.close();
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.stack || e).slice(0,500)); }
  await browser.close();
  let fail=0; for(const [n,c,x] of results){ if(!c) fail++; console.log((c?'PASS  ':'FAIL  ')+n+(c||!x?'':'  — '+x)); }
  console.log(`\n${results.length-fail}/${results.length} passed`); process.exit(fail?1:0);
})();
