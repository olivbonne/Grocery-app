/* v4.01 — O's picks from the mock-ups of Dec 27: "the one long row of days is good. I like your pick ... I like your pick as well to be beside the three
   dots", "Make sure all the 60 recipe pictures have a picture", and "Side by side for cook and serves".

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Thursday 24 Dec 2026):
   A. the Plan sheet's days are one row that slides, from today for twelve weeks, seven in view, from edge to edge, and the sheet itself does not move sideways;
   B. sliding names the months in view and changes nothing that was chosen; a tap on a day or a meal leaves the row where it is; Today comes back to today;
   C. it opens on the week the Plan page shows; a planned meal further on opens in its own week, a past one can go back to its own week;
   D. Share is beside the three dots, on the photo and in the bar that stays, and sends the recipe from both; the dots hold only Edit; a tap on Saved takes a
      recipe out, with Undo; a recipe just read in has the same;
   E. every one of the sixty library recipes has a photo that opens, and none of its tiles shows a drawing;
   G. Cook on the left and Serves on the right, side by side, as big as the buttons at the foot, in the same place on Ingredients and Method; they stay in reach
      while the page scrolls; pressed on Method the servings change the ingredients too; Cook opens from Ingredients; Edit moves neither; one just read in has Serves on both;
   F. French, a narrow phone and a dark theme: nothing cut or off the side. */
const path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAACAAIBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';
const recipes = [
  {id:"r1",name:"Beef stew",emoji:"",servings:4,course:"main",minutes:95,about:"Slow and rich, for a cold evening.",src:"https://www.stew.example.com/beef",pic:JPG,steps:["Brown the beef.","Simmer for 90 minutes."],
    ing:[{name:"beef chuck",cat:"meat",qty:1,weight:"800 g"},{name:"onion",cat:"produce",qty:2,weight:""},{name:"stock",cat:"others",qty:1,weight:"500 ml"}]},
  {id:"r2",name:"Roast chicken",emoji:"",servings:4,src:"https://www.tiktok.com/@cook/video/123",steps:["Roast it."],ing:[{name:"chicken",cat:"meat",qty:1,weight:""}]},
  {id:"r3",name:"Pumpkin soup",emoji:"",servings:4,course:"entree",src:"",steps:[],ing:[{name:"pumpkin",cat:"produce",qty:1,weight:"1 kg"}]} ];
