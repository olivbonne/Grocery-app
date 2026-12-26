/* v3.80 — O, on a call: "when I press something, put an orange line around it, but there's also like a black ... line below. It's not
   necessary." While a field of a recipe being edited is tapped, the outline is the only mark: no line under it inside the outline; at rest each
   field keeps its grey line; in the black and white themes the outline still says which one it is.
   "When I edit the method, it's editing the text, but it's removing the number": every step keeps its number while it is edited, beside its first
   line, where it is when reading; it follows when a step is added or removed, and nothing of a step's text is lost or added on the way to the save.
   (An iPhone did not draw the list's own number beside a field; Chrome does, so what is checked is a number the page writes itself.)
   "Each step should be able to be moved. And if you move it, you need to renumber": hold a step's number, then drag; a quick swipe there still
   scrolls; the page follows a drag to its edge; a tap on the number gives Move up and Move down; Cancel keeps the old order, Save the new one.
   "Keep the original, even though we have a new thing, just like go back to original": from the first change on, whatever is changed later; only
   on a recipe that differs from it; it fills the fields and saves nothing; it is in the recipe, so it syncs and is in the backups, and is small.
   "When I press edit, the size of the quantity just change ... the font is changed as well": names, amounts and steps are the same size, weight, colour and place
   in both, so nothing in the list moves when Edit is pressed, nor on the way out.
   And, seen in O's picture: a long amount ("390-420ml") is not cut off, as saved and as typed, and the names keep most of the row. */
