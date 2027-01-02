/* Market List — Plan & recipes (v3.27): the recipe, week and pick sheets, importing a recipe, and the plan's data helpers. Moved from js/app.js (its lines 29–679) by .claude/tools/lookmove.js, statement for
   statement, in the same order. What it needs from the app comes through A — one object (PLAN_APP) the app hands to
   boot(A) at the very point of start-up where this code used to run. Its getters reach the app's own bindings (A.render,
   A.state, A.t…), so values are read when used. Names the app assigns have a setter here (set_<name>), because an
   imported binding cannot be assigned. */
import { ingWords, nameAt, pickAmt, oneSystem, LOOSE_NAME } from "./amounts.js?v=4.14";
import { stepAmounts } from "./stepamts.js?v=4.14";
let A = null;   // the app's side: set by boot() before anything here runs
/* ==== gathered by .claude/tools/gather.js: 62 functions (moved here unchanged; declarations are hoisted) ==== */
/* v2.01: meal slots on a day — default ON. ml_mealslots is in APP_EXCLUDE_BOOT and APP_EXCLUDE. */
function mealSlotsOn(){ try{ return localStorage.getItem("ml_mealslots")!=="0"; }catch(e){ return true; } }
function setMealSlots(on){ try{ localStorage.setItem("ml_mealslots", on?"1":"0"); }catch(e){} A.render(); }
/* v3.79 (O's ask: "a setting in recipe to say whether we want the quantity in the method or not"): on to start with, on this phone; ml_stepamt is in both exclusion lists too */
function stepAmtOn(){ try{ return localStorage.getItem("ml_stepamt")!=="0"; }catch(e){ return true; } }
function setStepAmt(on){ try{ localStorage.setItem("ml_stepamt", on?"1":"0"); }catch(e){} A.render(); }
/* v4.14 (O: "How many it's for: implement it and then I will see if it works in practice"): how many this home cooks for, 1 to 12, or 0 for as each recipe is written.
   O's worry was a setting that changes amounts and is then forgotten, so: a recipe's own number is never changed; where amounts are for another number the page says so, with
   the recipe's own and a way back; planning writes the number on the meal itself, where the week shows it to everyone; and meals already planned keep theirs when it is changed.
   This phone's own, kept with Your setup: ml_cookfor is in both exclusion lists. Made for you, later, uses this same one. */
const COOK_MAX = 12;
function cookFor(){ try{ const n=+localStorage.getItem("ml_cookfor"); return Number.isInteger(n) && n>0 && n<=COOK_MAX ? n : 0; }catch(e){ return 0; } }
function setCookFor(n){ try{ if(n>0) localStorage.setItem("ml_cookfor", String(Math.min(COOK_MAX, n))); else localStorage.removeItem("ml_cookfor"); }catch(e){} A.render(); }
const addServes = d => d.serves || cookFor() || d.servings || 4;   // a recipe being added: what its Serves shows, and what goes on the day
/* the week's meals whose amounts are for another number than their recipe's, in words */
function planSized(off){ const L=[]; planWeekKeys(off).forEach(k=>planEntries(k).forEach(e=>{ const r=e.kind==="recipe" ? recipeById(e.rid) : null; if(r && (r.ing||[]).length && e.serves && e.serves!==(r.servings||4)) L.push(A.tf("{x} for {n}", { x:A.cap(r.name||""), n:e.serves })); })); return L; }
function playPlan(add){ if(!A.soundOn) return;
  try { A.__ac = A.__ac || new (window.AudioContext||window.webkitAudioContext)(); if(A.__ac.state==="suspended") A.__ac.resume();
    const o=A.__ac.createOscillator(), g=A.__ac.createGain(), t=A.__ac.currentTime; o.type="triangle";
    if(add){ o.frequency.setValueAtTime(587,t); o.frequency.exponentialRampToValueAtTime(988,t+0.11); }   // adding: rising
    else { o.frequency.setValueAtTime(523,t); o.frequency.exponentialRampToValueAtTime(294,t+0.13); }      // buy again: falling
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.16,t+0.006);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.16);
    o.connect(g); g.connect(A.__ac.destination); o.start(); o.stop(t+0.17);
  } catch(e){} }
/* ── v1.82 the Plan tab ─────────────────────────────────────────────────────────────
   A week of days, each holding what you mean to eat. It is per-list and it syncs, because
   a meal plan is a household thing in exactly the way the list is — one additive field on
   the state, read defensively so an older document is simply an empty plan.
   DAY_MS is already declared up in the restock-cadence code — one per file. */
/* v1.97: `saved` is carried explicitly. This function rebuilds state.plan from a fixed shape rather
   than merging, so a field it does not name is destroyed by the next write — saved plans would have
   disappeared the first time a meal was added. Any future field has to be added here too. */
/* v3.53: `sent` is carried the same way — { "<week's Monday>": { "<name>": { q, w } } }, what "Add this week to the list"
   has already put on the list for that week (see planNoteSent). */
function planData(){ const p = (A.state.plan && typeof A.state.plan==="object") ? A.state.plan : null;
  return { days:(p && p.days) || {}, recipes:(p && p.recipes) || [],
           saved:(p && Array.isArray(p.saved)) ? p.saved : [],
           cols:(p && Array.isArray(p.cols)) ? p.cols : [],
           sent:(p && p.sent && typeof p.sent==="object" && !Array.isArray(p.sent)) ? p.sent : {},
           from:(p && Array.isArray(p.from)) ? p.from : [], occ:(p && Array.isArray(p.occ)) ? p.occ : [] }; }   // v4.11: from, the lists asked about in js/home.js; occ, the household's occasions
function writePlan(next){ A.state.plan = { days:next.days||{}, recipes:next.recipes||[],
  saved:Array.isArray(next.saved)?next.saved:[],
  ...(Array.isArray(next.cols) && next.cols.length ? { cols:next.cols } : {}),
  sent:(next.sent && typeof next.sent==="object" && !Array.isArray(next.sent)) ? next.sent : {},
  ...(Array.isArray(next.from) && next.from.length ? { from:next.from } : {}), ...(Array.isArray(next.occ) && next.occ.length ? { occ:next.occ } : {}) }; A.save(); }
function weekStart(off){ const d=new Date(); d.setHours(0,0,0,0);
  d.setDate(d.getDate() - ((d.getDay()+6)%7) + off*7);   // weeks run Monday to Sunday
  return d; }
function weekLabel(off){
  if(off===0) return A.t("This week"); if(off===1) return A.t("Next week"); if(off===-1) return A.t("Last week");
  const s=weekStart(off), e=new Date(s.getTime()+6*A.DAY_MS);
  const f=x=>x.toLocaleDateString(A.dateLoc(),{day:"numeric",month:"short"});
  return f(s)+" – "+f(e); }
function planEntries(k){ return planData().days[k] || []; }
/* v4.07 (O: "Does it app add it twice when something has already been added?", then "Build both"): before the same meal goes on one day a second time, whichever
   way it is planned, moved or copied, the page asks. `m` is the meal: its recipe (rid), the library recipe it comes from (lib) or its name, and `not`, the
   planned meal that is itself being moved. Yes goes on with `go`; no leaves everything as it was, the sheet it was asked from too */
let twice=null;
function planOnce(day, m, go, no){ const low=x=>String(x||"").trim().toLowerCase();
  const hit=planEntries(day).find(e=>{ if(e.id===m.not) return false; const r=e.kind==="recipe" ? recipeById(e.rid) : null;
    return (m.rid && e.rid===m.rid) || (m.lib && r && r.lib===m.lib) || (!!low(m.name) && low((r && r.name) || e.name)===low(m.name)); });
  if(!hit){ go(); return; }
  twice={ nm:A.cap(m.name||hit.name||""), day, slot:hit.slot||"", go, no }; A.keepPart(A.render); }
/* v4.11: where an ingredient goes, asked from its row in Category view (catFixSet, js/app.js) */
let catAsk="";
function catAskHTML(){ if(!catAsk) return ""; const nm=catAsk, now=ingCatId({ name:nm }), low=nm.charAt(0).toLowerCase()+nm.slice(1);
  return `<div class="sheet-bg" id="caBg"><div class="sheet" id="caSheet" role="dialog" aria-modal="true" aria-labelledby="caT" aria-describedby="caD">
    <div class="disp rdtitle" id="caT">${A.esc(A.tf(/s$/i.test(nm.trim()) ? "Where do {x} go?" : "Where does {x} go?", { x:low }))}</div>
    <p class="twsay" id="caD">${A.t("Every recipe and Shop will follow, for everyone on your list.")}</p>
    <div class="cagrid">${A.catList().filter(c=>c.id!=="others").map(c=>`<button data-caset="${A.esc(c.id)}" class="${c.id===now?"on":""}" aria-pressed="${c.id===now}"><span aria-hidden="true" style="color:${c.color||"inherit"}">${A.catIcon(c, 20)}</span>${A.esc(A.catLabel(c))}</button>`).join("")}</div>
    <button class="optaction" id="caNo">${A.t("Cancel")}</button>
  </div></div>`; }
function wireCatAsk(){ const all=(s, f)=>document.querySelectorAll(s).forEach(b=>{ b.onclick=()=>f(b); }), shut=()=>{ catAsk=""; A.keepPart(A.render); };
  all("[data-ingcat]", b=>{ catAsk=b.dataset.ingcat; A.keepPart(A.render); });
  const bg=document.querySelector("#caBg"); if(!bg) return; bg.onclick=e=>{ if(e.target===bg) shut(); }; document.querySelector("#caNo").onclick=shut;
  all("[data-caset]", b=>{ const nm=catAsk; catAsk=""; A.keepPart(()=>A.catFixSet(nm, b.dataset.caset)); }); }
function twiceHTML(){ return catAskHTML()+twiceSheetHTML(); }
function twiceSheetHTML(){ if(!twice) return ""; const d=new Date(twice.day+"T00:00:00").toLocaleDateString(A.dateLoc(), { weekday:"long", day:"numeric", month:"long" }), m=mealSlotsOn() && A.SLOT_LABEL[twice.slot] ? A.t(A.SLOT_LABEL[twice.slot]).toLowerCase() : "";
  return `<div class="sheet-bg" id="twBg"><div class="sheet" id="twSheet" role="alertdialog" aria-modal="true" aria-labelledby="twT" aria-describedby="twD">
    <div class="disp rdtitle" id="twT">${A.t("Plan it twice?")}</div>
    <p class="twsay" id="twD">${A.esc(A.tf(m ? "{x} is already on {d}, for {m}." : "{x} is already on {d}.", { x:twice.nm, d, m }))}</p>
    <button class="newlist" id="twGo">${A.t("Plan it again")}</button>
    <button class="optaction" id="twNo">${A.t("Cancel")}</button>
  </div></div>`; }
function wireTwice(){ wireCatAsk(); const w=twice, $=s=>document.querySelector(s); if(!w || !$("#twSheet")) return;
  const no=()=>{ twice=null; if(w.no) w.no(); else A.keepPart(A.render); };
  $("#twNo").onclick=no; $("#twBg").onclick=e=>{ if(e.target===$("#twBg")) no(); };
  $("#twGo").onclick=()=>{ twice=null; w.go(); }; }
function planAddEntry(k, entry){ const P=planData();
  P.days = Object.assign({}, P.days); P.days[k] = (P.days[k]||[]).concat([entry]); writePlan(P); }
function planRemoveEntry(k, id){ const P=planData();
  P.days = Object.assign({}, P.days);
  P.days[k] = (P.days[k]||[]).filter(e=>e.id!==id);
  if(!P.days[k].length) delete P.days[k];
  writePlan(P); }
function planSaveRecipe(r){ const P=planData(), had=P.recipes.find(x=>x.id===r.id); if(!r.hid && !(had && !had.hid)) A.recSaved(r, true);   // counted among everyone's saves (js/social.js)
  P.recipes = recPut(P.recipes, r); writePlan(P); }
/* v4.11: the order of P.recipes is the order they came to the Library, which Newest and Oldest go by (js/recipes.js). So an edited recipe, and
   one put back, keeps its place; a new one goes last. */
const recPut = (l, r) => l.some(x=>x.id===r.id) ? l.map(x=>x.id===r.id ? r : x) : l.concat([r]);
/* v1.89: a recipe can be thrown away. Days that had it keep their entry — the chip falls back to the
   name stored on the entry, so a deleted recipe leaves the plan readable instead of blank. */
function planDeleteRecipe(id){
  const P=planData(), was=P.recipes.find(r=>r.id===id); if(was) A.recSaved(was, false);
  P.recipes = P.recipes.filter(r=>r.id!==id);
  writePlan(P);
}
function recipeById(id){ return planData().recipes.find(r=>r.id===id) || null; }
/* v3.86 (O: "yours should be replaced by saved"): what Saved shows. A recipe taken out of Saved while a day, a past week or a saved week still
   has it is only marked `hid`: the meal keeps its ingredients and its method. The mark goes when it is saved, edited or planned again. */
function planSaved(){ return planData().recipes.filter(r=>r && !r.hid); }
/* v4.05 (O's pick, "Covers on top": "allowing user to create some collections"). A collection is a name. A recipe carries the names it is in (`cols`), and
   plan.cols holds their order and the ones that are still empty: a phone on an older version, which writes the plan back without plan.cols, loses only an
   empty collection. Two names that differ in capitals or spaces are one. */
const COL_MAX = 30, COLS_MAX = 60, colClean = n => String(n||"").replace(/\s+/g," ").trim().slice(0, COL_MAX), colKey = n => colClean(n).toLowerCase();
export { COL_MAX, colClean };
export function recipeColls(r){ return (r && Array.isArray(r.cols) ? r.cols : []).map(colClean).filter(Boolean); }
export function inColl(r, name){ const k=colKey(name); return recipeColls(r).some(x=>colKey(x)===k); }
export function planColls(){ const P=planData(), seen=new Map(); P.cols.concat(...planSaved().map(recipeColls)).forEach(n=>{ const k=colKey(n); if(k && !seen.has(k)) seen.set(k, colClean(n)); }); return [...seen.values()].slice(0, COLS_MAX); }
const colsOn = (r, list) => { const n=Object.assign({}, r); if(list.length) n.cols=list; else delete n.cols; return n; };
/* the collections of one recipe */
export function planCollsOf(rid, names){ const P=planData(); P.cols=planColls(); P.recipes=P.recipes.map(r=>r.id===rid ? colsOn(r, names.map(colClean).filter(Boolean)) : r); writePlan(P); }
/* a collection made (was ""), renamed, or given the recipes in `ids` (a Set) */
export function planCollPut(was, name, ids){ const P=planData(), k=colKey(was), nm=colClean(name), all=planColls(); if(!nm) return;
  P.cols = k && all.some(x=>colKey(x)===k) ? all.map(x=>colKey(x)===k ? nm : x) : all.concat([nm]);
  P.recipes=P.recipes.map(r=>{ const l=recipeColls(r), i=l.findIndex(x=>colKey(x)===(k||colKey(nm))), on=r.hid ? i>=0 : ids.has(r.id); if(i<0 && !on) return r;
    return colsOn(r, on ? (i<0 ? l.concat([nm]) : l.map((x,j)=>j===i ? nm : x)) : l.filter((x,j)=>j!==i)); }); writePlan(P); }
