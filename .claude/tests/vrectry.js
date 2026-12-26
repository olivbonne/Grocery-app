/* The recording test (O, 26 December 2026: "it'd be good to do a test") — js/rectry.js, with a made-up microphone that beeps. It has no
   version in its name because it goes away with the trial.

   WHAT THESE CHECKS HAVE TO PROVE:
   - a phone without the code sees nothing of it: no row in Settings, no file of it run, no microphone asked for, nothing sent; a search
     for something else is a search;
   - the four words typed in the Settings search open it only when the server says yes; a wrong code says so and leaves nothing behind;
   - Record really records: a sound of the right length and kind leaves for the server, with the code, only after Record and Stop, and the
     microphone is let go each time; what was heard is shown, and nothing reaches the list;
   - the steps are ticked by what happened: a first recording and its words, a second recording in the same opening, one after a reload, for which the test comes back
     by itself; closing it stops that, and its row under Help › Diagnostics brings it back;
   - silence is not sent; a refused microphone, a server that fails and the app being left each say so in words, and no wait stays;
   - it fits an iPhone's width, in English and in French. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const CODE = 'alpha bravo charlie delta', HEARD = 'Two litres of milk, six eggs and a brown onion.';
const SEED = `(() => { if(localStorage.getItem("ml_seeded")) return; localStorage.setItem("ml_seeded","1");
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"i1",name:"milk",qty:1,cat:"fresh",sub:"",weight:"",note:"",where:"",checked:false,by:"O"}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", plan:{ days:{}, saved:[], recipes:[] } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_jk_v101","key9");
  localStorage.setItem("ml_shop","0"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1"); })();
  (() => { const md = navigator.mediaDevices, real = md.getUserMedia.bind(md); window.__asked = 0; window.__tracks = [];
    md.getUserMedia = async c => { window.__asked++; if(window.__mic==="no") throw new DOMException("x", "NotAllowedError");
      if(window.__mic==="silent"){ const cx = new AudioContext(), d = cx.createMediaStreamDestination(), o = cx.createOscillator(), g = cx.createGain(); g.gain.value = 0; o.connect(g); g.connect(d); o.start(); window.__tracks.push(...d.stream.getTracks()); return d.stream; }
      const s = await real(c); window.__tracks.push(...s.getTracks()); return s; }; })();`;

(async () => {
  const [port,out]=process.argv.slice(2); const shot = n => out ? out.replace(/\.png$/, '-'+n+'.png') : '';
  const errors=[]; let calls=[], mode='';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args:['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const mk = async lang => {
    const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true, permissions:['microphone'] });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    await ctx.route('**/api/voice', async r => { let b={}; try{ b=JSON.parse(r.request().postData()||'{}'); }catch(e){} calls.push(b);
      const send=(st,x)=>r.fulfill({ status:st, contentType:'application/json', body:JSON.stringify(x) });
      if(b.code!==CODE) return send(403, { error:'x', code:'trial' });
      if(b.check) return send(200, { ok:true });
      if(mode==='quota') return send(502, { error:'x', code:'quota' });
      return send(200, { text:HEARD, ms:700 }); });
    const page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(SEED); if(lang) await page.addInitScript(l=>localStorage.setItem('ml_lang', l), lang);
    const go = async()=>{ await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await page.waitForSelector('.nav, #setNav, #planNav', { state:'attached' }); await page.waitForTimeout(900); };
    const settings = async()=>{ await page.locator('#setNav, #setNavP, #setNavS').first().click(); await page.waitForSelector('#optSearch'); await page.waitForTimeout(400); };
    const search = async v => { await page.fill('#optSearch', v); await page.press('#optSearch', 'Enter'); };
    const rec = async ms => { await page.click('#rtGo'); await page.waitForSelector('#rtState'); await page.waitForTimeout(ms||1300); await page.click('#rtGo'); await page.waitForSelector('#rtLast', { timeout:15000 }); };
    const see = ()=>page.evaluate(()=>{ const q=s=>((document.querySelector(s)||{}).textContent||'').replace(/\s+/g,' ').trim(), sh=document.querySelector('#rtSheet');
      return { last:q('#rtLast'), next:q('#rtNext'), steps:[...document.querySelectorAll('#rtSteps [data-ok]')].map(x=>x.dataset.ok).join(''), wait:q('#rtWait'), over:sh ? sh.scrollWidth-sh.clientWidth : -1,
        live:window.__tracks.filter(x=>x.readyState==='live').length, asked:window.__asked, kept:localStorage.getItem('ml_rectry'), items:JSON.parse(localStorage.getItem('ml_cache_v101')).items.length }; });
    await go(); return { ctx, page, go, settings, search, rec, see };
  };
  try{
    const A = await mk(), p = A.page; await A.settings();
    ok('without the code there is no row for it, and its file is not run', await p.evaluate(()=>!document.querySelector('#optRecTry') && !performance.getEntriesByType('resource').some(e=>/rectry/.test(e.name))));
    await A.search('talk to me'); await p.waitForTimeout(500);
    ok('…and a search is still a search', !calls.length && !(await p.$('#rtBg')) && await p.inputValue('#optSearch')==='talk to me', JSON.stringify(calls));
    await A.search('talk alpha bravo charlie echo'); await p.waitForSelector('#rtSheet .rpterr'); let s = await A.see();
    ok('a wrong code says so, offers nothing and leaves nothing', /isn't right/.test(await p.textContent('#rtSheet')) && !(await p.$('#rtGo')) && s.kept===null && s.asked===0, JSON.stringify(s));
    await p.click('#rtClose'); await A.search('Talk Alpha bravo charlie delta '.toLowerCase()); await p.waitForSelector('#rtGo'); s = await A.see(); if(out) await p.waitForTimeout(500), await p.screenshot({ path:shot('open') });
    ok('the right one opens it, four steps to do, the microphone not yet asked for', s.steps==='0000' && s.asked===0 && s.over<=0 && calls.length===2 && calls.every(c=>c.check && !c.audio), JSON.stringify([s, calls]));

    calls = []; await A.rec(); s = await A.see(); if(out) await p.waitForTimeout(500), await p.screenshot({ path:shot('first') }); const a = calls[0]||{}, len = Buffer.from(String(a.audio||'').split(',')[1]||'', 'base64').length, W = Buffer.from(String(a.audio||'').split(',')[1]||'', 'base64');
    const wav = len>44 ? { riff:W.toString('latin1',0,4)+W.toString('latin1',8,12), ch:W.readUInt16LE(22), hz:W.readUInt32LE(24), secs:W.readUInt32LE(40)/2/W.readUInt32LE(24), whole:W.readUInt32LE(40)===len-44, peak:(()=>{ let m=0; for(let i=44;i+1<len;i+=2) m=Math.max(m, Math.abs(W.readInt16LE(i))/32768); return m; })() } : {};
    ok('Record, then Stop: one sound leaves, with the code and the language', calls.length===1 && a.code===CODE && a.lang==='en' && /^data:audio\/wav;base64,/.test(a.audio) && wav.hz===16000 && wav.ch===1 && wav.riff==='RIFFWAVE' && Math.abs(wav.secs-1.3)<.7 && wav.peak>.05, JSON.stringify([calls.length, String(a.audio).slice(0,40), len, wav]));
    ok('what was heard is shown, with the length, the level and the time', s.last.includes(HEARD) && /Sound: [1-3](\.\d)? s, good level/.test(s.last) && /Text after \d/.test(s.last), s.last);
    ok('the first step is ticked, the next one said, the microphone let go, the list as it was', s.steps==='1001' && /Press Record again/.test(s.next) && s.live===0 && s.items===1 && !s.wait, JSON.stringify(s));
    await A.rec(); s = await A.see(); ok('a second one ticks the second step, and says to close and reopen', s.steps==='1101' && /open it again/.test(s.next) && s.asked===2 && s.live===0, JSON.stringify(s));
    await A.go(); await p.waitForSelector('#rtGo'); s = await A.see(); ok('after reopening the app the test is back by itself, its steps kept', s.steps==='1101' && s.asked===0, JSON.stringify(s));
    await A.rec(); s = await A.see(); if(out) await p.waitForTimeout(500), await p.screenshot({ path:shot('all') }); ok('…and one more ticks the third', s.steps==='1111' && s.next==='It all works.', JSON.stringify(s));

    calls = []; await p.evaluate(()=>{ window.__mic = 'silent'; }); await A.rec(); s = await A.see(); ok('silence is said, and not sent', /only silence/.test(s.last) && !calls.length && s.live===0, JSON.stringify([s.last, calls.length]));
    await p.evaluate(()=>{ window.__mic = 'no'; }); await p.click('#rtGo'); await p.waitForFunction(()=>/refused/.test((document.querySelector('#rtLast')||{}).textContent||'')); s = await A.see(); ok('a refused microphone is said, and Record is there again', !s.wait && !!(await p.$('#rtGo')), JSON.stringify(s));
    await p.evaluate(()=>{ window.__mic = ''; }); mode = 'quota'; await A.rec(); s = await A.see(); ok('when only the text fails, it says that the recording worked', /Recording worked, but no text came back \(today's free allowance is used up\)/.test(s.last) && s.steps==='1111', s.last); mode = '';
    calls = []; await p.click('#rtGo'); await p.waitForSelector('#rtState'); await p.evaluate(()=>{ Object.defineProperty(document, 'hidden', { configurable:true, get:()=>true }); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForSelector('#rtLast'); s = await A.see(); await p.evaluate(()=>{ delete document.hidden; });
    ok('leaving the app stops the recording, unsent', /was left/.test(s.last) && s.live===0 && !calls.length, JSON.stringify(s));

    await p.click('#rtClose'); await A.go(); ok('closed, it no longer comes back by itself', !(await p.$('#rtBg')));
    await A.settings(); await p.evaluate(()=>{ const f=document.querySelector('#optDiagFold'); if(f && f.getAttribute('aria-expanded')!=='true') f.click(); }); await p.waitForTimeout(300); await p.locator('#optRecTry').click(); await p.waitForSelector('#rtGo');
    ok('…and its row under Diagnostics opens it', (await A.see()).steps==='1111'); await A.ctx.close();

    /* the phone that did all three with v3.85, when Groq gave no words: one recording is all that is left */
    const K = await mk(); await K.page.evaluate(c=>localStorage.setItem('ml_rectry', JSON.stringify({ code:c, open:true, log:[1,1,2].map((l, i)=>({ at:Date.now()-9e5+i*3e4, launch:l, home:true, wait:900, perm:'granted', size:42000, type:'audio/mp4', peak:.4, secs:5, rec:1, took:900, why:'Recording worked, but no text came back (upstream).' })) })), CODE);
    await K.go(); await K.page.waitForSelector('#rtGo'); s = await K.see(); if(out) await K.page.waitForTimeout(500), await K.page.screenshot({ path:shot('back') }); ok('recordings already seen to work stay ticked, and one more is asked for', s.steps==='1110' && /once more to see the words/.test(s.next), JSON.stringify(s));
    await K.rec(); s = await K.see(); ok('…which is all it takes', s.steps==='1111' && s.next==='It all works.' && s.last.includes(HEARD), JSON.stringify(s)); await K.ctx.close();

    const F = await mk('fr'); await F.settings(); await F.search('talk '+CODE); await F.page.waitForSelector('#rtGo'); await F.rec(); s = await F.see(); if(out) await F.page.waitForTimeout(500), await F.page.screenshot({ path:shot('fr') });
    ok('in French too, within the width', /^Entendu :/.test(s.last) && s.over<=0 && calls[calls.length-1].lang==='fr' && !/\b(Record|Close|Copy|the phone)\b/i.test(await F.page.textContent('#rtSheet')), JSON.stringify(s)); await F.ctx.close();
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,400)); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
