/* v3.79 — O, on a call: "one of them is said toppings ... just make sure the ingredient is clear", "in method ... it would be nice to not
   having to leave the method page" to see how much, "a setting in recipe to say whether we want the quantity in the method or not", and
   "the title, ingredient method, and link ... stay on top of the screen".

   WHAT THESE CHECKS HAVE TO PROVE, on recipes saved before this version (nothing is read in again):
   A. an ingredient's row says what the recipe says of it, once, in its own words, with no "The original said"; "toppings" can be bought
      from the shopping list; words the recipe does not have are not there;
   B. the method shows each amount where it is first used, for the servings shown, never one the step gives itself, and marks a total as a
      total; a name two ingredients share, or one with no amount, shows nothing; the saved steps are the same bytes; timers still work;
   C. nothing in the method but the timers can be tapped, and the amounts can be read in every theme and with every accent colour;
   D. the setting is in Settings › Planning, on to start with, and hides and shows them; in French too;
   E. scrolled, the recipe's name is on one line with a way back, over one-line Ingredients, Method and Link, on the week, in the library and while
      editing; at the top of the page it is not there; nothing under it jumps when it comes. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const I = (name, weight, said, qty) => Object.assign({ name, cat:"others", qty:qty||1, weight:weight||"" }, said ? { said } : {});
/* O's focaccia, as its video's caption has it */
const FOC = { id:"r1", name:"Easy overnight sourdough focaccia with a crisp golden base", emoji:"", servings:8, course:"main", minutes:1890, src:"https://www.tiktok.com/@x/video/1", ing:[
    I("strong bread flour","500 g","500g strong bread flour (I used Marriage's Very Strong)"), I("warm water","435 g","435g warm water (~35°C)"), I("active sourdough starter","120 g","120g active sourdough starter (doubled in size)"),
    I("salt","10 g","10g salt"), I("extra virgin olive oil","25 g","25g extra virgin olive oil, plus extra for the tray and finishing"), I("maldon flaky salt","","Maldon flaky salt and toppings of your choice (rosemary is my favourite!)"), I("toppings") ],
  steps:["Mix starter, water and flour. Cover and rest for 30 minutes.","Add salt and stretch and fold to incorporate. Gradually add half the olive oil while continuing to fold for around 5 minutes. Rest for 30 minutes.",
    "Perform 4 sets of coil folds, 30 minutes apart, adding a little of the remaining oil around the edges after each set.","Prove at room temperature for 3 hours, then refrigerate for 24–48 hours.","Transfer to a generously oiled tray (line with baking parchment if not non-stick).",
    "Add your toppings and drizzle with olive oil.","Cool for 20 minutes, then finish with olive oil and Maldon flaky salt. Enjoy!"] };
