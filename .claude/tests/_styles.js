/* How a suite gets to what can be done with a style. v3.74: the Manage styles page (rows with Make default, Update and Delete, and
   "Save my look as a style") is gone. A tap on a chip puts the style on; a tap on the one that is on opens its menu.
   root: '.optpage' (Settings › Look) or '.optstytop' (the first screen of Settings; the ⋯ menu until v4.03; reopen: the way back there after a reload, if it needs one). */
const click = async (pg, sel, ms) => { await pg.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('not there: ' + s); e.click(); }, sel); await pg.waitForTimeout(ms || 400); };
const chip = (root, id) => `${root} ${id === 'own' ? '[data-style-own]' : `[data-style-use="${id}"]`}`;
const has = (pg, sel) => pg.evaluate(s => !!document.querySelector(s), sel);
/* the menu of a style (or 'own'), put on first if it is not: what it offers (data-chip), the words, and the note under them */
async function menuOf(pg, root, id, reopen) {
  if (!(await has(pg, chip(root, id) + '.on'))) { await click(pg, chip(root, id), 3000); if (reopen) await reopen(); }
  if (!(await has(pg, chip(root, id) + '[aria-expanded="true"]'))) await click(pg, chip(root, id));
  return pg.evaluate(root => { const m = document.querySelector(root + ' .chipmenu'); return m ? { acts: [...m.querySelectorAll('[data-chip]')].map(b => b.dataset.chip).join(), says: [...m.children].map(e => e.textContent.trim()), note: (m.querySelector('.chipnote') || {}).textContent || '' } : null; }, root); }
/* the same, then one of its lines */
async function act(pg, root, id, k, reopen, ms) { await menuOf(pg, root, id, reopen); await click(pg, `${root} .chipmenu [data-chip="${k}"]`, ms || 800); }
async function remove(pg, root, id, reopen) { await act(pg, root, id, 'del', reopen, 400); await click(pg, `${root} .chipmenu [data-chip="delgo"]`, 1500); }
/* the look on this phone, changed by hand, saved as a new style; what it says when the name is refused */
async function saveOwn(pg, root, name, reopen) { await act(pg, root, 'own', 'save', reopen, 400);
  await pg.evaluate(({ q, name }) => { document.querySelector(q).value = name; }, { q: root + ' [data-chip-name]', name }); await click(pg, `${root} [data-chip="go"]`, 900);
  return pg.evaluate(root => (document.querySelector(root + ' .chiperr') || {}).textContent || '', root); }
module.exports = { menuOf, act, remove, saveOwn };
