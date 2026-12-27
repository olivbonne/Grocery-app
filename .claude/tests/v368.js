/* v3.68 — O: "I want the recipe section to look a lot more visual", then "2 Photo wall" of three designs, then "Also do Search
   inside Market List and google search".

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Thursday 24 Dec 2026):
   A. the photos: every photo names a library recipe, its file is there and small, and it carries a photographer, a licence that
      allows this use and the photo's own page; the library itself is still sixty recipes;
   B. the wall: Library shows a card for each recipe, two across, with its photo or a drawing; every photo asked for loads;
   C. a recipe's own page: photo, facts, Ingredients | Method | Link of one size, the photo's credit, and Plan on a day;
   D. Search the web with a key: photo cards; + adds that page as a recipe WITHOUT leaving the results, keeps its picture, and
      turns into a tick; Plan it follows; a page that can't be read says so on its card; the photo opens the check-and-add sheet;
   E. picking for a day, + puts the found recipe on that day and goes back to the week;
   F. with no key the results are called ideas; Google and TikTok are links with the words searched, never fetched;
   G. Saved looks in your own recipes; a planted "picture" from the server that is not one is never drawn;
   H. a search that never answers, or is overtaken by a newer one, does not leave the screen waiting or show the old answer.

   TEST-BUG NOTES CARRIED FORWARD: as v365.js (drive the real control; assert WHICH value; idempotent seed; fixed clock). */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAACAAIBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';
