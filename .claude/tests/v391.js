/* v3.91 — Share list works for anyone (O, Dec 27: "I want to make sure share list works properly and is able to share list with anyone").

   The fake database here enforces the access rules (as v299's), keeps this phone's own stale copy of a record when asked, and can be read and
   changed by the suite as "another phone". The whole of it was also run once with the real Firebase SDK, two to seven phones and the repo's rules in
   Firebase's own emulator (December 2026); that cannot run here.

   WHAT THESE CHECKS HAVE TO PROVE:
   A. the link's logic: a key ends in 7 days; ".0" is off; one with no end is an old one; what an address asks for at start; an invite found in a message;
      the QR code is the one an independent reader decoded (its fingerprint);
   B. the Share list sheet, from Settings and from Your lists: the link from the server, how long it lasts, WhatsApp, SMS, QR, copy, Share link; a link that
      another phone turned off is never handed out; turning it off; a new one; no signal ends in words;
   C. an invite asks first: a new phone gives a name; one with its own lists can say Not now; expired and refused are told; nothing is joined, read or kept before the yes;
      the list that arrives is never written over by an empty one;
   D. an iPhone: Safari's address keeps the key, the Home Screen app opens on the invite and gets in, and from then on opens the list used last; Join with a link
      takes a pasted message;
   E. People: read from the server, not this phone's old copy; more than four people; Remove takes the name off the list record too (put back as this phone had
      written it before) and turns the link off; a phone taken off settles on its note, without redrawing for ever; a link past its end is turned off by the first phone to open;
   SUPERSEDED by v4.11: Settings' Invite someone is now Invite someone home, the same sheet with every list in the link (v411q); one list's own is Add a member in its ⋯.
   F. French, a 320px phone, dark: nothing cut, every button big enough. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: what the ⋯ held is reached where it is now
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x===undefined?'':typeof x==='string'?x:JSON.stringify(x)]);
const FSTUB = `const S = window.__srv; S.subs = [];
const J = v => v===undefined ? undefined : JSON.parse(JSON.stringify(v)), DEL = new (class Gone{})();
export const initializeApp=()=>({}); export const getFirestore=()=>({}); export const initializeFirestore=()=>({});
export const persistentLocalCache=()=>({}); export const persistentMultipleTabManager=()=>({});
export const doc=(db,...p)=>({ kind:'doc', path:p.join('/') }); export const collection=(db,...p)=>({ kind:'col', path:p.join('/') }); export const deleteField=()=>DEL;
const deny = () => Object.assign(new Error('Missing or insufficient permissions.'), { code:'permission-denied' });
const uid = () => { const u = window.__auth && window.__auth.currentUser; return u ? u.uid : ''; };
const member = c => { const a = S.docs['access/'+c]; return !!(uid() && a && a.acl && a.acl[uid()] === true); };
const canRead = p => { const s = p.split('/'); return s[0]==='access' ? !S.docs[p] || member(s[1]) : s[0]==='lists' ? member(s[1]) : true; };
const canWrite = (p, d) => { const s = p.split('/'); if(s[0]==='access'){ const a = S.docs[p]; if(!uid()) return false; if(!a || member(s[1])) return true;
    return Object.keys(d.acl||{}).join()===uid() && Object.keys(a.acl).length < 12 && ((a.openUntil||0) > Date.now() || (d.joinProof||{})[uid()] === a.joinKey); }
  if(s[0]==='lists'){ if(s.length===2 && ((d.members||[]).length > 4)) return false; return s.length===2 && !S.docs[p] ? true : member(s[1]); } return true; };
const mergeD=(a,b)=>{ const o=Object.assign({}, a||{}); for(const k of Object.keys(b||{})){ const v=b[k]; if(v===DEL) delete o[k]; else o[k]=(v && typeof v==='object' && !Array.isArray(v)) ? mergeD(o[k] && typeof o[k]==='object' ? o[k] : {}, v) : v; } return o; };
const sortD=v=>Array.isArray(v)?v.map(sortD):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sortD(v[k])])):v;   // the real one gives keys back sorted
const docSnap=(p,old)=>{ const d=old||S.docs[p]; return { id:p.split('/').pop(), exists:()=>d!==undefined, data:()=>sortD(J(d)), metadata:{ hasPendingWrites:false, fromCache:!!old } }; };
const colSnap=p=>({ docs:Object.keys(S.docs).filter(k=>k.indexOf(p+'/')===0 && k.slice(p.length+1).indexOf('/')<0).map(k=>docSnap(k)), metadata:{ hasPendingWrites:false, fromCache:false } });
function tell(s){ if(!S.subs.includes(s)) return; if(!canRead(s.r.path)){ S.subs=S.subs.filter(x=>x!==s); if(s.er) s.er(deny()); return; } s.cb(s.r.kind==='doc' ? docSnap(s.r.path) : colSnap(s.r.path)); }
const fire=window.__fire=()=>S.subs.slice().forEach(s=>setTimeout(()=>tell(s), 0));
export function onSnapshot(r, a, b, c){ const s={ r, cb:typeof a==='function'?a:b, er:typeof a==='function'?b:c }; S.subs.push(s); S.asked=(S.asked||0)+1;
  const old=(S.old||{})[r.path]; if(old) setTimeout(()=>{ if(S.subs.includes(s)) s.cb(docSnap(r.path, old)); }, 0);
  setTimeout(()=>tell(s), old ? 120 : (S.slow||20)); return ()=>{ S.subs=S.subs.filter(x=>x!==s); }; }
function write(r, d, o){ if(!canWrite(r.path, d)){ S.no=(S.no||0)+1; throw deny(); } S.writes.push({ path:r.path, data:J(d) }); S.docs[r.path]=(o && o.merge) ? mergeD(S.docs[r.path], d) : J(d); }
export async function setDoc(r, d, o){ await 0; write(r, d, o); fire(); }
export async function runTransaction(db, fn){ if(S.offline) return new Promise(()=>{}); await new Promise(r=>setTimeout(r, 80)); const w=[]; const v=await fn({ get:async r=>{ if(!canRead(r.path)) throw deny(); return docSnap(r.path); }, set:(...x)=>w.push(x) }); w.forEach(x=>write(...x)); if(w.length) fire(); return v; }
export function writeBatch(){ const ops=[]; return { set(r,d,o){ ops.push([r,d,o]); }, async commit(){ if(ops.some(([r,d])=>!canWrite(r.path, d))) throw deny(); ops.forEach(x=>write(...x)); fire(); } }; }
export default {};`;
const AUTHSTUB = `export const indexedDBLocalPersistence={}, browserLocalPersistence={}; const user=id=>({ uid:id, isAnonymous:true, getIdToken:async()=>'tok' });
const A={ currentUser:null }; let cb=null; window.__auth=A; export function initializeAuth(){ return A; } export function onAuthStateChanged(a,f){ cb=f; setTimeout(()=>f(A.currentUser),0); return ()=>{}; }
export async function signInAnonymously(){ await new Promise(r=>setTimeout(r,60)); A.currentUser=user('me'); if(cb) cb(A.currentUser); return { user:A.currentUser }; }`;
const it=(id,n)=>({ id, name:n, cat:'dairy', qty:1, weight:'', checked:false, tags:[], ts:1000 });
const DOC=o=>Object.assign({ items:[], itemTomb:{}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:['Sam'], name:'Groceries', baMeta:{label:'Buy again',emoji:'b',img:'',pos:99}, predictReset:0, purch:{}, plan:{days:{},recipes:[],saved:[]}, parts:['items','regulars','prices','spend'], v:4 }, o||{});
const NOW=Date.now(), KEY='abcdefghijklmnopqrstuv', live=KEY+'.'+Math.floor(NOW/1000+3*86400), over=KEY+'.'+Math.floor(NOW/1000-60);
const IOS='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';

(async () => {
  const [port,out]=process.argv.slice(2), errors=[]; const base=`http://127.0.0.1:${port}/index.html`;
  const browser = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium' });
  /* a phone. srv: the server's records; me/lists: what the phone knows; old: its stale copies */
  const phone = async(o)=>{ const ctx = await browser.newContext({ viewport:{ width:o.w||390, height:844 }, deviceScaleFactor:2, hasTouch:true, ...(o.ios?{ userAgent:IOS }:{}) });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body:/firebase-auth\.js/.test(r.request().url()) ? AUTHSTUB : FSTUB }));
    const page = await ctx.newPage(); page.setDefaultTimeout(7000);
    page.on('console',m=>{ if(m.type()==='error' && !/Failed to load resource/i.test(m.text())) errors.push(m.text().slice(0,160)); }); page.on('pageerror',e=>errors.push('PAGEERR '+e.message)); page.on('dialog',d=>d.accept());
    await page.addInitScript(`(()=>{ const saved=localStorage.getItem('t_docs'); window.__srv={ docs:saved?JSON.parse(saved):${JSON.stringify(o.srv)}, old:${JSON.stringify(o.old||{})}, writes:[] }; addEventListener('pagehide',()=>localStorage.setItem('t_docs',JSON.stringify(window.__srv.docs)));
      let clip=''; Object.defineProperty(navigator,'clipboard',{ configurable:true, value:{ writeText:async t=>{ clip=String(t); }, readText:async()=>clip } });   /* the real one is shared by every page of the browser */
      window.__sent=[]; Object.defineProperty(navigator,'share',{ configurable:true, value:d=>{ window.__sent.push(d); return Promise.resolve(); } }); ${o.ios?`Object.defineProperty(navigator,'standalone',{ configurable:true, get:()=>${!!o.app} });`:''}
      if(localStorage.getItem('t_on')) return; localStorage.setItem('t_on','1'); localStorage.setItem('ml_installhint','1'); localStorage.setItem('ml_appmig163','1'); ${o.fr?"localStorage.setItem('ml_lang','fr');":''}${o.dark?"localStorage.setItem('ml_theme','dark');":''}
      ${o.me?`localStorage.setItem('ml_me',${JSON.stringify(o.me)}); localStorage.setItem('ml_onb','{"done":1}'); localStorage.setItem('ml_lists',${JSON.stringify(JSON.stringify(o.lists))}); localStorage.setItem('ml_lastlist',${JSON.stringify(o.lists[0].code)});`:''} })()`);
    const P={ page, ctx }; P.go=async(q,w)=>{ await page.goto(base+(q||''),{ waitUntil:'domcontentloaded' }); await page.waitForTimeout(w||900); };
    P.tap=async(s,w)=>{ await page.locator(s).first().click(); await page.waitForTimeout(w||350); }; P.has=s=>page.evaluate(s=>!!document.querySelector(s),s); P.ls=k=>page.evaluate(k=>localStorage.getItem(k),k);
    P.txt=s=>page.evaluate(s=>{ const e=document.querySelector(s||'#app'); return e?e.innerText.replace(/\s+/g,' ').trim():''; },s); P.db=p=>page.evaluate(p=>window.__srv.docs[p],p);
    P.set=(p,v)=>page.evaluate(([p,v])=>{ Object.assign(window.__srv.docs[p],v); window.__fire(); },[p,v]); P.shot=async n=>{ if(out) await page.screenshot({ path:out.replace(/\.png$/,'')+'-'+n+'.png' }); };
    P.account=async()=>{ await openSettings(page, true); await page.waitForTimeout(500); await page.evaluate(()=>[...document.querySelectorAll('.optsect')].find(x=>x.dataset.sect==='Account').click()); await page.waitForTimeout(350); };
    P.code=()=>P.ls('ml_lastlist'); P.items=()=>page.evaluate(()=>(JSON.parse(localStorage.getItem('ml_cache_'+localStorage.getItem('ml_lastlist'))||'{}').items||[]).map(i=>i.name).sort().join());
    await P.go(o.q, o.wait); return P; };
  const ACL=(ids,k,x)=>Object.assign({ acl:Object.fromEntries(ids.map(([u])=>[u,true])), names:Object.fromEntries(ids), joinKey:k, openUntil:0, joinProof:{} }, x||{});
  const SRV=(k,x)=>({ 'lists/shared1':DOC(), 'lists/shared1/items/a':it('a','Milk'), 'access/shared1':ACL([['u2','Sam']],k), ...(x||{}) });
  const OWN={ 'lists/own1':DOC({ members:['O'], name:'Home' }), 'lists/own1/items/b':it('b','Soap'), 'access/own1':ACL([['me','O']],live) }, MINE={ me:'O', lists:[{ code:'own1', name:'Home' }] };
  const small = P => P.page.evaluate(()=>[...document.querySelectorAll('#shareSheet button, #shareSheet a, #joinSheet button, #invitePage button')].filter(b=>{ const r=b.getBoundingClientRect(); return r.height<42 || r.width<42; }).map(b=>b.id));
  const cut = P => P.page.evaluate(()=>[...document.querySelectorAll('#shareSheet *, #joinSheet *, #invitePage *')].filter(e=>!/svg|path|rect|input/i.test(e.tagName) && !e.closest('.shurl') && e.scrollWidth>e.clientWidth+1 && e.clientWidth).map(e=>e.id||e.className||e.textContent.slice(0,30)).concat(document.documentElement.scrollWidth>innerWidth?['page']:[]));

  const A = async()=>{ /* ── the link's logic ── */
    const K = await import('file://'+path.join(ROOT,'js/sharekey.js')), Q = await import('file://'+path.join(ROOT,'js/qr.js')), n=NOW, k=K.openKey(n);
    ok('a new key: 22 characters and an end 7 days on, inside the database\'s 16 to 64', /^[A-Za-z0-9_-]{22}\.\d{10}$/.test(k) && Math.abs(K.keyEnd(k)-n-7*864e5)<1000 && K.newKey()!==K.newKey(), k);
    ok('live, over, off and without an end are four different things', K.keyShares(k,n) && !K.keyOver(k,n) && K.keyOver(over,n) && !K.keyShares(over,n) && K.keyOver(K.shutKey(),n) && K.keyEnd(K.shutKey())===0 && !K.keyOver(KEY,n) && !K.keyShares(KEY,n));
    const sw=o=>K.startWith(Object.assign({ code:'c1', k:live }, o));
    ok('what an address asks for', [sw({}), sw({ known:true }), sw({ known:true, gone:true }), sw({ shortcut:true }), sw({ home:true, used:live, known:true }), sw({ home:true, used:live, gone:true }), sw({ home:true, used:'x', known:true }), sw({ used:live, known:true }), sw({ k:'' })].join()==='invite,open,invite,open,start,start,open,open,', 'got');
    const i=K.inviteIn(`Join my list “Groceries” on Market List: https://x.app/?list=abc123&k=${live}. See you!`);
    ok('an invite is found in a whole message, and nothing else is one', i && i.code==='abc123' && i.k===live && !K.inviteIn('https://x.app/?list=abc123') && !K.inviteIn('hello') && !K.inviteIn('?list=a/b&k='+live));
    const h=t=>require('crypto').createHash('sha256').update(Q.qrMatrix(t).map(r=>r.map(c=>c?1:0).join('')).join('\n')).digest('hex').slice(0,16);
    ok('the QR code is the one a separate reader decoded, short, usual and longest; too long gives none', h('HELLO')==='c346c75add569873' && h('https://grocery-app-2-sage.vercel.app/?list=abcdefghijklmnopqrstuvwxy&k=5majSD3f7v0mPmuh0UcL6A.1800902741')==='0514941beffa67c2' && h('x'.repeat(287))==='8c89cf96ef607e58' && Q.qrMatrix('x'.repeat(451))===null);
    const src=fs.readFileSync(path.join(ROOT,'js/app.js'),'utf8'), sw2=fs.readFileSync(path.join(ROOT,'sw.js'),'utf8');
    ok('ml_ki_ is in both look exclusion lists; the three new files are kept for no signal', (src.match(/\|ml_ki_\|/g)||[]).length===2 && ['sharekey','invite','qr'].every(f=>new RegExp('"/js/'+f+'\\.js\\?v=').test(sw2))); };

  const B = async()=>{ /* ── the sheet ── */
    const P = await phone(Object.assign({ srv:{ ...OWN, 'access/own1':ACL([['me','O'],['u2','Sam'],['u3','Ann']], KEY, { openUntil:NOW+9e8 }) } }, MINE)); await P.set('access/own1',{ acl:{ me:true, u2:true, u3:false } });
    await P.account(); await P.tap('#optShare',700); const url=await P.txt('#shUrl'), a=await P.db('access/own1');
    ok('Invite someone opens Share list: a link with an end, the first month closed, the place of someone taken off freed', /\?list=own1&k=[A-Za-z0-9_-]{22}\.\d{10}&home=1$/.test(url) && url.endsWith(a.joinKey+'&home=1') && a.openUntil===0 && Object.keys(a.acl).sort().join()==='me,u2' && !('u3' in a.names), [url,a]);
    const t=await P.txt('#shareSheet'); ok('it says who the link lets in, and for how long', /They share it all/.test(t) && /Valid for 7 days/.test(t), t);
    const l=await P.page.evaluate(()=>['shWa','shSms'].map(i=>document.getElementById(i).href)); ok('WhatsApp and SMS carry the message and the link', l[0].startsWith('https://wa.me/?text=') && l[1].startsWith('sms:?&body=') && l.every(x=>decodeURIComponent(x).endsWith('household on Market List: '+url)), l);
    await P.tap('#shGo'); await P.tap('#shCopy'); const s=await P.page.evaluate(async()=>[window.__sent[0], await navigator.clipboard.readText()]); ok('Share link gives it to the phone\'s share sheet, Copy copies it', s[0].url===url && /household/.test(s[0].text) && s[1]===url, s);
    await P.tap('#shQr'); ok('the QR code shows, dark on white, 200px or more', await P.page.evaluate(()=>{ const v=document.querySelector('.shqr svg'), p=v.querySelectorAll('path'); return v.getBoundingClientRect().width>=200 && p[0].getAttribute('fill')==='#fff' && p[1].getAttribute('fill')==='#000'; })); await P.shot('share');
    ok('every button is big enough and nothing is cut', !(await small(P)).length && !(await cut(P)).length, [await small(P), await cut(P)]);
    await P.tap('#shOff',500); ok('turned off: the database has a key nobody was given', /The link is off/.test(await P.txt('#shareSheet')) && /\.0$/.test((await P.db('access/own1')).joinKey) && !(await P.has('#shUrl')));
    await P.tap('#shNew',500); const u2=await P.txt('#shUrl'); ok('…and a new one is another link', u2 && u2!==url, u2);
    await P.page.mouse.click(200,40); await P.page.waitForTimeout(300); await P.set('access/own1',{ joinKey:KEY+'.0' }); await P.tap('#optShare',600); const u3=await P.txt('#shUrl'); ok('a link another phone turned off meanwhile is not handed out', u3!==u2 && u3.endsWith((await P.db('access/own1')).joinKey+'&home=1'), u3);
    await P.set('access/own1',{ joinKey:live }); await P.page.mouse.click(200,40); await P.page.waitForTimeout(300); await P.tap('#optShare',600); ok('a link that is still good is shared again, with its day', (await P.txt('#shUrl')).endsWith(live+'&home=1') && /Valid until \w{3}/.test(await P.txt('#shareSheet')), await P.txt('#shareSheet'));
    await P.page.evaluate(()=>{ window.__srv.offline=true; const st=window.setTimeout; window.setTimeout=(f,ms,...x)=>st(f, ms===15000?300:ms, ...x); }); await P.page.mouse.click(200,40); await P.page.waitForTimeout(300); await P.tap('#optShare',100); const busy=await P.txt('#shareSheet [role="status"]'); await P.page.waitForTimeout(600);
    ok('no answer: a busy line, then plain words and Try again', /Getting the link/.test(busy) && /No answer from the database/.test(await P.txt('#shareSheet')) && await P.has('#shAgain'), [busy, await P.txt('#shareSheet')]);
    await P.page.evaluate(()=>{ window.__srv.offline=false; }); await P.tap('#shAgain',500); ok('…which then works', (await P.txt('#shUrl')).endsWith(live+'&home=1')); await P.ctx.close(); };

  const C = async()=>{ /* ── an invite asks first ── */
    let P = await phone({ srv:SRV(live), q:`?list=shared1&k=${live}` }); await P.shot('invite');
    ok('a new phone is asked for a name; nothing is joined, read or kept', await P.has('#invName') && Object.keys((await P.db('access/shared1')).acl).join()==='u2' && !(await P.ls('ml_lastlist')) && !(await P.ls('ml_lists')) && await P.page.evaluate(()=>!window.__srv.asked), await P.txt());
    await P.tap('#invGo'); ok('no name: it asks for one', /Type your name/.test(await P.txt())); await P.page.fill('#invName','Ben'); await P.tap('#invGo',900);
    const d=await P.db('lists/shared1'), a=await P.db('access/shared1'); ok('Join: on the list by name, the list as it was, and it is shown', d.members.join()==='Sam,Ben' && d.name==='Groceries' && a.names.me==='Ben' && a.joinProof.me===live && await P.items()==='Milk' && !/k=/.test(P.page.url()), [d.members, a, P.page.url()]); await P.ctx.close();
    P = await phone({ srv:SRV(live), q:`?list=shared1&k=${live}` }); await P.tap('#invNo',1200); await P.page.waitForSelector('#joinName', { timeout:9000 }).catch(() => {}); ok('…or it starts a list of its own', await P.has('#joinName') && (await P.ls('ml_lastlist'))!=='shared1' && Object.keys((await P.db('access/shared1')).acl).join()==='u2'); await P.ctx.close();
    P = await phone(Object.assign({ srv:{ ...OWN, ...SRV(live) }, q:`?list=shared1&k=${live}` }, MINE)); ok('a phone with lists is asked too', /Join as O/.test(await P.txt()), await P.txt());
    await P.tap('#invNo',500); ok('Not now: back on their own list, nothing joined', await P.items()==='Soap' && !(await P.db('access/shared1')).acl.me && JSON.parse(await P.ls('ml_lists')).length===1 && /list=own1/.test(P.page.url()));
    await P.go(`?list=shared1&k=${live}`); await P.tap('#invGo',900); ok('Join: the list is added beside their own, with their name on it', await P.code()==='shared1' && await P.items()==='Milk' && JSON.parse(await P.ls('ml_lists')).map(x=>x.code).join()==='own1,shared1' && (await P.db('lists/shared1')).members.join()==='Sam,O' && (await P.db('lists/own1')).members.join()==='O');
    await P.go(`?list=shared1&k=${live}`); ok('the same link again just opens the list', !(await P.has('#invitePage')) && await P.items()==='Milk'); await P.ctx.close();
    P = await phone({ srv:SRV(over), q:`?list=shared1&k=${over}` }); ok('an expired invite says so and offers no Join', /has expired/.test(await P.txt()) && !(await P.has('#invGo')) && await P.has('#invPaste'), await P.txt()); await P.ctx.close();
    P = await phone({ srv:SRV(KEY+'.0'), q:`?list=shared1&k=${live}` }); await P.page.fill('#invName','Ben'); await P.tap('#invGo',600); ok('one that was turned off is refused in plain words', /no longer works/.test(await P.txt()) && !(await P.db('access/shared1')).acl.me, await P.txt());
    await P.tap('#invPaste'); await P.page.fill('#joinV','hello'); await P.tap('#joinGo'); ok('what is not an invite is told apart', /isn't a Market List invite/.test(await P.txt('#joinSheet'))); await P.ctx.close();
    /* a name given before the list has come (an address with a code and no key): the list on the server is not replaced by an empty one */
    P = await phone({ srv:SRV(KEY,{ 'access/shared1':ACL([['u2','Sam']],KEY,{ openUntil:NOW+9e8 }) }), q:'?list=shared1', wait:250 }); await P.page.evaluate(()=>{ window.__srv.slow=900; }); await P.page.fill('#joinName','Ben'); await P.tap('#joinBtn',2600); const e=await P.db('lists/shared1');
    ok('a name given before the list has arrived waits for it', e.members.join()==='Sam,Ben' && e.name==='Groceries' && e.v===4 && await P.items()==='Milk', e); await P.ctx.close(); };

  const D = async()=>{ /* ── an iPhone ── */
    let P = await phone({ ios:true, srv:SRV(live), q:`?list=shared1&k=${live}` }); ok('Safari on an iPhone tells someone who has the app how to use the invite there', /already on your Home Screen/.test(await P.txt()) && await P.has('#invCopy') && !(await small(P)).length, await P.txt()); await P.shot('safari');
    await P.tap('#invCopy'); ok('Copy invite copies the link', (await P.page.evaluate(()=>navigator.clipboard.readText())).endsWith(`?list=shared1&k=${live}`));
    await P.page.fill('#invName','Cam'); await P.tap('#invGo',900); const u=P.page.url(); ok('joined in Safari, its address keeps the key for Add to Home Screen', u.endsWith(`?list=shared1&k=${live}`), u); await P.ctx.close();
    P = await phone({ ios:true, app:true, srv:SRV(live), q:u.slice(u.indexOf('?')) }); ok('the Home Screen app opens on the invite, without Safari\'s advice', await P.has('#invName') && !(await P.has('#invCopy'))); await P.page.fill('#invName','Cam'); await P.tap('#invGo',900); ok('…gets in, and its address is clean', await P.items()==='Milk' && !/k=/.test(P.page.url()));
    await P.tap('#listSwitch'); await P.tap('#newList'); await P.page.fill('#newListName','Hardware'); await P.tap('#newListCreate',700); const h=await P.code(); await P.go(u.slice(u.indexOf('?'))); ok('opened again by its icon it shows the list used last', await P.code()===h && h!=='shared1' && !(await P.has('#invitePage'))); await P.ctx.close();
    P = await phone(Object.assign({ ios:true, app:true, srv:{ ...OWN, ...SRV(live) } }, MINE)); await P.page.evaluate(k=>navigator.clipboard.writeText('Join my list: https://x.app/?list=shared1&k='+k), live); await P.tap('#listSwitch'); await P.tap('#joinLink'); await P.shot('join'); ok('Your lists has Join with a link', await P.has('#joinSheet') && !(await small(P)).length);
    await P.tap('#joinPaste',900); ok('Paste takes the message, and they are on the list', await P.code()==='shared1' && await P.items()==='Milk' && (await P.db('lists/shared1')).members.join()==='Sam,O'); await P.ctx.close(); };

  const E = async()=>{ /* ── People ── */
    const six=[['me','O'],['u1','Ann'],['u2','Sam'],['u3','Bea'],['u4','Cy'],['u5','Dee']], L={ ...OWN, 'lists/own1':DOC({ members:['O','Ann','Sam','Bea'], name:'Home' }), 'access/own1':ACL(six,live) };
    let P = await phone(Object.assign({ srv:L, old:{ 'access/own1':ACL([['me','O']],KEY) } }, MINE)); await P.account(); await P.tap('[data-optfold="People"]',500); await P.shot('people');
    ok('People comes from the server, not this phone\'s old copy, and holds more than four', await P.page.evaluate(()=>document.querySelectorAll('[data-access-rm]').length)===5 && await P.page.evaluate(()=>document.querySelectorAll('[data-switch-user]').length)===6 && /works until/.test(await P.txt('#accessBox')), await P.txt('#accessBox'));
    /* this phone writes the record without Zoe; another phone adds Zoe; taking Zoe off is the same text as before, and must be written all the same */
    await P.set('lists/own1',{ members:['O','Ann','Sam'] }); await P.page.waitForTimeout(200); await P.page.evaluate(()=>[...document.querySelectorAll('.navbtn')].find(b=>/Shop/.test(b.textContent)).click()); await P.page.waitForTimeout(700); await P.tap('#listSwitch'); await P.tap('[data-list-more]'); await P.page.evaluate(()=>{ window.prompt=()=>'House'; }); await P.tap('[data-lo-rename]',500);
    ok('(this phone has written the record)', (await P.db('lists/own1')).name==='House'); await P.page.mouse.click(200,40); await P.page.waitForTimeout(300);
    await P.page.evaluate(()=>{ const a=window.__srv.docs['access/own1']; a.acl.u9=true; a.names.u9='Zoe'; window.__srv.docs['lists/own1'].members=['O','Ann','Sam','Zoe']; window.__fire(); }); await P.page.waitForTimeout(300); await P.account(); await P.tap('[data-optfold="People"]',500); await P.tap('[data-access-rm="u9"]',900); const a=await P.db('access/own1'), d=await P.db('lists/own1');
    ok('Remove: out of the record, the name off the list, the link off', !('u9' in a.acl) && !('u9' in a.names) && d.members.join()==='O,Ann,Sam' && /\.0$/.test(a.joinKey), [a,d.members]); await P.ctx.close();
    P = await phone(Object.assign({ srv:{ ...OWN, 'access/own1':ACL([['u2','Sam']],KEY+'.0') }, old:{ 'access/own1':ACL([['me','O'],['u2','Sam']],live) }, wait:1500 }, MINE)); const n=await P.page.evaluate(()=>new Promise(r=>{ const a=window.__srv.asked; setTimeout(()=>r(window.__srv.asked-a),1200); }));
    ok('a phone taken off settles on its note, and stops asking', await P.has('#lockNote') && n<=1, n); await P.shot('off'); await P.set('access/own1',{ joinKey:live }); await P.page.evaluate(k=>navigator.clipboard.writeText('?list=own1&k='+k), live); await P.tap('#lockJoin'); await P.tap('#joinPaste',900); ok('…from which a new invite lets it back in', !(await P.has('#lockNote')) && (await P.db('access/own1')).acl.me===true && await P.items()==='Soap', await P.txt()); await P.ctx.close();
    P = await phone(Object.assign({ srv:{ ...OWN, 'access/own1':ACL([['me','O']],over) } }, MINE)); await P.page.waitForTimeout(300); ok('a link past its end is turned off by the first phone to open', /\.0$/.test((await P.db('access/own1')).joinKey)); await P.ctx.close(); };

  const F = async()=>{ /* ── French, narrow, dark ── */
    let P = await phone(Object.assign({ srv:OWN, fr:true, dark:true, w:320 }, MINE)); await P.account(); await P.tap('#optShare',600); await P.tap('#shQr'); await P.shot('fr'); const t=await P.txt('#shareSheet'); ok('Share list in French on a small dark phone: nothing cut', /Inviter quelqu’un à la maison/.test(t) && /Valable/.test(t) && !/Valid|Make a|Turn the/.test(t) && !(await cut(P)).length && !(await small(P)).length, [t, await cut(P), await small(P)]);
    await P.tap('#shOff',500); ok('…and turned off', /désactivé/.test(await P.txt('#shareSheet')) && !(await cut(P)).length); await P.ctx.close();
    P = await phone({ srv:SRV(live), fr:true, w:320, ios:true, q:`?list=shared1&k=${live}` }); const i=await P.txt(); ok('…and the invite', /Vous êtes invité/.test(i) && !/Join|Copy/.test(i) && !(await cut(P)).length, [i, await cut(P)]); await P.ctx.close(); };

  const run = async(n,f)=>{ try{ await f(); }catch(e){ ok('part '+n+' ran to the end', false, String(e && e.message).slice(0,300)); } };
  await Promise.all([run('A',A), run('B',B), run('C',C), run('D',D), run('E',E), run('F',F)]);
  ok('no console errors anywhere in the run', !errors.length, errors.slice(0,5)); await browser.close();
  results.forEach(([n,c,x])=>console.log(`${c?'PASS':'FAIL'}  ${n}${c?'':'   '+x}`)); console.log(`\n${results.filter(r=>r[1]).length}/${results.length} passed`);
})();
