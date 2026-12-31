/* v1.95 — every search result has a way through to a website, and a TikTok link can be read.

   WHY THIS EXISTS: v1.94 gave a search result a ↗ only when it had a page behind it, which was the
   right rule and a dead end in practice — with no SEARCH_API_KEY set, EVERY result is a model
   suggestion with no url, so the ↗ never appeared at all and a search could not reach a website.
   The user hit exactly that and reasonably read it as the results not working. The rule stays; the
   dead end goes.

   WHAT THESE CHECKS HAVE TO PROVE:
   - a suggestion (no page of its own) still offers a route out, and that route is a SEARCH for the
     dish, not a fabricated page url — inventing a link would be worse than offering none;
   - a real web result still opens ITS page, not a search — the two cases must not collapse into one;
   - both open in a new context without handing the opened page a reference back;
   - what each one promises is readable, because "open the page" and "go looking for one" are
     different promises and the person is choosing between them;
   - a TikTok link is offered as a thing you can paste, and a caption with no recipe in it produces
     the sentence that says so rather than a generic failure. (The reading itself is proved in
     .claude/tests/api-recipe.js, which is where the request shape can actually be driven.)

   TEST-BUG NOTES CARRIED FORWARD:
   - v1.60: drive the real control, never seed localStorage in its place.
   - v1.77: each page's nav carries its own ids — Settings' Plan tab is #planNavS.
   - v1.86: dismiss whatever is open before opening the next thing.
   - v1.91: assert WHICH value appeared, never merely that something appeared.
   - v1.94: do not assert against document.body.textContent — other UI answers first. */
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const results=[]; const ok=(n,c,x)=>results.push([n,!!c,x||'']);

const SEED = `(() => {
  if(localStorage.getItem("ml_me")) return;
  const cats=[{id:"meat",label:"Meat",color:"#B5402B",emoji:"",subs:[]}];
  localStorage.setItem("ml_cache_v101", JSON.stringify({
    items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], categories:cats, name:"Groceries",
    baMeta:{label:"Buy again",emoji:"b",img:"",pos:99}, predictReset:0, purch:{}, plan:{days:{},recipes:[]} }));
  localStorage.setItem("ml_collapse_v101", JSON.stringify({cats:[],ba:false,regAll:true,regOpen:[]}));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
  localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_caton","1");
})()`;

/* What the user's own deployment returns today: no SEARCH_API_KEY, so dish names with no pages. */
const SUGGESTED = { source:"model", results:[
  { title:"Classic Wild Mushroom Pizza", url:"", site:"", note:"Chanterelles and porcini" },
  { title:"Truffle and Mushroom White Pizza", url:"", site:"", note:"Garlic cream base" } ] };
const FOUND = { source:"web", results:[
  { title:"Best Mushroom Pizza", url:"https://recipes.example.com/mushroom", site:"recipes.example.com", note:"A classic" } ] };
const NO_CAPTION = { status:502, body:{ error:'That TikTok description has no ingredients in it', code:'no_caption' } };

