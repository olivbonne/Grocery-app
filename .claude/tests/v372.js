/* v3.72 — Settings in cards: a short first screen, a page per section, On/Off as one switch.

   WHAT THESE CHECKS HAVE TO PROVE:
   - Settings opens on the first screen: search, Language and the sections (v3.74: five, Your account is in Account), on one screen with no scrolling;
   - a tap on a section opens its page, with its name and a way back; Back returns, and the Settings tab returns from anywhere;
   - NOTHING WAS LOST: every control in the everyday sections can be reached on exactly one page (walked as a person does);
   - a switch turns on and off wherever it is tapped, and says so; the value is the one that is stored;
   - an explanation opens from its (i) and closes again; the card's corners follow it;
   - Store, Sort and Fly to cart show their value on the row (v3.74: and open in place, below it), and picking another one changes it;
   - the search still finds a row in any section, and a found section's heading opens its page;
   - Advanced look goes back to Look, and the styles are on it (v3.74); in French the titles are in French; nothing is wider than a 360px phone.

   This suite never stores ml_optcoll "[]" (the one-page view the older suites use): it is the check of the way there. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const SECTS=['Look','Shopping','Planning','Account','Help']; /* SUPERSEDED by v3.74: were seven */ const FOLDS={ Look:['Icons' /* v3.92: with the tiles; v3.77: in Shopping */], Shopping:['Store','Sort','Behaviour','Fly to cart','Adding','Prices','Membership','Memberships' /* v4.09: Prices & cards is two, and Cards is no fold of its own */], Account:['People','History','Backup' /* v3.77 */,'Restore','From this phone','From online'] /* v3.75: People and Restore fold; the last two are inside Restore */ };
