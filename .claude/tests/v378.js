/* v3.78 — O, on a call: "I would like the ingredient, method, link [to stay] at the top of the screen when I scroll, so I can always
   change one to the other."

   WHAT THESE CHECKS HAVE TO PROVE, on a phone with a clock and a home bar (59 px and 34 px), on a long recipe:
   A. opened from Recipes, from the week, from the library and just read in: scrolled to the end, the three boxes are at the top, under
      the clock, can be tapped, and nothing shows through behind the clock; before that they sit where they always did;
   B. changing from far down lands on the start of the other part, with the boxes where they were, when that part is short too;
   C. changing at the top of the page moves nothing; a redraw while far down keeps the place; the other buttons still work;
   D. the same while editing, where a field typed in is never behind the boxes;
   E. on a phone with no clock strip, and a narrow one. */
const path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAACAAIBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';
const many = (n, f) => Array.from({ length:n }, (_, i) => f(i+1));
const LONG = { id:"r1", name:"Long stew", emoji:"", servings:4, course:"main", minutes:95, src:"https://stew.example.com/long", pic:JPG,
  ing:many(28, i=>({ name:"spice "+i, cat:"others", qty:1, weight:i+" g" })), steps:many(16, i=>`Step ${i}: stir slowly and simmer for 5 minutes, so that nothing catches on the bottom of the pot.`) };