/* only the collection goes: its recipes stay */
export function planCollDrop(name){ const P=planData(), k=colKey(name); P.cols=planColls().filter(x=>colKey(x)!==k); P.recipes=P.recipes.map(r=>inColl(r, name) ? colsOn(r, recipeColls(r).filter(x=>colKey(x)!==k)) : r); writePlan(P); }
/* v4.11 (O: "I don't think it's clear to the user … if you unsave it, that it's actually gone", then "archive"): one taken out of Your recipes waits in the Archive, with its photo
   and collections, until it is put back or deleted; the days it is on keep it. `hid` holds when it was archived (true: before v4.11, or by a phone still on it, which also
   drops the ones no day uses at its own next removal). The one being looked at first. */
export function planArchived(){ const at=r=>r.hid===true ? 0 : +r.hid||0; return planData().recipes.filter(r=>r && r.hid).sort((a,b)=>at(b)-at(a)); }
function planUnsave(id){ const P=planData(), was=P.recipes.find(r=>r.id===id); if(was) A.recSaved(was, false);
  P.recipes=P.recipes.map(r=>r.id===id ? Object.assign({}, r, { hid:Date.now() }) : r); writePlan(P); }
/* v3.88: the day a recipe was last cooked, told by Finish in Cook view; "" takes it back */
function planCooked(id, k){ const r=recipeById(id); if(!r) return; const n=Object.assign({}, r); if(k) n.cooked=k; else delete n.cooked; planSaveRecipe(n); }
function planResave(id){ const r=recipeById(id); if(!r || !r.hid) return; const n=Object.assign({}, r); delete n.hid; planSaveRecipe(n); }
function planEntryId(){ return "pe" + Date.now().toString(36) + (A._peSeq++).toString(36); }
/* v1.97: a saved week is stored BY WEEKDAY (0 = Monday … 6 = Sunday) so it can be applied to any
   other week. Entries keep only what a plan needs and never the old id — applying mints fresh ones. */
function planWeekKeys(off){ const s=weekStart(off); const out=[];
  for(let i=0;i<7;i++) out.push(A.dayKey(new Date(s.getTime()+i*A.DAY_MS)));
  return out; }
function planWeekCount(off){ const P=planData();
  return planWeekKeys(off).reduce((n,k)=>n+((P.days[k]||[]).length),0); }
function planSavedStrip(e){ return { kind:e.kind||"food", name:e.name||"", emoji:e.emoji||"",
  cat:e.cat||"", rid:e.rid||"", slot:e.slot||"", serves:+e.serves||0 }; }   // v2.01: slot/serves survive a saved week
function planSaveWeek(off, name){
  const P=planData(), ks=planWeekKeys(off), days={};
  ks.forEach((k,i)=>{ const es=(P.days[k]||[]).map(planSavedStrip); if(es.length) days[String(i)]=es; });
  const pl={ id:"pl"+Date.now().toString(36), name:String(name||"").trim().slice(0,40), days };
  P.saved = P.saved.concat([pl]).slice(-20);
  writePlan(P);
}
function planDeleteSaved(id){ const P=planData(); P.saved=P.saved.filter(x=>x.id!==id); writePlan(P); }
function planClearWeek(off){ const P=planData(); P.days=Object.assign({},P.days);
  planWeekKeys(off).forEach(k=>{ delete P.days[k]; }); writePlan(P); }
/* v3.71 (O's ask, "reuse a past week"): a saved week, or any week with meals, put on another one, weekday for weekday, with fresh ids and
   the same strip as a saved one. Days that already have something keep it, and a day that has passed gets nothing (v4.11). Returns how many
   meals it put down; `count` only counts them. */
function planPutWeek(get, off, count){ const P=planData(), today=A.dayKey(new Date()); P.days=Object.assign({},P.days); let n=0;
  planWeekKeys(off).forEach((k,i)=>{ const es=get(i)||[]; if(!es.length || k<today || (P.days[k]||[]).length) return;
    n+=es.length; if(!count) P.days[k]=es.map(e=>Object.assign({id:planEntryId()}, planSavedStrip(e))); });
  if(n && !count) writePlan(P); return n; }
function planApplySaved(id, off){ const pl=planData().saved.find(x=>x.id===id); return pl ? planPutWeek(i=>pl.days && pl.days[String(i)], off) : 0; }
function planCopyWeek(fromOff, toOff, count){ const D=planData().days, from=planWeekKeys(fromOff); return planPutWeek(i=>D[from[i]], toOff, count); }
/* the weeks there are to reuse: the saved ones, newest first, then the last eight weeks that have meals (and this week, from a later one) */
const REUSE_BACK=8;
function planReuseList(off){ const P=planData(), names=es=>es.map(e=>{ const r=e.kind==="recipe" ? recipeById(e.rid) : null; return A.cap((r && r.name) || e.name || ""); }).filter(Boolean);
  const saved=(P.saved||[]).slice().reverse().map(pl=>({ id:pl.id, name:pl.name||A.t("Plan"), meals:names([0,1,2,3,4,5,6].reduce((a,i)=>a.concat((pl.days && pl.days[String(i)])||[]),[])) }));
  const past=[]; for(let w=Math.max(0, off-1); w>=-REUSE_BACK; w--){ if(w===off) continue; const m=names(planWeekKeys(w).reduce((a,k)=>a.concat(P.days[k]||[]),[])); if(m.length) past.push({ off:w, name:weekLabel(w), meals:m }); }
  return { saved:saved.filter(x=>x.meals.length), past }; }
function planReuseHas(off){ const l=planReuseList(off); return !!(l.saved.length || l.past.length); }
/* v3.54: move or copy a meal to another day. A move keeps the entry as it is (its id too); a copy is a fresh entry. */
function planMoveEntry(fromK, id, toK, copy){
  const P=planData(), e=(P.days[fromK]||[]).find(x=>x.id===id); if(!e || (!copy && fromK===toK)) return false;
  P.days=Object.assign({},P.days);
  if(!copy){ P.days[fromK]=(P.days[fromK]||[]).filter(x=>x.id!==id); if(!P.days[fromK].length) delete P.days[fromK]; }
  P.days[toK]=(P.days[toK]||[]).concat([copy ? Object.assign({}, e, {id:planEntryId()}) : e]);
  writePlan(P); return true;
}
/* v3.54: the seven days of the week a day belongs to (Monday first). */
const planWeekOf = k => weekKeysOf(k)[0];   // the week a day belongs to, as plan.sent names it
function weekKeysOf(k){ const d=new Date(k+"T00:00:00"); d.setDate(d.getDate()-((d.getDay()+6)%7));
  const out=[]; for(let i=0;i<7;i++) out.push(A.dayKey(new Date(d.getTime()+i*A.DAY_MS))); return out; }
/* v3.54: the recipes planned most often (2 times or more, across every week kept), most used first — one-tap chips on a
   day's add sheet. */
/* v3.54: a one-tap chip plans the recipe as it is: dinner when meal slots are on, the recipe's own servings. */
/* v3.71: `o` carries the meal and the servings picked on the recipe's page or on Plan on a day; without it, dinner as written */
function planAddRecipeTo(k, rid, o){ const r=recipeById(rid); if(!r) return false; planResave(rid);   // v3.86: planned is saved
  planAddEntry(k, { id:planEntryId(), kind:"recipe", name:r.name||"", emoji:"", rid, slot: mealSlotsOn() ? ((o && o.slot) || "dinner") : "", serves:(o && +o.serves) || cookFor() }); return true; }
/* v3.67: Fill my week plans its dinners in one write — each { day, rid } or { day, recipe } (a library recipe becoming yours) —
   so one Undo takes them all back, the new recipes too. */
function planFillDays(picks){ const P=planData(); P.days=Object.assign({},P.days); P.recipes=P.recipes.slice();
  for(const x of picks){ if(x.recipe) P.recipes.push(x.recipe); let r = x.recipe || P.recipes.find(y=>y.id===x.rid); if(!r) continue;
    if(r.hid){ const n=Object.assign({}, r); delete n.hid; P.recipes=P.recipes.map(y=>y===r ? n : y); r=n; }   // v3.86: planned is saved
    P.days[x.day]=(P.days[x.day]||[]).concat([{ id:planEntryId(), kind:"recipe", name:r.name||"", emoji:"", rid:r.id, slot: mealSlotsOn()?"dinner":"", serves:cookFor() }]); }
  writePlan(P); }
/* v3.67: whether a saved recipe can be cooked in 30 minutes, once the household has said so ("y" or "n") */
function planSetQuick(rid, v){ const P=planData(); P.recipes=P.recipes.map(r=>r.id===rid ? Object.assign({}, r, { quick:v }) : r); writePlan(P); }
function slotPicker(attr, cur){
  return `<div class="slotseg" role="group" aria-label="${A.t("Meal")}">${A.MEAL_SLOTS.map(([k,l])=>`<button data-${attr}="${k}" class="${cur===k?'on':''}" aria-pressed="${cur===k?'true':'false'}">${A.t(l)}</button>`).join("")}</div>`;
}
/* v2.05: a course for recipes saved before there were courses, and the starting choice for a new one —
   read from the name, first match wins, "main" when nothing matches. Only a starting point: the form
   shows it selected and one tap changes it. */
/* v3.98 (O: "Importing from French recipe book so would like to be able to tag it as French; add relevant tag if needed"): the library's eleven cuisines
   and six more. A recipe keeps its own in `cuisine` ("" is none, chosen); one from the library has the library's until it is given another. The reader suggests
   one from this list (api/recipe.js has the same). */
export const CUISINES = ["American","Australian","British","Chinese","French","Greek","Indian","Italian","Japanese","Korean","Mexican","Middle Eastern","Moroccan","Spanish","Thai","Turkish","Vietnamese"];
export function recipeCuisine(r, L){ return r && typeof r.cuisine==="string" ? (CUISINES.includes(r.cuisine) ? r.cuisine : "") : (L && L.cuisine) || ""; }
export function cuisinePicker(cur){ return `<label class="servrow rpserv rpcuis"><span class="servlbl">${A.t("Cuisine")}</span><span class="rpsel"><select id="paCuisine">${[["", A.t("None")]].concat(CUISINES.map(c=>[c, A.t(c)]).sort((a,b)=>a[1].localeCompare(b[1]))).map(([v,l])=>`<option value="${v}"${v===cur?" selected":""}>${A.esc(l)}</option>`).join("")}</select><i aria-hidden="true">▾</i></span></label>`; }
function guessCourse(name){ const n=String(name||"").toLowerCase();
  if(/(^|[^\w-])(drinks?|smoothie|juice|cocktail|mocktail|spritz|lemonade|tea|coffee|latte|milkshake|shake|punch|sangria|margarita|mojito|soda)(?=$|[^\w-])/.test(n)) return "drinks";   // a whole word: "Tea-smoked duck" is not a drink
  if(/(cake|cheesecake|dessert|pudding|ice cream|tart\b|brownie|cookie|biscuit|mousse|crumble|pavlova|tiramisu|custard|sorbet|panna cotta|donut|doughnut|muffin|crepe|pancake)/.test(n)) return "dessert";
  if(/\b(salad|soup|starter|entree|entrée|dip|bruschetta|spring rolls?|dumplings?|gyoza|satay|tapas|antipasto|canap)/.test(n)) return "entree";
  return "main"; }
function recipeCourse(r){ return (r && A.COURSES.some(c=>c[0]===r.course)) ? r.course : guessCourse(r && r.name); }
function coursePicker(attr, cur){
  return `<div class="slotseg" role="group" aria-label="${A.t("Course")}">${A.COURSES.map(([k,l])=>`<button data-${attr}="${k}" class="${cur===k?'on':''}" aria-pressed="${cur===k?'true':'false'}">${A.t(l)}</button>`).join("")}</div>`;
}
/* v2.07: the recipe sheet lists ingredients as written ("recipe") or grouped by category ("cat"). A
   preference, not a look, so ml_ingsort is in BOTH APP_EXCLUDE_BOOT and APP_EXCLUDE. */
function ingSort(){ try{ return localStorage.getItem("ml_ingsort")==="cat" ? "cat" : "recipe"; }catch(e){ return "recipe"; } }
function setIngSort(v){ try{ localStorage.setItem("ml_ingsort", v==="cat"?"cat":"recipe"); }catch(e){} }
/* An ingredient's category: its own, else what the app already knows about the name, else what the name itself says (newCat). The recipe's
   page, Add to list and the week's Add to list all ask here: the page had its own shorter version without the last step, and showed
   "Beef chuck" and "Garlic cloves" under Others while Add to list had them under Meat and Vegetables. */
function ingCatId(x){ const n=planIngNorm(x), fixed=A.catFixOf(n.name); if(fixed) return fixed; const allowed=A.catList().map(c=>c.id), known=allowed.includes(n.cat) ? null : A.knownEntry(n.name);
  const ai=allowed.includes(n.cat) ? n.cat : ((known && known.cat) || "others"), mapped=A.newCat(ai, n.name);
  return allowed.includes(mapped) ? mapped : (allowed.includes(ai) ? ai : "others"); }
function planUpdateEntry(k, id, patch){ const P=planData(); P.days=Object.assign({},P.days);
  P.days[k]=(P.days[k]||[]).map(x=>x.id===id?Object.assign({},x,patch):x); writePlan(P); }
function planIngNorm(x){
  if(typeof x==="string") return {name:x, cat:"", qty:1, weight:""};
  const q = Math.max(1, Math.min(99, parseInt((x&&x.qty)||1, 10)||1));
  const n = { name:(x&&x.name)||"", cat:(x&&x.cat)||"",
           qty:q, weight:pickAmt(String((x&&x.weight)||"").slice(0,40), A.unitsMode()).slice(0,24) };   // v3.98: "750 g (1 lb 10 oz)" is one amount, also in a recipe saved before
  const said = String((x&&x.said)||"").trim().slice(0,240); if(said) n.said = said;   // v3.66: the recipe's own words for it, when it was read in
  return n;
}
/* v3.66: a recipe lists its water; nobody shops for it, so it never goes to the list or counts as missing from it. */
function planIsWater(name){ return /^((hot|cold|warm|lukewarm|boiling|boiled|iced?|tap|filtered|room temperature)\s+)*(water|eau( (chaude|froide|tiède|bouillante))?)$/i.test(String(name||"").trim()); }
/* v3.79 (O: "it should be in the text in the ingredient itself", and "The original said" under each row "is superfluous"): a row names its
   ingredient in the recipe's own words, choices, kind and state included, and the amount stays beside it. The short name is kept for the
   shopping list. It is worked out from what a recipe already holds, so one read in before v3.79 is as clear without being read again.
   A row the reader gave no words finds them on the line of another ("flaky salt and toppings of your choice"). */
function planWords(x, all){ const n=planIngNorm(x), L=(all||[]).map(planIngNorm), others=L.map(o=>o.name).filter(o=>o && o!==n.name);
  if(n.said) return ingWords(n.said, n.name, planIngAmt(n), others);
  const o=LOOSE_NAME.test(n.name) && L.find(o=>o.said && o.name!==n.name && nameAt(o.said, n.name));
  if(o) return ingWords(o.said, n.name, "", others);
  return { main:n.name, more:"" }; }
