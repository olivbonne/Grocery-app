/* Shared steps for the suites that write or open a recipe (v3.66). Not a suite: CI runs v*.js and api-*.js only.

   SUPERSEDED by v3.66 (O's ask): Add recipe has no "Write it yourself" and no "Your recipes" fold (with its Recipes and Edit)
   any more. What the older suites protect is the FORM and the EDITOR behind those buttons, which are still there; these are the
   ways a person reaches them now:
   - blankRecipe: from the open Add recipe sheet, a link that cannot be read, then "Keep the link and write it yourself". The text
     typed is not a web address, so no link is kept and the form is empty, as Write it yourself left it. The reader is stubbed for
     that one call only, over whatever stub the suite has.
   - editRecipe: Recipes view, then a tap on the recipe.
   - toWeek: back to the week. */
const wait = (page, ms) => page.waitForTimeout(ms);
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
async function closeSheets(page){
  await page.evaluate(()=>{ ['#paBg','#pmBg','#ppBg','#smartBg'].forEach(s=>{ const b=document.querySelector(s); if(b) b.click(); }); });
  await wait(page, 400);
}
async function openRecipes(page){
  await closeSheets(page);
  const c = page.locator('#prForCancel'); if(await c.count()){ await c.first().click(); await wait(page, 400); }
  await page.locator('#pvRecipes').click(); await wait(page, 500);
}
async function editRecipe(page, name){
  await openRecipes(page);
  await page.locator('[data-predit]', { hasText:name }).first().click();
  await page.waitForSelector('#paSheet'); await wait(page, 500);
}
async function toWeek(page){
  await closeSheets(page);
  await page.locator('#pvWeek').click(); await wait(page, 500);
}
module.exports = { blankRecipe, openRecipes, editRecipe, toWeek, closeSheets };
