/* Market List — what was added while you shop. Pure: no imports, no DOM, no storage — the app passes in what it needs.
   A trip is kept on this phone alone: { c: list code, s: when it began, l: last sign of it, n: { itemId: [who added it, shown] } }.
   It begins with a tick, or when location finds you at a shop, and is over at Done or 90 minutes after its last sign. */

export const TRIP_MS = 90 * 60 * 1000;
/* an item added up to a minute before the trip still counts: two phones' clocks differ a little */
const SLACK_MS = 60 * 1000;

export function tripOn(T, code, now){ return !!(T && T.c === code && +T.s && now - (+T.l || 0) < TRIP_MS); }

/* a sign of the trip (a tick, or being at a shop): the running trip goes on, or a new one begins */
export function tripTouch(T, code, now){
  return tripOn(T, code, now) ? Object.assign({}, T, { l:now }) : { c:code, s:now, l:now, n:{} }; }

/* after a change came from the server: the unticked items this phone did not hold before (had: a Set of ids), that someone else
   added since the trip began. An item's `ts` is when it was last changed, stamped by the phone that did it.
   → the trip with them in it, or the same trip when there are none */
export function tripArrivals(T, had, items, me, now, code){
  if(!tripOn(T, code, now) || !had) return T;
  const add = {};
  (items || []).forEach(i => { if(!i || i.checked || had.has(i.id) || T.n[i.id]) return;
    if(!i.by || i.by === me || (+i.ts || 0) < T.s - SLACK_MS) return;
    add[i.id] = [String(i.by), 0]; });
  return Object.keys(add).length ? Object.assign({}, T, { n:Object.assign({}, T.n, add) }) : T; }

/* the ones that were shown (the line stops counting them, the tag stays) */
export function tripSeen(T, ids){ const n = Object.assign({}, T.n);
  (ids || []).forEach(id => { if(n[id]) n[id] = [n[id][0], 1]; }); return Object.assign({}, T, { n }); }

/* the line at the top: how many of `items` (what the page can show) are new and not shown yet, and who added them ("" when
   more than one person did) → { n, by } */
export function tripLine(T, items){ const f = (items || []).filter(i => i && !i.checked && T && T.n[i.id] && !T.n[i.id][1]);
  const who = [...new Set(f.map(i => T.n[i.id][0]))]; return { n:f.length, by: who.length === 1 ? who[0] : "" }; }
