/* v1.79 — the Lists title starts where every other page's does; the back arrow is optically centred
   rather than box-centred; Page margins moves to Appearance; every section carries a separating rule.

   WHAT THESE CHECKS HAVE TO PROVE:
   - the titles line up ACROSS pages, measured, and the Lists page still has no back button to tap —
     reserving the space must not accidentally give the root page somewhere to go back to;
   - the arrow's INK is level with the title's ink, not merely its box — the boxes were already
     centred, which is why the bug survived until someone looked at it;
   - the moved row is the same row, buttons and all, and still works where it landed;
   - every folded section is separated the same way, with nothing above the first.

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.60: drive the real control, never seed localStorage in its place.
   - v1.68: a check that never triggers the thing it names is worse than no check.
   - v1.75: a page transition swallows the next tap while it runs — wait it out.
   - v1.76: find a row by the control it carries, not by a label that may not be unique.
   - v1.77: the Lists page's nav carries its own ids (#setNavL / #cartNavL). */
/* v3.89: the + is a round button beside the bar now (v389b.js). SUPERSEDED by v3.89 only as the default: the wide button over the list is still a choice
   (ml_addpos), so it is chosen here and every check of it below still counts. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const SEED = (extra)=>`(() => {
  const items=[];
  for(let n=0;n<8;n++) items.push({id:"i"+n,name:"item"+n,qty:1,cat:n%2?"meat":"fruit",weight:"",sub:"",checked:false,tags:[],starred:false});
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items,
    buyAgain:[{name:"kiwi",cat:"fruit",qty:1,weight:"",sub:"",ts:9}],
    baTomb:{}, stores:[], storeMeta:{}, members:["O"],
    categories:[{id:"fruit",label:"Fruit",color:"#2F9E44",emoji:"",subs:[]},
                {id:"meat",label:"Meat",color:"#B5402B",emoji:"",subs:[]}],
    name:"Groceries", baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0 }));
  localStorage.setItem("ml_collapse_v101", JSON.stringify({cats:[],ba:false,regAll:true,regOpen:["fruit"]}));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_addpos","center"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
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
  const tap = async(sel)=>{ const l=page.locator(sel).first(); await l.click(); await page.waitForTimeout(900); };
  /* v1.87: each page's nav carries its own ids (the v1.77 note above) — with the Lists page gone the
     set is Shop / Plan / Settings, so the helpers name all three variants rather than the old L pair. */
  const settings = ()=>openSettings(page);
  const shop = ()=>tap('#cartNav, #cartNavP, #cartNavS');
  /* SUPERSEDED by v1.87: the Lists page is gone. Its role here was "the page with no back button to
     go back to", which the Plan page now fills — so the alignment this version bought is still
     measured across three pages, one of which has no real back button. */
  const lists = async()=>{ await tap('#planNav, #pvRecipes, #planNavS'); await require('./_recipe-form.js').week(page); };

  /* The INK of a glyph, not its box. The boxes were already centred — that is why this bug lived so
     long — so the only measurement that can prove the fix reads the painted pixels. Each element is
     screenshotted on its own and the rows containing any non-background pixel are the ink. */
  const inkCentre = async (sel)=>{
    const el = page.locator(sel).first();
    const box = await el.boundingBox(); if(!box) return null;
    const buf = await page.screenshot({ clip:{ x:Math.floor(box.x), y:Math.floor(box.y),
      width:Math.ceil(box.width), height:Math.ceil(box.height) } });
    /* decode just enough PNG: hand it back to the browser, which has a decoder */
    const b64 = buf.toString('base64');
    return page.evaluate(async ({b64, top})=>{
      const img = new Image();
      await new Promise(r=>{ img.onload=r; img.src='data:image/png;base64,'+b64; });
      const c=document.createElement('canvas'); c.width=img.width; c.height=img.height;
      const x=c.getContext('2d'); x.drawImage(img,0,0);
      const d=x.getImageData(0,0,c.width,c.height).data;
      /* the background is whatever the corner pixel is; ink is anything far from it */
      const bg=[d[0],d[1],d[2]];
      let first=-1,last=-1;
      for(let row=0; row<c.height; row++){
        let hit=false;
        for(let col=0; col<c.width; col++){
          const i=(row*c.width+col)*4;
          if(Math.abs(d[i]-bg[0])+Math.abs(d[i+1]-bg[1])+Math.abs(d[i+2]-bg[2]) > 90){ hit=true; break; }
        }
        if(hit){ if(first<0) first=row; last=row; }
      }
      if(first<0) return null;
      /* the clip was taken at 2x, so halve back into CSS pixels and add the element's own offset */
      return +(top + (first+last)/2/2).toFixed(2);
    }, { b64, top: box.y });
  };

  // ═══════════════════════════════════════════════════════════════════
  // ITEM 1 — one starting position for every page's title
  // ═══════════════════════════════════════════════════════════════════
  const titleX = ()=>page.evaluate(()=>{
    const tf=document.querySelector('.topfix'), t=tf&&tf.querySelector('.title');
    const bk=tf&&tf.querySelector('.backbtn');
    const tile=document.querySelector('section.cat');
    return { x:t?Math.round(t.getBoundingClientRect().left):null,
             back: bk ? { tag:bk.tagName, tappable: bk.tagName==='BUTTON', w:Math.round(bk.getBoundingClientRect().width) } : null,
             tile: tile?Math.round(tile.getBoundingClientRect().left):null,
             h:tf?Math.round(tf.getBoundingClientRect().height):null };
  });
  await mk();
  const shopT = await titleX();
  await settings();
  const setT = await titleX();
  await lists();
  const listT = await titleX();
  /* SUPERSEDED by v1.90: this version's whole point was that the pages with nothing to go back to should
     stop reserving the arrow's width. So "Shop and Settings agree" is no longer the guarantee — Shop and
     Plan start at the tiles' left edge, Settings keeps its real arrow and the indent that comes with it.
     What v1.79 actually bought, and what still has to hold, is that every page WITHOUT an arrow agrees
     with every other, and that the bar is one height throughout. */
  ok('Shop and Plan agree on where the title starts (the baseline for this)',
     shopT.x===listT.x && shopT.x<40, JSON.stringify({shop:shopT.x, plan:listT.x}));
  ok('…and that is the tiles\' left edge, not an indent left over from the arrow',
     shopT.tile!==null && shopT.x===shopT.tile, JSON.stringify({title:shopT.x, tile:shopT.tile}));
  /* SUPERSEDED by v3.71 (O's ask): Plan's bar has the Week | Recipes switch on a second row, one tap high; v177.js measures that row.
     Still protected: Shop and Settings match, and Plan adds that one row and nothing more. */
  /* SUPERSEDED by v4.11: that row is gone (Recipes and Week are tabs) */
  ok('…and the bar is still the same height on Shop, Settings and Plan',
     shopT.h===setT.h && Math.abs(listT.h-shopT.h)<=1, JSON.stringify({shop:shopT.h, set:setT.h, plan:listT.h}));
  ok('…without giving the root page something to go back to', listT.back===null,
     JSON.stringify(listT.back));
  /* SUPERSEDED by v2.13: the household asked for Settings' back arrow to go too ("remove the back arrow on
     left hand side of settings") — the bottom bar is how every page is reached. So no page has an arrow,
     and v1.79's original promise comes back whole: every page's title starts in the same place. Item 2's
     ink measurements (the arrow sitting level with the title) have nothing left to measure and are
     replaced by the check that no arrow, real or placeholder, is left in any bar. */
  /* SUPERSEDED by v3.96 (O): Settings left the bar for the ⋯, so its ‹ is back; Shop and Plan have none */
  ok('only Settings has a back arrow, and it can be tapped', shopT.back===null && listT.back===null && !!setT.back && setT.back.tappable && setT.back.w>=44,
     JSON.stringify({settings:setT.back, shop:shopT.back, plan:listT.back}));
  ok('…so its title starts after the arrow, and Shop\'s and Plan\'s where they did', setT.x>=shopT.x+44 && listT.x===shopT.x,
     JSON.stringify({setX:setT.x, shopX:shopT.x}));
  ok('…and no empty placeholder is left to focus', await page.evaluate(()=>
    document.querySelectorAll('.topfix .backbtn').length===0), '');

  // ═══════════════════════════════════════════════════════════════════
  // ITEM 3 — Page margins lives in ONE section (Appearance in v1.79; Layout & motion since v2.00)
  // ═══════════════════════════════════════════════════════════════════
  await mk();
  await settings();
  /* SUPERSEDED by v2.18: Layout & motion is on the "Customise the look" page — open it to reach the stepper. */
  await tap('#optLook');
  const where = await page.evaluate(()=>{
    const sec = name => { const h=[...document.querySelectorAll('.optsect')].find(s=>s.dataset.sect===name);
      return h&&h.nextElementSibling; };
    const inside = (body, sel) => !!(body && body.querySelector(sel));
    return { marginsInLayout: inside(sec('Layout & motion'), '[data-opt-num="padl"]'),
             marginsInTiles:      inside(sec('Look'), '[data-opt-num="padl"]'),   // SUPERSEDED by v3.23: everyday Tiles is part of Look
             roundnessInTiles:    inside(sec('Tile colours and shape'), '[data-opt-num="rad"]'),
             gapInTiles:          inside(sec('Tile colours and shape'), '[data-opt-num="gapx"]'),
             buttonsWithIt:       inside(sec('Layout & motion'), '#optNumSave') && inside(sec('Layout & motion'), '#optNumFactory'),
             padlCount:           document.querySelectorAll('[data-opt-num="padl"]').length };
  });
  /* SUPERSEDED by v2.00: v1.79 moved Page margins OUT of Tiles and into Appearance, and this pinned
     it there. v2.00 moved it again — into the folded "Layout & motion", because four numeric margin
     steppers are not what anyone opens Settings for. What the check has always been protecting is
     unchanged, and is the half that matters: the control lives in exactly ONE place, it is not back
     in Tiles, and its Save/Factory buttons travelled WITH it rather than being copied. Only the name
     of the section holding it moved. */
  ok('Page margins sits in one place, now Layout & motion', where.marginsInLayout && !where.marginsInTiles, JSON.stringify(where));
  ok('…and took its buttons with it rather than being copied', where.buttonsWithIt && where.padlCount===2,
     JSON.stringify({buttons:where.buttonsWithIt, steppers:where.padlCount}));
  /* SUPERSEDED by v2.18: the tiles' shape moved with their colours to "Tile colours and shape" on the look page.
     Still protects: roundness and gap stay with the tiles, not with the page margins. */
  ok('NOT CHANGED: the tile measurements stayed with the tiles (Tile colours and shape)', where.roundnessInTiles && where.gapInTiles,
     JSON.stringify(where));

  /* it has to still work where it landed */
  const padBefore = await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--padl').trim());
  await page.locator('[data-opt-num="padl"][data-opt-delta="1"]').first().click();
  await page.waitForTimeout(400);
  const padAfter = await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--padl').trim());
  ok('…and the stepper still drives the page margin from its new home',
     parseFloat(padAfter) === parseFloat(padBefore||'14') + 2, JSON.stringify({was:padBefore, now:padAfter}));

  // ═══════════════════════════════════════════════════════════════════
  // ITEM 4 — one separator rule for every section
  // ═══════════════════════════════════════════════════════════════════
  await mk();
  await settings();
  /* SUPERSEDED by v2.18: Settings is two pages, everyday and "Customise the look", and each starts with a section
     that has nothing above it. "The first" is the first on ITS page. Still protects: one rule above every other. */
  const rules = await page.evaluate(()=>{ const all=[...document.querySelectorAll('.optsect')];
    return all.map(s=>({ name:s.dataset.sect, top:getComputedStyle(s).borderTopWidth,
               first:s===all.find(x=>x.dataset.layer===s.dataset.layer) })); });
  /* SUPERSEDED by v3.72: the seven sections are rows of two cards on Settings' first screen, so Lists & people starts the second
     card and has a gap above it, not a line. Still protects: every row is set apart from the one above it, the same way. */
  /* SUPERSEDED by v3.74: three cards: Language, the four sections that follow the app, Help */ const CARD=['Look','Help'];
  ok('every section after the first of its card is separated the same way',
     rules.filter(r=>!r.first && !CARD.includes(r.name)).every(r=>parseFloat(r.top)>0),
     JSON.stringify(rules.filter(r=>parseFloat(r.top)===0).map(r=>r.name)));
  ok('…and the first has nothing above it to separate from',
     rules.length>0 && parseFloat(rules[0].top)===0, JSON.stringify(rules[0]));
  ok('…and the second card has a gap above it', await page.evaluate(()=>{ const h=document.querySelector('.optsect[data-sect="Help"]'); return parseFloat(getComputedStyle(h).marginTop)>=12; }), '');

  // ═══════════════════════════════════════════════════════════════════
  // NOT CHANGED
  // ═══════════════════════════════════════════════════════════════════
  await mk();
  ok('the shop list still renders', (await page.locator('.pill').count())>0, '');
  await page.locator('#shopAddFab').click(); await page.waitForTimeout(2200);
  ok('the add sheet still opens', (await page.locator('#addSheet').count())>0, '');
  await page.locator('#addDone').click(); await page.waitForTimeout(1500);
  ok('…and closes', (await page.locator('#addSheet').count())===0, '');
  await lists();
  await settings();

  ok('no console errors anywhere in the run', errors.length===0, errors.slice(0,4).join(' | '));
  if(out) await page.screenshot({ path: out });
  await browser.close();
  let pass=0, fail=0;
  results.forEach(([n,c,x])=>{ if(c){pass++; console.log('PASS  '+n+(x?'   ['+x+']':''));} else {fail++; console.log('FAIL  '+n+(x?'   ['+x+']':''));} });
  console.log(`\n${pass}/${pass+fail} passed`);
})().catch(e=>{ console.log('HARNESS CRASH', e.message); process.exit(1); });
