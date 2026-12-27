/* v3.55 — the ⋯ menu: Sort right under Store, the same ⋯ on the Plan page; the last English on the Shop page goes through t().

   WHAT THESE CHECKS HAVE TO PROVE:
   - on the Shop page, Sort is the row right after Store and shows with More display options closed; a tap on it sorts and
     the menu stays open; Sort is no longer inside the More display options box;
   - the Plan page's header has a ⋯ that opens the same menu, with the week's name and its two actions at the top: "Add
     this week to the list" opens the week's review, "Saved plans" opens the week sheet; on an empty week only Saved plans;
   - from the Plan page, "Edit this page" edits the Plan page (not the Shop page);
   - the Urgent heading, the location note and "Another shop" are no longer English literals in js/app.js, and their French
     is in js/i18n.js.

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.60: drive the real control; the seed is only a precondition.
   - v1.77: each page's nav carries its own ids (#planNav, #planNavP, #cartNav, #cartNavP…).
   - v1.86: dismiss whatever is open before opening the next thing.
   - v1.91: assert WHICH value appeared, never merely that something appeared.
   - v2.00: addInitScript re-runs on every navigation, so the seed returns early once seeded. */
const { toMoved, openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: what the ⋯ held is reached where it is now
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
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
  /* ── source: the Shop page's last English ─────────────────────────── */
  const app = fs.readFileSync(path.join(ROOT,'js','app.js'),'utf8'), fr = fs.readFileSync(path.join(ROOT,'js','i18n.js'),'utf8');
  ok('the Urgent heading, the location note and "Another shop" are not English literals any more',
     !/<span class="cname">Urgent<\/span>/.test(app) && !/fresh, meat &amp; produce only/.test(app) && !/\|\|"Another shop"/.test(app) && (app.match(/join\(" or "\)/g)||[]).length===1, '');   // the one left is noteSuffix: text that leaves the app
  ok('…and each has its French', ['"fresh, meat & produce only"','"1 other item hidden"','"{n} other items hidden"','"or"','"Another shop"'].every(k=>fr.includes(k+':')), '');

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

  try{
    /* SUPERSEDED by v4.04 (O: the gear opens Settings at once): Shop's Sort is in Settings › Shopping, the Plan page's own things are in the sheet under
       the week's days. Still protects: Sort sorts, the week's sheet, its review, and nothing to add on an empty week. */
    await tap('#cartNav, #cartNavP');
    await openSettings(page); await page.evaluate(()=>document.querySelector('[data-opt-sort="alpha"]').click()); await page.waitForTimeout(400);
    ok('a tap on A–Z sorts', /alpha/.test(await page.evaluate(()=>localStorage.getItem('ml_sorts')||'')), '');

    /* ── B. the Plan page ──────────────────────────────────────────────── */
    await tap('[id^="planNav"]'); await require('./_recipe-form.js').week(page);
    ok('the Plan page has the gear in its header', await has('header #shopMenuP'), '');
    await tap('#pwMore');
    ok('Save or clear this week, under the days, opens the week sheet', await has('#pwSheet') && await has('#pwSave') && await has('#pwClear'), '');
    await tap('#pwAll');
    const rows = await page.evaluate(()=>[...document.querySelectorAll('.smartchip .smartchip-name')].map(n=>n.textContent.trim().replace(/\s+/g,' ')));
    ok('Add this week to the list opens the week\'s review', rows.length===2 && rows.some(r=>/Leeks$/.test(r)), JSON.stringify(rows));
    await page.evaluate(()=>{ const b=document.querySelector('#smartCancel'); if(b) b.click(); }); await page.waitForTimeout(500);
    await tap('#pwNext'); await tap('#pwMore');
    ok('on an empty week there is nothing to add to the list', !(await has('#pwAll')) && await page.evaluate(()=>document.querySelector('#pwSave').disabled), '');
    await page.evaluate(()=>document.querySelector('#pwBg').click()); await page.waitForTimeout(400);
    await toMoved(page, 'smEditPage'); await tap('#optEditPlan', 900);   /* SUPERSEDED by v3.96: Edit this page is in Settings › Look › Advanced look, one button a page */
    const ed = await page.evaluate(()=>({ bar:!!document.getElementById('pageEditBar'), plan:!!document.querySelector('.pblocks.editing[data-page="plan"]'), days:document.querySelectorAll('.planday').length }));
    ok('its button for Plan edits the Plan page', ed.bar && ed.plan && ed.days>=7, JSON.stringify(ed));
    if(out) await page.screenshot({ path: out });
    await page.evaluate(()=>{ const b=document.querySelector('#peDone'); if(b) b.click(); }); await page.waitForTimeout(400);
  }catch(e){ ok('the suite ran to the end', false, e.message); }

  ok('no console errors anywhere in the run', errors.length===0, errors.join(' | '));
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
