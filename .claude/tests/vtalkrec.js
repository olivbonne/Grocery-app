/* Talk's record button (O, 27 December 2026: "Yeah, let's do that") — js/talkrec.js, on an iPhone's browser with a made-up microphone that beeps.

   WHAT THESE CHECKS HAVE TO PROVE:
   - off by default: Talk is the keyboard's box as before, no microphone asked for, nothing sent; only an iPhone is offered it;
   - it is turned on only through a sheet that says that the voice goes to Google; keeping the keyboard (button, Escape, beside it) leaves it off and
     loses no word already typed; Settings goes through the same sheet, and turns it off;
   - the choice is this phone's: it is in neither copy of the settings that follows an account;
   - on, Talk opens without the keyboard and records nothing until the microphone is pressed; a press and a press send one wav; the words land in
     the box after what was there, and reach the list only through Add; Add pressed while speaking waits for the words;
   - silence is not sent; a refused microphone, a busy Google, being offline, leaving the app and closing the sheet each let the microphone go, and say so;
     a late answer to a closed sheet is dropped; a render in mid-recording loses nothing;
   - the keyboard still works in the same box; it fits an iPhone's width, in English and in French. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const HEARD = 'Two litres of milk, six eggs and a brown onion';   // the server's answer ends with a full stop, which the box leaves out
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1';
const SEED = `(() => { if(localStorage.getItem("ml_seeded")) return; localStorage.setItem("ml_seeded","1");
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"i1",name:"bread",qty:1,cat:"bakery",sub:"",weight:"",note:"",where:"",checked:false,by:"O"}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", plan:{ days:{}, saved:[], recipes:[] } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_jk_v101","key9");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_installhint","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1"); })();
  (() => { const md = navigator.mediaDevices; if(!md) return; const real = md.getUserMedia.bind(md); window.__asked = 0; window.__tracks = [];
    md.getUserMedia = async c => { window.__asked++; if(window.__mic==="no") throw new DOMException("x", "NotAllowedError");
      if(window.__mic==="silent"){ const cx = new AudioContext(), d = cx.createMediaStreamDestination(), o = cx.createOscillator(), g = cx.createGain(); g.gain.value = 0; o.connect(g); g.connect(d); o.start(); window.__tracks.push(...d.stream.getTracks()); return d.stream; }
      const s = await real(c); window.__tracks.push(...s.getTracks()); return s; }; })();`;

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[]; let calls=[], parses=[], mode='', wait=0;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args:['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const mk = async o => { o = o||{};
    const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true, permissions:['microphone'], ...(o.ua===null ? {} : { userAgent:IPHONE }) });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    await ctx.route('**/api/**', async r => { let b={}; try{ b=JSON.parse(r.request().postData()||'{}'); }catch(e){} const u=r.request().url();
      const send=(st,x)=>r.fulfill({ status:st, contentType:'application/json', body:JSON.stringify(x) }).catch(()=>{});
      if(/api\/parse/.test(u)){ parses.push(b); return send(200, { items:[{ name:'milk', qty:2, weight:'', category:'fresh' }] }); }
      if(!/api\/voice/.test(u)) return send(200, {});
      calls.push(b); if(wait) await new Promise(s=>setTimeout(s, wait));
      return mode ? send(502, { error:'x', code:mode }) : send(200, { text:HEARD+'.', ms:700 }); });
    const page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(SEED); if(o.lang) await page.addInitScript(l=>localStorage.setItem('ml_lang', l), o.lang); if(o.on) await page.addInitScript(()=>localStorage.setItem('ml_talkrec', '1')); if(o.smart0) await page.addInitScript(()=>localStorage.setItem('ml_smart', '0'));
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await page.waitForSelector('#shopAddFab'); await page.waitForTimeout(900);
    const talk = async()=>{ await page.click('#shopAddFab'); await page.click('.addfan [data-way="talk"]'); await page.waitForTimeout(350); };
    const shot = async n => { if(out){ await page.waitForTimeout(450); await page.screenshot({ path:out.replace(/\.png$/, '-'+n+'.png') }); } };
    const see = ()=>page.evaluate(()=>{ const q=s=>document.querySelector(s), tx=s=>((q(s)||{}).textContent||'').replace(/\s+/g,' ').trim(), sh=q('.dictsheet');
      return { sheet:!!sh, mic:!!q('#talkMic'), offer:!!q('#talkOffer'), focus:document.activeElement && document.activeElement.id, state:tx('#talkState'), err:q('#talkErr') && !q('#talkErr').hidden ? tx('#talkErr') : '', box:(q('#dictBox')||{}).value,
        ask:!!q('#talkAsk'), on:localStorage.getItem('ml_talkrec'), asked:window.__asked, live:window.__tracks.filter(x=>x.readyState==='live').length, pulse:!!(sh && sh.classList.contains('on')), over:sh ? sh.scrollWidth-sh.clientWidth : 0,
        items:JSON.parse(localStorage.getItem('ml_cache_v101')).items.map(x=>x.name.toLowerCase()) }; });
    const idle = ()=>page.waitForFunction(()=>/Tap the microphone|Touchez le micro/.test((document.querySelector('#talkState')||{}).textContent||''), null, { timeout:15000 });
    const start = async ms => { await page.click('#talkMic'); await page.waitForSelector('.dictsheet.on'); await page.waitForTimeout(ms||1200); };
    const say = async ms => { await start(ms); await page.click('#talkMic'); await idle(); };
    return { ctx, page, talk, see, say, start, idle, shot };
  };
  try{
    const A = await mk(), p = A.page; let s;
    await A.talk(); s = await A.see(); await A.shot('off');
    ok('off by default: the keyboard\'s box, focused, with one line that offers the other way', s.sheet && !s.mic && s.focus==='dictBox' && s.offer && s.on===null && s.asked===0, JSON.stringify(s));
    await p.fill('#dictBox', 'butter'); await p.click('#talkOffer'); await p.waitForSelector('#talkAsk'); await p.waitForTimeout(500); s = await A.see(); await A.shot('ask'); const said = await p.textContent('#talkAsk');
    ok('the offer opens a sheet that says where the voice goes, and asks for no microphone yet', s.ask && /your voice goes to Google/.test(said) && /keeps no recording/.test(said) && /people may review/.test(said) && /this phone only/.test(said) && s.asked===0 && s.on===null, said);
    await p.click('#talkNo'); await p.waitForTimeout(400); s = await A.see(); ok('keeping the keyboard leaves it off, the word typed still there and not sent', !s.ask && s.on===null && s.box==='butter' && s.focus==='dictBox' && !parses.length, JSON.stringify(s));
    await p.click('#talkOffer'); await p.waitForSelector('#talkAsk'); await p.keyboard.press('Escape'); s = await A.see(); ok('…and so does Escape, which closes only that sheet', !s.ask && s.sheet && s.on===null, JSON.stringify(s));
    await p.click('#talkOffer'); await p.click('#talkYes'); await p.waitForSelector('#talkMic'); s = await A.see();
    ok('turned on, the sheet has the microphone, with nothing recorded yet', s.on==='1' && s.mic && !s.offer && s.box==='butter' && s.asked===0 && /Tap the microphone/.test(s.state) && !calls.length, JSON.stringify(s));

    await A.start(); s = await A.see(); await A.shot('rec'); ok('a press listens, and says so', s.pulse && s.live===1 && /Tap again to stop/.test(s.state) && !calls.length, JSON.stringify(s));
    await p.click('#talkMic'); await A.idle(); s = await A.see(); await A.shot('words'); const a = calls[0]||{}, W = Buffer.from(String(a.audio||'').split(',')[1]||'', 'base64');
    ok('a second press sends one wav, 16,000 a second, and nothing else', calls.length===1 && JSON.stringify(Object.keys(a).sort())==='["audio","lang"]' && a.lang==='en' && /^data:audio\/wav;base64,/.test(a.audio) && W.toString('latin1',0,4)==='RIFF' && W.readUInt32LE(24)===16000 && W.readUInt16LE(22)===1 && W.length>20000, JSON.stringify([calls.length, Object.keys(a), W.length]));
    ok('the words land after what was typed, the microphone is let go, and the list waits for Add', s.box==='butter, '+HEARD && s.live===0 && !s.pulse && !parses.length && s.items.join()==='bread', JSON.stringify(s));
    await p.click('#dictGo'); await p.waitForTimeout(700); s = await A.see(); ok('Add sends the words to Smart add', !s.sheet && parses.length===1 && JSON.stringify(parses[0]).includes('six eggs'), JSON.stringify(parses));
    await A.ctx.close();

    const B = await mk({ on:1, smart0:1 }), q = B.page; calls = []; parses = [];
    await B.talk(); s = await B.see(); ok('next time Talk opens on the microphone, with no keyboard and nothing recording', s.mic && s.focus!=='dictBox' && s.asked===0 && s.box==='' && s.over<=0, JSON.stringify(s));
    await B.start(); await q.click('#dictGo'); await q.waitForFunction(()=>!document.querySelector('.dictsheet'), null, { timeout:15000 }); await q.waitForTimeout(500); s = await B.see();
    ok('Add pressed while speaking waits for the words, then adds them', calls.length===1 && s.items.length>=4 && s.items.some(x=>/milk/.test(x)) && s.items.some(x=>/onion/.test(x)) && s.live===0, JSON.stringify(s.items));
    await q.waitForTimeout(400); await B.talk(); await q.evaluate(()=>{ window.__mic = 'silent'; }); calls = []; await B.say(); s = await B.see(); ok('silence is said, and not sent', /Nothing was heard/.test(s.err) && !calls.length && s.live===0, JSON.stringify(s));
    await q.evaluate(()=>{ window.__mic = 'no'; }); await q.click('#talkMic'); await q.waitForFunction(()=>/didn't let/.test(document.querySelector('#talkErr').textContent)); s = await B.see(); ok('a refused microphone says so and points to the keyboard\'s', /keyboard's microphone still works/.test(s.err) && /Tap the microphone/.test(s.state), JSON.stringify(s));
    await q.evaluate(()=>{ window.__mic = ''; }); mode = 'busy'; await q.fill('#dictBox', 'tea'); await B.say(); s = await B.see(); await B.shot('busy'); ok('a busy Google is named, and what was typed stays', /Google is busy/.test(s.err) && s.box==='tea', JSON.stringify(s));
    await B.start(); await q.click('#dictGo'); await B.idle(); s = await B.see(); ok('…Add then waits for the person, rather than adding without the words', s.sheet && s.box==='tea' && /busy/.test(s.err), JSON.stringify(s)); mode = '';
    await B.say(); s = await B.see(); ok('the next one clears the message', !s.err && s.box==='tea, '+HEARD, JSON.stringify(s));
    calls = []; await B.ctx.setOffline(true); await B.say(); s = await B.see(); await B.ctx.setOffline(false); ok('offline is said', /offline/.test(s.err) && !calls.length, JSON.stringify(s));
    calls = []; await B.start(); await q.evaluate(()=>{ Object.defineProperty(document, 'hidden', { configurable:true, get:()=>true }); document.dispatchEvent(new Event('visibilitychange')); }); await q.evaluate(()=>{ delete document.hidden; }); s = await B.see();
    ok('leaving the app stops it, unsent', /was left/.test(s.err) && s.live===0 && !s.pulse && !calls.length, JSON.stringify(s));
    await B.start(600); await q.evaluate(()=>window.dispatchEvent(new StorageEvent('storage', { key:'x' }))); await q.evaluate(()=>document.querySelector('#dictBox').blur()); await q.waitForTimeout(400); s = await B.see(); ok('losing the box\'s focus sends nothing by itself here', s.sheet && s.pulse && s.items.length>=4, JSON.stringify(s));
    calls = []; await q.click('#dictClose'); await q.waitForTimeout(300); s = await B.see(); ok('× in mid-recording lets the microphone go and sends nothing', !s.sheet && s.live===0 && !calls.length, JSON.stringify(s));
    const n = s.items.length; wait = 900; await B.talk(); await B.start(); await q.click('#talkMic'); await q.waitForFunction(()=>/Turning it/.test(document.querySelector('#talkState').textContent)); await q.click('#dictClose'); await B.talk(); await q.waitForTimeout(1400); wait = 0; s = await B.see();
    ok('an answer that comes after the sheet was closed is dropped', s.box==='' && !s.err && s.items.length===n && /Tap the microphone/.test(s.state), JSON.stringify(s));
    await q.fill('#dictBox', 'apples'); await q.press('#dictBox', 'Enter'); await q.waitForTimeout(500); s = await B.see(); ok('the keyboard still works in the same box', !s.sheet && s.items.some(x=>/apple/.test(x)), JSON.stringify(s.items));
    await B.ctx.close();

    /* Settings, and whose choice it is */
    const C = await mk(), c = C.page; const row = v => c.locator(`[data-opt-talkrec="${v}"]`); await openSettings(c); await c.waitForSelector('#optSearch'); await c.waitForTimeout(400);
    await c.fill('#optSearch', 'keyboard'); await c.waitForTimeout(400); ok('Settings has it, off', await row(0).evaluate(b=>b.classList.contains('on')) && await row(1).isVisible()); await C.shot('settings');
    await row(1).click(); await c.waitForSelector('#talkAsk'); await c.click('#talkNo'); s = await C.see(); const kept = s.on; await row(1).click(); await c.click('#talkYes'); await c.waitForTimeout(300); s = await C.see();
    ok('On goes through the same sheet', kept===null && s.on==='1' && await row(1).evaluate(b=>b.classList.contains('on')), JSON.stringify([kept, s.on]));
    await row(0).click(); await c.waitForTimeout(300); s = await C.see(); ok('…and Off is at once', s.on===null && await row(0).evaluate(b=>b.classList.contains('on')), JSON.stringify(s.on)); await C.ctx.close();
    const src = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8'); ok('the choice never follows an account to another phone', (src.match(/^const APP_EXCLUDE(_BOOT)? = .*\|ml_talkrec\$\|/gm)||[]).length===2);

    const D = await mk({ ua:null }); await openSettings(D.page); await D.page.waitForSelector('#optSearch'); ok('another phone is not offered it', !(await D.page.$('[data-opt-talkrec]'))); await D.ctx.close();
    const F = await mk({ lang:'fr' }); calls = []; await F.talk(); await F.page.click('#talkOffer'); await F.page.waitForTimeout(500); const fr = await F.page.textContent('#talkAsk'); await F.shot('fr'); await F.page.click('#talkYes'); await F.page.waitForSelector('#talkMic'); await F.say(); s = await F.see();
    ok('in French too, within the width', /votre voix part chez Google/.test(fr) && !/\b(your|the)\b/i.test(fr) && calls[0].lang==='fr' && s.box===HEARD && s.over<=0, JSON.stringify([fr.slice(0,90), s])); await F.ctx.close();
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,400)); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
