/* v3.78 — O, on calls: "some kind of alarm to ring at the same time when the time is finished", "I don't want to create scary alarms. More like
   the old style ... mechanical", "it's the kitchen stuff", "something softer that sounds more like the egg", "using 3 seconds ticking".

   WHAT THESE CHECKS HAVE TO PROVE, with the app's own Sound switch off and nothing in the cart:
   A. the tap that starts a timer is what starts the sound engine (an iPhone allows no other moment), silently, and the screen is kept on;
   B. at the end it is really heard, again and again, on whatever page the app is, until a tap on the bar or on the timer; then all is as before;
   C. a timer that ended while the phone was locked says so when the app is back, and does not ring late;
   D. two timers at once; a timer stopped early; an update that must not restart the app under a timer. */
const path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const RF = require('./_recipe-form.js');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAACAAIBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';
const many = (n, f) => Array.from({ length:n }, (_, i) => f(i+1));
const STEW = { id:"r1", name:"Egg stew", emoji:"", servings:4, course:"main", src:"", pic:JPG, ing:many(4, i=>({ name:"spice "+i, cat:"others", qty:1, weight:i+" g" })),
  steps:["Boil the eggs for 6 minutes.", "Stir, then simmer for 20 minutes on a low heat, so that nothing catches on the bottom of the pot.", "Serve."] };
