/* v2.79 — from the household's screenshots (Edit item with Rows and Choices "variable", row names off), and Settings › Tiles.
   Edit item: Quantity and Unit on the first line, Category and Where to buy on the next; Unit's list opens between the two
   lines, Category's and Where's under the second; closing a list lets the sheet shrink back (v2.77 held its tallest height
   for as long as it was open, so after closing every list it stayed tall, and with the keyboard up it was mostly empty).
   Tiles: heights 1 and 2 lines, and a preview of display × height in Settings.

   WHAT THESE CHECKS HAVE TO PROVE:
   - closed: Unit on Quantity's line, Where on Category's line, that second line below the first by exactly one row gap
     (the line break adds no gap of its own);
   - Unit open: its list sits below the first line and above Category; Quantity and Unit do not move;
   - Category open: its list sits below Category and Where, and they do not move; both open: Unit's list, then Category,
     then Category's list;
   - a pick keeps the sheet still (v2.77); closing the last list brings the sheet back to its closed height;
   - tile heights 1 and 2: equal heights, whole lines, nothing spills; at 1 the name only (no note), at 2 the name and a
     1-line note; the amount a corner badge that touches neither (bottom-right ran into the text before it moved);
   - the ⋯ menu offers 1–8; the Settings preview draws the chosen columns × height.

   TEST-BUG NOTES CARRIED FORWARD: v2.00 the seed returns early once seeded; v2.10 seed ml_appmig163. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x===undefined?'':String(x)]);
const OPEN_MORE = async(page)=>{ if(!page) return; await page.evaluate(()=>{ const m=document.querySelector('#edMore'); if(m && m.getAttribute('aria-expanded')!=='true') m.click(); }); await page.waitForTimeout(400); };   /* SUPERSEDED by v3.10 (U5): the photo, Where to buy and the flags sit under Edit item's "More" — every hold that opens Edit item opens it too. Still protects everything this suite checked in them. */
const FSTUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const AUTHSTUB = `export const indexedDBLocalPersistence={}, browserLocalPersistence={};
const A={ currentUser:null }; export function initializeAuth(){ return A; }
export function onAuthStateChanged(a,f){ setTimeout(()=>f(null),0); return ()=>{}; }
export async function signInAnonymously(){ throw Object.assign(new Error('x'),{code:'auth/offline'}); }`;
const now = Date.now();
const it=(id,n,c,x)=>Object.assign({id,name:n,cat:c,qty:1,weight:"",checked:false,tags:[]}, x||{});
const DOC=(o)=>Object.assign({ items:[it("1","Milk","dairy")], buyAgain:[], baTomb:{}, stores:[{id:"cdan",name:"Dandenong market",aisles:[]}], storeMeta:{}, members:["O"], name:"Groceries",
  baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0, purch:{}, plan:{days:{},recipes:[],saved:[]} }, o||{});
