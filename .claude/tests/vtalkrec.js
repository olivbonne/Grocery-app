/* Talk without the keyboard, on an iPhone (js/talkrec.js), with a made-up microphone that hums when told to, over a room's faint noise.

   SUPERSEDED: until v3.95 this proved a record button, off on every phone until its person turned it on. O, 27 December 2026: "make the option to talk
   directly on for everyone. The listening shall be automatic as soon user press the talk microphone, make a small animation showing listening. The
   transcription should send it directly to the smart add without user having to do anything".

   WHAT THESE CHECKS HAVE TO PROVE:
   - on for everyone: pressing Talk listens at once, with no other press and no keyboard; the sheet always says that the voice goes to Google; an
     animation shows it listens, and follows the voice;
   - at a pause the words go to Google and then to Smart add by themselves, and the items show while it still listens; a second piece is read together with
     the first; a few seconds of quiet end it; nothing reaches the list before Add, and one press adds them all, with Undo;
   - a bin takes a row away for good; a row opens Smart add's review; speaking again adds to what is there;
   - silence is not sent; a refused microphone, a busy Google, being offline, leaving the app and closing the sheet each let the microphone go and say so,
     and keep the items already there; a late answer to a closed sheet is dropped; a render in the middle touches nothing;
   - without Smart add, or when it fails, the app splits the words itself; a phone that gives no sound level still works, with ✓;
   - the keyboard is one press away, and Settings turns this off, on that phone alone; other phones keep their own sheet; it fits, in French too. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1';
const SEED = `(() => { if(localStorage.getItem("ml_seeded")) return; localStorage.setItem("ml_seeded","1");
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"i1",name:"bread",qty:1,cat:"bakery",sub:"",weight:"",note:"",where:"",checked:false,by:"O"}], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", plan:{ days:{}, saved:[], recipes:[] } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_jk_v101","key9");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_installhint","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1"); })();
  (() => { const md = navigator.mediaDevices; if(!md) return; window.__asked = 0; window.__tracks = []; let cx, g;
    md.getUserMedia = async () => { window.__asked++; if(window.__mic==="no") throw new DOMException("x", "NotAllowedError"); if(window.__slow) await new Promise(r=>setTimeout(r, window.__slow));
      if(!cx){ cx = new AudioContext(); const o = cx.createOscillator(); g = cx.createGain(); g.gain.value = .001; o.connect(g); o.start(); }
      const d = cx.createMediaStreamDestination(); g.connect(d); window.__tracks.push(...d.stream.getTracks()); return d.stream; };
    window.__hum = v => { g.gain.value = v; }; })();`;

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[]; let calls=[], parses=[], words=[], mode='', wait=0, parseBad=false;
  const FOOD = { milk:'fresh', eggs:'fresh', onion:'veg', butter:'fresh', apples:'fruit' };
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args:['--autoplay-policy=no-user-gesture-required'] });
  const mk = async o => { o = o||{};
    const ctx = await browser.newContext({ viewport:{width:o.w||390,height:o.h||844}, deviceScaleFactor:2, hasTouch:true, ...(o.ua===null ? {} : { userAgent:IPHONE }) });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    await ctx.route('**/api/**', async r => { let b={}; try{ b=JSON.parse(r.request().postData()||'{}'); }catch(e){} const u=r.request().url();
      const send=(st,x)=>r.fulfill({ status:st, contentType:'application/json', body:JSON.stringify(x) }).catch(()=>{});
      if(/api\/parse/.test(u)){ parses.push(b.text); if(parseBad) return send(502, { error:'x' });   // a small Smart add: the foods it knows, in the order said, "two litres of" before one
        return send(200, { items:Object.keys(FOOD).filter(f=>b.text.includes(f)).sort((x,y)=>b.text.indexOf(x)-b.text.indexOf(y)).map(f=>({ name:f, qty:f==='eggs' ? 6 : 1, weight:f==='milk' && /two litres/i.test(b.text) ? '2l' : '', category:FOOD[f] })) }); }
      if(!/api\/voice/.test(u)) return send(200, {});
      calls.push(b); const w = words.shift(); if(wait) await new Promise(x=>setTimeout(x, wait));
      return mode ? send(502, { error:'x', code:mode }) : send(200, { text:w||'', ms:700 }); });
    const page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(SEED); for(const [k, v] of Object.entries(o.ls||{})) await page.addInitScript(([a, c])=>{ if(!localStorage.getItem('t_'+a)){ localStorage.setItem('t_'+a, '1'); localStorage.setItem(a, c); } }, [k, v]);
    if(o.noLevel) await page.addInitScript(()=>{ AudioContext.prototype.createAnalyser = ()=>{ throw new Error('no'); }; });
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await page.waitForSelector('#shopAddFab'); await page.waitForTimeout(900);
    const talk = async()=>{ await page.click('#shopAddFab'); await page.click('.addfan [data-way="talk"]'); await page.waitForTimeout(300); };
    const shot = async n => { if(out){ await page.waitForTimeout(350); await page.screenshot({ path:out.replace(/\.png$/, '-'+n+'.png') }); } };
    const see = ()=>page.evaluate(()=>{ const q=s=>document.querySelector(s), tx=s=>((q(s)||{}).textContent||'').replace(/\s+/g,' ').trim(), sh=q('#talkSheet');
      return { sheet:!!sh, on:!!(sh && sh.classList.contains('on')), title:tx('#talkT'), state:tx('#talkState'), note:tx('.talknote'), err:q('#talkErr') && !q('#talkErr').hidden ? tx('#talkErr') : '', rows:[...document.querySelectorAll('.talkname')].map(x=>x.textContent.trim()), add:tx('#talkAdd'),
        bars:Math.max(0, ...[...document.querySelectorAll('#talkWave i')].map(x=>+(x.style.transform.match(/[\d.]+/)||[0])[0])), box:!!q('#dictBox'), focus:document.activeElement && document.activeElement.id, asked:window.__asked, live:window.__tracks.filter(x=>x.readyState==='live').length,
        over:sh ? sh.scrollWidth-sh.clientWidth : 0, low:sh ? Math.round(sh.getBoundingClientRect().bottom-innerHeight) : 0, items:JSON.parse(localStorage.getItem('ml_cache_v101')).items.map(x=>x.name.toLowerCase()), set:localStorage.getItem('ml_talkrec') }; });
    const hum = async ms => { await page.evaluate(()=>window.__hum(.35)); await page.waitForTimeout(ms||700); };
    const hush = ()=>page.evaluate(()=>window.__hum(.001));
    const say = async (w, ms) => { words.push(w); await hum(ms); await hush(); };
    const rows = n=>page.waitForFunction(n=>document.querySelectorAll('.talkname').length===n, n, { timeout:12000 });
    const ends = ()=>page.waitForFunction(()=>!document.querySelector('#talkWave') && !document.querySelector('#talkRows .voiceskel'), null, { timeout:15000 });
    return { ctx, page, talk, see, hum, hush, say, rows, ends, shot };
  };
  try{
    const A = await mk(), p = A.page; let s;
    await A.talk(); s = await A.see(); await A.shot('listening');
    ok('pressing Talk listens at once: one press, no keyboard, nothing turned on first', s.sheet && s.on && s.live===1 && s.asked===1 && /^Listening/.test(s.state) && /Speak now/.test(s.title) && !s.box && s.set===null, JSON.stringify(s));
    ok('…and the sheet says where the voice goes, with the keyboard one press away', /Your voice goes to Google/.test(s.note) && /keeps no recording/.test(s.note) && /Use the keyboard/.test(s.note), s.note);
    const calm = s.bars; words.push('Two litres of milk.'); await A.hum(500); s = await A.see(); await A.shot('speaking');
    ok('the animation follows the voice', calm<.2 && s.bars>.5, JSON.stringify([calm, s.bars])); await p.waitForTimeout(300); await A.hush();
    await A.rows(1); s = await A.see(); await A.shot('first'); const a = calls[0]||{}, W = Buffer.from(String(a.audio||'').split(',')[1]||'', 'base64');
    ok('at a pause the item shows by itself, while it still listens', s.on && s.live===1 && /Milk/.test(s.rows[0]) && /2/.test(s.rows[0]), JSON.stringify(s));
    ok('what went to Google is one wav, 16,000 a second, and nothing else; then its words to Smart add', calls.length===1 && JSON.stringify(Object.keys(a).sort())==='["audio","lang"]' && a.lang==='en' && W.toString('latin1',0,4)==='RIFF' && W.readUInt32LE(24)===16000 && W.readUInt16LE(22)===1 && parses.join('|')==='Two litres of milk', JSON.stringify([calls.length, Object.keys(a), parses]));
    await A.say('six eggs and a brown onion'); await A.rows(3); s = await A.see(); await A.shot('three');
    ok('the next piece is read together with the first', s.on && parses[parses.length-1]==='Two litres of milk, six eggs and a brown onion' && /3 items/.test(s.title) && /6/.test(s.rows[1]), JSON.stringify([s, parses]));
    ok('nothing is on the list before Add', s.items.join()==='bread', s.items.join());
    await A.ends(); s = await A.see(); await A.shot('ready'); const n1 = calls.length;
    ok('a few seconds of quiet end it: the microphone is let go, one button adds all, silence was not sent', !s.on && s.live===0 && s.add==='Add 3 items' && /Ready to add/.test(s.state) && n1===2, JSON.stringify([s, n1]));
    await p.click('[data-talk-bin="0"]'); await p.waitForTimeout(200); s = await A.see(); ok('a bin takes a row away', s.rows.length===2 && !/Milk/i.test(s.rows.join()) && s.add==='Add 2 items', JSON.stringify(s.rows));
    await p.click('#talkMore'); await p.waitForTimeout(500); await A.say('butter'); await A.rows(3); s = await A.see();
    ok('speaking again adds to it, and what was taken away stays away', /Butter/.test(s.rows[2]) && !/Milk/i.test(s.rows.join()) && parses[parses.length-1]==='butter', JSON.stringify([s.rows, parses]));
    await p.evaluate(()=>window.dispatchEvent(new Event('resize'))); await p.click('#talkDone'); await A.ends(); await p.click('#talkAdd'); await p.waitForTimeout(600); s = await A.see(); await A.shot('added');
    ok('Add puts them all on the list and closes', !s.sheet && ['bread','eggs','onion','butter'].every(x=>s.items.some(y=>y.includes(x))) && s.items.length===4, JSON.stringify(s.items));
    const undo = await p.evaluate(()=>{ const b = [...document.querySelectorAll('button')].find(x=>/^Undo$/.test(x.textContent.trim())); if(b) b.click(); return !!b; }); await p.waitForTimeout(500); s = await A.see(); ok('…and Undo takes them back', undo && s.items.join()==='bread', JSON.stringify([undo, s.items]));

    calls = []; parses = []; words = []; await A.talk(); wait = 600; await A.say('apples'); await A.page.waitForTimeout(900); await p.click('#talkDone'); await p.waitForSelector('#talkAdd'); await A.ends(); wait = 0; await p.click('[data-talk-edit="0"]'); await p.waitForTimeout(500);
    s = await p.evaluate(()=>({ talk:!!document.querySelector('#talkSheet'), smart:/apples/i.test((document.querySelector('#smartBg')||{}).textContent||'') })); await A.shot('edit'); ok('a press on a row opens Smart add\'s own review of them', !s.talk && s.smart, JSON.stringify(s)); await A.ctx.close();

    /* what goes wrong */
    const B = await mk(), q = B.page; calls = []; parses = []; words = [];
    await B.talk(); await B.ends(); s = await B.see(); await B.shot('nothing'); ok('silence is said, and not sent', /Nothing was heard/.test(s.err) && !calls.length && s.live===0 && !s.on, JSON.stringify(s));
    await q.evaluate(()=>{ window.__mic = 'no'; }); await q.click('#talkMore'); await q.waitForFunction(()=>/didn't let/.test(document.querySelector('#talkErr').textContent)); s = await B.see(); ok('a refused microphone says so and offers the keyboard\'s', /keyboard's microphone still works/.test(s.err) && !s.on && !!(await q.$('#talkKbd2')), JSON.stringify(s));
    await q.evaluate(()=>{ window.__mic = ''; }); await q.click('#talkMore'); await q.waitForTimeout(400); await B.say('milk'); await B.rows(1); mode = 'busy'; await B.say('eggs'); await q.waitForFunction(()=>/Google is busy/.test(document.querySelector('#talkErr').textContent)); s = await B.see(); await B.shot('busy');
    ok('a busy Google is named, and the items already there stay', s.rows.length===1, JSON.stringify(s)); mode = '';
    calls = []; await q.evaluate(()=>{ Object.defineProperty(document, 'hidden', { configurable:true, get:()=>true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; }); s = await B.see();
    ok('leaving the app stops it, and keeps the items', /was left/.test(s.err) && s.live===0 && !s.on && s.rows.length===1 && s.add==='Add 1 item', JSON.stringify(s));
    await B.ctx.setOffline(true); await q.click('#talkMore'); await q.waitForTimeout(400); await B.say('eggs'); await q.waitForFunction(()=>/offline/.test(document.querySelector('#talkErr').textContent)); await B.ctx.setOffline(false); ok('offline is said', !calls.length);
    await q.click('#talkX'); s = await B.see(); ok('× lets the microphone go and adds nothing', !s.sheet && s.live===0 && s.items.join()==='bread', JSON.stringify(s));
    calls = []; words = []; wait = 1500; await B.talk(); await B.say('milk'); await q.waitForTimeout(1900); const went = calls.length; await q.keyboard.press('Escape'); wait = 0; await B.talk(); await q.waitForTimeout(1500); s = await B.see();
    ok('an answer that comes after the sheet was closed is dropped', went===1 && !s.rows.length && !s.err && s.on, JSON.stringify([went, s])); await q.click('#talkX');
    await q.evaluate(()=>{ window.__slow = 700; }); await B.talk(); await q.click('#talkX'); await q.waitForTimeout(900); s = await B.see(); ok('closed before the phone answered: the microphone is not kept', s.live===0 && !s.sheet, JSON.stringify(s)); await q.evaluate(()=>{ window.__slow = 0; });
    parseBad = true; words = []; await B.talk(); await B.say('apples and pears'); await B.rows(2); parseBad = false; wait = 900; await B.say('butter', 500); await q.click('#talkDone'); await q.click('#talkAdd'); await q.waitForFunction(()=>!document.querySelector('#talkSheet'), null, { timeout:15000 }); wait = 0; await q.waitForTimeout(400); s = await B.see();
    ok('Smart add failing, the app splits the words itself; Add pressed early waits for the last words', s.items.some(x=>/butter/.test(x)) && s.items.some(x=>/apple/.test(x)) && s.live===0, JSON.stringify([s.items, parses]));
    await B.talk(); await q.click('#talkKbd'); await q.waitForTimeout(300); s = await B.see(); ok('Use the keyboard opens the box, focused, and stops listening', !s.sheet && s.box && s.focus==='dictBox' && s.live===0, JSON.stringify(s)); await B.ctx.close();

    parses = []; words = []; const E = await mk({ noLevel:1, ls:{ ml_smart:'0' } }); calls = []; await E.talk(); await E.page.waitForFunction(()=>/Tap ✓/.test(document.querySelector('#talkState').textContent)); await E.hum(600); words.push('milk and eggs'); await E.page.click('#talkDone'); await E.rows(2); s = await E.see();
    ok('a phone that gives no sound level still works with ✓, and Smart add off sends it no words', calls.length===1 && !parses.length && s.rows.length===2, JSON.stringify([s.rows, calls.length, parses])); await E.ctx.close();

    /* Settings, and whose choice it is */
    const C = await mk(), c = C.page; const row = v => c.locator(`[data-opt-talkrec="${v}"]`); await openSettings(c); await c.waitForSelector('#optSearch'); await c.waitForTimeout(400);
    await c.fill('#optSearch', 'keyboard'); await c.waitForTimeout(400); ok('Settings has it, on', await row(1).evaluate(b=>b.classList.contains('on')) && await row(0).isVisible()); await C.shot('settings');
    await row(0).click(); await c.waitForTimeout(300); s = await C.see(); ok('Off is at once', s.set==='0' && await row(0).evaluate(b=>b.classList.contains('on')), JSON.stringify(s.set)); await C.ctx.close();
    const G = await mk({ ls:{ ml_talkrec:'0' } }); await G.talk(); s = await G.see(); ok('turned off, Talk is the keyboard\'s box and no microphone is asked for', s.box && s.focus==='dictBox' && !s.sheet && s.asked===0, JSON.stringify(s)); await G.ctx.close();
    const src = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8'); ok('the choice never follows an account to another phone', (src.match(/^const APP_EXCLUDE(_BOOT)? = .*\|ml_talkrec\$\|/gm)||[]).length===2);
    const D = await mk({ ua:null }); await openSettings(D.page); await D.page.waitForSelector('#optSearch'); ok('another phone is not offered it', !(await D.page.$('[data-opt-talkrec]'))); await D.ctx.close();
    words = []; calls = []; const F = await mk({ w:320, h:568, ls:{ ml_lang:'fr' } }); await F.talk(); const f0 = await F.see(); await F.say('milk, eggs, onion, butter and apples'); await F.rows(5); await F.ends(); s = await F.see(); await F.shot('fr');
    ok('in French too, on the smallest iPhone, within the screen', /Votre voix part chez Google/.test(f0.note) && /écoute/.test(f0.state) && calls[0].lang==='fr' && s.add==='Ajouter 5 articles' && s.over<=0 && s.low<=0, JSON.stringify([f0.note, s])); await F.ctx.close();
    /* v4.03 (O's pick, one page: "talk, type, photo same as shop"): Talk on Recipes' +. A dish said is searched for; a recipe read out is written down; nothing goes to Smart add. */
    const R = await mk(), rp = R.page, said = [], reads = []; await rp.route('**/api/recipe-search', x=>{ said.push(JSON.parse(x.request().postData()).q); x.fulfill({ status:200, contentType:'application/json', body:JSON.stringify({ source:'web', results:[{ title:'Quiche', url:'https://a.example.com/q', site:'a.example.com' }] }) }); });
    await rp.route('**/api/recipe', x=>{ reads.push(JSON.parse(x.request().postData())); x.fulfill({ status:200, contentType:'application/json', body:JSON.stringify({ title:'Lentil soup', items:[{ name:'red lentils', qty:1, weight:'300 g', category:'bulk' }], steps:['Simmer.'], servings:4 }) }); });
    const onRec = async()=>{ if(!(await rp.$('#planAddFab'))) await rp.click('#planNav'); await rp.waitForTimeout(400); await rp.click('#planAddFab'); await rp.click('.addfan [data-way="talk"]'); await rp.waitForTimeout(300); };
    parses = []; words = []; calls = []; await onRec(); s = await rp.evaluate(()=>({ hint:document.querySelector('#talkHint').textContent, note:document.querySelector('.talknote').textContent })); await R.shot('recipe'); ok('on Recipes, Talk listens at once and says what it takes', /mushroom quiche/.test(s.hint) && /Google/.test(s.note), JSON.stringify(s));
    await R.say('mushroom quiche'); await rp.waitForFunction(()=>/mushroom quiche/.test((document.querySelector('.talkheard')||{}).textContent||'')); await rp.click('#talkDone'); await rp.waitForSelector('.rwall.web .rwc'); s = await rp.inputValue('#webQ');
    ok('a dish said is searched for, with the words in the box', said.join()==='mushroom quiche' && s==='mushroom quiche' && !parses.length && !reads.length && !(await rp.$('#talkSheet')), JSON.stringify([said, s, parses]));
    await onRec(); await R.say('Lentil soup for four. Three hundred grams of red lentils, one onion, two carrots.'); await rp.waitForFunction(()=>/carrots/.test((document.querySelector('.talkheard')||{}).textContent||'')); await R.say('Fry the onion, add the rest and simmer for twenty five minutes.'); await rp.waitForFunction(()=>/twenty five/.test((document.querySelector('.talkheard')||{}).textContent||'')); await R.shot('recipe-read'); await rp.click('#talkDone'); await rp.waitForSelector('#paSaveOnly');
    ok('a recipe read out is written down whole, and shown to check', reads.length===1 && /^Lentil soup for four.*carrots\. Fry the onion/.test(reads[0].text||'') && !parses.length && said.length===1, JSON.stringify([reads, parses, said]));
    await rp.click('.rpage #paBack'); ok('…Back has the words in the box, to put right', /Lentil soup for four/.test(await rp.inputValue('#webQ')), ''); await rp.click('#webBack');
    await onRec(); await R.say('Beef stew. Five hundred grams of beef, two carrots, one onion, a litre of stock.'); await rp.waitForFunction(()=>/litre/.test((document.querySelector('.talkheard')||{}).textContent||'')); mode = 'busy'; await R.say('Brown the beef'); await rp.waitForFunction(()=>/Google is busy/.test(document.querySelector('#talkErr').textContent)); mode = ''; await rp.click('#talkDone'); await rp.waitForSelector('#webQ'); await rp.waitForTimeout(500);
    ok('when a part was lost, it is said and nothing is read until the words are looked over', reads.length===1 && /didn't come back/.test(await rp.locator('#webMid').textContent()) && !!(await rp.$('#webGo')), JSON.stringify(reads.length)); await R.shot('recipe-lost');
    await rp.click('#webBack'); await onRec(); await rp.click('#talkKbd'); await rp.waitForTimeout(300); s = await R.see(); ok('Use the keyboard opens the page with the box ready, and stops listening', !s.sheet && s.focus==='webQ' && s.live===0, JSON.stringify(s)); await R.ctx.close();
    const N = await mk({ ls:{ ml_talkrec:'0' } }); await N.page.click('#planNav'); await N.page.waitForTimeout(400); await N.page.click('#planAddFab'); await N.page.click('.addfan [data-way="talk"]'); await N.page.waitForTimeout(400); s = await N.see(); ok('turned off, it is the page and the keyboard\'s own microphone, and none is asked for', s.focus==='webQ' && s.asked===0 && /microphone on your keyboard/.test(await N.page.locator('#webMid').textContent()), JSON.stringify(s)); await N.ctx.close();
    ok('no page errors', errors.length===0, errors.join(' | '));
  }catch(e){ ok('suite ran to the end', false, String(e && e.message || e).slice(0,400)); }
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c) pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x&&!c?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