const SHORT = { id:"r2", name:"Short method", emoji:"", servings:4, src:"", steps:["Roast it."], ing:many(28, i=>({ name:"herb "+i, cat:"others", qty:1, weight:"" })) };
const seed = `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    plan:{ days:{ "2026-12-24":[{ id:"p1", kind:"recipe", name:"Long stew", emoji:"", cat:"", rid:"r1", slot:"dinner", serves:0 }] }, saved:[], recipes:${JSON.stringify([LONG, SHORT])} } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
})()`;

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[]; const shot = n => out.replace(/\.png$/,'')+'-'+n+'.png';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));   // Thursday 24 Dec 2026, midday
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  await ctx.route('**/api/recipe', r => r.fulfill({ status:404, contentType:'application/json', body:'{"code":"no_pic"}' }));
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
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
  const cdp = await ctx.newCDPSession(page), inset = async(top, bottom)=>{ await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets:{ top, bottom } }); await page.waitForTimeout(300); };
  /* SUPERSEDED by v3.79 (O's ask): the recipe's name stands over the boxes, so they stop 54 px lower and the strip behind the clock is the name's bar; both are one block, .rphead.
     Still protected: the boxes stay, free to tap, nothing shows behind the clock, and a part opens at its start. */
  /* where the boxes are, what is on top there, and what is on top behind the clock */
  const at = (safe) => page.evaluate(safe=>{ const s=document.querySelector('.rpage'), t=s.querySelector('.rphead'), kids=[...t.querySelector('.rptabs').children], b=kids.map(k=>k.getBoundingClientRect()), hit=(x,y)=>document.elementFromPoint(x,y);
    const first=s.querySelector('.rppart .rpserv, .rppart li, .rppart .pping')   /* v3.86: Serves is the first line over the ingredients */, f=first && first.getBoundingClientRect(), foot=s.querySelector('.rpfoot').getBoundingClientRect();
    return { top:Math.round(b[0].top), bottom:Math.round(b[0].bottom), free:kids.every((k,i)=>{ const h=hit(b[i].left+b[i].width/2, b[i].top+b[i].height/2); return h && (h===k || k.contains(h)); }),
      clock:safe ? [20,120,195,300,370].every(x=>[2,safe/2,safe-3].every(y=>{ const h=hit(Math.min(x,innerWidth-8),y); return h && (h===t || t.contains(h)); })) : true, stuck:t.classList.contains('stuck'),
      y:Math.round(s.scrollTop), max:Math.round(s.scrollHeight-s.clientHeight), first:first ? first.textContent.replace(/\s+/g,' ').trim().slice(0,12) : '', gap:f ? Math.round(f.top-b[0].bottom) : null, foot:Math.round(foot.bottom), on:(t.querySelector('.on span')||{}).textContent, side:s.scrollWidth-s.clientWidth }; }, safe);
  const to = async y=>{ await page.evaluate(y=>{ const s=document.querySelector('.rpage'); s.scrollTop = y<0 ? s.scrollHeight : y; }, y); await page.waitForTimeout(250); };
  try{
    await inset(59, 34);
    const probe = await page.evaluate(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;height:env(safe-area-inset-top)'; document.body.append(d); const h=d.getBoundingClientRect().height; d.remove(); return h; });
    ok('precondition: the page has a 59 px clock strip', probe===59, String(probe));
    await tap('#planNav, #planNavP', 800); await require('./_recipe-form.js').week(page);

    /* ── A–C. the same on every way in ────────────────────────────────── */
    const run = async(name, open, ing, method, pic)=>{ await open();
      const a0 = await at(59);
      ok(name+': at rest the boxes are in their place, with no strip', a0.top>240   /* v3.86: no meal row above them any more */ && !a0.stuck && a0.free, JSON.stringify(a0));
      await tap(method); const m0 = await at(59); ok('…changing there moves nothing', m0.top===a0.top && m0.y===0 && m0.on==='Method', JSON.stringify(m0)); await tap(ing);
      await to(-1); const a1 = await at(59); if(out && pic) await page.screenshot({ path:shot(pic) });
      ok('…at the end of a long list they are right under the clock, free to tap', a1.stuck && a1.top>=113 && a1.top<=124 && a1.free, JSON.stringify(a1));
      ok('…with nothing showing behind the clock, and the bottom buttons in place', a1.clock && a1.foot===844 && a1.side<=0, JSON.stringify(a1));
      await tap(method); const a2 = await at(59); if(out && pic) await page.screenshot({ path:shot(pic+'-method') });
      ok('…Method opens on step 1, the boxes where they were', a2.on==='Method' && a2.top===a1.top && a2.gap>=0 && a2.gap<=110   /* SUPERSEDED by v3.88 (O's pick): Cook is over step 1 */ && a2.stuck, JSON.stringify(a2));
      await to(-1); await tap(ing); const a3 = await at(59);
      ok('…and Ingredients on its first line, from the last step', a3.on==='Ingredients' && a3.top===a1.top && a3.gap>=0 && a3.gap<=110 /* SUPERSEDED by SUPERSEDED by v4.01 (O's pick): Cook and Serves are under the boxes, on both parts */, JSON.stringify(a3));
      await to(0); const a4 = await at(59); ok('…back at the top the page is as it was', a4.top===a0.top && !a4.stuck, JSON.stringify(a4)); };
    await run('from the week', ()=>tap('.pchip[data-pchip="2026-12-24|p1"]', 700), '#ppIng', '#ppMethod', 'week');
    await to(500); const y1 = (await at(59)).y; await tap('.rpbarmore'); await tap('.rpdim'); ok('a redraw while scrolled keeps the place and the boxes', (await at(59)).y===y1 && (await at(59)).stuck, JSON.stringify(await at(59))); await RF.closeSheets(page);
    await RF.openRecipes(page); await run('from Recipes', ()=>tap('[data-propen="r1"]', 700), '#lbIng', '#lbMethod', 'mine');

    /* D. editing */
    await RF.openEdit(page); await page.waitForTimeout(600); await to(-1); const e1 = await at(59); ok('while editing they stay too', e1.stuck && e1.top>=113 && e1.top<=124 && e1.free, JSON.stringify(e1));
    await tap('#lbMethod'); const e2 = await at(59); ok('…and change to the steps from the end of the list', e2.on==='Method' && e2.top===e1.top && e2.gap>=0 && e2.gap<=110, JSON.stringify(e2)); if(out) await page.screenshot({ path:shot('edit') });
    await page.evaluate(()=>{ const f=document.querySelector('[data-pstep="1"]'); f.closest('.rpage').scrollTop += f.getBoundingClientRect().top - 130; f.focus({ preventScroll:true }); }); await page.waitForTimeout(600);
    const e3 = await page.evaluate(()=>{ const f=document.querySelector('[data-pstep="1"]'), s=f.closest('.rpage'), t=document.querySelector('.rphead'); return { top:f.getBoundingClientRect().top, boxes:t.getBoundingClientRect().bottom, margin:getComputedStyle(f).scrollMarginTop, y:s.scrollTop, page:scrollY, sheet:s.getBoundingClientRect().top }; }); ok('…a field typed in is not left behind them', e3.top>=e3.boxes, JSON.stringify(e3));
    await tap('#edCancel'); await tap('#lbBack');

    /* B. a short method */
    await tap('[data-propen="r2"]', 700); await to(-1); const s1 = await at(59); await tap('#lbMethod'); const s2 = await at(59); if(out) await page.screenshot({ path:shot('short') });
    ok('a one-step method keeps the boxes at the top, its step under them', s2.top===s1.top && s2.stuck && s2.first==='Roast it.' && s2.gap>=0 && s2.gap<=110, JSON.stringify([s1, s2]));
    await tap('#lbIng'); ok('…and one tap goes back', (await at(59)).on==='Ingredients' && (await at(59)).top===s1.top, ''); await tap('.rpback').catch(()=>{}); await RF.closeSheets(page);

    /* the library, and one just read in */
    const { LIBRARY } = await import('file://'+path.join(__dirname, '../../js/data/library.js')); const L = LIBRARY.filter(x=>x.ing.length>=12 && x.steps.length>=7)[0];
    await RF.openRecipes(page); await tap('[data-prsrc="library"]', 1200); await run('from the library', ()=>tap(`[data-libopen="${L.id}"]`, 700), '#lbIng', '#lbMethod', 'library'); await RF.closeSheets(page);
    await page.unroute('**/api/recipe'); await page.route('**/api/recipe', r=>r.fulfill({ status:200, contentType:'application/json', body:JSON.stringify({ title:'Read in', servings:4, items:LONG.ing.map(x=>({ name:x.name, qty:1, weight:x.weight, category:'others' })), steps:LONG.steps, source:'https://a.example.com/x' }) }));
    await RF.toWeek(page); await tap('.pdmore[data-pd="2026-12-25"]'); await require('./_recipe-form.js').add(page); await tap('#paSheet [data-pimp="link"]'); await page.fill('#paImpVal','https://a.example.com/x'); await tap('#paImpGo', 1200);
    await run('just read in from a link', async()=>{ await page.waitForSelector('#paTabMethod'); }, '#paTabIng', '#paTabMethod', 'read'); await RF.closeSheets(page);

    /* ── E. other phones ──────────────────────────────────────────────── */
    await inset(0, 0); await page.setViewportSize({ width:320, height:640 }); await RF.toWeek(page); await tap('.pchip[data-pchip="2026-12-24|p1"]', 700); await to(-1);
    const n1 = await at(0); if(out) await page.screenshot({ path:shot('narrow') }); ok('on a narrow phone with no clock strip they are at the top, under the name', n1.stuck && n1.top>=54 && n1.top<=64 && n1.free && n1.side<=0, JSON.stringify(n1));
    await tap('#ppMethod'); const n2 = await at(0); ok('…and change there too', n2.on==='Method' && n2.top===n1.top && n2.gap>=0 && n2.gap<=110, JSON.stringify(n2));
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,300)); if(out) await page.screenshot({ path:shot('stopped') }).catch(()=>{}); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(c||!x?'':'   '+x)); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