/* what the page asks of the phone: the sound engine (and how loud it really is), the vibration, the screen lock, the silent-switch setting */
const EARS = `(()=>{ const E = window.__ears = { made:[], src:0, tag:[], buzz:0, req:0, rel:0, an:null };
  const AC = window.AudioContext; window.AudioContext = class extends AC { constructor(...a){ super(...a); E.made.push(!!(navigator.userActivation && navigator.userActivation.isActive)); E.cx = this; } };
  const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function(...a){ if(this.buffer && this.buffer.length>1){ E.src++; E.at = [this.loopStart, this.loopEnd, ...a]; } return st.apply(this, a); };
  const cn = AudioNode.prototype.connect; AudioNode.prototype.connect = function(d, ...r){ if(d instanceof AudioDestinationNode){ if(!E.an || E.an.context!==this.context) E.an = this.context.createAnalyser(); E.an.fftSize = 32768; cn.call(this, E.an); } return cn.call(this, d, ...r); };
  E.loud = ()=>{ if(!E.an) return 0; const b = new Float32Array(E.an.fftSize); E.an.getFloatTimeDomainData(b); return b.reduce((m,x)=>Math.max(m, Math.abs(x)), 0); };
  let type = 'auto'; Object.defineProperty(navigator, 'audioSession', { configurable:true, value:{ get type(){ return type; }, set type(v){ type = v; E.tag.push(v); } } });
  Object.defineProperty(navigator, 'vibrate', { configurable:true, value:()=>{ E.buzz++; return true; } });
  Object.defineProperty(navigator, 'wakeLock', { configurable:true, value:{ request:async()=>{ E.req++; const f=[]; return { addEventListener:(n,g)=>f.push(g), release:async()=>{ E.rel++; f.forEach(g=>g()); } }; } } });
})();`;
const seed = `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    plan:{ days:{ "2026-12-24":[{ id:"p1", kind:"recipe", name:"Egg stew", emoji:"", cat:"", rid:"r1", slot:"dinner", serves:0 }] }, saved:[], recipes:${JSON.stringify([STEW])} } }));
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
  await page.addInitScript(seed); await page.addInitScript(EARS);
  await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1600);
  const tap = async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||400); };
  const has = sel => page.evaluate(s=>!!document.querySelector(s), sel);
  const text = sel => page.evaluate(s=>{ const e=document.querySelector(s); return e ? e.textContent.replace(/\s+/g,' ').trim() : ''; }, sel);
  const cdp = await ctx.newCDPSession(page), inset = async(top, bottom)=>{ await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets:{ top, bottom } }); await page.waitForTimeout(300); };
  const ears = () => page.evaluate(()=>{ const E=window.__ears; return { made:E.made, src:E.src, tag:navigator.audioSession.type, buzz:E.buzz, awake:E.req-E.rel, state:E.cx ? E.cx.state : '' }; });
  /* the loudest moment within a few seconds */
  const loud = async ms => { let m=0; for(let i=0;i<ms/250;i++){ m=Math.max(m, await page.evaluate(()=>window.__ears.loud())); await page.waitForTimeout(250); } return Math.round(m*1000)/1000; };
  const bar = () => page.evaluate(()=>{ const b=document.querySelector('#timerBar .tbar'); if(!b) return null; const r=b.getBoundingClientRect(), h=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
    return { b:[...b.querySelectorAll('b')].map(x=>x.textContent), s:[...b.querySelectorAll('small')].map(x=>x.textContent), stop:b.querySelector('.tbstop').textContent, free:!!h && b.contains(h), h:Math.round(r.height), under:Math.round(innerHeight-r.bottom), side:r.left>=0 && r.right<=innerWidth, fg:getComputedStyle(b).color, bg:getComputedStyle(b).backgroundColor }; });
  let now = new Date(2026, 11, 24, 12, 0, 0).getTime(); const pass_ = async sec => { now += sec*1000; await ctx.clock.setFixedTime(new Date(now)); await page.waitForTimeout(900); };
  const TICKS = +/TICKS = ([\d.]+)/.exec(require('fs').readFileSync(path.join(__dirname, '../../js/alarm.js'), 'utf8'))[1];   // how long it ticks: O's number
  const T6 = '.ptimer[data-ptimer="360"]', T20 = '.ptimer[data-ptimer="1200"]';
  try{
    await inset(59, 34); await tap('#planNav, #planNavP', 800); await RF.toWeek(page);
    await tap('.pchip[data-pchip="2026-12-24|p1"]', 700); await tap('#ppMethod');
    const e0 = await ears(); ok('before any timer: no sound engine, and the screen may sleep', e0.made.length===0 && e0.awake===0, JSON.stringify(e0));

    /* ── A. the tap that starts it ────────────────────────────────────── */
    await tap(T6, 700); const a1 = await ears();
    ok('the tap that starts a timer starts the sound engine', a1.made.length===1 && a1.made[0]===true && a1.state==='running', JSON.stringify(a1));
    ok('…silently, and music on the phone is left alone', a1.src===0 && a1.tag==='auto' && await loud(500)===0, JSON.stringify(a1));
    ok('…and the screen is kept on, on Plan, with nothing in the cart', a1.awake===1, JSON.stringify(a1));
    await pass_(300); ok('while it counts nothing rings', (await ears()).src===0 && !(await bar()) && /1:00/.test(await text(T6)), await text(T6));

    /* ── B. it rings until it is tapped ───────────────────────────────── */
    await pass_(60-TICKS-.4); const k1 = await ears(), kl = await loud(TICKS*1000); if(out) await page.screenshot({ path:shot('ticks') });
    ok('in the last seconds it ticks, and no bar yet', k1.src===1 && k1.tag==='playback' && kl>0.004 && kl<0.3 && !(await bar()) && /0:0\d/.test(await text(T6)), JSON.stringify([k1,kl]));
    const sum = await page.evaluate(()=>window.__ears.at); ok('…the bell itself after the ticks, then over and over', sum[0]>=TICKS && sum[1]-sum[0]>3 && sum[1]-sum[0]<5 && Math.abs((sum[0]-sum[3])-TICKS)<0.01, JSON.stringify(sum));
    await page.waitForTimeout(1000); await pass_(TICKS+1); const b1 = await bar(), r1 = await ears(), l1 = await loud(3000);
    if(out) await page.screenshot({ path:shot('ring') });
    ok('at the end a bar says which timer, and which step', !!b1 && b1.b.join()==='Timer done: 6 minutes' && b1.s.join()==='Boil the eggs for 6 minutes.' && b1.stop==='Stop', JSON.stringify(b1));
    ok('…on top of everything, clear of the home bar, big enough for a wet thumb', !!b1 && b1.free && b1.h>=72 && b1.under>=34 && b1.side, JSON.stringify(b1));
    ok('…it is heard, with the app\'s Sound off', await page.evaluate(()=>localStorage.getItem('ml_sound')!=='1') && l1>0.05 && l1<=1, 'peak '+l1);
    ok('…also with the silent switch on, where the phone allows it, and the phone buzzes', r1.tag==='playback' && r1.buzz>=1, JSON.stringify(r1));
    await page.waitForTimeout(7000); const r2 = await ears(), l2 = await loud(4500); ok('…again and again', l2>0.05 && r2.src===1 && r2.buzz>r1.buzz+1 && r2.awake===1, JSON.stringify([l2,r1,r2]));
    ok('the timer itself says Done', /Done/.test(await text(T6)), await text(T6));
    await RF.closeSheets(page); await tap('#pvRecipes', 700);
    const r3 = await loud(4500), b2 = await bar();
    if(out) await page.screenshot({ path:shot('elsewhere') }); ok('it goes on after the recipe is closed, on another page', !!b2 && b2.free && r3>0.05, JSON.stringify([b2,r3]));
    await tap('#timerBar .tbar', 500); const s1 = await ears(); await page.waitForTimeout(3800); const s2 = await ears();
    ok('a tap on the bar stops it for good', !(await bar()) && s2.src===s1.src && s2.buzz===s1.buzz, JSON.stringify([s1,s2]));
    ok('…and the phone is as it was: its own sound setting, the screen may sleep, the engine rests', s2.tag==='auto' && s2.awake===0 && s2.state==='suspended', JSON.stringify(s2));
    if(!(await has('#pvWeek'))) await tap('#planNav, #planNavP', 800); await RF.toWeek(page); await tap('.pchip[data-pchip="2026-12-24|p1"]', 700); await tap('#ppMethod');
    ok('back on the recipe the timer still says Done, and a tap clears it', /Done/.test(await text(T6)) && (await tap(T6, 400), /6 minutes/.test(await text(T6))) && !(await bar()), await text(T6));
    await tap(T6, 500); await pass_(361); const c1 = await ears(); await tap(T6, 600); const c2 = await ears(); await page.waitForTimeout(3600); const c3 = await ears();
    ok('a second time, with the same engine: a tap on the timer itself stops it too', c1.tag==='playback' && c1.made.length===1 && !(await bar()) && c3.src===c2.src && c3.tag==='auto' && c3.awake===0 && /6 minutes/.test(await text(T6)), JSON.stringify([c1,c2,c3]));

    /* the phone holds the sound back (a call, a lock): nothing piles up, and it is heard as soon as it may be */
    await tap(T6, 500); await page.evaluate(()=>{ const c=window.__ears.cx; window.__hold=true; const r=c.resume.bind(c); c.resume=()=>window.__hold ? Promise.reject(new Error('no')) : r(); return c.suspend(); });
    await pass_(361); const h0 = await ears(); await page.waitForTimeout(3200); const h1 = await ears(), hb = await bar();
    await page.evaluate(()=>{ window.__hold=false; }); await page.waitForTimeout(3600); const h2 = await ears(), hl = await loud(3000);
    ok('held back by the phone: the bar shows, nothing piles up', !!hb && h1.src===h0.src && h1.state==='suspended' && h1.buzz>h0.buzz, JSON.stringify([h0,h1])); ok('…and it rings as soon as it may', h2.state==='running' && hl>0.05 && hl<=1, JSON.stringify([h2,hl]));
    await tap('#timerBar .tbar', 400); await tap(T6, 300);

    /* ── C. it ended while the phone was locked ───────────────────────── */
    await tap(T6, 500); const d0 = await ears(); await pass_(360+600); const d1 = await ears(), b3 = await bar();
    ok('ended ten minutes ago: the bar says so, with OK, and nothing rings', !!b3 && b3.b.join()==='Timer done: 6 minutes' && b3.stop==='OK' && d1.src===d0.src && d1.tag==='auto' && d1.awake===0, JSON.stringify([b3,d0,d1]));
    await tap('#timerBar .tbar', 400); ok('…a tap puts the bar away', !(await bar())); await tap(T6, 300);

    /* ── the ticking stopped: by a tap, and for another timer that is close behind ── */
    await tap(T6, 300); await pass_(360-TICKS); const t1 = await ears(); await tap(T6, 700); const t2 = await ears();
    ok('a tap while it ticks stops it', t1.tag==='playback' && t2.tag==='auto' && t2.awake===0 && !(await bar()), JSON.stringify([t1,t2]));

    await tap(T20, 300); await pass_(837); await tap(T6, 300); await pass_(360-TICKS); await tap(T6, 300); const n0 = await ears(); await pass_(3); const n1 = await ears();
    ok('…and the one close behind it still ticks', n0.tag==='auto' && n1.tag==='playback', JSON.stringify([n0,n1])); await tap(T20, 400);

    /* ── only a moment left when the app looks: it joins in part-way ── */
    await tap(T6, 300); await pass_(359.5); const j = await page.evaluate(()=>window.__ears.at); ok('half a second left: the last half second of ticks, then the bell', Math.abs((j[0]-j[3])-.5)<0.01, JSON.stringify(j)); await tap(T6, 400);

    /* ── D. two at once, one stopped early, an update ─────────────────── */
    await tap(T6, 300); await tap(T20, 300); await tap(T6, 400); const f1 = await ears(); await tap(T20, 400); const f2 = await ears();
    ok('stopped early: the screen stays on for the other, then may sleep, and nothing rings', f1.awake===1 && f2.awake===0 && f2.src===f1.src && f2.tag==='auto' && !(await bar()), JSON.stringify([f1,f2]));
    await tap(T20, 300); await pass_(840); await tap(T6, 300); await pass_(361); const g = await bar(); if(out) await page.screenshot({ path:shot('two') });
    ok('two that end together share one bar', !!g && g.b.length===2 && g.stop==='Stop' && g.free, JSON.stringify(g)); await tap('#timerBar .tbar', 400); const g2 = await ears(); await page.waitForTimeout(3500);
    ok('…and one tap', !(await bar()) && (await ears()).src===g2.src && g2.awake===0, JSON.stringify(g2)); await tap(T6, 300); await tap(T20, 300);
    let loads = 0; page.on('load', ()=>loads++);
    await ctx.route('**/index.html', r => r.request().resourceType()==='fetch' ? r.fulfill({ status:200, contentType:'text/html', body:'<script src="js/app.js?v=9.99"></script>' }) : r.continue());
    const away = async()=>{ await page.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange')); }); await pass_(90);
      await page.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); document.dispatchEvent(new Event('visibilitychange')); }).catch(()=>{}); await page.waitForTimeout(1500); };
    await tap(T20, 300); await away(); ok('an update found while a timer counts waits for it', loads===0 && /18:30/.test(await text(T20)), loads+' '+await text(T20));
    await tap(T20, 300); await away(); ok('…with no timer it goes ahead, as before', loads>=1, String(loads));

    /* ── E. the ticks cannot be read; the sound file does not come ── */
    for(const [name, how] of [['the ticks cannot be read', ()=>page.evaluate(()=>{ AudioContext.prototype.decodeAudioData = ()=>Promise.reject(new Error('no')); })], ['the sound file does not come', ()=>ctx.route('**/js/eggtimer.js*', r=>r.abort())]]){
      await page.reload({ waitUntil:'domcontentloaded' }); await page.waitForTimeout(1600); await how(); await tap('#planNav, #planNavP', 800); await RF.toWeek(page);
      await tap('.pchip[data-pchip="2026-12-24|p1"]', 700); await tap('#ppMethod'); await tap(T6, 700); await pass_(361); const l = await loud(3000);
      ok(name+': the bell still rings, and stops', l>0.05 && !!(await bar()) && (await tap('#timerBar .tbar', 400), !(await bar())), String(l)); }
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,300)); if(out) await page.screenshot({ path:shot('stopped') }).catch(()=>{}); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(c||!x?'':'   '+x)); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