const seed = `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[{id:"i1",name:"milk",qty:1,cat:"fresh",sub:"",weight:"",note:"",where:"",checked:false,by:"O"}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    plan:{ days:{}, saved:[], recipes:[
      {id:"r1",name:"Cheesecake",emoji:"",servings:8,src:"",steps:[],ing:[{name:"cream cheese",cat:"fresh",qty:1,weight:"900 g"}]},
      {id:"r2",name:"Curry",emoji:"",servings:4,src:"",steps:["Cook."],ing:[{name:"rice",cat:"bulk",qty:1,weight:""}]} ] } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
})()`;

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[];
  /* ── A. the photos ───────────────────────────────────────────────────── */
  const mod = async f => import('data:text/javascript;base64,'+fs.readFileSync(path.join(ROOT,'js','data',f)).toString('base64'));
  const { LIBRARY } = await mod('library.js'), { LIBRARY_PHOTOS:PH } = await mod('library-photos.js');
  const ids = new Set(LIBRARY.map(L=>L.id)), dir = path.join(ROOT,'img','library'), E = Object.entries(PH);
  ok('the library is still sixty recipes, and at least 55 have a photo', LIBRARY.length===60 && E.length>=55, LIBRARY.length+' / '+E.length);
  ok('every photo is of a library recipe', E.every(([k])=>ids.has(k)), E.filter(([k])=>!ids.has(k)).map(x=>x[0]).join());
  const files = fs.readdirSync(dir).sort();
  ok('each has its file, a small WebP, and no file is left over', JSON.stringify(files)===JSON.stringify(E.map(([,p])=>p.f+'.webp').sort())
     && files.every(f=>{ const b=fs.readFileSync(path.join(dir,f)); return b.length>4000 && b.length<200000 && b.toString('latin1',0,4)==='RIFF' && b.toString('latin1',8,12)==='WEBP'; }), files.length+'');
  const LIC = /^(CC BY(-SA)? [234]\.\d( KR)?|CC0|public domain|KOGL Type 1)$/;
  ok('…and names who took it, a licence that allows this use, and its own page', E.every(([,p])=>p.by && LIC.test(p.lic) && /^https:\/\/commons\.wikimedia\.org\/wiki\/File:\S+$/.test(p.src) && (p.lic==='public domain' ? p.url==='' : /^https:\/\//.test(p.url))),
     E.filter(([,p])=>!LIC.test(p.lic)).map(([k,p])=>k+' '+p.lic).join());

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));   // Thursday 24 Dec 2026, midday
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  let sent=[], reply=()=>({ status:200, body:{ source:'model', results:[] } }), imports=[], hold=null;
  await ctx.route('**/api/recipe-search', async r => { const b=JSON.parse(r.request().postData()||'{}'); sent.push(b); const a=reply(b); if(a.wait) await new Promise(z=>{ hold=z; });
    try{ await r.fulfill({ status:a.status, contentType:'application/json', body:JSON.stringify(a.body) }); }catch(e){} });
  await ctx.route('**/api/recipe', r => { const b=JSON.parse(r.request().postData()||'{}');
    if(b.picOnly) return r.fulfill({ status:404, contentType:'application/json', body:'{"code":"no_pic"}' });
    if(b.iconOnly) return r.fulfill({ status:404, contentType:"application/json", body:"{\"code\":\"no_icon\"}" });   // v3.86: a site's icon is asked for too
    imports.push(b);
    if(/unreadable/.test(b.url||'')) return r.fulfill({ status:422, contentType:'application/json', body:JSON.stringify({ error:'x', code:'no_recipe' }) });
    return r.fulfill({ status:200, contentType:'application/json', body:JSON.stringify({ title:b.dish || 'Beef Goulash', servings:6, pic:JPG, steps:['Brown the beef.','Simmer for 2 hours.'],
      items:[{ name:'beef', qty:1, weight:'1 kg', category:'meat' },{ name:'paprika', qty:1, weight:'2 tbsp', category:'others' }] }) }); });
  const outside=[]; ctx.on('request', q=>{ const u=new URL(q.url()); if(!/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && u.protocol.startsWith('http') && !/firebasejs/.test(u.pathname)) outside.push(u.hostname); });
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
  page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
  const missing=[]; page.on('response', r=>{ if(/\/img\/library\//.test(r.url()) && r.status()!==200) missing.push(r.url()); });
  await page.addInitScript(seed);
  await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1600);
  const tap = async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||500); };
  const has = sel => page.evaluate(s=>!!document.querySelector(s), sel);
  const plan = () => page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan);
  try{
    /* ── A2. a time written with a fraction is one time (seen in the pie recipe: "about 1 3/4 hours" gave a 4 hour timer) ── */
    const T = await page.evaluate(async v=>{ const m=await import('./js/plan.js?v='+v); return ['Simmer for about 1 3/4 hours, then 30 to 45 minutes.','Bake 1½ hours.','Rest ¾ hour.','Cook 1 1/2 to 2 hours.','Use 3/4 cup and wait 5 minutes.'].map(x=>{ const d=document.createElement('div'); d.innerHTML=m.planStepHTML(x); return [...d.querySelectorAll('[data-ptimer]')].map(b=>b.dataset.ptimer+' '+b.dataset.ptlabel).join('|'); }); },
      /APP_VERSION = "v([\d.]+)"/.exec(fs.readFileSync(path.join(ROOT,'js','app.js'),'utf8'))[1]);
    ok('a time with a fraction is one timer, of the right length', JSON.stringify(T)===JSON.stringify(['6300 1 3/4 hours|1800 30 to 45 minutes','5400 1½ hours','2700 ¾ hour','5400 1 1/2 to 2 hours','300 5 minutes']), JSON.stringify(T));
    /* ── B. the wall ──────────────────────────────────────────────────── */
    await tap('#planNav, #planNavP', 700); await tap('#pvRecipes', 900); await tap('[data-prsrc="library"]', 900);
    const wall = await page.evaluate(()=>{ const c=[...document.querySelectorAll('#libList .rwc:not(.rwfind)')]; const b=[...document.querySelectorAll('#libList .rwc')].slice(0,8).map(x=>x.getBoundingClientRect());
      return { n:c.length, photo:c.filter(x=>x.querySelector('img[src^="/img/library/"]')).length, draw:c.filter(x=>x.querySelector('.rwart svg')).length, cols:new Set(b.map(r=>Math.round(r.left))).size, wide:document.documentElement.scrollWidth, size:b[0].width, square:b.every(r=>Math.abs(r.height-r.width)<1 && Math.abs(r.width-b[0].width)<1), rows:b.every((r,i)=>Math.abs(r.top-b[i-i%2].top)<1) }; });
    ok('Library is a wall of sixty cards, two across, each a photo or a drawing', wall.n===60 && wall.cols===2 && wall.photo===E.length && wall.photo+wall.draw===60, JSON.stringify(wall));
    /* SUPERSEDED by v3.70 (O's ask): the cards were tall and stepped */
    ok('…every tile the same square, in even rows, and nothing off the side of the phone', wall.square && wall.rows && wall.wide<=390, JSON.stringify(wall));
    await page.evaluate(async()=>{ for(let y=0; y<document.body.scrollHeight; y+=600){ window.scrollTo(0,y); await new Promise(r=>setTimeout(r,60)); } window.scrollTo(0,0); });
    await page.waitForTimeout(700);
    const loaded = await page.evaluate(()=>[...document.querySelectorAll('#libList img')].filter(i=>i.complete && i.naturalWidth>100).length);
    ok('…and every photo loads', loaded===E.length && missing.length===0, loaded+' '+missing.join());
    const pins = await page.evaluate(()=>[...document.querySelectorAll('#libList .rwpin')].slice(0,6).map(b=>{ const r=b.getBoundingClientRect(); return [Math.round(r.width),Math.round(r.height),b.getAttribute('aria-label')]; }));
    ok('the calendar buttons are big enough to tap and say what they do', pins.length===6 && pins.every(p=>p[0]>=40 && p[1]>=40 && /^Plan .+ on a day$/.test(p[2])), JSON.stringify(pins));

    /* ── C. a recipe's own page ───────────────────────────────────────── */
    const L = LIBRARY.find(x=>PH[x.id] && x.steps.length>2);
    await tap(`[data-libopen="${L.id}"]`, 700);
    const pg = await page.evaluate(()=>{ const s=document.querySelector('#lbSheet'), t=[...s.querySelectorAll('.rptabs > *')].map(x=>{ const r=x.getBoundingClientRect(); return [x.tagName,Math.round(r.width),Math.round(r.height)]; });
      return { img:(s.querySelector('.rphero img')||{getAttribute:()=>''}).getAttribute('src'), h:s.querySelector('h2').textContent, tabs:t, facts:[...s.querySelectorAll('.rptags span')].map(x=>x.textContent), note:s.querySelector('.rpnote:last-of-type').textContent, links:[...s.querySelectorAll('.rpnote a')].map(a=>a.getAttribute('href')), wide:s.scrollWidth<=s.clientWidth+1 }; });
    ok('a tap opens the recipe with its photo and name', pg.img==='/img/library/'+PH[L.id].f+'.webp' && pg.h===L.name, JSON.stringify([pg.img,pg.h]));
    ok('Ingredients, Method and Link are the same size', pg.tabs.length===3 && new Set(pg.tabs.map(t=>t[2])).size===1 && Math.max(...pg.tabs.map(t=>t[1]))-Math.min(...pg.tabs.map(t=>t[1]))<=1, JSON.stringify(pg.tabs));
    ok('the photo\'s credit is there: who, the licence, cropped, and that it is not this exact recipe', pg.note.includes(PH[L.id].by) && pg.note.includes(PH[L.id].lic) && /cropped/.test(pg.note) && /not this exact recipe/.test(pg.note) && pg.links[0]===PH[L.id].src, pg.note);
    ok('nothing on the page runs off its side', pg.wide, '');
    if(out) await page.screenshot({ path: out.replace(/\.png$/,'')+'-page.png' });
    await tap('#lbSheet [data-libdays]', 500);
    /* SUPERSEDED by v3.86 (O's picks, the new recipe page): seven days from today in a row, a dot under one that has something, and what it is in a line */
    const days = await page.evaluate(()=>[...document.querySelectorAll('#rdSheet [data-rdday]')].map(b=>[b.dataset.rdday, !!b.querySelector('.has')]));
    ok('Plan shows seven days and which are free', days.length===7 && days.every(d=>!d[1]) && /Nothing planned/.test(await page.textContent('.rdthere')), JSON.stringify(days));
    await tap('#rdNext', 400);
    ok('…and the next seven are one tap on', (await page.evaluate(()=>document.querySelector('[data-rdday]').dataset.rdday))===(d=>{ d=new Date(d+'T12:00:00'); d.setDate(d.getDate()+7); return d.toISOString().slice(0,10); })(days[0][0]), ''); await tap('#rdPrev', 300);
    await RF.planOn(page, '2026-12-29');
    let P = await plan(); const mine = P.recipes.find(r=>r.lib===L.id);
    ok('a day tapped there is the day it goes on', mine && (P.days['2026-12-29']||[]).some(e=>e.rid===mine.id), JSON.stringify(P.days));
    await tap('#lbBack', 400); await tap('[data-prsrc="mine"]', 500);
    ok('as one of yours it keeps the library\'s photo', await page.evaluate(([id,f])=>{ const i=document.querySelector(`[data-propen="${id}"] img`); return !!i && i.getAttribute('src')==='/img/library/'+f+'.webp'; }, [mine.id, PH[L.id].f]), '');

    /* ── D. Search the web, with a key ────────────────────────────────── */
    const WEB = { source:'web', provider:'serper', results:[ { title:'Best Beef Goulash', url:'https://recipes.example.com/goulash', site:'recipes.example.com', note:'', pic:JPG },
      { title:'Goulash two', url:'https://unreadable.example.com/2', site:'unreadable.example.com', note:'', pic:JPG }, { title:'Planted', url:'https://c.example.com/3', site:'c.example.com', note:'', pic:'javascript:alert(1)' } ] };
    reply = () => ({ status:200, body:WEB });
    await page.fill('#prSearch', 'goulash'); await page.waitForTimeout(300);
    ok('a name you don\'t have offers to search the web for it', await has('#prList [data-webq="goulash"]'), '');
    await tap('#prList [data-webq="goulash"]', 700);
    ok('…and that searches at once, asking for photos', sent.length===1 && sent[0].q==='goulash' && sent[0].pics===true && sent[0].scope==='web', JSON.stringify(sent));
    let cards = await RF.webCards(page);
    ok('the results are photo cards with the site each is on', cards.length===3 && cards[0].pic===JPG && cards[0].s==='recipes.example.com' && cards.every(c=>c.add), JSON.stringify(cards.map(c=>[c.t,c.s,c.add])));
    ok('…and a "picture" that is not one is never drawn', !cards[2].pic && !(await has('img[src^="javascript"]')), JSON.stringify(cards[2]));
    const sq = await page.evaluate(()=>[...document.querySelectorAll('.rwall.web .rwc')].map(x=>{ const r=x.getBoundingClientRect(); return [r.width,r.height,r.top]; }));
    ok('…each the same square as a card in Library, in even rows (v3.70)', sq.length===3 && sq.every((r,i)=>Math.abs(r[0]-r[1])<1 && Math.abs(r[0]-wall.size)<1 && Math.abs(r[2]-sq[i-i%2][2])<1), JSON.stringify([sq, wall.size]));
    if(out) await page.screenshot({ path: out });
    const before = (await plan()).recipes.length; await tap('[data-webadd="0"]', 900);
    P = await plan(); const g = P.recipes.find(r=>r.src==='https://recipes.example.com/goulash');
    ok('+ reads that page and adds it to your recipes', imports.length===1 && imports[0].url==='https://recipes.example.com/goulash' && P.recipes.length===before+1 && g && g.name==='Beef Goulash' && g.ing.length===2 && g.steps.length===2 && g.servings===6, JSON.stringify(g||imports));
    ok('…with its picture', !!g && /^data:image\/jpeg;base64,/.test(g.pic), String(g && g.pic).slice(0,40));
    cards = await RF.webCards(page);
    ok(/* SUPERSEDED by v3.86 (O's ask): the bookmark says saved, in place of a tick; the corner button plans it */ '…staying on the results, where it now has the saved mark', cards.length===3 && cards[0].done && !cards[0].add && cards[1].add, JSON.stringify(cards.map(c=>[c.done,c.add])));
    await page.locator('#undoBtn', { hasText:'Plan it' }).click(); await page.waitForTimeout(500);
    ok('Plan it opens the days for it', /Plan Beef Goulash/.test(await page.textContent('#rdSheet .rdtitle')) && await page.locator('#rdSheet [data-rdday]').count()===7, '');
    await tap('#rdCancel', 400);
    await tap('[data-webadd="1"]', 800); cards = await RF.webCards(page);
    ok('a page that can\'t be read says so on its card, and can be tried again', /Couldn't read/.test(cards[1].msg) && cards[1].add && (await plan()).recipes.length===before+1, JSON.stringify(cards[1]));
    await tap('[data-webin="2"]', 900);
    const pgR = await page.evaluate(()=>{ const s=document.querySelector('#paSheet'); return { page:s.classList.contains('rpage'), hero:(s.querySelector('.rphero img')||{getAttribute:()=>''}).getAttribute('src'), tabs:[...s.querySelectorAll('.rptabs > *')].map(x=>x.querySelector('span').textContent), link:(s.querySelector('.rptabs a.ppsrc')||{getAttribute:()=>''}).getAttribute('href'),
      foot:[...s.querySelectorAll('.rpfoot button')].map(b=>b.textContent), under:[!!s.querySelector('[data-paslot]'), !!s.querySelector('[data-pacourse]'), !!s.querySelector('[data-paserv]')], wide:s.scrollWidth<=s.clientWidth }; });
    ok('…and it is laid out like a recipe\'s own page: photo, Ingredients | Method | Link, Save and Add at the foot (v3.70)', pgR.page && /^data:image/.test(pgR.hero) && /^Ingredients,Method,.*c\.example\.com$/.test(pgR.tabs.join()) && pgR.link==='https://c.example.com/3' && JSON.stringify(pgR.foot)==='["Save","Add to list","Plan"]' && pgR.wide, JSON.stringify(pgR));
    /* SUPERSEDED by v3.86 (O's picks, the new recipe page): the meal is asked at Plan and the course is in Edit; the servings top the ingredients */
    ok('…with the servings there, and no meal or course to pick', pgR.under.join()==='false,false,true', JSON.stringify(pgR.under));
    if(out) await page.screenshot({ path: out.replace(/\.png$/,'')+'-read.png' });
    ok('the photo opens the same check-and-add sheet instead', (await has('#paSheet')) && imports[imports.length-1].url==='https://c.example.com/3' && (await plan()).recipes.length===before+1, JSON.stringify(imports.map(x=>x.url)));
    await tap('#paBack', 400);
    ok('…and Back returns to the results', !(await has('#paSheet')) && (await RF.webCards(page)).length===3, '');
    await RF.closeSheets(page);

    /* ── F. the ways out ──────────────────────────────────────────────── */
    if(!(await has('#webQ'))){ await tap('#planAddFab', 500); await page.evaluate(()=>document.querySelector('#addFan [data-way="search"]').click()); await page.waitForTimeout(500); }   /* SUPERSEDED by v3.97 (the household: "Remove the search on web tile"): the web search opens from the + */
    await RF.webSearch(page, 'mushroom pie');
    /* SUPERSEDED by v3.70 (O, on a call): two big buttons became a row of small logos, one for each site, each opening that site's own search */
    const doors = await page.evaluate(()=>[...document.querySelectorAll('[data-webout]')].map(a=>{ const r=a.getBoundingClientRect(), i=a.querySelector('img'); return { k:a.dataset.webout, t:a.textContent.trim(), href:a.getAttribute('href'), target:a.target, rel:a.rel, logo:i ? i.naturalWidth>0 : !!a.querySelector('svg'), w:r.width, h:r.height, top:Math.round(r.top) }; }));
    ok('under the results, Google, TikTok, YouTube, Instagram and Facebook open their own search for the words', JSON.stringify(doors.map(d=>d.href))===JSON.stringify(['https://www.google.com/search?q=','https://www.tiktok.com/search?q=','https://www.youtube.com/results?search_query=','https://www.instagram.com/explore/search/keyword/?q=','https://www.facebook.com/watch/search/?q='].map(u=>u+'mushroom%20pie%20recipe')), JSON.stringify(doors.map(d=>d.href)));
    ok('…as plain links the phone opens in the app or the browser, handing over no reference', doors.every(d=>/^https:/.test(d.href) && d.target==='_blank' && /noopener/.test(d.rel) && /noreferrer/.test(d.rel)), '');
    ok('…small, on one line, each with its logo and name', new Set(doors.map(d=>d.top)).size===1 && doors.every(d=>d.logo && d.h>=44 && d.h<=84 && d.w>=44) && doors.map(d=>d.t).join()==='Google,TikTok,YouTube,Instagram,Facebook', JSON.stringify(doors.map(d=>[d.t,d.logo,d.w,d.h])));
    ok('…under them, how to bring one back, and the set-up for it', /Market List recipe/.test(await page.locator('.rwout').textContent()) && await has('#webShare'), '');
    const F = await page.evaluate(()=>[...document.querySelectorAll('[data-webscope]')].map(b=>{ const i=b.querySelector('img'), r=b.getBoundingClientRect(); return [b.textContent.trim(), i ? i.getAttribute('src').split('/').pop() : '', i ? i.complete && i.naturalWidth>0 : true, r.height>=44]; }));
    ok('one row of filters: Google, TikTok, YouTube, Instagram, Facebook, Saved', F.map(f=>f[0]).join()==='Google,TikTok,YouTube,Instagram,Facebook,Saved', JSON.stringify(F));
    ok('…each site with its own logo, and big enough to tap', F.map(f=>f[1]).join()===',tiktok.svg,youtube.svg,instagram.svg,facebook.svg,' && F.every(f=>f[2] && f[3]), JSON.stringify(F));
    ok('…on one line that slides, with nothing off the side of the page', await page.evaluate(()=>{ const t=[...document.querySelectorAll('[data-webscope]')].map(b=>Math.round(b.getBoundingClientRect().top)); return new Set(t).size===1 && document.documentElement.scrollWidth<=innerWidth; }), '');
    const was = reply;
    reply = b => ({ status:200, body:{ source:'web', provider:'serper', results:[ { title:'On '+b.scope, url:{ tiktok:'https://www.tiktok.com/@c/video/1', youtube:'https://www.youtube.com/watch?v=abcdefghijk', instagram:'https://www.instagram.com/reel/A1/', facebook:'https://www.facebook.com/c/videos/1' }[b.scope]||'https://recipes.example.com/x', site:'', note:'', pic:JPG }, { title:'Elsewhere', url:'https://recipes.example.com/y', site:'', note:'', pic:JPG } ] } });
    const seen = [];
    for(const k of ['tiktok','youtube','instagram','facebook']){ await tap(`[data-webscope="${k}"]`, 600);
      seen.push(await page.evaluate(()=>[document.querySelector('[data-webscope].on').dataset.webscope, ...[...document.querySelectorAll('.rwall.web .rwc')].map(c=>((c.querySelector('.rwlogo img')||{getAttribute:()=>''}).getAttribute('src')||'').split('/').pop()), /screenshot/.test(document.querySelector('#webBody').textContent) ? 'hint' : ''].join())); 
      if(out && k==='tiktok') await page.screenshot({ path: out.replace(/\.png$/,'')+'-tiktok.png' }); }
    ok('a filter searches that site, and its results wear that site\'s logo; Instagram and Facebook say what to do when a caption is hidden', sent.slice(-4).map(x=>x.scope).join()==='tiktok,youtube,instagram,facebook'
      && JSON.stringify(seen)===JSON.stringify(['tiktok,tiktok.svg,,','youtube,youtube.svg,,','instagram,instagram.svg,,hint','facebook,facebook.svg,,hint']), JSON.stringify(seen));
    const onRow = await page.evaluate(()=>{ const r=document.querySelector('.prfilt.sites').getBoundingClientRect(), b=document.querySelector('[data-webscope].on').getBoundingClientRect(); return b.left>=r.left-1 && b.right<=r.right+1; });
    ok('the filter in use stays in view on its sliding row', onRow, '');
    reply = was; await tap('[data-webscope="web"]', 600);

    /* ── G. Saved ─────────────────────────────────────────────────────── */
    await page.fill('#webQ', 'cheese'); const n0 = sent.length; await tap('[data-webscope="saved"]', 500);
    ok('Saved looks in your own recipes and asks nobody', sent.length===n0 && JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('#webBody .rwt b')].map(b=>b.textContent)))==='["Cheesecake"]', '');
    await tap('[data-webscope="web"]', 700);

    /* ── F2. no key ───────────────────────────────────────────────────── */
    reply = () => ({ status:200, body:{ source:'model', provider:'', results:[{ title:'Classic goulash', url:'', site:'', note:'Paprika-heavy' }] } });
    await RF.webSearch(page, 'goulash');
    ok('with no key the results are called ideas, not web pages', /ideas from the AI, not web pages/.test(await RF.webNote(page)||''), await RF.webNote(page));
    await tap('[data-webadd="0"]', 900);
    ok('…and + has the dish written out', imports[imports.length-1].dish==='Classic goulash' && (await plan()).recipes.some(r=>r.name==='Classic goulash' && !r.src), JSON.stringify(imports[imports.length-1]));

    /* ── H. waits that end ────────────────────────────────────────────── */
    reply = b => b.q==='slow' ? { status:200, wait:true, body:{ source:'web', results:[{ title:'Old answer', url:'https://a.example.com/1', site:'a.example.com' }] } } : { status:200, body:WEB };
    await page.fill('#webQ', 'slow'); await page.locator('#webGo').click(); await page.waitForTimeout(300);
    ok('while it searches, it says so', /Searching/.test(await page.locator('#webBody').textContent()), '');
    await RF.webSearch(page, 'quick'); if(hold) hold(); await page.waitForTimeout(500);
    ok('a newer search wins over an older one that answers late', (await RF.webCards(page)).every(c=>c.t!=='Old answer') && (await RF.webCards(page)).length===3, '');
    reply = () => ({ status:502, body:{ code:'search_key' } }); await RF.webSearch(page, 'goulash');
    ok('a search that fails says why, and the other filters stay', !!(await RF.webNote(page)) && await has('[data-webscope="tiktok"]') && !(await has('.rcbusy')), await RF.webNote(page));

    /* ── E. picking for a day ─────────────────────────────────────────── */
    reply = () => ({ status:200, body:{ source:'web', results:[{ title:'Friday pie', url:'https://recipes.example.com/pie', site:'recipes.example.com', pic:JPG }] } });
    await tap('#webBack', 400); await RF.toWeek(page); await tap('.pdmore[data-pd="2026-12-26"]', 900);
    ok('picking for a day, the bar says which', /Saturday/.test(await page.locator('.prfor').textContent()), '');
    await require('./_recipe-form.js').add(page); await RF.webSearch(page, 'pie');
    ok('…and it is still there on the search', /Saturday/.test(await page.locator('.prfor').textContent()), '');
    await tap('[data-webadd="0"]', 1000);
    P = await plan(); const pie = P.recipes.find(r=>r.src==='https://recipes.example.com/pie');
    ok('+ puts it on that day and goes back to the week', pie && (P.days['2026-12-26']||[]).some(e=>e.rid===pie.id) && await has('.pdmore'), JSON.stringify(P.days['2026-12-26']));

    ok('nothing but Market List was contacted', outside.length===0, [...new Set(outside)].join());
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,400)); if(out) await page.screenshot({ path: out.replace(/\.png$/,'')+'-fail.png' }).catch(()=>{}); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
