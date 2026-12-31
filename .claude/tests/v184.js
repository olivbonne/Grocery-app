/* v1.84 — the Plan tab's add flow: the day's button is a +, the add sheet sits on top of the keyboard,
   what you type is matched against the app's own items, picking a saved recipe fills the form instead of
   adding and closing, and a press-and-hold on a recipe opens it for editing.

   WHAT THESE CHECKS HAVE TO PROVE, beyond "a control exists":
   - the sheet is ABOVE the keyboard. Headless Chromium has no keyboard, so visualViewport is replaced
     with a controllable double installed before the app boots — the app's own pinning code runs for
     real against it. Testing this by eye on a phone is the only alternative, and it does not regress-test;
   - typing offers the app's real items, and picking one carries its CATEGORY through to the day and on
     to the shopping list — "uses the regular items" means the item, not the word;
   - picking a saved recipe fills the name AND shows the ingredients, and stays put: the whole point is
     to read and change what is about to be added before it is added;
   - a press-and-hold on a recipe edits the recipe itself, and the new name follows it onto EVERY day it
     is on — that is why entries render through recipeById() rather than their own stored name;
   - a press-and-hold on a food does what a tap does, because food has nothing behind it to edit;
   - recipes written before this version (ingredients as plain strings) still open, still edit, still add.

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.60: drive the real control, never seed localStorage in its place.
   - v1.68: a check that never triggers the thing it names is worse than no check.
   - v1.75: a page transition swallows the next tap while it runs — wait it out.
   - v1.80: assert a count AND the identity behind it.
   - v1.81: "the element exists" says nothing about whether it can be SEEN.
   - v1.82: addInitScript re-runs on every navigation, so a seed must be idempotent.
   - v1.83: not every action closes its sheet — dismiss explicitly rather than assuming.
   - v1.85 put a review sheet between "add the ingredients" and the list; the check below confirms it
     and then commits. See the SUPERSEDED note there. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');   // v3.66: how a recipe is written or opened now
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);

/* A controllable visualViewport, installed before the module runs so the app registers its real
   resize/scroll listeners against it. window.__kb(px) shrinks the visible strip and fires resize,
   which is exactly what an opening keyboard does. */
const FAKE_VV = `(() => {
  const ls={};
  const vv={ get width(){ return window.innerWidth; }, height: window.innerHeight, offsetTop:0, offsetLeft:0, scale:1,
    addEventListener:(t,f)=>{ (ls[t]=ls[t]||[]).push(f); },
    removeEventListener:(t,f)=>{ ls[t]=(ls[t]||[]).filter(x=>x!==f); } };
  try{ Object.defineProperty(window,"visualViewport",{ value:vv, configurable:true }); }catch(e){}
  window.__kb=(px)=>{ vv.height = window.innerHeight - (px||0); (ls.resize||[]).forEach(f=>{ try{ f(); }catch(e){} }); return vv.height; };
})()`;