/* what "toppings" needs to be bought: the choices, as the item's note. Any other name says it by itself, and gets none. */
function planIngNote(x, all){ if(!LOOSE_NAME.test(planIngNorm(x).name)) return ""; const w=planWords(x, all); return w.more.replace(/^[\s,:;–-]+/,"").replace(/^\((.*)\)$/,"$1").slice(0,140); }
function planIngRow(x, i, all, sort, was){ const w=planWords(x, all), n=planIngNorm(x), cid=ingCatId(x), c=A.CAT(cid)||{}, em=A.itemIcon(n.name, cid), amt=A.showAmt(planIngAmt(x));
  return `<li class="pping">${sort?`<button class="ppingcat" data-ingcat="${A.esc(n.name)}" aria-label="${A.esc(A.tf("{x}, change its category", { x:A.cap(w.main) }))}"></button>`:""}<span class="ppingico" aria-hidden="true" style="color:${c.color||"inherit"}">${em||""}</span><span class="ppingname">${A.esc(A.cap(w.main))}${w.more?`<span class="ppingmore">${/^[,:;]/.test(w.more)?"":" "}${A.esc(w.more)}</span>`:""}</span>${sort && cid==="others"?`<span class="ppingtag" aria-hidden="true">${A.tf("Sort {x}", { x:"" }).trim()}</span>`:""}${was && was!==amt ? `<s class="ppingwas" aria-hidden="true">${A.esc(was)}</s>` : ""}${amt?`<span class="ppingamt">${A.esc(amt)}</span>`:""}${i===undefined?"":`<button class="ppingx" data-pingrm="${i}" aria-label="${A.esc(A.tf("Remove {x}", { x:n.name }))}">×</button>`}</li>`; }
/* v3.70: the same row while its recipe is being edited: the name and the amount are typed where they stand. The amount shows as
   it does on the page, and is only kept in those words when it is changed. */
function planIngEditRow(x, i){ const n=planIngNorm(x), cid=ingCatId(x), c=A.CAT(cid)||{}, em=A.itemIcon(n.name, cid);
  return `<li class="pping"><span class="ppingico" aria-hidden="true" style="color:${c.color||"inherit"}">${em||""}</span><input class="rpin" data-pining="${i}" value="${A.esc(A.cap(n.name))}" aria-label="${A.tf("Ingredient {n}", { n:i+1 })}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" /><input class="rpin amt" data-pinamt="${i}" value="${A.esc(A.showAmt(planIngAmt(x)))}" placeholder="${A.t("Amount")}" aria-label="${A.esc(A.tf("Amount of {x}", { x:n.name }))}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" /><button class="ppingx" data-pingrm="${i}" aria-label="${A.esc(A.tf("Remove {x}", { x:n.name }))}">×</button></li>`; }
/* what was typed as an amount: "3" or "3×" is a count, anything else is kept as written, nothing is no amount */
function planAmtTyped(v){ v=String(v||"").trim(); const m=/^(\d{1,2})\s*[x×]?$/i.exec(v); return m ? { qty:Math.max(1, +m[1]), weight:"" } : { qty:1, weight:v.slice(0,24) }; }
/* v3.66: a recipe's facts — its time, how many it serves, and vegan or vegetarian when the reader found every ingredient fits */
function planMins(m){ m=Math.round(+m||0); if(m<60) return A.tf("{n} min", { n:m }); const h=Math.floor(m/60), r=m%60; return r ? A.tf("{h} h {n} min", { h, n:r }) : A.tf("{h} h", { h }); }
const DIET_LABEL = { vegan:"Vegan", vegetarian:"Vegetarian" };
function planDiet(d){ return (Array.isArray(d)?d:[]).filter((k,i,a)=>DIET_LABEL[k] && a.indexOf(k)===i); }
/* v3.66: the times in a step. One of 10 seconds to 4 hours is a button that counts down; a longer one is only marked, because
   a web app cannot ring once the phone has put it to sleep. A range ("10–15 min") counts its first number. A timer keeps its END,
   so a phone that slept shows the right time, or Done, as soon as the app is back. */
const NUM = "(?:\\d+\\s\\d\\/\\d|\\d\\/\\d|\\d*[½¼¾]|\\d+(?:[.,]\\d+)?)";   // v3.68: 1.5, 1 3/4, 3/4, 1½
const TIME_RE = new RegExp("(" + NUM + ")(?:\\s?(?:-|–|to|à)\\s?" + NUM + ")?\\s?(hours?|hrs?|heures?|h|minutes?|mins?|secondes?|seconds?|secs?)(?![\\p{L}\\p{N}])", "giu");
function timeNum(x){ const f={ "½":.5, "¼":.25, "¾":.75 }[x.slice(-1)]; if(f) return (parseInt(x,10)||0)+f;
  const m=/^(?:(\d+)\s)?(\d)\/(\d)$/.exec(x); return m ? (+m[1]||0) + m[2]/m[3] : parseFloat(x.replace(",",".")); }
const _timers = new Map(); let _timerTick = 0;
function timerClock(ms){ const s=Math.max(0, Math.ceil(ms/1000)), h=Math.floor(s/3600), m=Math.floor(s/60)%60, x=String(s%60).padStart(2,"0"); return h ? h+":"+String(m).padStart(2,"0")+":"+x : m+":"+x; }
function timerText(key, label){ const T=_timers.get(key); return !T ? "\u25B6\uFE0E "+label : T.done ? "✓ "+A.t("Done") : "■ "+timerClock(T.end-Date.now()); }
/* v3.79 (O's ask): the method with each ingredient's amount in the sentence, for the servings shown. The saved steps are not changed, and a
   timer still goes by its place in them. */
function stepMarks(steps, ing, f){ return stepAmounts(steps, stepAmtOn() ? (ing||[]).map(x=>planIngScaled(x, f)).map(n=>({ name:n.name, amt: n.weight ? A.showAmt(n.weight) : n.qty>1 ? String(n.qty) : "" })) : []); }
/* v3.98: a method as it is shown: a temperature or a size printed in two systems is shown in the one chosen under Convert amounts. The saved words stay. */
export function stepsShown(steps){ const m=A.unitsMode(); return (Array.isArray(steps) ? steps : []).map(x=>oneSystem(x, m)); }
function planStepsHTML(steps, ing, f){ const marks=stepMarks(steps, ing, f);
  return `<ol class="ppsteps pasteps" role="list">${steps.map((x,i)=>`<li>${planStepHTML(x, marks[i])}</li>`).join("")}</ol>`; }
/* the times in a step: { secs, index, end, label, key, rings } — rings: short enough for a timer */
function stepTimes(src){ const ms=[];
  for(const m of src.matchAll(TIME_RE)){ const u=m[2][0].toLowerCase(), secs=Math.round(timeNum(m[1])*(u==="h" ? 3600 : u==="m" ? 60 : 1)), end=m.index+m[0].length, p=ms[ms.length-1];
    if(p && p.u==="h" && u==="m" && /^\s*(,|and|et)?\s*$/i.test(src.slice(p.end, m.index))){ p.secs+=secs; p.end=end; p.u="m"; }   // "1 h 30 min" is one time
    else ms.push({ u, secs, index:m.index, end }); }
  return ms.map(({ secs, index, end })=>({ secs, index, end, label:src.slice(index, end), key:index+"|"+src.slice(0,80), rings:secs>=10 && secs<=4*3600 })); }
function timerBtn(x, cls){ const T=_timers.get(x.key);
  return `<button type="button" class="ptimer${cls||""}${T?(T.done?" done":" on"):""}" data-ptimer="${x.secs}" data-ptkey="${A.esc(x.key)}" data-ptlabel="${A.esc(x.label)}" aria-label="${A.esc(A.tf(T ? "Stop the {x} timer" : "Start a {x} timer", { x:x.label }))}">${A.esc(timerText(x.key, x.label))}</button>`; }
/* v3.88: Cook view shows one step large, so its timers are buttons of their own under the words: the step's words with each time in bold, its timers, and its plain text */
function planCookStep(steps, i, ing, f){ const src=String(steps[i]||""), ts=stepTimes(src).filter(x=>x.rings);
  return { html:planStepHTML(src, stepMarks(steps, ing, f)[i], true), timers:ts.map(x=>timerBtn(x, " cktimer")).join(""), text:src }; }
/* the timers of a recipe still counting, with the step each is in */
function planTimersIn(steps){ const L=[]; (steps||[]).forEach((s, i)=>stepTimes(String(s||"")).forEach(x=>{ const T=_timers.get(x.key); if(T && !T.done) L.push({ i, key:x.key, label:x.label, clock:timerClock(T.end-Date.now()) }); })); return L; }
function planStepHTML(step, marks, plain){ const src=String(step||""); let out="", at=0;
  const words=(a, b)=>{ let h="", p=a; for(const m of marks||[]) if(m.at>=a && m.at<b || (m.at===b && b===src.length)){ const b_=`<b class="ppamt">${A.esc(m.total ? A.tf("{x} in total", { x:m.amt }) : m.amt)}</b>`;
      h+=A.esc(src.slice(p, m.at))+(m.total ? " "+b_ : b_+" "); p=m.at; } return h+A.esc(src.slice(p, b)); };
  for(const x of stepTimes(src)){ out+=words(at, x.index); at=x.end; out+= x.rings && !plain ? timerBtn(x) : `<b class="ptime">${A.esc(x.label)}</b>`; }
  return out+words(at, src.length); }
function timerDraw(){ document.querySelectorAll("[data-ptclk]").forEach(e=>{ const T=_timers.get(e.dataset.ptclk); e.parentNode.hidden=!T || !!T.done; if(T && !T.done) e.textContent=timerClock(T.end-Date.now()); });   // v3.88: another step's timer, in Cook view
  document.querySelectorAll("[data-ptkey]").forEach(b=>{ const k=b.dataset.ptkey, T=_timers.get(k), l=b.dataset.ptlabel, tx=timerText(k, l);
  if(b.textContent!==tx) b.textContent=tx; b.classList.toggle("on", !!T && !T.done); b.classList.toggle("done", !!T && !!T.done);
  b.setAttribute("aria-label", A.tf(T ? "Stop the {x} timer" : "Start a {x} timer", { x:l })); }); }
/* v3.78 (O's ask): a timer ticks for its last seconds, and when it ends the kitchen alarm rings until it is tapped, on the bar that says which step is done or on the timer
   itself, on whatever page the app is. It can only ring with the app open on the screen: one that ended while the phone was locked or in
   another app rings when the app is back (v3.81; it only said Done), unless that is more than ten minutes later. */
const RING_LATE = 10*60000;
function timerCounting(){ for(const T of _timers.values()) if(!T.done) return true; return false; }
export function planTimersAwake(){ return timerCounting() || A.alarm.alarmOn(); }                       // the screen stays on
export function planTimersHeld(){ for(const T of _timers.values()) if(!T.seen) return true; return false; }   // counting, or done and not yet tapped: the app does not restart itself
function timerSettle(){ if(!planTimersAwake()) A.alarm.alarmRest(); A.syncWakeLock(); }
function timerBar(){ let el=document.getElementById("timerBar"); const L=[..._timers].filter(([,T])=>T.done && !T.seen);
  if(!L.length){ if(el) el.remove(); return; }
  if(!el){ el=document.createElement("div"); el.id="timerBar"; el.setAttribute("role","alert"); document.body.appendChild(el); }   // outside the app's own drawing, so no redraw takes it away
  el.innerHTML=`<button type="button" class="tbar"><span class="tbwords">${L.map(([k,T])=>`<b>${A.esc(A.tf("Timer done: {x}", { x:T.label }))}</b><small>${A.esc(k.slice(k.indexOf("|")+1))}</small>`).join("")}</span><span class="tbstop">${A.t(A.alarm.alarmOn() ? "Stop" : "OK")}</span></button>`;
  el.firstChild.onclick=()=>{ for(const T of _timers.values()) if(T.done) T.seen=true; A.alarm.alarmStop(); timerBar(); timerDraw(); timerSettle(); }; }
function timerLoop(){ const now=Date.now(); let live=0, ended=false;
  for(const T of _timers.values()){ if(T.done) continue; const left=T.end-now; if(left<=0){ T.done=ended=true; T.rung=left>-RING_LATE; } else live++;
    if(left<=A.alarm.TICKS*1000+600 && left>-RING_LATE && !A.alarm.alarmOn()) A.alarm.alarmStart(Math.max(0, left/1000), ()=>A.vibrate(400)); }
  if(ended){ timerBar(); timerSettle(); }
  timerDraw(); if(!live && _timerTick){ clearInterval(_timerTick); _timerTick=0; } }
function timerTap(b){ const k=b.dataset.ptkey;
  if(_timers.has(k)){ _timers.delete(k); if(![..._timers.values()].some(T=>T.rung && !T.seen)) A.alarm.alarmStop(); }   // ticking for another timer: the next look starts it again
  else { _timers.set(k, { end:Date.now()+(+b.dataset.ptimer)*1000, label:b.dataset.ptlabel, done:false }); if(!_timerTick) _timerTick=setInterval(timerLoop, 500); }
  timerBar(); timerDraw(); timerSettle(); }
/* v3.81: Settings › Planning › Recipe timer › Test: a real timer of five seconds, and under it what the phone answered, because a phone's
   own reasons for silence cannot be seen from here */
const TEST = "test|"; let _testSaid = "";
export function planTimerTest(){ const k=[..._timers.keys()].find(x=>x.startsWith(TEST)); if(k){ _timers.delete(k); A.alarm.alarmStop(); _testSaid=""; }
  else { _timers.set(TEST+A.t("The test from Settings"), { end:Date.now()+5000, label:A.t("5 seconds"), done:false }); _testSaid=A.t("It ticks, then rings in 5 seconds."); if(!_timerTick) _timerTick=setInterval(timerLoop, 500);
    setTimeout(timerSaid, 7000); }
  timerBar(); timerSettle(); timerSaid(); }
function timerSaid(){ if(A.alarm.alarmOn()){ const s=A.alarm.alarmSays();
    _testSaid = (s.playing ? A.t("The phone says it is playing. If you can't hear it, press the volume-up button while it rings.") : A.t("The phone did not play it.")) + ` (${[s.way||"none", s.err].filter(Boolean).join(", ")})`; }
  const e=document.getElementById("tmrSay"); if(e) e.textContent=_testSaid; }
export function planTimerSaid(){ return _testSaid; }
function planIngAmt(x){ const n=planIngNorm(x); return n.weight || (n.qty>1 ? n.qty+"\u00d7" : ""); }
/* v1.94: "2 lb beef" is how a person writes an ingredient, so read the amount off the front of it
   rather than making them type the name and then hunt for a picker. A leading count with no unit is
   a count ("3 onions"); a leading number WITH a unit is a weight ("2 lb beef"). Anything it cannot
   read stays in the name, which is the safe direction — a wrong name is visible, a wrong amount is
   not. */
function planIngFromText(t){
  const s=String(t||"").trim(); if(!s) return null;
  const m=s.match(/^(\d+(?:[.,]\d+)?(?:\s+\d+\/\d+)?|\d+\/\d+)\s*([a-zA-Z]{1,12}\.?)?\s+(.+)$/);
  if(m){
    const num=m[1], unit=(m[2]||"").replace(/\.$/,""), rest=m[3].trim();
    if(unit && A.UNIT_TABLE[unit.toLowerCase()]) return { name:rest, cat:"", qty:1, weight:(num+" "+unit).trim() };
    if(!unit){ const n=parseInt(num,10);
      if(n>=1 && n<=99 && String(n)===num) return { name:rest, cat:"", qty:n, weight:"" }; }
  }
  return { name:s, cat:"", qty:1, weight:"" };
}
/* v4.11 (O, from the mock-up): Copy a week, in the round +, in place of Reuse a week: the last weeks that have meals and the saved ones. Days already planned stay as they are,
   so there is nothing to choose first. The menu that held Save, Clear, Saved recipes, Add to list and Edit this page is gone: Save week and Clear week are under the days
   (app.js), and this file only asks for a saved week's name. Clear, Copy and Delete act at once and offer Undo. */
