/* v2.95 — "Edit this page": the Shop and Plan pages are columns of blocks. SUPERSEDED by v4.11 (O: "the edit layout … I don't think it's really necessary"): the editor is
   gone. What this suite still protects:
   - the pages are drawn in their one order, Your list before Regulars, with nothing of the editor on them; a tap ticks an item;
   - a layout saved before (Regulars first, Your list half wide, the Tip and Add to list hidden) changes nothing on Shop or Plan, so no block is hidden with no way back;
   - that saved value is not erased, and is still in neither exclude list (a style that holds it goes on and off as before);
   - Advanced look has no Page layout, and the week's sheet no Edit this page; their words are gone from the French too. */
const { moved } = require('./_nav.js');   // SUPERSEDED by v3.96: what the ⋯ held is reached where it is now
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const NEWER_V = +fs.readFileSync(path.join(ROOT,'js','app.js'),'utf8').match(/const LIST_V = (\d+);/)[1] + 1;   // v2.78 (lesson 44): "a newer app" is always one past the app's own version, never a literal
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
const FAKE = (y,m,d)=>`(()=>{ const T=new Date(${y},${m},${d},10,0,0).getTime(), OFF=T-Date.now(), _D=Date;
  class FD extends _D { constructor(...a){ if(a.length) super(...a); else super(_D.now()+OFF); } static now(){ return _D.now()+OFF; } }
  FD.UTC=_D.UTC; FD.parse=_D.parse; window.Date=FD; })()`;
const it=(id,n,c,x)=>Object.assign({id,name:n,cat:c,qty:1,weight:"",checked:false,tags:[],ts:1000}, x||{});
const DOC=(o)=>Object.assign({ items:[it("1","Milk","dairy"), it("2","Bread","bakery")], itemTomb:{ "x9":500 }, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
  baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0, purch:{}, plan:{days:{},recipes:[],saved:[]}, v:2 }, o||{});
