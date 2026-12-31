/* Market List — what the round + opens, on Shop and on Plan (O, 27 December 2026: the column, in cream, "add advance setting to be able to change color
   scheme and ordering of the choices. I like the hold press providing one quick choice … Change the shop too"). A press on the + stands the ways above it,
   each with its word beside it. They turn under the thumb without an end, the next one small and faded at the top; with more than three, dots at the edge say
   which are in view. (O, the same day: "make the type talk photo move on a wheel as well matching the plan page setup".) A press and hold shows the way used last, and letting go opens it; sliding off first opens nothing.
   v4.12 (O: "if user use let's say type, or even if it tap away and type was first, when user come back it should be back first"): each page's + opens on the way that was
   in front: the one pressed, or the one nearest the + when the person tapped away.
   No imports: the app passes in its words, drawings and what each way does.

   It is laid on a copy of the bar's own box (.fanbar: the same classes, nothing painted), so the stylesheet puts its × exactly on the + and nothing is measured
   (lesson 104). It lives in <body>, like the add sheet, so a change from another phone redraws the page under it.

   This phone's own, so in both APP_EXCLUDE lists: ml_addside ("l" or "r"), ml_addorder, 2 and 3 (the order on Shop, on Recipes and on Week), ml_addlast, 2 and 3 (the way
   used last), ml_addfront, 2 and 3 (the way in front when it was closed), ml_addslid (it has been turned once, so the hint goes). ml_addcol, the colours, is a look: a style carries it. */

export const ADD_WAYS = { shop:["type", "talk", "photo"], plan:["type", "talk", "photo"], week:["plan", "list", "din", "occ"] };
export const ADD_COLS = [["cream", "Cream", 1], ["accent", "Accent colour", 1], ["dark", "Dark", 1], ["each", "One each", 5], ["soft", "Soft", 5], ["sunset", "Sunset", 5]];
const ORDER = { shop:"ml_addorder", plan:"ml_addorder2", week:"ml_addorder3" }, LAST = { shop:"ml_addlast", plan:"ml_addlast2", week:"ml_addlast3" }, FRONT = { shop:"ml_addfront", plan:"ml_addfront2", week:"ml_addfront3" };
function ls(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function put(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }

export function addSide(){ return ls("ml_addside") === "l" ? "l" : "r"; }
export function setAddSide(v){ put("ml_addside", v === "l" ? "l" : "r"); }
export function addCol(){ const v = ls("ml_addcol"); return ADD_COLS.some(c => c[0] === v) ? v : "cream"; }
export function setAddCol(v){ put("ml_addcol", v); }
/* every way once, whatever was stored */
export function addOrder(pg, raw){ const all = ADD_WAYS[pg], a = String((raw === undefined ? ls(ORDER[pg]) : raw) || "").split(",").filter((k, i, l) => all.includes(k) && l.indexOf(k) === i);
  if(pg === "week" && a.length && !a.includes("plan")) a.unshift("plan");   // an order kept from before v4.11 has no Plan the week: it is the first
  return a.concat(all.filter(k => !a.includes(k))); }
export function addOrderUp(pg, k){ const a = addOrder(pg), i = a.indexOf(k); if(i > 0){ a.splice(i, 1); a.splice(i - 1, 0, k); put(ORDER[pg], a.join(",")); put(FRONT[pg], a[0]); } }   // the order just set is how it opens next
/* the way used last; before any, the first in the order */
export function addLast(pg){ const v = ls(LAST[pg]); return ADD_WAYS[pg].includes(v) ? v : addOrder(pg)[0]; }

/* the way the + opens on: in front when it was last closed; before that, the one used last, or the first in the order */
export function addFront(pg){ const v = ls(FRONT[pg]); return ADD_WAYS[pg].includes(v) ? v : addLast(pg); }
const used = (pg, k) => { put(LAST[pg], k); put(FRONT[pg], k); };

let box = null, back = null, turnBy = null, shutBy = null;
export function fanIsOpen(){ return !!box; }
export function closeFan(){ if(!box) return; if(shutBy) shutBy(); shutBy = null; box.remove(); box = null; turnBy = null; document.removeEventListener("keydown", onKey, true);
  const p = back && document.getElementById(back); if(p) try{ p.focus({ preventScroll:true }); }catch(e){} back = null; }
function onKey(e){ if(!box) return;
  if(e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); closeFan(); return; }
  if((e.key === "ArrowUp" || e.key === "ArrowDown") && turnBy){ e.preventDefault(); turnBy(e.key === "ArrowUp" ? 1 : -1); return; }
  if(e.key !== "Tab") return;   // the page behind stays out of reach
  const b = [...box.querySelectorAll(".fanbar button:not([aria-hidden])")], i = b.indexOf(document.activeElement); e.preventDefault();
  b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); }