function planReuseSheet(){ const off=A.planWeek, L=planReuseList(off);
  const row=(x, attr, del)=>`<div class="rurow"><button class="rugo" ${attr}><b>${A.esc(x.name)}</b><small>${x.meals.length===1 ? A.t("1 meal") : A.tf("{n} meals", { n:x.meals.length })} · ${A.esc(x.meals.join(", "))}</small></button>${del||""}</div>`;
  return `<div class="sheet-bg" id="pwBg"><div class="sheet" id="ruSheet" role="dialog" aria-modal="true" aria-label="${A.t("Copy a week")}">
    <div class="disp" style="font-weight:800;font-size:18px;margin-bottom:2px">${A.t("Copy a week")}</div>
    <p class="ppsub">${A.tf("Into {x}. Days you’ve already planned stay as they are.", { x:A.esc(off===0 || off===1 ? weekLabel(off).toLowerCase() : weekLabel(off)) })}</p>
    ${L.past.length ? `<p class="palabel">${A.t("Your weeks")}</p>${L.past.map(x=>row(x, `data-pwcopy="${x.off}"`)).join("")}` : ""}
    ${L.saved.length ? `<p class="palabel">${A.t("Saved weeks")}</p>${L.saved.map(x=>row(x, `data-pwapply="${A.esc(x.id)}"`, `<button class="precdel" data-pwdel="${A.esc(x.id)}" aria-label="${A.tf("Delete {x}", { x:A.esc(x.name) })}">×</button>`)).join("")}` : `<p class="hint" style="text-align:left">${A.t("To keep a week for later, plan it, then press + and Save week.")}</p>`}
    <button class="optaction" id="ruCancel">${A.t("Cancel")}</button>
  </div></div>`; }
function weekDates(off){ const s=weekStart(off), e=new Date(s.getTime()+6*A.DAY_MS), f=d=>d.toLocaleDateString(A.dateLoc(),{day:"numeric",month:"short"}).replace(/\.$/,""); return A.tf("{a} to {b}", { a:f(s), b:f(e) }); }
function planWeekSheet(){ if(A.planWeekOpen==="reuse") return planReuseSheet();
  return `<div class="sheet-bg kbpin" id="pwBg"><div class="sheet" id="pwSheet" role="dialog" aria-modal="true" aria-label="${A.t("Save week")}">
    <div class="disp" style="font-weight:800;font-size:18px;margin-bottom:8px">${A.t("Save week")}</div>
    <div class="pingrow" style="margin-bottom:12px"><input id="pwName" class="rpin box" value="${A.esc(weekDates(A.planWeek))}" maxlength="40" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="${A.t("Name this week")}" /><button class="pimpgo" id="pwNameGo">${A.t("Save")}</button></div>
    <button class="optaction" id="ruCancel">${A.t("Cancel")}</button>
  </div></div>`;
}
/* v1.84: what you type is matched against the app's own items — the same addMatches() the add sheet
   and the category suggestions use, so a plan entry is a real item with a category and an icon rather
   than loose text. Nothing is shown until you type, which is the rule the add sheet already follows. */
function planDynHTML(){
  if(!A.planAdd) return "";
  const isR = A.planAdd.kind==="recipe";
  const q = String(isR ? (A.planAdd.q||"") : (A.planAdd.name||"")).trim().toLowerCase();
  const ms = q ? A.addMatches(q).slice(0,12) : [];
  const sug = ms.length ? `<div class="catsug">${ms.map(m=>{ const c=A.CAT(m.cat)||{color:"var(--line)"};
      const em=A.itemIcon(m.name,m.cat);
      return `<button class="catsugchip" data-psug="${A.esc(m.name)}|${A.esc(m.cat)}" style="border-color:${c.color}">${em?`<span class="pcem" aria-hidden="true" style="color:${c.color}">${em}</span> `:""}${A.esc(A.cap(m.name))}</button>`;
    }).join("")}</div>` : "";
  if(A.planAdd.edit) return `<ul class="ppings rpedit">${A.planAdd.ing.map(planIngEditRow).join("")}</ul>${sug}`;
  if(isR && A.planAdd.read) return `<ul class="ppings">${A.planAdd.ing.map((x,i)=>planIngRow(x, i, A.planAdd.ing)).join("")}</ul>${sug}`;   // v3.66
  const chips = (isR && A.planAdd.ing.length)
    ? `<div class="pdchips" style="margin-top:10px">${A.planAdd.ing.map((x,i)=>{ const n=planIngNorm(x);
        const em=A.itemIcon(n.name,n.cat); const amt=A.showAmt(planIngAmt(x));
        return `<button class="pchip" data-pingrm="${i}">${em?`<span class="pcem" aria-hidden="true">${em}</span>`:""}${amt?`<span class="pcamt">${A.esc(amt)}</span>`:""}<span class="pcname">${A.esc(A.cap(n.name))}</span><span class="pcx" aria-hidden="true">×</span></button>`;
      }).join("")}</div>` : "";
  return sug + chips;
}
function refreshPlanDyn(){ const d=document.querySelector("#paDyn"); if(!d || !A.planAdd) return;
  d.innerHTML = planDynHTML(); wirePlanDyn();
  const h=document.querySelector("#paIngHd"); if(h) h.textContent = A.t("Ingredients")+" · "+A.planAdd.ing.length;   // v3.66: the count follows
  const n=document.querySelector(A.planAdd.edit ? "#lbIng b" : "#paTabIng b"); if(n) n.textContent = A.planAdd.ing.length; }   // v3.70: and on the recipe's page
/* Wired separately because #paDyn is rebuilt on its own as you type — a full render would take the
   focused field with it (v1.45). */
