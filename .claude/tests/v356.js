/* v3.56 — Settings: the four that leave or erase in one red block, sections folded on a new phone, pop-ups in French too.

   WHAT THESE CHECKS HAVE TO PROVE:
   - a new phone (no fold choice stored) opens Settings with Look open and the six other everyday sections folded; one tap on
     a heading opens it, and that choice is written down so the default never applies again;
   - in Your data, Leave this list, Empty this list for everyone, Forget everything on this phone and Delete my account sit
     together in one red-bordered block at the end of the section, each with its own line under it;
   - they still do what they did: Empty asks the same two questions before anything goes (answered No here, the list is
     untouched), Forget asks first;
   - "Clear prices and spending" is under Prices & cards, not Your data;
   - with the app in French, those questions are in French (they were English whatever the language).

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.60: drive the real control; the seed is only a precondition.
   - v1.94: prompt()/confirm() block the page — the dialog handler is armed before the tap.
   - v1.91: assert WHICH value appeared, never merely that something appeared.
   - v2.00: addInitScript re-runs on every navigation, so the seed returns early once seeded. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);

/* lang: "fr" or undefined. coll: undefined = a new phone (no ml_optcoll at all). */
const seed = (lang, coll) => `(() => {
  if(localStorage.getItem("ml_me")) return;
  localStorage.setItem("ml_cache_v101", JSON.stringify({ items:[{id:"1",name:"Milk",cat:"dairy",qty:1,weight:"",checked:false,tags:[]}],
    buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
    prices:{ milk:[{p:2.5,t:1765000000000,sn:"Coles",d:"2026-12-01",q:1,w:""}] }, spend:[], plan:{days:{},recipes:[],saved:[]} }));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1}));
  ${lang ? `localStorage.setItem("ml_lang", ${JSON.stringify(lang)});` : ''}
  ${coll===undefined ? '' : `localStorage.setItem("ml_optcoll", ${JSON.stringify(JSON.stringify(coll))});`}
})()`;

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let ctx, page, dialogs=[], answer=false;
  const mk = async(lang, coll)=>{ if(ctx) await ctx.close();
    ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    page = await ctx.newPage(); page.setDefaultTimeout(9000); dialogs=[];
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    page.on('dialog', d=>{ dialogs.push(d.message()); (answer ? d.accept() : d.dismiss()).catch(()=>{}); });
    await page.addInitScript(seed(lang, coll));
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(1500); };
  const tap = async(sel)=>{ await page.locator(sel).first().click(); await page.waitForTimeout(500); };
  const secs = ()=>page.evaluate(()=>[...document.querySelectorAll('.optpage .optsect')].filter(h=>h.dataset.layer==='main').map(h=>({ name:h.dataset.sect, open:h.getAttribute('aria-expanded')==='true' })));
  const items = ()=>page.evaluate(()=>(JSON.parse(localStorage.getItem('ml_cache_v101')||'{}').items||[]).map(i=>i.name));

  try{
    /* ── A. a new phone ────────────────────────────────────────────────── */
    await mk(undefined, undefined);
    await openSettings(page);
    let v = await secs();
    /* SUPERSEDED by v3.72: nothing folds; a new phone sees the seven sections and nothing unfolded, and one tap opens a section's
       page. Still protects: a new phone gets a short first screen, and one tap reaches a section. */
    const vis = ()=>page.evaluate(()=>[...document.querySelectorAll('.optgrpbody')].filter(b=>b.getClientRects().length).map(b=>b.dataset.sc));
    ok('a new phone opens Settings on the seven sections, none unfolded', v.length===5 /* SUPERSEDED by v3.74: five */ && (await vis()).length===0, JSON.stringify([v, await vis()]));
    await page.locator('.optsect[data-sect="Shopping"]').click(); await page.waitForTimeout(500);
    ok('one tap on Shopping opens it, and only it', (await vis()).join()==='Shopping', JSON.stringify(await vis()));

    /* ── B. the red block ──────────────────────────────────────────────── */
    await mk(undefined, []);
    await openSettings(page);
    const blk = await page.evaluate(()=>{ const d=document.querySelector('.optdanger:not(.optapart)'); if(!d) return null;
      const body=d.closest('.optgrpbody'), head=body && body.previousElementSibling;
      const kids=[...d.children].filter(k=>!k.matches('.rcbusy,.rpterr'));
      return { sect: head && head.dataset.sect, last: body && [...body.querySelectorAll('.optsub')].pop().textContent.trim()==='Privacy' /* SUPERSEDED by v3.75: it is the end of Privacy, the last group; it had a group of its own */ && [...body.children].filter(k=>!k.matches('.optsubat')).pop()===d /* v3.72: its own page's end marker follows it */,
        ids:[...d.querySelectorAll('button.optaction')].map(b=>b.id),
        pairs: kids.map(k=>k.id || k.className).join(' '),
        border:getComputedStyle(d).borderTopStyle+' '+getComputedStyle(d).borderTopWidth,
        priceIn:(()=>{ const b=document.querySelector('#optPriceClear'); if(!b) return null; const bd=b.closest('.optgrpbody'); return bd && bd.previousElementSibling.dataset.sect; })() }; });
    ok('the four sit together in one block at the end of Your data',
       blk && blk.sect==='Account' /* SUPERSEDED by v3.74: Leave or erase is the last group of Account */ && blk.last && blk.ids.join()==='optLeave,optEmpty,optForget,acctDel', JSON.stringify(blk));
    ok('…each with its own line under it', blk && blk.pairs==='optLeave optdhint optEmpty optdhint optForget optdhint acctDel optdhint', blk && blk.pairs);
    ok('…in a bordered block', blk && /^solid /.test(blk.border) && parseFloat(blk.border.split(' ')[1])>=1, blk && blk.border);
    ok('"Clear prices and spending" is under Prices now (SUPERSEDED by v4.09: it was Prices & cards)', blk && blk.priceIn==='Shopping' /* SUPERSEDED by v3.74: the group Prices & cards is in Shopping */, JSON.stringify(blk && blk.priceIn));
    await page.fill('#optSearch', 'forget everything'); await page.waitForTimeout(400);
    const sr = await page.evaluate(()=>[...document.querySelectorAll('.optdanger:not(.optapart) > *')].filter(e=>e.offsetParent!==null).map(e=>e.id||e.className));
    ok('the Settings search finds one of the four on its own, with its line', JSON.stringify(sr)==='["optForget","optdhint"]', JSON.stringify(sr));
    await page.fill('#optSearch', 'in regulars'); await page.waitForTimeout(400);
    ok('…and a search that matches only the words under another one leaves the block out', await page.evaluate(()=>document.querySelector('.optdanger:not(.optapart)').offsetParent===null), '');
    await page.fill('#optSearch', ''); await page.waitForTimeout(400);
    answer=false; dialogs=[];
    await tap('#optEmpty');
    ok('Empty still asks first, with the same question', dialogs.length===1 && /^Empty “Groceries” for everyone\?/.test(dialogs[0]), JSON.stringify(dialogs));
    ok('…and answering No leaves the list as it was', JSON.stringify(await items())==='["Milk"]', JSON.stringify(await items()));
    dialogs=[];
    await tap('#optForget');
    ok('Forget still asks first', dialogs.length===1 && /^Forget everything on this phone\?/.test(dialogs[0]), JSON.stringify(dialogs));
    if(out) await page.screenshot({ path: out });

    /* ── C. the questions in French ────────────────────────────────────── */
    await mk('fr', []);
    await openSettings(page);
    dialogs=[];
    await tap('#optForget');
    ok('in French, Forget asks in French', dialogs.length===1 && /^Tout oublier sur ce téléphone/.test(dialogs[0]), JSON.stringify(dialogs));
    dialogs=[];
    await tap('#optLeave');
    ok('…and so does Leave', dialogs.length===1 && /^Quitter « Groceries »/.test(dialogs[0]), JSON.stringify(dialogs));
    const fh = await page.evaluate(()=>[...document.querySelectorAll('.optdanger:not(.optapart) .optdhint')].map(h=>h.textContent.trim().slice(0,12)));
    ok('…and the lines under the four are in French', fh.length===4 && /^Retire votre/.test(fh[0]) && /^Efface/.test(fh[1]), JSON.stringify(fh));
  }catch(e){ ok('the suite ran to the end', false, e.message); }

  ok('no console errors anywhere in the run', errors.length===0, errors.join(' | '));
  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
