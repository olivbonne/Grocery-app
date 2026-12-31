/* v2.12 — the household's batch of 2026-10-10, evening (screenshots of the Sandbox and Groceries lists):
   1. "the + in 99+ is too small and overlap with the 9" — they picked option A from samples, "with the 99 centred like it was before";
   2. bottom bar: "Shop" centred on the cart, the three labels on one line, Plan and Settings the cart's size;
   3. the cart "glued to the top banner … coming down from the top banner when 1st item is checked",
      rounded at the bottom, its tiles moving "only up/down";
   4. "small tile numbers 3x 200g is not placed the same as the big tile";
   5. header: no orange dot; the name in a tile with a bigger chevron in its colour; "N to buy" the name's
      size and colour; the store in the name's font and colour at the size of "Shop" on the bottom bar;
   6. the cart's Finish becomes one "Save to Regulars" button; a bigger triangle in the words' colour;
   7. (later the same evening) with icons shown: names at most two lines, every name's first line level,
      a one-line name leaving its second line empty, and the amount on a third line at the tile's bottom.

   WHAT THESE CHECKS HAVE TO PROVE: each of the above, measured in the page — glyph extents for the "+",
   rects for alignment and gaps, computed styles for sizes and colours.

   TEST-BUG NOTES CARRIED FORWARD: v2.00 the seed returns early once seeded; v2.07 the app reopens on the
   last page; v2.10 a fresh profile runs the v1.63 slot migration and reloads — seed ml_appmig163. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const seed = (items, extra) => `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(items)}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Sandbox",
    baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0, purch:{}, plan:{days:{},recipes:[],saved:[]} }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Sandbox"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  ${extra||''}
})()`;
const it=(id,n,c,q,w,ck)=>({id,name:n,cat:c,qty:q||1,weight:w||"",checked:!!ck,tags:[]});
const GRID4 = 'localStorage.setItem("ml_displays", JSON.stringify({shop:"large"})); localStorage.setItem("ml_largecols","4"); localStorage.setItem("ml_fill","full"); localStorage.setItem("ml_caton","0");';


const SMALL = n => `localStorage.setItem("ml_displays", JSON.stringify({shop:"small"})); localStorage.setItem("ml_smallcols","${n}"); localStorage.setItem("ml_caton","0"); localStorage.setItem("ml_store","home");`;
const LIST = [["Frozen raspberries","frozen",2],["Ginger beer no sugar","drinks"],["Beef cubes","meat",1,"800g"],["Beef topside steak","meat",3,"200g"],
  ["Lamb rump or flank","meat"],["Chicken breast","meat",3,"200g"],["Chicken drumsticks","meat",4,"1kg"],["Chicken thigh","meat",8,"500g"],["Avocados","vegetable"]];

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let ctx, page;
  const mk = async(items, extra)=>{ if(ctx) await ctx.close();
    ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(seed(items, extra));
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(1500); };
  const tap = async(sel)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(500); };
  const shot = async(tag)=>{ if(out) await page.screenshot({ path: out.replace(/\.png$/,'-'+tag+'.png') }); };

  try{
    /* ── 1. 99+ : the + clear of the 9s, all of it inside the basket ───── */
    await mk(Array.from({length:120},(_,i)=>it(String(i),"Item "+i,"fresh",1,"",true)));
    const n99 = await page.evaluate(()=>{ const t=document.querySelector('#cartNum'); if(!t) return null;
      const ex=[0,1,2].map(i=>t.getExtentOfChar(i)), bb=t.getBBox(), pl=t.querySelector('.cartplus');
      return { txt:t.textContent, nineR:ex[1].x+ex[1].width, plusL:ex[2].x, left:ex[0].x, right:bb.x+bb.width, plusX:pl&&pl.getAttribute('x'), size:getComputedStyle(t).fontSize, psize:pl&&getComputedStyle(pl).fontSize }; });
    ok('over 99 the "+" starts after the second 9 instead of over it (household, v2.12 item 1)',
       n99 && n99.txt==='99+' && n99.plusX===null && n99.plusL >= n99.nineR - 0.5, JSON.stringify(n99));
    const c99 = n99 && (n99.left + n99.nineR)/2;
    ok('…while the "99" itself is centred where every count sits (x 57.24), at full size, the + bigger (option A, centred)',
       n99 && Math.abs(c99-57.24) <= 1.1 /* v4.11: three tabs, so the bar's buttons sit on other fractions of a pixel */ && n99.size==='35px' && n99.psize==='26px', JSON.stringify({c99, size:n99&&n99.size, psize:n99&&n99.psize}));

    /* ── 2. the bottom bar ─────────────────────────────────────────────── */
    const nav = await page.evaluate(()=>{ const b=[...document.querySelectorAll('#bottomnav .navbtn')]; if(b.length!==3 /* SUPERSEDED by v3.96: Settings left the bar; v4.11: Recipes, Week, Shop */) return null;
      const svg=x=>x.querySelector('svg').getBoundingClientRect(), lab=x=>x.querySelector(':scope > span:last-child').getBoundingClientRect();
      const cs=svg(b[2]); return { h:b.map(x=>Math.round(svg(x).height)), w:b.map(x=>Math.round(svg(x).width)), labTop:b.map(x=>Math.round(lab(x).top*2)/2),
        basket: cs.left + (57.24-10)/80*cs.width, shop:(lab(b[2]).left+lab(b[2]).right)/2 }; });
    ok('Plan is drawn as tall as the cart (26px), and about as wide', nav && nav.h.every(h=>h===26) && nav.w.every(w=>w>=26&&w<=29), JSON.stringify(nav));
    ok('…so Plan and Shop sit on one line', nav && new Set(nav.labTop).size===1, JSON.stringify(nav&&nav.labTop));
    ok('"Shop" is centred under the cart\'s basket', nav && Math.abs(nav.basket-nav.shop) <= 0.75, JSON.stringify(nav));

    /* ── 3 + 6. the cart hangs from the header ─────────────────────────── */
    await mk(LIST.map((x,i)=>it(String(i),x[0],x[1],x[2],x[3],i<4)), SMALL(1));
    const cb = await page.evaluate(()=>{ const c=document.querySelector('#checkedbar'), tf=document.querySelector('#topfix'), z=document.querySelector('.zoomwrap');
      const cs=getComputedStyle(c), r=c.getBoundingClientRect(); return { pos:cs.position, gap:Math.round(r.top - tf.getBoundingClientRect().bottom),
        bl:cs.borderBottomLeftRadius, br:cs.borderBottomRightRadius, listTop:Math.round(z.getBoundingClientRect().top - tf.getBoundingClientRect().bottom), over:Math.round(document.querySelector('#bottomnav').getBoundingClientRect().top - r.bottom),
        btn:document.querySelector('#sweepBtn').textContent.trim(), tri:(()=>{ const t=c.querySelector('.cbtri'); return t ? { h:t.getBoundingClientRect().height, col:getComputedStyle(t).color } : null; })(),
        ink:getComputedStyle(c.querySelector('.chk-n')).color, arrows:/[▸▾]/.test(c.textContent) }; });
    /* SUPERSEDED by v3.93: the cart stands above the bottom bar, not under the header (the household, top bar A). Still protects: it is fixed, whole,
       and does not move when it opens or the list scrolls */
    ok('the cart is fixed just above the bottom bar', cb.pos==='fixed' && cb.over>=5 && cb.over<=24, JSON.stringify(cb));
    ok('…its bottom corners are rounded', parseFloat(cb.bl)>=12 && parseFloat(cb.br)>=12, JSON.stringify(cb));
    ok('…and the list starts right under the header', cb.listTop>=0 && cb.listTop<=2, JSON.stringify(cb));
    /* SUPERSEDED by v3.41: "Done" (the household), still one button that saves the cart to Regulars */
    ok('one button, "Done" (was Save to Regulars, before that Finish)', cb.btn==='Done', cb.btn);
    ok('the triangle is drawn, as tall as the "t" in "cart", in the same ink as the words', cb.tri && !cb.arrows && cb.tri.h>=7.5 /* it points up now (v3.93), so its width is its height */ && cb.tri.h<=10.5 && cb.tri.col===cb.ink, JSON.stringify(cb));
    await shot('cart-shut');
    await tap('#checkedHead');
    const cbo = await page.evaluate(()=>{ const s=document.querySelector('#checkedbar .checkedscroll'), cs=getComputedStyle(s);
      return { ox:cs.overflowX, ta:cs.touchAction, fits:s.scrollWidth<=s.clientWidth, btn:document.querySelector('#sweepBtn').textContent.trim(),
        gap:Math.round(document.querySelector('#bottomnav').getBoundingClientRect().top - document.querySelector('#checkedbar').getBoundingClientRect().bottom) }; });
    ok('open, the cart\'s tiles move up and down only', cbo.ox==='hidden' && cbo.ta==='pan-y' && cbo.fits, JSON.stringify(cbo));
    ok('…the button still says "Done", and the cart still stands where it was', cbo.btn==='Done' && Math.abs(cbo.gap-cb.over)<=1, JSON.stringify(cbo));
    await shot('cart-open');
    await page.evaluate(()=>window.scrollTo(0,400)); await page.waitForTimeout(300);
    const scrolled = await page.evaluate(()=>Math.round(document.querySelector('#bottomnav').getBoundingClientRect().top - document.querySelector('#checkedbar').getBoundingClientRect().bottom));
    ok('…and stays there when the list scrolls', Math.abs(scrolled-cb.over)<=1, String(scrolled));

    await mk(LIST.map((x,i)=>it(String(i),x[0],x[1],x[2],x[3])), SMALL(1));
    const before = await page.evaluate(()=>!!document.querySelector('#checkedbar'));
    await tap('#zoomer .pill[data-pill]');
    const drop = await page.evaluate(()=>{ const c=document.querySelector('#checkedbar'); return c && c.classList.contains('drop'); });
    ok('the cart comes in with a movement when the first item goes in', !before && drop, JSON.stringify({before,drop}));

    /* ── 4. the amount on small tiles sits where a big tile puts it ────── */
    const meta = async()=>page.evaluate(()=>[...document.querySelectorAll('#zoomer .pill[data-pill]')].filter(p=>p.querySelector('.pill-meta')).map(p=>{
      const r=p.getBoundingClientRect(), n=p.querySelector('.pname').getBoundingClientRect(), m=p.querySelector('.pill-meta').getBoundingClientRect(), pr=parseFloat(getComputedStyle(p).paddingRight);
      return { n:p.querySelector('.pname').textContent.trim(), sameLine: m.top < n.bottom - 2, right: Math.round(r.right - pr - m.right),
        corner: r.right - m.right >= 0 && r.right - m.right <= 9 && m.top - r.top >= 0 && m.top - r.top <= 9, above: m.bottom <= n.top + 1 }; }));
    await mk(LIST.map((x,i)=>it(String(i),x[0],x[1],x[2],x[3])), SMALL(1));
    const m1 = await meta();
    ok('small tiles, one column: the amount is on the name\'s line, at the right, as on a big tile', m1.length>=5 && m1.every(x=>x.sameLine && Math.abs(x.right)<=1), JSON.stringify(m1));
    await shot('small1');
    await mk(LIST.map((x,i)=>it(String(i),x[0],x[1],x[2],x[3])), SMALL(3));
    const m3 = await meta();
    /* SUPERSEDED by v2.58: small tiles are gone; a phone on small·3 now has Tile display·3, whose amount sits on its own line
       under the name, centred like every large tile. Still protects: the amount is shown, on its own line, inside the tile. */
    /* SUPERSEDED by v3.24: the one tile puts the amount in its top right corner, above the name. Still protects: the amount
       is shown, inside the tile, on a line of its own (not beside the name). */
    ok('small tiles, three columns: the amount is at the right too (its own line — no room beside the name)', m3.length>=5 && m3.every(x=>x.corner && x.above), JSON.stringify(m3));
    await shot('small3');

    /* ── 5. the header ─────────────────────────────────────────────────── */
    const hd = await page.evaluate(()=>{ const t=document.querySelector('#listSwitch'), c=document.querySelector('.topfix .hcount'), l=document.querySelector('.topfix .hshop'), G=document.querySelector('.topfix .hgrp'),
      ch=t.querySelector('.lschev svg'), shop=document.querySelectorAll('#bottomnav .navbtn')[1].querySelector(':scope > span:last-child');
      const g=(e,k)=>getComputedStyle(e)[k];
      return { dot:!!t.querySelector('.dot'), tileBg:g(G,'backgroundColor'), radius:g(G,'borderTopLeftRadius'), chevH:ch.getBoundingClientRect().height, chevCol:g(ch,'color'), chevOp:g(t.querySelector('.lschev'),'opacity'),
        tCol:g(t,'color'), tSize:g(t,'fontSize'), cSize:c&&g(c,'fontSize'), cCol:c&&g(c,'color'), lSize:l&&g(l,'fontSize'), lCol:l&&g(l,'color'), lFont:l&&g(l,'fontFamily').split(',')[0]+g(l,'fontWeight'), tFont:g(t,'fontFamily').split(',')[0]+g(t,'fontWeight'), shopSize:g(shop,'fontSize') }; });
    ok('the list name has no orange full stop', !hd.dot, JSON.stringify(hd));
    /* SUPERSEDED by v3.93: the name is plain in the row, with the count beside it; the tile is under the three buttons. Still protects: the buttons read as one control */
    ok('…the location, receipt and card buttons sit in one tile', !/rgba\(0, 0, 0, 0\)|transparent/.test(hd.tileBg) && parseFloat(hd.radius)>0, JSON.stringify(hd));
    ok('…the chevron is not small (11px once) and is the name\'s own colour', hd.chevH>=14 && hd.chevCol===hd.tCol, JSON.stringify(hd));
    ok('the count is the name\'s colour, and not much smaller', parseFloat(hd.cSize)>=parseFloat(hd.tSize)-6 && hd.cCol===hd.tCol, JSON.stringify(hd));
    ok('the shop\'s name, under the list\'s, is at least the size of "Shop" on the bottom bar', !hd.lSize || parseFloat(hd.lSize)>=parseFloat(hd.shopSize), JSON.stringify(hd));

    /* ── 7. tiles with the icon on top: names start level, amounts on one bottom line ── */
    const TALL = [["Chicken","meat",8,"500g"],["Cooked chicken breast","meat",2,"400g"],["Scallop","meat"],["Dates","fruit"],["Coriander leaf","herbs",1,"1 cup"],
      ["Egg large","fresh",11],["Sprig of herb","herbs"],["All-purpose flour","pantry",1,"4.5 tbsp"],["Pizza dough","pantry",1,"455 g"],["Sweet soya sauce","asian",2],
      ["White wine","alcohol"],["Kosher salt","pantry",7]].map((x,i)=>it(String(i),x[0],x[1],x[2],x[3]));
    for(const [cols,size] of [[4,'l'],[3,'xl'],[4,'s']]){
      await mk(TALL, `localStorage.setItem("ml_displays", JSON.stringify({shop:"large"})); localStorage.setItem("ml_largecols","${cols}"); localStorage.setItem("ml_caton","0"); localStorage.setItem("ml_icosize","${size}");`);
      /* SUPERSEDED by v2.66: the household asked for another app's tiles — the icon, the name and the lines under it are ONE
         centred block, so more lines lift the icon (the old three fixed bands kept every name level and every amount on the
         bottom line). Still protected: a tidy, measured layout — every tile's block is centred in it, and the icon is the same
         size in every tile. */
      const blocks = await page.evaluate(()=>[...document.querySelectorAll('#zoomer .pill[data-pill]')].map(p=>{ const r=p.getBoundingClientRect();
        const kids=[...p.children].filter(k=>getComputedStyle(k).position!=='absolute' && k.getBoundingClientRect().height>0);
        const top=Math.min(...kids.map(k=>k.getBoundingClientRect().top)), bot=Math.max(...kids.map(k=>k.getBoundingClientRect().bottom));
        const ic=p.querySelector('.pemoji'); const ib=ic?ic.getBoundingClientRect():{width:0,height:0};
        return { name:p.querySelector('.pname').textContent.trim(), gapT:Math.round(top-r.top), gapB:Math.round(r.bottom-bot), icon:Math.round(ib.width)+'x'+Math.round(ib.height),
          band:parseFloat(p.style.getPropertyValue('--t-band'))||0, icH:ib.height }; }));
      /* SUPERSEDED by v3.24: Icon size is gone and the one tile moves its group below the corner band when the amount or the
         marks would reach the icon (docs/tile-spec.md, rule 6), and shrinks the icon when the text needs the room (rule 3).
         Still protects: a measured layout — a tile with no band is one centred block; a tile with a band starts below it and ends
         inside the tile; no icon is larger than the layout's largest (44 / 32px), and the largest is reached. */
      const icMax = cols===3 ? 44 : 32;
      ok(`icon on top (${cols} columns, icon ${size.toUpperCase()}): each tile's icon, name and lines are one centred block`, blocks.length>=8 && blocks.every(b=>b.band ? (b.gapT>=b.band-1 && b.gapB>=0) : Math.abs(b.gapT-b.gapB)<=3), JSON.stringify(blocks.map(b=>[b.name,b.gapT,b.gapB,b.band])));
      ok(`…and the icon is the same size in every tile`, blocks.every(b=>b.icH<=icMax+0.5) && blocks.some(b=>Math.abs(b.icH-icMax)<=0.5), JSON.stringify([...new Set(blocks.map(b=>b.icon))]));
      await shot('icons'+cols+size);
    }
  } catch(e){ ok('suite ran to the end', false, e.message.slice(0,300)); }
  ok('no console errors anywhere in the run', errors.length===0, JSON.stringify(errors.slice(0,5)));
  await browser.close();
  results.forEach(([n,p,x])=>console.log(`${p?'PASS':'FAIL'}  ${n}${x?'   '+x:''}`));
  console.log(`\n${results.filter(r=>r[1]).length}/${results.length} passed`);
  process.exit(results.every(r=>r[1])?0:1);
})();
