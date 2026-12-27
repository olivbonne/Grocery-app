/* Shared steps for the suites that write or open a recipe (v3.66). Not a suite: CI runs v*.js and api-*.js only.

   SUPERSEDED by v3.66 (O's ask): Add recipe has no "Write it yourself" and no "Your recipes" fold (with its Recipes and Edit)
   any more. What the older suites protect is the FORM and the EDITOR behind those buttons, which are still there; these are the
   ways a person reaches them now:
   - blankRecipe: from the open Add recipe sheet, a link that cannot be read, then "Keep the link and write it yourself". The text
     typed is not a web address, so no link is kept and the form is empty, as Write it yourself left it. The reader is stubbed for
     that one call only, over whatever stub the suite has.
   - editRecipe: Recipes view, a tap on the recipe's card, then Edit on its page (v3.68: O's photo wall; the tap opened the editor).
     v3.70: that page itself becomes the form (#lbSheet.editing); it was the Edit recipe sheet (#paSheet).
   - webSearch / webCards: v3.68, Search the web is its own screen in Recipes, with a photo card for each result.
   - toWeek: back to the week.
   - add: SUPERSEDED by v3.94 (O's ask): Recipes has no Add recipe button; the round + opens the five ways, each on its own step. What the older suites
     protect is the sheet with the five ways, which is still where Back from a step leads: add() goes there that way. */
const wait = (page, ms) => page.waitForTimeout(ms);
async function add(page){ const old = page.locator('#prNew'); if(await old.count()){ await old.click(); await wait(page, 500); return; }   /* the wide button over Shop's list: Plan has no round +, and keeps its Add recipe */
  await page.locator('#planAddFab').click(); await wait(page, 350); await page.locator('#addFan [data-way="link"]').click(); await wait(page, 350); await page.locator('#paBackChoose').click(); await wait(page, 500); }
async function blankRecipe(page){
  const stub = r => r.fulfill({ status:502, contentType:'application/json', body:JSON.stringify({ error:'no', code:'fetch_failed' }) });
  await page.route('**/api/recipe', stub);
  await page.locator('#paSheet [data-pimp="link"]').click(); await wait(page, 400);
  await page.locator('#paImpVal').fill('nothing to read');
  await page.locator('#paImpGo').click();
  await page.waitForSelector('#paImpKeep');
  await page.unroute('**/api/recipe', stub);
  await page.locator('#paImpKeep').click();
  await page.waitForSelector('#paName'); await wait(page, 400);
}
/* v3.94 (O's pick A for Week): Dinner, Fill my week, Add to list, Reuse a week and Just a food are in the round + on Week (din, fill, list, reuse, food) */
async function weekWay(page, k){ await page.locator('#planAddFab').click(); await wait(page, 350); await page.evaluate(k=>document.querySelector(`#addFan [data-way="${k}"]`).click(), k); await wait(page, 500); }
async function closeSheets(page){
  await page.evaluate(()=>{ ['#paBg','#pmBg','#ppBg','#smartBg','#rdBg','#edCancel','#lbBack'].forEach(s=>{ const b=document.querySelector(s); if(b) b.click(); }); });
  await wait(page, 400);
}
async function openRecipes(page){
  await closeSheets(page);
  const c = page.locator('#prForCancel'); if(await c.count()){ await c.first().click(); await wait(page, 400); }
  await page.locator('#pvRecipes').click(); await wait(page, 500);
}
/* v3.86: Plan opens on Recipes; a suite about the week goes there. SUPERSEDED by v3.86 (O's ask): Recipes is on the left and first. */
async function week(page){ await page.evaluate(()=>{ const b=document.querySelector('#pvWeek'); if(b && b.getAttribute('aria-selected')!=='true') b.click(); }); await wait(page, 300); }
/* v3.86: Edit, Share and Remove from Saved are behind the three dots of the recipe's page */
async function more(page){ if(!(await page.locator('.rpmenu').count())){ await page.locator('.rpage .rpmore').click(); await wait(page, 300); } }
async function openEdit(page){ await more(page); await page.locator('.rpmenu [data-predit], .rpmenu #lbEdit, .rpmenu #paEdit').first().click(); }
/* v3.86: Plan is one sheet: seven days, the meal, one button. The sheet is open; a day further on is slid to. */
async function sheetDay(page, day, slot){ for(let i=0;i<9 && !(await page.locator(`[data-rdday="${day}"]`).count());i++){ const f=await page.locator('.rddays [data-rdday]').first().getAttribute('data-rdday'); await page.locator(day<f ? '#rdPrev' : '#rdNext').click(); await wait(page, 250); }
  await page.locator(`[data-rdday="${day}"]`).click(); await wait(page, 200); if(slot){ await page.locator(`[data-rdslot="${slot}"]`).click(); await wait(page, 200); } }
async function planOn(page, day, slot, btn){ await page.waitForSelector('#rdSheet'); await sheetDay(page, day, slot); await page.locator(btn||'#rdGo').click(); await wait(page, 700); }
/* a planned meal's page: its Plan button names the day, and opens Move, Copy instead and Remove from day */
async function takeOff(page){ await page.locator('.rpage #rpDay').click(); await wait(page, 300); await page.locator('#rdRemove').click(); await wait(page, 500); }
async function editRecipe(page, name){
  await openRecipes(page);
  await page.locator('#prList .rwopen', { hasText:name }).first().click();
  await page.waitForSelector('#lbSheet'); await wait(page, 300);
  await openEdit(page);
  await page.waitForSelector('#lbSheet.editing #paName'); await wait(page, 500);
}
async function webSearch(page, q){   // from the open Add recipe sheet, or on the search screen already
  const b = page.locator('[data-pimp="search"]'); if(await b.count()){ await b.first().click(); await wait(page, 400); }
  await page.waitForSelector('#webQ'); await page.fill('#webQ', q); await page.locator('#webGo').click(); await wait(page, 700);
}
const webCards = page => page.evaluate(()=>[...document.querySelectorAll('.rwall.web .rwc')].map(c=>({ t:(c.querySelector('.rwt b')||{}).textContent||'', s:(c.querySelector('.rwt small')||{}).textContent||'',
  add:!!c.querySelector('[data-webadd]'), done:!!c.querySelector('.rwsaved'), msg:(c.querySelector('.rwmsg')||{}).textContent||'', pic:(c.querySelector('img')||{getAttribute:()=>''}).getAttribute('src') })));
const webNote = page => page.evaluate(()=>{ const p=document.querySelector('#webBody .pimpnote'); return p ? p.textContent.trim() : null; });
const webOut = page => page.evaluate(()=>['#webGoogle','#webTok'].map(s=>{ const a=document.querySelector(s); return a ? { href:a.getAttribute('href'), target:a.getAttribute('target'), rel:a.getAttribute('rel')||'', tkq:a.dataset.tkq||'', svg:!!a.querySelector('svg'), txt:a.textContent.trim() } : null; }));
async function toWeek(page){
  await closeSheets(page);
  await page.locator('#pvWeek').click(); await wait(page, 500);
}
module.exports = { add, weekWay, sheetDay, planOn, takeOff, week, more, openEdit, blankRecipe, openRecipes, editRecipe, toWeek, closeSheets, webSearch, webCards, webNote, webOut };