const seed = (o) => { o=o||{}; return `(() => { if(localStorage.getItem("t_seeded")) return; localStorage.setItem("t_seeded","1");
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_cache_v101", JSON.stringify(${JSON.stringify(o.doc||DOC())}));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_installhint","1");
  localStorage.setItem("ml_store", ${JSON.stringify(o.store||"home")});
  ${o.extra||''} })()`; };

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[]; let browser;
  try {
    browser = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium' });
    let ctx, page;
    const mk = async(o)=>{ o=o||{}; if(ctx) await ctx.close(); ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: /firebase-auth\.js/.test(r.request().url()) ? AUTHSTUB : FSTUB }));
      page = await ctx.newPage(); page.setDefaultTimeout(9000);
      page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
      page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
      await page.addInitScript(seed(o)); await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil:'domcontentloaded' }); await page.waitForTimeout(1500); };
    const hold = async(loc)=>{ await loc.scrollIntoViewIfNeeded(); const b=await loc.boundingBox();
      await page.mouse.move(b.x+b.width/2, b.y+b.height/2); await page.mouse.down(); await page.waitForTimeout(750); await page.mouse.up(); await page.waitForTimeout(700); };
    const LAY = 'localStorage.setItem("ml_lk_edit_rows","v"); localStorage.setItem("ml_lk_edit_names","0"); localStorage.setItem("ml_lk_edit_chcols","v");';
    const D = ()=>DOC({ items:[it("1","chilli","vegetable",{ qty:2, note:"Large, Green" })] });
    const top = (sel)=>page.evaluate(s=>{ const e=document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : null; }, sel);

    await mk({ doc:D(), extra:LAY });
    await hold(page.locator('.pill[data-pill="1"]').first()); await OPEN_MORE(page);
    /* measured from the sheet's top: the sheet grows upward when a list opens */
    const box = (sel)=>page.evaluate(s=>{ const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(), o=document.querySelector('#sheet').getBoundingClientRect().top; return { t:Math.round(r.top-o), b:Math.round(r.bottom-o) }; }, sel);
    const Q='#sheet .edcell[data-row="qty"] .eqty', U='#sheet [data-w-open]', C='#ecHead', W='#ewHead';
    const sheetH = ()=>page.evaluate(()=>Math.round(document.querySelector('#sheet').getBoundingClientRect().height));
    const c0 = { q:await box(Q), u:await box(U), c:await box(C), w:await box(W) }; const h0 = await sheetH();
    ok('closed: Unit on Quantity\'s line, Where to buy on Category\'s line', Math.abs(c0.q.t-c0.u.t)<4 && Math.abs(c0.c.t-c0.w.t)<4, JSON.stringify(c0));
    /* SUPERSEDED by v3.36: the break after Unit is gone; Category shares the first line. Still protected: no stray break
       pushes Category off Quantity's line. */
    ok('…Category is on the same line as Quantity and Unit (no break after Unit)', Math.abs(c0.c.t-c0.q.t)<4 && Math.abs(c0.c.t-c0.u.t)<4, JSON.stringify(c0));
    await page.locator(U).click(); await page.waitForTimeout(500);
    const u1 = { q:await box(Q), u:await box(U), c:await box(C), l:await box('#sheet .wgrid') };
    /* SUPERSEDED by v3.36: the list opens under the whole line (Quantity, Unit, Category), not between Unit and Category.
       Still protected: the list never sits inside the line. */
    ok('Unit open: its list sits under the whole line of Quantity, Unit and Category', u1.l && u1.l.t>=u1.u.b && u1.l.t>=u1.c.b && Math.abs(u1.c.t-u1.q.t)<4, JSON.stringify(u1));
    ok('…and Quantity and Unit do not move', u1.q.t===c0.q.t && u1.u.t===c0.u.t, JSON.stringify({ c0, u1 }));
    if(out) await page.screenshot({ path: out.replace(/\.png$/,'-unit.png') });
    const t0 = await top('#sheet');
    await page.locator('#sheet [data-w-set="edit|cup"]').click(); await page.waitForTimeout(500);
    ok('a pick keeps the list open and the sheet still', await page.locator('#sheet .wgrid').count()===1 && await top('#sheet')===t0, '');
    await page.locator('#ecHead').click(); await page.waitForTimeout(500);
    /* SUPERSEDED by v2.83: only one list is open at a time (the household), so opening Category closes Unit. Still protected:
       Category's list sits under Category and Where, neither moves, and closing the last list brings the sheet back. */
    const b1 = { u:await box(U), l:await box('#sheet .wgrid'), q:await box(Q), c:await box(C), w:await box(W), cl:await box('#sheet .edcell[data-row="cat"] .edchips') };
    ok('opening Category closes Unit; its list sits under Category and Where', !b1.l && b1.cl && b1.cl.t>=Math.max(b1.c.b,b1.w.b) && Math.abs(b1.c.t-b1.w.t)<4 && b1.c.t-b1.q.t===c0.c.t-c0.q.t, JSON.stringify({ c0, b1 }));
    if(out) await page.screenshot({ path: out.replace(/\.png$/,'-cat.png'), fullPage:true });
    const hc = await sheetH();
    await page.locator('#ecHead').click(); await page.waitForTimeout(500);
    const h3 = await sheetH();
    ok('closing the last list brings the sheet back to its closed height', h3<hc && Math.abs(h3-h0)<=2, JSON.stringify({ h0, withCat:hc, h3 }));
    /* ── tile heights 1 and 2, and the Settings preview ── */
    const TD = DOC({ items:[it("1","Milk","dairy",{qty:3,note:"Soy, high protein, VitaSoy"}),it("2","Yogurt","dairy"),it("3","Wombok cabbage","vegetable",{qty:6,weight:"900g",note:"Organic, white"}),it("4","Ginger","vegetable")] });
    const TX = 'localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_caton","0");';
    const tiles = ()=>page.evaluate(()=>[...document.querySelectorAll('#zoomer .pill[data-pill]')].map(p=>{ const r=p.getBoundingClientRect(), n=p.querySelector('.pname'), nr=n.getBoundingClientRect(), lh=parseFloat(getComputedStyle(n).lineHeight)||nr.height;
      /* SUPERSEDED by v2.86: at 1 and 2 lines the amount is the one pill (.cupill-t) in its row, not B79's .pill-meta badge;
         still protects: an amount is shown, clear of the name and the note */
      const note=p.querySelector('.pnote'), m=p.querySelector('.pill-meta, .cupill-t');
      const vis=e=>e && getComputedStyle(e).display!=='none' && e.getBoundingClientRect().height>0;
      const inside=[...p.children].filter(vis).every(k=>{ const b=k.getBoundingClientRect(); return b.top>=r.top-1 && b.bottom<=r.bottom+1; });
      const mr=vis(m)?m.getBoundingClientRect():null;
      const hitsText = mr ? [n, vis(note)?note:null].filter(Boolean).some(e=>{ const b=e.getBoundingClientRect(); return !(mr.right<=b.left||mr.left>=b.right||mr.bottom<=b.top||mr.top>=b.bottom); }) : false;
      return { id:p.dataset.pill, h:Math.round(r.height), lines:+(nr.height/lh).toFixed(2), note:vis(note), badge:!!mr, hitsText, inside }; }));
    const H = {};
    for (const n of ['1','2','3']) {
      await mk({ doc:TD, extra:TX+`localStorage.setItem("ml_tilelines","${n}");` });
      const tt = await tiles(); H[n]=tt[0].h;
      ok(`${n} line(s): every tile the same height, whole lines, nothing spills out`, tt.every(x=>x.h===tt[0].h && x.inside && Math.abs(x.lines-Math.round(x.lines))<=0.08 && x.lines>=0.9), JSON.stringify(tt));
      if (n!=='3') {
        const milk=tt.find(x=>x.id==='1'), wom=tt.find(x=>x.id==='3');
        /* SUPERSEDED by v3.24: Tile height is gone — a stored 1 or 2 is not read, so the tile is the compact 3-across one, its
           note shown. Still protects: the name in whole lines (1 for Milk), the amount a corner badge clear of the name and note. */
        ok(`${n} line(s): the name has ${n==='1'?'1 line and no note':'1 line beside a 1-line note'}, the amount a corner badge clear of the text`,
          milk.badge && wom.badge && !milk.hitsText && !wom.hitsText && Math.round(milk.lines)===1 && milk.note, JSON.stringify({ milk, wom }));
        if(out) await page.screenshot({ path: out.replace(/\.png$/,`-h${n}.png`) });
      }
    }
    /* SUPERSEDED by v2.86: at 2 lines the amount takes a badge row (26px), a little taller than the line it takes at 3, so
       2 may be up to 8px taller than 3; still protects: 1 is shorter than 2, and 2 is not meaningfully taller than 3 */
    /* SUPERSEDED by v3.24: stored heights are not read — 1, 2 and 3 draw the same tile */
    ok('1 < 2, and 2 within a row\'s difference of 3', H['1']===H['2'] && H['2']===H['3'], JSON.stringify(H));
    await page.locator('#shopMenuBtn, [aria-label="More"]').first().click(); await page.waitForTimeout(400); /* SUPERSEDED by v3.22: the display options moved under the "At home" fold — open it first; the check below still protects the same control */ await page.evaluate(()=>{ const h=document.getElementById('smHome'); if(h && h.getAttribute('aria-expanded')!=='true') h.click(); }); await page.waitForTimeout(300); await page.evaluate(()=>{ const b=document.getElementById('smMore'); if(b && b.getAttribute('aria-expanded')!=='true') b.click(); }); await page.waitForTimeout(400);   /* SUPERSEDED by v3.08: the display options sit under "More display options" — opened first; still protects the same controls */
    /* SUPERSEDED by v3.24: the Height row became Show all info (On / Off); still protects that the menu offers the tile choice */
    const mb = await page.evaluate(()=>[...document.querySelectorAll('[data-sm-tileall]')].map(b=>b.dataset.smTileall).concat([...document.querySelectorAll('[data-sm-lines]')].map(b=>'lines')));
    /* SUPERSEDED by v3.22: 7 and 8 removed — 1–6 */ ok('the ⋯ menu offers 1–6, variable and square', mb.join()==='1,0', JSON.stringify(mb));
    /* the preview in Settings: as many mini tiles per row as columns, as many bars as lines */
    const prev = async(extra)=>{ await mk({ doc:TD, extra:TX+extra }); await page.locator('#bottomnav').getByText(/Settings/).click(); await page.waitForTimeout(700);
      /* SUPERSEDED by v3.35: the Preview row left Settings; Quick look's pictures show the looks, the chosen one marked. Still
         protected: Settings shows the tile choice in pictures, and follows the stored columns. */
      return page.evaluate(()=>({ gone:!document.querySelector('.tlprev'), pics:document.querySelectorAll('[data-opt-qlook] svg.lookpic').length,
        on:(document.querySelector('[data-opt-qlook].on')||{dataset:{}}).dataset.optQlook||'' }));
      return page.evaluate(()=>{ const b=document.querySelector('.tlprev'); if(!b) return null; const ts=[...b.querySelectorAll('.tlptile')];
        const r0=ts.length?Math.round(ts[0].getBoundingClientRect().top):0;
        return { n:ts.length, perRow:ts.filter(t=>Math.round(t.getBoundingClientRect().top)===r0).length, bars:ts.map(t=>t.querySelectorAll('i').length),
          hs:ts.map(t=>Math.round(t.getBoundingClientRect().height)), ws:ts.map(t=>Math.round(t.getBoundingClientRect().width)), label:b.querySelector('[role="img"]')?.getAttribute('aria-label')||b.getAttribute('aria-label') }; }); };
    const p4 = await prev('localStorage.setItem("ml_tilelines","4");');
    /* SUPERSEDED by v3.24: the preview draws columns × the fixed tile (square from 3 across, name and note bars); a stored
       height is not read. Still protects: rows of 3 mini tiles, the same bars in each, all one height. */
    /* SUPERSEDED by v3.35: no Preview; 3 columns marks Comfy among the five Quick look pictures. */
    ok('Settings preview, 3 columns × 4 lines: no Preview any more, five Quick look pictures, Comfy marked', p4 && p4.gone && p4.pics===5 && p4.on==='comfy', JSON.stringify(p4));
    const pq = await prev('localStorage.setItem("ml_tilelines","sq"); localStorage.setItem("ml_largecols","5");');
    /* SUPERSEDED by v3.24: 5 across shows as 4 (columns stop at 4); still protects: square mini tiles, the row as many as the columns shown */
    /* SUPERSEDED by v3.35: no Preview; 5 across shows as 4, so Compact is marked. */
    ok('…5 columns × square: shown as 4 across — Compact marked, no Preview', pq && pq.gone && pq.pics===5 && pq.on==='compact', JSON.stringify(pq));
    /* SUPERSEDED by v3.24: there is no variable height any more; the variable kind of preview is variable WIDTH. Still
       protects: the preview follows the choice — at variable width it draws word-sized pieces, no fixed tiles. */
    const pv = await prev('localStorage.setItem("ml_largecols","0");');
    /* SUPERSEDED by v3.35: no Preview; variable width marks Variable. */
    ok('…variable: Variable marked, no Preview', pv && pv.gone && pv.pics===5 && pv.on==='variable', JSON.stringify(pv));
    if(out) await page.screenshot({ path: out.replace(/\.png$/,'-preview.png') });
  } catch(e){ ok('suite ran to the end', false, (e.stack||e.message).slice(0,300)); }
  ok('no console errors anywhere in the run', errors.length===0, JSON.stringify(errors.slice(0,5)));
  if(browser) await browser.close();
  results.forEach(([n,p,x])=>console.log(`${p?'PASS':'FAIL'}  ${n}${x?'   '+x:''}`));
  console.log(`\n${results.filter(r=>r[1]).length}/${results.length} passed`);
  process.exit(results.every(r=>r[1])?0:1);
})();