/* a place's distance from the first one, its size and how much of it shows. Places are 74 px apart; the one past the third is small and faded, and the one before
   the first slips behind the + */
const GAP = 74, UP = p => p < 0 ? 52 * p : p <= 2 ? GAP * p : 2 * GAP + 62 * (p - 2), BIG = p => p < 0 ? 1 + .5 * p : p <= 2 ? 1 : 1 - .36 * Math.min(1.2, p - 2),
  SEE = p => Math.max(0, p < 0 ? 1 + 1.4 * p : p <= 2 ? 1 : p <= 3 ? 1 - .4 * (p - 2) : .6 - 2.4 * (p - 3));
const shell = (cls, inner) => { const d = document.createElement("div"); d.className = "addfan fc-" + addCol() + cls;
  d.innerHTML = inner(`<div class="bottomnav withplus fanbar${addSide() === "l" ? " plusl" : ""}">`); return d; };

/* o: { t, from (id of the +), name (what the whole is called), pg ("shop", "plan" or "week": the way pressed is remembered),
   ways:[{ k, face (what is in the circle), word, tag (a count beside the word) }], act(k), x (the +'s drawing), arrows (the hint's), kbd (opened from a keyboard) }
   — act runs inside the tap: an iPhone opens the keyboard and the photo menu only for a tap */
