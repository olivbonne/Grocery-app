/* v1.77 — the flag group stays on one line inside a large tile; one top-bar height on every page with
   the title centred in it; the Settings sections fold.

   WHAT THESE CHECKS HAVE TO PROVE, beyond "it looks right":
   - the flags are on ONE line specifically in the layout that broke them (the column tile), and the
     row layouts are unchanged — a fix that only worked in one mode would be worse than none;
   - the two bars are the same height AND the title is at the same offset within each, measured, not
     eyeballed — "same height" alone would pass with the text still sitting high in both;
   - a folded section actually hides its rows and nothing else's, survives a relaunch, and — the part
     that is easy to get wrong — does NOT rebuild the page, because a rebuild would throw away the
     scroll position v1.75 went to the trouble of remembering.

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.60: drive the real control, never seed localStorage in its place.
   - v1.68: a check that never triggers the thing it names is worse than no check.
   - v1.75: after a page change, wait for the transition to finish before tapping again.
   - v1.76: find a row by the control it carries, not by a label that may not be unique. */
/* v3.89: the + is a round button beside the bar now (v389b.js). SUPERSEDED by v3.89 only as the default: the wide button over the list is still a choice
   (ml_addpos), so it is chosen here and every check of it below still counts. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
/* "apple" carries BOTH flags — the item the request is about. "steak" carries one, "pear" none, so a
   fix that simply hid the extra flags could not pass. */