function wirePlanDyn(){
  document.querySelectorAll("[data-psug]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault();
    b.onclick=()=>{ if(!A.planAdd) return;
      const p=b.dataset.psug.split("|"); const cat=p.pop(); const nm=p.join("|");
      if(A.planAdd.kind==="recipe"){
        A.planAdd.ing.push({name:nm, cat}); A.planAdd.q="";
        const ii=document.querySelector("#paIngIn"); if(ii){ ii.value=""; ii.focus(); }
        refreshPlanDyn();
      } else {
        A.planAdd.name=nm; A.planAdd.cat=cat; A.planAdd.emoji=A.itemEmoji(nm,cat)||"";
        planCommitAdd();
      } }; });
  document.querySelectorAll("[data-pingrm]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault();
    b.onclick=()=>{ if(!A.planAdd) return;
      A.planAdd.ing.splice(parseInt(b.dataset.pingrm,10),1); refreshPlanDyn(); }; });
  const each=(sel, f)=>document.querySelectorAll(sel).forEach(b=>{ b.oninput=()=>{ if(A.planAdd) f(b); }; b.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); b.blur(); } }; });
  /* the original's words for it no longer fit once it is changed, and a new name finds its own category */
  each("[data-pining]", b=>{ const i=+b.dataset.pining, x=planIngNorm(A.planAdd.ing[i]); A.planAdd.ing[i]={ name:b.value.trim(), cat:"", qty:x.qty, weight:x.weight }; });
  each("[data-pinamt]", b=>{ const i=+b.dataset.pinamt, x=planIngNorm(A.planAdd.ing[i]); A.planAdd.ing[i]=Object.assign({ name:x.name, cat:x.cat }, planAmtTyped(b.value), x.said ? { said:x.said } : {}); amtFit(b); });   // v3.79: the words are shown without their amount, so a new amount leaves them right
  document.querySelectorAll("[data-pinamt]").forEach(amtFit);
}
/* v3.80: a long amount ("390-420ml") gets the room it needs, on its own row, up to about a third of it; the name has the rest */
let _amtPen=null;
function amtFit(b){ const row=b.closest(".pping"), c=getComputedStyle(b); if(!row || !row.clientWidth) return;
  _amtPen=_amtPen || document.createElement("canvas").getContext("2d"); if(!_amtPen) return; _amtPen.font=`${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
  b.style.flexBasis=Math.max(82, Math.min(Math.ceil(_amtPen.measureText(b.value).width)+9, Math.round(row.clientWidth*.38)))+"px"; }
/* v1.86: a photo from a phone is several megabytes and the request body is capped well below that, so
   the picture is scaled down and re-encoded here before it is ever sent. It also makes the round trip
   quick enough to wait for. */
function planShrinkImage(file, maxPx, quality){
  return new Promise((resolve, reject)=>{
    const fr=new FileReader();
    fr.onerror=()=>reject(new Error("read"));
    fr.onload=()=>{
      const img=new Image();
      img.onerror=()=>reject(new Error("decode"));
      img.onload=()=>{ try{
        const s=Math.min(1, maxPx/Math.max(img.width, img.height));
        const w=Math.max(1, Math.round(img.width*s)), h=Math.max(1, Math.round(img.height*s));
        const cv=document.createElement("canvas"); cv.width=w; cv.height=h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL("image/jpeg", quality));
      }catch(e){ reject(e); } };
      img.src=fr.result;
    };
    fr.readAsDataURL(file);
  });
}
/* Every failure the server can name gets a sentence that says what to do about it. A generic
   "couldn't read that" sends someone hunting in the wrong place — the whole reason the endpoint
   returns a code alongside its message. */
function isTikTok(u){ return /^https?:\/\/([a-z0-9-]+\.)*tiktok\.com\//i.test(String(u||"")); }
/* v3.82: the site a link is on, by the name the person knows it by, or "" for any other page */
function viaOf(url){ let h=""; try{ h=new URL(String(url||"")).hostname.toLowerCase(); }catch(e){} const k=Object.keys(VIA).find(k=>h===k+".com" || h.endsWith("."+k+".com")) || ({ "youtu.be":"youtube", "fb.watch":"facebook" })[h]; return k ? VIA[k][0] : ""; }
export function planImpMessage(code, url, hidden){
  switch(code){
    case "signin":         return A.t("This phone isn't signed in yet. Check your connection and try again.");
    case "appcheck":       return A.t("The app couldn't prove it's the real app. Close it completely and open it again.");
    case "not_configured": return A.t("Recipe reading isn't set up yet — add a GEMINI_API_KEY (or GROQ_API_KEY) in Vercel (see docs/ai-setup.md). You can still type ingredients.");
    case "model":          return A.t("The recipe model is no longer available — set GEMINI_MODEL (or GROQ_MODEL) in Vercel (see docs/ai-setup.md).");
    /* v1.93: a queue and a spent allowance are not "couldn't read that" — one asks you to wait a
       moment, the other until tomorrow, and neither is the input's fault. */
    case "busy":            return A.t("The model is busy right now — give it a moment and try again.");
    case "quota":           return A.t("Today's free quota for this model is used up. It resets tomorrow, or set GEMINI_MODEL in Vercel to a model with more headroom (see docs/ai-setup.md).");
    case "vision_model":   return A.t("Reading photos needs a vision model set up (GROQ_VISION_MODEL — see docs/ai-setup.md). A link or pasted text works now.");
    case "bad_url": case "blocked_url": return A.t("That link can't be opened. Paste the recipe's web address.");
    case "not_a_page":     return A.t("That link isn't a web page.");
    case "no_caption":     if(hidden) return A.tf("{x} didn't show us this post's caption, so it can't be read here.", { x:viaOf(url)||A.t("The site") });   // v3.82: the words never reached us, so nothing is said about what is in them
      return isTikTok(url)
      ? A.t("That TikTok's description doesn't list the ingredients — many put the recipe only in the video. Try pasting the ingredients as text.")
      : A.t("That post's caption doesn't list the ingredients — many put the recipe only in the video. Try pasting the ingredients as text.");   // v3.64: Instagram, Facebook and YouTube say "post"
    case "fetch_failed":   if(isTikTok(url)) return A.t("TikTok didn't show this video's caption just now. Try again in a minute.");
      return A.t("Couldn't read that page — some sites block it. Try pasting the recipe text instead.");
    case "bad_image": case "too_large": return A.t("That photo didn't work — try a closer, clearer shot.");
    case "too_long":       return A.t("That's a lot of text — paste just the recipe.");
    default:               return A.t("Couldn't read that — try pasting the recipe text instead.");
  }
}
/* v3.61: a recipe's picture is a small square JPEG kept as a data: URL on the recipe, so it syncs with the plan and shows
   offline. It arrives from other phones through the database, so it is checked every time it is read, not only when made. */
const PIC_MAX = 16000;   // characters of data: URL; a thumbnail is a few thousand, so this only stops junk
const PIC_SIDE = 120, PIC_Q = 0.62;
function planPicOk(p){ return typeof p==="string" && p.length<=PIC_MAX && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p); }
/* v3.63: a recipe saved with a link but no picture (before v3.61, or when the page's photo was too big for the reader then)
   gets one later, without a tap: when the Recipes view or its meal sheet shows it, the server fetches the page's picture
   alone (no model call) and the thumbnail is saved on the recipe like any other edit. One at a time, each recipe once per
   visit, and only online. The globe stays until a picture arrives; nothing waits on it, so there is no busy line. */
const _picTried = new Set(); let _picBusy = false;
/* v3.68: also when it only has the small picture, since the photo wall shows it large. One from the library has the library's photo. */
function planPicWanted(r){ return !!r && !r.lib && /^https?:\/\//i.test(String(r.src||"")) && (!planPicOk(r.pic) || !(r.ph || A.photoOff)) && !_picTried.has(r.id); }
function planPicBackfill(ids){
  if(_picBusy || (typeof navigator!=="undefined" && navigator.onLine===false)) return;
  const list = (Array.isArray(ids) ? ids.map(recipeById) : planData().recipes).filter(planPicWanted);
  const r = list[0]; if(!r) return;
  _picTried.add(r.id); _picBusy = true;
  const ctl = new AbortController(), timer = setTimeout(()=>ctl.abort(), 20000);   // every wait ends
  (async()=>{
    let pic = "", ph = "";
    try{
      const res = await A.apiFetch("/api/recipe", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({ url:String(r.src), picOnly:true }), signal:ctl.signal });
      const data = res && res.ok ? await res.json() : null;
      if(data && data.pic){ pic = await planThumb(data.pic); if(!r.ph) ph = await A.photoKeep(await planBig(data.pic)); }
    }catch(e){}
    clearTimeout(timer); _picBusy = false;
    const cur = recipeById(r.id);
    if((pic || ph) && cur && String(cur.src||"")===String(r.src)){
      const P = planData(); P.recipes = P.recipes.map(x=>x.id===cur.id ? Object.assign({}, x, planPicOk(x.pic) || !pic ? {} : { pic }, ph && !x.ph ? { ph } : {}) : x); writePlan(P);   // in place: the list keeps its order
      /* a redraw would drop the keyboard from a field being typed in; the picture shows on the next one */
      const ae = typeof document!=="undefined" ? document.activeElement : null;
      if(!(ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName))) A.render();
    }
    planPicBackfill(ids);   // the next one, if any
  })();
}
/* v4.05: several recipes read from photos (js/batch.js), kept in one write. Each keeps its larger picture as a record of its own, one after the other; the small one,
   several thousand characters in the list's one record, goes once that is there, so a whole cookbook fits. Gives back their ids. */
export function planKeepMany(ds){ const P=planData(), out=ds.map((d,i)=>{ const nm=String(d.name||"").trim(); return { id:"pr"+Date.now().toString(36)+i.toString(36)+Math.random().toString(36).slice(2,5), name:nm, emoji:"", ing:(d.ing||[]).map(planIngNorm).filter(x=>x.name),
    servings:d.servings||4, src:"", pic:planPicOk(d.pic) ? d.pic : "", steps:(d.steps||[]).slice(), course:d.course||guessCourse(nm), ...planExtrasKept(d), ...(typeof d.cuisine==="string" ? { cuisine:d.cuisine } : {}), ...((d.cols||[]).length ? { cols:d.cols.slice() } : {}) }; });
  P.recipes=P.recipes.concat(out); writePlan(P); out.forEach(r=>A.recSaved(r, true));
  (async()=>{ for(let i=0;i<out.length;i++){ if(!ds[i].big) continue; try{ await planKeepBig(out[i].id, ds[i].big); const r=recipeById(out[i].id); if(r && r.ph && r.pic){ const Q=planData(); Q.recipes=Q.recipes.map(x=>x.id===r.id ? Object.assign({}, x, { pic:"" }) : x); writePlan(Q); } }catch(e){} } })();
  return out.map(r=>r.id); }
/* how much of the list's one record the plan takes, in characters; the database refuses a record over a million bytes, and then nothing on the list would save */
export function planFull(ds){ const n=x=>JSON.stringify(x||"").length; return n(A.state.plan)+(ds||[]).reduce((a,d)=>a+n(d.ing)+n(d.steps)+n(d.pic)+400, 0) > 820000; }
export function planPicDraw(dataUrl, make){
  return new Promise(resolve=>{
    if(typeof dataUrl!=="string" || !/^data:image\/(jpeg|png|webp|gif);base64,/.test(dataUrl)) return resolve("");
    const img=new Image(); let done=false;
    const end=v=>{ if(done) return; done=true; clearTimeout(timer); resolve(v); };
    const timer=setTimeout(()=>end(""), 4000);   // every wait ends: no picture is better than a stuck import
    img.onerror=()=>end("");
    img.onload=()=>{ try{
      const w=img.naturalWidth||img.width, h=img.naturalHeight||img.height; if(!w || !h) return end("");
      const draw=(cw,ch,sw,sh,sy)=>{ const cv=document.createElement("canvas"); cv.width=cw; cv.height=ch;
        const cx=cv.getContext("2d"); cx.fillStyle="#fff"; cx.fillRect(0,0,cw,ch);   // a transparent png has no black corners
        cx.drawImage(img, (w-sw)/2, sy, sw, sh, 0, 0, cw, ch); return cv; };
      end(make(draw, w, h));
    }catch(e){ end(""); } };
    img.src=dataUrl;
  });
}
export function planThumb(dataUrl){ return planPicDraw(dataUrl, (draw, w, h)=>{ const side=Math.min(w,h), cv=draw(PIC_SIDE, PIC_SIDE, side, side, (h-side)/2);   // centre square
  let out=cv.toDataURL("image/jpeg", PIC_Q);
  if(!planPicOk(out)) out=cv.toDataURL("image/jpeg", 0.4);
  return planPicOk(out) ? out : ""; }); }
/* v3.66: the wide picture over a recipe just read in. Only while you check it: the saved recipe keeps the small one, because
   every recipe travels in the list's one record. */
export function planHero(dataUrl){ return planPicDraw(dataUrl, (draw, w, h)=>{ const sw=w, sh=Math.min(h, Math.round(w*0.75)), cw=Math.min(840, sw);
  return draw(cw, Math.round(cw*sh/sw), sw, sh, (h-sh)/2).toDataURL("image/jpeg", 0.72); }); }
/* v3.68: the picture a recipe keeps for its card and its page, as a photo record of its own (js/photos.js: a JPEG of at most 150,000 characters) */
async function planBig(dataUrl){ for(const [side, q] of [[720,0.7],[560,0.65],[420,0.6]]){
    const out = await planPicDraw(dataUrl, (draw, w, h)=>{ const sw=Math.min(w, h*1.25), sh=Math.min(h, w*1.25), k=Math.min(1, side/Math.max(sw, sh)); return draw(Math.round(sw*k), Math.round(sh*k), sw, sh, (h-sh)/2).toDataURL("image/jpeg", q); });
    if(!out || A.photoOk(out)) return out; }
  return ""; }
async function planKeepBig(rid, dataUrl){ const src = (recipeById(rid)||{}).src, ph = A.photoOff ? "" : await A.photoKeep(await planBig(dataUrl)); if(!ph) return;
  const P = planData(), r = P.recipes.find(x=>x.id===rid); if(!r || r.src!==src) return;
  P.recipes = P.recipes.map(x=>x.id===rid ? Object.assign({}, x, { ph }) : x); writePlan(P); A.softRender(); }
/* v3.61: a link that could not be read leaves two ways on: paste the recipe text (the link stays as the recipe's source,
   and its picture if one came), or, for a TikTok whose caption is only a dish name, use that name as a dish idea. */
function planImpPaste(){
  const f=A.planAdd && A.planAdd.impFail; if(!f || A.planAdd.impBusy) return;
  if(f.src) A.planAdd.src=f.src;
  A.planAdd.imp="paste"; A.planAdd.impVal=""; A.planAdd.impErr=""; A.planAdd.impFail=null; A.render();
}
/* v3.62: or keep the link anyway — the recipe is written by hand, and its picture still opens the video or page. A TikTok
   caption, without its hashtags, starts the name. */
function planImpKeep(){
  const f=A.planAdd && A.planAdd.impFail; if(!f || A.planAdd.impBusy) return;
  if(f.src) A.planAdd.src=f.src;
  const nm=String(f.cap||"").replace(/#\S+/g," ").replace(/\s+/g," ").trim().slice(0,80);
  if(nm && !(A.planAdd.name||"").trim()) A.planAdd.name=nm;
  A.planAdd.imp=null; A.planAdd.impVal=""; A.planAdd.impErr=""; A.planAdd.impFail=null; A.planAdd.step="form"; A.render();
}
function planImpDish(){
  const f=A.planAdd && A.planAdd.impFail; if(!f || !f.cap || A.planAdd.impBusy) return;
  if(f.src) A.planAdd.src=f.src;
  A.planAdd.impFail=null;
  planImport({ dish:f.cap });
}
function planSearchMessage(code){
  switch(code){
    case "no_results":      return A.t("Nothing found for that — try a different name.");
    case "search_key":      return A.t("Web search refused its key (TAVILY_API_KEY / SERPER_API_KEY / SEARCH_API_KEY — see docs/ai-setup.md).");
    /* v1.98: still reachable, but only when nothing at all is set up — no search key and no model,
       so there is nothing to list. (v1.96 used this to refuse TikTok outright; it no longer does.) */
    case "no_video_search": return A.t("Nothing is set up to search with yet — add a search key or a model key in Vercel (docs/ai-setup.md lists them). You can still paste a TikTok link.");
    case "signin":          return A.t("This phone isn't signed in yet. Check your connection and try again.");
    case "appcheck":        return A.t("The app couldn't prove it's the real app. Close it completely and open it again.");
    case "not_configured":  return A.t("Recipe reading isn't set up yet — add a GEMINI_API_KEY (or GROQ_API_KEY) in Vercel (see docs/ai-setup.md).");
    case "model":           return A.t("The recipe model is no longer available — set GEMINI_MODEL (or GROQ_MODEL) in Vercel (see docs/ai-setup.md).");
    /* v1.93: same two, said the same way, on the search path. */
    case "busy":            return A.t("The model is busy right now — give it a moment and try again.");
    case "quota":           return A.t("Today's free quota for this model is used up. It resets tomorrow, or set GEMINI_MODEL in Vercel to a model with more headroom (see docs/ai-setup.md).");
    case "too_long":        return A.t("That's a long one — try just the dish name.");
    default:                return A.t("Couldn't search just now — you can still paste a link or the text.");
  }
}
/* v1.86: link, photo and pasted text all come back as the same thing — a title and a list of
   ingredients — so they all land in the same place: the form, filled in, for you to check before
   anything is added. Nothing is written to a day or to the list here. */
/* v3.66: what a recipe carries besides its ingredients and method, checked the same way wherever it comes from */
export function planExtras(r){ const m=Math.round(+(r&&r.minutes)||0);
  return { about:String((r&&r.about)||"").replace(/\s+/g," ").trim().slice(0,240), minutes:(m>0 && m<=20160) ? m : 0, minutesEst:!!(r&&r.minutesEst), diet:planDiet(r&&r.diet) }; }
/* only what there is: a recipe without them stays as small as it was */
function planExtrasKept(r){ const x=planExtras(r), o={}; if(x.about) o.about=x.about; if(x.minutes){ o.minutes=x.minutes; if(x.minutesEst) o.minutesEst=true; } if(x.diet.length) o.diet=x.diet; if(r && CUISINES.includes(r.cuisine)) o.cuisine=r.cuisine; return o; }
/* the reader's ingredients, checked: a name, one of this list's categories, an amount, the original's words */
export function planReadIng(data){ const allowed=A.catList().map(c=>c.id), items=(data && Array.isArray(data.items)) ? data.items : [];
  return items.map(it=>({ name:String((it&&it.name)||"").trim(),
                          cat:(it && allowed.includes(String(it.category))) ? String(it.category) : "",
                          qty:Math.max(1, Math.min(99, parseInt((it&&it.qty)||1,10)||1)),
                          weight:pickAmt(String((it&&it.weight)||"").slice(0,40), A.unitsMode()).slice(0,24),
                          said:String((it&&it.said)||"").trim().slice(0,240) })).filter(x=>x.name); }
/* v3.68: one tap on a search result — read it and keep it, with no sheet. Gives back { rid }, or { code, err } in words. shown: what the
   result said (its name, and its small picture for a page that has none). */
async function planQuickAdd(payload, shown){ const cols=(shown.cols||[]).slice();
  const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(), 60000);   // every wait ends
  let res=null, data=null;
  try{ res=await A.apiFetch("/api/recipe", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(Object.assign({ full:true, both:true }, payload)), signal:ctl.signal }); data=await res.json(); }catch(e){}
  clearTimeout(timer);
  if(!res) return { code:"net", err:A.t("Couldn't reach the reader. Check your connection and try again.") };
  if(!res.ok || !data) return { code:(data && data.code)||"upstream", err:A.t("Couldn't read this one. Tap the photo for other ways.") };
  const ing=planReadIng(data); if(!ing.length) return { code:"no_ingredients", err:A.t("Couldn't read this one. Tap the photo for other ways.") };
  const big=String(data.pic||""), pic=(big ? await planThumb(big) : "") || (shown.pic ? await planThumb(shown.pic) : "");
  const nm=String(data.title||shown.title||"").trim().slice(0,80), id="pr"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  planSaveRecipe({ id, name:nm, emoji:"", ing, servings:(Number.isInteger(data.servings) && data.servings>0) ? data.servings : 4, src:payload.url||"", pic,
                   steps:Array.isArray(data.steps) ? data.steps.map(x=>String(x)).slice(0,20) : [], course:guessCourse(nm), ...planExtrasKept(data), ...(cols.length ? { cols } : {}) });
  if(big) planKeepBig(id, big).catch(()=>{});   // the recipe is kept already; its larger picture follows
  return { rid:id };
}
/* v3.98: a recipe read from a photo (Add recipe › From a photo, and Photo on Plan's +). `shot` is the photo while its recipe is being read and checked:
   { url, small, stage:0 preparing | 1 reading | 2 cutting the picture out, box, turn, whole, cut }. It is never saved: only the picture cut from it is. */
export const SAID_CODES = new Set(["signin","appcheck","not_configured","model","busy","quota","vision_model"]);   // failures that aren't the photo's
export const TURNS = { down:270, up:90, over:180 };   // clockwise turns that put a page upright, by the way its lines run
export async function planPhotoRead(file){ const me=A.planAdd; if(!me || me.impBusy || !file) return;
  const shot=me.shot={ url:"", small:"", stage:0 }; Object.assign(me, { impBusy:true, impErr:"", impFail:null, imp:null }); A.render();
  const slow=new Promise((_, no)=>setTimeout(()=>no(new Error("slow")), 20000));
  try{ shot.url=await Promise.race([planShrinkImage(file, 2000, 0.85), slow]); if(A.planAdd!==me) return; A.render();
    shot.small=await Promise.race([planPicDraw(shot.url, (draw, w, h)=>{ const k=Math.min(1, 1400/Math.max(w, h)); return draw(Math.round(w*k), Math.round(h*k), w, h, 0).toDataURL("image/jpeg", 0.72); }), slow]); }catch(e){}
  if(A.planAdd!==me) return;
  if(!shot.small){ me.impBusy=false; me.impErr="Couldn't open that photo. Try another one."; A.render(); return; }
  planPhotoGo(); }
/* reads the photo that is already there: the first time, and on Try again */
export function planPhotoGo(){ const me=A.planAdd; if(!me || !me.shot || !me.shot.small) return; me.shot.stage=1; me.impBusy=false; planImport({ image:me.shot.small });
  setTimeout(()=>{ if(A.planAdd===me && me.impBusy && me.shot && me.shot.stage===1){ me.shot.slow=true; A.render(); } }, 12000); }
/* the picture: the dish's box (a hair inside it, so no edge of the page shows) or the whole photo, turned upright. "" when it can't be drawn. */
export function shotCut(s){ return new Promise(ok=>{ const im=new Image(), timer=setTimeout(()=>ok(""), 8000), end=v=>{ clearTimeout(timer); ok(v); }; im.onerror=()=>end("");
  im.onload=()=>{ try{ const W=im.naturalWidth, H=im.naturalHeight, b=s.whole || !s.box ? [0,0,1,1] : s.box, i=s.whole || !s.box ? 0 : 0.008;
    const x=(b[0]+i)*W, y=(b[1]+i)*H, w=(b[2]-b[0]-2*i)*W, h=(b[3]-b[1]-2*i)*H, side=s.turn%180!==0, k=Math.min(1, 1400/Math.max(w, h)), cw=Math.round((side ? h : w)*k), ch=Math.round((side ? w : h)*k);
    const cv=document.createElement("canvas"); cv.width=cw; cv.height=ch; const c=cv.getContext("2d"); c.translate(cw/2, ch/2); c.rotate(s.turn*Math.PI/180); c.drawImage(im, x, y, w, h, -w*k/2, -h*k/2, w*k, h*k);
    end(cv.toDataURL("image/jpeg", 0.85)); }catch(e){ end(""); } };
  im.src=s.url; }); }
/* the two buttons under the picture: a quarter turn, and the dish or the whole photo */
export async function planPhotoFix(what){ const me=A.planAdd, s=me && me.shot; if(!s || !s.url || !me.read || s.fixing) return; s.fixing=true;
  if(what==="turn") s.turn=((s.turn||0)+90)%360; else s.whole=!s.whole;
  const cut=await shotCut(s), pic=cut ? await planThumb(cut) : "", hero=pic ? await planHero(cut) : ""; s.fixing=false; if(A.planAdd!==me || !pic) return;
  s.cut=cut; me.pic=pic; me.hero=hero; me.big=cut; A.render(); }
async function planImport(payload){
  if(!A.planAdd) return; const me=A.planAdd;   // v3.70: an answer belongs to the sheet that asked; Back, then another recipe, must not be filled by the first
  const isUrl = !!(payload && typeof payload.url==="string"), shot = payload && payload.image ? me.shot : null;
  A.planAdd.impBusy=true; A.planAdd.impErr=""; A.planAdd.impFail=null; A.render();
  let res=null, data=null, late=false;
  const ctl=new AbortController(), timer=setTimeout(()=>{ late=true; ctl.abort(); }, 75000);   // v3.98: every wait ends (the reader's own limit is 60 s)
  try{
    res=await A.apiFetch("/api/recipe", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(Object.assign({ full:true, both:true }, payload)), signal:ctl.signal });   // v3.66: full asks for what a recipe page shows (about, time, diet, the original wording)
  }catch(e){ res=null; }
  if(res){ try{ data=await res.json(); }catch(e){ data=null; if(late) res=null; } }
  clearTimeout(timer);
  if(A.planAdd!==me) return;
  if(!res){ A.planAdd.impBusy=false; A.planAdd.impErr=late ? "Reading it took too long. Try again." : shot ? "Couldn't reach the reader. Check your connection and try again." : "Couldn't reach the reader. Check your connection — you can still type ingredients."; A.render(); return; }
  if(!res.ok){
    const code = data && data.code;
    /* v3.61: what the link still gave — its picture, and a TikTok's short caption — waits for the next step. */
    if(isUrl && (code==="fetch_failed" || code==="no_caption")){
      const pic = (code==="no_caption" && data && data.pic) ? await planThumb(data.pic) : "";
      if(A.planAdd!==me) return;
      A.planAdd.pic = pic;
      A.planAdd.impFail = { code, src:/^https?:\/\//i.test(payload.url.trim()) ? payload.url.trim() : "",
                            cap: code==="no_caption" ? String((data && data.caption) || "").replace(/\s+/g," ").trim().slice(0,120) : "" };
    }
    A.planAdd.impBusy=false;
    A.planAdd.impErr=shot && !SAID_CODES.has(code) ? A.t("Couldn't read that photo. Try again, or take a closer, straighter one.") : planImpMessage(code, payload && payload.url, !!(data && data.hidden));
    A.render(); return;
  }
  /* v3.61: a link's cover picture, shrunk to a thumbnail before the busy line goes (a new link replaces the old picture). */
  if(shot && data && Array.isArray(data.items) && data.items.length){ const p=data.photo||{};   // v3.98: a photo's own picture: the dish, cut out and the right way up, or else the whole photo
    shot.box=Array.isArray(p.box) && p.box.length===4 && p.box.every(n=>n>=0 && n<=1) ? p.box : null; shot.turn=TURNS[p.reads]||0; shot.whole=!shot.box; shot.stage=2; A.render(); shot.cut=await shotCut(shot);
    if(A.planAdd!==me) return; }
  const got = shot ? shot.cut||"" : isUrl ? ((data && data.pic) || me.webPic || "") : "", pic = got ? await planThumb(got) : "";   // v3.70: opened from the web search, the photo that was tapped when the page gives none
  const hero = pic ? await planHero(got) : "";   // v3.66
  if(A.planAdd!==me) return;
  const ing=planReadIng(data);
  A.planAdd.impBusy=false;
  if(!ing.length){ A.planAdd.impErr=shot ? "No recipe found in that photo. Take one with the ingredients in it." : "No ingredients found in that.";
    if(isUrl && viaOf(payload.url)){ A.planAdd.impErr=planImpMessage("no_caption", payload.url); A.planAdd.pic=pic;   // v3.82: a caption that came through without a recipe in it: said so, with the same ways on
      A.planAdd.impFail={ code:"no_caption", src:payload.url.trim(), cap:String((data && data.title) || "").replace(/\s+/g," ").trim().slice(0,120) }; }
    A.render(); return; }
  A.planAdd.ing = A.planAdd.ing.concat(ing);
  if(!(A.planAdd.name||"").trim() && data && data.title) A.planAdd.name=String(data.title).slice(0,80);
  if(!A.planAdd.edit) A.planAdd.rid="";
  /* v2.01: keep the method, the servings and the source link. Steps only when there are some — an
     import while editing must not wipe the recipe's steps with nothing. */
  if(data && Array.isArray(data.steps) && data.steps.length) A.planAdd.steps=data.steps.map(x=>String(x)).slice(0,20);
  if(data && Number.isInteger(data.servings) && data.servings>0) A.planAdd.servings=data.servings;
  if(payload && typeof payload.url==="string" && /^https?:\/\//i.test(payload.url.trim())) A.planAdd.src=payload.url.trim();
  if(isUrl || shot) A.planAdd.pic = pic;
  if(typeof A.planAdd.cuisine!=="string" && data && CUISINES.includes(data.cuisine)) A.planAdd.cuisine = data.cuisine;   // v3.98: a suggestion; the page shows it and one tap changes it
  /* v3.66: a recipe read in is shown as a recipe to check, not as a form to fill */
  A.planAdd.read=true; A.planAdd.hero=hero; A.planAdd.big = pic ? got : ""; Object.assign(A.planAdd, planExtras(data));
  A.planAdd.imp=null; A.planAdd.impVal=""; A.planAdd.impErr="";
  A.planAdd.step="form";   // v2.03: a successful import moves on to the check-and-add step
  A.render();
}
/* v3.66 (O's ask): the services' own logos (img/brand/, unchanged), each on a small white tile so they read on any theme */
const VIA = { instagram:["Instagram","https://www.instagram.com/"], tiktok:["TikTok","https://www.tiktok.com/"], facebook:["Facebook","https://www.facebook.com/"], youtube:["YouTube","https://www.youtube.com/"] };
function socialIcon(k){ return `<span class="psocic"><img src="/img/brand/${k}.svg" alt="" /></span>`; }
function planAddSheet(){ if(A.planAdd.edit) return "";   // v3.70: a saved recipe is edited on its own page (js/recipes.js)
  const isR = A.planAdd.kind==="recipe";
  const dayName = new Date(A.planAdd.day+"T00:00:00").toLocaleDateString(A.dateLoc(),{weekday:"long"});
  const head = isR ? A.t("Add recipe") : A.t("Add food");
  const fieldCSS = "width:100%;height:48px;padding:0 14px;border-radius:14px;border:2px solid var(--ink);outline:none;background:var(--card);color:var(--text);font-size:16px;box-sizing:border-box";
  const ingCSS   = "width:100%;height:46px;padding:0 14px;border-radius:14px;border:1.5px solid var(--line);outline:none;background:var(--card);color:var(--text);font-size:16px;box-sizing:border-box";
  /* v2.03: two steps. The one-screen sheet had eleven things on it — four import buttons, a search panel,
     every saved recipe, the meal, the name, servings, ingredients and Add — and focused the name field on
     open, so the keyboard came up over all of it. "choose" picks where the recipe comes from; "form" checks
     it and adds it. Food and edit mode go straight to the form, as before. Nothing is focused on open. */
  const step = isR ? (A.planAdd.step || "choose") : "form";
  const CHEV = pts => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="${pts}"/></svg>`;
  const title = `<div class="disp" style="font-weight:800;font-size:17px;margin-bottom:12px">${step==="form" && isR ? `<button class="paback" id="paBack" aria-label="${A.t("Back")}">${CHEV("10,3 5,8 10,13")}</button>` : ""}${A.esc(head)} · ${A.esc(dayName)}</div>`;
  /* v3.54: a day's + opens this sheet straight away (the Add recipe / Add food menu is gone). Recipe or Just a food is
     chosen here, and the recipes planned most often are one tap away. The two ids are the menu's old ones. */
  /* v3.64 (O's ask): no Recipe | Just a food switch here any more — Add recipe is for recipes; Just a food is its own button
     beside Add recipe when a day's + opens Recipes. */
  const kindSeg = "";
  /* v3.65 (O's ask, on the phone): Edit recipe no longer shows the Search · Link · Photo · Paste text row that v1.89 put there —
     a saved recipe is changed in its own fields, and reading a new one in is Add recipe's job. */
  const panels = `
      ${A.planAdd.impBusy ? `<p class="pimpnote">${A.t("Reading the recipe…")}</p>` : ""}
      ${A.planAdd.impErr ? `<p class="pimpnote err">${A.esc(A.t(A.planAdd.impErr))}</p>` : ""}
      ${(A.planAdd.impErr && A.planAdd.impFail && !A.planAdd.impBusy) ? `<div class="pimpfix">
          <button class="pimpgo wide" id="paImpPaste">${A.PASTE_SVG(16)}<span>${A.t("Paste the recipe text")}</span></button>
          <button class="pimpgo wide" id="paImpKeep">${A.LINK_SVG(16)}<span>${A.t("Keep the link and write it yourself")}</span></button>
          ${A.planAdd.impFail.src ? `<a class="pimpgo wide ppsrc" id="paImpOpen" href="${A.esc(A.planAdd.impFail.src)}" target="_blank" rel="noopener noreferrer">${A.GLOBE_SVG(16)}<span>${A.t("Open the page")}</span></a>` : ""}
          ${A.planAdd.impFail.cap ? `<button class="patext" id="paImpDish">${A.tf("Use “{x}” as a dish idea", { x:A.esc(A.planAdd.impFail.cap.length>48 ? A.planAdd.impFail.cap.slice(0,47)+"…" : A.planAdd.impFail.cap) })}</button>` : ""}
        </div>` : ""}
      ${A.planAdd.imp==='link' ? `<div class="pimppanel">
          <input id="paImpVal" placeholder="${A.t("Paste the link here")}" value="${A.esc(A.planAdd.impVal||"")}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" inputmode="url" style="${ingCSS}" />
          <button class="pimpgo" id="paImpGo"${A.planAdd.impBusy?" disabled":""}>${A.t("Read it")}</button>
        </div>` : ""}
      ${A.planAdd.imp==='paste' ? `<div class="pimppanel col">
          <textarea id="paImpVal" rows="5" placeholder="${A.t("Paste the recipe here — ingredients and all")}" style="width:100%;padding:12px 14px;border-radius:14px;border:1.5px solid var(--line);outline:none;background:var(--card);color:var(--text);font-size:15px;box-sizing:border-box;resize:none">${A.esc(A.planAdd.impVal||"")}</textarea>
          <button class="pimpgo wide" id="paImpGo"${A.planAdd.impBusy?" disabled":""}>${A.t("Read it")}</button>
        </div>` : ""}
  `;
  /* the ways in as a list, the same three as on the round + (O, 27 December 2026); it is what Add recipe opens where Plan has no round + */
  const way = (k, svg, t1, t2) => `<button class="pway" data-pimp="${k}">${svg}<span class="pwt"><b>${A.esc(A.t(t1))}</b><small>${A.esc(A.t(t2))}</small></span>${CHEV("6,3 11,8 6,13")}</button>`;
  const ways = `<div class="pways">
        ${way("type", A.SEARCH_SVG, "Type", "A dish, a link or a recipe")}
        ${way("talk", A.MIC_SVG(20), "Talk", "Say a dish, or read a recipe out")}
        ${way("photo", A.CAMERA_SVG(20), "Photo", "A cookbook page, a recipe card, a screenshot")}
      </div>`;
  if(step==="choose"){
    /* v3.66 (O's ask): only the ways in. Write it yourself, and the Your recipes fold with its Recipes and Edit, are gone from here:
       a saved recipe is opened, changed and deleted from the Recipes view. */
    return `<div class="sheet-bg kbpin" id="paBg"><div class="sheet" id="paSheet">
    ${title}
    ${A.planAdd.imp || A.planAdd.fan || A.planAdd.web ? `<button class="patext" id="paBackChoose">${CHEV("10 4 6 8 10 12")} ${A.t("Back")}</button>` : ways}
    ${panels}
  </div></div>`;
  }
  let srcHost = "";
  if(/^https?:\/\//i.test(A.planAdd.src||"")){ try{ srcHost = new URL(A.planAdd.src).hostname.replace(/^www\./,""); }catch(e){} }
  const servRow = isR ? `<div class="servrow" style="margin:12px 0 0"><span class="servlbl">${A.t("Serves")}</span>
      <div class="qstep2"><button data-paserv="-1" aria-label="${A.t("Fewer servings")}">−</button><span>${addServes(A.planAdd)}</span><button data-paserv="1" aria-label="${A.t("More servings")}">+</button></div></div>` : "";
  const ingRow = isR ? `<div class="pingrow"><input id="paIngIn" placeholder="${A.t("Add an ingredient — “2 lb beef”")}" value="${A.esc(A.planAdd.q||"")}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" style="${ingCSS}" /><button class="pimpgo" id="paIngAdd" aria-label="${A.t("Add this ingredient")}">${A.t("Add")}</button></div>` : "";
  const nameIn = `<input id="paName" placeholder="${isR?A.t('Recipe name'):A.t('What are you eating?')}" value="${A.esc(A.planAdd.name||"")}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" style="${fieldCSS}" />`;
  /* v3.70: a recipe just read in is shown by readPageHTML (js/recipes.js), laid out like a saved recipe's own page */
  return `<div class="sheet-bg kbpin" id="paBg"><div class="sheet" id="paSheet">
    ${title}
    ${kindSeg}
    ${(isR && srcHost) ? `<p class="pimpnote pafrom" style="margin:-6px 0 10px">${planPicOk(A.planAdd.pic) ? `<img class="pafrompic" src="${A.esc(A.planAdd.pic)}" alt="" />` : ""}<span>${A.tf("From {x}", { x:A.esc(srcHost) })}</span></p>` : ""}
    ${mealSlotsOn() ? slotPicker("paslot", A.planAdd.slot||"") : ""}
    ${isR ? coursePicker("pacourse", A.planAdd.course || guessCourse(A.planAdd.name)) : ""}
    ${nameIn}
    ${servRow}
    ${isR?`<p class="palabel" style="margin-top:14px">${A.t("Ingredients")}</p>
      ${ingRow}`:""}
    <div id="paDyn">${planDynHTML()}</div>
    <button class="newlist" id="paGo">${A.tf("Add to {x}", { x:A.esc(dayName) })}</button>
  </div></div>`;
}
/* v3.71 (O's ask: "one integrated view basically that I like, coming from the recipe, and on when I go into the week"). A planned recipe
   opens the recipe's own page (recipePageHTML, js/recipes.js). This small sheet is left for a planned food, and for a meal whose recipe
   was deleted. */
/* v4.14: the amount as written, crossed out before the one it became */
function ingWas(ing, f){ return !(f>0) || f===1 ? [] : (ing||[]).map(x=>A.showAmt(planIngAmt(planIngNorm(x)))); }
function planIngListHTML(ing, f){ const list=(ing||[]).map(x=>planIngScaled(x, f)), cat=ingSort()==="cat", was=ingWas(ing, f), li=x=>planIngRow(x, undefined, list, cat, was[list.indexOf(x)]), at=cat ? list.map(ingCatId) : [], ids=A.catList().map(c=>c.id);
  const group=(h, g)=>g.length ? `<p class="palabel recgroup">${h} · ${g.length}</p><ul class="ppings">${g.map(li).join("")}</ul>` : "";
  const body = cat ? A.catList().map(c=>group(A.esc(A.catLabel(c)), list.filter((x,i)=>at[i]===c.id))).join("") + group(A.t("Others"), list.filter((x,i)=>!ids.includes(at[i])))
                   : `<ul class="ppings">${list.map(li).join("")}</ul>`;
  const b=(k, l)=>`<button data-ppingsort="${k}" class="${cat===(k==="cat")?'on':''}" aria-pressed="${cat===(k==="cat")}">${A.t(l)}</button>`;
  return `<div class="ppingpanel">${body}${list.length>1 ? `<div class="recsort" role="group" aria-label="${A.t("Order ingredients")}">${b("recipe","Recipe order")}${b("cat","Category")}</div>` : ""}</div>`; }
/* an ingredient for another number of servings, by the rule Add to list uses: an amount is scaled, and a row without one scales its count */
function planIngScaled(x, f){ const n=planIngNorm(x); if(!(f>0) || f===1) return n;
  return Object.assign({}, n, n.weight ? { weight:A.scaleAmt(n.weight, f) } : { qty:Math.max(1, Math.round(n.qty*f)) }); }
/* v3.54: Move | Copy, then the days of the meal's week */
/* v2.01: the whole week's shopping in one review — every planned meal, scaled to its servings,
   duplicates merged, and anything the pantry says is probably had left unticked. */
/* v3.59: the week's review rows, built without opening the review — the Plan page counts what is new from them (the sticky
   button), and planWeekToList opens them. Same rows, same order, same "already added" marks as before. */
function planWeekRows(off){
  const allowed=A.catList().map(c=>c.id);
  /* v3.53: a second tap used to add the whole week again (2× onions became 4×). What this week's plan has already put
     on the list is remembered (planNoteSent), so a row only offers what is new: a count offers the difference, an
     amount that has not changed starts unticked as "already added". Items added or changed by hand are not counted. */
  const wk=A.dayKey(weekStart(off)), sentWk=planData().sent[wk] || {};
  const rows=[], byKey={}; let meals=0;
  for(const k of planWeekKeys(off)){
    for(const e of planEntries(k)){ meals++;
      const r = e.kind==="recipe" ? recipeById(e.rid) : null;
      let add;
      if(r && (r.ing||[]).length){
        const f = e.serves ? e.serves/(r.servings||4) : 1;   // same default the pick sheet shows
        add = r.ing.map(planIngNorm).map(x=>Object.assign({ note:planIngNote(x, r.ing) }, x.weight   // the amount scales, or else the count — never both
          ? { name:x.name, cat:x.cat, qty:x.qty, weight:A.scaleAmt(x.weight, f) }
          : { name:x.name, cat:x.cat, qty:Math.max(1, Math.round(x.qty*f)), weight:"" }));
      } else add = [{ name:e.name||(r&&r.name)||"", cat:e.cat||"", qty:1, weight:"" }];
      for(const x of add){ const nm=String(x.name||"").trim(); if(!nm || (r && planIsWater(nm))) continue; const key=nm.toLowerCase();
        const cur=byKey[key];
        if(!cur){ byKey[key]={ name:nm, cats:[x.cat||""], qty:x.qty, weight:x.weight||"", note:x.note||"" }; rows.push(byKey[key]); }
        /* An amount already says how much: "1 kg" + "500 g" is one line of 1.5 kg, not 2 × 1.5 kg.
           Counts add up only when neither side carries an amount. */
        else { if(x.note && !cur.note.includes(x.note)) cur.note=(cur.note ? cur.note+"; " : "")+x.note;
               if(cur.weight || x.weight){ cur.weight=A.mergeAmt(cur.weight, x.weight); cur.qty=Math.max(cur.qty, x.qty); }
               else cur.qty+=x.qty;
               cur.cats.push(x.cat||""); } }
    }
  }
  if(!rows.length) return { items:[], meals, wk, asks:[] };
  const own = x=>{   // a row on its own, exactly as before
    const cat = ingCatId({ name:x.name, cat:x.cats.find(c=>c && allowed.includes(c)) });
    const q = Math.min(999, x.qty), key = x.name.toLowerCase(), s = sentWk[key];
    const row = { name:x.name, qty:q, baseQty:q, weight:x.weight, baseWeight:x.weight, sub:"", category:cat, sel:true, note:(x.note||"").slice(0,140),
                  planWk:wk, planKey:key, planQ:q, planW:x.weight||"" };
    if(s){
      const left = x.weight ? (!A.same.lessAmt(x.weight, s.w) ? 0 : q) : q - (+s.q||0);
      if(left<=0){ row.sel=false; row.sent=true; return row; }   // already on the list from this plan: tick it to add it again
      if(!x.weight){ row.qty=left; row.baseQty=left; row.top=true; }   // top: add even 1 to the line already on the list
    }
    return A.markHave(row);
  };
  /* names that are the same thing become one row (js/same.js; O: "if they are the same thing, yeah. Should be merged, but maybe there's a to be questioned").
     Two that this week already put on the list as two lines stay two. A name the plan no longer holds still counts for the group it was sent for. */
  const S=A.same, ans=A.sameAns, keys=rows.map(x=>x.name.toLowerCase()), as=k=>sentWk[k] ? (sentWk[k].as||k) : "", parted=(k, l)=>!!as(k) && !!as(l) && as(k)!==as(l);
  const G=S.groupNames(rows.map(x=>x.name), ans, (i, j)=>parted(keys[i], keys[j])), rest=Object.keys(sentWk).filter(k=>!byKey[k]);
  const live=(A.state.items||[]).filter(i=>i && !i.checked && i.name);
  const items=G.map(g=>{ const R=g.map(i=>rows[i]), K=g.map(i=>keys[i]), gone=rest.filter(k=>K.some(n=>S.sameNames(k, n, ans)) && !K.some(n=>parted(k, n) || S.toldApart(k, n, ans)));
    gone.forEach(k=>rest.splice(rest.indexOf(k), 1));
    const note=[...new Set(R.map(x=>x.note).filter(Boolean))].join("; "), onList=live.filter(i=>noteOf(i.note)===noteOf(note)), low=i=>String(i.name).trim().toLowerCase();
    const was=K.concat(gone).map(as).filter(Boolean), there=onList.find(i=>was.includes(low(i))) || onList.find(i=>K.includes(low(i))) || onList.find(i=>K.every(k=>S.sameNames(k, i.name, ans)));
    if(R.length===1 && !gone.length && (!there || low(there)===K[0]) && (!as(K[0]) || as(K[0])===K[0])) return own(R[0]);
    return ownMerged(R, K, gone, there ? String(there.name).trim() : S.bestName(R.map(x=>x.name)), note); });
  function ownMerged(R, K, gone, name, note){
    const part=(k, q, w)=>({ name:k, q:Math.min(999, q), w:w||"" }), parts=R.map((x, i)=>part(K[i], x.qty, x.weight)).sort((a, b)=>a.name<b.name ? -1 : 1);
    const all=S.foldParts(parts, A.mergeAmt), got=S.foldParts(K.concat(gone).filter(k=>sentWk[k]).sort().map(k=>part(k, +sentWk[k].q||0, sentWk[k].w)), A.mergeAmt);
    const row=own({ name:R[0].name, cats:R.reduce((a, x)=>a.concat(x.cats), []), qty:1, weight:"", note });
    const left={ n:Math.max(0, all.n-got.n), w:S.lessAmt(all.w, got.w) }, done=!left.n && !left.w, v=S.asRow(done ? all : left);
    ["sent","have","haveDays","top"].forEach(k=>{ delete row[k]; });
    Object.assign(row, { name, qty:v.q||1, baseQty:v.q||1, weight:v.w, baseWeight:v.w, sel:!done, planKey:K[0], planParts:parts, names:R.map(x=>x.name) });
    if(done){ row.sent=true; return row; }
    const have=[name].concat(row.names).map(n=>A.markHave({ name:n })).find(h=>h.have);   // at home under any of its names
    if(have){ row.sel=false; row.have=true; row.haveDays=have.haveDays; }
    return row; }
  /* two rows that may be the same: put to the household in the review, unless one of them needs no buying */
  const asks=[]; const nms=x=>x.names || [x.name];
  items.forEach((x, i)=>items.slice(i+1).forEach(y=>{ if(!x.sel || !y.sel || nms(x).some(a=>nms(y).some(b=>S.toldApart(a, b, ans) || parted(a.toLowerCase(), b.toLowerCase())))) return;
    const pairs=[]; nms(x).forEach(a=>nms(y).forEach(b=>{ if(S.maybeSame(a, b, ans)) pairs.push([a, b]); })); if(pairs.length) asks.push({ a:x.name, b:y.name, pairs }); }));
  return { items, meals, wk, asks };
}
const noteOf=n=>String(n||"").toLowerCase().split(",").map(x=>x.trim()).filter(Boolean).sort().join(",");   // noteKey in js/app.js
/* the answer to "Are these the same?", or a merged row's Keep separate: kept on this phone, and the review is worked out again. A row
   that comes out the same keeps what was ticked or changed in it. */
function planSameAnswer(pairs, yes){ let o=A.sameAns; (pairs||[]).forEach(([a, b])=>{ o=A.same.answerSame(o, a, b, yes); }); A.sameAns=o;
  const id=x=>JSON.stringify([x.planWk, x.planKey, x.planParts||[x.planQ, x.planW]]), old={}; A.smartItems.forEach(x=>{ if(x.planWk) old[id(x)]=x; });
  const R=planWeekRows(A.planWeek); A.smartItems=R.items.map(x=>old[id(x)] || x); A.smartAsks=R.asks; A.smartEdit=null; A.smartWOpen=null; A.smartCOpen=null; A.renderSmart(); }
/* the names a merged row can be parted into: every two that are not one word in singular and plural */
function planSameParts(it){ const L=[...new Set([it.name].concat(it.names||[]))], S=A.same, out=[];
  if(it.planParts) L.forEach((a, i)=>L.slice(i+1).forEach(b=>{ if(S.readName(a).norm!==S.readName(b).norm) out.push([a, b]); })); return out; }
function planWeekToList(){ const R=planWeekRows(A.planWeek); if(!R.items.length) return;
  const meals=R.meals; A.smartItems = R.items; A.smartAsks = R.asks;
  A.smartTitle = weekLabel(A.planWeek) + " — " + (meals===1 ? A.t("1 meal") : A.tf("{n} meals", { n:meals }));
  A.smartServings = null; A.smartOpen = true; A.smartLoading = false; A.smartError = ""; A.smartEdit = null; A.smartWOpen = null; A.smartCOpen = null;
  A.render();
}
/* v3.59: a meal counts as on the list when everything it needs is in the week's "sent" record (kept per name, not per meal;
   an amount raised since is not checked). */
function planMealSent(e, sentWk){ if(!e || !sentWk) return false;
  const r = e.kind==="recipe" ? recipeById(e.rid) : null;
  const names = (r && (r.ing||[]).length) ? r.ing.map(x=>String(planIngNorm(x).name||"").trim().toLowerCase()).filter(n=>!planIsWater(n))
    : [String(e.name||(r&&r.name)||"").trim().toLowerCase()];
  const ns = names.filter(Boolean); return ns.length>0 && ns.every(n=>!!sentWk[n] || Object.keys(sentWk).some(k=>A.same.sameNames(n, k, A.sameAns))); }   // merged with another name
/* v3.59: where the shown week stands — meals, days with nothing, meals already on the list, and how many review rows are new */
function planWeekStatus(off){ const P=planData(), ks=planWeekKeys(off), wk=A.dayKey(weekStart(off)), sentWk=P.sent[wk] || {};
  let meals=0, sent=0; const free=[];
  ks.forEach(k=>{ const es=P.days[k]||[]; if(!es.length) free.push(k); es.forEach(e=>{ meals++; if(planMealSent(e, sentWk)) sent++; }); });
  const R = meals ? planWeekRows(off) : { items:[] };
  return { meals, sent, free, sentWk, newN: R.items.filter(x=>x.sel).length, home: R.items.filter(x=>x.have && !x.sent).length, rows: R.items.length }; }
/* v3.59: each recipe's plans across every week the plan keeps — how many, and the latest day on or before this week's end */
function planRecipeStats(){ const P=planData(), o={}, end=planWeekKeys(0)[6];
  for(const k of Object.keys(P.days)) for(const e of (P.days[k]||[])) if(e && e.kind==="recipe" && e.rid){
    const st=o[e.rid] || (o[e.rid]={ n:0, last:"", next:"" }); st.n++;
    if(k<=end){ if(k>st.last) st.last=k; } else if(!st.next || k<st.next) st.next=k; }
  return o; }
/* v3.53: called by Smart add's Add button with the review's rows. Each ticked row that came from a week records the
   planned amount (not an amount edited in the review), so the next tap of "Add this week to the list" does not add it
   again. Weeks more than 8 back are dropped. It is written inside Smart add's undoable step, so Undo takes it back too. */
function planNoteSent(items){
  const P=planData(), sent=Object.assign({}, P.sent); let n=0;
  /* v4.07: one planned meal put on the list by itself. What was ticked comes on top of what its week had sent; what stayed unticked because it was on the
     list already counts as covered, so the week doesn't offer either again */
  for(const it of items||[]){ if(!it || !it.mealWk || !it.planKey || (it.sel===false && !it.here)) continue;
    const w=Object.assign({}, sent[it.mealWk]), s=w[it.planKey] || {}, q=+it.qty||1, had=+s.q||0, more=it.sel!==false;
    w[it.planKey]=Object.assign({}, s, { q:Math.min(999, more && !it.weight ? had+q : Math.max(had, q)), w: !it.weight ? s.w||"" : more ? A.mergeAmt(s.w||"", it.weight) : s.w && !A.same.lessAmt(it.weight, s.w) ? s.w : it.weight });
    sent[it.mealWk]=w; n++; }
  for(const it of items||[]){ if(!it || it.sel===false || !it.planWk || !it.planKey) continue;
    const w=Object.assign({}, sent[it.planWk]);
    /* a merged row: each of its names with its own amount, and the line it went on ("as") */
    (it.planParts || [{ name:it.planKey, q:it.planQ, w:it.planW }]).forEach(p=>{ const s=w[p.name] || {}, as=it.planParts ? String(it.name||"").trim().toLowerCase() : s.as;
      w[p.name]={ q:Math.max(+s.q||0, +p.q||0), w:p.w || s.w || "", ...(as && as!==p.name ? { as } : {}) }; });
    sent[it.planWk]=w; n++; }
  if(!n) return;
  const cut=A.dayKey(weekStart(-8)); for(const k of Object.keys(sent)) if(k<cut) delete sent[k];
  P.sent=sent; writePlan(P); }
/* v1.90: a recipe page shared into the app. Android hands it over directly through the manifest's
   share_target (?title=/?text=/?url=); iOS cannot register a PWA as a share target at all, so there the
   route is a Shortcut that opens ?import=<url>. Same door, two ways of knocking — and either way the
   app lands on the plan with the importer already running. */
function sharedRecipeURL(){
  const raw = A.params.get("import") || A.params.get("url") || A.params.get("text") || "";
  if(!raw) return "";
  /* A shared "text" is usually a sentence with the link inside it, not a bare URL. */
  const m = String(raw).match(/https?:\/\/[^\s"'<>]+/);
  if(!m) return "";
  try{ const u=new URL(m[0]);
    if(u.protocol!=="http:" && u.protocol!=="https:") return "";
    return u.toString(); }catch(e){ return ""; }
}
/* v3.82 (O asked what else the Shortcut could pass on): the words of a recipe, selected in Notes, Safari or a screenshot and shared, are read as
   pasted text is. A link in them stays the recipe's source. Only words that read like a recipe: apps add a line of their own to a shared link. */
function sharedRecipeText(){ const raw=String(A.params.get("import") || "").trim().slice(0,12000);
  return raw.replace(/https?:\/\/\S+/g,"").trim().length>=60 && looksLikeRecipe(raw) ? raw : ""; }
function takeSharedRecipe(){
  const txt = sharedRecipeText(), u = sharedRecipeURL(); if(!u && !txt) return;
  /* Strip it out of the address bar before doing anything with it: a reload must not import the same
     page a second time, and the link is not ours to keep in a URL people may share onward. */
  try{ ["import","url","text","title"].forEach(k=>A.params.delete(k));
       const q=A.params.toString();
       history.replaceState(null, "", location.pathname + (q?("?"+q):"")); }catch(e){}
  /* v1.90: gated on having a name, not on Firebase. The plan is written through save(), which already
     keeps a local-only install working without a database — so a device that has never been pointed at
     Firebase can still import a recipe. Guarding on `configured` would have refused them for no reason,
     and would have made this whole path untestable, since the suites run local-only by design. */
  /* v3.66: a browser opened by the iPhone Shortcut for the first time asks for a name first; the link waits for it */
  if(!A.me){ try{ sessionStorage.setItem("ml_pendingrecipe", txt || u); }catch(e){} return; }
  openSharedRecipe(u, txt);
}
function takePendingRecipe(){ let u=""; try{ u=sessionStorage.getItem("ml_pendingrecipe")||""; sessionStorage.removeItem("ml_pendingrecipe"); }catch(e){}
  if(/^https?:\/\/\S+$/i.test(u)) openSharedRecipe(u); else if(u){ const m=u.match(/https?:\/\/[^\s"'<>]+/); openSharedRecipe(m ? m[0] : "", u); } }
function openSharedRecipe(u, txt){
  A.optOpen=false; A.listsOpen=false; A.view="plan"; A.planWeek=0;
  A.planAdd = { day:A.dayKey(new Date()), kind:"recipe", name:"", ing:[], rid:"", edit:false, step:"choose", q:"",
              imp:txt ? "paste" : "link", impVal:txt || u, impBusy:false, impErr:"", impFail:null, src:txt ? u : "", pic:"", steps:[], servings:0, slot:"", serves:0, course:"" };
  A.render();
  planImport(txt ? { text:txt.slice(0,7900) } : { url:u });
}
function planImpGo(){
  if(!A.planAdd || A.planAdd.impBusy) return;
  const el=document.querySelector("#paImpVal");
  const v=((el && el.value) || A.planAdd.impVal || "").trim();
  if(!v){ A.planAdd.impErr="Nothing to read yet."; A.render(); return; }
  if(A.planAdd.imp!=="link"){ planImport({ text:v }); return; }
  const m = v.match(/https?:\/\/[^\s"'<>]+/i);   // v3.66: some apps copy a sentence with the link in it
  planImport({ url: m ? m[0] : v });
}
/* v3.70: "Vegan" and "Vegetarian" were read from the ingredients, so they go when an ingredient is added or renamed */
function planDietStill(prev, ing){ const had=new Set((prev.ing||[]).map(x=>planIngNorm(x).name.toLowerCase()));
  return ing.every(x=>had.has(x.name.toLowerCase())) ? prev : Object.assign({}, prev, { diet:[] }); }
/* v3.80 (O: "keep the original, even though we have a new thing, just like go back to original"): r.orig holds, for each part an edit changed, what it
   was before the first change, and nothing else, so an unchanged recipe is no heavier and a later edit never overwrites it. It is part of the recipe: it
   syncs, and is in the backups. A part changed back drops out; with none left the recipe is its original again. What Edit cannot change (the
   photo, the link, the time, the line about it) is not in it, nor is how a row is drawn (v3.79), which is not in the recipe at all. */
const ORIG_OF = { name:r=>String(r.name||"").trim(), ing:r=>(Array.isArray(r.ing)?r.ing:[]).map(planIngNorm).filter(x=>x.name), steps:r=>(Array.isArray(r.steps)?r.steps:[]).map(x=>String(x||"").trim()).filter(Boolean),
  course:r=>recipeCourse(r), servings:r=>+r.servings||4, diet:r=>planDiet(r.diet) };
const origAll = r=>Object.fromEntries(Object.keys(ORIG_OF).map(k=>[k, ORIG_OF[k](r)])), origSame = (a, b)=>JSON.stringify(a)===JSON.stringify(b);
const origHeld = r=>(r && r.orig && typeof r.orig==="object" && !Array.isArray(r.orig)) ? r.orig : null;
/* the recipe as it first was, or null when it still is */
function planOriginal(r){ const o=origHeld(r); return o && Object.keys(o).length ? origAll(Object.assign({}, r, o)) : null; }
function planOrigKeep(prev, next){ if(!prev.id) return next; const was=origAll(Object.assign({}, prev, origHeld(prev)||{}));
  if(was.diet.length && origSame(was.ing, ORIG_OF.ing(next))) next=Object.assign({}, next, { diet:was.diet });   // the same ingredients again: what they were found to be holds again
  const now=origAll(next), o={}; Object.keys(was).forEach(k=>{ if(!origSame(was[k], now[k])) o[k]=was[k]; });
  return Object.keys(o).length ? Object.assign({}, next, { orig:o }) : next; }
function planCommitAdd(saveOnly, sure){   // v3.66: saveOnly === true keeps the recipe without planning it (the button's click event is not that)
  if(!A.planAdd) return;
  const nm=(A.planAdd.name||"").trim();
  const ing=(A.planAdd.ing||[]).map(planIngNorm).filter(x=>x.name);
  if(!nm){ if(A.planAdd.edit){ A.showToast("A recipe needs a name."); return; }   // v3.70: nothing typed is lost over an empty name
    A.planAdd=null; A.render(); return; }
  const day=A.planAdd.day;
  if(!sure && !A.planAdd.edit && saveOnly!==true && saveOnly!=="keep"){ planOnce(day, { rid:A.planAdd.rid, name:nm }, ()=>planCommitAdd(saveOnly, true)); return; }   // v4.07
  if(A.planAdd.web && A.planAdd.web.kept) A.planAdd.web.kept();   // js/recipes.js: the page it was read from
  if(A.planAdd.kind==="recipe"){
    /* v1.84: editing writes back to the recipe and stops — the days that reference it show its name
       through recipeById(), so every day it is on follows the rename without touching their entries. */
    /* v2.01: both paths used to rebuild the recipe as { id, name, emoji, ing } — the fixed-shape trap
       (see writePlan / planIngNorm), which would silently drop servings, src and steps. Start from the
       existing recipe so an edit that did not re-import keeps its source, method and servings. */
    const rid = A.planAdd.rid || ("pr"+Date.now().toString(36));
    const prev = recipeById(rid) || {};
    planSaveRecipe(planOrigKeep(prev, { id:rid, name:nm, emoji:"", ing, servings: A.planAdd.servings || prev.servings || 4,
                     src: A.planAdd.src || prev.src || "",
                     pic: planPicOk(A.planAdd.pic) ? A.planAdd.pic : (A.planAdd.src && A.planAdd.src!==prev.src ? "" : (planPicOk(prev.pic) ? prev.pic : "")),   // v3.61
                     ...(prev.ph && !(A.planAdd.src && A.planAdd.src!==prev.src) ? { ph:prev.ph } : {}),   // v3.68: its bigger picture, while the link is the same
                     steps: A.planAdd.edit ? (A.planAdd.steps||[]).map(x=>String(x||"").trim()).filter(Boolean) : (A.planAdd.steps && A.planAdd.steps.length) ? A.planAdd.steps : (prev.steps||[]),
                     course: A.planAdd.course || prev.course || guessCourse(nm),   // v2.05
                     ...(prev.cooked ? { cooked:prev.cooked } : {}),   // v3.88: the day it was last cooked, from Cook view
                     ...(prev.quick ? { quick:prev.quick } : {}),   // v3.67: "30 minutes or less", as answered in Fill my week
                     ...planExtrasKept(A.planAdd.read ? A.planAdd : planDietStill(prev, ing)),   // v3.66
                     ...(typeof A.planAdd.cuisine==="string" ? { cuisine:A.planAdd.cuisine } : typeof prev.cuisine==="string" ? { cuisine:prev.cuisine } : {}),   // v3.98
                     ...(c=>c.length ? { cols:c } : {})(!A.planAdd.edit && Array.isArray(A.planAdd.cols) ? A.planAdd.cols : recipeColls(prev)),   // v4.05
                     ...(prev.lib ? { lib:prev.lib } : {}) }));   // v3.65: an edited library recipe stays linked to it, so it isn't saved twice
    if(A.planAdd.big) planKeepBig(rid, A.planAdd.big).catch(()=>{});
    if(A.planAdd.edit){ A.planAdd=null; A.render(); return; }
    if(saveOnly==="keep"){ A.planAdd=null; return; }   // v3.86: js/recipes.js goes on with it
    if(saveOnly===true){ A.planAdd=null; A.render(); A.showToast(A.tf("Saved “{x}”", { x:nm.slice(0,40) })); return; }
    planAddEntry(day, { id:"pe"+Date.now().toString(36), kind:"recipe", name:nm, emoji:"", rid,
                        slot: A.planAdd.slot||"", serves: A.planAdd.serves||(A.planAdd.kind==="recipe" ? cookFor() : 0) });
  } else {
    planAddEntry(day, { id:"pe"+Date.now().toString(36), kind:"food", name:nm,
                        emoji:A.planAdd.emoji||"", cat:A.planAdd.cat||"", slot: A.planAdd.slot||"" });
  }
  if(A.planAdd.swap || A.planAdd.pick) A.planSwapEnd(day, A.planAdd.swap);
  const next=A.planAdd.seq ? A.dinnerAfter(day) : ""; A.planAdd=null;
  if(next) A.planPickFor(next, true); else A.render();   // v4.11: Single meal goes on to the next day without a dinner
}
function planRemove(id){ const it=A.state.items.find(i=>i.id===id); if(!it) return; playPlan(false);
  A.state.baTomb = A.state.baTomb || {};
  if(!A.state.buyAgain.some(b=>A.baKey(b)===A.baKey(it))){   // v2.68: the note is part of a Regular's key
    delete A.state.baTomb[A.baKey(it)];
    A.state.buyAgain.push({name:it.name,cat:it.cat,qty:it.qty||1,weight:it.weight||"",sub:it.sub||"",note:it.note||"",where:it.where||"",...(it.ph?{ph:it.ph}:{}),ts:Date.now()}); A.histLog("regadd", it.name); }   // v2.96 PHOTOS hook: ph
  A.histLog("rm", it.name);
  A.state.items = A.state.items.filter(i=>i.id!==id); A.save(); A.render(); }
/* A18 ✨ Smart add — planning-mode AI parse → preview → confirm.
   Calls the server-side /api/parse (Groq); the API key never touches the client. */
// B3 recipe-shaped input (steps / servings / cooking verbs) routes to /api/recipe so servings scale
function looksLikeRecipe(t){
  const s=(t||"").toLowerCase();
  if(/\bserves?\s+\d/.test(s)) return true;
  const steps=/(preheat|bake|roast|simmer|whisk|knead|combine|saut|\bfry\b|\bboil\b|marinat|garnish|drain|dough|batter|\boven\b|\bmin(ute)?s?\b|°|degrees|tbsp|tsp|tablespoon|teaspoon)/;
  const lines=(t||"").split(/\n/).filter(l=>l.trim()).length;
  return steps.test(s) && lines>=3;
}
function recipeScale(delta){
  if(!A.smartServings) return;
  const t=Math.max(1,Math.min(99,(A.smartServings.target||A.smartServings.src)+delta));
  A.smartServings.target=t;
  applyServingsScale();
  A.renderSmart();
}
/* v2.01: the scaling itself, without a render — the plan's review sheet applies an entry's servings
   once on the way in. Weights scale too (scaleAmt keeps the unit). */
function applyServingsScale(){
  if(!A.smartServings) return;
  const f=A.smartServings.target/A.smartServings.src;
  /* An amount carries the scale on its own: "1 kg" at double servings is "2 kg", and the count stays
     1 — scaling both showed "2× 2 kg", four kilos. Only a row without an amount scales its count. */
  for(const it of A.smartItems){ const b=(it.baseQty!=null?it.baseQty:it.qty);
    if(it.baseWeight){ it.weight=A.scaleAmt(it.baseWeight, f); it.qty=b; }
    else it.qty=Math.max(1,Math.round(b*f)); }
}
/* ==== end of the gathered functions ==== */


/* start-up: the initial values that read the phone or the app, and the loose statements, in their original order */
export function boot(app){ A = app;
  document.addEventListener("click", e=>{ const b=e.target && e.target.closest ? e.target.closest("[data-ptimer]") : null; if(b) timerTap(b); if(planTimersAwake()) A.alarm.alarmReady(); });      // v3.66: one listener, so a redraw never loses it
  document.addEventListener("visibilitychange", ()=>{ if(!document.hidden && planTimersAwake()) A.alarm.alarmWake(); });
}

export {cookFor, setCookFor, COOK_MAX, addServes, planSized, ingWas, writePlan, weekKeysOf, planOnce, twiceHTML, wireTwice, planWeekOf, ingCatId, planDiet, planIngScaled, planIngAmt, planWords, planSaved, planUnsave, planResave, planOriginal, stepAmtOn, setStepAmt, planStepsHTML, planIngNote, planReuseHas, planIngListHTML, VIA, socialIcon, slotPicker, coursePicker, guessCourse, planDynHTML, planFillDays, planSetQuick, planPicBackfill, recipeCourse, planWeekRows, planWeekStatus, planMealSent, planRecipeStats, planWeekKeys, applyServingsScale, ingSort, looksLikeRecipe, mealSlotsOn, planAddRecipeTo, planAddSheet, planApplySaved, planClearWeek, planCommitAdd, planCopyWeek, planData, planDeleteRecipe, planDeleteSaved, planEntries, planImpDish, planImpGo, planImpKeep, planImpPaste, planImport, planPicOk, planIngFromText, planIngNorm, planMoveEntry, planNoteSent, planRemove, planRemoveEntry, planSaveRecipe, planSaveWeek, planShrinkImage, planQuickAdd, planMins, planIngRow, planSearchMessage, planUpdateEntry, planWeekCount, planWeekSheet, planWeekToList, playPlan, recipeById, recipeScale, refreshPlanDyn, setIngSort, setMealSlots, takeSharedRecipe, weekLabel, weekStart, wirePlanDyn, planExtrasKept, planIsWater, planStepHTML, takePendingRecipe, planSameAnswer, planSameParts, planCooked, planCookStep, planTimersIn};
