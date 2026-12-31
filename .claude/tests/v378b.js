/* v3.78 — O, on calls: "some kind of alarm to ring at the same time when the time is finished", "I don't want to create scary alarms. More like
   the old style ... mechanical", "it's the kitchen stuff", "something softer that sounds more like the egg", "using 3 seconds ticking".

   WHAT THESE CHECKS HAVE TO PROVE, with the app's own Sound switch off and nothing in the cart:
   A. the tap that starts a timer is what starts the sound engine (an iPhone allows no other moment), silently, and the screen is kept on;
   B. at the end it is really heard, again and again, on whatever page the app is, until a tap on the bar or on the timer; then all is as before;
   C. a timer that ended while the phone was locked rings when the app is back, for ten minutes; later than that it only says so;
   D. two timers at once; a timer stopped early; an update that must not restart the app under a timer.

   SUPERSEDED by v3.81 (O: "can't hear timer when finished, I wasn't on silent"): the sound is an <audio> element's, as a phone plays music.
   The sound engine, all there was until then, comes in only when the element is refused or stands still (F). C did not ring at all. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: what the ⋯ held is reached where it is now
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
const EARS = `(()=>{ const E = window.__ears = { made:[], src:0, plays:[], els:[], tag:[], buzz:0, req:0, rel:0, an:null };
  const AC = window.AudioContext; window.AudioContext = class extends AC { constructor(...a){ super(...a); E.made.push(!!(navigator.userActivation && navigator.userActivation.isActive)); E.cx = this; } };
  const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function(...a){ if(this.buffer && this.buffer.length>1){ E.src++; E.at = [this.loopStart, this.loopEnd, ...a]; } return st.apply(this, a); };
  const cn = AudioNode.prototype.connect; AudioNode.prototype.connect = function(d, ...r){ if(d instanceof AudioDestinationNode){ if(!E.an || E.an.context!==this.context) E.an = this.context.createAnalyser(); E.an.fftSize = 32768; cn.call(this, E.an); } return cn.call(this, d, ...r); };
  /* the elements: each play, whether a tap allowed it, what the phone was told at that moment, and what is in the file where it is now */
  const Au = window.Audio; window.Audio = function(...a){ const el = new Au(...a); E.els.push(el); return el; };
  const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function(){ E.plays.push([!!navigator.userActivation.isActive, navigator.audioSession.type]); if(E.deny) return Promise.reject(new DOMException('no', 'NotAllowedError')); if(E.dead) return Promise.resolve(); return pl.call(this); };
  const files = new Map(); E.media = async()=>{ const el = E.els.find(x=>!x.paused && x.currentTime>0); if(!el) return 0; const t0 = el.currentTime; await new Promise(r=>setTimeout(r, 60)); if(el.paused || el.currentTime===t0) return 0;
    if(!files.has(el.src)) files.set(el.src, new DataView(await (await fetch(el.src)).arrayBuffer())); const v = files.get(el.src), at = Math.floor(el.currentTime*44100); let m = 0; for(let i=Math.max(0, at-6000);i<at+6000 && 46+2*i<v.byteLength;i++) m = Math.max(m, Math.abs(v.getInt16(44+2*i, true))); return m/32768; };
  E.engine = ()=>{ if(!E.an) return 0; const b = new Float32Array(E.an.fftSize); E.an.getFloatTimeDomainData(b); return b.reduce((m,x)=>Math.max(m, Math.abs(x)), 0); };
  E.loud = async()=>Math.max(E.engine(), await E.media());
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
  const page = await ctx.newPage(); await require('./_nav.js').mealPages(page); page.setDefaultTimeout(9000);
  page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
  page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
  await page.addInitScript(seed); await page.addInitScript(EARS);
  await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1600);
  const tap = async(sel, w)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(w||400); };
  const has = sel => page.evaluate(s=>!!document.querySelector(s), sel);
  const text = sel => page.evaluate(s=>{ const e=document.querySelector(s); return e ? e.textContent.replace(/\s+/g,' ').trim() : ''; }, sel);
  const cdp = await ctx.newCDPSession(page), inset = async(top, bottom)=>{ await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets:{ top, bottom } }); await page.waitForTimeout(300); };
  const ears = () => page.evaluate(()=>{ const E=window.__ears; return { made:E.made, src:E.src, plays:E.plays.length, last:E.plays[E.plays.length-1]||null, on:E.els.some(x=>!x.paused), t:E.els[0] ? E.els[0].currentTime : 0, tag:navigator.audioSession.type, buzz:E.buzz, awake:E.req-E.rel, state:E.cx ? E.cx.state : '' }; });
  /* the loudest moment within a few seconds */
  const loud = async ms => { let m=0; for(let i=0;i<ms/250;i++){ m=Math.max(m, await page.evaluate(()=>window.__ears.loud())); await page.waitForTimeout(250); } return Math.round(m*1000)/1000; };
  const bar = () => page.evaluate(()=>{ const b=document.querySelector('#timerBar .tbar'); if(!b) return null; const r=b.getBoundingClientRect(), h=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
    return { b:[...b.querySelectorAll('b')].map(x=>x.textContent), s:[...b.querySelectorAll('small')].map(x=>x.textContent), stop:b.querySelector('.tbstop').textContent, free:!!h && b.contains(h), h:Math.round(r.height), under:Math.round(innerHeight-r.bottom), side:r.left>=0 && r.right<=innerWidth, fg:getComputedStyle(b).color, bg:getComputedStyle(b).backgroundColor }; });
  let now = new Date(2026, 11, 24, 12, 0, 0).getTime(); const pass_ = async sec => { now += sec*1000; await ctx.clock.setFixedTime(new Date(now)); await page.waitForTimeout(900); };
  const TICKS = +/TICKS = ([\d.]+)/.exec(require('fs').readFileSync(path.join(__dirname, '../../js/alarm.js'), 'utf8'))[1];   // how long it ticks: O's number
  const T6 = '.ptimer[data-ptimer="360"]', T20 = '.ptimer[data-ptimer="1200"]';
  try{
    await inset(59, 34); await tap('#planNav, #pvRecipes', 800); await RF.toWeek(page);
    await tap('.pchip[data-pchip="2026-12-24|p1"]', 700); await tap('#ppMethod');
    /* SUPERSEDED by v3.88 (O: "when on methods, make sure the screen stays on as well"): the method is open all through these checks, so the screen is
       kept on, timer or not. That it may sleep once nothing asks for it is checked on Ingredients, below. */
    const e0 = await ears(); ok('before any timer: no sound, and the screen is kept on for the method', e0.made.length===0 && e0.plays===0 && e0.awake===1, JSON.stringify(e0));

    /* ── A. the tap that starts it ────────────────────────────────────── */
    await tap(T6, 700); const a1 = await ears();
    ok('the tap that starts a timer lets the sound play later: the element, and the engine behind it', a1.plays===1 && a1.last[0]===true && a1.made.length===1 && a1.made[0]===true && a1.state==='suspended', JSON.stringify(a1));
    ok('…silently, and music on the phone is left alone', a1.src===0 && a1.last[1]==='ambient' && a1.tag==='auto' && !a1.on && await loud(500)===0, JSON.stringify(a1));
    ok('…and the screen is kept on, on Plan, with nothing in the cart', a1.awake===1, JSON.stringify(a1));
    await pass_(300); ok('while it counts nothing rings', !(await ears()).on && !(await bar()) && /1:00/.test(await text(T6)), await text(T6));

    /* ── B. it rings until it is tapped ───────────────────────────────── */
    await pass_(60-TICKS-.4); const k1 = await ears(), kl = await loud(TICKS*1000); if(out) await page.screenshot({ path:shot('ticks') });
    ok('in the last seconds it ticks, and no bar yet', k1.on && k1.src===0 && k1.tag==='playback' && kl>0.004 && kl<0.3 && !(await bar()) && /0:0\d/.test(await text(T6)), JSON.stringify([k1,kl]));
    ok('…from the start of the sound, so that the bell falls on zero', k1.t<TICKS, JSON.stringify(k1));
    await page.waitForTimeout(1000); await pass_(TICKS+1); const b1 = await bar(), r1 = await ears(), l1 = await loud(3000);
    if(out) await page.screenshot({ path:shot('ring') });
    ok('at the end a bar says which timer, and which step', !!b1 && b1.b.join()==='Timer done: 6 minutes' && b1.s.join()==='Boil the eggs for 6 minutes.' && b1.stop==='Stop', JSON.stringify(b1));
    ok('…on top of everything, clear of the home bar, big enough for a wet thumb', !!b1 && b1.free && b1.h>=72 && b1.under>=34 && b1.side, JSON.stringify(b1));
    ok('…it is heard, with the app\'s Sound off', await page.evaluate(()=>localStorage.getItem('ml_sound')!=='1') && l1>0.05 && l1<=1, 'peak '+l1);
    ok('…also with the silent switch on, where the phone allows it, and the phone buzzes', r1.tag==='playback' && r1.buzz>=1, JSON.stringify(r1));
    await page.waitForTimeout(7000); const r2 = await ears(), l2 = await loud(4500); ok('…again and again', l2>0.05 && r2.plays>r1.plays && r2.src===0 && r2.buzz>r1.buzz+1 && r2.awake===1, JSON.stringify([l2,r1,r2]));
    ok('the timer itself says Done', /Done/.test(await text(T6)), await text(T6));
    /* v3.90 (O, on the iPhone: "I want the ringing to repeat, not the tik toking. Have a small pause between the ringing"): the repeats are a file with no ticking in it, gone round by the element itself */
    const rp = await page.evaluate(async()=>{ const el=window.__ears.els[0], v=new DataView(await (await fetch(el.src)).arrayBuffer()), n=(v.byteLength-44)/2, peak=(a,b)=>{ let m=0; for(let i=Math.floor(a*44100);i<Math.min(n,b*44100);i++) m=Math.max(m, Math.abs(v.getInt16(44+2*i, true))/32768); return m; };
      const len=n/44100, L=[]; for(let t=0;t<len-.05;t+=.1) L.push(peak(t, t+.1)); let q=0; while(q<L.length && L[L.length-1-q]<.01) q++; const back=[]; let last=el.currentTime, src=el.src, same=true; for(let i=0;i<110;i++){ await new Promise(r=>setTimeout(r,100)); if(el.src!==src) same=false; if(el.currentTime<last) back.push(el.currentTime); last=el.currentTime; }
      return { loop:el.loop, len:Math.round(len*10)/10, start:Math.round(peak(0,.1)*100)/100, weakest:Math.round(Math.min(...L.slice(0,33))*100)/100, quiet:q/10, rounds:back.length, same, paused:el.paused }; });
    ok('what repeats is the bell alone: it rings from its first moment, with no ticking before it', rp.loop && rp.start>.1 && rp.weakest>.1 && rp.len>4 && rp.len<5, JSON.stringify(rp));
    ok('…with a small pause, about a second, before it rings again', rp.quiet>=.7 && rp.quiet<=1.3, JSON.stringify(rp));
    ok('…round after round, never back to the ticking', rp.rounds>=2 && rp.same && !rp.paused, JSON.stringify(rp));
    await RF.closeSheets(page); await page.evaluate(()=>document.querySelector('#pvRecipes').click()); /* the bar that rings is over the tabs (v3.78), so not by a tap */ await page.waitForTimeout(700);
    const r3 = await loud(4500), b2 = await bar();
    if(out) await page.screenshot({ path:shot('elsewhere') }); ok('it goes on after the recipe is closed, on another page', !!b2 && b2.free && r3>0.05, JSON.stringify([b2,r3]));
    await tap('#timerBar .tbar', 500); const s1 = await ears(); await page.waitForTimeout(3800); const s2 = await ears();
    ok('a tap on the bar stops it for good', !(await bar()) && !s1.on && !s2.on && s2.plays===s1.plays && s2.buzz===s1.buzz, JSON.stringify([s1,s2]));
    ok('…and the phone is as it was: its own sound setting, the screen may sleep, the engine rests', s2.tag==='auto' && s2.awake===0 && s2.state==='suspended', JSON.stringify(s2));
    if(!(await has('#pvWeek'))) await tap('#planNav, #pvRecipes', 800); await RF.toWeek(page); await tap('.pchip[data-pchip="2026-12-24|p1"]', 700); await tap('#ppMethod');
    ok('back on the recipe the timer still says Done, and a tap clears it', /Done/.test(await text(T6)) && (await tap(T6, 400), /6 minutes/.test(await text(T6))) && !(await bar()), await text(T6));
    await tap(T6, 500); await pass_(361); const c1 = await ears(); await tap(T6, 600); const c2 = await ears(); await page.waitForTimeout(3600); const c3 = await ears();
    ok('a second time, with the same element: a tap on the timer itself stops it too', c1.tag==='playback' && c1.on && c1.made.length===1 && !(await bar()) && !c3.on && c3.plays===c2.plays && c3.tag==='auto' && c3.awake===1 && /6 minutes/.test(await text(T6)), JSON.stringify([c1,c2,c3]));

    /* the phone stops the sound (a call, a lock) and gives it back */
    await tap(T6, 500); await pass_(361); await page.waitForTimeout(1500); await page.evaluate(()=>window.__ears.els[0].pause()); const h0 = await ears(); await page.waitForTimeout(2600); const h1 = await ears();
    ok('stopped by the phone while it rings: it goes on by itself', !h0.on && h1.on && h1.src===0 && await loud(4500)>0.05, JSON.stringify([h0,h1])); await tap('#timerBar .tbar', 400); await tap(T6, 300);

    /* ── C. it ended while the phone was locked ───────────────────────── */
    await tap(T6, 500); await pass_(360+240); const w1 = await ears(), wb = await bar();
    ok('ended four minutes ago, while the phone was locked: it rings when the app is back', w1.on && !!wb && wb.stop==='Stop' && await loud(4500)>0.05, JSON.stringify([w1,wb])); await tap('#timerBar .tbar', 400); await tap(T6, 300);
    await tap(T6, 500); const d0 = await ears(); await pass_(360+900); const d1 = await ears(), b3 = await bar();
    ok('ended fifteen minutes ago: the bar says so, with OK, and nothing rings', !!b3 && b3.b.join()==='Timer done: 6 minutes' && b3.stop==='OK' && !d1.on && d1.plays===d0.plays && d1.tag==='auto' && d1.awake===1, JSON.stringify([b3,d0,d1]));
    await tap('#timerBar .tbar', 400); ok('…a tap puts the bar away', !(await bar())); await tap(T6, 300);

    /* ── the ticking stopped: by a tap, and for another timer that is close behind ── */
    await tap(T6, 300); await pass_(360-TICKS); const t1 = await ears(); await tap(T6, 700); const t2 = await ears();
    ok('a tap while it ticks stops it', t1.tag==='playback' && t2.tag==='auto' && t2.awake===1 && !(await bar()), JSON.stringify([t1,t2]));

    await tap(T20, 300); await pass_(837); await tap(T6, 300); await pass_(360-TICKS); await tap(T6, 300); const n0 = await ears(); await pass_(3); const n1 = await ears();
    ok('…and the one close behind it still ticks', n0.tag==='auto' && n1.tag==='playback', JSON.stringify([n0,n1])); await tap(T20, 400);

    /* ── only a moment left when the app looks: it joins in part-way ── */
    await tap(T6, 300); await pass_(359.5); const j = await ears(); ok('half a second left: it joins in near the bell, not at the first tick', j.on && j.t>2.4 && j.t<5, JSON.stringify(j)); await tap(T6, 400);

    /* ── D. two at once, one stopped early, an update ─────────────────── */
    await tap(T6, 300); await tap(T20, 300); await tap(T6, 400); const f1 = await ears(); await tap(T20, 400); const f2 = await ears();
    ok('stopped early: the screen stays on for the other, and nothing rings', f1.awake===1 && f2.awake===1 && !f2.on && f2.plays===f1.plays && f2.tag==='auto' && !(await bar()), JSON.stringify([f1,f2]));
    await tap(T20, 300); await pass_(840); await tap(T6, 300); await pass_(361); const g = await bar(); if(out) await page.screenshot({ path:shot('two') });
    ok('two that end together share one bar', !!g && g.b.length===2 && g.stop==='Stop' && g.free, JSON.stringify(g)); await tap('#timerBar .tbar', 400); const g2 = await ears(); await page.waitForTimeout(3500);
    ok('…and one tap', !(await bar()) && (await ears()).plays===g2.plays && !g2.on && g2.awake===1, JSON.stringify(g2)); await tap('.rptabs [id$="Ing"]', 500); ok('with no timer and the method closed, the screen may sleep', (await ears()).awake===0, JSON.stringify(await ears())); await tap('.rptabs [id$="Method"]', 500); await tap(T6, 300); await tap(T20, 300);
    let loads = 0; page.on('load', ()=>loads++);
    await ctx.route('**/index.html', r => r.request().resourceType()==='fetch' ? r.fulfill({ status:200, contentType:'text/html', body:'<script src="js/app.js?v=9.99"></script>' }) : r.continue());
    const away = async()=>{ await page.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange')); }); await pass_(90);
      await page.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); document.dispatchEvent(new Event('visibilitychange')); }).catch(()=>{}); await page.waitForTimeout(1500); };
    await tap(T20, 300); await away(); ok('an update found while a timer counts waits for it', loads===0 && /18:30/.test(await text(T20)), loads+' '+await text(T20));
    await tap(T20, 300); await away(); ok('…with no timer it goes ahead, as before', loads>=1, String(loads));

    /* ── E. the ticks cannot be read; the sound file does not come ── */
    for(const [name, how] of [['the ticks cannot be read', ()=>page.evaluate(()=>{ OfflineAudioContext.prototype.decodeAudioData = AudioContext.prototype.decodeAudioData = ()=>Promise.reject(new Error('no')); })], ['the sound file does not come', ()=>ctx.route('**/js/eggtimer.js*', r=>r.abort())]]){
      await page.reload({ waitUntil:'domcontentloaded' }); await page.waitForTimeout(1600); await how(); await RF.toWeek(page);
      await tap('.pchip[data-pchip="2026-12-24|p1"]', 700); await tap('#ppMethod'); await tap(T6, 700); await pass_(361); const l = await loud(3000);
      ok(name+': the bell still rings, and stops', l>0.05 && !!(await bar()) && (await tap('#timerBar .tbar', 400), !(await bar())), String(l)); }
    await ctx.unroute('**/js/eggtimer.js*');

    /* ── F. the element is refused, or says yes and stands still: the engine rings instead; and the test in Settings ── */
    for(const [name, how] of [['the phone refuses the element', 'deny'], ['the element says yes and stands still', 'dead']]){
      await page.reload({ waitUntil:'domcontentloaded' }); await page.waitForTimeout(1600); await RF.toWeek(page);
      await tap('.pchip[data-pchip="2026-12-24|p1"]', 700); await tap('#ppMethod'); await tap(T6, 900); await page.evaluate(k=>{ window.__ears[k] = true; }, how); await pass_(361); await page.waitForTimeout(900);
      const l = await loud(4500), q = await ears(); ok(name+': the engine rings instead', l>0.05 && q.src===1 && q.state==='running' && !q.on, JSON.stringify([l,q]));
      const lp = await page.evaluate(()=>window.__ears.at.slice(0,2)); ok('…the bell and the pause again and again, not the ticking', lp[0]>TICKS-.3 && lp[1]-lp[0]>4 && lp[1]-lp[0]<5, JSON.stringify(lp));
      await tap('#timerBar .tbar', 400); const q2 = await ears(); ok('…and stops', !(await bar()) && q2.tag==='auto' && q2.state==='suspended', JSON.stringify(q2)); }
    for(const deny of [false, true]){
      await page.reload({ waitUntil:'domcontentloaded' }); await page.waitForTimeout(1600); await openSettings(page); await page.waitForTimeout(700);
      if(!(await page.locator('#optTimerTest').isVisible().catch(()=>false))){ await page.locator('[data-optgo="Planning"], .optgo', { hasText:'Planning' }).first().click(); await page.waitForTimeout(600); }
      await tap('#optTimerTest', 600); const x0 = await text('#tmrSay'); if(deny) await page.evaluate(()=>{ const E=window.__ears; E.deny = true; E.cx.resume = ()=>Promise.reject(new Error('no')); });
      await pass_(5.5); await page.waitForTimeout(6500); const x1 = await text('#tmrSay'), q = await ears(); if(out) await page.screenshot({ path:shot('test-'+(deny?'no':'yes')) });
      if(!deny) ok('Settings, Test: it says what will happen, rings, and says that the phone plays it', /rings in 5 seconds/.test(x0) && /says it is playing/.test(x1) && /media/.test(x1) && q.on && !!(await bar()), JSON.stringify([x0,x1,q]));
      else ok('…and says so when the phone refuses, with its reason', /did not play it/.test(x1) && /NotAllowedError/.test(x1), x1);
      await tap('#timerBar .tbar', 400); }
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,300)); if(out) await page.screenshot({ path:shot('stopped') }).catch(()=>{}); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(c||!x?'':'   '+x)); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
