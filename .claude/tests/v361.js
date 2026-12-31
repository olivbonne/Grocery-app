/* v3.61 — a recipe's picture, and the next step when a link cannot be read.

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Thursday 24 Dec 2026):
   - a planned recipe with a picture and a TikTok link shows the picture at the top of its meal sheet as a link to the
     video, labelled "Watch on TikTok", and the Link tab (which would open the same place) is not drawn;
   - in the Recipes view, a recipe with a picture has it as a link to its source, one with a link and no picture has a
     globe that opens the link, one with neither has nothing, and a stored "picture" that is not a small jpeg data: URL
     is never drawn (it arrives from other phones through the database);
   - importing a link whose reply carries a picture shrinks it to a 120 × 120 jpeg data: URL, shows it beside
     "From …" in the form, and saves it on the recipe with the link;
   - a TikTok whose caption has no ingredients offers "Paste the recipe text" and "Use “…” as a dish idea"; the idea
     is read through the dish path and the recipe keeps the TikTok link and its picture;
   - a page that could not be read offers "Paste the recipe text" (and no dish idea); one tap opens the paste box and
     the pasted recipe keeps the link as its source, with no picture.

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.60: drive the real control; the seed is only a precondition.
   - v1.90: count what the APP sent, in the route, and assert the payload.
   - v1.91: assert WHICH value appeared, never merely that something appeared.
   - v2.00: addInitScript re-runs on every navigation, so the seed returns early once seeded.
   - v3.60: the browser's clock is fixed so this suite means the same on every day. */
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
  ok('the new words have their French', ['"Paste the recipe text"','"Use “{x}” as a dish idea"','"Watch on TikTok"','"Open on {x}"'].every(k=>fr.includes(k+':')), '');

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
  const linkImport = async(day, url)=>{ await require('./_recipe-form.js').week(page); /* v4.03: closing what was read leaves the page it was typed on */ await tap(`.pdmore[data-pd="${day}"]`); await require('./_recipe-form.js').add(page); /* SUPERSEDED by v3.63: + opens Recipes to pick for the day; its Add recipe opens this sheet */ await tap('[data-pimp="type"]');
    await page.fill('#webQ', url); await tap('#webGo', 1200); };

  try{
    PNG = await page.evaluate(()=>{ const c=document.createElement('canvas'); c.width=400; c.height=300; const x=c.getContext('2d');
      x.fillStyle='#E2502C'; x.fillRect(0,0,400,300); x.fillStyle='#21351F'; x.fillRect(100,50,200,200); return c.toDataURL('image/png'); });
    ok('precondition: the page\'s clock reads Thursday 24 Dec, and a stand-in cover picture was made', (await page.evaluate(()=>{ const d=new Date(); return d.getDay()===4 && d.getDate()===24; })) && /^data:image\/png;base64,/.test(PNG), '');
    await tap('#planNav, #pvRecipes'); await require('./_recipe-form.js').week(page);

    /* ── A. the meal sheet ─────────────────────────────────────────────── */
    await tap('.pchip[data-pchip^="2026-12-24|"]');
    const ms = await page.evaluate(()=>{ const a=document.querySelector('#ppSheet a.ppsrc');
      return { href:a && a.getAttribute('href'), img:!!document.querySelector('#ppSheet .rphero img[src^="data:image/jpeg;base64,"]'),
        tab:!!document.querySelector('#ppSheet a.ppsrc[href="https://www.tiktok.com/@cook/video/123"]') }; });
    /* SUPERSEDED by v3.71 (O's ask, one recipe view everywhere): the picture is the page's own, across the top, and the Link box beside Ingredients and Method opens the TikTok (it was a link on the picture). */
    ok('a planned recipe with a picture shows it at the top, with Link to the TikTok', ms.href==='https://www.tiktok.com/@cook/video/123' && ms.img, JSON.stringify(ms));
    /* SUPERSEDED by v3.63 (O's ask): Method, Ingredients and Link always show on a recipe, so Link sits beside the picture */
    ok('…and the Link tab shows too, opening the same place', ms.tab, JSON.stringify(ms));
    await closeSheet('#ppBg');

    /* ── B. the Recipes view ───────────────────────────────────────────── */
    await tap('#pvRecipes');
    /* SUPERSEDED by v3.68 (O's photo wall): a recipe's picture is its card; a tap opens the recipe, whose Link opens the video or page. A recipe with no picture has
       a drawing. Still protected: the picture shows, the source is a tap away, and a stored "picture" that is not one is never drawn. */
    const rows = await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#prList .rwc:not(.rwfind)')].map(r=>{ const img=r.querySelector('img');
      return [r.querySelector('.rwt b').textContent.trim(), { img:img ? img.getAttribute('src').slice(0,23) : '', draw:!!r.querySelector('.rwart svg') }]; })));
    ok('Recipes: a recipe with a picture shows it on its card', rows.Curry && rows.Curry.img==='data:image/jpeg;base64,', JSON.stringify(rows.Curry));
    ok('…one with no picture shows a drawing', rows['Lemon tart'] && rows['Lemon tart'].draw && !rows['Lemon tart'].img && rows.Toast && rows.Toast.draw, JSON.stringify(rows));
    ok('…and a stored "picture" that is not a small jpeg is never drawn', rows.Planted && rows.Planted.draw && !rows.Planted.img && !(await has('img[src^="javascript"]')), JSON.stringify(rows.Planted));
    const linkOf = async n=>{ await page.locator('#prList .rwopen', { hasText:n }).first().click(); await page.waitForTimeout(500);
      const h = await page.evaluate(()=>{ const a=document.querySelector('#lbSheet .ppsrc'); return { tag:a && a.tagName, href:a && a.getAttribute('href') }; }); await tap('#lbBack'); return h; };
    const lk = { c:await linkOf('Curry'), l:await linkOf('Lemon tart'), t:await linkOf('Toast') };
    ok('…Link on a recipe\'s page opens where it came from, and is greyed when there is nowhere', lk.c.href==='https://www.tiktok.com/@cook/video/123' && lk.l.href==='https://www.example.com/tart' && lk.t.tag==='SPAN', JSON.stringify(lk));
    await tap('#pvWeek');

    /* ── C. a link with a picture ──────────────────────────────────────── */
    await linkImport('2026-12-25', 'https://recipes.example.com/soup');
    await page.waitForSelector('#paName', { timeout:6000 }).catch(()=>{});
    const fm = await page.evaluate(()=>({ name:(document.getElementById('paName')||{}).value, from:((document.querySelector('.pafrom')||{}).textContent||'').trim() || (l=>l ? 'From '+l.title : '')(document.querySelector('#paSheet .ppsrc[href]'))   /* v3.86: the Link box names the site */,
      pic:(document.querySelector('.pafrompic, #paSheet .rphero img')||{getAttribute:()=>''}).getAttribute('src')||'' }));
    ok('a link whose reply has a picture lands in the form with the picture beside "From …"', fm.name==='Soup' && fm.from==='From recipes.example.com' && /^data:image\/jpeg;base64,/.test(fm.pic), JSON.stringify({ name:fm.name, from:fm.from, pic:fm.pic.slice(0,30) }));
    await tap('#paGo');
    const soup = await recipe('Soup');
    const sz = soup ? await picSize(soup.pic) : null;
    ok('…and is saved on the recipe with its link, as a 120 × 120 jpeg', soup && soup.src==='https://recipes.example.com/soup' && /^data:image\/jpeg;base64,/.test(soup.pic||'') && JSON.stringify(sz)==='[120,120]', JSON.stringify({ src:soup&&soup.src, sz }));
    ok('…small enough to sync with the plan (under 16,000 characters)', soup && soup.pic.length < 16000, soup ? 'length ' + soup.pic.length : 'no recipe');
    console.log('NOTE  the thumbnail of a flat two-colour picture is ' + (soup ? soup.pic.length : '?') + ' characters');

    /* ── D. a TikTok with no ingredients in its caption ────────────────── */
    await linkImport('2026-12-26', 'https://vm.tiktok.com/ZMx/');
    const tk = await page.evaluate(()=>({ err:((document.querySelector('#paSheet .pimpnote.err')||{}).textContent||''), paste:!!document.querySelector('#paImpPaste'),
      dish:((document.querySelector('#paImpDish')||{}).textContent||'').trim() }));
    ok('a TikTok with no ingredients in its caption says so, and offers to paste the text', /TikTok/.test(tk.err) && tk.paste, JSON.stringify(tk));
    ok('…and to use its caption as a dish idea', tk.dish==='Use “Best pasta ever 🍝” as a dish idea', JSON.stringify(tk));
    await tap('#paImpDish', 1200);
    await page.waitForSelector('#paName', { timeout:6000 }).catch(()=>{});
    ok('…which is read through the dish path', calls.length && calls[calls.length-1].dish==='Best pasta ever 🍝' && !calls[calls.length-1].url, JSON.stringify(calls[calls.length-1]));
    const fm2 = await page.evaluate(()=>({ name:(document.getElementById('paName')||{}).value, from:((document.querySelector('.pafrom')||{}).textContent||'').trim() || (l=>l ? 'From '+l.title : '')(document.querySelector('#paSheet .ppsrc[href]'))   /* v3.86: the Link box names the site */, pic:!!document.querySelector('.pafrompic, #paSheet .rphero img') }));
    ok('…landing in the form with the TikTok as its source and its picture', fm2.name==='Pasta' && fm2.from==='From vm.tiktok.com' && fm2.pic, JSON.stringify(fm2));
    await tap('#paGo');
    const pasta = await recipe('Pasta');
    ok('…and the saved recipe keeps the TikTok link and the picture', pasta && pasta.src==='https://vm.tiktok.com/ZMx/' && /^data:image\/jpeg;base64,/.test(pasta.pic||''), JSON.stringify(pasta && { src:pasta.src, pic:String(pasta.pic).slice(0,24) }));

    /* ── E. a page that could not be read ──────────────────────────────── */
    await linkImport('2026-12-27', 'https://blocky.example.com/r');
    const bl = await page.evaluate(()=>({ err:((document.querySelector('#paSheet .pimpnote.err')||{}).textContent||''), paste:!!document.querySelector('#paImpPaste'), dish:!!document.querySelector('#paImpDish') }));
    ok('a page that could not be read offers "Paste the recipe text", and no dish idea', /Couldn't read that page/.test(bl.err) && bl.paste && !bl.dish, JSON.stringify(bl));
    await tap('#paImpPaste');
    const ps = await page.evaluate(()=>({ box:(document.getElementById('paImpVal')||{}).tagName, on:!!document.querySelector('[data-pimp="type"].on'), err:!!document.querySelector('#paSheet .pimpnote.err') }));
    /* SUPERSEDED by v3.64: an open way in replaces the list of ways, so there is no lit Paste text button to look for */
    ok('…one tap opens the paste box, and the error goes', ps.box==='TEXTAREA' && !ps.err, JSON.stringify(ps));
    await page.fill('#paImpVal', 'Pasted soup: 1 onion, 2 cups of stock, salt and pepper, simmer for twenty minutes.');
    await tap('#paImpGo', 1000);
    await page.waitForSelector('#paName', { timeout:6000 }).catch(()=>{});
    const fm3 = await page.evaluate(()=>({ name:(document.getElementById('paName')||{}).value, from:((document.querySelector('.pafrom')||{}).textContent||'').trim() || (l=>l ? 'From '+l.title : '')(document.querySelector('#paSheet .ppsrc[href]'))   /* v3.86: the Link box names the site */, pic:!!document.querySelector('.pafrompic, #paSheet .rphero img') }));
    ok('…the pasted recipe keeps the link as its source, with no picture', fm3.name==='Pasted' && fm3.from==='From blocky.example.com' && !fm3.pic && calls.filter(c=>!c.iconOnly).slice(-1)[0].text, JSON.stringify(fm3));
    await tap('#paGo');
    const pasted = await recipe('Pasted');
    ok('…and is saved that way', pasted && pasted.src==='https://blocky.example.com/r' && !pasted.pic, JSON.stringify(pasted && { src:pasted.src, pic:pasted.pic }));

    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,300)); }
  if(out){ try{ await page.screenshot({ path:out }); }catch(e){} }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
