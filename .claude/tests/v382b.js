/* v3.82 — what the app says when a social post gives no recipe, and a recipe's words shared straight in.

   WHAT THESE CHECKS HAVE TO PROVE:
   - when the site never showed the caption, the app says that, naming the site, in both languages, and never that the caption "doesn't
     list the ingredients" (O's eight Instagram posts, 26 December 2026: their captions did);
   - a caption that did come through and has no ingredients in it still says so, also when the reader answers with an empty recipe,
     and the ways on are there (paste, keep the link, a photo);
   - the words of a recipe shared through the Shortcut are read as pasted text, with the link among them kept as the recipe's source;
     a link with a line of an app's own words around it is still read as a link. */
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
const IG = 'https://www.instagram.com/reel/HID/', TT = 'https://vt.tiktok.com/ZSday/', PAGE = 'https://recipes.example.com/soup';
const WORDS = `Lemon pasta
200 g spaghetti
1 lemon
50 g parmesan
Boil the pasta for 9 minutes, toss with the rest and serve.
${IG}`;
const ING = [{ name:'spaghetti', qty:1, weight:'200 g', category:'bulk' }, { name:'lemon', qty:1, weight:'', category:'produce' }];

(async () => {
  const [port,out]=process.argv.slice(2); const shot = n => out ? out.replace(/\.png$/, '-'+n+'.png') : '';
  const errors=[], calls=[];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const mk = async(query, lang)=>{
    const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
    await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    await ctx.route('**/api/recipe', r => { let b={}; try{ b=JSON.parse(r.request().postData()||'{}'); }catch(e){} calls.push(b);
      const send=(st,x)=>r.fulfill({ status:st, contentType:'application/json', body:JSON.stringify(x) });
      if(b.picOnly) return send(404, { error:'x', code:'no_pic' });
      if(b.url===IG) return send(502, { error:'x', code:'no_caption', hidden:true });
      if(b.url==='https://www.instagram.com/p/SHORT/') return send(502, { error:'x', code:'no_caption', caption:'So good' });
      if(b.url===TT) return send(200, { title:'My day', servings:4, items:[], steps:[] });
      if(b.url===PAGE) return send(200, { title:'Soup', servings:4, items:ING, steps:['Simmer.'] });
      if(b.text) return send(200, { title:'Lemon pasta', servings:2, items:ING, steps:['Boil the pasta for 9 minutes.'] });
      return send(400, { error:'?', code:'missing' }); });
    const page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(seed(true)); if(lang) await page.addInitScript(l=>localStorage.setItem('ml_lang', l), lang);
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101${query||''}`, { waitUntil:'domcontentloaded' }); await page.waitForTimeout(1600);
    const tap = async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||600); };
    const err = async url => { await tap('.pdmore[data-pd="2026-12-26"]', 800); await require('./_recipe-form.js').add(page); await tap('[data-pimp="type"]'); await page.fill('#webQ', url); await tap('#webGo', 1000);
      const r = await page.evaluate(()=>({ t:((document.querySelector('.pimpnote.err')||{}).textContent||'').trim(), ways:['#paImpPaste','#paImpKeep'].every(s=>document.querySelector(s)), over:(e=>e.scrollWidth-e.clientWidth)(document.querySelector('#paSheet')) })); return r; };
    return { ctx, page, tap, err, plan: ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan) };
  };
  try{
    const A = await mk(); await A.tap('#planNav, #pvRecipes'); await require('./_recipe-form.js').week(A.page);
    const a = await A.err(IG); if(out) await A.page.screenshot({ path:shot('hidden') });
    ok('a caption Instagram never showed is said to be that, with the way on', a.t==="Instagram didn't show us this post's caption, so it can't be read here." /* v4.03: O doesn't want screenshots as a way in */ && a.ways && a.over<=0, JSON.stringify(a));
    await RF.toWeek(A.page); const b = await A.err('https://www.instagram.com/p/SHORT/');
    ok('one that came through without ingredients still says so', /^That post's caption doesn't list the ingredients/.test(b.t) && b.ways, JSON.stringify(b));
    await RF.toWeek(A.page); const c = await A.err(TT);
    ok('…also when the reader answers with an empty recipe, with the same ways on', /^That TikTok's description doesn't list the ingredients/.test(c.t) && c.ways, JSON.stringify(c));
    await A.ctx.close();
    const F = await mk('', 'fr'); await F.tap('#planNav, #pvRecipes'); await require('./_recipe-form.js').week(F.page); const f = await F.err(IG); if(out) await F.page.screenshot({ path:shot('fr') });
    ok('…and in French', /^Instagram ne nous a pas montré la légende/.test(f.t) && f.over<=0, JSON.stringify(f)); await F.ctx.close();

    calls.length=0; const W = await mk('&import='+encodeURIComponent(WORDS)); await W.page.waitForSelector('#paSaveOnly', { timeout:9000 }).catch(()=>{});
    const w = await W.page.evaluate(()=>({ name:(document.querySelector('#paName')||{}).value, from:(l=>l ? 'From '+l.title : '')(document.querySelector('#paSheet .ppsrc[href]'))   /* SUPERSEDED by v3.86 (O's ask): the Link box names the site */, url:location.search })); if(out) await W.page.screenshot({ path:shot('words') });
    ok('the words of a recipe shared in are read as text, the link not asked for', calls.length===1 && !calls[0].url && /200 g spaghetti/.test(calls[0].text||'') && w.name==='Lemon pasta' && !/import=/.test(w.url), JSON.stringify([calls,w]));
    await W.tap('#paSaveOnly', 800); const r = ((await W.plan()).recipes||[]).find(x=>x.name==='Lemon pasta');
    ok('…and the link among them stays as where it came from', /^From instagram/i.test(w.from) && r && r.src===IG, JSON.stringify([w, r])); await W.ctx.close();
    calls.length=0; const L = await mk('&import='+encodeURIComponent('Look at this soup, I had it every day for a week and it is so good, bake some bread with it! '+PAGE)); await L.page.waitForSelector('#paSaveOnly', { timeout:9000 }).catch(()=>{});
    ok('a link with an app\'s own line around it is still read as a link', calls.length>=1 && calls[0].url===PAGE && !calls[0].text, JSON.stringify(calls)); await L.ctx.close();
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,400)); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
