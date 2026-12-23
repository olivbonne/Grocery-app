/* v3.62 — keep a recipe's link even when the link cannot be read.

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Thursday 24 Dec 2026):
   - a TikTok whose caption has no ingredients offers "Keep the link and write it yourself"; one tap opens the form with
     "From vt.tiktok.com" and the TikTok's picture, and no ingredients were invented;
   - the recipe typed in there is saved with the TikTok link and the picture, and its meal sheet shows the picture as a
     link to the TikTok;
   - a TikTok caption starts the name, without its hashtags;
   - a page that could not be read offers the same button, and its recipe keeps the link with no picture;
   - the add sheet (O's order): Recipe | Just a food, then Your recipes, folded each time the sheet opens, then Search · Link ·
     Photo · Paste text; no "Plan again in one tap" chips; and a recipe with a picture shows it in Your recipes.

   TEST-BUG NOTES CARRIED FORWARD: as v361.js (drive the real control; assert WHICH value; idempotent seed; fixed clock). */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);

/* a real, decodable 2 × 2 jpeg — the seed's stored thumbnail */
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAACAAIBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';
const seed = `(() => {
  if(localStorage.getItem("ml_me")) return;
  const days={ "2026-12-24":[{id:"a1",kind:"recipe",name:"Curry",emoji:"",cat:"",rid:"r1",slot:"dinner",serves:0}] };
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    plan:{ days, saved:[], recipes:[
      {id:"r1",name:"Curry",emoji:"",servings:4,src:"https://www.tiktok.com/@cook/video/123",pic:${JSON.stringify(JPG)},steps:["Cook."],ing:[{name:"rice",cat:"",qty:1,weight:""}]},
      {id:"r2",name:"Lemon tart",emoji:"",servings:6,src:"https://www.example.com/tart",steps:[],course:"dessert",ing:[{name:"lemons",cat:"",qty:3,weight:""}]},
      {id:"r3",name:"Toast",emoji:"",servings:1,src:"",steps:[],ing:[{name:"bread",cat:"",qty:1,weight:""}]},
      {id:"r4",name:"Planted",emoji:"",servings:2,src:"https://www.example.com/p",pic:"javascript:alert(1)",steps:[],ing:[{name:"egg",cat:"",qty:1,weight:""}]} ] } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
})()`;

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[], calls=[];
  const fr = fs.readFileSync(path.join(ROOT,'js','i18n.js'),'utf8');
  ok('the new words have their French', fr.includes('"Keep the link and write it yourself":'), '');

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));   // Thursday 24 Dec 2026, midday
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  let PNG = '';   // a 400 × 300 png made in the page, standing in for a cover picture the server fetched
  const ING = [{ name:'onion', qty:1, weight:'', category:'vegetable' }];
  await ctx.route('**/api/recipe', r => {
    let b = {}; try{ b = JSON.parse(r.request().postData()||'{}'); }catch(e){}
    calls.push(b);
    const send = (st, body)=>r.fulfill({ status:st, contentType:'application/json', body:JSON.stringify(body) });
    if(b.url==='https://recipes.example.com/soup') return send(200, { title:'Soup', servings:4, items:ING, steps:['Simmer.'], pic:PNG });
    if(b.url==='https://vm.tiktok.com/ZMx/') return send(502, { error:'no', code:'no_caption', caption:'Best pasta ever 🍝', pic:PNG });
    if(b.url==='https://vt.tiktok.com/ZSGv/') return send(502, { error:'no', code:'no_caption', caption:'', pic:PNG });
    if(b.url==='https://vt.tiktok.com/Tags/') return send(502, { error:'no', code:'no_caption', caption:'Garlic noodles #fyp #easyrecipe', pic:PNG });
    if(b.url==='https://blocky.example.com/r') return send(502, { error:'no', code:'fetch_failed' });
    if(b.dish) return send(200, { title:'Pasta', servings:2, items:ING, steps:[] });
    if(b.text) return send(200, { title:'Pasted', servings:2, items:ING, steps:[] });
    return send(400, { error:'?', code:'missing' });
  });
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
  const plan = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan);
  const recipe = async nm=>((await plan()).recipes||[]).find(r=>r.name===nm) || null;
  const picSize = p=>page.evaluate(src=>new Promise(res=>{ const i=new Image(); i.onload=()=>res([i.naturalWidth,i.naturalHeight]); i.onerror=()=>res(null); i.src=src; }), p);
  const linkImport = async(day, url)=>{ await tap(`.pdmore[data-pd="${day}"]`); await tap('#prNew'); /* SUPERSEDED by v3.63: + opens Recipes to pick for the day; its Add recipe opens this sheet */ await tap('[data-pimp="link"]');
    await page.fill('#paImpVal', url); await tap('#paImpGo', 1200); };

  try{
    PNG = await page.evaluate(()=>{ const c=document.createElement('canvas'); c.width=300; c.height=400; const x=c.getContext('2d');
      x.fillStyle='#E2502C'; x.fillRect(0,0,300,400); return c.toDataURL('image/png'); });
    await tap('#planNav, #planNavP');
    const form = ()=>page.evaluate(()=>({ name:(document.getElementById('paName')||{}).value, from:((document.querySelector('.pafrom')||{}).textContent||'').trim(),
      pic:!!document.querySelector('.pafrompic[src^="data:image/jpeg;base64,"]'), ing:document.querySelectorAll('#paSheet [data-paing], #paSheet .paing').length }));

    /* ── 0. the add sheet's order ────────────────────────────────────────── */
    await tap('.pdmore[data-pd="2026-12-25"]'); await tap('#prNew'); /* SUPERSEDED by v3.63: + opens Recipes to pick for the day; its Add recipe opens this sheet */
    const ord = await page.evaluate(()=>{ const s=document.querySelector('#paSheet'); if(!s) return null;
      const y=sel=>{ const e=s.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().top) : null; };
      return { kind:y('.pakind'), rec:y('#paRecToggle'), imp:y('[data-pimp="search"]'), open:(s.querySelector('#paRecToggle')||{getAttribute:()=>null}).getAttribute('aria-expanded'),
        rows:s.querySelectorAll('[data-precipe]').length, quick:s.querySelectorAll('[data-paquick]').length, imports:s.querySelectorAll('[data-pimp]').length }; });
    /* SUPERSEDED by v3.64 (O's ask): no Recipe | Just a food switch, and the ways in come first with Your recipes (folded) last */
    ok('the add sheet runs Recipe | Just a food, then Your recipes, then Search · Link · Photo · Paste text', ord && ord.kind===null && ord.imp < ord.rec && ord.imports===4, JSON.stringify(ord));   /* SUPERSEDED by v3.65 (O's ask on the phone): one From a photo, whose tap opens the iPhone's own menu (Photo Library, Take Photo, Choose File), in place of Take a photo and Choose from photos, so four. */
    ok('…with Your recipes folded as it opens, and no "Plan again in one tap" chips', ord && ord.open==='false' && ord.rows===0 && ord.quick===0, JSON.stringify(ord));
    await tap('#paRecToggle');
    const pics = await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#paSheet [data-precipe]')].map(b=>[b.textContent.trim(), !!b.querySelector('img.precpic[src^="data:image/jpeg;base64,"]')])));
    ok('…and opened, a recipe with a picture shows it beside its name; one without has none', pics.Curry===true && pics.Toast===false && pics.Planted===false, JSON.stringify(pics));
    await closeSheet('#paBg');
    await tap('.pdmore[data-pd="2026-12-25"]'); await tap('#prNew'); /* SUPERSEDED by v3.63: + opens Recipes to pick for the day; its Add recipe opens this sheet */
    ok('…folded again the next time the sheet opens', await page.getAttribute('#paRecToggle','aria-expanded')==='false', '');
    await closeSheet('#paBg');

    /* ── A. a TikTok with no caption at all ────────────────────────────── */
    await linkImport('2026-12-25', 'https://vt.tiktok.com/ZSGv/');
    const b1 = await page.evaluate(()=>({ keep:((document.querySelector('#paImpKeep')||{}).textContent||'').trim(), paste:!!document.querySelector('#paImpPaste'), dish:!!document.querySelector('#paImpDish') }));
    ok('a TikTok with no ingredients in its caption offers "Keep the link and write it yourself"', b1.keep==='Keep the link and write it yourself' && b1.paste && !b1.dish, JSON.stringify(b1));
    const n0 = calls.length;
    await tap('#paImpKeep');
    const f1 = await form();
    ok('…one tap opens the form from that TikTok, with its picture and an empty name', f1.from==='From vt.tiktok.com' && f1.pic && f1.name==='', JSON.stringify(f1));
    ok('…without asking the reader for anything more (no invented ingredients)', calls.length===n0, JSON.stringify(calls.slice(n0)));
    await page.fill('#paName', 'Creamy garlic pasta');
    await tap('#paGo');
    const r1 = await recipe('Creamy garlic pasta');
    ok('the recipe typed there is saved with the TikTok link and the picture', r1 && r1.src==='https://vt.tiktok.com/ZSGv/' && /^data:image\/jpeg;base64,/.test(r1.pic||''), JSON.stringify(r1 && { src:r1.src, pic:String(r1.pic).slice(0,24) }));
    const entry = ((await plan()).days['2026-12-25']||[]).find(e=>e.rid===(r1||{}).id);
    ok('…and planned on Friday', !!entry, JSON.stringify((await plan()).days['2026-12-25']));
    if(entry){ await tap(`.pchip[data-pchip="2026-12-25|${entry.id}"]`);
      const ms = await page.evaluate(()=>{ const a=document.querySelector('#ppSheet a.pppic'); return { href:a && a.getAttribute('href'), text:a && a.textContent.replace(/\s+/g,' ').trim() }; });
      ok('…whose meal sheet shows the picture as a link to the TikTok', ms.href==='https://vt.tiktok.com/ZSGv/' && /^Watch on TikTok/.test(ms.text||''), JSON.stringify(ms));
      await closeSheet('#ppBg'); }

    /* ── B. a caption starts the name, without hashtags ────────────────── */
    await linkImport('2026-12-26', 'https://vt.tiktok.com/Tags/');
    await tap('#paImpKeep');
    const f2 = await form();
    ok('a TikTok caption starts the name, without its hashtags', f2.name==='Garlic noodles' && f2.from==='From vt.tiktok.com', JSON.stringify(f2));
    await closeSheet('#paBg');

    /* ── C. a page that could not be read ──────────────────────────────── */
    await linkImport('2026-12-27', 'https://blocky.example.com/r');
    ok('a page that could not be read offers the same button', await has('#paImpKeep'), '');
    await tap('#paImpKeep');
    const f3 = await form();
    ok('…and its form keeps the link, with no picture', f3.from==='From blocky.example.com' && !f3.pic && f3.name==='', JSON.stringify(f3));
    await page.fill('#paName', 'Blocked soup');
    await tap('#paGo');
    const r3 = await recipe('Blocked soup');
    ok('…saved with the link and no picture', r3 && r3.src==='https://blocky.example.com/r' && !r3.pic, JSON.stringify(r3 && { src:r3.src, pic:r3.pic }));

    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,300)); }
  if(out){ try{ await page.screenshot({ path:out }); }catch(e){} }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
