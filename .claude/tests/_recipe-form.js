/* Shared steps for the suites that write or open a recipe (v3.66). Not a suite: CI runs v*.js and api-*.js only.

   SUPERSEDED by v3.66 (O's ask): Add recipe has no "Write it yourself" and no "Your recipes" fold (with its Recipes and Edit)
   any more. What the older suites protect is the FORM and the EDITOR behind those buttons, which are still there; these are the
   ways a person reaches them now:
   - blankRecipe: from the open Add recipe sheet, a link that cannot be read, then "Keep the link and write it yourself". The text
     typed was not a web address, so no link was kept (v4.03: it is one, and is kept) and the form is empty, as Write it yourself left it. The reader is stubbed for
     that one call only, over whatever stub the suite has.
   - editRecipe: Recipes view, a tap on the recipe's card, then Edit on its page (v3.68: O's photo wall; the tap opened the editor).
     v3.70: that page itself becomes the form (#lbSheet.editing); it was the Edit recipe sheet (#paSheet).
   - webSearch / webCards: v3.68, Search the web is its own screen in Recipes, with a photo card for each result.
   - toWeek: back to the week.
   - add: SUPERSEDED by v3.94 (O's ask): Recipes has no Add recipe button; the round + opens the five ways, each on its own step, and Back from a step is the page
     (O, Dec 27: "after pressing + for social and then back it shows the previous menu"). What the older suites protect is the sheet with the five ways, which is
     still what Add recipe opens where the + is the wide button over Shop's list: add() goes there with that place, and puts the phone's own back.
     SUPERSEDED by v4.03 (O's pick A, one page, Dec 27: "talk, type, photo same as shop, under type then the options/ filter are all the socials, and google, and user can paste
     links from any of these, or input text"): that sheet has three ways, Type, Talk and Photo. Type ([data-pimp="type"]) is the page Add a recipe, where a link and a recipe's text
     go in the search box (#webQ) and are read with #webGo; the boxes for a link and for text (#paImpVal, #paImpGo) are now only what is shown when a link can't be read. */
const wait = (page, ms) => page.waitForTimeout(ms);
async function add(page){ const old = page.locator('#prNew'); if(await old.count()){ await old.click(); await wait(page, 500); return; }   /* the wide button over Shop's list: Plan has no round +, and keeps its Add recipe */
  const place = v => page.evaluate(async v=>{ const m = await import('/js/look.js' + (document.querySelector('script[src*="js/app.js"]').src.match(/\?.*/)||[''])[0]), was = m.srchAlign(); m.setSrchAlign(v); return was; }, v);
  const was = await place('center'); await wait(page, 300); await page.locator('#prNew').click(); await wait(page, 300); await place(was); await wait(page, 300); }
async function blankRecipe(page){
  const stub = r => r.fulfill({ status:502, contentType:'application/json', body:JSON.stringify({ error:'no', code:'fetch_failed' }) });
  await page.route('**/api/recipe', stub);
  await page.locator('#paSheet [data-pimp="type"]').click(); await wait(page, 400);
  await page.locator('#webQ').fill('https://nothing.example.com/to-read');
  await page.locator('#webGo').click();
  await page.waitForSelector('#paImpKeep');
  await page.unroute('**/api/recipe', stub);
  await page.locator('#paImpKeep').click();   /* v4.03: what is typed there without a link is a dish or a recipe, so the form is reached with a link, which it keeps */
  await page.waitForSelector('#paName'); await wait(page, 400);
}
/* v3.94 (O's pick A for Week): Dinner, Fill my week, Add to list, Reuse a week and Just a food are in the round + on Week (din, fill, list, reuse, food) */
async function weekWay(page, k){ await require('./_nav.js').weekDo(page, k); }   // v4.11: some are one step in, under Plan the week
/* SUPERSEDED by v4.11 (O, "Recipes as one page"): there is no Library | Ideas choice. Your own are on top and the ideas under them, all of them until there are twelve of your own,
   then one row with See all. ideas() shows them all */
async function ideas(page){ const all = page.locator('[data-ideasall]'); if(await all.count()) await all.first().click(); await page.waitForSelector('#libList [data-libopen], #libList [data-libplan], #libList .rwnomine'); await wait(page, 300); }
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
/* v3.86: Plan is one sheet: the days, the meal, one button. The sheet is open. v4.01: all its days are in one row, slid to by the tap itself. */
async function sheetDay(page, day, slot){ await page.locator(`[data-rdday="${day}"]`).click(); await wait(page, 200); if(slot){ await page.locator(`[data-rdslot="${slot}"]`).click(); await wait(page, 200); } }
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
  const b = page.locator('[data-pimp="type"]'); if(await b.count()){ await b.first().click(); await wait(page, 400); }
  await page.waitForSelector('#webQ'); await page.fill('#webQ', q); const go = page.locator('#webGo'); if(await go.count()) await go.click(); else await page.press('#webQ', 'Enter'); await wait(page, 700);   // v4.03: no button once these words have been searched
}
const webCards = page => page.evaluate(()=>[...document.querySelectorAll('.rwall.web .rwc')].map(c=>({ t:(c.querySelector('.rwt b')||{}).textContent||'', s:(c.querySelector('.rwt small')||{}).textContent||'',
  add:!!c.querySelector('[data-webadd]'), done:!!c.querySelector('.rwsaved'), msg:(c.querySelector('.rwmsg')||{}).textContent||'', pic:(c.querySelector('img')||{getAttribute:()=>''}).getAttribute('src') })));
const webNote = page => page.evaluate(()=>{ const p=document.querySelector('#webBody .pimpnote'); return p ? p.textContent.trim() : null; });
const webOut = page => page.evaluate(()=>['#webGoogle','#webTok'].map(s=>{ const a=document.querySelector(s); return a ? { href:a.getAttribute('href'), target:a.getAttribute('target'), rel:a.getAttribute('rel')||'', tkq:a.dataset.tkq||'', svg:!!a.querySelector('svg'), txt:a.textContent.trim() } : null; }));
async function toWeek(page){
  await closeSheets(page);
  await page.locator('#pvWeek').click(); await wait(page, 500);
}
/* SUPERSEDED by v4.11 (O, "Recipe photos: One +"): the calendar button on a card is the + with Add to list, Plan and Share. planPick(page, id): its Plan */
async function planPick(page, id){ if(!(await page.locator(`[data-tp$="|${id}"], [data-slact$="|${id}"]`).count())){ const h = page.locator(`[data-tphold$="|${id}"]`).first(); await h.scrollIntoViewIfNeeded(); const b = await h.boundingBox(); await page.mouse.move(b.x + b.width/2, b.y + b.height/2); await page.mouse.down(); await wait(page, 700); await page.mouse.up(); await wait(page, 500); await page.locator('[data-tpact^="plan|"]').first().click(); await wait(page, 600); return; } /* four across, the photo has no room for a +: a hold */
  if(!(await page.locator(`[data-tp$="|${id}"]`).count())){ await page.evaluate(id => document.querySelector(`[data-slact^="plan|"][data-slact$="|${id}"]`).click(), id); await wait(page, 600); return; } /* in the list there is no +: it slides */ await page.locator(`[data-tp$="|${id}"]`).first().click(); await wait(page, 350); await page.locator('[data-tpact^="plan|"]').first().click(); await wait(page, 600); }
module.exports = { planPick, ideas, add, weekWay, sheetDay, planOn, takeOff, week, more, openEdit, blankRecipe, openRecipes, editRecipe, toWeek, closeSheets, webSearch, webCards, webNote, webOut };
