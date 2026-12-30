/* v3.70 — O, on a call: "when I press edit, it goes to different screen", then yes to editing right there on the recipe's page; and
   the recipe tiles "a bit big ... a square type of thing", with the web search tile "the same size as the rest", "not staggered".

   WHAT THESE CHECKS HAVE TO PROVE (the clock is fixed on Thursday 24 Dec 2026):
   A. your recipes are squares of one size in even rows, on a narrow and a wide phone;
   B. Edit stays on the page: no sheet, the photo, facts and three boxes where they were, the name, ingredients and steps as fields;
   C. what is typed is what is saved, on the same recipe: name, an amount, a renamed, added and removed ingredient, a changed, added
      and removed step, the course; what was not touched is kept as it was (link, picture, servings, the original's words);
   D. Cancel and Back leave the recipe as it was, on the page, and Undo brings the changes back; with nothing changed, nothing is said;
   E. a recipe with no method can be given one; every step can be removed; an empty name is refused without losing anything;
   F. the keyboard: typing keeps its field, and Save stays on the screen above the keyboard; Enter in the name does not save. */
const path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');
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
    plan:{ days:{ "2026-12-24":[{id:"p1",kind:"recipe",name:"Beef stew",rid:"r1",servings:4,ing:[]}] }, saved:[], recipes:[
      {id:"r1",name:"Beef stew",emoji:"",servings:6,course:"main",minutes:95,diet:["vegetarian"],about:"Slow and rich.",src:"https://stew.example.com/beef",pic:"${JPG}",
        steps:["Brown the beef.","Add the stock and simmer for 90 minutes, stirring now and then so that nothing catches on the bottom of the pot.","Season and serve."],
        ing:[{name:"beef chuck",cat:"meat",qty:1,weight:"900 g",said:"2 lb beef chuck, diced"},{name:"onion",cat:"produce",qty:2,weight:""},{name:"stock",cat:"others",qty:1,weight:"500 ml",said:"2 cups stock"}]},
      {id:"r2",name:"Curry",emoji:"",servings:4,src:"",steps:[],ing:[{name:"rice",cat:"bulk",qty:1,weight:""}]},
      {id:"r3",name:"Slow roasted lamb shoulder with garlic, rosemary and anchovy",emoji:"",servings:4,src:"",steps:["Roast."],ing:[]} ] } }));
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
  const rec = id => page.evaluate(i=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan.recipes.find(r=>r.id===i), id);
  const vals = sel => page.evaluate(s=>[...document.querySelectorAll(s)].map(x=>x.value), sel);
  const text = sel => page.evaluate(s=>{ const e=document.querySelector(s); return e ? e.textContent.trim() : ''; }, sel);
  const box = () => page.evaluate(()=>{ const r=s=>{ const e=document.querySelector(s); if(!e) return null; const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]; };
    return { hero:r('.rphero'), back:r('#lbBack'), tabs:r('.rptabs'), foot:r('.rpfoot'), wide:document.querySelector('#lbSheet').scrollWidth-document.querySelector('#lbSheet').clientWidth }; });
  try{
    /* ── A. the wall ──────────────────────────────────────────────────── */
    await tap('#planNav, #pvRecipes', 700); await tap('#pvRecipes', 900);
    const wall = () => page.evaluate(()=>{ const w=document.querySelector('#prList .rwall'), t=[...w.children].map(x=>{ const r=x.getBoundingClientRect(); return { f:x.classList.contains('rwfind'), l:r.left, t:r.top, w:r.width, h:r.height, over:[...x.querySelectorAll('.rwt b, .rwt small')].some(e=>e.getBoundingClientRect().top<r.top) }; });
      return { n:t.length, find:t.filter(x=>x.f).length, square:t.every(x=>Math.abs(x.w-x.h)<1), same:t.every(x=>Math.abs(x.w-t[0].w)<1), rows:t.every((x,i)=>Math.abs(x.t-t[i-i%2].t)<1 && (i%2 ? x.l>t[i-1].l : true)), over:t.some(x=>x.over), side:document.documentElement.scrollWidth-innerWidth }; });
    const w1 = await wall();
    /* SUPERSEDED by v3.97 (the household: "Remove the search on web tile"): Find one on the web is gone from the wall */
    ok('your recipes are squares of one size, in even rows, with no Find one on the web', w1.n===3 && w1.find===0 && w1.square && w1.same && w1.rows && !w1.over && w1.side<=0, JSON.stringify(w1));
    if(out) await page.screenshot({ path:shot('wall') });
    await page.setViewportSize({ width:320, height:640 }); await page.waitForTimeout(400);
    const w2 = await wall();
    ok('…on a narrow phone too, long names included', w2.square && w2.same && w2.rows && !w2.over && w2.side<=0, JSON.stringify(w2));
    await page.setViewportSize({ width:390, height:844 }); await page.waitForTimeout(400);

    /* ── B. Edit, on the page ─────────────────────────────────────────── */
    await tap('[data-propen="r1"]', 700);
    const b0 = await box(); if(out) await page.screenshot({ path:shot('view') });
    await RF.openEdit(page); await page.waitForTimeout(500);
    const b1 = await box(); if(out) await page.screenshot({ path:shot('edit') });
    ok('Edit opens no other screen', await has('#lbSheet.editing') && !(await has('#paSheet')) && (await page.locator('.sheet').count())===1, '');
    /* SUPERSEDED by v3.71: the meal, course and servings have a row of their own above the three boxes, which Edit takes away, so the
       boxes move up by that row (about 50 px). Still protected: everything else stays put, and the boxes never move down. */
    ok('…the photo, the back button and the bottom bar stay exactly where they were', JSON.stringify([b0.hero,b0.back,b0.foot])===JSON.stringify([b1.hero,b1.back,b1.foot]) && b1.tabs[1]<=b0.tabs[1]+12 && b0.tabs[1]-b1.tabs[1]<=60, JSON.stringify([b0,b1]));
    ok('…its picture, line and Ingredients, Method and Link too', await has('.rphero img') && await text('.paabout')==='Slow and rich.' && await page.locator('.rptabs > *').count()===3 && await has('a.ppsrc'), '');
    ok('the name and each ingredient are fields holding what was shown', (await page.inputValue('#paName'))==='Beef stew' && JSON.stringify(await vals('[data-pining]'))==='["Beef chuck","Onion","Stock"]', JSON.stringify([await vals('[data-pining]'), await vals('[data-pinamt]')]));
    ok('…with their amounts', JSON.stringify(await vals('[data-pinamt]'))==='["900 g","2×","500 ml"]', JSON.stringify(await vals('[data-pinamt]')));
    ok('nothing runs off its side, and the bar says Cancel and Save', b1.wide<=0 && await text('#edCancel')==='Cancel' && await text('#paGo')==='Save', JSON.stringify(b1));
    ok('opening it raises no keyboard', await page.evaluate(()=>!/INPUT|TEXTAREA/.test(document.activeElement.tagName)), '');
    const small = await page.evaluate(()=>[...document.querySelectorAll('#lbSheet.editing input, #lbSheet.editing textarea')].filter(e=>parseFloat(getComputedStyle(e).fontSize)<16).length);
    ok('every field is 16px or more, so the iPhone does not zoom in', small===0, String(small));

    /* ── D. Cancel, Back and Undo ─────────────────────────────────────── */
    const before = JSON.stringify(await rec('r1'));
    await tap('#edCancel');
    ok('Cancel with nothing changed goes back to the recipe and says nothing', await has('#lbSheet:not(.editing)') && !/Changes not saved/.test(await page.evaluate(()=>document.body.textContent)), '');
    await RF.openEdit(page); await page.waitForTimeout(500); await page.fill('#paName','Oops'); await tap('#lbBack');
    ok('Back leaves the recipe as it was, still on its page', await text('#lbSheet h2')==='Beef stew' && JSON.stringify(await rec('r1'))===before && /Changes not saved/.test(await page.evaluate(()=>document.body.textContent)), await text('#lbSheet h2'));
    await page.getByRole('button', { name:'Undo' }).first().click(); await page.waitForTimeout(400);
    ok('…and Undo brings the changes back', await has('#lbSheet.editing') && (await page.inputValue('#paName'))==='Oops', '');

    /* ── C. every kind of change ──────────────────────────────────────── */
    await page.locator('#paName').click(); await page.locator('#paName').fill(''); await page.keyboard.type('Winter beef stew');
    ok('typing keeps its field', await page.evaluate(()=>document.activeElement.id)==='paName' && (await page.inputValue('#paName'))==='Winter beef stew', '');
    await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    ok('Enter in the name does not save by itself', await has('#lbSheet.editing') && JSON.stringify(await rec('r1'))===before, '');
    await page.fill('[data-pinamt="0"]', '1.2 kg'); await page.fill('[data-pining="1"]', 'shallot'); await page.fill('[data-pinamt="1"]', '6');
    await tap('[data-pingrm="2"]');
    ok('× takes an ingredient off, and the count follows', JSON.stringify(await vals('[data-pining]'))==='["Beef chuck","shallot"]' || JSON.stringify(await vals('[data-pining]'))==='["Beef chuck","Shallot"]', JSON.stringify(await vals('[data-pining]')));
    ok('…on the Ingredients box', await text('#lbIng b')==='2', await text('#lbIng b'));
    await page.locator('#paIngIn').click(); await page.keyboard.type('3 carrots'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    ok('an ingredient is added from its line, which is ready for the next one', (await vals('[data-pining]')).length===3 && await page.inputValue('#paIngIn')==='' && await page.evaluate(()=>document.activeElement.id)==='paIngIn', JSON.stringify(await vals('[data-pining]')));
    if(out) await page.screenshot({ path:shot('edit-ing') });
    await tap('#lbMethod');
    const st = await page.evaluate(()=>[...document.querySelectorAll('[data-pstep]')].map(t=>[t.value.length, t.clientHeight, t.scrollHeight]));
    ok('Method shows each step in a box as tall as its words', st.length===3 && st.every(x=>x[2]<=x[1]+1) && st[1][1]>st[0][1], JSON.stringify(st));
    if(out) await page.screenshot({ path:shot('edit-method') });
    await page.fill('[data-pstep="0"]', 'Brown the beef well.'); await tap('[data-psteprm="1"]');
    ok('…a step can be removed, and the others keep their words', JSON.stringify(await vals('[data-pstep]'))==='["Brown the beef well.","Season and serve."]', JSON.stringify(await vals('[data-pstep]')));
    await tap('#pStepAdd'); await page.keyboard.type('Rest for 10 minutes.');
    await tap('#pStepAdd');   // left empty on purpose
    await tap('[data-pacourse="starter"], [data-pacourse="entree"], [data-pacourse]:not(.on)');
    const course = await page.evaluate(()=>(document.querySelector('[data-pacourse].on')||{dataset:{}}).dataset.pacourse);
    await tap('#lbIng');
    ok('nothing typed is lost between Ingredients and Method', (await vals('[data-pinamt]'))[0]==='1.2 kg' && (await page.inputValue('#paName'))==='Winter beef stew', JSON.stringify(await vals('[data-pinamt]')));
    await tap('#paGo', 700);
    const r = await rec('r1'), o = JSON.parse(before);
    ok('Save returns to the same recipe, on its page', await has('#lbSheet:not(.editing)') && await text('#lbSheet h2')==='Winter beef stew' && !(await has('#paSheet')), await text('#lbSheet h2'));
    ok('the steps are saved as typed, without the empty one', JSON.stringify(r.steps)===JSON.stringify(['Brown the beef well.','Season and serve.','Rest for 10 minutes.']), JSON.stringify(r.steps));
    ok('the ingredients are saved as typed', r.ing.length===3 && /beef chuck/i.test(r.ing[0].name) && r.ing[0].weight==='1.2 kg' && r.ing[0].cat==='meat' && /shallot/i.test(r.ing[1].name) && r.ing[1].qty===6 && !r.ing[1].weight && /carrot/i.test(r.ing[2].name) && r.ing[2].qty===3, JSON.stringify(r.ing));
    /* SUPERSEDED by v3.79: those words are the row itself now, so a new amount alone keeps them ("diced"); a new name still drops them */
    ok('…a new amount keeps what the recipe says of it, a new name does not', r.ing[0].said==='2 lb beef chuck, diced' && !r.ing[1].said, JSON.stringify(r.ing[0]));
    ok('the course is saved', r.course===course && course!=='main', String(r.course));
    ok('what was not touched is kept: link, picture, servings, line and time', r.src===o.src && r.pic===o.pic && r.servings===6 && r.about===o.about && r.minutes===95, JSON.stringify(Object.assign({}, r, { pic:'…' })));
    ok('…but not "Vegetarian", which was read from ingredients that have changed', !(r.diet||[]).length, JSON.stringify(r.diet));
    await tap('#lbMethod'); await RF.openEdit(page); await page.waitForTimeout(500);
    ok('Edit from Method opens on Method', (await vals('[data-pstep]')).length===3, '');
    await page.fill('[data-pstep="0"]', 'Brown it.'); await tap('#paGo', 600);
    const r1b = await rec('r1');
    ok('changing one step alone changes nothing else', r1b.steps[0]==='Brown it.' && JSON.stringify(r1b.ing)===JSON.stringify(r.ing) && await page.locator('#lbSheet ol li').first().textContent()==='Brown it.', JSON.stringify(r1b.steps));

    /* ── E. the empty cases ───────────────────────────────────────────── */
    await tap('#lbBack'); await tap('[data-propen="r2"]', 600);
    ok('a recipe with no method shows it greyed', await has('#lbMethod.ppoff'), '');
    await RF.openEdit(page); await page.waitForTimeout(500); await tap('#lbMethod');
    ok('…and editing opens it to add the first step', await has('#pStepAdd') && (await vals('[data-pstep]')).length===0, '');
    await tap('#pStepAdd'); await page.keyboard.type('Cook it all.'); await page.fill('#paName','  '); await tap('#paGo');
    ok('an empty name is refused, and nothing typed is lost', await has('#lbSheet.editing') && (await vals('[data-pstep]'))[0]==='Cook it all.' && (await rec('r2')).name==='Curry', '');
    await page.fill('#paName','Curry'); await tap('#paGo', 600);
    ok('…then it saves', JSON.stringify((await rec('r2')).steps)==='["Cook it all."]', JSON.stringify((await rec('r2')).steps));
    await RF.openEdit(page); await page.waitForTimeout(500); if(await has('#lbMethod')) await tap('#lbMethod'); await tap('[data-psteprm="0"]'); await tap('#paGo', 600);
    ok('every step can be removed', (await rec('r2')).steps.length===0, JSON.stringify((await rec('r2')).steps));

    /* ── F. the keyboard ──────────────────────────────────────────────── */
    await RF.openEdit(page); await page.waitForTimeout(500);
    ok('…and Edit then opens on the ingredients, the list being shown', await has('#paIngIn'), '');
    await page.locator('#paIngIn').click();
    await page.evaluate(()=>{ const vv=window.visualViewport; Object.defineProperty(vv,'height',{ value:500, configurable:true }); vv.dispatchEvent(new Event('resize')); }); await page.waitForTimeout(500);
    const kb = await page.evaluate(()=>{ const f=document.querySelector('.rpfoot').getBoundingClientRect(), s=document.querySelector('#lbSheet').getBoundingClientRect(); return { foot:Math.round(f.bottom), top:Math.round(s.top) }; });
    ok('Save sits above the keyboard', kb.foot<=501 && kb.top>=0, JSON.stringify(kb));
    await page.evaluate(()=>{ delete window.visualViewport.height; window.visualViewport.dispatchEvent(new Event('resize')); }); await page.waitForTimeout(300);
    await tap('#edCancel'); await tap('#lbBack');

    /* the day it is planned on follows, as it always has */
    await RF.toWeek(page);
    ok('the day it is planned on shows the new name', /Winter beef stew/.test(await page.evaluate(()=>document.body.textContent)), '');
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,400)); if(out) await page.screenshot({ path:shot('fail') }).catch(()=>{}); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