export function openFan(o){ if(box) return;
  if(o.still){ stillFan(o); return; }
  /* the way that was in front comes first, the others follow it round; each keeps its colour (c) */
  const all = o.ways.map((w, i) => Object.assign({}, w, { c:i % 5 })), k0 = Math.max(0, all.findIndex(w => w.k === addFront(o.pg))), ways = all.slice(k0).concat(all.slice(0, k0));
  const n = ways.length, dots = n > 3, hint = dots && !ls("ml_addslid"), W = dots ? ways : ways.concat(ways), m = W.length;   // three go round as two sets of three: the one coming in at the top is also the one going out
  const d = shell(" turns", bar => `<div class="fandim" id="fanDim"></div>${bar}`
    + W.map((w, i) => `<button class="fanb k${w.c}" ${i < n ? `data-way="${w.k}"` : `data-again="${w.k}" aria-hidden="true" tabindex="-1"`} aria-label="${w.word}${w.tag ? ", " + w.tag : ""}">${w.face}<span class="fanw" aria-hidden="true">${w.word}${w.tag ? `<small>${w.tag}</small>` : ""}${w.more ? MORE : ""}</span></button>`).join("")
    + (dots ? ways.map(() => `<i class="fandot"></i>`).join("") : "")
    + (hint ? `<p class="fantip once" style="--at:4">${o.arrows}${o.t("Slide for more")}</p>` : "")
    + `<button class="navplus fanx" id="fanX" aria-label="${o.t("Close")}">${o.x}</button></div>`);
  d.id = "addFan"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.tabIndex = -1; d.setAttribute("aria-label", o.name);
  const B = [...d.querySelectorAll(".fanb")], D = [...d.querySelectorAll(".fandot")];
  let rot = 0, goal = 0, raf = 0, drag = null, spunAt = -1e9;
  const at = i => ((i + rot + .75) % m + m) % m - .75;
  const lay = () => { B.forEach((b, i) => { const p = at(i), s = SEE(p); b.style.setProperty("--up", UP(p).toFixed(1) + "px"); b.style.setProperty("--big", BIG(p).toFixed(3)); b.style.opacity = s; b.classList.toggle("far", s < .2); if(D[i]) D[i].classList.toggle("on", p > -.4 && p < 2.4); }); };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const glide = (to, ms) => { goal = to; cancelAnimationFrame(raf); if(calm){ rot = to; lay(); return; } const from = rot, t0 = performance.now();
    const f = now => { const k = Math.min(1, Math.max(0, (now - t0) / ms)); rot = from + (to - from) * (1 - (1 - k) ** 3); lay(); if(k < 1 && box === d) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
  const slid = () => { if(!ls("ml_addslid")) put("ml_addslid", "1"); const p = d.querySelector(".fantip.once"); if(p) p.remove(); };
  D.forEach((e, i) => e.style.setProperty("--i", i)); lay();
  document.body.appendChild(d); box = d; back = o.from || null; document.addEventListener("keydown", onKey, true);
  d.querySelector("#fanDim").onclick = closeFan; d.querySelector("#fanX").onclick = closeFan;
  shutBy = () => { const i = ((-Math.round(goal)) % n + n) % n; if(i) put(FRONT[o.pg], ways[i].k); };   // tapped away: what it was turned to
  d.addEventListener("touchmove", e => e.preventDefault(), { passive:false }); d.oncontextmenu = e => e.preventDefault();
  B.forEach(b => { b.onclick = () => { const k = b.dataset.way || b.dataset.again; shutBy = null; used(o.pg, k); back = null; closeFan(); o.act(k, o.kbd); }; });
  turnBy = k => { slid(); glide(Math.round(rot) + k, 230); };
  /* a slide anywhere turns them; the tap that a slide ends with presses nothing */
  d.onpointerdown = e => { if(drag || e.button) return; cancelAnimationFrame(raf); drag = { id:e.pointerId, y0:e.clientY, y:e.clientY, at:e.timeStamp, v:0, on:false }; };
  d.onpointermove = e => { if(!drag || e.pointerId !== drag.id) return;
    if(!drag.on){ if(Math.abs(e.clientY - drag.y0) < 8) return; drag.on = true; slid(); try{ d.setPointerCapture(e.pointerId); }catch(_){} }
    const by = (drag.y - e.clientY) / GAP, ms = Math.max(1, e.timeStamp - drag.at); rot += by; goal = rot; drag.v = drag.v * .5 + by / ms * .5; drag.y = e.clientY; drag.at = e.timeStamp; lay(); };
  const end = e => { if(!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; if(!g.on){ glide(Math.round(rot), 160); return; } spunAt = performance.now();
    glide(Math.round(rot + (e.timeStamp - g.at > 90 ? 0 : Math.max(-.0133, Math.min(.0133, g.v)) * 170)), 260); };
  d.onpointerup = end; d.onpointercancel = end;
  d.addEventListener("click", e => { if(e.detail && performance.now() - spunAt < 350){ e.stopPropagation(); e.preventDefault(); } }, true);
  d.addEventListener("focusin", e => { const i = B.indexOf(e.target); if(i < 0 || drag) return; const p = at(i); if(p < -.4 || p > 2.4) glide(Math.round(rot) + (p < 0 ? 1 : 2 - Math.round(p)), 160); });
  (o.kbd && B[0] || d).focus({ preventScroll:true }); }   // a finger needs no ring round the first one; a keyboard starts on it

/* v4.11: what a way opens in its place (Plan the week, on Week): all of them at once, closer together, nothing to turn, with the way back nearest the thumb.
   o: as for openFan, with back(), and a way can carry cls "del" (red) */
const MORE = `<svg class="fanmore" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`, BACK = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`;
function stillFan(o){ const step = Math.min(68, Math.max(50, (innerHeight - 190) / o.ways.length)), at = i => `style="--up:${(i * step).toFixed(1)}px;--big:${(Math.min(1, (step - 8) / 68)).toFixed(3)}"`;
  const d = shell(" still", bar => `<div class="fandim" id="fanDim"></div>${bar}<button class="fanb fanback" id="fanBack" ${at(0)} aria-label="${o.t("Back")}">${BACK}<span class="fanw" aria-hidden="true">${o.name}</span></button>`
    + o.ways.map((w, i) => `<button class="fanb k${i % 5}${w.cls ? " " + w.cls : ""}" data-way="${w.k}" ${at(i + 1)} aria-label="${w.word}${w.tag ? ", " + w.tag : ""}">${w.face}<span class="fanw" aria-hidden="true">${w.word}${w.tag ? `<small>${w.tag}</small>` : ""}</span></button>`).join("")
    + `<button class="navplus fanx" id="fanX" aria-label="${o.t("Close")}">${o.x}</button></div>`);
  d.id = "addFan"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.tabIndex = -1; d.setAttribute("aria-label", o.name);
  document.body.appendChild(d); box = d; back = o.from || null; document.addEventListener("keydown", onKey, true);
  d.querySelector("#fanDim").onclick = closeFan; d.querySelector("#fanX").onclick = closeFan; d.querySelector("#fanBack").onclick = () => { back = null; closeFan(); o.back(); };
  d.addEventListener("touchmove", e => e.preventDefault(), { passive:false }); d.oncontextmenu = e => e.preventDefault();
  d.querySelectorAll("[data-way]").forEach(b => { b.onclick = () => { back = null; closeFan(); o.act(b.dataset.way); }; });
  (o.kbd && d.querySelector("[data-way]") || d).focus({ preventScroll:true }); }

/* The + itself: a tap opens the column, a hold shows one way and letting go opens that one. A finger is followed by its touch events, on the + it began on: they go on
   coming when a change from another phone redraws the page and takes that + away (pointer events do not), and the lift is still the person's own tap for the keyboard and
   the photo menu. With the touch's own default off, iOS draws no loupe and sends no click after it; a mouse, a keyboard and VoiceOver come through the click.
   o: { t, open(), quick() → { word, face, go() } or null, buzz(), x }; open is told when a keyboard pressed it */
export function wirePlus(b, o){ let h = null, late = -1e9;
  const show = on => { const q = h.q; if(h.peek && h.lit === on) return; if(h.peek) h.peek.remove(); h.lit = on;
    h.peek = shell(" peek", bar => `${bar}<div class="navplus fanpk${on ? " lit" : ""}">${on ? q.face : o.x}</div><p class="fantip" role="status" style="--at:0">${on ? `${o.t("Let go:")} <b>${q.word}</b>` : o.t("Let go to cancel")}</p></div>`);
    document.body.appendChild(h.peek); };
  const down = (x, y) => { if(h || box) return; const r = b.getBoundingClientRect(); h = { x, y, cx:r.left + r.width / 2, cy:r.top + r.height / 2, q:o.quick() };
    if(h.q) h.timer = setTimeout(() => { h.on = true; o.buzz(); box = document.createElement("i"); show(true); }, 450); };   // box: nothing else opens or reloads meanwhile
  const move = (x, y) => { if(!h) return; if(h.on) show(Math.hypot(x - h.cx, y - h.cy) <= 60); else if(Math.hypot(x - h.x, y - h.y) > 12){ clearTimeout(h.timer); h.off = true; } };
  const up = ok => { if(!h) return; const g = h; h = null; clearTimeout(g.timer); if(g.on) box = null; if(g.peek) g.peek.remove(); late = performance.now();
    if(ok && !g.off){ if(!g.on) o.open(); else if(g.lit) g.q.go(); } };
  b.oncontextmenu = e => e.preventDefault();
  b.addEventListener("touchstart", e => { e.preventDefault(); if(e.touches.length > 1){ up(false); return; } down(e.touches[0].clientX, e.touches[0].clientY); }, { passive:false });
  b.addEventListener("touchmove", e => { e.preventDefault(); move(e.touches[0].clientX, e.touches[0].clientY); }, { passive:false });
  b.addEventListener("touchend", e => { e.preventDefault(); up(true); }, { passive:false }); b.addEventListener("touchcancel", () => up(false));
  b.onpointerdown = e => { if(e.pointerType === "touch" || e.button) return; down(e.clientX, e.clientY); const mv = m => move(m.clientX, m.clientY);
    addEventListener("pointermove", mv); addEventListener("pointerup", () => { removeEventListener("pointermove", mv); if(h && !h.on){ clearTimeout(h.timer); h = null; } else up(true); }, { once:true }); };
  b.onclick = e => { if(performance.now() - late < 400) return; if(!box) o.open(!e.detail); }; }
/* a hold's quick choice for a page: the way used last, opened and remembered as a tap on it would be */
export function quickWay(pg, ways, act){ const k = addLast(pg), w = ways.find(x => x.k === k); return w ? { word:w.word, face:w.face, go(){ used(pg, k); act(k); } } : null; }