const PIZ = { id:"r2", name:"Pizza", emoji:"", servings:2, src:"", ing:[ I("toppings","","Toppings of choice: rosemary, olives, pepper, onion, jalapeño, cheese"), I("dough balls","","2 dough balls",2) ], steps:["Stretch the dough balls.","Scatter over the toppings."] };
const LONG = { id:"r3", name:"Long stew", emoji:"", servings:4, src:"https://stew.example.com/long", ing:Array.from({ length:28 }, (_,i)=>I("spice "+(i+1), (i+1)+" g")), steps:Array.from({ length:16 }, (_,i)=>`Step ${i+1}: stir slowly and simmer for 5 minutes, so that nothing catches on the bottom of the pot.`) };
const seed = extra => `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    plan:{ days:{ "2026-12-24":[{ id:"p1", kind:"recipe", name:"Focaccia", emoji:"", cat:"", rid:"r1", slot:"dinner", serves:0 }], "2026-12-25":[{ id:"p2", kind:"recipe", name:"Pizza", emoji:"", cat:"", rid:"r2", slot:"dinner", serves:0 }], "2026-12-26":[{ id:"p3", kind:"recipe", name:"Long stew", emoji:"", cat:"", rid:"r3", slot:"dinner", serves:0 }] }, saved:[], recipes:${JSON.stringify([FOC, PIZ, LONG])} } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1"); ${extra||""}
})()`;

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[]; const shot = n => out.replace(/\.png$/,'')+'-'+n+'.png';
  const js = f => import('file://'+path.join(__dirname, '../../js/'+f));

  /* ── B. the rule itself, on sentences ─────────────────────────────── */
  const { stepAmounts } = await js('stepamts.js');
  const say = (steps, list) => stepAmounts(steps, list.map(([name,amt])=>({ name, amt:amt||"" }))).map((m,i)=>{ let o="", a=0; for(const x of m){ o+=steps[i].slice(a, x.at)+(x.total ? ` [${x.amt} in total]` : `[${x.amt}] `); a=x.at; } return o+steps[i].slice(a); });
  const eq = (n, steps, list, want) => { const got = say(steps, list); ok(n, JSON.stringify(got)===JSON.stringify(want), JSON.stringify(got)); };
  eq('an amount stands before its ingredient, and before the word for its state', ["Fry the chopped onions in hot oil.","Add garlic."], [["onions","2"],["oil","2 tbsp"],["garlic cloves","3"]], ["Fry the [2] chopped onions in [2 tbsp] hot oil.","Add [3 cloves] garlic."]);
  eq('a step that gives an amount itself is left as it is, and so is the rest of that ingredient', ["Add 2 tbsp of olive oil.","Pour in the olive oil that is left, and the flour (200 g)."], [["olive oil","3 tbsp"],["flour","300 g"]], ["Add 2 tbsp of olive oil.","Pour in the olive oil that is left, and the flour (200 g)."]);
  eq('an ingredient used in parts says its amount is the total, once', ["Whisk in half the sugar.","Add the remaining sugar."], [["caster sugar","100 g"]], ["Whisk in half the sugar [100 g in total].","Add the remaining sugar."]);
  eq('…also when it comes back later without "half"', ["Toss the apples with sugar.","Sprinkle with sugar."], [["apples","4"],["sugar","60 g"]], ["Toss the [4] apples with sugar [60 g in total].","Sprinkle with sugar."]);
  eq('…but the same one named again is not another use', ["Brown the beef.","Return the beef to the pot."], [["beef chuck","900 g"]], ["Brown the beef.","Return the beef to the pot."].map((x,i)=>i?x:"Brown the [900 g] beef."));
  eq('a name two ingredients share shows nothing', ["Heat the oil.","Add the sesame oil."], [["olive oil","2 tbsp"],["sesame oil","1 tsp"]], ["Heat the oil.","Add the [1 tsp] sesame oil."]);
  eq('salt, pepper and water are not cayenne pepper or coconut water', ["Season with salt and pepper.","Add cayenne and water."], [["cayenne pepper","1/4 tsp"],["coconut water","250 ml"]], ["Season with salt and pepper.","Add [1/4 tsp] cayenne and water."]);
  eq('part of another thing, or a verb, is not the ingredient', ["Butter the tin.","Add the tomato paste and lemon zest.","Oil the tray."], [["butter","50 g"],["tomatoes","4"],["lemon","2"],["oil","1 tbsp"]], ["Butter the tin.","Add the tomato paste and lemon zest.","Oil the tray."]);
  eq('one of several is not all of them', ["Crack an egg into each hollow.","Serve with lime wedges."], [["eggs","4"],["limes","2"]], ["Crack an egg into each hollow.","Serve with lime wedges."]);
  eq('no amount shows nothing, nor do words written in its place', ["Serve with parsley and parmesan."], [["parsley",""],["parmesan","to serve"]], ["Serve with parsley and parmesan."]);
  eq('a French method', ["Mélangez la farine, le sel et l'eau.","Ajoutez la moitié de l'huile d'olive, puis les oignons rouges.","Versez le reste de l'huile."], [["farine de blé","500 g"],["sel","10 g"],["eau","300 ml"],["huile d'olive","4 c. à s."],["oignon rouge","2"]], ["Mélangez la [500 g] farine, le [10 g] sel et l'[300 ml] eau.","Ajoutez la moitié de l'huile d'olive [4 c. à s. in total], puis les [2] oignons rouges.","Versez le reste de l'huile."]);
  { const { LIBRARY } = await js('data/library.js'); let n=0; const bad=[];
    for(const L of LIBRARY){ const list=L.ing.map(x=>({ name:x.name, amt:x.weight||(x.qty>1?String(x.qty):"") })), M=stepAmounts(L.steps, list), seen={};
      M.forEach((m,i)=>m.forEach(x=>{ n++; const s=L.steps[i], before=s.slice(0, x.at), after=s.slice(x.at);
        if(x.at<0 || x.at>s.length || (!x.total && /[\p{L}\p{N}]$/u.test(before)) || (x.total && /^[\p{L}\p{N}]/u.test(after)) || (!x.total && /\d\s?(g|kg|ml|l|tbsp|tsp|cups?)?\s(of\s)?(the\s)?$/i.test(before)) || !/\d|½|¼|¾|handful|bunch|pinch/.test(x.amt)) bad.push(L.name+': '+s.slice(Math.max(0,x.at-25), x.at)+'['+x.amt+']'+s.slice(x.at, x.at+20)); })); }
    ok('in all '+LIBRARY.length+' library recipes no amount splits a word, stands by another amount, or has no number', n>300 && !bad.length, n+' '+bad.slice(0,4).join(' | ')); }

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const mk = async(extra)=>{ const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
    await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));   // Thursday 24 Dec 2026, midday
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    await ctx.route('**/api/recipe', r => r.fulfill({ status:404, contentType:'application/json', body:'{"code":"no_pic"}' }));
    const page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(seed(extra)); await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await page.waitForTimeout(1600);
    const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets:{ top:59, bottom:34 } }); await page.waitForTimeout(300);
    return { ctx, page }; };
  let { ctx, page } = await mk();
  const tap = async(sel, w)=>{ await page.locator(sel).filter({ visible:true }).first().click(); await page.waitForTimeout(w||400); };
  const has = sel => page.evaluate(s=>!!document.querySelector(s), sel);
  const texts = sel => page.evaluate(s=>[...document.querySelectorAll(s)].map(e=>e.textContent.replace(/\u25B6\uFE0E?\s*/g,'').replace(/\s+/g,' ').trim()), sel);
  const saved = () => page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('ml_cache_v101')).plan.recipes.map(r=>[r.steps, r.ing])));
  const settings = async s => { await openSettings(page, true); await page.waitForTimeout(500); await tap(`.optsect[data-sect="${s}"]`); };
  const week = async()=>{ await RF.closeSheets(page); if(!(await has('#pvWeek'))) await tap('#planNav, #planNavP, #planNavS', 800); await RF.toWeek(page); };
  const meal = async k => { await week(); await tap(`.pchip[data-pchip^="${k}|"]`, 700); };
  try{
    /* ── A. the rows ───────────────────────────────────────────────────── */
    const was = await saved(); await meal('2026-12-24'); if(out) await page.screenshot({ path:shot('ingredients') });
    const rows = await texts('#ppSheet .ppingname');
    ok('every row says what the recipe says of it, in its own words', JSON.stringify(rows)===JSON.stringify(["Strong bread flour (I used Marriage's Very Strong)","Warm water (~35°C)","Active sourdough starter (doubled in size)","Salt","Extra virgin olive oil, plus extra for the tray and finishing","Maldon flaky salt","Toppings of your choice (rosemary is my favourite!)"]), JSON.stringify(rows));
    ok('…and "The original said" is gone', !/original said|“/i.test((await texts('#ppSheet')).join()), '');
    ok('…the choices are there on a recipe that lists them, and not on one that does not', !/olives|jalape/i.test(rows.join()), rows[6]);

    /* ── B. the method ─────────────────────────────────────────────────── */
    await tap('#ppMethod'); if(out) await page.screenshot({ path:shot('method') });
    const m1 = await texts('#ppSheet .ppsteps li');
    ok('the first step has its three amounts, in the sentence', m1[0]==='Mix 120 g starter, 435 g water and 500 g flour. Cover and rest for 30 minutes.', m1[0]);
    ok('…the oil that is split over the steps says it is the total', m1[1]==='Add 10 g salt and stretch and fold to incorporate. Gradually add half the olive oil 25 g in total while continuing to fold for around 5 minutes. Rest for 30 minutes.', m1[1]);
    ok('…and nowhere else, nor for what has no amount', JSON.stringify(m1.slice(2))===JSON.stringify(FOC.steps.slice(2)), JSON.stringify(m1.slice(2)));
    ok('the amounts are not controls: only the timers can be tapped', await page.evaluate(()=>{ const a=[...document.querySelectorAll('.ppamt')]; return a.length===5 && a.every(x=>x.tagName==='B' && !x.onclick && x.tabIndex<0 && !x.closest('button, a') && getComputedStyle(x).whiteSpace==='nowrap'); }), '');
    await tap('.ptimer', 700); ok('a timer in a step with amounts starts, and goes by its own place', /30:00/.test((await texts('.ptimer'))[0]) && (await texts('.ptimer'))[1]==='5 minutes' && await page.evaluate(()=>document.querySelector('.ptimer').dataset.ptkey)===FOC.steps[0].indexOf('30 minutes')+'|'+FOC.steps[0], JSON.stringify(await texts('.ptimer')));
    await tap('.ptimer', 400);
    await tap('#ppIng'); for(let i=0;i<8;i++) await tap('[data-rpserv="1"]', 120); await tap('#ppMethod');   /* SUPERSEDED by v3.86: Serves is over the ingredients */
   
    ok('twice the servings, twice the amounts', (await texts('#ppSheet .ppsteps li'))[0].startsWith('Mix 240 g starter, 870 g water and 1 kg flour.') || (await texts('#ppSheet .ppsteps li'))[0].startsWith('Mix 240 g starter, 870 g water and 1000 g flour.'), (await texts('#ppSheet .ppsteps li'))[0]);
    await tap('#ppIng'); const amts = await texts('#ppSheet .ppingamt'); await tap('#ppMethod'); ok('…the same numbers as Ingredients shows', JSON.stringify((await texts('.ppamt')).slice(0,3).sort())===JSON.stringify(amts.slice(0,3).sort()), JSON.stringify(amts));
    await tap('#ppIng'); for(let i=0;i<8;i++) await tap('[data-rpserv="-1"]', 120); await tap('#ppMethod');   /* SUPERSEDED by v3.86: Serves is over the ingredients */
   
    ok('the saved recipes are what they were, word for word', await saved()===was, '');
    await meal('2026-12-25'); ok('a recipe that lists its toppings shows them all', (await texts('#ppSheet .ppingname'))[0]==='Toppings of choice: rosemary, olives, pepper, onion, jalapeño, cheese', JSON.stringify(await texts('#ppSheet .ppingname')));
    await tap('#ppMethod'); ok('…a count shows too', (await texts('#ppSheet .ppsteps li')).join('|')==='Stretch the 2 dough balls.|Scatter over the toppings.', (await texts('#ppSheet .ppsteps li')).join('|'));

    /* A. on the shopping list */
    await tap('#ppList', 900); const chips = await texts('.smartchip-name'); if(out) await page.screenshot({ path:shot('tolist') });
    ok('Add to list keeps "Toppings" with what to buy as its note', chips.some(x=>/^Toppings · rosemary, olives, pepper, onion, jalapeño, cheese$/.test(x)), JSON.stringify(chips));
    await tap('#smartConfirm', 900); const it = await page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).items.map(i=>[i.name.toLowerCase(), i.note||'']));
    ok('…and it is on the list', it.some(([n,o])=>/^toppings?$/.test(n) && /rosemary, olives/.test(o)) && it.some(([n,o])=>/dough/.test(n) && !o), JSON.stringify(it));

    /* ── C. it can be read, whatever the colours ───────────────────────── */
    await meal('2026-12-24'); await tap('#ppMethod');
    const col = () => page.evaluate(()=>{ const c=getComputedStyle(document.querySelector('.ppamt')), n=s=>{ const m=s.match(/[\d.]+/g).map(Number); return /^color\(/.test(s) ? m.slice(0,3).map(v=>v*255) : m.slice(0,3); }, L=a=>a.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
      const f=n(c.color), b=n(c.backgroundColor), [x,y]=[L(f),L(b)].sort((p,q)=>q-p); return { f:f.map(Math.round), b:b.map(Math.round), r:Math.round((x+.05)/(y+.05)*10)/10, w:c.fontWeight }; });
    const c0 = await col(); ok('on the app\'s own colours it is bold, in the accent on a soft tint of it', c0.r>=4.5 && +c0.w===800 && c0.f[0]>c0.f[1]+60 && c0.b[0]>c0.b[2], JSON.stringify(c0));
    const low=[]; for(const th of ['light','dark']) for(const ac of ['auto','white','black','red','orange','yellow','green','blue','purple','pink','grey','sand']){
      await page.evaluate(([a,b])=>{ localStorage.setItem('ml_theme', a); localStorage.setItem('ml_accent', b); }, [th, ac]); await page.reload({ waitUntil:'domcontentloaded' }); await page.waitForTimeout(900);
      await tap('#planNav, #planNavP, #planNavS', 500); await RF.toWeek(page); await tap('.pchip[data-pchip^="2026-12-24|"]', 400); await tap('#ppMethod', 250); const c = await col(); if(c.r<4.4) low.push([th, ac, c.r]);
      if(out && ((th==='dark' && ac==='auto') || (th==='light' && ac==='orange'))) await page.screenshot({ path:shot(th+'-'+ac) });
      if(th==='light' && ac==='orange') ok('…with the household\'s orange, the colours of the mock-up', Math.abs(c.f[0]-179)<=14 && Math.abs(c.f[1]-63)<=14 && Math.abs(c.f[2]-34)<=14 && c.b.every((v,i)=>Math.abs(v-[243,221,208][i])<=8), JSON.stringify(c)); }
    ok('…and in both themes with every accent colour', !low.length, JSON.stringify(low));
    await page.evaluate(()=>{ localStorage.removeItem('ml_theme'); localStorage.removeItem('ml_accent'); }); await page.reload({ waitUntil:'domcontentloaded' }); await page.waitForTimeout(1500);

    /* ── D. the setting ────────────────────────────────────────────────── */
    await settings('Planning'); ok('Settings › Planning has it, on to start with', await page.evaluate(()=>{ const b=document.querySelector('[data-opt-stepamt="1"]'); return b.classList.contains('on') && b.closest('.optrow').querySelector('.optlabel').textContent.trim()==='Amounts in the method'; }), ''); if(out) await page.screenshot({ path:shot('setting') });
    await tap('[data-opt-stepamt="0"]'); await tap('#planNav, #planNavP, #planNavS', 800); await require('./_recipe-form.js').week(page); await meal('2026-12-24'); await tap('#ppMethod');
    ok('off: the method is as it is written, timers and all', JSON.stringify(await texts('#ppSheet .ppsteps li'))===JSON.stringify(FOC.steps) && !(await has('.ppamt')) && await page.locator('.ptimer').count()>=5, JSON.stringify((await texts('#ppSheet .ppsteps li'))[0]));
    await page.reload({ waitUntil:'domcontentloaded' }); await page.waitForTimeout(1500); await settings('Planning'); ok('…it is remembered', await page.evaluate(()=>document.querySelector('[data-opt-stepamt="0"]').classList.contains('on')), '');
    await tap('[data-opt-stepamt="1"]'); await tap('#planNav, #planNavP, #planNavS', 800); await require('./_recipe-form.js').week(page); await meal('2026-12-24'); await tap('#ppMethod'); ok('…and on again they are back', await page.locator('.ppamt').count()===5, '');
    const src = require('fs').readFileSync(path.join(__dirname, '../../js/app.js'), 'utf8'); ok('it is not part of a saved look (both lists)', (src.match(/ml_mealslots\$\|ml_stepamt\$/g)||[]).length===2, '');

    /* ── E. the name at the top ────────────────────────────────────────── */
    const bar = () => page.evaluate(()=>{ const s=document.querySelector('.rpage'), h=s.querySelector('.rphead'), b=h.querySelector('.rpbar'), n=b.querySelector('span'), k=b.querySelector('button'), r=e=>e.getBoundingClientRect(), kids=[...h.querySelector('.rptabs').children], hit=(x,y)=>document.elementFromPoint(x,y);
      const part=s.querySelector('.rppart'), kr=r(k); return { on:h.classList.contains('stuck'), vis:getComputedStyle(b).visibility, name:n.textContent, line:Math.round(r(n).height), cut:n.scrollWidth>n.clientWidth, top:Math.round(r(b).top), bot:Math.round(r(b).bottom), nameTop:Math.round(r(n).top), box:kids.map(x=>Math.round(r(x).height)), w:kids.map(x=>Math.round(r(x).width)), words:kids.map(x=>x.innerText.replace(/\s+/g,' ').trim()),
        head:Math.round(r(h).bottom), y:Math.round(s.scrollTop), part:Math.round(r(part).top+s.scrollTop), back:[kr.left+kr.width/2, kr.top+kr.height/2].every(isFinite) && k.contains(hit(kr.left+kr.width/2, kr.top+kr.height/2)), wide:k.contains(hit(kr.left-4, kr.bottom+5)), side:s.scrollWidth-s.clientWidth }; });
    const to = async y=>{ await page.evaluate(y=>{ const s=document.querySelector('.rpage'); s.scrollTop = y<0 ? s.scrollHeight : y; }, y); await page.waitForTimeout(250); };
    await to(0); const b0 = await bar(); ok('at the top of the page there is no bar, and the boxes keep their numbers', !b0.on && b0.vis==='hidden' && !b0.back && b0.words[0]==='7 Ingredients' && b0.words[1]==='7 steps Method' && b0.box.every(h=>h>=60), JSON.stringify(b0));
    await to(-1); const b1 = await bar(); if(out) await page.screenshot({ path:shot('bar') });
    ok('scrolled, the recipe\'s name is at the top under the clock, cut to one line', b1.on && b1.vis==='visible' && b1.name===FOC.name && b1.cut && b1.line<=30 && b1.top===0 && b1.nameTop>=59 && b1.bot===113, JSON.stringify(b1));
    ok('…over Ingredients, Method and Link on one line each: words only, the same size, big enough to tap', b1.words.slice(0,2).join()==='Ingredients,Method' && b1.words.length===3 && !!b1.words[2]   /* SUPERSEDED by v3.86 (O's ask): Link carries the site's icon and name */ && b1.box.every(h=>h===44) && Math.max(...b1.w)-Math.min(...b1.w)<=1 && b1.side<=0, JSON.stringify([b1.words,b1.box,b1.w]));
    ok('…and what is under them has not moved', b1.part===b0.part && b1.head<=113+56+66 /* SUPERSEDED by SUPERSEDED by v4.01 (O's pick): Cook and Serves are under the boxes, on both parts */, JSON.stringify([b0.part,b1.part,b1.head]));
    ok('…with a way back that is easy to hit', b1.back && b1.wide, ''); await tap('.rpbarback', 600); ok('…which goes back to the week', !(await has('.rpage')) && await has('.pchip'), '');
    await RF.openRecipes(page); await tap('[data-propen="r3"]', 700); await to(-1); const b2 = await bar(); ok('the same from Recipes', b2.on && b2.name==='Long stew' && !b2.cut && b2.back, JSON.stringify(b2));
    await tap('#lbMethod'); const g = await page.evaluate(()=>document.querySelector('.ppsteps li').getBoundingClientRect().top-document.querySelector('.rphead').getBoundingClientRect().bottom); ok('…Method opens on its first step, close under the boxes', g>=0 && g<=100 /* SUPERSEDED by v3.88 (O's pick): Cook is between them */ && (await bar()).on, String(g));
    await RF.openEdit(page); await page.waitForTimeout(600); await page.fill('#paName', 'Longer stew'); await to(-1); const b3 = await bar(); ok('while editing it shows the name as typed', b3.on && b3.name==='Longer stew', JSON.stringify(b3)); if(out) await page.screenshot({ path:shot('bar-edit') });
    await tap('.rpbarback', 600); ok('…and its way back leaves the editing, not the recipe', await has('#lbSheet:not(.editing)') && (await texts('#lbSheet h2'))[0]==='Long stew', JSON.stringify(await texts('#lbSheet h2'))); await RF.closeSheets(page);
    await RF.openRecipes(page); await tap('[data-prsrc="library"]', 1200); await tap('[data-libopen]', 700); await to(-1); const b4 = await bar(); ok('…and on a library recipe', b4.on && b4.name===(await texts('.rpbody h2'))[0] && b4.back, JSON.stringify(b4));
    await tap('#lbMethod'); await to(0); ok('…whose method has its amounts too', await page.locator('.ppamt').count()>=3, ''); if(out) await page.screenshot({ path:shot('library') });
    await ctx.close();

    /* ── French, at 320 px ─────────────────────────────────────────────── */
    ({ ctx, page } = await mk('localStorage.setItem("ml_lang","fr");')); await page.setViewportSize({ width:320, height:640 }); await tap('#planNav, #planNavP, #planNavS', 800); await require('./_recipe-form.js').week(page); await meal('2026-12-24'); await tap('#ppMethod');
    const fr = await texts('#ppSheet .ppsteps li'); ok('in French the total says so', /half the olive oil 25 g au total while/.test(fr[1]), fr[1]); await to(-1); const b5 = await bar(); if(out) await page.screenshot({ path:shot('fr') });
    ok('…and the bar fits a narrow phone', b5.on && b5.side<=0 && await page.evaluate(()=>[...document.querySelectorAll('.rptabs > *')].every(e=>e.scrollWidth<=e.clientWidth+1 || e.matches('.ppsrc'))), JSON.stringify(b5)); await RF.closeSheets(page);
    await settings('Planning'); ok('…the setting too', /Quantités dans la préparation/.test((await texts('.optlabel')).join('|')), '');
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.stack || e).slice(0,500)); if(out) await page.screenshot({ path:shot('stopped') }).catch(()=>{}); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(c||!x?'':'   '+x)); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
