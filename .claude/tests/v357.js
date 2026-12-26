/* v3.57 — the ⋯ menu: what is used in the shop first (Store, Sort, card, receipt), then the look rows under a Display heading.

   WHAT THESE CHECKS HAVE TO PROVE:
   - on the Shop page the menu reads: At the shop (Store, Sort, card, receipt), then Display (Style, Tiles, Group by
     category, More display options), then the At home fold, then Report a problem last — every row still there;
   - the card and receipt rows stay in the menu (the household's choice), and At home still folds each time the menu opens
     (the household's v3.22 choice, kept on 20 Dec 2026);
   - on the Plan page the week's two actions still come first.

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.60: drive the real control; the seed is only a precondition.
   - v1.77: each page's nav carries its own ids (#planNav, #planNavP, #cartNav, #cartNavP…).
   - v1.86: dismiss whatever is open before opening the next thing.
   - v1.91: assert WHICH value appeared, never merely that something appeared.
   - v2.00: addInitScript re-runs on every navigation, so the seed returns early once seeded. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);

const seed = `(() => {
  if(localStorage.getItem("ml_me")) return;
  const mon=new Date(); mon.setHours(0,0,0,0); mon.setDate(mon.getDate()-((mon.getDay()+6)%7));
  const key=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
  const days={}; days[key(mon)]=[{id:"e1",kind:"recipe",name:"Soup",emoji:"",cat:"",rid:"r1",slot:"dinner",serves:0}];
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[{id:"1",name:"Milk",cat:"dairy",qty:1,weight:"",checked:false,tags:[]},{id:"2",name:"Bread",cat:"bakery",qty:1,weight:"",checked:false,tags:[]}],
    buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    plan:{ days, recipes:[{id:"r1",name:"Soup",emoji:"",servings:4,src:"",steps:[],ing:[{name:"leeks",cat:"",qty:2,weight:""},{name:"stock",cat:"",qty:1,weight:"1 l"}]}], saved:[] } }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
})()`;

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
  await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text();
    if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
  page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
  await page.addInitScript(seed);
  await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1600);
  const tap0 = async(sel)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(600); };
  /* SUPERSEDED by v3.60: on this week the days before today fold into one line (the household's Plan redesign). Still
     protected: these checks open that line after each tap, so every day of the week is on the page as before. */
  const openPast = async()=>{ const did = await page.evaluate(()=>{ const b=document.querySelector('#pdPast[aria-expanded="false"]');
    if(b && !document.querySelector('.sheet-bg')){ b.click(); return true; } return false; }).catch(()=>false); if(did) await page.waitForTimeout(300); };
  const tap = async(...a)=>{ const r = await tap0(...a); await openPast(); return r; };
  const has = sel=>page.evaluate(s=>!!document.querySelector(s), sel);
  const closeMenu = async()=>{ await page.evaluate(()=>{ const b=document.querySelector('#smBg'); if(b) b.click(); }); await page.waitForTimeout(400); };

  try{
    await tap('#cartNav, #cartNavP');
    await tap('#shopMenu');
    const seq = ()=>page.evaluate(()=>[...document.getElementById('shopMenuEl').querySelectorAll('.smgroup, .smitem, #smHome, #smMore, .smtlabel, [data-sm-caton]')]
      .map(e=>e.classList.contains('smgroup')?'#'+e.textContent.trim():(e.dataset && e.dataset.smCaton!==undefined)?'group':(e.id||e.textContent.trim())).join(' '));
    const s0 = await seq();
    ok('the menu reads At the shop (Sort; the shop, card and receipt are in the top bar since v3.89), then Display, then At home, then Report a problem',
       s0==='#At the shop Sort #Display Tiles group smMore smHome smReport' /* SUPERSEDED by v3.74: no Style row on a list with no style and no look of your own */, s0);
    await tap('#smHome');
    ok('…with every At home row still there', /smHome smCompare smFridge smSend smOcc smSpend smEditPage smReport$/.test(await seq()), await seq());
    await page.mouse.click(20, 820); await page.waitForTimeout(400);
    await tap('#shopMenu');
    const h = await page.evaluate(()=>document.getElementById('smHome').getAttribute('aria-expanded'));
    ok('At home folds again each time the menu opens', h==='false', String(h));
    await closeMenu();
    await tap('#planNav, #planNavP'); await require('./_recipe-form.js').week(page);
    await tap('#shopMenuP');
    const p = await page.evaluate(()=>[...document.querySelectorAll('#shopMenuEl .smitem')].slice(0,4).map(b=>b.id));
    ok('on the Plan page the week\'s two actions still come first, then the receipt (the cards are in its top bar since v3.89)', p.slice(0,3).join()==='smPlanToList,smPlanWeek,smRcpt' && await has('#tcCard'), JSON.stringify(p));
    if(out) await page.screenshot({ path: out });
  }catch(e){ ok('the suite ran to the end', false, e.message); }

  ok('no console errors anywhere in the run', errors.length===0, errors.join(' | '));
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
