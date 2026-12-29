/* The way to Settings, for the suites. Until v3.94 they pressed the bottom bar's Settings tab (#setNav, #setNavP, #setNavS); from v3.96 to v4.03 it was
   in the ⋯ of Shop and Plan; since v4.04 that button is a gear and opens Settings at once. openSettings(page): on Shop or Plan it presses the gear, as a
   person does; on Settings it goes back to its first page with the search over, as a second press of that tab did. openSettings(page, true) does the same
   with element.click(), for the suites that did so because something else is over the page. v404.js checks the way itself. SUPERSEDED by v4.09: the gear opens Settings where it was left
   (v409.js checks that), so from there this goes on to the first page too. */
const SETS = '.optpage', GEAR = '#shopMenu, #shopMenuP';
async function openSettings(page, js){
  const has = s => page.evaluate(s => !!document.querySelector(s), s);
  const press = async s => { if(js) await page.evaluate(s => { const e = document.querySelector(s); if(!e) throw new Error('openSettings: no ' + s); e.click(); }, s); else await page.locator(s).first().click(); };
  const top = async () => {
    if(await page.evaluate(() => { const i = document.querySelector('#optSearch'); return !!(i && i.value); })) await press('#optSearchClear');
    for(let i = 0; i < 4 && await has('#lookBack'); i++){ await press('#lookBack'); await page.waitForTimeout(260); }
  };
  if(await has(SETS)) return top();
  await press(GEAR); await page.waitForTimeout(700); await top(); }
/* What the ⋯ held until v3.94, at the place it moved to: the suites that check a sheet reach it here by the old row's name. */
const AT = { smFridge:['Shopping', '#optFridge'], smCompare:['Shopping', '[data-optfold="Prices"]', '#optCompare'], smSpend:['Shopping', '[data-optfold="Prices"]', '#optSpend'], smReport:['Help', '#optReport'], smLook:['Look', '#optLook'] };
async function toMoved(page, id){   // everything up to the last press: returns what to press
  if(id === 'smAisle'){ if(await page.evaluate(s => !!document.querySelector(s) || !document.querySelector('#tcShop'), SETS)){ await page.locator('#cartNav, #cartNavP').first().click(); await page.waitForTimeout(900); }
    await page.locator('#tcShop').click(); await page.waitForTimeout(400); return '#spAisle'; }
  if(id === 'smSend'){ await openSettings(page); await page.locator('#optSearch').fill('to another app'); await page.waitForTimeout(300); return '[data-optact="send"]'; }   // only the Settings search has it now
  const way = AT[id].slice(), last = way.pop(); await openSettings(page); await page.locator(`.optsect[data-sect="${way.shift()}"]`).click(); await page.waitForTimeout(500);
  for(const s of way){ if(await page.evaluate(q => { const e = document.querySelector(q); return !!(e && e.getClientRects().length); }, last)) break;   // with every fold open for good (ml_optcoll [], js/app.js) there is nothing to open
    await page.locator(s).click(); await page.waitForTimeout(500); }
  return last; }
async function moved(page, id){ await page.locator(await toMoved(page, id)).click(); await page.waitForTimeout(500); }
/* a display option the ⋯ had: Settings › Look */
async function openLook(page){ await openSettings(page); await page.locator('.optsect[data-sect="Look"]').click(); await page.waitForTimeout(500); }
/* v4.08: the empty list has no microphone or plus of its own any more; the round + has both (on Shop). talk(page): its Talk; type(page): its Type
   (the wide + over the list, an Advanced look choice, opens Type at once). */
async function way(page, k){ const round = await page.evaluate(() => !!document.querySelector('.bottomnav #shopAddFab, #shopAddFab.addround, #shopAddFab:not(.addpill)'));
  await page.locator('#shopAddFab').click(); if(!round && k === 'type') return; await page.locator(`.addfan [data-way="${k}"]`).click(); }
const talk = page => way(page, 'talk'), type = page => way(page, 'type');
module.exports = { talk, type, openSettings, moved, toMoved, openLook };
