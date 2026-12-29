/* v4.11, O's picks from the mock-up: a meal and a recipe in the list slide (right adds to the list, left removes, archives or saves; a long slide does it by itself),
   and a planned meal held moves to the day it is dropped on. Touch goes through the browser's own input, as from a finger. */
const start = require('./_open.js'), { rec, week } = start;
(async () => { const { ok, open, done } = await start(); const now = '2026-12-30T10:00:00', W = week(now, 0), T = W[2], M = (id, rid, name) => ({ id, kind: 'recipe', rid, name, slot: 'dinner' });
  const ings = n => [{ name: n, cat: 'vegetable', qty: 1, weight: '500 g' }, { name: 'rice', cat: 'pantry', qty: 1, weight: '' }];
  const recipes = [rec('a', 'Curry', { ing: ings('carrots') }), rec('b', 'Pie', { ing: ings('leeks') }), rec('c', 'Tacos')], days = { [T]: [M('m1', 'a', 'Curry')], [W[4]]: [M('m2', 'b', 'Pie')], [W[0]]: [M('m0', 'c', 'Tacos')] };
  const hand = async pg => { const c = await pg.context().newCDPSession(pg), send = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }] });
    const mid = async s => { const b = await pg.locator(s).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b]; };
    return { send, mid, slide: async (s, dx, o = {}) => { const [x, y] = await mid(s), x0 = o.from || x; await send('touchStart', x0, y); for (let i = 1; i <= 12; i++) { await send('touchMove', x0 + dx * i / 12, y + (o.dy || 0) * i / 12); await pg.waitForTimeout(12); }
      if (o.back != null) { for (let i = 1; i <= 8; i++) { await send('touchMove', x0 + dx + (o.back - dx) * i / 8, y); await pg.waitForTimeout(12); } } if (o.mid) await o.mid(); await send('touchEnd'); await pg.waitForTimeout(o.wait || 750); } }; };
  const names = async pg => (await pg.state()).items.filter(i => !i.checked).map(i => i.name.toLowerCase()).sort().join(), dayOf = async (pg, id) => { const D = (await pg.plan()).days; return Object.keys(D).find(k => D[k].some(e => e.id === id)) || ''; };
  const row = id => `.slrow[data-drag$="|${id}"]`, off = (pg, s) => pg.evaluate(s => { const e = document.querySelector(s + ' .slfg'); return e ? Math.round(new DOMMatrix(getComputedStyle(e).transform).e) : null; }, s);

  { const pg = await open({ now, at: 'week', recipes, days }), H = await hand(pg);
    await H.slide(row('m1'), 70); ok('a short slide right shows Add to list and does nothing yet', await off(pg, row('m1')) === 92 && await names(pg) === '' && (await pg.words(row('m1') + ' .slac.l')) === 'Add to list', [await off(pg, row('m1')), await names(pg)]); await pg.shot('short');
    ok('the other side stays hidden', await pg.evaluate(s => getComputedStyle(document.querySelector(s + ' .slac.r')).visibility === 'hidden', row('m1')));
    await pg.tap(row('m1') + ' .slfg'); ok('a tap on the meal closes it, and opens nothing', !(await pg.has('.rpage')) && !(await pg.has('.slrow.ol')));
    await H.slide(row('m1'), 70); await pg.tap(row('m1') + ' [data-slact^="add|"]'); await pg.waitForTimeout(200); ok('a tap on the button adds what the meal needs', await names(pg) === 'carrots,rice' && /2 items added to the list/.test(await pg.words('#toast')), [await names(pg), await pg.words('#toast')]);
    ok('…and the meal gets its tick', await pg.has(row('m1') + ' .pctick')); await pg.undo(); ok('Undo takes them back, and the tick', await names(pg) === '' && !(await pg.has(row('m1') + ' .pctick')));
    await H.slide(row('m1'), 230, { from: 100, mid: async () => { ok('past half way the colour takes over', await pg.has(row('m1') + '.hot.ol')); await pg.shot('hot'); } }); ok('a long slide right adds it at once, and the meal comes back', await names(pg) === 'carrots,rice' && await off(pg, row('m1')) === 0 && await dayOf(pg, 'm1') === T, [await names(pg), await off(pg, row('m1'))]);
    await H.slide(row('m2'), 230, { from: 100 }); ok('the next meal adds only what is not there yet, and says so', await names(pg) === 'carrots,leeks,rice' && /1 added, 1 left off/.test(await pg.words('#toast')), await pg.words('#toast'));
    await H.slide(row('m2'), 260, { from: 100, back: 20 }); ok('sliding back changes your mind', await names(pg) === 'carrots,leeks,rice' && await off(pg, row('m2')) === 0);
    await H.slide(row('m2'), -230, { from: 330 }); ok('a long slide left takes the meal off its day', await dayOf(pg, 'm2') === '' && /Pie removed/.test(await pg.words('#toast')) && (await pg.plan()).recipes.length === 3, await pg.words('#toast')); await pg.undo(); ok('…with Undo', await dayOf(pg, 'm2') === W[4]);
    await H.slide(row('m1'), 8, { dy: 160 }); ok('moving up or down is a scroll, not a slide', await off(pg, row('m1')) === 0 && await dayOf(pg, 'm1') === T);
    await H.slide(row('m1'), 200, { from: 10 }); ok('a slide from the very edge is left to the iPhone', await off(pg, row('m1')) === 0);
    await pg.tap(row('m1') + ' .pchip'); await pg.waitForTimeout(300); ok('a tap opens the recipe, as before', await pg.has('.rpage')); await pg.context().close(); }

  { const pg = await open({ now, at: 'week', recipes, days }), H = await hand(pg), [x, y] = await H.mid(row('m1')), [, y2] = await H.mid(`.planday[data-day="${W[3]}"]`), [, y4] = await H.mid(`.planday[data-day="${W[4]}"]`);
    const drag = async (y0, to, end) => { await H.send('touchStart', x, y0); await pg.waitForTimeout(560); for (let i = 1; i <= 10; i++) { await H.send('touchMove', x, y0 + (to - y0) * i / 10); await pg.waitForTimeout(15); } if (end) await end(); await H.send('touchEnd'); await pg.waitForTimeout(350); };
    await drag(y, y2, async () => { ok('held, the meal lifts; the day under it lights up and is named', await pg.has('.slift') && await pg.evaluate(() => document.querySelectorAll('.planday.slover').length) === 1 && /To Thursday/.test(await pg.words('.slift')), await pg.words('.slift')); await pg.shot('lift'); });
    ok('let go, it is on that day', await dayOf(pg, 'm1') === W[3] && /Curry moved to Thursday/.test(await pg.words('#toast')) && !(await pg.has('.slift')) && !(await pg.has('.rpage')), await pg.words('#toast')); await pg.undo(); ok('Undo puts it back', await dayOf(pg, 'm1') === T);
    await drag(y, y4, async () => ok('a day with a meal says it comes after it', /To Friday, after Pie/.test(await pg.words('.slift')), await pg.words('.slift'))); ok('both stay', (await pg.plan()).days[W[4]].map(e => e.id).join() === 'm2,m1'); await pg.undo();
    await drag(y, y + 4); ok('let go on its own day, nothing changes', await dayOf(pg, 'm1') === T && !(await pg.has('.rpage')));
    await H.send('touchStart', x, y); await pg.waitForTimeout(560); await H.send('touchMove', x, y2); await H.send('touchCancel'); await pg.waitForTimeout(200); ok('a call or a notification in the middle leaves it where it was', await dayOf(pg, 'm1') === T && !(await pg.has('.slift')));
    await H.send('touchStart', x, y); await pg.waitForTimeout(560); await pg.evaluate(() => window.dispatchEvent(new Event('offline'))); await H.send('touchMove', x, y2); await pg.waitForTimeout(120); ok('a redraw waits while it is held', await pg.has('.slift') && await pg.has('.slrow.gone')); await H.send('touchEnd'); await pg.waitForTimeout(300); ok('…and it still lands', await dayOf(pg, 'm1') === W[3]);
    await pg.tap('#pdPast'); await pg.waitForTimeout(200); ok('a day that has passed can still go on the list, not off its day', await pg.evaluate(() => { const s = document.querySelector('.planday.past .slrow'); return !!s && !s.dataset.drag && s.dataset.r === '0' && s.dataset.l === '92'; })); await pg.context().close(); }

  { const pg = await open({ now, at: 'recipes', recipes, ls: { ml_rcpcols: '1' } }), H = await hand(pg); await pg.waitForTimeout(500);
    const list = await pg.has('.rwall.c1'); ok('the recipes show as a list', list, await pg.evaluate(() => [...document.querySelectorAll('.rwall')].map(e => e.className).join()));
    if (list) { const A = '.slrow:has([data-propen="a"])', first = '#libList .slrow';
      await H.slide(A, 100, { from: 100 }); ok('a short slide right shows Add to list and Plan', await off(pg, A) === 156 && (await pg.words(A + ' .slac.l')) === 'Add to list Plan', [await off(pg, A), await pg.words(A + ' .slac.l')]); await pg.shot('rec');
      await pg.tap(A + ' [data-slact^="plan|"]'); await pg.waitForTimeout(250); ok('Plan opens the days', await pg.evaluate(() => /Plan/.test((document.querySelector('.sheet') || {}).innerText || ''))); await pg.context().close();
      const p2 = await open({ now, at: 'recipes', recipes, ls: { ml_rcpcols: '1' } }), G = await hand(p2); await p2.waitForTimeout(500);
      await G.slide(A, 230, { from: 100 }); ok('a long one adds its ingredients', await names(p2) === 'carrots,rice', await names(p2));
      await G.slide(A, -230, { from: 330 }); ok('left: Archive, with Undo', !!(await p2.plan()).recipes.find(r => r.id === 'a').hid && /archive/i.test(await p2.words('#toast'))); await p2.undo(); ok('…back', !(await p2.plan()).recipes.find(r => r.id === 'a').hid);
      await p2.locator(first).first().scrollIntoViewIfNeeded(); await p2.waitForTimeout(200); const n = (await p2.plan()).recipes.length; await G.slide(first, -230, { from: 330 }); ok('left on an idea: Save', (await p2.plan()).recipes.length === n + 1 && /Saved/.test(await p2.words('#toast')), await p2.words('#toast')); ok('nothing runs past the edge', !(await p2.wide())); } }

  { const pg = await open({ now, at: 'week', recipes, days, dark: true, fr: true }), H = await hand(pg); await H.slide(row('m2'), -70); ok('in French', (await pg.words(row('m2') + ' .slac.r')) === 'Retirer', await pg.words(row('m2') + ' .slac.r')); await pg.shot('dark'); }
  await done(); })();
