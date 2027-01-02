/* One sheet to change something (v4.11; O, from the mock-up "Market List all changes": the sheet of an item on Shop, for everything, with a small picture so you
   see at once what you're changing). It has that sheet's own classes (data-look="edit"), so Advanced look dresses both. What it changes is a draft: Save keeps it in
   one step, with Undo; a tap outside leaves things as they were, as on Shop.
   A kind is what can be changed: a planned meal (here), and what others register with changeKind(): { spec(c) → { id, name, edit, pic, right, note, qty:{ label, n, min, max },
   chips:[{ k, label, value, list:[[value, words, on]] } | { k, value, go }], del }, save(c), del(c), go(c, k) }; c is { kind, key…, d (the draft), open (the chip whose choices show) }. */
import { mealSlotsOn, planData, planEntries, planMins, planMoveEntry, planOnce, planRemoveEntry, planUpdateEntry, planWeekKeys, recipeById, recipeCuisine } from "./plan.js?v=4.14";
let A = null, D = null, c = null; const KIND = {};
export function changeKind(k, o){ KIND[k] = o; }
export function openChange(kind, key, d, quiet){ c = { kind, ...key, d, open:"" }; if(!quiet) A.render(); }
export function changeClose(){ c = null; }
export const changeNow = () => c ? c.kind : "";
export const changeIsOpen = () => !!c;
const NOTE_MAX = 80, notes = s => String(s||"").split(/\s*,\s*/).filter(Boolean);

const cell = (row, label, inner, open) => `<div class="edcell" data-row="${row}"${open ? ' data-open="1"' : ""}>${label===null ? inner : `<div class="editsec edrow"><span class="editsec-l">${label}</span>${inner}</div>`}</div>`;
export function changeHTML(){ if(!c) return ""; const s = KIND[c.kind].spec(c); if(!s){ c = null; return ""; } const d = c.d, id = s.id||"ch";
  const chip = h => h.list ? `<div class="edcell" data-row="${h.k}"${c.open===h.k ? ' data-open="1"' : ""}><button class="editsec" data-chopen="${h.k}" aria-expanded="${c.open===h.k}" aria-label="${A.esc(h.label)}"><span class="editsec-l">${A.esc(h.label)}</span><span class="editsec-v"><span class="edval">${A.esc(h.value)} <span class="editsec-ch" aria-hidden="true">${c.open===h.k ? "▾" : "▸"}</span></span></span></button>${c.open===h.k ? `<div class="edchips">${h.list.map(([v, w, on])=>`<button class="catchip${on ? " on" : ""}" data-chset="${h.k}|${A.esc(v)}" aria-pressed="${!!on}">${A.esc(w)}</button>`).join("")}</div>` : ""}</div>` : "";
  const gos = s.chips.filter(h=>!h.list);
  return `<div class="sheet-bg kbpin" id="${id}Bg" data-chbg><div class="sheet chsheet" id="${id}Sheet" data-look="edit" role="dialog" aria-modal="true" aria-label="${A.esc(s.name)}"><div class="addedit">
    <div class="edtitlerow">${s.pic||""}${s.edit ? `<input id="chName" class="edtitle" value="${A.esc(d.name)}" aria-label="${A.t("Name")}" autocomplete="off" />` : `<h3 class="edtitle">${A.esc(s.name)}</h3>`}${s.right ? `<span class="chright">${A.esc(s.right)}</span>` : ""}</div>
    <div class="edrows">
    ${s.note===false ? "" : cell("note", s.noteLabel||A.t("Note"), `<div class="edchips ednotesel">${notes(d.note).map((x, i)=>`<button class="catchip on" data-chnote="${i}" aria-label="${A.esc(A.tf("Remove {x}", { x }))}">${A.esc(x)}<span class="ednotex" aria-hidden="true">×</span></button>`).join("")}<span class="ednotefree">${A.PENCIL}<input id="chNote" class="edval ednotein" value="" maxlength="${NOTE_MAX}" placeholder="${A.t("Add note")}" aria-label="${A.t("Note")}" autocomplete="off" enterkeyhint="done" /></span></div>`)}
    ${s.qty ? cell("qty", A.esc(s.qty.label)+(s.qty.sub ? `<small class="edsub">${A.esc(s.qty.sub)}</small>` : ""), `<span class="eqty"><button data-chq="-1" aria-label="${A.t("Less")}"${s.qty.n<=s.qty.min ? " disabled" : ""}>−</button><span id="chN">${s.qty.n}</span><button data-chq="1" aria-label="${A.t("More")}">+</button></span>`) : ""}
    ${s.chips.map(chip).join("")}
    </div>
    ${gos.length ? `<div class="edchips edflags">${gos.map(h=>`<button class="flagchip" id="${id}${h.k}" data-chgo="${h.k}">${h.value}</button>`).join("")}</div>` : ""}
    <div class="chfoot"><button class="chdel" id="${id}Del">${A.TRASH}${A.esc(s.del||A.t("Delete"))}</button><button class="chsave" id="${id}Save">${A.t("Save")}</button></div>
  </div></div></div>`; }
