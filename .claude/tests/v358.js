/* v3.58 — the Shop page at a shop: one trip bar, home things wait, a finished trip; Fly to cart; the list keeps its place on a tick.

   WHAT THESE CHECKS HAVE TO PROVE:
   - at a shop picked by hand, before anything is ticked, the shop row stays in the header and Regulars shows in full;
   - once something is in the cart, the shop and its Receipt button move into the cart's row (the header's row goes), Receipt as
     an icon with its name for screen readers; a line under the row shows the trip's progress; the count still unfolds the cart;
   - at the shop with a trip on, Regulars is one line ("Regulars · 2"), and Show opens it in full for this visit;
   - when everything for the shop is in the cart, "Everything's in the cart" shows with Done and Read the receipt; its Done
     saves the cart as the cart's Done does;
   - ticking a tile in the middle of a long list leaves the tile next to it where it was on screen (it used to jump);
   - Settings › While shopping has Fly to cart (Off, Fast, Normal, Slow), Normal by default; Off stops the flight; with the
     phone's Reduce Motion on, an unset choice does not fly and a picked speed does; the flying copy is position:fixed.

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.60: drive the real control; the seed is only a precondition.
   - v1.86: dismiss whatever is open before opening the next thing.
   - v1.91: assert WHICH value appeared, never merely that something appeared.
   - v2.00: addInitScript re-runs on every navigation, so the seed returns early once seeded.
   - v3.58: one MutationObserver per page — watching twice counted each flight twice. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);
const it = (id, name, cat, x) => Object.assign({ id, name, cat, qty:1, weight:"", checked:false, tags:[] }, x||{});

const seedOf = (items, extra) => `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:${JSON.stringify(items)},
    buyAgain:[{name:"tea",cat:"pantry",qty:1},{name:"rice",cat:"pantry",qty:1}], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries" }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1");
  localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_nosmall","1");
  ${extra||""}
})()`;

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[];
  /* ── source ─────────────────────────────────────────────────────────── */
  const app = fs.readFileSync(path.join(ROOT,'js','app.js'),'utf8'), fr = fs.readFileSync(path.join(ROOT,'js','i18n.js'),'utf8');
  /* SUPERSEDED by v3.67: ml_fly need not be the last name in the lists (ml_fillrules follows it). Still protects: it is in both. */
  ok('ml_fly is a preference: in both exclusion lists', (app.match(/\|ml_fly\$[|)]/g)||[]).length===2, '');
  ok('the new words have their French', ['"Everything\'s in the cart"','"Read the receipt"','"Fly to cart"'].every(k=>fr.includes(k+':')), '');

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let ctx=null, page=null;
  const mk = async (items, extra, reduce) => {
    if(ctx) await ctx.close();
    ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true, reducedMotion: reduce ? 'reduce' : 'no-preference' });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text();
      if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(seedOf(items, extra));
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(1600);
  };
  const tap = async(sel, wait)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(wait||700); };
  const has = sel=>page.evaluate(s=>!!document.querySelector(s), sel);
  const AT_DAND = 'localStorage.setItem("ml_store","dand");';

  try{
    /* ── A. one trip bar ───────────────────────────────────────────────── */
    await mk([it("1","milk","dairy"), it("2","bread","bakery"), it("3","apples","fruit")], AT_DAND);
    const a0 = await page.evaluate(()=>({ hloc:!!document.querySelector('#topfix .hshop'), bar:!!document.getElementById('checkedbar'),
      fold:!!document.getElementById('regShopShow'), reg:!!document.querySelector('.plansec:not(.regfold)') }));
    ok('before anything is ticked, the shop\'s name is in the header and no cart bar shows', a0.hloc && !a0.bar, JSON.stringify(a0));
    ok('…and Regulars shows in full (a shop picked by hand, no trip yet)', !a0.fold && a0.reg, JSON.stringify(a0));
    await tap('#zoomer [data-pill="1"]', 1300);
    const a1 = await page.evaluate(()=>{ const bar=document.getElementById('checkedbar'); if(!bar) return null;
      const loc=document.querySelector('#topfix .hshop'), rc=document.querySelector('#topfix #tcRcpt'), pr=bar.querySelector('.tripprog i');
      return { loc:loc?loc.textContent.trim():'',
        rcLabel:rc?rc.getAttribute('aria-label'):'', rcText:rc?rc.textContent.trim():'x', pct:pr?pr.style.width:'', n:(bar.querySelector('.chk-n')||{}).textContent }; });
    /* SUPERSEDED by v3.93: the shop, the card and the receipt stay in the top bar whatever is in the cart (the household, top bar A). Still protects: the shop and
       the receipt are on the page during a trip, the receipt as an icon with a name */
    ok('with something in the cart, the shop is still said in the header', a1 && /Coles Dandenong/.test(a1.loc), JSON.stringify(a1));
    ok('…Receipt is an icon there, named for screen readers', a1 && a1.rcLabel==='Read receipt' && a1.rcText==='', JSON.stringify(a1));
    ok('…and a line under it shows the trip\'s progress (1 of 3)', a1 && a1.pct==='33%' && a1.n==='1 of 3 in cart', JSON.stringify(a1));
    await tap('#checkedHead');
    ok('the count still unfolds the cart, to check what went in', (await page.evaluate(()=>[...document.querySelectorAll('.checkedscroll .pill[data-pill]')].map(p=>p.dataset.pill).join())) === '1', '');
    await tap('#checkedHead');

    /* ── B. at a shop, Regulars waits ──────────────────────────────────── */
    const b1 = await page.evaluate(()=>{ const b=document.getElementById('regShopShow'); return b ? b.textContent.replace(/\s+/g,' ').trim() : ''; });
    ok('with a trip on at the shop, Regulars is one line', /^Regulars · 2\s*Show/.test(b1), b1);
    await tap('#regShopShow');
    ok('…and Show opens it in full', !(await has('#regShopShow')) && (await has('.plansec:not(.regfold)')), '');

    /* ── C. the finished trip ─────────────────────────────────────────── */
    await tap('#zoomer [data-pill="2"]', 1300);
    ok('the finished-trip card waits until the last item', !(await has('.tripdone')), '');
    await tap('#zoomer [data-pill="3"]', 1300);
    const c1 = await page.evaluate(()=>{ const d=document.querySelector('.tripdone'); return d ? { t:(d.querySelector('.tripdone-t')||{}).textContent, s:(d.querySelector('.tripdone-s')||{}).textContent,
      done:!!d.querySelector('#finDone'), rc:!!d.querySelector('#finRcpt') } : null; });
    ok('with everything in the cart: "Everything\'s in the cart", the count, Done and Read the receipt', c1 && c1.t==="Everything's in the cart" && /^3 in cart/.test(c1.s) && c1.done && c1.rc, JSON.stringify(c1));
    if(out) await page.screenshot({ path: out });
    await tap('#finDone', 900);
    const c2 = await page.evaluate(()=>({ items:[...document.querySelectorAll("#zoomer [data-pill]")].filter(e=>!e.closest(".plansec")).length, bar:!!document.getElementById('checkedbar'), undo:!!document.getElementById('undoBtn'), card:!!document.querySelector('.tripdone') }));
    ok('its Done saves the cart as the cart\'s Done does (with Undo)', c2.items===0 && !c2.bar && c2.undo && !c2.card, JSON.stringify(c2));

    /* ── D. the list keeps its place on a tick ─────────────────────────── */
    const many = []; for(let i=1;i<=60;i++) many.push(it(String(i), "item "+String(i).padStart(2,"0"), "pantry"));
    await mk(many, '');
    await page.evaluate(()=>window.scrollTo(0, 900)); await page.waitForTimeout(500);
    const pick = await page.evaluate(()=>{ const lim=window.innerHeight*0.45; const ps=[...document.querySelectorAll('#zoomer [data-pill]')];
      const p=ps.find(e=>e.getBoundingClientRect().top>lim); const nb=p && p.nextElementSibling && p.nextElementSibling.dataset.pill ? p.nextElementSibling : null;
      return p && nb ? { id:p.dataset.pill, nb:nb.dataset.pill, top:nb.getBoundingClientRect().top, y:window.scrollY } : null; });
    if(pick){
      await page.locator(`#zoomer [data-pill="${pick.id}"]`).click(); await page.waitForTimeout(1500);
      const after = await page.evaluate(nb=>{ const e=document.querySelector(`#zoomer [data-pill="${nb}"]`); return e ? { top:e.getBoundingClientRect().top, y:window.scrollY } : null; }, pick.nb);
      ok('ticking a tile mid-list leaves the tile next to it where it was (the page did not jump)', after && Math.abs(after.top-pick.top)<=3 && after.y>300, JSON.stringify({ pick, after }));
    } else ok('ticking a tile mid-list leaves the tile next to it where it was', false, 'no tile found to tick');

    /* ── E. Fly to cart ────────────────────────────────────────────────── */
    const watchFly = () => page.evaluate(()=>{ window.__fly=[]; if(window.__flyObs) return; window.__flyObs=1; new MutationObserver(ms=>{ for(const m of ms) for(const n of m.addedNodes) if(n.classList && n.classList.contains('tilefly')) window.__fly.push(n.style.position); }).observe(document.body, { childList:true }); });
    await mk([it("1","milk","dairy"), it("2","bread","bakery")], '');
    await watchFly(); await tap('#zoomer [data-pill="1"]', 1200);
    const e1 = await page.evaluate(()=>window.__fly);
    ok('by default a ticked item flies, and its copy is fixed on screen (not left at the end of the page)', e1.length===1 && e1[0]==='fixed', JSON.stringify(e1));
    await openSettings(page);
    const e2 = await page.evaluate(()=>[...document.querySelectorAll('[data-opt-fly]')].map(b=>b.dataset.optFly+(b.classList.contains('on')?'*':'')).join());
    ok('Settings › While shopping offers Fly to cart: Off, Fast, Normal (picked), Slow', e2==='off,fast,normal*,slow', e2);
    await tap('[data-opt-fly="off"]');
    ok('…a tap picks Off, kept on this phone', (await page.evaluate(()=>localStorage.getItem('ml_fly')))==='off', '');
    await tap('#cartNavS, #cartNav', 900);
    await watchFly(); await tap('#zoomer [data-pill="2"]', 1200);
    ok('with Off, nothing flies', (await page.evaluate(()=>window.__fly.length))===0, '');
    await mk([it("1","milk","dairy"), it("2","bread","bakery")], '', true);
    await watchFly(); await tap('#zoomer [data-pill="1"]', 1200);
    ok('with Reduce Motion on and no speed picked, nothing flies (as before)', (await page.evaluate(()=>window.__fly.length))===0, '');
    await page.evaluate(()=>localStorage.setItem('ml_fly','slow'));
    await watchFly(); await tap('#zoomer [data-pill="2"]', 1600);
    { const f=await page.evaluate(()=>window.__fly); ok('…a speed picked by hand flies anyway', f.length===1 && f[0]==='fixed', JSON.stringify(f)); }
  }catch(e){ ok('the suite ran to the end', false, e.message); }

  ok('no console errors anywhere in the run', errors.length===0, errors.join(' | '));
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
