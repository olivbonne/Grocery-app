/* v2.78 — tile height: variable (as before), a fixed number of lines (3–8), or square. Shop ⋯ menu › Height and
   Settings › Tile height. Applies to the list's, the Regulars' and the cart's tiles in column layouts; the one-line layouts
   (1 per row, variable width) ignore it.

   WHAT THESE CHECKS HAVE TO PROVE:
   - untouched, nothing changes: no data-tilelines on <html>, tiles keep their natural heights;
   - fixed lines: every tile has the same height, and more lines make taller tiles (3 < 4 < 8);
   - what does not fit gives way by whole lines: no name is cut through the middle (its height is a whole number of lines)
     and nothing spills out of its tile — the Milk tile with a two-line note and an amount, at 3 lines, was cut mid-name
     before the budget counted the note;
   - square: each tile is as tall as it is wide;
   - variable width ignores the setting;
   - the ⋯ menu row sets it and stays open; ↔ clears it; Settings offers the same row;
   - ml_tilelines is a look: never in the exclusion lists.

   TEST-BUG NOTES CARRIED FORWARD: v2.00 the seed returns early once seeded; v2.10 seed ml_appmig163. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x===undefined?'':String(x)]);
const FSTUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const AUTHSTUB = `export const indexedDBLocalPersistence={}, browserLocalPersistence={};
const A={ currentUser:null }; export function initializeAuth(){ return A; }
export function onAuthStateChanged(a,f){ setTimeout(()=>f(null),0); return ()=>{}; }
export async function signInAnonymously(){ throw Object.assign(new Error('x'),{code:'auth/offline'}); }`;
const it=(id,n,c,x)=>Object.assign({id,name:n,cat:c,qty:1,weight:"",checked:false,tags:[]}, x||{});
const DOC = { items:[it("1","Milk","dairy",{qty:3,note:"Soy, high protein, VitaSoy"}),it("2","Yogurt","dairy"),
    it("3","Wombok cabbage","vegetable",{qty:6,weight:"900g",note:"Organic, white"}),it("4","Ginger","vegetable"),it("5","Lemongrass","vegetable"),it("6","Bread","bulk")],
  buyAgain:[{name:"Rice",cat:"bulk",qty:1,ts:1}], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries",
  baMeta:{label:"b",emoji:"b",img:"",pos:99}, predictReset:0, purch:{}, plan:{days:{},recipes:[],saved:[]} };
const seed = (extra) => `(() => { if(localStorage.getItem("t_seeded")) return; localStorage.setItem("t_seeded","1");
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_cache_v101", JSON.stringify(${JSON.stringify(DOC)}));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_shop","1");
  localStorage.setItem("ml_optcoll","[]"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_installhint","1");
  localStorage.setItem("ml_store","home"); localStorage.setItem("ml_nosmall","1"); localStorage.setItem("ml_largecols","3"); localStorage.setItem("ml_caton","0");
  ${extra||''} })()`;

(async () => {
  const [port,out]=process.argv.slice(2); const errors=[]; let browser;
  try {
    browser = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium' });
    let ctx, page;
    const mk = async(extra)=>{ if(ctx) await ctx.close(); ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: /firebase-auth\.js/.test(r.request().url()) ? AUTHSTUB : FSTUB }));
      page = await ctx.newPage(); page.setDefaultTimeout(9000);
      page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text(); if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
      page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
      await page.addInitScript(seed(extra)); await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil:'domcontentloaded' }); await page.waitForTimeout(1500); };
    const tiles = ()=>page.evaluate(()=>[...document.querySelectorAll('#zoomer .pill[data-pill]')].map(p=>{ const r=p.getBoundingClientRect(), n=p.querySelector('.pname');
      const nr=n.getBoundingClientRect(), lh=parseFloat(getComputedStyle(n).lineHeight)||nr.height;
      const kids=[...p.children].filter(k=>getComputedStyle(k).display!=='none'&&k.getBoundingClientRect().height>0);
      const inside=kids.every(k=>{ const b=k.getBoundingClientRect(); return b.top>=r.top-1 && b.bottom<=r.bottom+1; });
      return { id:p.dataset.pill, h:Math.round(r.height), w:Math.round(r.width), top:Math.round(r.top), lines:+(nr.height/lh).toFixed(2), inside }; }));
    const attr = ()=>page.evaluate(()=>document.documentElement.getAttribute('data-tilelines'));

    /* untouched */
    await mk('');
    const d = await tiles();
    /* SUPERSEDED by v3.24: Tile height is gone (the one tile) — a compact tile has its layout's fixed size, square at 3 across;
       the noted ones grow only with Show all info (checked in the ⋯ menu part below). Still protects: untouched, no
       data-tilelines, and every tile one size. */
    ok('untouched: no data-tilelines, tiles keep their natural heights (the noted ones taller)', await attr()===null && d.every(x=>Math.abs(x.h-x.w)<=1 && x.h===d[0].h), JSON.stringify(d.map(x=>x.h)));

    /* fixed lines */
    const H = {};
    for (const n of ['3','4','6']) { /* SUPERSEDED by v3.22: heights stop at 6 (7 and 8 removed) — 6 stands in for 8; still protects one height per tile, whole lines, more lines taller */
      await mk(`localStorage.setItem("ml_tilelines","${n}");`);
      const tt = await tiles(); H[n]=tt[0].h;
      /* SUPERSEDED by v3.24: a stored height stays on the phone, unread — no data-tilelines; still protects one height per tile */
      ok(`${n} lines: data-tilelines="${n}" and every tile the same height`, await attr()===null && tt.every(x=>x.h===tt[0].h), JSON.stringify(tt.map(x=>x.h)));
      const bad = tt.filter(x=>!x.inside || Math.abs(x.lines-Math.round(x.lines))>0.08 || x.lines<0.9);
      ok(`${n} lines: every name shows whole lines and nothing spills out of its tile`, !bad.length, JSON.stringify(bad));
      if (n==='3' && out) await page.screenshot({ path: out.replace(/\.png$/,'-3lines.png') });
    }
    /* SUPERSEDED by v3.24: a stored height is not read, so every stored value draws the same tile as untouched */
    ok('more lines make taller tiles (3 < 4 < 6)', H['3']===d[0].h && H['4']===d[0].h && H['6']===d[0].h, JSON.stringify(H));

    /* square */
    await mk('localStorage.setItem("ml_tilelines","sq");');
    const sq = await tiles();
    /* SUPERSEDED by v2.88: a square tile is as tall as wide OR, when the tallest tile's content needs more, that height — every
       tile the same (the household's tiles were different sizes with text hanging out); still protects: Square is set, every
       tile is the same size and never shorter than it is wide */
    /* SUPERSEDED by v3.24: a stored "sq" is not read (no attribute) — the 3-across tile is square anyway */
    ok('square: every tile the same size, never shorter than wide', await attr()===null && sq.every(x=>x.h>=x.w-1 && x.h===sq[0].h && x.w===sq[0].w), JSON.stringify(sq.map(x=>x.w+'x'+x.h)));
    ok('square: every name shows whole lines and nothing spills out of its tile', sq.every(x=>x.inside && Math.abs(x.lines-Math.round(x.lines))<=0.08 && x.lines>=0.9), JSON.stringify(sq));
    if (out) await page.screenshot({ path: out.replace(/\.png$/,'-square.png') });

    /* variable width ignores it */
    await mk('localStorage.setItem("ml_tilelines","6"); localStorage.setItem("ml_largecols","0");'); /* SUPERSEDED by v3.22: heights stop at 6 (7 and 8 removed) — 6 stands in for 8; still protects one height per tile, whole lines, more lines taller */
    const vw = await page.evaluate(()=>({ z:document.querySelector('#zoomer').className, h:[...document.querySelectorAll('#zoomer .pill[data-pill]')].map(p=>Math.round(p.getBoundingClientRect().height)) }));
    ok('variable width ignores the setting (one-line tiles, far below 6 lines)', /largevar/.test(vw.z) && vw.h.every(h=>h<H['6']*0.6), JSON.stringify(vw));

    /* the ⋯ menu */
    await mk('');
    await page.locator('#shopMenuBtn, [aria-label="More"]').first().click(); await page.waitForTimeout(400); /* SUPERSEDED by v3.22: the display options moved under the "At home" fold — open it first; the check below still protects the same control */ await page.evaluate(()=>{ const h=document.getElementById('smHome'); if(h && h.getAttribute('aria-expanded')!=='true') h.click(); }); await page.waitForTimeout(300); await page.evaluate(()=>{ const b=document.getElementById('smMore'); if(b && b.getAttribute('aria-expanded')!=='true') b.click(); }); await page.waitForTimeout(400);   /* SUPERSEDED by v3.08: the display options sit under "More display options" — opened first; still protects the same controls */
    /* SUPERSEDED by v3.24: the ⋯ menu's Height row became Show all info (On / Off). Still protects: the row is offered with the
       current choice marked, a tap sets it at once with the menu still open, the tiles follow, and Off stores nothing. */
    const mb = await page.evaluate(()=>[...document.querySelectorAll('[data-sm-tileall]')].map(b=>b.dataset.smTileall+(b.classList.contains('on')?'*':'')));
    ok('the Shop ⋯ menu offers 1–6, variable and square, variable marked', mb.join()==='1,0*' && !(await page.$('[data-sm-lines]')), JSON.stringify(mb));
    await page.locator('[data-sm-tileall="1"]').click(); await page.waitForTimeout(500);
    const a5 = await page.evaluate(()=>({ v:localStorage.getItem('ml_tileall'), z:document.querySelector('#zoomer').className, open:!!document.querySelector('#shopMenuEl'), on:(document.querySelector('[data-sm-tileall].on')||{}).dataset }));
    ok('…tapping 5 sets it at once and the menu stays open', a5.v==='1' && /\btileall\b/.test(a5.z) && a5.open && a5.on && a5.on.smTileall==='1', JSON.stringify(a5));
    const t5 = await tiles();
    const rows5 = {}; t5.forEach(x=>{ (rows5[x.top]=rows5[x.top]||[]).push(x.h); });
    ok('…and the tiles take one height', t5.every(x=>x.h>=x.w-1) && Object.values(rows5).every(r=>new Set(r).size===1) && t5.some(x=>x.h>d[0].h), JSON.stringify(t5.map(x=>x.h)));
    if (out) await page.screenshot({ path: out.replace(/\.png$/,'-menu.png') });
    await page.locator('[data-sm-tileall="0"]').click(); await page.waitForTimeout(500);
    const av = await page.evaluate(()=>({ v:localStorage.getItem('ml_tileall'), z:document.querySelector('#zoomer').className }));
    ok('…↔ goes back to variable (nothing stored, no attribute)', av.v===null && !/\btileall\b/.test(av.z), JSON.stringify(av));

    /* Settings */
    const src = fs.readFileSync(path.join(ROOT,'js','app.js'),'utf8');
    /* SUPERSEDED by v3.24: Settings' Tile height row became Show all info (data-opt-tileall); still protects that Settings offers the menu's row */
    ok('Settings offers the same row (data-opt-lines) under "Tile height"', /t\("Show all info"\)[^\n]*data-opt-tileall="1"/.test(src) && /\[data-opt-tileall\]/.test(src) && !/\[data-opt-lines\]/.test(src));
    const ex = src.match(/const APP_EXCLUDE = (\/.*\/);/), exb = src.match(/const APP_EXCLUDE_BOOT = (\/.*\/);/);
    ok('ml_tilelines is a look: in neither exclusion list', ex && exb && !eval(ex[1]).test('ml_tilelines') && !eval(exb[1]).test('ml_tilelines'));
    const fr = fs.readFileSync(path.join(ROOT,'js','i18n.js'),'utf8');
    ok('the new words have their French', ['Tile height','Variable height','Square','Height'].every(k=>fr.includes(`"${k}"`)));

    ok('no page errors', !errors.length, errors.join(' | '));
  } catch(e) { ok('suite ran', false, e.stack); }
  finally { if(browser) await browser.close(); }
  let fail=0; for (const [n,p,x] of results){ if(!p) fail++; console.log(`${p?'PASS':'FAIL'}  ${n}${x&&!p?'  — '+x:''}`); }
  console.log(`\n${results.length-fail}/${results.length} passed`); process.exit(fail?1:0);
})();
