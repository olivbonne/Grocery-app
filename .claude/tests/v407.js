/* v4.07 — O, Dec 27: "how does use know if meal has been added to the week ? Does it app add it twice when something has already been added?"; asked back
   whether to check for meals and ingredients added twice: "Build both".

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Thursday 24 Dec 2026):
   A. planning a meal on a day that has it asks first; Cancel leaves the day and the sheet as they were, yes plans it, Undo takes it back; another day, another
      dish or another meal of the day for the planned one itself is never asked about;
   B. every way of planning asks: the day's own pick, a dish from Ideas that was planned before, a food typed by name, a copy and a move;
   C. a recipe's Add to list starts with what is on the list unticked, with how much of it is there, whatever the plural; the rest is added and the list's own
      line is left alone; ticked all the same, it comes on top; Select all and another list still work;
   D. a planned meal put on the list by itself is not offered again by the week's Add to list, and shows as on the list; a second meal brings only its own;
   F. French, a narrow phone and a dark theme: nothing cut or off the side. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x===undefined?'':typeof x==='string'?x:JSON.stringify(x)]);
const recipes = [
  {id:"r1",name:"Beef stew",emoji:"",servings:4,course:"main",src:"",steps:["Brown the beef."],
    ing:[{name:"beef chuck",cat:"meat",qty:1,weight:"800 g"},{name:"onion",cat:"produce",qty:2,weight:""},{name:"butter",cat:"dairy",qty:1,weight:"50 g"},{name:"carrot",cat:"produce",qty:3,weight:""}]},
  {id:"r2",name:"Roast chicken",emoji:"",servings:4,src:"",steps:["Roast it."],ing:[{name:"chicken",cat:"meat",qty:1,weight:""},{name:"carrot",cat:"produce",qty:2,weight:""}]} ];
const M = (id, rid, name, slot) => ({ id, kind:"recipe", name, emoji:"", cat:"", rid, slot:slot||"dinner", serves:0 });
const DAYS = { "2026-12-24":[M("p1","r1","Beef stew")], "2026-12-25":[M("p2","r2","Roast chicken")], "2026-12-26":[{id:"f1",kind:"food",name:"Leftovers",emoji:"",cat:"others",rid:"",slot:"lunch",serves:0}] };
const I = (id, name, qty, weight) => ({ id, name, qty, cat:"others", sub:"", weight:weight||"", note:"", where:"", checked:false, by:"O" });
const seedOf = (o) => `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(o.items||[I("i1","Onions",3),I("i2","butter",1,"250 g")])}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", plan:${JSON.stringify({ days:o.days||DAYS, saved:[], recipes })} }));
  localStorage.setItem("ml_lists", JSON.stringify(${JSON.stringify(o.lists||[{code:"v101",name:"Groceries"}])}));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_purch","{}");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1"); ${o.extra||""}
})()`;

(async () => {
  const [port,out,only]=process.argv.slice(2), part=p=>!only || only===p, errors=[];   // a part can be run by itself
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let page, ctx;
  const open = async (o, size)=>{ ctx = await browser.newContext({ viewport:size||{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
    await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    await ctx.route('**/api/**', r => r.fulfill({ status:404, contentType:'application/json', body:'{}' }));
    page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(seedOf(o||{}));
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await page.waitForTimeout(1500);
    await tap('#planNav, #pvRecipes', 1200); };
  const tap = async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||400); };
  const has = sel => page.evaluate(s=>!!document.querySelector(s), sel);
  const cache = () => page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')));
  const day = async k => ((await cache()).plan.days[k]||[]).map(e=>[e.name, e.slot||''].join(':')).join();
  const text = sel => page.evaluate(s=>{ const e=document.querySelector(s); return e ? e.textContent.replace(/\s+/g,' ').trim() : ''; }, sel);
  const pic = async n => { if(out) await page.screenshot({ path:out.replace(/\.png$/,'')+'-'+n+'.png' }); };
  const rows = ()=>page.evaluate(()=>[...document.querySelectorAll('.smartchip')].map(c=>[[...c.querySelector('.smartchip-name').childNodes].filter(n=>n.tagName!=='SMALL').map(n=>n.textContent).join('').trim().replace(/\s+/g,' '),
    c.querySelector('.smartcheck').getAttribute('aria-checked')==='true', [...c.querySelectorAll('.smartchip-have, .smartchip-here')].map(t=>t.textContent.trim()).join()]));
  const list = async()=>(await cache()).items.map(i=>[i.name, i.qty, i.weight||''].join('|')).join();
  const tick = async nm => { await page.evaluate(n=>[...document.querySelectorAll('.smartchip')].find(c=>c.querySelector('.smartchip-name').textContent.includes(n)).querySelector('.smartcheck').click(), nm); await page.waitForTimeout(300); };
  const off = () => page.evaluate(()=>{ const s=document.querySelector('#twSheet, #smartSheetEl'), r=s.getBoundingClientRect(); return { wide:document.documentElement.scrollWidth>innerWidth, out:r.left<0 || r.right>innerWidth+1 || r.bottom>innerHeight+1,
    cut:[...s.querySelectorAll('button, p, .disp, .smartchip-have, .smartchip-name')].filter(b=>b.scrollWidth>b.clientWidth+1 && (b.matches('.smartchip-name') || getComputedStyle(b).overflow!=='visible')).map(b=>b.textContent.trim().slice(0,40)),
    past:[...s.querySelectorAll('.smartchip *')].filter(b=>{ const q=b.getBoundingClientRect(); return q.width && q.right>r.right+1; }).length, low:[...s.querySelectorAll('.newlist, .optaction')].filter(b=>b.getBoundingClientRect().height<44).length }; });
  try{
    /* ── A. the sheet with the days ──────────────────────────────────── */
    const chip = async (k, id)=>{ await RF.toWeek(page); await tap(`[data-pchip="${k}|${id}"]`, 700); }, by = (R, n)=>R.find(r=>r[0].includes(n))||[];
    if(part('A')){ await open(); await RF.openRecipes(page);
    await require('./_recipe-form.js').planPick(page, 'r1'); await tap('[data-rdday="2026-12-24"]'); await tap('#rdGo', 500); await pic('ask');
    ok('a meal planned on a day that has it: asked first, with the day and the meal it is there for', (await text('#twT'))==='Plan it twice?' && /^Beef stew is already on Thursday.*24.*, for dinner\./.test(await text('#twD')), await text('#twD'));
    ok('…and nothing planned yet', (await day('2026-12-24'))==='Beef stew:dinner', await day('2026-12-24'));
    await tap('#twNo', 400); ok('Cancel leaves the day as it was, and the sheet there to pick another', !(await has('#twSheet')) && (await has('#rdSheet')) && (await day('2026-12-24'))==='Beef stew:dinner', await day('2026-12-24'));
    await tap('#rdGo', 400); await tap('#twGo', 600); ok('yes plans it a second time', !(await has('#twSheet')) && !(await has('#rdSheet')) && (await day('2026-12-24'))==='Beef stew:dinner,Beef stew:dinner', await day('2026-12-24'));
    await tap('#undoBtn', 500); ok('…and Undo takes only that one back', (await day('2026-12-24'))==='Beef stew:dinner', await day('2026-12-24'));
    await require('./_recipe-form.js').planPick(page, 'r1'); await tap('[data-rdday="2026-12-27"]'); await tap('#rdGo', 600); ok('a day without it: planned at once', !(await has('#twSheet')) && (await day('2026-12-27'))==='Beef stew:dinner', await day('2026-12-27'));
    await require('./_recipe-form.js').planPick(page, 'r2'); await tap('[data-rdday="2026-12-24"]'); await tap('#rdGo', 600); ok('…and so is another dish on the same day', !(await has('#twSheet')) && (await day('2026-12-24'))==='Beef stew:dinner,Roast chicken:dinner', await day('2026-12-24'));

    /* ── B. the other ways ───────────────────────────────────────────── */
    await chip('2026-12-24', 'p1'); await tap('#rpDay', 500); await tap('[data-rdslot="lunch"]'); await tap('#rdGo', 500);
    ok('the planned meal itself, from dinner to lunch: not asked', !(await has('#twSheet')) && (await day('2026-12-24')).includes('Beef stew:lunch'), await day('2026-12-24'));
    await tap('#rpDay', 500); await tap('[data-rdday="2026-12-27"]'); await tap('#rdGo', 500); ok('moved to a day that has it: asked', await has('#twSheet'), await text('#twD')); await tap('#twNo');
    ok('…Cancel moves nothing', (await day('2026-12-24')).includes('Beef stew:lunch') && (await day('2026-12-27'))==='Beef stew:dinner', await day('2026-12-27'));
    await tap('#rdCopy', 500); ok('copied there: asked', await has('#twSheet'), ''); await tap('#twGo', 500); ok('…and yes copies it', (await day('2026-12-27'))==='Beef stew:dinner,Beef stew:lunch', await day('2026-12-27'));
    await ctx.close(); }
    if(part('B')){ await open(); await RF.openRecipes(page); await RF.ideas(page);
    const lib = await page.evaluate(()=>document.querySelector('#libList [data-tp^="lib|"]').dataset.tp.slice(4));
    const planLib = async()=>{ await require('./_recipe-form.js').planPick(page, lib); await tap('[data-rdday="2026-12-28"]'); await tap('#rdGo', 600); };
    await planLib(); const n1 = (await cache()).plan.recipes.length; if(!(await has(`[data-tp="lib|${lib}"]`))){ ok('a dish of Ideas that is planned is not offered there again', true, ''); }
    else { await planLib(); ok('a dish from Ideas, planned there before: asked', await has('#twSheet'), await day('2026-12-28')); await tap('#twNo'); ok('…and Cancel keeps one meal and one recipe', (await cache()).plan.days['2026-12-28'].length===1 && (await cache()).plan.recipes.length===n1, n1); await tap('#rdCancel'); }
    await ctx.close();
    await open(); await RF.toWeek(page); await tap('[data-pd="2026-12-26"], [data-pdg="2026-12-26"]', 700); await tap('#prFood', 500); await page.fill('#paName', 'leftovers'); await page.press('#paName', 'Enter'); await page.waitForTimeout(500);
    ok('a food typed by the name of one that is there: asked', await has('#twSheet'), await text('#twD')); await tap('#twNo'); ok('…and Cancel leaves what was typed', (await page.inputValue('#paName'))==='leftovers' && (await day('2026-12-26'))==='Leftovers:lunch', await day('2026-12-26'));
    await ctx.close();
    await open(); await RF.toWeek(page); await tap('[data-pd="2026-12-25"], [data-pdg="2026-12-25"]', 700); const quick = await has('[data-prplan="r2|2026-12-25"]'); if(quick) await tap('[data-prplan="r2|2026-12-25"]', 500); else { await tap('[data-propen="r2"]', 600); await tap('[data-prplan], #rpPlan', 500); }
    ok('picking for a day, the dish that is on it: asked', await has('#twSheet'), await text('#twD')); await tap('#twGo', 700); ok('…and yes plans it', (await day('2026-12-25')).split(',').length===2, await day('2026-12-25')); await ctx.close(); }

    /* ── C. a recipe's Add to list ───────────────────────────────────── */
    if(part('C')){ await open({ days:{} }); await RF.openRecipes(page); await tap('[data-propen="r1"]', 700); await tap('#rpList', 700); await pic('list'); const c1 = await rows();
    ok('what is on the list starts unticked, with how much is there', by(c1,'Onion')[1]===false && by(c1,'Onion')[2]==='in list · 3×' && by(c1,'Butter')[1]===false && by(c1,'Butter')[2]==='in list · 250 g', c1);
    ok('…the rest ticked, and the button counts only that', by(c1,'Beef')[1] && by(c1,'Carrot')[1] && (await text('#smartConfirm'))==='Add 2 items', await text('#smartConfirm'));
    await tap('#smartConfirm', 700); ok('…added, with the lines that were there left alone', (await list())==='Onions|3|,butter|1|250 g,beef chuck|1|800 g,carrot|3|', await list());
    ok('…a recipe that is on no day leaves the plan alone', !Object.keys((await cache()).plan.sent||{}).length, (await cache()).plan.sent);
    if(!(await has('#rpList'))){ await RF.openRecipes(page); await tap('[data-propen="r1"]', 700); } await tap('#rpList', 700); const c2 = await rows();
    ok('a second time, all of it is there and nothing is ticked', c2.length===4 && c2.every(r=>!r[1] && r[2].startsWith('in list')) && await page.evaluate(()=>document.querySelector('#smartConfirm').disabled), c2);
    await tick('Onion'); await tick('Butter'); await tap('#smartConfirm', 700); ok('ticked all the same, it comes on top of what is there', (await list())==='Onions|5|,butter|1|300 g,beef chuck|1|800 g,carrot|3|', await list()); await ctx.close();
    await open({ lists:[{code:"v101",name:"Groceries"},{code:"v102",name:"Beach house"}] }); await RF.openRecipes(page); await tap('[data-propen="r1"]', 700); await tap('#rpList', 700); /* v4.11 (O's "One home week"): asked first which list; the review still has both */ if(await has('#laSheet')) await page.locator('#laSheet').getByText('Groceries', { exact:true }).click(); await page.waitForTimeout(700);
    if(await has('[data-smart-to="v102"]')){ await tap('[data-smart-to="v102"]'); const c3 = await rows(); ok('for another list everything is ticked, with nothing said to be in it', c3.every(r=>r[1] && !r[2]), c3); await tap('[data-smart-to="v101"]'); const c4 = await rows(); ok('…and back, as before', by(c4,'Onion')[1]===false && by(c4,'Onion')[2]==='in list · 3×', c4); }
    else ok('two lists are offered', false, ''); await ctx.close(); }

    /* ── D. one meal, then its week ──────────────────────────────────── */
    if(part('D')){ await open(); await chip('2026-12-24', 'p1'); await tap('#ppList', 700); await tap('#smartConfirm', 700); if(await has('#lbBack')) await tap('#lbBack', 500); await RF.toWeek(page); await pic('week');
    const seen = await page.evaluate(()=>[...document.querySelectorAll('.pchip')].map(c=>[c.querySelector('.pcname').textContent, !!c.querySelector('.pctick')].join(':')).join());
    ok('the meal shows as on the list, the other one not', /Beef stew:true/.test(seen) && /Roast chicken:false/.test(seen), seen);
    await RF.weekWay(page, 'list'); await page.waitForTimeout(700); const d1 = await rows();
    ok('the week offers only what that meal did not bring: the chicken, and the other two carrots', JSON.stringify(d1.filter(r=>r[1]).map(r=>r[0]).sort())===JSON.stringify(["2× Carrot","Chicken","Leftovers"]), d1);
    await tap('#smartConfirm', 700); ok('…so nothing is bought twice', (await list()).split(',').sort().join()===['Onions|3|','butter|1|250 g','beef chuck|1|800 g','carrot|5|','chicken|1|','Leftovers|1|'].sort().join(), await list()); await ctx.close(); }

    /* ── F. French, narrow, dark ─────────────────────────────────────── */
    if(part('F')) for(const [n, o, size] of [['fr', { extra:'localStorage.setItem("ml_lang","fr");' }, {width:320,height:640}], ['dark', { extra:'localStorage.setItem("ml_theme","dark");' }, {width:390,height:844}]]){
      await open(o, size); await RF.openRecipes(page); await require('./_recipe-form.js').planPick(page, 'r1'); await tap('[data-rdday="2026-12-24"]'); await tap('#rdGo', 500); await pic(n+'-ask'); const f1 = await off();
      ok(n+': the question fits', !f1.wide && !f1.out && !f1.cut.length && !f1.low && (n!=='fr' || /est déjà prévu jeudi 24 décembre, pour le dîner\./.test(await text('#twD'))), [f1, await text('#twD')]);
      await tap('#twNo'); await tap('#rdCancel'); await tap('[data-propen="r1"]', 700); await tap('#rpList', 700); await pic(n+'-list'); const f2 = await off();
      ok(n+': the review fits', !f2.wide && !f2.past && !f2.cut.length, f2); await ctx.close(); }
  }catch(e){ results.push(['ran to the end', false, String(e && e.stack || e).slice(0,400)]); try{ await pic('fail'); }catch(_){} }
  ok('no errors on the page', !errors.length, errors.slice(0,3).join(' / '));
  await browser.close(); let bad=0; for(const [n,c,x] of results){ if(!c) bad++; console.log((c?'ok   ':'FAIL ')+n+(c||!x?'':'  → '+x)); }
  console.log(bad?`FAIL — ${bad} of ${results.length}`:`PASS — ${results.length} checks`); process.exit(bad?1:0);
})();