const SEED = (extra)=>`(() => {
  const items=[
    {id:"i0",name:"apple",qty:1,cat:"fruit",weight:"",sub:"",checked:false,tags:["urgent","discount"],starred:true},
    {id:"i1",name:"pear",qty:1,cat:"fruit",weight:"",sub:"",checked:false,tags:[],starred:false},
    {id:"i2",name:"steak",qty:2,cat:"meat",weight:"500g",sub:"",checked:false,tags:["discount"],starred:false},
    {id:"i3",name:"bacon",qty:1,cat:"meat",weight:"",sub:"",checked:false,tags:["urgent","discount","convenient"],starred:true}];
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items,
    buyAgain:[{name:"kiwi",cat:"fruit",qty:1,weight:"",sub:"",ts:9}],
    baTomb:{}, stores:[], storeMeta:{}, members:["O"],
    categories:[{id:"fruit",label:"Fruit",color:"#2F9E44",emoji:"",subs:[]},
                {id:"meat",label:"Meat",color:"#B5402B",emoji:"",subs:[]}],
    name:"Grocery", baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0 }));
  localStorage.setItem("ml_collapse_v101", JSON.stringify({cats:[],ba:false,regAll:true,regOpen:["fruit"]}));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_addpos","center"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Grocery"}]));
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_caton","1");
  /* SUPERSEDED-STATE, v2.00: this suite drives controls that now live inside sections folded BY
     DEFAULT (Colour, Bars and overlays, Category headings, Tiles, Layout & motion), so it starts from
     a device where nothing is folded — a person reaching these taps the section header once and it
     stays open. That is a PRECONDITION, not the thing under test: the folding itself is checked in
     v200.js, by tapping the real headers.
     TEST BUG, v2.00: written unconditionally at first, which re-ran on every navigation (v1.82) and
     clobbered the fold state a suite had deliberately built — v177 folds Colour, reloads, and expects
     it still folded. Seed it only when ABSENT: a starting state, never an override. */
  if(localStorage.getItem("ml_optcoll")===null) localStorage.setItem("ml_optcoll", "[]");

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
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160));});
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(SEED(extra));
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(1300);
  };
  /* TEST BUG (fixed): the Lists page's nav carries its own ids (#setNavL / #cartNavL), so a bare
     '#setNav' hung the moment a check navigated away from Lists. Take whichever exists. */
  const tap = async(sel)=>{ const l=page.locator(sel).first(); await l.click(); await page.waitForTimeout(900); };
  /* v1.87: each page's nav carries its own ids (the v1.77 note above) — with the Lists page gone the
     set is Shop / Plan / Settings, so the helpers name all three variants rather than the old L pair. */
  const settings = ()=>openSettings(page);
  const shop = ()=>tap('#cartNav, #cartNavP, #cartNavS');
  /* SUPERSEDED by v1.87: this opened the Lists page, which no longer exists. The Plan page is now the
     other page carrying the empty back-button placeholder, so it is what the shop bar is measured
     against — the guarantee is unchanged: every page's bar is one height with its title in one place. */
  const lists = async()=>{ await tap('#planNav, #pvRecipes, #planNavS'); await require('./_recipe-form.js').week(page); };
  /* drive the real Tile display control rather than seeding ml_displays (v1.60). */
  const setLarge = async(cols)=>{ await settings();
    /* SUPERSEDED by v2.80: the "Tile display" box is gone; a column button sets the large display by itself (setLargeCols). */
    /* SUPERSEDED by v3.35: the "Tiles across" buttons left Settings; Quick look sets the columns (and the large display).
       Still protected: the real Settings control drives the column count. */
    await page.locator(`[data-opt-qlook="${({1:"list",2:"simple",3:"comfy",4:"compact",0:"variable"})[cols]}"]`).click(); await page.waitForTimeout(500);
    await shop(); };
  /* the flags of the tile whose item carries two of them, and the rows they occupy.
     SUPERSEDED by v3.24: a row is counted by each mark's vertical CENTRE, not its top — the sale tag is drawn at .72 of the
     star's size and centred beside it, so their tops differ by a few px on one line. Still protects: the flags share a line. */
  const flagRows = ()=>page.evaluate(()=>{
    const pill=[...document.querySelectorAll('.pill')].find(p=>/apple/i.test(p.textContent));
    if(!pill) return null;
    const marks=[...pill.querySelectorAll('.pmark')];
    const tops=[...new Set(marks.map(m=>Math.round((m.getBoundingClientRect().top+m.getBoundingClientRect().bottom)/2)))];
    const grp=pill.querySelector('.pmarks');
    return { n:marks.length, rows:tops.length, tops,
             grouped:!!grp, dir:getComputedStyle(pill).flexDirection,
             pillH:Math.round(pill.getBoundingClientRect().height) };
  });

  // ═══════════════════════════════════════════════════════════════════
  // ITEM 1 — two flags, one line, on a large tile
  // ═══════════════════════════════════════════════════════════════════
  await mk();
  await setLarge(2);
  const big = await flagRows();
  ok('the large-tile layout really is a column (the check would be hollow otherwise)',
     big && big.dir==='column', JSON.stringify(big));
  ok('an item that is urgent AND discounted shows both flags', big && big.n===2, JSON.stringify(big));
  ok('…on ONE line', big && big.rows===1, JSON.stringify(big));

  /* three flags is the worst case and the one that cost two rows of the tile */
  const three = await page.evaluate(()=>{
    const pill=[...document.querySelectorAll('.pill')].find(p=>/bacon/i.test(p.textContent));
    if(!pill) return null;
    const tops=[...new Set([...pill.querySelectorAll('.pmark')].map(m=>Math.round((m.getBoundingClientRect().top+m.getBoundingClientRect().bottom)/2)))];
    return { n:pill.querySelectorAll('.pmark').length, rows:tops.length }; });
  ok('…and three flags are still one line', three && three.n===3 && three.rows===1, JSON.stringify(three));

  /* variable-width large tiles are a separate column layout and had the same problem */
  await setLarge(0);
  const vari = await flagRows();
  ok('variable-width large tiles keep them on one line too',
     /* SUPERSEDED by v2.58: variable tiles are a ROW now (one line, the household's ask), not a column. Still protects:
        the flags stay together on one line. */
     vari && vari.dir==='row' && vari.rows===1, JSON.stringify(vari));

  /* the row layouts must be untouched */
  await setLarge(1);
  const row = await flagRows();
  ok('NOT CHANGED: a list row still lays its flags out in a row', row && row.rows===1, JSON.stringify(row));
  ok('…and an item with no flags has no group box at all',
     await page.evaluate(()=>{ const p=[...document.querySelectorAll('.pill')].find(x=>/pear/i.test(x.textContent));
       return !!p && !p.querySelector('.pmarks'); }), '');

  // ═══════════════════════════════════════════════════════════════════
  // ITEM 2 — one bar height, title centred
  // ═══════════════════════════════════════════════════════════════════
  const bar = ()=>page.evaluate(()=>{
    const tf=document.querySelector('.topfix'), t=tf&&tf.querySelector('.title');
    if(!tf||!t) return null;
    const f=tf.getBoundingClientRect(), r=t.getBoundingClientRect();
    return { h:Math.round(f.height), titleTop:Math.round(r.top-f.top),
             gapTop:Math.round(r.top-f.top), gapBot:Math.round(f.bottom-r.bottom) };
  });
  await mk();
  const shopBar = await bar();
  await lists();
  const listBar = await bar();
  /* SUPERSEDED by v3.71 (O's ask): Plan's Week | Recipes switch is in the bar, on a row of its own under the title. Still protected: the
     title row is the same as on every page, and the switch's row is all that is added. */
  const seg = await page.evaluate(()=>{ const f=document.querySelector('.topfix').getBoundingClientRect(), b=document.querySelector('.topfix #pvWeek'); if(!b) return null; const r=b.parentElement.getBoundingClientRect(); return { top:Math.round(r.top-f.top), h:Math.round(r.height), left:Math.round(f.bottom-r.bottom) }; });
  /* SUPERSEDED by v4.11 (O, "One home week"): Recipes and Week are tabs, so the row under the title is gone and the bar is the same everywhere */
  ok('Plan’s bar is the title row every page has, and nothing more', shopBar && listBar && !seg && Math.abs(listBar.h-shopBar.h)<=1,
     JSON.stringify({shop:shopBar, plan:listBar, seg}));
  ok('…and its title sits in the same place', Math.abs(shopBar.titleTop-listBar.titleTop)<=1,
     JSON.stringify({shop:shopBar.titleTop, plan:listBar.titleTop}));
  ok('the title is centred in the bar rather than sitting high in it',
     Math.abs(shopBar.gapTop - shopBar.gapBot) <= 2,
     JSON.stringify({above:shopBar.gapTop, below:shopBar.gapBot}));
  await settings();
  const setBar = await bar();
  ok('…on Settings too', setBar.h===shopBar.h && Math.abs(setBar.gapTop-setBar.gapBot)<=2, JSON.stringify(setBar));

  /* the page must still start below the bar, whatever the bar now measures */
  await shop();
  const clears = await page.evaluate(()=>{ const tf=document.querySelector('.topfix'), z=document.getElementById('zoomer');
    const zw=z?z.parentElement:null; if(!tf||!zw) return null;
    return Math.round(parseFloat(getComputedStyle(zw).marginTop)) >= Math.round(tf.getBoundingClientRect().height)-1; });
  ok('the list still starts below the bar rather than under it', clears===true, String(clears));

  /* the 8px under the header is still there when something follows it */
  const withChip = await page.evaluate(()=>{
    const tf=document.querySelector('.topfix'), h=tf&&tf.querySelector('header');
    return h ? { last:h===tf.lastElementChild, mb:getComputedStyle(h).marginBottom } : null; });
  ok('the gap under the header is dropped only when the header is the last thing in the bar',
     withChip && (withChip.last ? withChip.mb==='0px' : withChip.mb!=='0px'), JSON.stringify(withChip));

  // ═══════════════════════════════════════════════════════════════════
  // ITEM 3 — the Settings sections fold
  // ═══════════════════════════════════════════════════════════════════
  await mk();
  await settings();
  const secs = await page.evaluate(()=>[...document.querySelectorAll('.optsect')].map(s=>s.dataset.sect));
  ok('every section header is a control', secs.length>=8, JSON.stringify(secs));
  ok('…and each one owns a body of rows',
     await page.evaluate(()=>[...document.querySelectorAll('.optsect')]
       .every(s=>s.nextElementSibling && s.nextElementSibling.classList.contains('optgrpbody'))), '');
  ok('everything starts open — the fold does not decide for you what you never use',
     await page.evaluate(()=>[...document.querySelectorAll('.optgrpbody')].every(b=>!b.classList.contains('coll'))), '');

  const rowsIn = n => page.evaluate(name=>{ const h=[...document.querySelectorAll('.optsect')].find(s=>s.dataset.sect===name);
    const b=h&&h.nextElementSibling; if(!b) return null;
    return { vis:getComputedStyle(b).display!=='none', rows:b.querySelectorAll('.optrow').length }; }, n);

  /* SUPERSEDED by v2.18: Colour moved to the "Customise the look" page, so it is hidden on the everyday page
     whatever its fold says. The "only its own" neighbour is Sort now. Still protects: folding one section
     leaves every other section's rows alone. */
  /* SUPERSEDED by v2.30: Settings was regrouped (Sort+Sound → Shopping, Predictions/Prices/Memberships → Smart features, Plan → Plan & recipes, Users → People, Other → Lists & sharing + Help). The neighbour is Shopping now; the probe header is History. */
  /* SUPERSEDED by v3.23: six sections — Tiles is part of Look, and the far-down probe header is Lists & people (History is a subhead there). Still protects: a fold hides only its own rows, never rebuilds the page, and is remembered */
  /* SUPERSEDED by v3.72: sections no longer fold; a tap opens a page of the section's own (v372.js walks them all). Still protects:
     one section's rows never show another's, the header says where you are, a long page starts from its top, nothing you had
     open is forced on the next launch, and the rows are the same rows. The one-page view this suite runs in is put off for it. */
  /* SUPERSEDED by v3.74: five sections (Look, Shopping, Planning, Account, Help). Still protects the same; the far-down section is Account */
  const tilesBefore = await rowsIn('Look');
  await page.evaluate(()=>localStorage.removeItem('ml_optcoll'));
  await page.locator('.optsect[data-sect="Account"]').click(); await page.waitForTimeout(500);
  const at = ()=>page.evaluate(()=>({ y:window.scrollY, title:document.querySelector('#topfix .title').textContent.trim() }));
  const p1 = await at(), l1 = await rowsIn('Account'), k1 = await rowsIn('Look');
  ok('a tap on a section far down opens its page, from the top', p1.title==='Account' && p1.y===0 && l1.vis===true, JSON.stringify({p1,l1}));
  ok('…and only its own rows', k1.vis===false, JSON.stringify(k1));
  await page.locator('#lookBack').click(); await page.waitForTimeout(500);
  ok('back shows the sections, with no rows under them', (await at()).title==='Settings' && (await rowsIn('Look')).vis===false && (await rowsIn('Shopping')).vis===false, JSON.stringify(await at()));
  await page.locator('.optsect[data-sect="Look"]').click(); await page.waitForTimeout(500);
  const tilesAfter = await rowsIn('Look');
  ok('a section holds the same rows on its page', tilesAfter.vis===true && tilesAfter.rows===tilesBefore.rows, JSON.stringify({before:tilesBefore, after:tilesAfter}));
  await page.evaluate(()=>localStorage.setItem('ml_optcoll','[]'));
  await page.reload({ waitUntil:'domcontentloaded' }); await page.waitForTimeout(1300);
  await settings();
  ok('a relaunch opens Settings from the start', (await at()).title==='Settings', JSON.stringify(await at()));

  /* the rows inside a folded-then-opened section must still work */
  /* SUPERSEDED by v2.18: Colour lives behind "Customise the look", so open that page, then fold and open
     Colour there. Still protects: a control in a section that was folded and opened again works. */
  await page.locator('#optLook').click(); await page.waitForTimeout(500);
  await page.locator('.optsect[data-sect="Colour"]').click(); await page.waitForTimeout(400);
  await page.locator('.optsect[data-sect="Colour"]').click(); await page.waitForTimeout(400);
  await page.locator('[data-opt-accent="blue"]').click(); await page.waitForTimeout(600);
  ok('a control still works after its section has been folded and opened',
     await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--accent').trim().toLowerCase()==='#1e6fd9'),
     await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--accent')));

  // ═══════════════════════════════════════════════════════════════════
  // NOT CHANGED
  // ═══════════════════════════════════════════════════════════════════
  await mk();
  ok('the shop list still renders', (await page.locator('.pill').count())>0, '');
  await page.locator('#shopAddFab').click(); await page.waitForTimeout(2200);
  ok('the add sheet still opens', (await page.locator('#addSheet').count())>0, '');
  await page.locator('#addDone').click(); await page.waitForSelector('#addSheet', { state:'detached', timeout:5000 }).catch(()=>{});   // v3.90: it closes in stages, about 1.4 s in all; a fixed 1.5 s was too close on a busy machine
  ok('…and closes', (await page.locator('#addSheet').count())===0, '');
  await page.screenshot({ path: __dirname+'/v177-shop.png' });
  await settings();
  await page.screenshot({ path: __dirname+'/v177-settings.png' });

  ok('no console errors anywhere in the run', errors.length===0, errors.slice(0,4).join(' | '));
  await page.screenshot({ path: out || (__dirname+'/v177.png') });
  await browser.close();
  let pass=0, fail=0;
  results.forEach(([n,c,x])=>{ if(c){pass++; console.log('PASS  '+n+(x?'   ['+x+']':''));} else {fail++; console.log('FAIL  '+n+(x?'   ['+x+']':''));} });
  console.log(`\n${pass}/${pass+fail} passed`);
})().catch(e=>{ console.log('HARNESS CRASH', e.message); process.exit(1); });