/* the server's records and this phone's cache, seeded before the app's module runs */
const seed = (o) => { o=o||{}; return `(() => {
  const srv = ${JSON.stringify(o.srv||{ "lists/v101": DOC() })};
  window.__srv = { docs:srv, subs:[], writes:[], refuse:${!!o.refuse} };
  if(localStorage.getItem("t_seeded")) return; localStorage.setItem("t_seeded","1");
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  ${o.cache===false ? '' : `const c=${JSON.stringify(o.cache||DOC())}; localStorage.setItem("ml_cache_v101", JSON.stringify(Object.assign(c, { mv:2 })));`}
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_installhint","1");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_store","home"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
  ${o.extra||''}
})()`; };

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[]; let browser;
  try {
    browser = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium' });
    let ctx, page;
    const mk = async(o)=>{ if(ctx) await ctx.close(); ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: /firebase-auth\.js/.test(r.request().url()) ? AUTHSTUB : FSTUB }));
      page = await ctx.newPage(); page.setDefaultTimeout(9000);
      page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
      page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
      if(o.date) await page.addInitScript(FAKE(...o.date)); await page.addInitScript(seed(o)); await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await page.waitForTimeout(1800); };
    const it2=(id,n,c,x)=>Object.assign({id,name:n,cat:c,qty:1,weight:"",checked:false,tags:[],ts:1000}, x||{});
    const D = DOC({ items:[ it2("1","Yogurt","dairy",{ note:"Blueberrie" }), it2("2","Dates","fruit") ] });
    const BASE='localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_caton","0"); localStorage.setItem("ml_largecols","3");';
    const items = ()=>page.evaluate(()=>{ const c=JSON.parse(localStorage.getItem('ml_cache_v101')||'{}'); return (c.items||[]).filter(i=>/yogurt/i.test(i.name)).map(i=>({ id:i.id, note:i.note||"", cat:i.cat })); });



    const DP = DOC({ items:[ it("1","Milk","dairy"), it("2","Bread","bakery"), it("3","Eggs","dairy") ], buyAgain:[{ name:"Rice", cat:"bulk", qty:1, weight:"", sub:"", note:"", where:"", ts:2000 }] });
    const order = ()=>page.evaluate(()=>[...document.querySelectorAll('.pblocks[data-page="shop"] > .pblock')].map(b=>b.dataset.pb+(b.classList.contains('pbhidden')?'(h)':'')));
    const LAY = { shop:{ o:["shop.regulars","shop.list"], h:["shop.notes"], w:{ "shop.list":"half" }, s:{ "shop.list":{ img:"off", ta:"left" } } }, plan:{ o:[], h:["plan.hint","plan.tolist"], w:{}, s:{} } };
    const look = ()=>page.evaluate(()=>{ const l=document.querySelector('.pblock[data-pb="shop.list"]'), b=document.querySelector('.pblocks'), p=l.querySelector('.pills'); return { full:Math.abs(l.getBoundingClientRect().width-b.getBoundingClientRect().width)<2, cols:getComputedStyle(p).gridTemplateColumns.split(' ').length, pics:[...l.querySelectorAll('.pemoji')].filter(e=>e.offsetParent!==null).length, tools:document.querySelectorAll('.pbtools, .pblbl, #pageEditBar, .editing').length }; });
    await mk({ srv:{ "lists/v101": DP }, cache:DP, extra:BASE }); const o0 = await order(), g0 = await look();
    ok('Your list before Regulars, full width, nothing of the editor', o0.indexOf('shop.list')>=0 && o0.indexOf('shop.list') < o0.indexOf('shop.regulars') && g0.full && g0.cols===3 && g0.pics===3 && g0.tools===0, JSON.stringify({ o0, g0 }));
    await mk({ srv:{ "lists/v101": DP }, cache:DP, extra:BASE+`localStorage.setItem("ml_pagelay", ${JSON.stringify(JSON.stringify(LAY))});` }); const o1 = await order(), g1 = await look();
    ok('a layout saved before changes nothing on Shop', o1.join()===o0.join() && JSON.stringify(g1)===JSON.stringify(g0), JSON.stringify({ o1, g1 }));
    await page.locator('#zoomer .pill[data-pill="2"]').click(); await page.waitForTimeout(600);
    ok('…a tap ticks', await page.evaluate(()=>(JSON.parse(localStorage.getItem('ml_cache_v101')||'{}').items||[]).find(i=>i.id==='2').checked)===true);
    await moved(page, 'smLook'); await page.waitForTimeout(700);
    ok('Advanced look has no Page layout', await page.evaluate(()=>!!document.querySelector('#optNumFactory') && !document.querySelector('#optEditShop, #optEditPlan, #optPageReset') && !/Page layout/.test(document.querySelector('.optpage').textContent)));
    await page.locator('#planNavS').click(); await page.waitForTimeout(900); await require('./_recipe-form.js').week(page);
    ok('…nor on Plan: the Tip is there', await page.evaluate(()=>!!document.querySelector('.pblock[data-pb="plan.hint"]')));
        /* SUPERSEDED by v4.11 (O: "save this week, clear this week, and that's it"): Save week and Clear week are on the page, under the days */ ok('Week has no Edit this page', await page.evaluate(()=>!document.querySelector('#pwEdit') && !/Edit this page/.test(document.querySelector('#app').textContent)));
    ok('the saved layout is not erased', await page.evaluate(()=>localStorage.getItem('ml_pagelay'))===JSON.stringify(LAY));
    const src = fs.readFileSync(path.join(ROOT,'js','app.js'),'utf8'), fr = fs.readFileSync(path.join(ROOT,'js','i18n.js'),'utf8');
    ok('ml_pagelay is in neither exclude list, and the editor\'s words are gone', ['APP_EXCLUDE_BOOT','APP_EXCLUDE'].every(n=>{ const m=src.match(new RegExp('const '+n+' = (/.*/);')); return m && !m[1].includes('pagelay'); }) && !['Edit this page','Editing this page','Page layout'].some(k=>fr.includes(`"${k}"`)));
    if(out) await page.screenshot({ path:out });
  } catch(e){ ok('suite ran to the end', false, (e.stack||e.message).slice(0,300)); }
  ok('no console errors anywhere in the run', errors.length===0, JSON.stringify(errors.slice(0,5)));
  if(browser) await browser.close();
  results.forEach(([n,p,x])=>console.log(`${p?'PASS':'FAIL'}  ${n}${x?'   '+x:''}`));
  console.log(`\n${results.filter(r=>r[1]).length}/${results.length} passed`);
  process.exit(results.every(r=>r[1])?0:1);
})();
