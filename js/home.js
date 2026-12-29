/* One home week (v4.11; O, from the mock-up "Market List all changes": "One home week"): the week and the recipes are one set, whichever list is open. They stay where they
   were, in the plan of one of the lists: the home list. With another list open, state.plan is still the home list's plan (read from its record and written back to it alone)
   and state.planOwn is the open list's own, which stays in its record untouched. Everything that reads or writes state.plan needs to know nothing of this.
   ml_home (this phone): the home list's code. Not picked yet: the list with the most recipes and dinners on this phone. */
let A = null, off = null, sig = "", seen = false;
const KEY = "ml_home", DIRTY = "ml_homedirty";
const ls = (k, v) => { try{ if(v===undefined) return localStorage.getItem(k); if(v===null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){} return null; };
export const emptyPlan = () => ({ days:{}, recipes:[] });
export function listHeld(code){ try{ return JSON.parse(ls("ml_cache_"+code)||"null"); }catch(e){ return null; } }
/* a list's own plan, from what this phone holds of the list */
export const ownPlan = s => (s && (s.planOwn || s.plan)) || emptyPlan();
/* a list as this phone keeps it: the home plan is kept once, with the home list */
export const cacheText = s => JSON.stringify(s && s.planOwn ? Object.assign({}, s, { plan:undefined }) : s);
const weight = p => ((p && p.recipes)||[]).filter(r=>r && !r.hid).length*3 + Object.values((p && p.days)||{}).reduce((n, d)=>n+(d||[]).length, 0);
let guessed = "", guessFor = "";
export function homeCode(){ const L = A.getLists().map(l=>l.code), k = ls(KEY); if(k && L.includes(k)) return k; if(L.length<2) return A.listCode;
  const f = L.join(); if(guessFor!==f || !guessed){ guessFor = f; guessed = L.map(c=>[c, weight(ownPlan(c===A.listCode && A.state ? A.state : listHeld(c)))]).sort((a, b)=>b[1]-a[1])[0]; guessed = guessed[1] ? guessed[0] : L.includes(A.listCode) ? A.listCode : L[0]; if(weight(ownPlan(guessed===A.listCode ? A.state : listHeld(guessed)))) ls(KEY, guessed); }
  return guessed; }
export const atHome = () => homeCode()===A.listCode;
const heldPlan = code => ownPlan(listHeld(code));
/* a list was just read from this phone or from its record, its own plan in `plan`: put the home plan in its place. `was`: the home plan as it is on the screen */
export function homeFit(s, was){ const own = ownPlan(s); if(atHome()){ s.plan = own; delete s.planOwn; sig = ""; return s; } s.planOwn = own; s.plan = was || heldPlan(homeCode()); if(!was) sig = JSON.stringify(s.plan); return s; }
function keep(plan){ const c = homeCode(), h = listHeld(c) || { items:[], buyAgain:[], name:"" }; if(h.planOwn) h.planOwn = plan; else h.plan = plan; ls("ml_cache_"+c, JSON.stringify(h)); }
const send = () => { ls(DIRTY, null); A.putField(A.ref("lists", homeCode()), "plan", A.state.plan).catch(e=>{ console.error(e); if(!/permission/i.test(String(e && (e.code||e.message)))) ls(DIRTY, "1"); A.showToast("Not saved to the shared list yet — your changes are kept on this phone"); }); };
/* after every save: with another list open, a changed plan goes to the home list's record, that field alone */
export function homeSave(){ if(atHome()) return; const now = JSON.stringify(A.state.plan||emptyPlan()); if(now===sig) return; sig = now; keep(A.state.plan); if(seen && A.ref("lists", homeCode())) send(); else ls(DIRTY, "1"); }
export function homeListen(){ if(off){ try{ off(); }catch(e){} off = null; } seen = false; if(atHome()) return; const code = homeCode(), r = A.ref("lists", code); if(!r) return;
  off = A.listen(r, s=>{ if(code!==homeCode() || atHome() || !(s && s.exists && s.exists()) || s.metadata.hasPendingWrites) return; const d = s.data()||{}, p = d.plan||emptyPlan(), first = !seen; seen = true;
      if(first && ls(DIRTY)){ send(); return; }
      const now = JSON.stringify(p); if(now===sig) return; sig = now; A.state.plan = p; keep(p); A.redraw(); }, e=>{ console.error(e); }, { includeMetadataChanges:true }); }
/* another list becomes the home list: its own plan comes on the screen, the other's stays in its record */
export function homeSet(code){ if(code===homeCode() || !A.getLists().some(l=>l.code===code)) return; const s = A.state; if(atHome()) s.planOwn = s.plan; ls(KEY, code); ls(DIRTY, null); s.plan = code===A.listCode ? s.planOwn : heldPlan(code); homeFit(s, code===A.listCode ? null : s.plan); sig = JSON.stringify(s.plan); ls("ml_cache_"+A.listCode, cacheText(s)); homeListen(); }
/* the recipes, dinners and saved weeks still in this phone's other lists: offered once for each list, brought in only with a tap */
export function homeLeft(){ const h = homeCode(), P = A.state.plan||{}, done = new Set(P.from||[]); return A.getLists().filter(l=>l.code!==h && !done.has(l.code) && !/sandbox/i.test(l.name||"")).map(l=>{ const p = l.code===A.listCode ? ownPlan(A.state) : heldPlan(l.code), n = fresh(p, P).length; return { code:l.code, name:l.name, n }; }).filter(x=>x.n); }
const same = (a, b) => a.id===b.id || (a.lib && a.lib===b.lib) || String(a.name||"").trim().toLowerCase()===String(b.name||"").trim().toLowerCase();
const fresh = (p, into) => ((p && p.recipes)||[]).filter(r=>r && !r.hid && !((into && into.recipes)||[]).some(x=>same(x, r)));
/* the home list is leaving this phone: what it held goes with the next one. Call before it is taken off, and run what it gives after */
export function homeLeaving(code){ if(code!==homeCode() || A.getLists().length<2) return ()=>()=>{}; const p = A.state.plan; return ()=>{ ls(KEY, null); ls(DIRTY, null); guessed = ""; homeFit(A.state); homeListen(); const now = homeCode(), before = A.state.plan; if(((p&&p.recipes)||[]).length || Object.keys((p&&p.days)||{}).length) homeBring(code, false, p);
  return ()=>{ if(homeCode()===now){ A.state.plan = before; A.save(); } ls(KEY, code); }; }; }
export function homeBring(code, no, given){ const P = Object.assign(emptyPlan(), A.state.plan), p = given || (code===A.listCode ? ownPlan(A.state) : heldPlan(code)), add = no ? [] : fresh(p, P); P.from = [...(P.from||[]), code];
  if(!no){ P.recipes = P.recipes.concat(add); P.cols = [...new Set([...(P.cols||[]), ...(p.cols||[])])]; P.days = Object.assign({}, P.days); const id = x => { const r = (p.recipes||[]).find(r=>r.id===x.rid), t = r && P.recipes.find(y=>same(y, r)); return t ? Object.assign({}, x, { rid:t.id }) : x; };
    for(const k in p.days||{}) if((p.days[k]||[]).length && !(P.days[k]||[]).length) P.days[k] = p.days[k].map(id);
    add.forEach(r=>{ if(r.ph) A.photoCopy(code, homeCode(), r.ph); }); }
  A.state.plan = P; A.save(); return add.length; }
export function boot(app){ A = app; }
