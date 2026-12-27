/* v3.66 — O's phone test of v3.65: "make from social media a tile like the other tiles; use the actual Instagram, TikTok etc
   logo; remove write yourself, your recipe and recipe edit; remove paste a copied link but keep the place to copy the link";
   a TikTok whose recipe is written in its caption came in empty; "something like the 3 pictures" (another app's import: picture,
   title, a line about it, time, serves, diet, ingredients with the original wording, numbered steps with timers); and sharing
   from TikTok through a shortcut. (The reading itself is the server's: api-recipe.js.)

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Thursday 24 Dec 2026):
   - Add recipe is five tiles of one kind, From social media first, showing the four logos as loaded pictures; no Write it
     yourself, no Your recipes, no Recipes or Edit;
   - its panel has the four apps to open, one link box and Read it, no Paste a copied link, and nothing cut off on a phone;
   - a recipe read in shows its picture, name, line, time, servings, diet, each ingredient with its amount and the original's
     wording only where that says more, and its numbered method;
   - what is saved keeps all that, and nothing is lost by editing the recipe afterwards; Save to my recipes saves without planning;
   - a time in a step counts down, survives a redraw, and says Done; 24 hours is not a button;
   - water is on the recipe but never on the shopping list;
   - a recipe can still be deleted, from its own Edit;
   - the share set-up gives this list's own link; a browser opened by it for the first time asks for a name, then reads the recipe.

   TEST-BUG NOTES CARRIED FORWARD: as v363.js (drive the real control; assert WHICH value; idempotent seed; fixed clock). A fixed
   clock does not move: the timer check moves it itself with setFixedTime. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const seed = me => `(() => { if(localStorage.getItem("ml_seeded")) return; localStorage.setItem("ml_seeded","1");
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"i1",name:"milk",qty:1,cat:"fresh",sub:"",weight:"",note:"",where:"",checked:false,by:"O"}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    plan:{ days:{}, saved:[], recipes:[{id:"r1",name:"Curry",emoji:"",servings:4,src:"",steps:["Cook."],ing:[{name:"rice",cat:"bulk",qty:1,weight:""}]}] } }));
  ${me ? 'localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_jk_v101","key9");' : ''}
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1"); })()`;
const LINK = 'https://vt.tiktok.com/ZSbread/';
const BREAD = { title:'Sunday flatbread', servings:8, about:'An airy flatbread with a crisp base.', minutes:1890, minutesEst:true, diet:['vegan','vegetarian'],
  items:[ { name:'bread flour', qty:1, weight:'500 g', category:'bulk', said:'500g strong bread flour (I use stoneground)' }, { name:'warm water', qty:1, weight:'435 g', category:'others', said:'435g warm water (~35°C)' },
    { name:'salt', qty:1, weight:'10 g', category:'bulk', said:'10g salt' }, { name:'flaky salt', qty:1, weight:'', category:'bulk', said:'Flaky salt and toppings of your choice' } ],
  steps:['Mix everything. Cover and rest for 30 minutes.', 'Refrigerate for 24–48 hours.', 'Bake at 240°C for 10 minutes, then 1 h 30 min more.'] };

(async () => {
  const [port,out]=process.argv.slice(2); const shot = n => out ? out.replace(/\.png$/, '-'+n+'.png') : '';
  const errors=[], calls=[]; let PNG='';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const mk = async(me, query)=>{
    const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true, userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' });
    await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    await ctx.route('**/api/recipe', r => { let b={}; try{ b=JSON.parse(r.request().postData()||'{}'); }catch(e){} calls.push(b);
      const send=(st,x)=>r.fulfill({ status:st, contentType:'application/json', body:JSON.stringify(x) });
      if(b.picOnly) return send(404, { error:'x', code:'no_pic' });
      if(b.url===LINK) return send(200, Object.assign({ pic:PNG }, BREAD));
      if(/tiktok/.test(b.url||'')) return send(502, { error:'x', code:'fetch_failed' });
      return send(400, { error:'?', code:'missing' }); });
    const page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(seed(me));
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101${query||''}`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(1600);
    return { ctx, page, tap: async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||600); }, has: sel=>page.evaluate(s=>!!document.querySelector(s), sel),
      plan: ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan) };
  };
  try{
    const { ctx, page, tap, has, plan } = await mk(true);
    PNG = await page.evaluate(()=>{ const c=document.createElement('canvas'); c.width=576; c.height=1024; const x=c.getContext('2d'); x.fillStyle='#C98A3B'; x.fillRect(0,0,576,1024); x.fillStyle='#6B3E14'; x.beginPath(); x.arc(288,512,200,0,7); x.fill(); return c.toDataURL('image/png'); });
    const text = sel=>page.evaluate(s=>{ const e=document.querySelector(s); return e ? e.textContent.replace(/\s+/g,' ').trim() : null; }, sel);
    await tap('#planNav, #planNavP'); await require('./_recipe-form.js').week(page);

    /* ── A. Add recipe ─────────────────────────────────────────────────── */
    await tap('.pdmore[data-pd="2026-12-25"]', 800); await require('./_recipe-form.js').add(page);
    const a = await page.evaluate(()=>{ const s=document.querySelector('#paSheet'), w=[...s.querySelectorAll('.pways > .pway')];
      return { k:w.map(b=>b.dataset.pimp), left:w.map(b=>Math.round(b.querySelector('.pwt').getBoundingClientRect().left)), wd:w.map(b=>Math.round(b.getBoundingClientRect().width)),
        title:w[0] && w[0].querySelector('b').textContent.trim(), logos:[...w[0].querySelectorAll('img')].map(i=>[i.getAttribute('src').split('/').pop(), i.complete && i.naturalWidth>0]),
        said:(w[0].querySelector('.pwlogos')||{getAttribute:()=>''}).getAttribute('aria-label'), gone:['#paWrite','#paRecToggle','#paRecView','#paManage','#paPasteLink'].filter(x=>s.querySelector(x)), txt:s.textContent }; });
    ok('Add recipe is five tiles in one list, From social media first', JSON.stringify(a.k)==='["social","link","photo","paste","search"]' && a.title==='From social media' && new Set(a.wd).size===1, JSON.stringify({ k:a.k, wd:a.wd }));
    ok('…its words line up with the other tiles\'', Math.max(...a.left)-Math.min(...a.left)<=8, JSON.stringify(a.left));
    ok('…showing the four services\' logos, loaded, and named to a screen reader', JSON.stringify(a.logos)==='[["instagram.svg",true],["tiktok.svg",true],["facebook.svg",true],["youtube.svg",true]]' && /Instagram, TikTok, Facebook, YouTube/.test(a.said), JSON.stringify(a.logos));
    ok('…with no Write it yourself, Your recipes, Recipes or Edit', a.gone.length===0 && !/Write it yourself|Your recipes|Edit/.test(a.txt), JSON.stringify(a.gone));
    if(out) await page.screenshot({ path:shot('add') });
    await tap('[data-pimp="social"]');
    const b = await page.evaluate(()=>{ const s=document.querySelector('#paSheet'), i=s.querySelector('#paImpVal'), c=document.createElement('canvas').getContext('2d'), cs=getComputedStyle(i); c.font=cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
      return { open:[...s.querySelectorAll('a[data-pvopen]')].map(x=>x.getAttribute('href')), boxes:s.querySelectorAll('#paImpVal').length, go:!!s.querySelector('#paImpGo'), paste:/Paste a copied link/.test(s.textContent),
        fits:c.measureText(i.placeholder).width <= i.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight), over:s.scrollWidth-s.clientWidth }; });
    ok('its panel opens the four apps, with one link box and Read it', b.open.length===4 && b.open[1]==='https://www.tiktok.com/' && b.boxes===1 && b.go, JSON.stringify(b));
    ok('…and no Paste a copied link', !b.paste, '');
    ok('…the box\'s own words fit, and nothing runs off the side', b.fits && b.over<=0, JSON.stringify(b));
    if(out) await page.screenshot({ path:shot('social') });

    /* ── B. the recipe read in ─────────────────────────────────────────── */
    await page.fill('#paImpVal', 'Look at this '+LINK+' so good'); await tap('#paImpGo', 1600);
    await page.waitForSelector('#paSaveOnly');
    ok('the link is found in a pasted sentence, and the full recipe asked for', calls.some(c=>c.url===LINK && c.full===true), JSON.stringify(calls));
    const r = await page.evaluate(()=>{ const s=document.querySelector('#paSheet'), h=s.querySelector('.rphero img')   /* SUPERSEDED by v3.70: laid out like a recipe's own page */, rows=[...s.querySelectorAll('#paDyn .pping')];
      return { hero:h && h.complete && h.naturalWidth, wide:h && Math.round(h.getBoundingClientRect().width), name:s.querySelector('#paName').value, about:(s.querySelector('.paabout')||{}).textContent, facts:[...s.querySelectorAll('.rptags > div > span')].map(x=>x.textContent).concat([...s.querySelectorAll('.rptags > .t')].map(x=>x.lastChild.textContent), [(s.querySelector('.rpserv .qstep2 span')||{}).textContent]),
        ing:rows.map(x=>[x.querySelector('.ppingname').firstChild.textContent, (x.querySelector('.ppingamt')||{}).textContent||'', x.querySelector('.ppingname').textContent]), over:s.scrollWidth-s.clientWidth }; });
    ok('it opens on a wide picture and its name', r.hero>=400 && r.wide>300 && r.name==='Sunday flatbread', JSON.stringify(r));
    ok('…a line about it, then its time, servings and diet', r.about===BREAD.about && /* SUPERSEDED by v3.86 (O's ask): tags on the photo, the time at its right; vegan says vegetarian too; the servings top the ingredients */ JSON.stringify(r.facts)==='["Vegan","about 31 h 30 min","8"]', JSON.stringify(r.facts));
    /* SUPERSEDED by v3.79 (O: "The original said" is superfluous, "make sure the ingredient is clear"): the recipe's own words are the row, not a second line under it. Still protects: nothing the recipe says of an ingredient is lost */
    ok('…each ingredient with its amount, in the recipe\'s words', r.ing.length===4 && r.ing[0][1]==='500 g' && r.ing[0][2]==='Strong bread flour (I use stoneground)' && /435/.test(r.ing[1][1]) && r.ing[1][2]==='Warm water (~35°C)' && r.ing[3][2]==='Flaky salt and toppings of your choice', JSON.stringify(r.ing));
    ok('…and once only, where they repeat the row (10g salt)', r.ing[2][2]==='Salt' && !/original said/i.test(await text('#paSheet')), JSON.stringify(r.ing[2]));
    if(out) await page.screenshot({ path:shot('read1') });
    /* SUPERSEDED by v3.70 (O's ask, the same presentation as a saved recipe): the method is behind its box, not under the list */
    await tap('#paTabMethod'); const m1 = await page.locator('#paSheet .pasteps li').count(); if(out) await page.screenshot({ path:shot('read2') }); await tap('#paTabIng');
    ok('…and its numbered method, nothing running off the side', m1===3 && r.over<=0, JSON.stringify({ s:m1, o:r.over }));
    await tap('#paDyn .pping:nth-child(4) [data-pingrm]');
    ok('an ingredient can be taken off, and the count follows', await page.locator('#paDyn .pping').count()===3 && (await text('#paTabIng b'))==='3', await text('#paTabIng b'));

    /* ── C. saved without planning, whole ──────────────────────────────── */
    await tap('#paSaveOnly', 900);
    const P1 = await plan(), s1 = P1.recipes.find(x=>x.name==='Sunday flatbread');
    ok('Save to my recipes keeps it without planning it', !!s1 && Object.values(P1.days).flat().length===0 && !(await has('#paSheet')) && await has('.planweek') /* it was opened from a day's +, so Save goes back to the week */, JSON.stringify(P1.days));
    ok('…with its line, time, diet, link, small picture, servings, method and the original\'s words', s1 && s1.about===BREAD.about && s1.minutes===1890 && s1.minutesEst===true && s1.diet.join()==='vegan,vegetarian' && s1.src===LINK
      && /^data:image\/jpeg/.test(s1.pic) && s1.pic.length<16000 && s1.servings===8 && s1.steps.length===3 && s1.ing[0].said===BREAD.items[0].said, JSON.stringify(Object.assign({}, s1, { pic:'…' })));
    await RF.editRecipe(page, 'Sunday flatbread');
    await page.fill('#paName', 'Flatbread'); await tap('#paGo');
    const s2 = (await plan()).recipes.find(x=>x.name==='Flatbread');
    ok('…and renaming it loses none of that', s2 && s2.id===s1.id && s2.about===s1.about && s2.minutes===1890 && s2.diet.length===2 && s2.ing[0].said===s1.ing[0].said, JSON.stringify(s2 && { a:s2.about, m:s2.minutes }));
    const r1 = (await plan()).recipes.find(x=>x.id==='r1');
    ok('a recipe without them is stored as before', r1 && !('about' in r1) && !('minutes' in r1) && !('diet' in r1), JSON.stringify(r1));

    /* ── D. the meal sheet, its timers, and the list ───────────────────── */
    await RF.toWeek(page); await tap('.pdmore[data-pd="2026-12-25"]', 800); await page.locator('#prList .rwopen', { hasText:'Flatbread' }).first().click(); await page.waitForTimeout(800);
    await tap('.pchip[data-pchip^="2026-12-25|"]', 800);
    await tap('#ppMethod');   // v3.71: the ingredients are first, as on the recipe's page
    const d = await page.evaluate(()=>{ const s=document.querySelector('#ppSheet'); return { about:(s.querySelector('.paabout')||{}).textContent, t:[...s.querySelectorAll('.ptimer')].map(b=>[b.dataset.ptimer, b.dataset.ptlabel]), plain:[...s.querySelectorAll('.ptime')].map(x=>x.textContent) }; });
    ok('a planned meal shows the line and its method\'s times as timers', d.about===BREAD.about && JSON.stringify(d.t)==='[["1800","30 minutes"],["600","10 minutes"],["5400","1 h 30 min"]]', JSON.stringify(d));
    ok('…a day in the fridge is marked, not a button', JSON.stringify(d.plain)==='["24–48 hours"]', JSON.stringify(d.plain));
    await tap('.ptimer', 900);
    ok('a tap starts the timer', /30:00/.test(await text('.ptimer')) && await page.evaluate(()=>document.querySelector('.ptimer').classList.contains('on')), await text('.ptimer'));
    await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 4, 30)); await page.waitForTimeout(900);
    ok('…it counts down', /25:30/.test(await text('.ptimer')), await text('.ptimer'));
    await tap('#ppIng'); await tap('#ppMethod');
    ok('…through a redraw of the sheet', /25:30/.test(await text('.ptimer')), await text('.ptimer'));
    await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 31, 0)); await page.waitForTimeout(1200);
    ok('…and says Done, even if the phone slept past the end', /Done/.test(await text('.ptimer')) && /Timer done: 30 minutes/.test(await page.evaluate(()=>document.body.textContent)), await text('.ptimer'));
    await tap('.ptimer', 400);
    ok('…a tap clears it', /30 minutes/.test(await text('.ptimer')), await text('.ptimer'));
    await tap('#ppIng');
    ok('its ingredients show the water and the recipe\'s words', /Warm water \(~35°C\)/i.test(await text('.ppings')) && /Strong bread flour \(I use stoneground\)/.test(await text('.ppings')) /* SUPERSEDED by v3.79: no "The original said" */ && !/original said/i.test(await text('.ppings')), await text('.ppings'));
    if(out) await page.screenshot({ path:shot('meal') });
    await tap('#ppList', 900);
    const li = await page.evaluate(()=>[...document.querySelectorAll('.smartchip-name')].map(x=>x.textContent.trim().toLowerCase()));
    ok('…but water never goes to the shopping list', li.some(x=>/flour/.test(x)) && !li.some(x=>/water/.test(x)), JSON.stringify(li));
    await RF.closeSheets(page);

    /* ── E. deleting, now in Edit recipe ───────────────────────────────── */
    page.on('dialog', x=>x.accept());
    await RF.editRecipe(page, 'Curry'); await tap('#lbSheet.editing [data-precdel="r1"]');
    ok('a recipe is deleted from its own Edit recipe sheet', !(await plan()).recipes.some(x=>x.id==='r1') && !(await has('#lbSheet')), '');
    await RF.toWeek(page);

    /* ── F. a TikTok that shows nothing ────────────────────────────────── */
    await tap('.pdmore[data-pd="2026-12-26"]', 800); await require('./_recipe-form.js').add(page); await tap('[data-pimp="social"]');
    await page.fill('#paImpVal', 'https://vt.tiktok.com/ZSnope/'); await tap('#paImpGo', 1000);
    ok('a TikTok that would not show its caption says so, with a way on', /TikTok didn't show this video's caption/.test(await text('.pimpnote.err')) && await has('#paImpKeep'), await text('.pimpnote.err'));

    /* ── G. sharing straight in ────────────────────────────────────────── */
    await tap('#paBackChoose'); await tap('[data-pimp="social"]'); await tap('#paShareIn', 800);
    const g = await page.evaluate(()=>({ link:(document.querySelector('#shareInLink')||{}).value, steps:document.querySelectorAll('#shareInSheet .michelp li').length, over:(e=>e?e.scrollWidth-e.clientWidth:99)(document.querySelector('#shareInSheet')) }));
    ok('the share set-up gives this list\'s own link, ending where the shortcut adds the recipe\'s', g.link===`http://127.0.0.1:${port}/?list=v101&k=key9&import=` && g.steps===6 && g.over<=0, JSON.stringify(g));
    if(out) await page.screenshot({ path:shot('share') });
    await ctx.close();

    calls.length=0;
    const S = await mk(false, '&k=key9&import='+encodeURIComponent('Bread '+LINK));
    ok('a browser the shortcut opens for the first time asks for a name, reading nothing yet', calls.length===0 && !(await S.has('#paSheet')), JSON.stringify(calls));
    if(out) await S.page.screenshot({ path:shot('first') });
    await S.page.locator('input:visible').first().fill('O'); await S.page.keyboard.press('Enter'); await S.page.waitForTimeout(500);
    if(!calls.length){ const btn=S.page.locator('button:visible', { hasText:/join|start|continue|go/i }).first(); if(await btn.count()) await btn.click(); }
    await S.page.waitForSelector('#paSaveOnly', { timeout:9000 }).catch(()=>{});
    ok('…then reads the shared recipe', calls.some(c=>c.url===LINK) && (await S.page.evaluate(()=>(document.querySelector('#paName')||{}).value))==='Sunday flatbread', JSON.stringify(calls));
    await S.ctx.close();

    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,400)); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