const M = (id, rid, name, slot) => ({ id, kind:"recipe", name, emoji:"", cat:"", rid, slot:slot||"dinner", serves:0 });
const DAYS = { "2026-12-24":[M("p1","r1","Beef stew")], "2026-12-26":[{id:"f1",kind:"food",name:"Leftovers",emoji:"",cat:"others",rid:"",slot:"lunch",serves:0}] };
const seedOf = plan => `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[{id:"i1",name:"milk",qty:1,cat:"fresh",sub:"",weight:"",note:"",where:"",checked:false,by:"O"}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", plan:${JSON.stringify(plan)} }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
})()`;
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[];
  const shot = n => out.replace(/\.png$/,'')+'-'+n+'.png';
  const { LIBRARY } = await import('file://'+path.join(__dirname, '../../js/data/library.js'));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let page, ctx, asked = [], icon = { icon:PNG, site:'Stew & Co' };
  const READ = { title:'Goulash', servings:6, about:'A paprika stew.', minutes:120, diet:[], items:[{name:'beef',qty:1,weight:'600 g',category:'meat',said:'600 g beef'},{name:'paprika',qty:1,weight:'2 tbsp',category:'others',said:'2 tbsp paprika'}], steps:['Brown it.','Stew it.'], pic:JPG };
  const open = async (extra, size)=>{ ctx = await browser.newContext({ viewport:size||{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
    await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    await ctx.route('**/api/recipe', r => { const b = JSON.parse(r.request().postData()||'{}'); const send = (s, o) => r.fulfill({ status:s, contentType:'application/json', body:JSON.stringify(o) });
      if(b.iconOnly){ asked.push(b.url); return icon ? send(200, icon) : send(404, { code:'no_icon' }); } if(b.picOnly) return send(404, { code:'no_pic' }); return send(200, READ); });
    page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(seedOf({ days:DAYS, saved:[], recipes })); await page.addInitScript(`window.__sent=[];Object.defineProperty(navigator,"share",{configurable:true,value:d=>{ window.__sent.push(d); return Promise.resolve(); }});${extra||''}`);
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await page.waitForTimeout(1600);
    await tap('#planNav, #pvRecipes', 1500); };
  const tap = async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||400); };
  const has = sel => page.evaluate(s=>!!document.querySelector(s), sel);
  const plan = () => page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan);
  const rec = async id => (await plan()).recipes.find(r=>r.id===id);
  const day = async k => ((await plan()).days[k]||[]).map(e=>[e.name, e.slot, e.serves||0].join(':'));
  const text = sel => page.evaluate(s=>{ const e=document.querySelector(s); return e ? e.textContent.replace(/\s+/g,' ').trim() : ''; }, sel);
  const texts = sel => page.evaluate(s=>[...document.querySelectorAll(s)].map(e=>e.textContent.replace(/\s+/g,' ').trim()), sel);
  const pic = async n => { if(out) await page.screenshot({ path:shot(n) }); };
  const undo = ()=>tap('#undoBtn', 500);
  const tile = name => page.evaluate(n=>{ const c=[...document.querySelectorAll('.rwc')].find(x=>x.querySelector('.rwt b') && x.querySelector('.rwt b').textContent===n); return c && { saved:!!c.querySelector('.rwsaved'), logo:!!c.querySelector('.rwlogo'), pin:(c.querySelector('.rwpin')||{getAttribute:()=>''}).getAttribute('aria-label') }; }, name);
  const small = () => page.evaluate(()=>{ const t=document.querySelector('.rpmenu, #rdSheet') || document.querySelector('.rpage'); return [...t.querySelectorAll('button, a')].filter(b=>{ const r=b.getBoundingClientRect(); return r.width && r.height && getComputedStyle(b).visibility!=='hidden' && !b.closest('.rpbar, .recsort, .rpnote, .ppsteps') && (r.height<40 || r.width<40); }).map(b=>b.id||b.className||b.textContent); });
  const cut = sel => page.evaluate(s=>[...document.querySelectorAll(s)].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent.trim()), sel);
  const row = () => page.evaluate(()=>{ const r=document.querySelector('.rddays'), sh=document.querySelector('#rdSheet'), R=r.getBoundingClientRect(), S=sh.getBoundingClientRect(), bs=[...r.querySelectorAll('[data-rdday]')];
    return { n:bs.length, first:bs[0].dataset.rdday, last:bs[bs.length-1].dataset.rdday, on:(r.querySelector('.on')||{dataset:{}}).dataset.rdday, x:Math.round(r.scrollLeft), month:document.querySelector('#rdMonth').textContent, go:document.querySelector('#rdGo').textContent,
      seen:bs.filter(b=>{ const q=b.getBoundingClientRect(); return q.left>=R.left-1 && q.right<=R.right+1; }).map(b=>b.dataset.rdday), edge:Math.abs(R.left-S.left)<=2 && Math.abs(R.right-S.right)<=2, still:sh.scrollWidth<=sh.clientWidth, oneLine:new Set(bs.map(b=>Math.round(b.getBoundingClientRect().top))).size===1 }; });
  const slide = async x => { await page.evaluate(v=>{ document.querySelector('.rddays').scrollLeft = v; }, x); await page.waitForTimeout(350); };
  recipes[0].ing.push(...['carrot','celery','leek','potato','parsnip','turnip','tomato','garlic','thyme','flour','butter','red wine','bay leaf','parsley'].map(name=>({ name, cat:'produce', qty:1, weight:'' })));   // long enough to scroll
  try{
    await open();
    /* ── A. the row ───────────────────────────────────────────────────── */
    await require('./_recipe-form.js').planPick(page, 'r2'); await pic('row'); const a = await row();
    ok('the days are one row, from today for twelve weeks', a.n===84 && a.first==='2026-12-24' && a.last==='2027-03-17' && a.oneLine, JSON.stringify(a));
    ok('…seven of them in view, from edge to edge, and the sheet does not move sideways', a.x===0 && a.seen.length===7 && a.seen[0]==='2026-12-24' && a.edge && a.still, JSON.stringify(a));
    ok('…the months in view over it, the first free day chosen', a.month==='December' && a.on==='2026-12-25' && a.go==='Plan for Fri, dinner', JSON.stringify(a));
    const dots = await page.evaluate(()=>[...document.querySelectorAll('.rddays .has')].map(i=>i.closest('button').dataset.rdday));
    ok('…a dot under each day that has something, and today said to be today', dots.join()==='2026-12-24,2026-12-26' && (await page.evaluate(()=>document.querySelector('[data-rdday][aria-current="date"]').dataset.rdday))==='2026-12-24', dots.join());
    ok('…and no arrows left, every button big enough', !(await has('#rdSheet .pwarrow')) && !(await small()).length, JSON.stringify(await small()));

    /* ── B. sliding ───────────────────────────────────────────────────── */
    await slide(50*5); const b1 = await row();
    ok('slid to the new year, it says so, and the choice stays', b1.month==='December – January' && b1.on==='2026-12-25' && b1.go==='Plan for Fri, dinner' && b1.seen[0]==='2026-12-29', JSON.stringify(b1));
    await slide(50*20); const b2 = await row(); await tap(`[data-rdday="${b2.seen[3]}"]`); const b3 = await row(); await pic('slid');
    ok('a tap on a day further on takes it and leaves the row where it is', b2.month==='January' && b3.on==='2027-01-16' && b2.seen[3]===b3.on && Math.abs(b3.x-b2.x)<=1 && /^Plan for Sat.*16.*, dinner$/.test(b3.go), JSON.stringify([b2, b3]));
    await tap('[data-rdslot="lunch"]'); const b4 = await row(); ok('…and so does another meal', Math.abs(b4.x-b2.x)<=1 && /^Plan for Sat.*16.*, lunch$/.test(b4.go), JSON.stringify(b4));
    await tap('#rdToday', 1200); const b5 = await row(); ok('Today comes back to today, the choice kept', b5.x===0 && b5.month==='December' && b5.on==='2027-01-16', JSON.stringify(b5));
    await slide(99999); const b6 = await row(); ok('…and its end is the last of the twelve weeks', b6.month==='March' && b6.seen[b6.seen.length-1]==='2027-03-17', JSON.stringify(b6));
    await tap('#rdGo', 700); ok('the button plans it on the day it names', (await day('2027-01-16')).join()==='Roast chicken:lunch:0' && !(await has('#rdSheet')), JSON.stringify((await plan()).days)); await undo();
    ok('…with Undo', !(await day('2027-01-16')).length, '');

    /* ── C. where it opens ────────────────────────────────────────────── */
    await tap('[data-propen="r1"]', 700); await tap('#rpDay', 500); await RF.planOn(page, '2027-02-10', 'dinner');
    await tap('#rpDay', 500); const c1 = await row(); await pic('later');
    ok('a meal planned further on opens in its own week', c1.on==='2027-02-10' && c1.seen.includes('2027-02-10') && c1.seen[0]==='2027-02-08' && c1.month==='February' && c1.first==='2026-12-24', JSON.stringify(c1));
    await tap('#rdCancel'); await tap('#lbBack');
    await RF.toWeek(page); await tap('#pwNext', 500); await RF.openRecipes(page); await require('./_recipe-form.js').planPick(page, 'r3'); const c2 = await row();
    ok('with next week on the Plan page it opens on that week, and today is still there to slide back to', c2.seen[0]==='2026-12-28' && c2.on==='2026-12-28' && c2.first==='2026-12-24', JSON.stringify(c2)); await tap('#rdCancel');

    /* ── D. Share ─────────────────────────────────────────────────────── */
    await tap('[data-propen="r1"]', 800); await pic('page');
    const spot = sel => page.evaluate(s=>{ const m=document.querySelector(s), r=m.getBoundingClientRect(); return { l:Math.round(r.left), r:Math.round(r.right), t:Math.round(r.top), w:Math.round(r.width), hit:m.contains(document.elementFromPoint(r.left+r.width/2, r.top+r.height/2)), name:m.getAttribute('aria-label') }; }, sel);
    /* SUPERSEDED by v4.11 (O: "I want the share to be on top, then I want edit, print, and then feedback at the bottom"): Share is in the three dots, and no longer beside them */ const m1 = await spot('.rpmore'); ok('the three dots are on the photo, alone', m1.hit && !(await has('.rpshare')), JSON.stringify(m1));
    await tap('.rpmore'); ok('Share, Edit, Print, Feedback', (await texts('.rpmenu button')).join()==='Share,Edit,Print,Feedback', JSON.stringify(await texts('.rpmenu button')));
    await tap('.rpmenu [data-rpshare]', 600); /* SUPERSEDED by v4.11 (O, "The share page: Few buttons"): it opens the share page (v411p) */ ok('…it opens the share page, and the recipe stays behind it', await has('#s1Sheet') && await has('.rpage'), ''); await tap('#s1Close');
    await page.evaluate(()=>{ document.querySelector('.rpage').scrollTop = 600; }); await page.waitForTimeout(400); await pic('stuck');
    const m2 = await spot('.rpbarmore'), stuck = await page.evaluate(()=>document.querySelector('.rphead').classList.contains('stuck'));
    ok('scrolled, the dots are in the bar that stays', stuck && m2.hit, JSON.stringify([stuck, m2]));
    await tap('.rpbarmore'); await tap('.rpmenu [data-rpshare]', 600); ok('…and it opens from there too', await has('#s1Sheet'), ''); await tap('#s1Close');
    await tap('#lbSave', 600); /* SUPERSEDED by v4.05 (O's pick, "Covers on top"): it opens the collections, with Remove from Library */ await tap('#collRm', 600); /* v4.11: into the Archive, and back on Recipes */ ok('a tap on Saved, then Archive, takes the recipe out', !(await has('.rpage')) && (await rec('r1')).hid, JSON.stringify(await rec('r1'))); await undo();
    ok('…and Undo puts it back', !(await rec('r1')).hid && await has('[data-propen="r1"]'), ''); await RF.closeSheets(page);
    await RF.add(page); await tap('[data-pimp="type"]'); await page.fill('#webQ','https://goulash.example.com/r'); await tap('#webGo', 1500); await page.waitForSelector('#paSaveOnly');
    await tap('.rpmore'); await tap('.rpmenu [data-rpshare]', 600); const d2 = await page.evaluate(()=>window.__sent); ok('a recipe just read in, not saved yet, goes as words, as before', d2.length===1 && d2[0].title==='Goulash' && /600 g beef/i.test(d2[0].text), JSON.stringify(d2));
    await tap('.rpmore'); ok('…its dots hold the same three (SUPERSEDED by v4.11: only Edit)', (await texts('.rpmenu button')).join()==='Share,Edit,Print,Feedback', ''); await ctx.close();

    /* ── E. the photos ────────────────────────────────────────────────── */
    await open(); await RF.ideas(page);
    const { LIBRARY_PHOTOS } = await import('file://'+path.join(__dirname, '../../js/data/library-photos.js')), none = LIBRARY.filter(l=>!LIBRARY_PHOTOS[l.id]).map(l=>l.name);
    ok('all sixty library recipes have a photo', LIBRARY.length===60 && !none.length, none.join());
    const bad = await page.evaluate(async fs=>(await Promise.all(fs.map(f=>new Promise(r=>{ const i=new Image(); i.onload=()=>r(i.naturalWidth>=400 && Math.abs(i.naturalWidth-i.naturalHeight)<=1 ? '' : f+' '+i.naturalWidth+'x'+i.naturalHeight); i.onerror=()=>r(f); i.src='/img/library/'+f+'.webp'; })))).filter(Boolean), Object.values(LIBRARY_PHOTOS).map(p=>p.f));
    ok('…and each opens, square', !bad.length, bad.join());
    const wall = await page.evaluate(()=>{ const c=[...document.querySelectorAll('#libList .rwc')].filter(x=>x.querySelector('[data-libopen]') || x.matches('[data-libopen]')); return [c.length, c.filter(x=>!x.querySelector('img[src^="/img/library/"]')).map(x=>x.textContent.trim().slice(0,30))]; });
    ok('…no tile of the Library shows a drawing', wall[0]===60 && !wall[1].length, JSON.stringify(wall));
    for(const id of ['lib-middle-eastern-chicken-shawarma','lib-middle-eastern-lamb-kofta','lib-italian-creamy-garlic-prawn-pasta','lib-australian-roast-pumpkin-feta-salad']){
      await tap(`[data-libopen="${id}"]`, 800); await pic(id.slice(4)); const p = LIBRARY_PHOTOS[id];
      ok(p.f+': its photo, and who took it', await page.evaluate(f=>{ const i=document.querySelector('.rphero img'); return !!i && i.getAttribute('src')==='/img/library/'+f+'.webp' && i.naturalWidth>0; }, p.f) && (await texts('.rpnote')).some(t=>t.includes(p.by) && t.includes(p.lic)), JSON.stringify(await texts('.rpnote'))); await tap('#lbBack'); }
    await ctx.close();

    /* ── G. Cook and Serves ───────────────────────────────────────────── */
    await open(); await tap('[data-propen="r1"]', 800); await pic('side');
    const duo = () => page.evaluate(()=>{ const s=document.querySelector('.rpage'), r=e=>{ const b=e && e.getBoundingClientRect(); return b && [b.left,b.top,b.width,b.height].map(Math.round); }, w=s.querySelector('.rprow'), c=w.querySelector('.rpcook'), v=w.querySelector('.rpserv'), hit=e=>{ if(!e) return null; const b=e.getBoundingClientRect(); return e.contains(document.elementFromPoint(b.left+b.width/2, b.top+b.height/2)); };
      return { cook:r(c), serves:r(v), row:r(w), n:v && v.querySelector('.qstep2 span').textContent, word:v && v.querySelector('.servlbl').textContent, hit:[hit(c), ...[...w.querySelectorAll('.qstep2 button')].map(hit)], big:[...w.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=44 && b.getBoundingClientRect().width>=44),
        tabs:Math.round(s.querySelector('.rptabs').getBoundingClientRect().bottom), part:Math.round(s.querySelector('.rppart').getBoundingClientRect().top), foot:Math.round(s.querySelector('.rpfoot button').getBoundingClientRect().height), stuck:s.querySelector('.rphead').classList.contains('stuck'), y:Math.round(s.scrollTop), side:s.scrollWidth-s.clientWidth }; });
    const g1 = await duo();
    ok('Cook is on the left and Serves on the right, side by side under the three boxes', g1.cook[0]<g1.serves[0] && g1.cook[1]===g1.serves[1] && Math.abs(g1.cook[2]-g1.serves[2])<=1 && g1.cook[1]>=g1.tabs && g1.row[1]+g1.row[3]<=g1.part && g1.n==='4' && g1.word==='Serves', JSON.stringify(g1));
    ok('…as tall as Save and Plan, every button easy to hit', g1.cook[3]>=g1.foot && g1.serves[3]>=g1.foot && g1.big && g1.hit.length===3 && g1.hit.every(Boolean) && g1.side<=0, JSON.stringify(g1));
    await tap('#lbMethod'); const g2 = await duo(); await pic('side-method');
    ok('…and in the same place on Method, the servings with them', JSON.stringify([g1.cook,g1.serves,g1.n])===JSON.stringify([g2.cook,g2.serves,g2.n]), JSON.stringify([g1,g2]));
    await tap('[data-rpserv="1"]'); await tap('[data-rpserv="1"]'); const g3 = await duo(); await tap('#lbIng');
    ok('two more on Method: the number changes there, and the ingredients with it', g3.n==='6' && g3.cook[1]===g2.cook[1] && /1200 g/.test((await texts('#lbSheet .pping'))[0]) && /serves 4/.test(await text('.ppserves-note')), JSON.stringify([g3.n, (await texts('#lbSheet .pping'))[0]]));
    await page.evaluate(()=>{ document.querySelector('.rpage').scrollTop = 600; }); await page.waitForTimeout(400); const g4 = await duo(); await pic('side-stuck');
    ok('scrolled, both stay at the top with the boxes, free to tap', g4.stuck && g4.cook[1]>=g4.tabs && g4.cook[1]-g4.tabs<=12 && g4.cook[3]===g1.cook[3] && g4.hit.length===3 && g4.hit.every(Boolean), JSON.stringify(g4));
    await tap('[data-rpserv="-1"]'); const g5 = await duo(); ok('…and one tap there changes the servings without moving the page', g5.n==='5' && g5.y===g4.y && g5.cook[1]===g4.cook[1], JSON.stringify([g4,g5]));
    await tap('#rpCook', 600); ok('Cook opens from Ingredients too', await has('#ckView') && !!(await text('#ckText')), ''); await tap('#ckClose', 500);
    const g6 = await duo(); ok('…and closed, the page is where it was', g6.y===g4.y && g6.n==='5' && !(await has('#ckView')), JSON.stringify(g6));
    await tap('[data-rpserv="-1"]'); await page.evaluate(()=>{ document.querySelector('.rpage').scrollTop = 0; }); await page.waitForTimeout(300); const g7 = await duo(); await RF.openEdit(page); await page.waitForTimeout(500); const g8 = await duo(); await pic('side-edit');
    const under = g => JSON.stringify([g.cook,g.serves].map(b=>[b[0],b[1]-g.tabs,b[2],b[3]]).concat(g.part-g.tabs));   // from the boxes: the name's own field is 5 px taller than the name, as before
    ok('in Edit both are in the same place under the boxes, Cook greyed and the number without buttons', under(g7)===under(g8) && g8.n==='4' && await has('.rprow .rpcook[disabled]') && !(await has('.rprow .qstep2 button')), JSON.stringify([g7,g8]));
    await page.evaluate(()=>{ document.querySelector('.rpage').scrollTop = 600; }); await page.waitForTimeout(400); const g9 = await duo(); ok('…and they go up with the page there, to leave room for the keyboard', g9.stuck && g9.cook[1]<g9.tabs, JSON.stringify(g9)); await tap('#edCancel'); await RF.closeSheets(page);
    await RF.add(page); await tap('[data-pimp="type"]'); await page.fill('#webQ','https://goulash.example.com/r'); await tap('#webGo', 1500); await page.waitForSelector('#paSaveOnly'); await pic('side-read');
    const h1 = await duo(); await tap('[data-paserv="1"]'); await tap('#paTabMethod'); const h2 = await duo();
    ok('a recipe just read in has Serves across the page, on Ingredients and Method', !h1.cook && h1.serves[2]>=300 && +h2.n===+h1.n+1 && JSON.stringify(h1.serves)===JSON.stringify(h2.serves), JSON.stringify([h1,h2])); await ctx.close();

    /* ── F. other screens ─────────────────────────────────────────────── */
    await open('localStorage.setItem("ml_lang","fr");', { width:320, height:640 }); await tap('[data-propen="r1"]', 800); await tap('#rpDay', 500); await pic('fr'); const f1 = await row();
    ok('in French on a narrow phone the row and its words fit', f1.month==='Décembre' && f1.seen.length>=5 && f1.edge && f1.still && !(await cut('#rdSheet button')).length && !/\b(Today|Meal|Dinner)\b/.test(await text('#rdSheet')), JSON.stringify([f1, await cut('#rdSheet button'), await text('#rdSheet')]));
    await tap('#rdCancel'); await page.evaluate(()=>{ document.querySelector('.rpage').scrollTop = 150; }); await page.waitForTimeout(300); await pic('fr-side'); const f2 = await duo(); ok('…Cook and Serves too, in French', f2.word==='Portions' && f2.big && f2.side<=0 && f2.hit.every(Boolean) && !(await cut('.rprow button, .rprow .servlbl')).length && (await text('#rpCook'))==='Cuisiner', JSON.stringify([f2, await cut('.rprow button, .rprow .servlbl')]));
    await page.evaluate(()=>{ document.querySelector('.rpage').scrollTop = 600; }); await page.waitForTimeout(400); await pic('fr-stuck');
    ok('…and the bar holds the way back, the name and the dots (v4.11: Share is in them)', await page.evaluate(()=>{ const b=[...document.querySelectorAll('.rpbar > *')].map(x=>x.getBoundingClientRect()); return b.length===3 && b.every((r,i)=>!i || r.left>=b[i-1].right-1) && b[2].right<=innerWidth && b[1].width>60; }), ''); await ctx.close();
    await open('localStorage.setItem("ml_theme","dark");'); await tap('[data-propen="r1"]', 800); await pic('dark'); await tap('#rpDay', 500); await pic('dark-row');
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,300)); if(out) await page.screenshot({ path:shot('stopped') }).catch(()=>{}); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(c||!x?'':'   '+x)); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