const seed = (extra) => `(() => { if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"1",name:"Milk",cat:"dairy",qty:1,weight:"",checked:false,tags:[]}],
    buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O","Sam"], name:"Groceries",
    prices:{ milk:[{p:2.5,t:1765000000000,sn:"Coles",d:"2026-12-01",q:1,w:""}] }, spend:[], plan:{days:{},recipes:[],saved:[]} }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_hist_v101", JSON.stringify([{t:Date.now()-60000,a:"add",n:"milk"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
  ${extra||''} })()`;

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let ctx, page;
  const mk = async(extra, w=390)=>{ if(ctx) await ctx.close();
    ctx = await browser.newContext({ viewport:{width:w,height:844}, deviceScaleFactor:2, hasTouch:true });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message)); page.on('dialog',d=>d.dismiss().catch(()=>{}));
    await page.addInitScript(seed(extra));
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await page.waitForTimeout(1500);
    await openSettings(page); await page.waitForTimeout(500); };
  const tap = async(sel)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(450); };
  const shot = async(n)=>{ if(out) await page.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }); };
  const title = ()=>page.evaluate(()=>document.querySelector('#topfix .title').textContent.trim());
  const open = async(n)=>{ await tap(`.optsect[data-sect="${n}"]`); };
  const go = async(n)=>{ await tap(n==='Privacy' ? '#optPrivacy' : `.optgo:is([data-optgo="${n}"], [data-optfold="${n}"])`); };
  const back = async()=>{ await tap('#lookBack'); };
  const home = async()=>{ await openSettings(page); };
  const vis = `(e=>!!e && e.getClientRects().length>0 && getComputedStyle(e).visibility!=='hidden')`;
  /* the controls of the everyday sections, by what they are; only=true: the ones on screen now */
  const controls = (only)=>page.evaluate(({only,vis})=>{ const v=eval(vis);
    return [...document.querySelectorAll('.optgrpbody[data-layer="main"] :is(button,input,a)')].filter(e=>!e.matches('.infobtn,.optgo')).filter(e=>!only||v(e))
      .map(e=>e.id || [...e.attributes].filter(a=>a.name.startsWith('data-')).map(a=>a.name+'='+a.value).join(' ') || e.className); }, {only,vis});
  const wide = ()=>page.evaluate(()=>{ const w=innerWidth; return [...document.querySelectorAll('.optpage *')].filter(e=>e.getClientRects().length && e.getBoundingClientRect().right>w+0.5 && !e.closest('.storegrid,.stylechips')).map(e=>e.className||e.tagName).slice(0,4); });
  const PAGES=[...SECTS.map(s=>[s]), ['Account','Leave or erase'],['Account','Your account'],['Account','Privacy']];
  const goPage = async([s,sub])=>{ await home(); await open(s); if(!sub) for(const n of FOLDS[s]||[]) await go(n); /* SUPERSEDED by v3.74: these drop down in place, no page of their own */ if(sub) await go(sub); };

  try{
    /* ── A. the first screen ── */
    await mk(); await shot('home');
    const h = await page.evaluate(vis=>{ const v=eval(vis); return { sects:[...document.querySelectorAll('.optsect')].filter(v).map(e=>e.dataset.sect), search:v(document.querySelector('#optSearch')), lang:v(document.querySelector('[data-opt-lang]')),
      rows:[...document.querySelectorAll('.optgrpbody *')].filter(v).length,
      last:document.querySelector('.optsect[data-sect="Help"]').getBoundingClientRect().bottom, nav:document.querySelector('.bottomnav').getBoundingClientRect().top }; }, vis);
    ok('Settings opens on its sections, in order', JSON.stringify(h.sects)===JSON.stringify(SECTS), JSON.stringify(h.sects));
    ok('…with the search above them' /* SUPERSEDED by v4.04: Language is in Account */, h.search && !h.lang, JSON.stringify(h));
    ok('…no setting unfolded under them, and Help clear of the tabs without scrolling', h.rows===0 && h.last<=h.nav, `${h.rows} ${h.last} ${h.nav}`);
    ok('…titled Settings, with no way back', await title()==='Settings' && await page.locator('#lookBack').count()===0, await title());

    /* ── B. a page per section, and back ── */
    for(const s of SECTS){ await open(s);
      const p = await page.evaluate(({vis,s})=>{ const v=eval(vis); return { b:[...document.querySelectorAll('.optgrpbody')].filter(v).map(e=>e.dataset.sc), heads:[...document.querySelectorAll('.optsect')].filter(v).length,
        top:[...document.querySelectorAll('.optsearch,.optstytop')].filter(v).length, y:scrollY, corner:(()=>{ const c=[...document.querySelectorAll('.optcell.cdtop')].filter(v)[0]; return c?getComputedStyle(c).borderTopLeftRadius:''; })() }; }, {vis,s});
      ok(`${s} opens a page of its own, from the top`, await title()===s && JSON.stringify(p.b)===JSON.stringify([s]) && p.heads===0 && p.top===0 && p.y===0 && p.corner==='18px', JSON.stringify(p));
      await shot(s.toLowerCase().replace(/[^a-z]+/g,'-')); await back();
      ok(`…and Back returns to the first screen`, await title()==='Settings' && await page.locator('.optsect:visible').count()===SECTS.length, await title()); }
    await open('Account'); await go('Leave or erase'); await home();
    ok('The Settings tab goes to the first screen from a page inside a page', await title()==='Settings', await title());

    /* ── C. nothing was lost ── */
    await open('Shopping'); await go('Adding'); if(await page.locator('[data-pred-on="1"]:not(.on)').count()) await tap('[data-pred-on="1"]'); await home();
    await open('Shopping'); await go('Membership'); await go('Memberships'); await tap('[data-memb-on="coles|1"]'); await home();
    await open('Help'); await tap('#optDiagFold');
    const all = await controls(false), seen = {};
    for(const p of PAGES){ await goPage(p); for(const c of await controls(true)) (seen[c]=seen[c]||[]).push(p.join('/')); }
    const lost = all.filter(c=>!seen[c]), twice = Object.entries(seen).filter(([c,p])=>new Set(p).size>1).map(([c,p])=>c+' '+p.join(' + '));
    ok('Every control of the everyday sections is on a page', all.length>70 && lost.length===0, `${all.length} controls; lost: ${lost.join(' | ')}`);
    ok('…and on one page only', twice.length===0, twice.join(' | '));
    await home(); await open('Account'); await go('Your account'); await shot('account'); ok('Your account opens from Account, and Back returns there (SUPERSEDED by v3.74: was on the first screen)', await title()==='Your account' && await page.locator('#acctBox').isVisible(), await title());
    await back(); ok('…(back)', await title()==='Account', await title());
    await go('Leave or erase'); await shot('erase'); const er=await page.evaluate(()=>[...document.querySelectorAll('.optdanger .optaction')].filter(e=>e.getClientRects().length).map(e=>e.id));
    ok('Leave, Empty, Forget and Delete sit on a page of their own', JSON.stringify(er)==='["optLeave","optEmpty","optForget","acctDel"]', JSON.stringify(er)); await back();
    ok('…whose Back is Account', await title()==='Account', await title()); await home();
    await open('Account'); await go('History'); await shot('history'); ok('History drops down inside Account (SUPERSEDED by v3.74: it was a page)', await title()==='Account' && await page.locator('.histlist').isVisible(), await title()); await home();
    await open('Look'); await go('Icons'); /* v3.77: folded */ ok('The icon choices are in Look, under Tiles (SUPERSEDED by v3.92: were in Shopping; v3.74: Icons was a page)', await title()==='Look' && await page.locator('[data-opt-iconstyle="emoji"]').isVisible(), await title()); await home();

    /* ── D. one switch ── */
    await open('Shopping'); await go('Behaviour'); /* v3.77: these are in a fold */
    const mid = sel=>page.evaluate(sel=>document.querySelector(sel).scrollIntoView({ block:'center' }), sel); await mid('[data-opt-sound]'); await page.waitForTimeout(200);   /* v3.74: Shopping is longer than the screen */
    const sw = ()=>page.evaluate(()=>{ const g=document.querySelector('.optsw:has([data-opt-sound])'), r=g.getBoundingClientRect(); return { w:r.width, h:r.height, x:r.x, y:r.y, bg:getComputedStyle(g).backgroundColor, knob:getComputedStyle(g,'::after').left, label:g.getAttribute('aria-label'), pressed:[...g.querySelectorAll('button')].map(b=>b.getAttribute('aria-pressed')).join() }; });
    const s0 = await sw();
    for(const [i,fx] of [[1,0.2],[2,0.2],[3,0.8],[4,0.8]]){ const b=await sw(); await page.mouse.click(b.x+b.w*fx, b.y+b.h/2); await page.waitForTimeout(450); const a=await sw();
      ok(`A tap ${fx<.5?'on the left':'on the right'} turns Sound ${a.pressed.startsWith('true')?'on':'off'} (tap ${i})`, a.pressed!==b.pressed && a.bg!==b.bg && a.knob!==b.knob, JSON.stringify([b,a])); }
    ok('The switch is 52 by 31, and named for its setting', s0.w===52 && s0.h===31 && s0.label==='Sound', JSON.stringify(s0));
    await tap('[data-opt-wake]:not(.on)'); const w1=await page.evaluate(()=>[localStorage.getItem('ml_wakelock'), document.querySelector('[data-opt-wake="1"]').classList.contains('on')]);
    ok('Keep screen on is stored as the switch shows it', (w1[0]!=='0')===w1[1], JSON.stringify(w1)); await tap('[data-opt-wake]:not(.on)');

    /* ── E. the explanations ── */
    const wake = page.locator('.optrow', { has: page.locator('[data-opt-wake]') });
    ok('An explanation starts closed', !(await page.getByText('so the phone does not dim and lock', { exact:false }).isVisible()));
    await wake.locator('.infobtn').click(); await page.waitForTimeout(250); await shot('shopping-info');
    ok('…opens from its i', await page.getByText('so the phone does not dim and lock', { exact:false }).isVisible());
    await wake.locator('.infobtn').click(); await page.waitForTimeout(250);
    ok('…and closes again', !(await page.getByText('so the phone does not dim and lock', { exact:false }).isVisible()));

    /* ── F. the rows with a value ── */
    const val = n=>page.evaluate(n=>document.querySelector(`.optgo[data-optfold="${n}"] .optval`).textContent.trim(), n);
    ok('Store and Sort say what is chosen', await val('Store')==='Auto-detect' && !!(await val('Sort')), `${await val('Store')} ${await val('Sort')}`);
    await go('Sort'); await shot('sort'); await tap('[data-opt-sort="alpha"]'); await go('Sort'); /* v3.74: folds it away again */ ok('Picking A–Z shows on the Sort row', await title()==='Shopping' && await val('Sort')==='A–Z', await val('Sort'));
    await go('Fly to cart'); await shot('fly'); await tap('[data-opt-fly="slow"]'); await go('Fly to cart'); /* v3.74: folds it away again */ ok('Picking Slow shows on the Fly to cart row', await val('Fly to cart')==='Slow', await val('Fly to cart'));
    await go('Store'); await shot('store'); await tap('[data-opt-store="home"]'); await go('Store'); /* v3.74: folds it away again */ ok('Picking Home shows on the Store row', await val('Store')==='Home', await val('Store'));

    /* ── G. the search ── */
    await home(); await page.fill('#optSearch','meal slots'); await page.waitForTimeout(350); await shot('search');
    const f = await page.evaluate(vis=>{ const v=eval(vis); return { heads:[...document.querySelectorAll('.optsect')].filter(v).map(e=>e.dataset.sect), slots:v(document.querySelector('.optsw:has([data-opt-mealslots])')), smart:v(document.querySelector('.optsw:has([data-opt-smart])')), rows:[...document.querySelectorAll('.optgo')].filter(v).length }; }, vis);
    ok('The search finds Meal slots from the first screen, under its section', f.slots && !f.smart && f.rows===0 && f.heads.join()==='Planning', JSON.stringify(f));
    await page.fill('#optSearch','history'); await page.waitForTimeout(300); ok('…and a setting on a page inside a page', await page.locator('.histlist').isVisible(), '');
    await page.fill('#optSearch','meal slots'); await page.waitForTimeout(300); await tap('.optsect[data-sect="Planning"]');
    ok('A found section opens its page, with the search over', await title()==='Planning' && await page.locator('#optShareIn').isVisible(), await title());

    /* ── H. the styles and Advanced look belong to Look ── */
    await home(); await open('Look'); ok('The styles are on Look, no page of their own (SUPERSEDED by v3.74: Manage styles was one)', await page.locator('#optStyles').count()===0 && await page.locator('#styleReset').isVisible(), '');
    await tap('#optLook'); await shot('advanced'); ok('Advanced look opens', await title()==='Advanced look', await title()); await back(); ok('…and goes back to Look', await title()==='Look', await title());
    await tap('#planNavS'); await require('./_recipe-form.js').week(page); await page.waitForTimeout(600); await openSettings(page); await page.waitForTimeout(600); ok('Leaving Settings and coming back, its first screen is within reach (SUPERSEDED by v4.09: the gear opens the page you were on, see v409.js, and ‹ goes up from there)', await title()==='Settings', await title());

    /* ── I. a phone that had folded sections, dark, French, narrow ── */
    await mk(`localStorage.setItem("ml_optcoll", JSON.stringify(["Look","Help"])); localStorage.setItem("ml_theme","dark"); localStorage.setItem("ml_lang","fr");`, 360); await shot('fr-home');
    ok('A phone with sections folded before opens the same first screen, in French', await title()==='Réglages' && await page.locator('.optsect:visible').count()===SECTS.length, await title());
    const fr=[]; for(const p of PAGES){ await goPage(p); const x=await wide(); if(x.length) fr.push(p.join('/')+': '+x.join()); await shot('fr-'+p.join('-').toLowerCase().replace(/[^a-z]+/g,'-')); }
    ok('No page is wider than a 360px phone', fr.length===0, fr.join(' | '));
    await goPage(['Account','Leave or erase']); ok('A page inside a page is titled in French', await title()==='Quitter ou effacer', await title());
  }catch(e){ ok('the run got to the end', false, e.message.slice(0,300)); }
  ok('no console or page errors', errors.length===0, errors.slice(0,3).join(' | '));
  if(out){ try{ await page.screenshot({ path: out }); }catch(e){} }
  await browser.close();
  let f=0; for(const [n,c,x] of results){ if(!c) f++; console.log((c?'PASS  ':'FAIL  ')+n+(c?'':'  → '+x)); }
  console.log(`\n${results.length-f}/${results.length} passed`); process.exit(f?1:0);
})();
