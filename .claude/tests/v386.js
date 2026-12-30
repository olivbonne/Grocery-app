/* v3.86 — O's picks from the mock-ups of the new recipe page and Plan page (Dec 26, "Build your picks").

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Thursday 24 Dec 2026):
   A. Plan opens on Recipes, left of Week; Saved is the first of one row of filters that keeps its place; a saved tile has the bookmark, in Saved,
      the Library and the web's results, and nothing else has;
   B. a recipe's page: total time at the photo's right, the other tags at its left, the description under the name, and the Link box with the site's
      own icon and name (a letter until it is known; the four social sites' logos), asked for once, and never a picture that is not one;
   C. Save, Add to list and Plan at its foot, everywhere; no Edit there and no meal or course to pick on the page; the three dots, at the top and in the bar that
      stays, hold Edit (SUPERSEDED by v4.01, O's pick: Share is a button beside them, and Saved, at the foot, takes a recipe out); a library recipe is saved before it is edited; Share sends the recipe as words;
   D. taking a recipe out of Saved never empties a planned meal, can be undone or put back, and Fill my week does not pick it;
   E. the Plan sheet: the days from today, what is on them, the first free one chosen, no past day; move, change the meal, copy, remove, each with Undo;
   F. a recipe just read in has the same page: Save keeps it open as saved, Plan saves and plans it (Undo leaves it saved), Edit saves it first;
   G. French, a narrow phone and a dark theme: nothing cut or off the side; every button big enough. */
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
  const [port,out]=process.argv.slice(2); const errors=[]; const shot = n => out.replace(/\.png$/,'')+'-'+n+'.png';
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
  try{
    await open();
    /* ── A. the Plan page ─────────────────────────────────────────────── */
    /* SUPERSEDED by v4.11: tabs */ const seg = await page.evaluate(()=>['#pvRecipes','#pvWeek'].map(s=>document.querySelector(s)).map(b=>[b.textContent.trim(), String(b.classList.contains('active')), Math.round(b.getBoundingClientRect().left)]));
    ok('Plan opens on Recipes, which is left of Week', seg.length===2 && seg[0][0]==='Recipes' && seg[0][1]==='true' && seg[1][0]==='Week' && seg[0][2]<seg[1][2], JSON.stringify(seg));
    const row = await page.evaluate(()=>[...document.querySelectorAll('.rfrow button')].map(b=>{ const r=b.getBoundingClientRect(); return { t:b.textContent.replace('▾','').trim(), y:Math.round(r.top), h:Math.round(r.height), on:b.classList.contains('on'), svg:!!b.querySelector('svg') }; })); await pic('wall');
    ok(/* SUPERSEDED by v4.05 (O's pick, "Covers on top"): Saved is the Library, the Library is Ideas */ 'one row of filters, for your own and the ideas together, none chosen', /* SUPERSEDED by v4.11 (O, "Recipes as one page"): the ideas are on the same page, under your own */ row.map(x=>x.t).join()==='Cuisine,Course,Main ingredient,Under 30 min,Under 600 kcal' && !row.some(x=>x.on) && row.every(x=>x.y===row[0].y && x.h>=44), JSON.stringify(row));
    ok('a saved tile has the bookmark, and the button that plans it', (t=>t && t.saved && t.pin==='Add to list, plan or share Beef stew')(await tile('Beef stew')), JSON.stringify(await tile('Beef stew')));
    await RF.ideas(page); const L = LIBRARY.find(x=>x.name==='Beef and broccoli');
    ok(/* SUPERSEDED by v4.05 (O's pick, "Covers on top"): the mark of what isn't saved is an empty one, and saves it */ 'in Ideas, what isn\'t saved has an empty mark', await page.evaluate(id=>{ const b=document.querySelector(`[data-libmark="${id}"]`); return !!b && b.classList.contains('off') && !document.querySelector(`.rwc:has([data-libopen="${id}"]) .rwmark:not(.off)`); }, L.id), '');
    await page.evaluate(()=>{ document.querySelector('.rfrow').scrollLeft = 260; }); await page.waitForTimeout(300); await tap('[data-libquick]');
    ok('the row stays where it was slid when a filter is tapped', (await page.evaluate(()=>document.querySelector('.rfrow').scrollLeft))>=200 && await has('[data-libquick].on'), String(await page.evaluate(()=>document.querySelector('.rfrow').scrollLeft))); await tap('[data-libquick]');

    /* ── B. the page of a recipe ──────────────────────────────────────── */
    await tap(`[data-libopen="${L.id}"]`, 700); await pic('library');
    const tags = () => page.evaluate(()=>{ const h=document.querySelector('.rphero').getBoundingClientRect(), t=document.querySelector('.rptags .t'), a=t && t.getBoundingClientRect(), l=[...document.querySelectorAll('.rptags > div > span')].map(x=>[x.textContent, x.getBoundingClientRect()]);
      return { time:t && t.lastChild.textContent, right:a && Math.round(h.right-a.right), left:l.map(x=>x[0]), at:l.length ? Math.round(l[0][1].left-h.left) : -1, clear:l.every(x=>x[1].right<=a.left+1 || x[1].bottom<=a.top+1), inside:a && a.bottom<=h.bottom && l.every(x=>x[1].top>=h.top) }; });
    const g1 = await tags(); ok('the time is at the right of the photo, the cuisine, main ingredient and calories at its left', g1.time==='20 min' && g1.right===12 && g1.at===12 && g1.left.length===3 && g1.left[0]==='Chinese' && g1.left[1]==='Beef' && /kcal$/.test(g1.left[2]) && g1.clear && g1.inside, JSON.stringify(g1));
    const under = await page.evaluate(()=>{ const h=document.querySelector('.rpbody h2').getBoundingClientRect(), d=document.querySelector('.rpbody .paabout').getBoundingClientRect(), t=document.querySelector('.rptabs').getBoundingClientRect(); return h.bottom<=d.top && d.bottom<=t.top && d.top-h.bottom<14; });
    ok('its description is right under the name', under && (await text('.paabout'))===L.about, await text('.paabout'));
    await page.waitForTimeout(600); const s1 = await page.evaluate(()=>{ const a=document.querySelector('.ppsrc'); return { n:a.textContent.trim(), img:(a.querySelector('img')||{getAttribute:()=>''}).getAttribute('src').slice(0,22), href:a.href }; });
    ok('the Link box has the site\'s own icon over its name', s1.n==='RecipeTin Eats' && s1.img==='data:image/png;base64,' && s1.href===L.src && asked.length===1 && asked[0]===L.src, JSON.stringify([s1, asked]));
    ok('every library recipe has its line', LIBRARY.every(x=>x.about && x.about.length<=100), LIBRARY.filter(x=>!x.about).map(x=>x.id).join());
    ok('nothing to pick on it but how many it serves', !(await has('.rpage .slotseg')) && (await page.locator('.rpserv .qstep2').count())===1 && !(await has('.rpfoot [data-predit]')), '');

    /* ── C. the actions and the three dots ────────────────────────────── */
    ok('its foot is Save, Add to list and Plan', (await texts('.rpfoot button')).join()==='Save,Add to list,Plan' && !(await small()).length, JSON.stringify([await texts('.rpfoot button'), await small()]));
    await tap('.rpmore'); ok('the three dots of one that isn\'t saved: Edit, Print, Feedback (SUPERSEDED by v4.11: only Edit)', (await texts('.rpmenu button')).join()==='Share,Edit,Print,Feedback', JSON.stringify(await texts('.rpmenu button')));
    await page.mouse.click(40, 700); await page.waitForTimeout(300); ok('…closed by a tap beside them', !(await has('.rpmenu')) && await has('.rpage'), '');
    await tap('#lbSave', 600); const lr = (await plan()).recipes.find(r=>r.lib===L.id);
    ok('Save keeps it, and the page stays, now saying Saved', !!lr && await has('.rpact.kept') && (await text('.rpact.kept'))==='Saved' && (await text('.rpbody h2'))===L.name, await text('.rpfoot'));
    await undo(); ok('…Undo makes it Save again, on the same page', (await text('#lbSave'))==='Save' && (await text('.rpbody h2'))===L.name && !(await plan()).recipes.some(r=>r.lib===L.id), await text('.rpfoot'));
    await tap('.rpmore'); await tap('.rpmenu #lbEdit', 700);
    ok('Edit on a library recipe saves it first and opens its fields', await has('.rpage.editing #paName') && (await plan()).recipes.some(r=>r.lib===L.id) && !(await has('.rpmenu')), ''); await tap('#edCancel');
    ok('…Cancel leaves it saved, with no menu open', (await text('#lbSave'))==='Saved' && !(await has('.rpmenu')), ''); await tap('#lbBack');
    ok('…and its tile has the bookmark now', (await tile(L.name)).saved, '');
    await tap('[data-propen="r1"]', 900); await pic('saved');
    const s2 = await text('.ppsrc'); ok('a site is named as it names itself, else by its address', s2==='Stew & Co' && (await page.evaluate(()=>document.querySelector('.ppsrc').title))==='stew.example.com', s2);
    await page.evaluate(()=>{ document.querySelector('.rpage').scrollTop = 600; }); await page.waitForTimeout(400); await pic('stuck');
    const st = await page.evaluate(()=>{ const m=document.querySelector('.rpbarmore'), r=m.getBoundingClientRect(), b=document.querySelector('.ppsrc'), i=b.querySelector('img').getBoundingClientRect(), n=b.querySelector('span').getBoundingClientRect(); return { stuck:document.querySelector('.rphead').classList.contains('stuck'), hit:m.contains(document.elementFromPoint(r.left+r.width/2, r.top+r.height/2)), inline:Math.abs((i.top+i.bottom)-(n.top+n.bottom))<6, w:document.querySelector('.rpage').scrollWidth-innerWidth }; });
    if(st.stuck) ok('scrolled, the bar keeps the three dots and the site\'s icon', st.hit && st.inline && st.w<=0, JSON.stringify(st));
    await tap(st.stuck ? '.rpbarmore' : '.rpmore'); await pic('menu'); ok('the three dots of a saved one: Edit, Print, Feedback (SUPERSEDED by v4.11: only Edit)', (await texts('.rpmenu button')).join()==='Share,Edit,Print,Feedback' && !(await small()).length, JSON.stringify([await texts('.rpmenu button'), await small()]));
    /* SUPERSEDED by v4.11 (O): Share is in the dots, first */ await tap('.rpmenu [data-rpshare]'); const sent = await page.evaluate(()=>window.__sent); /* SUPERSEDED by v4.11 (O, "The share page: Few buttons"): a page with Send, a QR code and Copy link (v411p.js) */ ok('Share opens the share page for that recipe', await has('#s1Sheet') && /Beef stew/.test(await page.evaluate(()=>document.querySelector('#s1Sheet').textContent)) && !(await has('.rpmenu')), JSON.stringify(sent)); await tap('#s1Close');

    /* ── D. out of Saved ──────────────────────────────────────────────── */
    await tap('#lbSave', 600); /* SUPERSEDED by v4.05 (O's pick, "Covers on top"): a tap on Saved opens its collections, with Remove from Library */ await tap('#collRm', 600);
    ok('taken out of the Library leaves Thursday\'s stew whole', !(await has('.rpage')) /* v4.11: into the Archive, and back on Recipes */ && (await day('2026-12-24')).join()==='Beef stew:dinner:0' && (await rec('r1')).ing.length===3, JSON.stringify(await rec('r1')));
    ok('…it is gone from Your recipes and its count', /^Your recipes ?3$/.test(await text('.rwsh')) && !(await tile('Beef stew')), await text('.rwsh'));
    await RF.toWeek(page); await tap('.pchip[data-pchip="2026-12-24|p1"]', 700); await pic('week');
    ok('…and still opens from the week, where Save puts it back', (await text('.rpbody h2'))==='Beef stew' && (await texts('.rpfoot button')).join()==='Save,Add to list,Thu · Dinner', JSON.stringify(await texts('.rpfoot button')));
    await RF.closeSheets(page); await RF.weekWay(page, 'fill'); await page.waitForTimeout(400); /* SUPERSEDED by v3.94: in the round + on Week */ ok('Fill my week does not pick it', !/Beef stew/.test((await texts('#flSheet .prname')).join()) && !(await rec('r1')).ing.length===false, (await texts('#flSheet .prname')).join()); await page.evaluate(()=>document.querySelector('#flSheet').parentElement.click()); await page.waitForTimeout(500);
    await tap('.pchip[data-pchip="2026-12-24|p1"]', 700); await tap('#lbSave', 500); ok('…Save does, nothing else about it changed', !('hid' in (await rec('r1'))) && (await text('#lbSave'))==='Saved' && (await rec('r1')).about==='Slow and rich, for a cold evening.', JSON.stringify(await rec('r1')));

    /* ── E. the Plan sheet ────────────────────────────────────────────── */
    await tap('#rpDay'); await pic('move'); const e1 = await page.evaluate(()=>({ d:[...document.querySelectorAll('[data-rdday]')].map(b=>b.dataset.rdday+(b.querySelector('.has')?'*':'')+(b.classList.contains('on')?'!':'')), go:document.querySelector('#rdGo').disabled, there:document.querySelector('.rdthere').textContent }));
    ok('the day opens the days from today, no earlier one, its own chosen and nothing to press yet', e1.d.length===84 && e1.d.slice(0,7).join()==='2026-12-24!,2026-12-25,2026-12-26*,2026-12-27,2026-12-28,2026-12-29,2026-12-30' && e1.go && e1.there==='It is on this day now' && !(await small()).length, JSON.stringify([e1, await small()]));
    await tap('[data-rdday="2026-12-26"]'); ok('a day says what it already has', (await text('.rdthere'))==='Already there: Leftovers' && (await text('#rdGo'))==='Move to Sat, dinner', JSON.stringify([await text('.rdthere'), await text('#rdGo')]));
    await tap('[data-rdslot="snack"]'); await tap('#rdCopy', 600); ok('Copy instead leaves the first where it is', (await day('2026-12-24')).join()==='Beef stew:dinner:0' && (await day('2026-12-26')).join()==='Leftovers:lunch:0,Beef stew:snack:0', JSON.stringify((await plan()).days)); await undo();
    ok('…and Undo takes the copy back', (await day('2026-12-26')).join()==='Leftovers:lunch:0', '');
    await tap('#rpDay'); await RF.planOn(page, '2027-01-02'); ok('a meal can go to a later week, its page with it', (await day('2027-01-02')).join()==='Beef stew:dinner:0' && !(await day('2026-12-24')).length && /^Sat/.test(await text('#rpDay')), JSON.stringify((await plan()).days));
    await undo(); ok('…and Undo brings both back', (await day('2026-12-24')).length===1 && (await text('#rpDay'))==='Thu · Dinner', await text('#rpDay'));
    await RF.takeOff(page); ok('Remove from day closes its page, and Undo is there', !(await has('.rpage')) && !(await day('2026-12-24')).length, ''); await undo();
    await RF.openRecipes(page); await require('./_recipe-form.js').planPick(page, 'r2'); await pic('plan');
    ok('Plan on a tile starts on the first day without a dinner', (await page.evaluate(()=>document.querySelector('.rddays .on').dataset.rdday))==='2026-12-25' && (await text('#rdGo'))==='Plan for Fri, dinner' && (await text('.rdtitle'))==='Plan Roast chicken', await text('#rdSheet')); await tap('#rdCancel');
    await tap('[data-propen="r2"]', 500); ok('a TikTok\'s Link box has its logo and its name', (await text('.ppsrc'))==='TikTok' && await has('.ppsrc img[src="/img/brand/tiktok.svg"]') && !asked.some(u=>/tiktok/.test(u)), JSON.stringify(asked));
    await RF.closeSheets(page); await tap('[data-propen="r3"]', 500); ok('a recipe with no link, time or method still has a whole page', (await text('.ppsrc'))==='Link' && !(await has('.rptags .t')) && (await texts('.rpfoot button')).join()==='Saved,Add to list,Plan', await text('.rpage')); await RF.closeSheets(page);

    /* ── F. a recipe just read in ─────────────────────────────────────── */
    const read = async()=>{ await require('./_recipe-form.js').add(page); await tap('[data-pimp="type"]'); await page.fill('#webQ','https://goulash.example.com/r'); await tap('#webGo', 1500); await page.waitForSelector('#paSaveOnly'); };
    icon = { icon:'data:image/svg+xml;base64,PHN2Zy8+', site:'<b>Goulash</b> House' }; await read(); await page.waitForTimeout(500); await pic('read');
    ok('it has the same foot, tags, description and dots', (await texts('.rpfoot button')).join()==='Save,Add to list,Plan' && (await text('.rptags .t')).endsWith('2 h') && (await text('.paabout'))==='A paprika stew.' && await has('.rpmore') && !(await has('#paSheet .slotseg')), await text('#paSheet'));
    ok('a site\'s name is only ever words, and an icon that is no picture is left out', !(await has('.ppsrc span b')) && (await text('.ppsrc > span'))==='<b>Goulash</b> House' && await has('.ppsrc i'), await page.evaluate(()=>document.querySelector('.ppsrc').innerHTML));
    await tap('#paSaveOnly', 700); const gs = (await plan()).recipes.find(r=>r.name==='Goulash'); ok('Save keeps the page open, as the saved recipe\'s', !!gs && await has('#lbSheet') && (await text('#lbSave'))==='Saved' && !(await day('2026-12-24')).includes('Goulash:dinner:0'), await text('.rpfoot')); await tap('#lbBack');
    READ.title = 'Goulash two'; await read(); await tap('[data-paserv="1"]'); await tap('#paPlan', 500); await RF.planOn(page, '2026-12-27', 'lunch');
    ok('Plan saves it and puts it on the day, the meal and the servings picked', (await day('2026-12-27')).join()==='Goulash two:lunch:7' && (await text('#rpDay'))==='Sun · Lunch', JSON.stringify([await day('2026-12-27'), await text('.rpfoot')]));
await undo(); ok('…Undo takes the meal back and keeps the recipe that was read', !(await day('2026-12-27')).length && (await plan()).recipes.some(r=>r.name==='Goulash two') && (await text('.rpfoot .go'))==='Plan', await text('.rpfoot')); await RF.closeSheets(page);
    READ.title = 'Goulash three'; await read(); await tap('.rpmore'); await tap('#paEdit', 700); ok('Edit saves it first and opens its fields, the method too', await has('#lbSheet.editing #paName') && (await plan()).recipes.some(r=>r.name==='Goulash three'), ''); await RF.closeSheets(page); await tap('#lbBack').catch(()=>{});
    await ctx.close();

    /* ── G. other screens ─────────────────────────────────────────────── */
    icon = null; asked = []; await open('localStorage.setItem("ml_lang","fr");', { width:320, height:640 });
    ok('in French on a narrow phone nothing runs off the side', await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), ''); await pic('fr-wall');
    await tap('[data-propen="r1"]', 800); await pic('fr'); const f1 = await texts('.rpfoot button'), c1 = await cut('.rpfoot button, .rptabs button');
    ok('…the foot\'s words fit', f1.length===3 && !c1.length && !/Save|Add to|Plan$/.test(f1.join()), JSON.stringify([f1, c1])); await page.waitForTimeout(400);
    ok('…a site with no icon has its first letter', (await text('.ppsrc i'))==='S' && asked.length===1, JSON.stringify([await text('.ppsrc'), asked]));
    await tap('#rpDay'); await pic('fr-move'); ok('…and so does the sheet\'s', !(await cut('#rdSheet button')).length && !/\b(Move|Copy|Remove|Dinner)\b/.test(await text('#rdSheet')) && await page.evaluate(()=>{ const s=document.querySelector('#rdSheet'); return s.scrollWidth<=s.clientWidth; }), JSON.stringify([await cut('#rdSheet button'), await text('#rdSheet')]));
    await ctx.close();
    await open('localStorage.setItem("ml_theme","dark");'); await pic('dark-wall'); await tap('[data-propen="r1"]', 800); await pic('dark'); await tap('.rpmore'); await pic('dark-menu'); await tap('.rpdim'); await tap('#rpDay'); await pic('dark-plan');
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,300)); if(out) await page.screenshot({ path:shot('stopped') }).catch(()=>{}); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(c||!x?'':'   '+x)); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