function keepNote(){ const i = A.app.querySelector("#chNote"), v = i && i.value.replace(/\s+/g, " ").trim(); if(v){ c.d.note = notes(c.d.note).concat(notes(v)).join(", "); } const n = A.app.querySelector("#chName"); if(n) c.d.name = n.value; }
export function wireChange(){ if(!c) return; const bg = A.app.querySelector("[data-chbg]"); if(!bg) return; const K = KIND[c.kind], s = K.spec(c), all = (q, f) => bg.querySelectorAll(q).forEach(b=>{ b.onclick = ()=>f(b); });
  const redraw = q => { keepNote(); A.render(); const e = q && A.app.querySelector(q); if(e) e.focus({ preventScroll:true }); };
  bg.onclick = e=>{ if(e.target===bg){ c = null; A.render(); } }; bg.onkeydown = e=>{ if(e.key==="Escape"){ e.stopPropagation(); c = null; A.render(); } };
  all("[data-chopen]", b=>{ const k = b.dataset.chopen; c.open = c.open===k ? "" : k; redraw(`[data-chopen="${k}"]`); });
  all("[data-chset]", b=>{ const i = b.dataset.chset.indexOf("|"), k = b.dataset.chset.slice(0, i); c.d[k] = b.dataset.chset.slice(i+1); c.open = ""; redraw(`[data-chopen="${k}"]`); });
  all("[data-chq]", b=>{ const q = s.qty; c.d.n = Math.max(q.min, Math.min(q.max||99, q.n + +b.dataset.chq)); redraw(`[data-chq="${b.dataset.chq}"]`); });
  all("[data-chnote]", b=>{ keepNote(); const l = notes(c.d.note); l.splice(+b.dataset.chnote, 1); c.d.note = l.join(", "); A.render(); });
  const i = bg.querySelector("#chNote"); if(i) i.onkeydown = e=>{ if(e.key==="Enter"){ e.preventDefault(); if(i.value.trim()) redraw("#chNote"); else i.blur(); } };
  all("[data-chgo]", b=>{ keepNote(); const x = c; K.go(x, b.dataset.chgo); });
  const id = s.id||"ch"; bg.querySelector(`#${id}Del`).onclick = ()=>{ const x = c; c = null; K.del(x); }; const sv = bg.querySelector(`#${id}Save`); sv.onpointerdown = e=>e.preventDefault(); sv.onclick = ()=>{ keepNote(); const x = c; c = null; K.save(x); }; }

