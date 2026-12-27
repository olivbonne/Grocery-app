/* v3.53 — "Add this week to the list" tapped twice no longer adds the week twice.

   WHY THIS EXISTS: the second tap opened the same review, and Smart add's Add step adds a count onto
   the line already on the list, so 2 onions became 4. A wrong number here is food bought twice.

   WHAT THESE CHECKS HAVE TO PROVE:
   - the first tap works as before, including an item already put on the list by hand (3 garlic by
     hand + 2 from the plan = 5, unchanged behaviour);
   - a second tap offers nothing new: every row starts unticked and says "already added", and the
     list keeps the same amounts;
   - more servings offer only the difference for a count (onions 2 → 3 offers 1, and adding it makes
     3, not 2 — Smart add skips a count of 1 on its own), and the new total for an amount (750 g);
   - Undo of that Add takes back what the plan remembers too, so the next tap offers it again.

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.60: drive the real control; the seed is only a precondition.
   - v1.86: dismiss whatever is open before opening the next thing.
   - v1.91: assert WHICH value appeared, never merely that something appeared.
   - v1.94: read the one row being tested, never the page's text.
   - v2.00: addInitScript re-runs on every navigation, so the seed returns early once seeded. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);

const seed = `(() => {
  if(localStorage.getItem("ml_me")) return;
  const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7));
  const key=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
  const cats=[{id:"fresh",label:"Fresh",color:"#3B7DD8",emoji:"🥕",subs:[]},
              {id:"others",label:"Others",color:"#888888",emoji:"🧺",subs:[]}];
  const recipes=[{id:"r1",name:"Onion soup",emoji:"",servings:4,src:"",steps:[],
    ing:[{name:"onions",cat:"fresh",qty:2,weight:""},{name:"carrots",cat:"fresh",qty:1,weight:"500 g"},
         {name:"garlic",cat:"fresh",qty:2,weight:""}]}];
  const days={}; days[key(d)]=[{id:"e1",kind:"recipe",name:"Onion soup",emoji:"",cat:"",rid:"r1",slot:"dinner",serves:4}];
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[{id:"g1",name:"garlic",cat:"fresh",weight:"",qty:3,sub:"",checked:false,tags:[],starred:false}],
    buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], categories:cats, name:"Groceries",
    baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0, purch:{}, plan:{ days, recipes, saved:[] } }));
  localStorage.setItem("ml_purch", "{}");
  localStorage.setItem("ml_collapse_v101", JSON.stringify({cats:[],ba:false,regAll:true,regOpen:[]}));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_caton","1"); localStorage.setItem("ml_optcoll","[]");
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
  const dismiss = async()=>{ await page.evaluate(()=>{ for(const id of ['#smartCancel','#ppBg','#paBg','#pwBg']){
      const b=document.querySelector(id); if(b){ b.click(); return; } } }); await page.waitForTimeout(500); };
  const rows = ()=>page.evaluate(()=>[...document.querySelectorAll('.smartchip')].map(c=>({
    name:(c.querySelector('.smartchip-name')||{}).textContent.trim().replace(/\s+/g,' '),
    on:(c.querySelector('.smartcheck')||{getAttribute:()=>''}).getAttribute('aria-checked')==='true',
    tags:[...c.querySelectorAll('.smartchip-have')].map(t=>t.textContent.trim()) })));
  const row = (rs, word)=>rs.find(r=>new RegExp('\\b'+word+'$','i').test(r.name));
  /* what the list holds, as the app saved it */
  const list = ()=>page.evaluate(()=>{ const s=JSON.parse(localStorage.getItem('ml_cache_v101')||'{}');
    const o={}; (s.items||[]).filter(i=>!i.checked).forEach(i=>{ o[String(i.name).toLowerCase()]=(i.qty||1)+(i.weight?' '+i.weight:''); }); return o; });
  const canAdd = ()=>page.evaluate(()=>{ const b=document.querySelector('#smartConfirm'); return !!b && !b.disabled; });

  /* SUPERSEDED by v3.88 (O's picks, the week as a simple list): with nothing new to add the button goes; the page's ⋯ keeps the way to the week's review, which these checks are about. */
  const toList = async()=>{ if(await page.locator('#pwToList').count()) return tap('#pwToList'); await tap('#pwMore'); await tap('#pwAll'); /* SUPERSEDED by v4.04: the gear took the ⋯'s place; the week's own things are in the sheet under its days */ };
  try{
    await tap('#planNav, #planNavP'); await require('./_recipe-form.js').week(page);
    /* ── A. the first tap, as before ───────────────────────────────────── */
    await toList();
    let rs = await rows();
    ok('the first tap offers every ingredient ticked', rs.length===3 && rs.every(r=>r.on), JSON.stringify(rs));
    await tap('#smartConfirm');
    let L = await list();
    ok('…and puts 2 onions and 500 g of carrots on the list', L.onions==='2' && L.carrots==='1 500 g', JSON.stringify(L));
    ok('…and 2 garlic onto the 3 added by hand make 5, as before', L.garlic==='5', JSON.stringify(L));

    /* ── B. the second tap ─────────────────────────────────────────────── */
    await toList();
    rs = await rows();
    ok('a second tap starts every row unticked', rs.length===3 && rs.every(r=>!r.on), JSON.stringify(rs));
    ok('…and each says "already added"', rs.every(r=>r.tags.includes('already added') && !r.tags.includes('in list')), JSON.stringify(rs));
    ok('…so there is nothing to add', !(await canAdd()), '');
    if(await canAdd()) await tap('#smartConfirm'); else await dismiss();
    L = await list();
    ok('2 onions stay 2 after a second tap (they used to become 4)', L.onions==='2', JSON.stringify(L));
    ok('…and garlic stays 5', L.garlic==='5', JSON.stringify(L));

    /* ── C. more servings: only the difference ─────────────────────────── */
    await tap('[data-pchip$="|e1"]');
    await tap('[data-rpserv="1"]'); await tap('[data-rpserv="1"]');   // 4 → 6 servings: ×1.5
    await dismiss();
    await toList();
    rs = await rows();
    ok('at 6 servings, onions offer the 1 more needed, ticked', row(rs,'onions') && row(rs,'onions').on && row(rs,'onions').name==='Onions', JSON.stringify(row(rs,'onions')));
    ok('…and carrots offer the new total of 750 g', row(rs,'carrots') && row(rs,'carrots').on && row(rs,'carrots').name==='750 g Carrots', JSON.stringify(row(rs,'carrots')));
    await tap('#smartConfirm');
    L = await list();
    ok('adding makes 3 onions — the 1 is not skipped', L.onions==='3', JSON.stringify(L));
    ok('…3 garlic needed at 6 servings: 5 + 1 = 6', L.garlic==='6', JSON.stringify(L));
    ok('…and 750 g of carrots, not 1.25 kg', L.carrots==='1 750 g', JSON.stringify(L));

    /* ── D. Undo takes back what the plan remembers ────────────────────── */
    await tap('#undoBtn');
    L = await list();
    ok('Undo puts the list back to 2 onions and 500 g of carrots', L.onions==='2' && L.carrots==='1 500 g' && L.garlic==='5', JSON.stringify(L));
    await toList();
    rs = await rows();
    ok('…and the next tap offers the 1 onion again', row(rs,'onions') && row(rs,'onions').on && row(rs,'onions').name==='Onions', JSON.stringify(row(rs,'onions')));
    await tap('#smartConfirm');
    await toList();
    rs = await rows();
    ok('after adding it again, a further tap offers nothing', rs.length===3 && rs.every(r=>!r.on), JSON.stringify(rs));
    if(out) await page.screenshot({ path: out });
    await dismiss();
    L = await list();
    ok('…and the list holds 3 onions, 6 garlic, 750 g of carrots', L.onions==='3' && L.garlic==='6' && L.carrots==='1 750 g', JSON.stringify(L));
  }catch(e){ ok('the suite ran to the end', false, e.message); }

  ok('no console errors anywhere in the run', errors.length===0, errors.join(' | '));
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
