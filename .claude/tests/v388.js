/* v3.88 — added while you shop, in its place with a New tag (the household, 26 December 2026, from the Shop mock-ups: "in its place with a new tag").

   WHAT THESE CHECKS HAVE TO PROVE:
   - js/trip.js in Node: a trip begins with a sign and is over 90 minutes after the last one, or on another list; only an unticked item that this phone did
     not hold, added by someone else since the trip began, is new; the line counts the ones not shown yet, and names one person only;
   - in the app, a real server exchange (two phones, items as records): nothing is new before a trip; after a tick, what another phone adds stands in its
     usual place with a New tag and the accent colour round it, and the line at the top says "2 new from Sam"; my own adds and an amount changed by someone else are not new;
   - Show opens a closed category, brings the tile on screen and takes the line away, the tag stays; a new arrival brings the line back;
   - it survives a reload; a tick takes the tag off, an untick gives it back; Done ends it; nothing of it is sent to the server;
   - the tag fits in every tile size, Full and dark included, and in French; no tile changes size because of it;
   - ml_trip is a phone's own, so a saved look never carries it; trip.js is versioned and precached. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x===undefined?'':String(x)]);
const FSTUB = `const S = window.__srv || (window.__srv = { docs:{}, subs:[], writes:[], refuse:false });
S.subs = [];
const J = v => v===undefined ? undefined : JSON.parse(JSON.stringify(v));
export const initializeApp=()=>({}); export const getFirestore=()=>({}); export const initializeFirestore=()=>({});
export const persistentLocalCache=()=>({}); export const persistentMultipleTabManager=()=>({});
export const doc=(db,...p)=>({ kind:'doc', path:p.join('/') });
export const collection=(db,...p)=>({ kind:'col', path:p.join('/') });
const meta = { hasPendingWrites:false, fromCache:false };
function docSnap(p){ const d=S.docs[p]; return { id:p.split('/').pop(), exists:()=>d!==undefined, data:()=>J(d), metadata:meta }; }
function colSnap(p){ return { docs:Object.keys(S.docs).filter(k=>k.indexOf(p+'/')===0 && k.slice(p.length+1).indexOf('/')<0).map(docSnap), metadata:meta }; }
function snapOf(r){ return r.kind==='doc' ? docSnap(r.path) : colSnap(r.path); }
function fire(){ S.subs.slice().forEach(s=>setTimeout(()=>{ if(S.subs.includes(s)) s.cb(snapOf(s.r)); }, 0)); }
S.set = (p, d) => { S.docs[p] = J(d); fire(); };
export function onSnapshot(r, a, b){ const cb = typeof a==='function' ? a : b; const s={ r, cb }; S.subs.push(s);
  setTimeout(()=>{ if(S.subs.includes(s)) cb(snapOf(r)); }, 0); return ()=>{ S.subs = S.subs.filter(x=>x!==s); }; }
const refused = p => S.refuse && /^lists\\/[^/]+\\/items\\//.test(p);
const deny = () => Object.assign(new Error('Missing or insufficient permissions.'), { code:'permission-denied' });
export async function setDoc(r, d){ if(refused(r.path)) throw deny(); S.writes.push({ path:r.path, data:J(d), batch:0 }); S.docs[r.path]=J(d); fire(); }
export function writeBatch(){ const ops=[]; return { set(r,d){ ops.push([r,d]); },
  async commit(){ if(ops.some(([r])=>refused(r.path))) throw deny(); S.batches=(S.batches||0)+1;
    ops.forEach(([r,d])=>{ S.writes.push({ path:r.path, data:J(d), batch:S.batches }); S.docs[r.path]=J(d); }); fire(); } }; }
export default {};`;
const AUTHSTUB = `export const indexedDBLocalPersistence={}, browserLocalPersistence={};
const A={ currentUser:null }; export function initializeAuth(){ return A; }
export function onAuthStateChanged(a,f){ setTimeout(()=>f(null),0); return ()=>{}; }
export async function signInAnonymously(){ throw Object.assign(new Error('x'),{code:'auth/offline'}); }`;
const it=(id,n,c,x)=>Object.assign({id,name:n,cat:c,qty:1,weight:"",checked:false,tags:[],by:"O",ts:1000}, x||{});
const LIST=[["1","Milk","fresh"],["2","Bread","others"],["3","Apples","fruit"],["4","Pears","fruit"],["5","Butter","fresh"],["6","Rolls","others"],["7","Salmon","meat"],["8","Rice","bulk"],["9","Pasta","bulk"],["10","Flour","bulk"],["11","Sponge","others"],["12","Soap","others"]];
const DOC=()=>({ items:LIST.map(a=>it(...a)), itemTomb:{}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O","Sam","Ana"], name:"Groceries",
  baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0, purch:{}, plan:{days:{},recipes:[],saved:[]}, v:2 });
const seed = extra => `(() => { window.__srv = { docs:JSON.parse(localStorage.getItem("t_srv")||"null") || { "lists/v101": ${JSON.stringify(DOC())} }, subs:[], writes:[], refuse:false };
  if(localStorage.getItem("t_seeded")) return; localStorage.setItem("t_seeded","1");
  localStorage.setItem("ml_cache_v101", JSON.stringify(Object.assign(${JSON.stringify(DOC())}, { mv:2 }))); localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_installhint","1"); localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]");
  localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_store","home"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_theme","light"); ${extra||''} })()`;

async function pure(){ const T = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(ROOT,'js','trip.js'),'utf8'))); const M=60000, t0=1e12;
  let a = T.tripTouch(null, 'L', t0); ok('a sign begins a trip, a later one keeps its beginning', a.s===t0 && T.tripTouch(a,'L',t0+50*M).s===t0 && T.tripTouch(a,'L',t0+50*M).l===t0+50*M, JSON.stringify(a));
  ok('it is over 90 minutes after the last sign, and on another list', T.tripOn(a,'L',t0+89*M) && !T.tripOn(a,'L',t0+91*M) && !T.tripOn(a,'X',t0) && T.tripTouch(a,'L',t0+91*M).s===t0+91*M, '');
  const items=[{id:'old',by:'Sam',ts:t0+M},{id:'n1',by:'Sam',ts:t0+M},{id:'mine',by:'O',ts:t0+M},{id:'tick',by:'Sam',ts:t0+M,checked:true},{id:'before',by:'Sam',ts:t0-5*M},{id:'skew',by:'Sam',ts:t0-M/2},{id:'who',ts:t0+M}];
  const b = T.tripArrivals(a, new Set(['old']), items, 'O', t0+2*M, 'L'); ok('new: not held here, unticked, by someone else, since the trip began (a minute of clock is forgiven)', Object.keys(b.n).join()==='n1,skew', JSON.stringify(b.n));
  ok('…nothing new, and the trip is the same object (no write)', T.tripArrivals(b, new Set(['old']), items, 'O', t0+2*M, 'L')===b && T.tripArrivals(a, new Set(), items, 'O', t0+99*M, 'L')===a, '');
  const c = T.tripArrivals(b, new Set(), [{id:'n2',by:'Ana',ts:t0+M}], 'O', t0+2*M, 'L'), all=items.concat([{id:'n2'}]);
  ok('the line: a count and one name, no name for two people, less what was shown', JSON.stringify([T.tripLine(b,all),T.tripLine(c,all),T.tripLine(T.tripSeen(c,['n1','skew']),all)])==='[{"n":2,"by":"Sam"},{"n":3,"by":""},{"n":1,"by":"Ana"}]', JSON.stringify([T.tripLine(b,all),T.tripLine(c,all),T.tripLine(T.tripSeen(c,['n1','skew']),all)])); }

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[]; let browser;
  try {
    await pure();
    const app=fs.readFileSync(path.join(ROOT,'js','app.js'),'utf8');
    ok('ml_trip stays out of saved looks (both lists), and trip.js is versioned and precached', (app.match(/\|ml_trip\$\|/g)||[]).length===2 && /from "\.\/trip\.js\?v=\d/.test(app) && /"\/js\/trip\.js\?v=\d/.test(fs.readFileSync(path.join(ROOT,'sw.js'),'utf8')), '');
    browser = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium' }); let ctx, page;
    const mk = async extra => { if(ctx) await ctx.close(); ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, serviceWorkers:'block' });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: /firebase-auth\.js/.test(r.request().url()) ? AUTHSTUB : FSTUB }));
      page = await ctx.newPage(); page.setDefaultTimeout(9000);
      page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource|Content Security Policy/i.test(t)) return; errors.push(t.slice(0,160)); });
      page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
      await page.addInitScript(seed(extra)); await open(); };
    const open = async () => { await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await page.waitForTimeout(1800); };
    const shot = async n => { if(out) await page.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }); };
    /* another phone writes an item's record */
    const other = async (id,n,c,by,x) => { await page.evaluate(([p,d])=>window.__srv.set(p,Object.assign({ts:Date.now()},d)), ['lists/v101/items/'+id, Object.assign({id,name:n,cat:c,qty:1,weight:"",checked:false,tags:[],by},x||{})]); await page.waitForTimeout(350); };
    const S = () => page.evaluate(()=>{ const vis=[...document.querySelectorAll('.zoomer [data-pill]')].filter(e=>e.offsetParent&&!e.closest('#checkedbar')), l=document.querySelector('#tripNew');
      return { line:l?l.innerText.replace(/\s+/g,' ').trim():'', news:vis.filter(e=>e.querySelector('.pnew')).map(e=>e.dataset.pill), ring:vis.filter(e=>e.classList.contains('newin')).length, n:vis.length }; });
    const tap = async id => { await page.locator(`#zoomer [data-pill="${id}"]:visible`).first().click(); await page.waitForTimeout(900); };
    await mk('');
    ok('(the list is kept as records on the server, as the household\'s is)', await page.evaluate(()=>!!window.__srv.docs['lists/v101/items/1']), '');
    await other('s0','Yoghurt','fresh','Sam'); let s=await S(); ok('at home, before a trip: what Sam adds is an item like the others', s.n===13 && !s.news.length && !s.line, JSON.stringify(s));
    await tap('2'); await other('s1','Chocolate','others','Sam'); await other('s2','Lemons','fruit','Sam'); s=await S(); await shot('line');
    ok('on a trip: both of Sam\'s have the New tag and the accent colour, and the line counts them', s.line==='2 new from Sam Show' && s.news.slice().sort().join()==='s1,s2' && s.ring===2, JSON.stringify(s));
    ok('…Lemons stands with the fruit, in its usual place', await page.evaluate(()=>{ const c=document.querySelector('[data-pill="s2"]').closest('section'); return !!c.querySelector('[data-pill="3"]'); }), '');
    await other('1','Milk','fresh','O',{qty:3}); ok('an amount someone changed is not new', (await S()).news.length===2, JSON.stringify(await S()));
    await page.locator('#shopAddFab').click(); await page.waitForTimeout(400); await page.locator('#addFan [data-way="type"]').click(); await page.waitForTimeout(900); await page.fill('#mainInput','Honey'); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
    await page.evaluate(()=>{ const b=document.querySelector('.sheet-bg'); if(b) b.click(); }); await page.waitForTimeout(700); s=await S(); ok('what I add myself is not new', s.n===15 && s.news.length===2, JSON.stringify(s));
    const sent = await page.evaluate(()=>JSON.stringify(window.__srv.writes)); ok('nothing of it goes to the server', !/ml_trip|"n":\{/.test(sent), '');

    /* scrolled down, the page holds still when one arrives above */
    await page.evaluate(()=>scrollTo(0, 260)); await page.waitForTimeout(400); const top=()=>page.evaluate(()=>Math.round(document.querySelector('#zoomer [data-pill="11"]').getBoundingClientRect().top)); const y0=await top(); await other('s9','Ham','meat','Sam'); await page.waitForTimeout(300); const y1=await top();
    ok('scrolled down, what you are looking at stays where it is', y0<844 && Math.abs(y1-y0)<=2 && (await S()).news.length===3, JSON.stringify([y0,y1])); await page.evaluate(()=>window.__srv.set('lists/v101/items/s9',{ id:'s9', gone:Date.now()+5 })); await page.waitForTimeout(400); await page.evaluate(()=>scrollTo(0,0));
    /* a reload in the middle */
    await page.evaluate(()=>localStorage.setItem('t_srv', JSON.stringify(window.__srv.docs))); await open(); s=await S(); ok('it survives a reload', s.line==='2 new from Sam Show' && s.news.length===2, JSON.stringify(s));

    /* Show */
    const cat = await page.evaluate(()=>{ const h=document.querySelector('[data-pill="s1"]').closest('section').querySelector('[data-cat]'); return h.dataset.cat; }); await page.locator(`[data-cat="${cat}"]`).first().click(); await page.waitForTimeout(400); s=await S();
    ok('(the category of one of them closed: the line still counts it)', s.line==='2 new from Sam Show' && s.news.join()==='s2', JSON.stringify([cat,s]));
    const seen = async id => { await page.waitForTimeout(900); return page.evaluate(i=>{ const e=[...document.querySelectorAll(`[data-pill="${i}"]`)].find(e=>e.offsetParent), r=e&&e.getBoundingClientRect(); return !!r && r.top>90 && r.bottom<innerHeight-60; }, id); };
    let guard=0; while((await S()).line && guard<4){ guard++; await page.evaluate(()=>document.querySelector('#tripNew').click()); await page.waitForTimeout(900); }
    s=await S(); await shot('shown'); ok('Show opens the closed category; once all were shown the line goes, the tags stay', !s.line && s.news.length===2 && guard<=2, JSON.stringify([guard,s]));
    await other('s3','Dish brush','others','Ana'); s=await S(); ok('a new arrival brings the line back, for that one', s.line==='1 new from Ana Show', JSON.stringify(s));
    await page.evaluate(()=>scrollTo(0,0)); await page.waitForTimeout(200); await page.evaluate(()=>document.querySelector('#tripNew').click()); ok('…and Show brings it on screen', await seen('s3') && !(await S()).line, JSON.stringify(await S()));
    await other('s4','Tea','others','Ana'); await other('s5','Eggs','fresh','Sam'); s=await S(); ok('two people: the count, no name', s.line==='2 new Show', JSON.stringify(s));
    await tap('s5'); s=await S(); ok('ticked, it is no longer new, and the line counts one less', s.line==='1 new from Ana Show' && !s.news.includes('s5'), JSON.stringify(s));
    await page.evaluate(()=>document.querySelector('#sweepBtn').click()); await page.waitForTimeout(900); await page.evaluate(()=>{ const b=document.querySelector('#finSave, [data-fin="save"]'); if(b) b.click(); }); await page.waitForTimeout(500);
    s=await S(); ok('Done ends the trip: no tag, no line, nothing kept', !s.news.length && !s.line && await page.evaluate(()=>localStorage.getItem('ml_trip'))===null, JSON.stringify(s));

    /* the tag in every tile size: inside the tile, clear of the amount and the name, the tile's size as without it */
    for(const [look,ex] of [['light',''],['full','localStorage.setItem("ml_fill","full");'],['dark','localStorage.setItem("ml_theme","dark");'],['fr','localStorage.setItem("ml_lang","fr");']]) for(const c of [2,3,4,1,0]){
      await mk(`localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","${c}"); ${ex}`);
      await tap('2'); await other('s1','Chocolate','fruit','Sam',{qty:3,weight:'500g',tags:['discount'],note:'the dark one'}); await other('s2','Lemons','fruit','Sam');
      const g=await page.evaluate(()=>{ const q=s=>document.querySelector(s), R=e=>{ const r=e.getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom]; }, hit=(a,b)=>a[0]<b[2]-.5&&b[0]<a[2]-.5&&a[1]<b[3]-.5&&b[1]<a[3]-.5, bad=[];
        for(const id of ['s1','s2']){ const e=q(`[data-pill="${id}"]`), T=R(e), n=e.querySelector('.pnew'), N=R(n); if(N[0]<T[0]||N[1]<T[1]||N[2]>T[2]||N[3]>T[3]) bad.push(id+' outside'); if(n.scrollWidth>n.clientWidth+1) bad.push(id+' cut');
          for(const k of ['.pill-meta','.pname','.pemoji','.ptag']){ const x=e.querySelector(k); if(x && x.offsetParent && hit(N,R(x))) bad.push(id+' on '+k); } }
        const a=R(q('[data-pill="3"]')), b=R(q('[data-pill="s2"]')); return { bad, h:[Math.round(a[3]-a[1]),Math.round(b[3]-b[1])], cols:document.querySelector('#zoomer').className, line:q('#tripNew').innerText.replace(/\s+/g,' '), sw:document.documentElement.scrollWidth }; });
      await shot(`${look}-${c}`); ok(`the New tag, ${look}, ${c||'variable'} across`, !g.bad.length && g.h[0]===g.h[1] && g.sw<=390 && (look!=='fr' || /^2 nouveaux articles de Sam/.test(g.line)), JSON.stringify(g)); }
    ok('no console or page errors', !errors.length, errors.join(' | '));
  } catch(e){ ok('suite ran', false, e.stack); }
  if(browser) await browser.close();
  let f=0; for(const [n,p,x] of results){ if(!p) f++; console.log((p?'PASS ':'FAIL ')+n+(p?'':'  → '+x)); }
  console.log(`\n${results.length-f}/${results.length} passed`); process.exit(f?1:0);
})();
