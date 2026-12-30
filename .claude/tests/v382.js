/* v3.82 — editing a recipe holds still (O: "While editing recipe in yours, the screen is jumping everywhere, not steady").

   WHAT THESE CHECKS HAVE TO PROVE, with the keyboard as an iPhone lays it: over the page (window.innerHeight does not change), the view
   sometimes moved down by iOS to show a field (visualViewport.offsetTop), and its height changing with the suggestion bar:
   - the words do not move on the screen when the keyboard comes, when iOS moves the view, when the suggestion bar comes and goes, from
     one field to the next, or when the keyboard goes;
   - Cancel and Save sit on the keyboard, with no empty strip, and hold still with the suggestion bar;
   - a field low on the page comes up by what is missing and no more, before the keyboard when its height is known;
   - the same where the keyboard makes the window itself shorter;
   - typing in a long step at the end of the page moves nothing, and a new line at its end stays clear of Cancel and Save.
   Every place is measured on what is visible: the rectangle less offsetTop. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const LONG = 'Lower the heat, cover the pot and let the stew cook very gently, stirring from time to time and adding a splash of water whenever it looks dry, until the beef is soft enough to cut with a spoon and the sauce coats the back of it. ';
const REC = { id:"r1", name:"Beef stew", emoji:"", servings:4, course:"main", src:"", ing:["beef chuck","onion","carrot","celery","garlic","tomato paste","stock","thyme","bay leaf","potato","butter","flour","parsley","salt"].map(n=>({ name:n, cat:"others", qty:1, weight:"" })),
  steps:["Cut the beef.","Brown it well.","Add the onion and the carrot.","Add the garlic.",LONG.trim(),"Season.","Rest it.",(LONG+LONG).trim()] };
const seed = `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", plan:{ days:{}, saved:[], recipes:${JSON.stringify([REC])} } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
})()`;
const FULL = 844, KB = 291, BAR = 45;   // the keyboard, and the suggestion bar over it

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[]; const shot = n => out.replace(/\.png$/,'')+'-'+n+'.png';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:FULL}, deviceScaleFactor:2, hasTouch:true });
  await ctx.clock.setFixedTime(new Date(2026, 11, 24, 12, 0, 0));
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  const page = await ctx.newPage(); page.setDefaultTimeout(9000); page.on('pageerror',e=>errors.push('PAGEERR '+e.message)); await page.addInitScript(seed);
  const wait = ms => page.waitForTimeout(ms);
  /* the keyboard at height k, the view moved down by off; 0 puts it away */
  const kb = async(k, off)=>{ await page.evaluate(([h, o])=>{ const vv=window.visualViewport; Object.defineProperty(vv,'height',{ value:h, configurable:true }); Object.defineProperty(vv,'offsetTop',{ value:o, configurable:true }); vv.dispatchEvent(new Event('resize')); vv.dispatchEvent(new Event('scroll')); }, [FULL-k, off||0]); await wait(60); };
  const see = sel => page.evaluate(s=>{ const o=window.visualViewport.offsetTop, y=e=>{ const b=e.getBoundingClientRect(); return [Math.round(b.top-o), Math.round(b.bottom-o)]; }, p=document.querySelector('.rpage'), f=document.querySelector('.rpfoot');
    return { f:y(document.querySelector(s)), foot:y(f), save:y(document.querySelector('#paGo')), page:y(p), scr:Math.round(p.scrollTop), on:document.activeElement===document.querySelector(s) }; }, sel);
  const put = async(sel, y)=>{ await page.evaluate(([s,y])=>{ const p=document.querySelector('.rpage'); p.scrollTop += document.querySelector(s).getBoundingClientRect().top - y; }, [sel, y]); await wait(200); };
  const focus = async sel => { await page.evaluate(s=>{ const f=document.querySelector(s); f.focus({ preventScroll:true }); if(f.value!==undefined) f.setSelectionRange(f.value.length, f.value.length); }, sel); };   // as a finger does: no scrolling of the test's own
  const blur = () => page.evaluate(()=>document.activeElement.blur());
  const near = (a, b) => Math.abs(a-b)<=1;
  try{
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await wait(1500);
    await page.locator('#planNav, #pvRecipes').first().click(); await wait(800); await RF.editRecipe(page, 'Beef stew'); await page.locator('#lbMethod').click(); await wait(400);

    /* ── A. a field that is already in view ─────────────────────────────── */
    const S = '[data-pstep="2"]'; await put(S, 260); const a0 = await see(S); await focus(S); await wait(550); const a1 = await see(S);
    ok('tapping a field that is in view moves nothing', a0.scr>0 && a1.on && near(a1.f[0], a0.f[0]), JSON.stringify([a0,a1]));
    await kb(KB+BAR); const a2 = await see(S); await wait(550); const a3 = await see(S);
    ok('…nor does the keyboard coming up', near(a2.f[0], a0.f[0]) && near(a3.f[0], a0.f[0]), JSON.stringify([a0,a2,a3]));
    ok('…Cancel and Save sit on the keyboard, with no empty strip', a3.foot[1]===FULL-KB-BAR && a3.foot[1]-a3.save[1]<=12 && a3.page[0]===0, JSON.stringify(a3));
    if(out) await page.screenshot({ path:shot('keyboard') });
    const pan = []; for(const o of [40, 120, 200, 90, 0]){ await kb(KB+BAR, o); pan.push(await see(S)); }
    ok('…nor iOS moving the view about under it', pan.every(p=>near(p.f[0], a0.f[0]) && p.foot[1]===a3.foot[1]), JSON.stringify(pan.map(p=>[p.f[0],p.foot[1]])));
    const bar = []; for(const k of [KB, KB+BAR, KB, KB+BAR]){ await kb(k); bar.push(await see(S)); }
    ok('the suggestion bar coming and going moves neither the words nor Cancel and Save', bar.every(p=>near(p.f[0], a0.f[0]) && p.foot[1]===a3.foot[1]), JSON.stringify(bar.map(p=>[p.f[0],p.foot[1]])));
    const N = '[data-pstep="3"]', n0 = await see(N); await kb(KB); await blur(); const n1 = await see(N); await focus(N); const n2 = await see(N); await kb(KB+BAR); await wait(550); const n3 = await see(N);
    ok('from one field to the next, nothing moves', [n1,n2,n3].every(p=>near(p.f[0], n0.f[0]) && p.foot[1]===n0.foot[1]), JSON.stringify([n0,n1,n2,n3].map(p=>[p.f[0],p.foot[1]])));
    await blur(); await kb(0); await wait(200); const c1 = await see(N);
    ok('the keyboard going away moves nothing either, and Cancel and Save are back at the bottom', near(c1.f[0], n0.f[0]) && c1.foot[1]===FULL && c1.page[1]===FULL, JSON.stringify([n0,c1]));

    /* the other way a keyboard comes (Android, and an iPhone told to): the window itself gets shorter */
    await focus(N); await wait(550); const r0 = await see(N); await page.setViewportSize({ width:390, height:FULL-KB-BAR }); await wait(400); const r1 = await see(N); await page.setViewportSize({ width:390, height:FULL }); await wait(400); const r2 = await see(N); await blur(); await wait(100);
    ok('where the keyboard makes the window shorter instead, the words hold still as well', near(r1.f[0], r0.f[0]) && near(r2.f[0], r0.f[0]) && r1.foot[1]===FULL-KB-BAR, JSON.stringify([r0,r1,r2]));

    /* ── B. a field low on the page ─────────────────────────────────────── */
    await page.locator('#lbIng').click(); await wait(400); const L = '[data-pining="5"]'; await put(L, 700); const b0 = await see(L); await focus(L); await wait(550); const b1 = await see(L); await kb(KB+BAR); await wait(550); const b2 = await see(L);
    ok('a field low on the page is clear of Cancel and Save once the keyboard is up, by no more than was missing', b0.f[0]>FULL-KB-BAR && b2.f[1]<=b2.foot[0]-7 && b2.f[1]>=b2.foot[0]-10, JSON.stringify([b0,b1,b2]));
    ok('…moved before the keyboard came, as its height is known by now, and not again', near(b1.f[0], b2.f[0]) && b1.f[0]<b0.f[0], JSON.stringify([b0.f,b1.f,b2.f]));
    await blur(); await kb(0); await wait(200);

    await put(L, 700); await focus(L); await wait(550); await page.setViewportSize({ width:390, height:FULL-KB-BAR }); await wait(400); const s1 = await see(L); await blur(); await page.setViewportSize({ width:390, height:FULL }); await wait(400);
    ok('…also where the window gets shorter', s1.f[1]<=s1.foot[0]-7 && s1.f[0]>=100, JSON.stringify(s1));

    /* ── C. typing in a long step at the end of the page ────────────────── */
    await page.locator('#lbMethod').click(); await wait(400); const E = '[data-pstep="7"]'; await focus(E); await kb(KB+BAR); await wait(550);
    await page.evaluate(()=>{ const p=document.querySelector('.rpage'); p.scrollTop=p.scrollHeight; }); await wait(200);
    const mv = await page.evaluate(()=>{ const p=document.querySelector('.rpage'), f=document.activeElement, seen=[]; f.setSelectionRange(5,5); const y0=p.scrollTop, t0=f.getBoundingClientRect().top;   // in the middle of the step, no new line
      for(let i=0;i<5;i++){ f.value=f.value.slice(0,5)+(i%2?'':'x')+f.value.slice(i%2?6:5); f.setSelectionRange(5,5); f.dispatchEvent(new Event('input',{ bubbles:true })); seen.push(Math.round(p.scrollTop-y0), Math.round(f.getBoundingClientRect().top-t0)); } return { seen, y0, max:p.scrollHeight-p.clientHeight }; });
    ok('typing in a long step at the very end of the page moves nothing', mv.y0>0 && near(mv.y0, mv.max) && mv.seen.every(x=>Math.abs(x)<=1), JSON.stringify(mv));
    await page.evaluate(()=>{ const f=document.activeElement, p=document.querySelector('.rpage'); f.setSelectionRange(f.value.length, f.value.length); p.scrollTop += f.getBoundingClientRect().bottom + 8 - document.querySelector('.rpfoot').getBoundingClientRect().top; }); await wait(100);
    const t0 = await see(E); await page.keyboard.type(' Serve it at once with bread, and keep what is left for tomorrow, when it is better still.'); await wait(200); const t1 = await see(E);
    ok('a new line at the end of a step stays clear of Cancel and Save', t1.f[1]-t1.f[0] > t0.f[1]-t0.f[0]+20 && t1.f[1]<=t1.foot[0]-7, JSON.stringify([t0,t1]));
    if(out) await page.screenshot({ path:shot('long') });
    await page.locator('#pStepAdd').click(); await wait(550); const ad = await page.evaluate(()=>{ const f=document.activeElement, b=f.getBoundingClientRect(); return { step:f.dataset.pstep, bottom:Math.round(b.bottom), foot:Math.round(document.querySelector('.rpfoot').getBoundingClientRect().top), up:document.querySelector('.rpage').classList.contains('kbup') }; });
    ok('a step added with the keyboard up is ready to type in, clear of Cancel and Save', ad.step==='8' && ad.up && ad.bottom<=ad.foot, JSON.stringify(ad));
    await page.keyboard.type('Enjoy.'); await page.locator('#paGo').click(); await wait(300); await kb(0); await wait(400);
    const sv = await page.evaluate(()=>({ last:JSON.parse(localStorage.getItem('ml_cache_v101')).plan.recipes[0].steps.pop(), style:document.querySelector('.rpage').getAttribute('style')||'', foot:Math.round(document.querySelector('.rpfoot').getBoundingClientRect().bottom) }));
    ok('Save keeps it, and the recipe\'s page fills the screen again', sv.last==='Enjoy.' && sv.foot===FULL && !/translate/.test(sv.style), JSON.stringify(sv));
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,400)); if(out) await page.screenshot({ path:shot('fail') }).catch(()=>{}); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