/* ── a planned meal: how many people, its day, its meal, a note; swap it, open its recipe ── */
const dayWords = k => new Date(k+"T00:00:00").toLocaleDateString(A.dateLoc(), { weekday:"short", day:"numeric", month:"short" }).replace(/\./g, "");
export function openMeal(day, id, quiet){ const e = planEntries(day).find(x=>x.id===id); if(!e) return; const r = e.kind==="recipe" ? recipeById(e.rid) : null;
  openChange("meal", { day, id }, { n:e.serves || (r && r.servings) || 0, day, slot:e.slot||"", note:e.note||"" }, quiet); }
const mealOf = x => { const e = planEntries(x.day).find(y=>y.id===x.id); return e ? { e, r:e.kind==="recipe" ? recipeById(e.rid) : null } : null; };
KIND.meal = {
  spec(x){ const m = mealOf(x); if(!m) return null; const { e, r } = m, d = x.d, L = r && r.lib ? D.libById(r.lib) : null, cu = r ? recipeCuisine(r, L) : "", mins = r ? (L ? L.minutes : Math.round(+r.minutes||0)) : 0, today = A.dayKey(new Date());
    const off = planWeekKeys(0).includes(x.day) ? 0 : A.planWeek, days = [...new Set(planWeekKeys(off).concat(planWeekKeys(off+1), [d.day]))].filter(k=>k>=today || k===d.day).sort();
    return { id:"pp", name:A.cap((r && r.name) || e.name || ""), pic:D.mealPic(r, e), right: r ? [cu ? A.t(cu) : "", mins ? planMins(mins) : ""].filter(Boolean).join(" · ") : A.t("No recipe"),
      qty: r ? { label:A.t("People"), sub:A.tf("The recipe serves {n}.", { n:r.servings||4 }), n:d.n||4, min:1, max:99 } : null,
      chips:[{ k:"day", label:A.t("Day"), value:dayWords(d.day), list:days.map(k=>[k, dayWords(k), k===d.day]) },
        ...(mealSlotsOn() ? [{ k:"slot", label:A.t("Meal"), value:d.slot ? A.t(A.SLOT_LABEL[d.slot]) : A.t("None"), list:Object.keys(A.SLOT_LABEL).map(k=>[k, A.t(A.SLOT_LABEL[k]), k===d.slot]) }] : []),
        { k:"Swap", value:A.t("Swap") }, r ? { k:"Recipe", value:A.t("Recipe") } : { k:"List", value:A.t("Add to list") }] }; },
  save(x){ const m = mealOf(x); if(!m){ A.render(); return; } const { e, r } = m, d = x.d, prev = A.snapState(), nm = A.cap((r && r.name) || e.name || ""), was = e.serves || (r && r.servings) || 0, p = {};
    if(r && d.n!==was) p.serves = d.n; if(d.slot!==(e.slot||"")) p.slot = d.slot; if(d.note!==(e.note||"")) p.note = d.note;
    const go = ()=>{ if(Object.keys(p).length) planUpdateEntry(x.day, x.id, p); if(d.day!==x.day) planMoveEntry(x.day, x.id, d.day);
      if(d.day!==x.day) A.showUndo(prev, A.tf("{x} moved to {d}", { x:nm, d:new Date(d.day+"T00:00:00").toLocaleDateString(A.dateLoc(), { weekday:"long" }) })); else if(Object.keys(p).length) A.showUndo(prev, A.tf("{x} changed", { x:nm })); else A.render(); };
    if(d.day!==x.day){ A.render(); planOnce(d.day, { rid:e.rid, name:nm, not:x.id }, go); } else go(); },
  del(x){ const m = mealOf(x), prev = A.snapState(); if(!m){ A.render(); return; } planRemoveEntry(x.day, x.id); A.showUndo(prev, A.tf("{x} removed", { x:A.cap((m.r && m.r.name) || m.e.name || A.t("Plan")) })); },
  go(x, k){ c = null; if(k==="Recipe") D.openMealRecipe(x.day, x.id); else if(k==="Swap") D.swapMeal(x.day, x.id); else D.mealToList(x.day, x.id); } };

export function boot(app, deps){ A = app; D = deps; }
