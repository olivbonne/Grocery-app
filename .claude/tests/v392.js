/* v3.92 — O, Dec 27: "allow the recipe to have configuration like shop : ie list, 2 tile, 3 tile accross, 4 accross or variable. Then also move the
   tile settings into looks, and have a toggle allowing different look for plan and shop."

   WHAT THESE CHECKS HAVE TO PROVE
   A. a phone that has touched nothing sees what it saw: Shop's tiles and the recipes two across, whatever Shop's own layout is, and nothing is stored;
   B. Settings › Look has the tiles (the switch, the layouts, Group by category and subcategory, Show all info, Icons, Advanced tile look) and Shopping has none;
   C. each of the five layouts, in Saved and in the Library: the right number to a row, nothing off the side, no name cut in the middle of a word, every
      button big enough and inside its card, and a tap still opens the recipe or its Plan sheet; on a narrow phone and in French too;
   D. the switch: off, the recipes wear Shop's layout and follow it; on again, Plan's own pick is back; Undo works; Shop never changes with Plan's pick;
   E. a layout is part of a style: the look a style saves has both keys, and Reset look takes them away;
   F. the web's results have the layout too, and one that could not be read says why in full;
   G. picking a recipe for a day works from every layout. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAACAAIBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const ing = n => [{ name:n, cat:"meat", qty:1, weight:"" }];
const recipes = [ { id:"r1", name:"Beef stew", servings:4, course:"main", minutes:95, src:"", pic:JPG, steps:["Simmer."], ing:ing("beef") },
  { id:"r2", name:"Roast chicken with lemon and thyme potatoes", servings:4, src:"", steps:[], ing:ing("chicken") },
  { id:"r3", name:"Dal", servings:4, src:"", steps:[], ing:ing("lentils") }, { id:"r4", name:"Boeuf bourguignon", servings:4, src:"", pic:JPG, steps:[], ing:ing("beef") },
  { id:"r5", name:"Pumpkin soup", servings:4, src:"", steps:[], ing:ing("pumpkin") } ];
const seed = x => `(() => { if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(['milk','bread','eggs','rice','oats'].map((n,i)=>({ id:'i'+i, name:n, qty:1, cat:'fresh', sub:'', weight:'', note:'', where:'', checked:false, by:'O' })))}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", plan:${JSON.stringify({ days:{}, saved:[], recipes })} }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
  localStorage.setItem("ml_displays", JSON.stringify({shop:"large",plan:"large"})); ${x||''} })()`;

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const start = async (extra, size) => { const ctx = await browser.newContext({ viewport:size||{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body:STUB }));
    await ctx.route('**/api/recipe', r => r.fulfill({ status:422, contentType:'application/json', body:JSON.stringify({ code:'blocked' }) }));
    await ctx.route('**/api/recipe-search', r => r.fulfill({ status:200, contentType:'application/json', body:JSON.stringify({ source:'web', results:[1,2,3,4,5,6].map(i=>({ title:'Lasagne al forno '+i, url:(i%2?'https://www.tiktok.com/@a/video/':'https://cook.example.com/')+i, site:'cook.example.com', pic:JPG })) }) }));
    const page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); }); page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(seed(extra)); await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await page.waitForTimeout(1500);
    const P = { page, ctx, end:()=>ctx.close(), tap:async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||350); },
      js:async(sel, w)=>{ await page.evaluate(s=>{ const e=document.querySelector(s); if(!e) throw new Error('not there: '+s); e.click(); }, sel); await page.waitForTimeout(w||350); },
      ls:k=>page.evaluate(k=>localStorage.getItem(k), k), n:sel=>page.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length).length, sel), text:sel=>page.evaluate(s=>{ const e=document.querySelector(s); return e ? e.textContent.replace(/\s+/g,' ').trim() : ''; }, sel),
      shot:async n=>{ if(out) await page.screenshot({ path:out.replace(/\.png$/,'')+'-'+n+'.png' }); } };
    P.plan = () => P.tap('#planNav, #pvRecipes, #planNavS', 1300); P.shop = () => P.tap('#cartNav, #cartNavP, #shopNavP', 1300);
    P.sett = async s => { await openSettings(page, true); await openSettings(page, true); await P.js(`.optsect[data-sect="${s}"]`, 400); };
    /* the wall as it is drawn: how many cards on its fullest row, and what is wrong with any card */
    P.wall = sel => page.evaluate(sel => { const w=document.querySelector(sel || '.rwall'), cs=[...w.querySelectorAll('.rwc')].filter(c=>c.getClientRects().length), R=e=>e.getBoundingClientRect(), rows={}, bad=[];
      for(const c of cs){ const r=R(c), k=Math.round(r.top); rows[k]=(rows[k]||0)+1; const nm=(c.querySelector('b')||c).textContent; if(r.left<0 || r.right>innerWidth+.5) bad.push('off the side: '+nm);
        for(const b of c.querySelectorAll('.rwpin')){ const q=R(b); if(q.width<44 || q.height<44) bad.push('small button: '+nm); if(q.left<r.left-1 || q.right>r.right+1 || q.top<r.top-1 || q.bottom>r.bottom+1) bad.push('button outside: '+nm); const s=c.querySelector('.rwsaved'); if(s && R(s).right>q.right-22 && R(s).top<q.bottom && R(s).bottom>q.top) bad.push('mark under the button: '+nm); }
        for(const t of c.querySelectorAll('.rwt b, .rwfind b')) if(t.scrollWidth>t.clientWidth+1 && getComputedStyle(t).whiteSpace!=='nowrap') bad.push('word cut: '+nm); const t=c.querySelector('.rwt'); if(t && (R(t).top<r.top-1 || R(t).bottom>r.bottom+1)) bad.push('words outside: '+nm); }
      if(w.classList.length>1) for(const g of w.querySelectorAll('.rwart .ill')){ /* not the plain wall, left as it was */ const c=g.closest('.rwc'), q=R(g), r=R(c.querySelector('.rwt b')); if(q.height<12 || q.bottom>r.top+3 && q.right>r.left && q.left<r.right) bad.push('drawing under the words: '+c.textContent); }
      if(document.documentElement.scrollWidth>innerWidth+1) bad.push('the page slides sideways');
      return { cls:w.className, most:Math.max(...Object.values(rows)), n:cs.length, w:Math.round(R(cs[1]).width), h:Math.round(R(cs[1]).height), bad }; }, sel);
    return P; };
  const want = { variable:null, list:1, simple:2, comfy:3, compact:4 };
  const jobs = [
  async () => { /* ── A and B: nothing touched; where the settings are ── */
    const P = await start('localStorage.setItem("ml_largecols","3");'); const shop = () => P.page.evaluate(()=>[document.querySelector('#zoomer').className, ...[...document.querySelectorAll('#zoomer .pill')].map(e=>{ const r=e.getBoundingClientRect(); return [r.left,r.top,r.width,r.height].map(Math.round).join(); })].join('|'));
    const s0 = await shop(); ok('untouched, Shop is as it was set: three across', /grid3/.test(s0), s0.slice(0,80));
    await P.plan(); const w0 = await P.wall(); ok('…and the recipes are two across, on the same plain wall as before', w0.cls==='rwall' && w0.most===2 && w0.w===w0.h && !w0.bad.length, JSON.stringify(w0)); await P.shot('untouched');
    ok('…with nothing stored for them', (await P.ls('ml_rcpcols'))===null && (await P.ls('ml_looksame'))===null, '');
    const names = sc => P.page.evaluate(sc=>[...document.querySelectorAll(`.optgrpbody[data-sc="${sc}"] > .optcell`)].filter(e=>e.getClientRects().length).map(e=>(e.querySelector('.optsname, .optlabel, .olb-t > span')||e).childNodes[0].textContent.trim()).join('|'), sc);
    /* SUPERSEDED by v4.14 (O): Their categories is Category buttons, and Tile style is under it */
    await P.sett('Look'); const l = await names('Look'), TI = 'Tiles|Different look for Recipes and Shop|Items on Shop|Recipes|Regulars on Shop|Category buttons|Tile style|Group by category|Group by subcategory|Show all info|Icons';
    ok('Look has the tiles in one card, then Advanced look and Advanced tile look', l.endsWith(`Text size|${TI}|Advanced look|Advanced tile look`), l); await P.page.evaluate(()=>document.querySelector('[data-opt-rlook]').scrollIntoView({ block:'center' })); await P.shot('look');
    ok('the switch is on, Shop\'s row shows Comfy and Plan\'s shows Simple', await P.n('[data-opt-apart="1"].on')===1 && await P.n('[data-opt-qlook="comfy"].on')===1 && await P.n('[data-opt-rlook="simple"].on')===1 && await P.n('.seglook .on')>=2, '');
    await P.js('#optTileLook'); ok('Advanced tile look opens from there, and Back returns to Look', (await P.text('.topfix .title, .title.disp'))==='Advanced tile look', await P.text('.title.disp')); await P.js('#lookBack'); ok('…to Look', (await P.text('.title.disp'))==='Look', await P.text('.title.disp'));
    await P.sett('Shopping'); const sh = await names('Shopping'); ok('Shopping has no tile setting left', sh==='Your shop|Your shops|Behaviour|Adding|Prices|Membership' /* v4.11: Prices & cards is two; v3.96: Tools */, sh);
    /* D: Plan's pick leaves Shop alone; the switch */
    await P.sett('Look'); await P.js('[data-opt-rlook="compact"]'); ok('a pick for the recipes is kept', (await P.ls('ml_rcpcols'))==='4' && (await P.ls('ml_largecols'))==='3' && await P.n('[data-opt-rlook="compact"].on')===1, ''); await P.js('#undoBtn'); ok('…Undo puts it back, with nothing stored', (await P.ls('ml_rcpcols'))===null && await P.n('[data-opt-rlook="simple"].on')===1, '');
    await P.js('[data-opt-rlook="compact"]'); await P.shop(); ok('…and Shop is as it was', (await shop())===s0, '');
    await P.sett('Look'); await P.js('[data-opt-apart="0"]'); ok('switched off: one row for both', await P.n('[data-opt-rlook]')===0 && await P.n('[data-opt-qlook]')===5 && (await names('Look')).includes('Different look for Recipes and Shop|Items and recipes|Regulars on Shop'), await names('Look')); await P.shot('look-one');
    await P.plan(); ok('…the recipes wear Shop\'s layout', (await P.wall()).most===3, JSON.stringify(await P.wall())); await P.sett('Look'); await P.js('[data-opt-qlook="list"]'); await P.plan(); ok('…and follow it when it changes', / c1/.test((await P.wall()).cls), (await P.wall()).cls);
    await P.sett('Look'); await P.js('[data-opt-apart="1"]'); await P.plan(); const w4 = await P.wall(); ok('switched on again, Plan has its own pick back', / c4/.test(w4.cls) && (await P.ls('ml_largecols'))==='1', w4.cls);
    await P.page.reload({ waitUntil:'domcontentloaded' }); await P.page.waitForTimeout(1500); await P.plan(); ok('…also after the app is opened again', / c4/.test((await P.wall()).cls), '');
    /* E */
    await P.sett('Look'); await P.js('[data-opt-apart="0"]'); await P.page.evaluate(()=>{ window.__same=1; }); await P.js('#styleReset', 2200); ok('Reset look takes both away: they are part of the look', (await P.ls('ml_rcpcols'))===null && (await P.ls('ml_looksame'))===null, JSON.stringify([await P.ls('ml_rcpcols'), await P.ls('ml_looksame')])); await P.end(); },
  ...['390,en','360,fr'].map(k => async () => { const [w, lang] = k.split(','); /* ── C, F, G ── */
    const P = await start(`localStorage.setItem("ml_lang","${lang}");`, { width:+w, height:844 }); const at = k+': ';
    for(const [id, cols] of Object.entries(want)){ await P.sett('Look'); if(!(await P.n(`[data-opt-rlook="${id}"].on`))) await P.js(`[data-opt-rlook="${id}"]`); await P.plan(); if(await P.n('#webBack')) await P.js('#webBack'); 
      const a = await P.wall(); await P.shot(lang+'-'+id); ok(at+id+': Saved', a.n===5 && !a.bad.length && (cols ? a.most===Math.min(cols, 4) : a.most>=2), JSON.stringify(a));
      await require('./_recipe-form.js').ideas(P.page); const b = await P.wall('#libList .rwall'); await P.shot(lang+'-'+id+'-lib'); ok(at+id+': the Library', b.n===60 && !b.bad.length && (cols ? b.most===cols : b.most>=2), JSON.stringify(b));
       await P.tap('[data-propen="r1"]', 600); ok(at+id+': a tap on a card opens the recipe', (await P.text('.rpbody h2'))==='Beef stew', ''); await P.js('#lbBack', 500); await require('./_recipe-form.js').planPick(P.page, 'r1'); ok(at+id+': its button opens the Plan sheet', await P.n('#rdSheet')===1, ''); await P.js('[data-rdclose], #rdCancel, #rdBg', 500).catch(async()=>{ await P.page.mouse.click(+w/2, 20); await P.page.waitForTimeout(400); });
      await P.page.evaluate(()=>localStorage.setItem('ml_recby','old')); await P.js('#pvWeek', 500); await P.js('#pvRecipes', 500); const o = await P.wall(), ow = await P.page.evaluate(()=>[...document.querySelectorAll('.rwall .rwc:not(.rwfind)')].filter(e=>!e.closest('#libList, .rwslide')).map(c=>c.textContent)); await P.shot(lang+'-'+id+'-ago'); ok(at+id+': sorted by longest ago, each says so', !o.bad.length && ow.length===5 && ow.every(x=>/not planned yet|pas encore/i.test(x)), JSON.stringify([o, ow])); await P.page.evaluate(()=>localStorage.removeItem('ml_recby'));
      if(lang==='en'){ await P.js('#planAddFab', 500); await P.js('#addFan [data-way="type"]', 500); await P.page.fill('#webQ', 'lasagne'); await P.js('#webGo', 800); const c = await P.wall(); await P.js('[data-webadd="1"]', 800); await P.shot('web-'+id); const e = await P.page.evaluate(()=>{ const c=document.querySelector('.rwc.err'), m=c && c.querySelector('.rwmsg'); if(!m) return null; const r=m.getBoundingClientRect(), k=c.getBoundingClientRect(); return { t:m.textContent, all:m.scrollWidth<=m.clientWidth+1 && r.bottom<=k.bottom+1 && r.right<=k.right && r.top>=k.top }; });
        ok(id+': the web\'s results too, and one that failed says why in full', c.n===6 && !c.bad.length && (cols ? c.most===cols : c.most>=2) && e && e.t.length>20 && e.all, JSON.stringify([c, e])); await P.js('#webBack'); } }
    if(lang==='en'){ await P.js('#pvWeek', 700); await P.js('[data-pd]', 600); const d = await P.wall().catch(()=>null); if(d){ await P.tap('.rwc .rwopen', 700); }
      const days = await P.page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('ml_cache_v101')).plan.days).flat().length); ok('picking for a day, a tap on a card plans it there', days===1, JSON.stringify([d, days])); }
    await P.end(); }) ];
  try{ await Promise.all(jobs.map(j=>j())); }catch(e){ ok('the suite ran to its end', false, e.stack.slice(0,500)); }
  ok('no page errors', !errors.length, errors.join(' / '));
  results.forEach(([n,c,x])=>console.log((c?'PASS':'FAIL')+'  '+n+(c||!x?'':'   '+x))); console.log(`\n${results.filter(r=>r[1]).length}/${results.length} passed`);
  await browser.close(); process.exit(results.every(r=>r[1])?0:1);
})();
