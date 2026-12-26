/* Market List — the three ways to add, round the + (the household, 26 December 2026: "I want f2 with type, talk, photo in that order starting
   from the bottom"). A press on the round + opens three buttons on a curve round it: the first level with the +, the second between, the third
   straight above. No imports: the app passes in its words, drawings and what each way does.

   The fan is laid on a copy of the bar's own box (.fanbar: the same classes, nothing painted), so the stylesheet puts its × exactly on the + and
   nothing is measured (lesson 104). It lives in <body>, like the add sheet, so a change from another phone redraws the page under it.

   Two preferences of this phone, so in both APP_EXCLUDE lists: ml_addside ("l" or "r", the side the + and the fan are on) and ml_addorder. */

export const ADD_WAYS = ["type", "talk", "photo"];
function ls(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function put(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }

export function addSide(){ return ls("ml_addside") === "l" ? "l" : "r"; }
export function setAddSide(v){ put("ml_addside", v === "l" ? "l" : "r"); }
/* every way once, whatever was stored */
export function addOrder(raw){ const a = String((raw === undefined ? ls("ml_addorder") : raw) || "").split(",").filter((k, i, all) => ADD_WAYS.includes(k) && all.indexOf(k) === i);
  return a.concat(ADD_WAYS.filter(k => !a.includes(k))); }
export function addOrderUp(k){ const a = addOrder(), i = a.indexOf(k); if(i > 0){ a.splice(i, 1); a.splice(i - 1, 0, k); put("ml_addorder", a.join(",")); } }

let box = null, back = null;
export function fanIsOpen(){ return !!box; }
export function closeFan(){ if(!box) return; box.remove(); box = null; document.removeEventListener("keydown", onKey, true);
  const p = back && document.getElementById(back); if(p) try{ p.focus({ preventScroll:true }); }catch(e){} back = null; }
function onKey(e){ if(!box) return;
  if(e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); closeFan(); return; }
  if(e.key !== "Tab") return;   // the page behind stays out of reach
  const b = [...box.querySelectorAll(".fanbar button")], i = b.indexOf(document.activeElement); e.preventDefault();
  b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); }
/* o: { t, from (id of the +), icons:{type,talk,photo,x}, act:{type,talk,photo} } — each act runs inside the tap: an iPhone opens the keyboard and
   the photo menu only for a tap */
export function openFan(o){ if(box) return;
  const L = { type:o.t("Type"), talk:o.t("Talk"), photo:o.t("Photo") }, d = document.createElement("div");
  d.className = "addfan"; d.id = "addFan"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", o.t("Add items"));
  d.innerHTML = `<div class="fandim" id="fanDim"></div><div class="bottomnav withplus fanbar${addSide() === "l" ? " plusl" : ""}">`
    + addOrder().map((k, i) => `<button class="fanb fan${i}" data-way="${k}">${o.icons[k]}<span>${L[k]}</span></button>`).join("")
    + `<button class="navplus fanx" id="fanX" aria-label="${o.t("Close")}">${o.icons.x}</button></div>`;
  document.body.appendChild(d); box = d; back = o.from || null; document.addEventListener("keydown", onKey, true);
  d.querySelector("#fanDim").onclick = closeFan; d.querySelector("#fanX").onclick = closeFan;
  d.addEventListener("touchmove", e => e.preventDefault(), { passive:false });
  d.querySelectorAll("[data-way]").forEach(b => { b.onclick = () => { const k = b.dataset.way; back = null; closeFan(); o.act[k](); }; });
  const f = d.querySelector(".fan0"); if(f) f.focus({ preventScroll:true }); }
