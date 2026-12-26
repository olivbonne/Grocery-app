/* v3.80 — O, on a call: "when I press something, put an orange line around it, but there's also like a black ... line below. It's not
   necessary." While a field of a recipe being edited is tapped, the outline is the only mark: no line under it inside the outline; at rest each
   field keeps its grey line; in the black and white themes the outline still says which one it is.
   "When I edit the method, it's editing the text, but it's removing the number": every step keeps its number while it is edited, beside its first
   line, where it is when reading; it follows when a step is added or removed, and nothing of a step's text is lost or added on the way to the save.
   (An iPhone did not draw the list's own number beside a field; Chrome does, so what is checked is a number the page writes itself.)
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
        ok(w+' px: no amount is cut off, short ones keep their width, all end on one line', f0[2].v==='390-420ml' && !f0[2].cut && (w<390 || !f0[3].cut) && f0[0].w===82 && f0[1].w===82 && new Set(f0.map(x=>x.right)).size===1 && f0.every(x=>x.side<=0), JSON.stringify(f0));
        ok('…and every name keeps the wider part, or close to it', f0[2].name>f0[2].w && f0.every(x=>x.name>=(w<390 ? 70 : 115)), JSON.stringify(f0.map(x=>[x.name,x.w])));
        if(w===390){ await page.fill('[data-pinamt="0"]', '1.25-1.5 kg'); const f1 = await fit(); ok('…one being typed grows with its words', !f1[0].cut && f1[0].w>82, JSON.stringify(f1[0])); } else await page.setViewportSize({ width:390, height:844 }); }
      await tapAll('#lbMethod', ['[data-pstep="0"]']);
      ok(`${th}, ${ac}: a tapped name, amount, title or step has the outline alone, and its line back after`, !bad.length, JSON.stringify(bad));
      await RF.closeSheets(page); }
    /* the numbers, and the words */
    await RF.editRecipe(page, 'Beef stew'); await page.locator('#lbMethod').click(); await page.waitForTimeout(400); if(out) await page.screenshot({ path:shot('steps') });
    const num = () => page.evaluate(()=>[...document.querySelectorAll('.rpstepsed li')].map(l=>{ const n=l.querySelector('.rpstepn'), f=l.querySelector('textarea'), a=n.getBoundingClientRect(), b=f.getBoundingClientRect(), o=l.closest('ol').getBoundingClientRect(); return { n:n.textContent, v:f.value, mark:getComputedStyle(l).listStyleType, level:Math.round(a.top-b.top), h:Math.round(a.height), gap:Math.round(b.left-a.right), in:a.left>=o.left, tall:f.scrollHeight<=f.clientHeight+1 }; }));
    const saved = () => page.evaluate(()=>JSON.parse(localStorage.getItem('ml_cache_v101')).plan.recipes[0].steps);
    const n0 = await num(); ok('every step has its number while it is edited', n0.length===11 && n0.every((x,i)=>x.n===(i+1)+'.' && x.mark==='none'), JSON.stringify(n0.map(x=>x.n)));
    ok('…beside its first line, whole, also from 10 on', n0.every(x=>x.level===6 && x.h>=18 && x.h<=26 && x.gap>=3 && x.gap<=8 && x.in), JSON.stringify([n0[0],n0[10]]));
    ok('…and each field has exactly the step\'s words', JSON.stringify(n0.map(x=>x.v))===JSON.stringify(REC.steps) && n0.every(x=>x.tall), JSON.stringify(n0.map(x=>x.v).slice(0,3)));
    await page.locator('[data-psteprm="1"]').click(); await page.waitForTimeout(300); await page.locator('#pStepAdd').click(); await page.keyboard.type('Serve 4 people.'); const n1 = await num();
    ok('…they follow when a step goes and another comes', n1.length===11 && n1.every((x,i)=>x.n===(i+1)+'.') && n1[1].v===REC.steps[2] && n1[10].v==='Serve 4 people.', JSON.stringify(n1.map(x=>x.n+x.v)));
    await page.locator('#paGo').click(); await page.waitForTimeout(700); const want = [REC.steps[0]].concat(REC.steps.slice(2), 'Serve 4 people.');
    ok('…and what is saved is the words, no number added, none lost', JSON.stringify(await saved())===JSON.stringify(want), JSON.stringify(await saved()));
    const rd = await page.evaluate(()=>{ const o=document.querySelector('.ppsteps'); return { left:Math.round(o.querySelector('li').getBoundingClientRect().left-o.getBoundingClientRect().left), type:getComputedStyle(o.querySelector('li')).listStyleType, n:o.children.length }; });
    ok('reading it again, the list has its numbers in the same place', rd.type==='decimal' && rd.left===28 && rd.n===11, JSON.stringify(rd));
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.stack || e).slice(0,500)); if(out) await page.screenshot({ path:shot('stopped') }).catch(()=>{}); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(c||!x?'':'   '+x)); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