const SEED = (extra)=>`(() => {
  if(localStorage.getItem("ml_me")) return;   // idempotent: a reload must not overwrite what the app saved
  const items=[];
  for(let n=0;n<3;n++) items.push({id:"i"+n,name:"seed"+n,qty:1,cat:"fruit",weight:"",sub:"",checked:false,tags:[],starred:false});
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items, buyAgain:[], baTomb:{}, stores:[], storeMeta:{},
    members:["O"], categories:null, name:"Groceries",
    baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0, purch:{}, plan:{days:{},recipes:[]} }));
  localStorage.setItem("ml_collapse_v101", JSON.stringify({cats:[],ba:false,regAll:true,regOpen:[]}));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_caton","1");
  ${extra||""}
})()`;

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let ctx, page;
  const mk = async(extra)=>{
    if(ctx) await ctx.close();
    ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
    /* SUPERSEDED by v3.61: v3.60 folds this week's past days into one line, so on any day but Monday this week draws fewer
       than seven days and this check failed by the calendar (main's own CI went red on Tuesday 22 Dec). The browser's clock is
       pinned to a Monday, when every day of the week is still to come, so it still proves what it was written for. */
    await ctx.clock.setFixedTime(new Date(2026, 11, 21, 12, 0, 0));
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    page = await ctx.newPage(); await require('./_nav.js').mealPages(page); page.setDefaultTimeout(9000);
    /* v3.66: the empty form is reached through one stubbed 502 from /api/recipe (_recipe-form.js), which Chromium logs by itself.
       Only that one address is let through; any other failed load still counts. */
    page.on('console',m=>{if(m.type()==='error' && !/\/api\/recipe$/.test((m.location()||{}).url||''))errors.push(m.text().slice(0,160));});
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(FAKE_VV);
    await page.addInitScript(SEED(extra));
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(1300);
    await page.locator('#planNav').click(); await page.waitForTimeout(900); await require('./_recipe-form.js').week(page);
  };
  const tap = async(sel)=>{ const l=page.locator(sel).first(); await l.click(); await page.waitForTimeout(800); };
  const hold = async(loc)=>{ await loc.scrollIntoViewIfNeeded(); const b=await loc.boundingBox();
    await page.mouse.move(b.x+b.width/2, b.y+b.height/2);
    await page.mouse.down(); await page.waitForTimeout(750); await page.mouse.up();
    await page.waitForTimeout(800); };
  /* SUPERSEDED by v2.07: the press-and-hold on a planned recipe is gone (the household asked for one tap
     that shows everything). The full editor these checks drive is now reached from that tap: the recipe
     sheet's Edit, then "Add from a link, a photo or text". What they protect is unchanged — the editor
     opens prefilled, saves over the recipe, and a rename follows it onto every day. */
  /* SUPERSEDED by v2.08: the recipe sheet's Edit is gone too; the editor is reached from Add recipe ›
     Your recipes › Edit › the recipe. Same editor, same guarantees. */
  const openEditor = async(name)=>{ await page.evaluate(()=>{ ['#paBg','#pmBg','#ppBg'].forEach(s=>{ const b=document.querySelector(s); if(b) b.click(); }); });
    await page.waitForTimeout(400);
    await RF.editRecipe(page, name); };   // SUPERSEDED by v3.66: the editor is reached from the Recipes view
  const openDay = async(i, which, write=true)=>{ await page.locator('.planday').nth(i).locator('[data-pd]').click(); await page.waitForTimeout(500); await (which==='recipe' ? require('./_recipe-form.js').add(page) : page.locator('#prFood').click()); /* SUPERSEDED by v3.64: Add recipe has no Recipe | Just a food switch; Just a food is beside Add recipe in Recipes */ /* SUPERSEDED by v3.63: + opens Recipes to pick for the day; its Add recipe opens this sheet */
    await page.waitForTimeout(700); 
    /* v2.03: Add recipe opens on a choice step; the form is one tap further ("Write it yourself"). */ if(which==='recipe' && write) await RF.blankRecipe(page); };
  const dayChips = (i)=>page.evaluate(n=>[...document.querySelectorAll('.planday')][n]
    ? [...[...document.querySelectorAll('.planday')][n].querySelectorAll('.pchip')].map(c=>c.textContent.trim()) : null, i);
  const addSheet = ()=>page.evaluate(()=>{
    const s=document.querySelector('#paSheet, #lbSheet.editing'); if(!s) return { open:false };   // v3.70: a recipe is edited on its own page
    return { open:true, head:s.id==='lbSheet' ? s.getAttribute('aria-label') : (s.querySelector('.disp')||{}).textContent,
             name:(document.querySelector('#paName')||{}).value,
             hasIng:!!document.querySelector('#paIngIn'),
             go:(document.querySelector('#paGo')||{}).textContent,
             picks:[...s.querySelectorAll('[data-precipe]')].map(b=>b.textContent.trim()),
             sug:[...s.querySelectorAll('[data-psug]')].map(b=>b.textContent.trim()),
             ing:[...s.querySelectorAll('[data-pingrm]')].map(b=>(b.closest('.pping')||b).textContent.replace(/×/g,'').trim()) };
  });

  try{
    /* ── 1. the + ───────────────────────────────────────────────────────── */
    await mk();
    const more = await page.evaluate(()=>{
      const b=document.querySelector('.pdmore');
      return b ? { text:b.textContent.trim(), label:b.getAttribute('aria-label')||'', svg:b.querySelectorAll('svg').length,
                   w:Math.round(b.getBoundingClientRect().width) } : null; });
    /* SUPERSEDED by v3.88 (O's picks, the week as a simple list): the day's name is the button now, as wide as its column, and it says what it does. Still protects: it is not three dots. */
    ok('the day\'s button is its name, which adds to it, not three dots', more && /^Add to \w+day$/.test(more.label) && more.text.length>3 && more.w>=44 && more.svg===0, JSON.stringify(more));
    ok('…and it is still a real target', more && more.w>=36, JSON.stringify({w:more&&more.w}));

    /* ── 2. the sheet sits on top of the keyboard ───────────────────────── */
    await openDay(1,'food');
    let s = await addSheet();
    ok('precondition: the Add food sheet is open', s.open===true && /Add food/.test(s.head||''), s.head);
    const before = await page.evaluate(()=>Math.round(document.querySelector('#paSheet').getBoundingClientRect().bottom));
    await page.locator('#paName').focus();
    await page.waitForTimeout(300);
    const kb = await page.evaluate(()=>window.__kb(336));      // a keyboard opens over the bottom 336px
    await page.waitForTimeout(500);
    const after = await page.evaluate(()=>{
      const el=document.querySelector('#paSheet'); const r=el.getBoundingClientRect();
      return { bottom:Math.round(r.bottom), top:Math.round(r.top), visible:window.innerHeight-336 }; });
    ok('precondition: the sheet sat at the bottom of the screen before the keyboard', before>=800, String(before));
    ok('the sheet lifts to sit ON TOP of the keyboard, not behind it',
       after.bottom <= after.visible+2, JSON.stringify({...after, vvHeight:kb}));
    ok('…and its top is still on screen, so it is not pushed off', after.top>=0, JSON.stringify(after));
    await page.evaluate(()=>window.__kb(0));
    await page.waitForTimeout(400);
    const back = await page.evaluate(()=>Math.round(document.querySelector('#paSheet').getBoundingClientRect().bottom));
    ok('…and it settles back when the keyboard goes away', Math.abs(back-before)<=2, JSON.stringify({before, back}));

    /* ── 3. food is matched against the app's own items ─────────────────── */
    await page.locator('#paName').fill('mil');
    await page.waitForTimeout(500);
    s = await addSheet();
    ok('typing a food offers the app\'s regular items', s.sug.length>0, JSON.stringify(s.sug.slice(0,4)));
    const picked = (s.sug[0]||'').replace(/^[^A-Za-z]+/,'').trim();
    ok('precondition: a suggestion has a name to pick', picked.length>0, JSON.stringify(s.sug[0]));
    await tap('[data-psug]');
    let chips = await dayChips(1);
    ok('picking one puts it on the day', (chips||[]).length===1, JSON.stringify(chips));
    ok('…under its real name', new RegExp(picked,'i').test((chips||[])[0]||''), JSON.stringify({chips, picked}));
    /* Names picked from the app's dictionary arrive lowercase ("milk"); every other item label in the
       app is title-cased, and a chip reading "milk" beside "Leftovers" looks like a bug because it is one. */
    ok('…and title-cased like every other item label', /[A-Z]/.test(((chips||[])[0]||'').replace(/[^A-Za-z]/g,'').charAt(0)),
       JSON.stringify(chips));
    const carried = await page.evaluate(()=>{
      const p=JSON.parse(localStorage.getItem('ml_cache_v101')).plan;
      const k=Object.keys(p.days)[0]; return p.days[k][0]; });
    ok('…carrying the item\'s category, not just its text', !!carried.cat, JSON.stringify(carried));

    /* ── 4. typed free text still works ─────────────────────────────────── */
    await openDay(2,'food');
    await page.locator('#paName').fill('Leftovers');
    await tap('#paGo');
    chips = await dayChips(2);
    ok('a name the app does not know is still addable', (chips||[]).some(c=>/Leftovers/.test(c)), JSON.stringify(chips));

    /* ── 5. a recipe, built out of regular items ────────────────────────── */
    await openDay(3,'recipe');
    s = await addSheet();
    ok('the recipe sheet has a name field and an ingredient field', s.hasIng===true && /Add recipe/.test(s.head||''), s.head);
    await page.locator('#paName').fill('Bolognese');
    await page.locator('#paIngIn').fill('mil');
    await page.waitForTimeout(500);
    s = await addSheet();
    ok('typing an ingredient offers the app\'s regular items too', s.sug.length>0, JSON.stringify(s.sug.slice(0,3)));
    await tap('[data-psug]');
    s = await addSheet();
    ok('picking one becomes an ingredient of the recipe', s.ing.length===1, JSON.stringify(s.ing));
    ok('…and the sheet stays open, with the name kept', s.open===true && s.name==='Bolognese', JSON.stringify({open:s.open,name:s.name}));
    await page.locator('#paIngIn').fill('Oregano');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    s = await addSheet();
    ok('…and so does a typed one', s.ing.length===2 && /Oregano/i.test(s.ing.join('|')), JSON.stringify(s.ing));
    await tap('[data-pingrm]');
    s = await addSheet();
    ok('…and an ingredient can be taken back off', s.ing.length===1, JSON.stringify(s.ing));
    await page.locator('#paIngIn').fill('Beef mince');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    await tap('#paGo');
    chips = await dayChips(3);
    ok('adding puts the recipe on the day', (chips||[]).some(c=>/Bolognese/.test(c)), JSON.stringify(chips));

    /* ── 6. picking a saved recipe FILLS the form, and stays ────────────── */
    /* SUPERSEDED by v3.63 and v3.66: a day's + lists the saved recipes, and a tap plans one at once; the add sheet no longer
       lists them. Still protected: a saved recipe is offered on another day and lands there, and only there. */
    ok('precondition: it has not been added to the day yet', ((await dayChips(5))||[]).length===0, JSON.stringify(await dayChips(5)));
    await page.locator('.planday').nth(5).locator('[data-pd]').click(); await page.waitForTimeout(600);
    ok('a saved recipe is offered on another day', await /* SUPERSEDED by v4.11 (O, "Recipes as one page"): the ideas are on the same page, under your own; only your own are read here */ page.locator('#prList .rwall').first().locator('.rwopen', { hasText:'Bolognese' }).count()===1, '');
    await page.locator('#prList .rwopen', { hasText:'Bolognese' }).first().click(); await page.waitForTimeout(700);
    if(await page.locator('#pdPast[aria-expanded="false"]').count()){ await page.locator('#pdPast').click(); await page.waitForTimeout(300); }
    ok('…and a tap lands it on the day', ((await dayChips(5))||[]).some(c=>/Bolognese/.test(c)), JSON.stringify(await dayChips(5)));

    /* ── 7. the recipe opens for editing (a hold until v2.07, the tap sheet since) ── */
    await openEditor('Bolognese');
    s = await addSheet();
    ok('a planned recipe opens the recipe itself for editing', s.open===true && /Edit recipe/.test(s.head||''), s.head);
    ok('…prefilled with its name and ingredients', s.name==='Bolognese' && s.ing.length===2, JSON.stringify({n:s.name,i:s.ing}));
    ok('…and the button saves rather than adds', /Save/i.test(s.go||''), s.go);
    ok('…and it does not offer to pick a different recipe while editing one', s.picks.length===0, JSON.stringify(s.picks));
    await page.locator('#paName').fill('Spag bol');
    await tap('#paGo');
    await RF.toWeek(page); await tap('#pvWeek');   // v3.66: the editor opens over the Recipes view; back to the days
    const d3 = await dayChips(3), d5 = await dayChips(5);
    ok('renaming the recipe renames it on EVERY day it is on',
       (d3||[]).some(c=>/Spag bol/.test(c)) && (d5||[]).some(c=>/Spag bol/.test(c)), JSON.stringify({d3,d5}));
    ok('…without adding a second copy anywhere', (d3||[]).length===1 && (d5||[]).length===1, JSON.stringify({d3,d5}));

    /* ── 8. holding a FOOD offers its actions, since there is nothing to edit ── */
    /* SUPERSEDED by v4.11 (O, "hold the meal and slide it to a different day"): a hold picks the meal up; a tap opens its sheet */
    await page.locator('.planday').nth(2).locator('.pchip').first().click(); await page.waitForTimeout(500);
    const pick = await page.evaluate(()=>{ const s=document.querySelector('#ppSheet');
      return s ? { open:true, actions:['#ppSwap','#ppList'].filter(q=>s.querySelector(q)) } : { open:false }; });
    ok('holding a food opens its actions, not an editor', pick.open===true && pick.actions.length===2, JSON.stringify(pick));
    ok('…and no recipe editor came up', (await page.locator('#paSheet').count())===0);

    /* ── 9. ingredients reach the list as real items ────────────────────── */
    await tap('#ppBg');   // dismiss, then act on the recipe instead
    await page.waitForTimeout(400);
    const itemsBefore = await page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).items.length);
    await page.locator('.planday').nth(3).locator('.pchip').first().click();
    await page.waitForTimeout(700);
    /* SUPERSEDED by v1.85: "add the ingredients" opens a review sheet now, where any of them can be
       turned off before anything is written. The category check below is the point of this pair and is
       unchanged — it just has to press through the review to get there. */
    await tap('#ppList');
    ok('…by way of the review sheet, not straight onto the list (v1.85)',
       (await page.locator('#smartSheetEl').count())===1, String(await page.locator('#smartSheetEl').count()));
    await tap('#smartConfirm');
    const added = await page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).items.slice(-2));
    ok('a recipe\'s ingredients go onto the shopping list',
       (await page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).items.length))===itemsBefore+2,
       JSON.stringify({before:itemsBefore, added:added.map(i=>i.name)}));
    ok('…each with a category, so it lands in the right aisle',
       added.every(i=>!!i.cat), JSON.stringify(added.map(i=>({n:i.name,c:i.cat}))));

    /* ── 10. a recipe written before v1.84 still works ──────────────────── */
    /* v1.82/v1.83 stored ingredients as plain strings. Those documents are on real devices. */
    await mk(`(()=>{ const c=JSON.parse(localStorage.getItem("ml_cache_v101"));
      c.plan={ days:{}, recipes:[{id:"old1",name:"Old stew",emoji:"",ing:["onion","stock"]}] };
      localStorage.setItem("ml_cache_v101", JSON.stringify(c)); })();`);
    await page.locator('.planday').nth(0).locator('[data-pd]').click(); await page.waitForTimeout(600);   // SUPERSEDED by v3.66: picked from the day's + itself
    ok('a recipe saved with plain-string ingredients is still offered', await page.locator('#prList .rwopen', { hasText:'Old stew' }).count()===1, '');
    await page.locator('#prList .rwopen', { hasText:'Old stew' }).first().click(); await page.waitForTimeout(700);
    if(await page.locator('#pdPast[aria-expanded="false"]').count()){ await page.locator('#pdPast').click(); await page.waitForTimeout(300); }
    ok('…and still adds', ((await dayChips(0))||[]).some(c=>/Old stew/.test(c)), JSON.stringify(await dayChips(0)));
    await openEditor('Old stew');
    s = await addSheet();
    ok('…and still edits', /Edit recipe/.test(s.head||'') && s.ing.length===2, JSON.stringify({h:s.head,i:s.ing}));
    await RF.closeSheets(page);

    /* ── 11. the page itself is unchanged ───────────────────────────────── */
    await RF.toWeek(page); await tap('#pvWeek');
    ok('the week is still seven days', (await page.locator('.planday').count())===7,
       String(await page.locator('.planday').count()));
    ok('no console errors anywhere in the run', errors.length===0, errors.slice(0,3).join(' | '));
    if(out) await page.screenshot({ path: out, fullPage:false });
  }catch(e){ ok('suite ran to completion', false, String(e && e.message).slice(0,200)); }

  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
