/* Shared step for the suites that choose a photo (v3.97). Not a suite.
   SUPERSEDED by v3.97 (the household's list of 27 December 2026): the receipt button, and Photo, open a sheet with Camera, Photo library and File
   instead of the phone's choice straight away. pickPhoto is the tap on the button, then Photo library; what the suites protect after it is unchanged. */
async function pickPhoto(page, sel, way){ await (typeof sel === 'string' ? page.locator(sel).first() : sel).click(); await page.locator(`#photoAsk [data-ph="${way || 'library'}"]`).click(); }
module.exports = { pickPhoto };