(async () => {
  const [port,out]=process.argv.slice(2);
  const errors=[];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let ctx, page;
  const mk = async(search, recipe)=>{
    if(ctx) await ctx.close();
    ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body: STUB }));
    await ctx.route('**/api/recipe', r => r.fulfill({ status:(recipe||{}).status||200, contentType:'application/json',
      body:JSON.stringify((recipe||{}).body || { title:"X", servings:2, items:[{name:"flour",qty:1,weight:"",category:"others"}] }) }));
    await ctx.route('**/api/recipe-search', r =>
      r.fulfill({ status:200, contentType:'application/json', body:JSON.stringify(search||SUGGESTED) }));
    page = await ctx.newPage(); page.setDefaultTimeout(9000);
    page.on('console',m=>{ if(m.type()!=='error') return; const t=m.text();
      if(/Failed to load resource/i.test(t)) return; errors.push(t.slice(0,160)); });
    page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
    await page.addInitScript(SEED);
    await page.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(1600);
  };
  const tap = async(sel)=>{ const l=page.locator(sel).first(); await l.click(); await page.waitForTimeout(700); };
  const openRecipe = async()=>{ await tap('#planNav, #pvRecipes, #planNavS'); await require('./_recipe-form.js').week(page); await tap('.pdmore'); await require('./_recipe-form.js').add(page); /* SUPERSEDED by v3.63: + opens Recipes to pick for the day; its Add recipe opens this sheet */ /* SUPERSEDED by v3.64: Add recipe has no Recipe | Just a food switch; Just a food is beside Add recipe in Recipes */ };
  const RF = require('./_recipe-form.js'), search = q=>RF.webSearch(page, q);   // v3.68: its own screen

  try{
    /* ── A. a suggestion still gets you somewhere ───────────────────────── */
    await mk(SUGGESTED);
    await openRecipe();
    await search('mushroom pizza');
    /* SUPERSEDED by v3.68 (O's photo wall): the ways out are two buttons under the results, for the words searched, in place of two on every row. Still protected:
       with no key there is a way out, it goes looking for the dish and says so, and ideas are called ideas. */
    ok('ideas arrive', (await RF.webCards(page)).length===2, JSON.stringify(await RF.webCards(page)));
    const ls = await RF.webOut(page);
    ok('…with a web SEARCH for the dish, not an invented page', ls[0] && /^https:\/\/www\.google\.com\/search\?q=/.test(ls[0].href) && /mushroom pizza recipe/i.test(decodeURIComponent(ls[0].href)), JSON.stringify(ls[0]));
    ok('…that says where it goes', ls[0] && /google/i.test(ls[0].txt) && ls[1] && /tiktok/i.test(ls[1].txt), JSON.stringify(ls));
    ok('…opening it without handing the page a reference back', ls.every(l=>l && l.target==='_blank' && /noopener/.test(l.rel) && /noreferrer/.test(l.rel)), JSON.stringify(ls));
    ok('…and the line above them explains why they are suggestions', /idea/i.test(await RF.webNote(page)||''), await RF.webNote(page));

    /* ── B. a real web result is read from ITS page ─────────────────────── */
    await mk(FOUND);
    await openRecipe();
    await search('mushroom pizza');
    const w1 = await RF.webCards(page);
    ok('a real web result names its site and is not called an idea', w1[0] && w1[0].s==='recipes.example.com' && !/idea/i.test(await RF.webNote(page)||''), JSON.stringify(w1));

    /* ── C. TikTok ──────────────────────────────────────────────────────── */
    await mk(SUGGESTED, NO_CAPTION);
    await openRecipe();
    /* SUPERSEDED by v3.66 (O's ask): TikTok has its own tile, From social media, so that panel names it, above the same link box.
       Still protected: the page says a TikTok link can be pasted, and the website box reads one too. */
    /* SUPERSEDED by v4.03 (O's pick, one page): the box says it takes a link, and names TikTok once one is in it. */
    await tap('[data-pimp="type"]'); await page.fill('#webQ', 'https://www.tiktok.com/@cook/video/123');
    const ph = await page.evaluate(()=>({ box:document.querySelector('#webQ').placeholder, kind:(document.querySelector('.rwkind b')||{}).textContent }));
    ok('the box takes a link, and knows one from TikTok', /link/.test(ph.box) && ph.kind==='Link from TikTok', JSON.stringify(ph));

    await page.fill('#webQ', 'https://www.tiktok.com/@cook/video/123');
    await tap('#webGo');
    const msg = await page.evaluate(()=>{ const e=document.querySelector('.pimpnote.err'); return e?e.textContent.trim():null; });
    /* The failure mode that matters: the recipe was spoken, not written. Saying "couldn't read that"
       would send someone back to try the same link again. */
    ok('a TikTok whose caption has no recipe says exactly that',
       msg && /tiktok/i.test(msg) && /only in the video/i.test(msg), JSON.stringify(msg));
    /* TEST BUG, v1.95: this was /paste/i, and the sentence says "pasting" — which does not contain
       "paste". The check failed while the app was right, which is the direction that wastes the most
       time, so the pattern matches the word as it is actually written. */
    ok('…and points at what will work instead', msg && /past(e|ing)/i.test(msg), JSON.stringify(msg));

    if(out) await page.screenshot({ path: out });
  }catch(e){ ok('the suite ran to the end', false, e.message); }

  ok('no console errors anywhere in the run', errors.length===0, errors.join(' | '));

  await browser.close();
  let pass=0; results.forEach(([n,c,x])=>{ if(c)pass++; console.log((c?'PASS':'FAIL')+'  '+n+(x?'   '+x:'')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass===results.length?0:1);
})();