const path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const REC = { id:"r1", name:"Beef stew", emoji:"", servings:4, course:"main", src:"", ing:[{ name:"beef chuck", cat:"meat", qty:1, weight:"900 g" }, { name:"onion", cat:"produce", qty:2, weight:"" }, { name:"extra virgin olive oil", cat:"others", qty:1, weight:"390-420ml" }, { name:"mint leaves", cat:"produce", qty:1, weight:"1 large handful" }], steps:["Brown the beef in 2 tbsp of oil, in batches, and lift each batch out onto a plate as soon as it has a deep brown crust.","Simmer for 20 minutes at 95°C.","Add 1/2 onion & \"rest\" <10 min>."].concat(Array.from({ length:8 }, (_,i)=>`Step text ${i+4}, 1.5 l.`)) };
const seed = `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", plan:{ days:{}, saved:[], recipes:${JSON.stringify([REC])} } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
})()`;

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[]; const shot = n => out.replace(/\.png$/,'')+'-'+n+'.png';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  const page = await ctx.newPage(); page.setDefaultTimeout(9000); page.on('pageerror',e=>errors.push('PAGEERR '+e.message)); await page.addInitScript(seed);
  try{
    for(const [th, ac] of [['light','orange'],['light','black'],['dark','white']]){
      await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await page.evaluate(([a,b])=>{ localStorage.setItem('ml_theme', a); localStorage.setItem('ml_accent', b); }, [th, ac]);
      await page.reload({ waitUntil:'domcontentloaded' }); await page.waitForTimeout(1500);
      await page.locator('#planNav, #planNavP').first().click(); await page.waitForTimeout(800); await RF.editRecipe(page, 'Beef stew');
      const see = sel => page.evaluate(s=>{ const e=document.querySelector(s), c=getComputedStyle(e), p=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), d=document.createElement('i'); d.style.color=p; document.body.append(d); const acc=getComputedStyle(d).color; d.remove();
        const paper=getComputedStyle(e.closest('.rpage')).backgroundColor; return { on:document.activeElement===e, line:c.borderBottomColor, lw:parseFloat(c.borderBottomWidth), o:c.outlineStyle, ow:parseFloat(c.outlineWidth), oc:c.outlineColor, acc, paper, h:Math.round(e.getBoundingClientRect().height) }; }, sel);
      const clear = c => c==='transparent' || /^rgba\(.*,\s*0\)$/.test(c), bad=[], first={};
      const tapAll = async(tab, sels)=>{ await page.locator(tab).click(); await page.waitForTimeout(400); for(const s of sels){ const r=await see(s); await page.locator(s).first().click(); await page.waitForTimeout(200); const f=await see(s); first[s]=f;
        if(!(f.on && clear(f.line) && f.o==='solid' && f.ow>=2 && f.oc===f.acc && f.oc!==f.paper && !clear(r.line) && r.lw>0 && r.h===f.h)) bad.push([s, r, f]); } };
      await tapAll('#lbIng', ['[data-pining="0"]','[data-pinamt="0"]','#paName']); if(out){ await page.locator('[data-pinamt="0"]').click(); await page.screenshot({ path:shot(th+'-'+ac) }); }
      if(th==='light' && ac==='orange') for(const w of [390, 320]){ await page.setViewportSize({ width:w, height:844 }); await page.locator('#lbMethod').click(); await page.locator('#lbIng').click(); await page.waitForTimeout(400);
        const fit = () => page.evaluate(()=>[...document.querySelectorAll('[data-pinamt]')].map(e=>{ const r=e.getBoundingClientRect(), n=e.previousElementSibling.getBoundingClientRect(); return { v:e.value, cut:e.scrollWidth>e.clientWidth, w:Math.round(r.width), right:Math.round(r.right), name:Math.round(n.width), side:document.querySelector('.rpage').scrollWidth-document.querySelector('.rpage').clientWidth }; }));
        const f0 = await fit(); if(out) await page.screenshot({ path:shot('amounts-'+w) });
        ok(w+' px: no amount is cut off, short ones keep their width, all end on one line', f0[2].v==='390-420ml' && !f0[2].cut && (w<390 || !f0[3].cut) && (w<390 || f0[0].w===82) && f0[1].w===82 && new Set(f0.map(x=>x.right)).size===1 && f0.every(x=>x.side<=0), JSON.stringify(f0));
        ok('…and every name keeps the wider part, or close to it', f0[2].name>f0[2].w && f0.every(x=>x.name>=(w<390 ? 70 : 115)), JSON.stringify(f0.map(x=>[x.name,x.w])));
        if(w===390){ await page.fill('[data-pinamt="0"]', '1.25-1.5 kg'); const f1 = await fit(); ok('…one being typed grows with its words', !f1[0].cut && f1[0].w>82, JSON.stringify(f1[0])); } else await page.setViewportSize({ width:390, height:844 }); }
      await tapAll('#lbMethod', ['[data-pstep="0"]']);
      ok(`${th}, ${ac}: a tapped name, amount, title or step has the outline alone, and its line back after`, !bad.length, JSON.stringify(bad));
      await RF.closeSheets(page); }
    /* the numbers, and the words */
    await RF.editRecipe(page, 'Beef stew'); await page.locator('#lbMethod').click(); await page.waitForTimeout(400); if(out) await page.screenshot({ path:shot('steps') });
    const num = () => page.evaluate(()=>[...document.querySelectorAll('.rpstepsed li')].map(l=>{ const n=l.querySelector('.rpstepn span'), f=l.querySelector('textarea'), a=n.getBoundingClientRect(), b=f.getBoundingClientRect(), o=l.closest('ol').getBoundingClientRect(); return { n:n.textContent, v:f.value, mark:getComputedStyle(l).listStyleType, level:Math.round(a.top-b.top), h:Math.round(a.height), gap:Math.round(b.left-a.right), in:a.left>=o.left, tall:f.scrollHeight<=f.clientHeight+1 }; }));
    const saved = () => page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan.recipes[0].steps);
    const n0 = await num(); ok('every step has its number while it is edited', n0.length===11 && n0.every((x,i)=>x.n===(i+1)+'.' && x.mark==='none'), JSON.stringify(n0.map(x=>x.n)));
    ok('…beside its first line, whole, also from 10 on', n0.every(x=>x.level===6 && x.h>=18 && x.h<=26 && x.gap>=3 && x.gap<=6 && x.in), JSON.stringify([n0[0],n0[10]]));
    ok('…and each field has exactly the step\'s words', JSON.stringify(n0.map(x=>x.v))===JSON.stringify(REC.steps) && n0.every(x=>x.tall), JSON.stringify(n0.map(x=>x.v).slice(0,3)));
    await page.locator('[data-psteprm="1"]').click(); await page.waitForTimeout(300); await page.locator('#pStepAdd').click(); await page.keyboard.type('Serve 4 people.'); const n1 = await num();
    ok('…they follow when a step goes and another comes', n1.length===11 && n1.every((x,i)=>x.n===(i+1)+'.') && n1[1].v===REC.steps[2] && n1[10].v==='Serve 4 people.', JSON.stringify(n1.map(x=>x.n+x.v)));
    await page.locator('#paGo').click(); await page.waitForTimeout(700); const want = [REC.steps[0]].concat(REC.steps.slice(2), 'Serve 4 people.');
    ok('…and what is saved is the words, no number added, none lost', JSON.stringify(await saved())===JSON.stringify(want), JSON.stringify(await saved()));
    const rd = await page.evaluate(()=>{ const o=document.querySelector('.ppsteps'); return { left:Math.round(o.querySelector('li').getBoundingClientRect().left-o.getBoundingClientRect().left), type:getComputedStyle(o.querySelector('li')).listStyleType, n:o.children.length }; });
    ok('reading it again, the list has its numbers in the same place', rd.type==='none' /* v3.80: drawn by app.css in the same place as in Edit */ && rd.left===28 && rd.n===11, JSON.stringify(rd));

    /* reading and Edit, side by side. Where the words are, not their boxes; the page itself may shift (Edit has no meal row), so places are taken from the first row */
    const looks = async() => { const one = () => page.evaluate(()=>{ const box = e => { const c=getComputedStyle(e), b=e.getBoundingClientRect(), g=k=>parseFloat(c[k])||0; let l=b.left+g('borderLeftWidth')+g('paddingLeft'), r=b.right-g('borderRightWidth')-g('paddingRight'); return { l:Math.round(l), r:Math.round(r), t:Math.round(b.top+g('borderTopWidth')+g('paddingTop')), s:[c.fontSize, c.fontWeight, c.color, c.fontFamily.slice(0,12), Math.round(parseFloat(c.lineHeight)*10)/10].join() }; };
        const names=[...document.querySelectorAll('.rppart .pping > .ppingname, .rppart [data-pining]')].map(box), amts=[...document.querySelectorAll('.rppart .pping > .ppingamt, .rppart [data-pinamt]')].map(box), rows=[...document.querySelectorAll('.rppart .pping')].map(x=>Math.round(x.getBoundingClientRect().height)), ico=[...document.querySelectorAll('.rppart .ppingico')].map(x=>Math.round(x.getBoundingClientRect().left));
        const st=[...document.querySelectorAll('.pasteps > li')].map(l=>{ const f=l.querySelector('textarea')||l, b=box(f), n=l.querySelector('.rpstepn span'), c=n ? getComputedStyle(n) : getComputedStyle(l,'::before'), lr=l.getBoundingClientRect(); return { l:b.l, t:b.t, s:b.s, num:[c.fontSize,c.fontWeight,c.color].join(), nr:n ? Math.round(n.getBoundingClientRect().right-lr.left) : -Math.round(parseFloat(c.marginRight)), nt:n ? Math.round(n.getBoundingClientRect().top-lr.top) : Math.round(parseFloat(c.top)) }; });
        const top=document.querySelector('.rppart').getBoundingClientRect().top; return { names, amts, rows, ico, st, top:Math.round(top) }; });
      await page.locator('.rptabs [id$="Ing"]').click(); await page.waitForTimeout(350); const a = await one(); await page.locator('.rptabs [id$="Method"]').click(); await page.waitForTimeout(350); const b = await one(); await page.locator('.rptabs [id$="Ing"]').click(); await page.waitForTimeout(350); return Object.assign({}, a, { st:b.st, stTop:b.top }); };
    const rel = (L, k, t) => L.map(x=>[x[k], x.t-t]); await page.evaluate(()=>{ document.querySelector('.rpage').scrollTop=0; }); const v0 = await looks(); if(out) await page.screenshot({ path:shot('read') });
    await page.locator('#lbSheet [data-predit]').click(); await page.waitForTimeout(500); const v1 = await looks(); if(out) await page.screenshot({ path:shot('same') });
    ok('a name is the same size, weight, colour and place in reading and in Edit', v0.names.length===4 && JSON.stringify(v0.names.map(x=>x.s))===JSON.stringify(v1.names.map(x=>x.s)) && JSON.stringify(rel(v0.names,'l',v0.top))===JSON.stringify(rel(v1.names,'l',v1.top)) && JSON.stringify(v0.ico)===JSON.stringify(v1.ico), JSON.stringify([v0.names,v1.names,v0.top,v1.top,v0.ico,v1.ico]));
    ok('…so is a quantity', v0.amts.length===4 && JSON.stringify(v0.amts.map(x=>x.s))===JSON.stringify(v1.amts.map(x=>x.s)) && JSON.stringify(rel(v0.amts,'r',v0.top))===JSON.stringify(rel(v1.amts,'r',v1.top)), JSON.stringify([v0.amts,v1.amts]));
    ok('…each row as tall', JSON.stringify(v0.rows)===JSON.stringify(v1.rows), JSON.stringify([v0.rows,v1.rows]));
    ok('…and a step, with its number', JSON.stringify(v0.st.map(x=>[x.l,x.s,x.num,x.nr,x.nt]))===JSON.stringify(v1.st.map(x=>[x.l,x.s,x.num,x.nr,x.nt])) && v0.st[0].t-v0.stTop===v1.st[0].t-v1.stTop, JSON.stringify([v0.st[0],v1.st[0],v0.stTop,v1.stTop]));
    ok('…and every × is as big as a finger, in one line, inside the page', await page.evaluate(()=>{ const xs=[...document.querySelectorAll('.rppart .ppingx')].map(x=>x.getBoundingClientRect()); return xs.length===4 && xs.every(b=>b.width>=44 && b.height>=44 && b.right<=innerWidth && b.right===xs[0].right); }), '');
    await page.locator('#edCancel').click(); await page.waitForTimeout(400); await page.setViewportSize({ width:390, height:500 }); await page.evaluate(()=>{ document.querySelector('.rpage').scrollTop=100; }); await page.waitForTimeout(200); const partY = () => page.evaluate(()=>[Math.round(document.querySelector('.rppart').getBoundingClientRect().top), Math.round(document.querySelector('.rpage').scrollTop)]);
    const p0 = await partY(); await page.locator('#lbSheet [data-predit]').click(); await page.waitForTimeout(500); const p1 = await partY(); await page.locator('#edCancel').click(); await page.waitForTimeout(500); const p2 = await partY();
    ok('scrolled down a little, the list stays where it is on the screen, in and out of Edit', p0[1]>=50 && Math.abs(p1[0]-p0[0])<=1 && Math.abs(p2[0]-p0[0])<=1, JSON.stringify([p0,p1,p2])); await page.setViewportSize({ width:390, height:844 }); await page.evaluate(()=>{ document.querySelector('.rpage').scrollTop=0; });

    /* moving a step, by touch */
    const cdp = await ctx.newCDPSession(page), T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type==='touchEnd' ? [] : [{ x, y }] }), wait = ms => page.waitForTimeout(ms);
    const at = i => page.evaluate(i=>{ const h=document.querySelectorAll('[data-pstepmv]')[i], b=h.getBoundingClientRect(), l=h.closest('li').getBoundingClientRect(); return { x:b.left+b.width/2+8, y:b.top+16, w:b.width, h:b.height, top:l.top, bot:l.bottom }; }, i);
    const order = () => page.evaluate(()=>[...document.querySelectorAll('[data-pstep]')].map(f=>f.value)), scr = y => page.evaluate(y=>{ const s=document.querySelector('.rpage'); if(y!==undefined) s.scrollTop=y; return Math.round(s.scrollTop); }, y);
    const base = await saved(); const openEdit = async()=>{ await page.locator('#lbSheet [data-predit]').click(); await wait(500); await page.locator('#lbMethod').click(); await wait(400); }; await openEdit();
    await page.evaluate(()=>{ const s=document.querySelector('.rpage'), l=document.querySelector('.rpstepsed li').getBoundingClientRect(); s.scrollTop += l.top-300; }); await wait(200);
    const a0 = await at(0), a2 = await at(2); ok('the number is a place to hold big enough for a finger', a0.w>=44 && a0.h>=44, JSON.stringify(a0));
    await T('touchStart', a0.x, a0.y); await wait(550); for(let k=1;k<=8;k++){ await T('touchMove', a0.x, a0.y+(a2.bot-6-a0.y)*k/8); await wait(30); }
    const mid = await page.evaluate(()=>({ drag:document.querySelectorAll('.regdrag').length, mark:[...document.querySelectorAll('.rpstepsed li')].findIndex(l=>/regdrop/.test(l.className)) })); if(out) await page.screenshot({ path:shot('drag') });
    await T('touchEnd'); await wait(400); const o1 = await order(), k1 = await num();
    ok('held and dragged, a long step goes where it is dropped, and a line shows where', mid.drag===1 && mid.mark===3 && JSON.stringify(o1)===JSON.stringify([base[1],base[2],base[0]].concat(base.slice(3))), JSON.stringify([mid,o1.slice(0,4)]));
    ok('…the numbers follow, and nothing else opened', k1.every((x,i)=>x.n===(i+1)+'.') && !(await page.locator('.rpstepud').count()), JSON.stringify(k1.map(x=>x.n)));
    await scr(0); await page.evaluate(()=>{ const s=document.querySelector('.rpage'), l=document.querySelector('.rpstepsed li').getBoundingClientRect(); s.scrollTop += l.top-400; }); await wait(200);
    const y0 = await scr(), b1 = await at(1); await T('touchStart', b1.x, b1.y); for(let k=1;k<=6;k++){ await T('touchMove', b1.x, b1.y-20*k); await wait(16); } await T('touchEnd'); await wait(500);
    ok('a swipe that starts on a number scrolls the page, and moves no step', await scr()>y0+40 && JSON.stringify(await order())===JSON.stringify(o1) && !(await page.locator('.rpstepud').count()), JSON.stringify([y0, await scr()]));
    await page.evaluate(()=>{ const s=document.querySelector('.rpage'), l=document.querySelector('.rpstepsed li').getBoundingClientRect(); s.scrollTop += l.top-260; }); await wait(200);
    const c0 = await at(0), foot = await page.evaluate(()=>document.querySelector('.rpfoot').getBoundingClientRect().top), y1 = await scr(); await T('touchStart', c0.x, c0.y); await wait(550); for(let k=1;k<=10;k++){ await T('touchMove', c0.x, c0.y+(foot-6-c0.y)*k/10); await wait(20); } await wait(2500);
    const y2 = await scr(); await T('touchMove', c0.x, foot-7); await T('touchEnd'); await wait(400); const o2 = await order(); ok('at the edge the page scrolls along, down to the last step', y2>y1+60 && o2[o2.length-1]===o1[0] && o2.length===o1.length, JSON.stringify([y1,y2,o2.map(x=>x.slice(0,9))]));
    await page.locator('#edCancel').click(); await wait(500); ok('Cancel keeps the old order', JSON.stringify(await saved())===JSON.stringify(base), ''); 

    /* a new step, moved without dragging */
    await openEdit(); await page.locator('#pStepAdd').click(); await page.keyboard.type('Preheat the pot.'); const n = base.length;
    await page.locator(`[data-pstepmv="${n}"]`).click(); await wait(300); const ud = await page.evaluate(()=>({ n:document.querySelectorAll('.rpstepud').length, b:[...document.querySelectorAll('.rpstepud button')].map(b=>[b.textContent, b.disabled, Math.round(b.getBoundingClientRect().height)>=44].join()), l:document.querySelector('[data-pstepmv]').getAttribute('aria-label') })); if(out) await page.screenshot({ path:shot('updown') });
    ok('a tap on the number of a step just added gives Move up and Move down, the last one greyed', ud.n===1 && ud.b.join('|')==='Move up,false,true|Move down,true,true' && ud.l==='Move step 1', JSON.stringify(ud));
    for(let k=0;k<n;k++){ await page.locator('[data-pstepgo="-1"]').click(); await wait(90); } ok('…it goes up one at a time to the top, its buttons with it', (await order())[0]==='Preheat the pot.' && await page.evaluate(()=>document.querySelector('.rpstepsed li').classList.contains('mv') && document.querySelector('[data-pstepgo="-1"]').disabled), JSON.stringify((await order()).slice(0,3)));
    await page.locator('#paGo').click(); await wait(600); ok('Save keeps the new order', JSON.stringify(await saved())===JSON.stringify(['Preheat the pot.'].concat(base)), JSON.stringify(await saved()));

    /* the original: the one before the first change of all, up at the top of this suite */
    const recd = () => page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan.recipes[0]), field = s => page.evaluate(s=>[...document.querySelectorAll(s)].map(e=>e.value), s);
    const q0 = await recd(); ok('after two saved changes to the steps, the first steps are kept, and only those', JSON.stringify(q0.orig)===JSON.stringify({ steps:REC.steps }), JSON.stringify(Object.keys(q0.orig||{})));
    await page.locator('#lbSheet [data-predit]').click(); await wait(500); await page.locator('#lbIng').click(); await wait(300); await page.fill('#paName','Winter stew'); await page.fill('[data-pinamt="0"]','1.2 kg'); await page.locator('[data-pingrm="1"]').click(); await page.locator('#paGo').click(); await wait(600);
    const q1 = await recd(); ok('…a later change adds the parts it touches, and never overwrites', q1.name==='Winter stew' && q1.orig.name==='Beef stew' && q1.orig.ing.length===4 && q1.orig.ing[0].weight==='900 g' && JSON.stringify(q1.orig.steps)===JSON.stringify(REC.steps) && !('pic' in q1.orig) && !('src' in q1.orig), JSON.stringify(q1.orig).slice(0,300));
    ok('…light: less than the recipe itself', JSON.stringify(q1.orig).length<=JSON.stringify(Object.assign({}, q1, { orig:0 })).length+200, String(JSON.stringify(q1.orig).length));
    await page.locator('#lbSheet [data-predit]').click(); await wait(500); await page.locator('#edOrig').scrollIntoViewIfNeeded(); if(out) await page.screenshot({ path:shot('orig') }); await page.locator('#edOrig').click(); await wait(500);
    const f1 = { name:(await field('#paName'))[0], amt:await field('[data-pinamt]') }; await page.locator('#lbMethod').click(); await wait(300); const f2 = await order();
    ok('Go back to original fills in its name, amounts and steps in their order', f1.name==='Beef stew' && f1.amt[0]==='900 g' && f1.amt.length===4 && JSON.stringify(f2)===JSON.stringify(REC.steps) && !(await page.locator('#edOrig').count()), JSON.stringify([f1,f2.slice(0,2)]));
    ok('…saving nothing by itself', JSON.stringify(await recd())===JSON.stringify(q1), ''); await page.locator('#edCancel').click(); await wait(500); ok('…so Cancel keeps the changed recipe', JSON.stringify(await recd())===JSON.stringify(q1) && (await page.locator('#lbSheet h2').textContent())==='Winter stew', '');
    await page.reload({ waitUntil:'domcontentloaded' }); await wait(1500); await page.locator('#planNav, #planNavP').first().click(); await wait(800); await RF.editRecipe(page, 'Winter stew'); await page.locator('#edOrig').click(); await wait(300); await page.locator('#undoBtn, .toastact').first().click().catch(()=>{}); await wait(400);
    ok('…Undo gives back what was in the fields', (await field('#paName'))[0]==='Winter stew' && await page.locator('#edOrig').count()===1, JSON.stringify(await field('#paName')));
    await page.locator('#edOrig').click(); await wait(300); await page.locator('#paGo').click(); await wait(600); const q2 = await recd();
    ok('Save puts the original back, and there is nothing to go back to any more', q2.name==='Beef stew' && !('orig' in q2) && JSON.stringify(q2.steps)===JSON.stringify(REC.steps) && q2.ing.map(x=>x.name+x.weight+x.qty).join()===REC.ing.map(x=>x.name+x.weight+x.qty).join(), JSON.stringify(q2).slice(0,300));
    await page.locator('#lbSheet [data-predit]').click(); await wait(500); ok('…no button on a recipe that was not changed', !(await page.locator('#edOrig').count()), ''); await page.locator('#paGo').click(); await wait(500); ok('…and saving it as it is makes no original', !('orig' in await recd()), '');
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.stack || e).slice(0,500)); if(out) await page.screenshot({ path:shot('stopped') }).catch(()=>{}); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(c||!x?'':'   '+x)); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
