/* The + on a recipe's photo (v4.11; O, from the mock-up "Market List all changes": one cream +, opening down on the photo, with Add to list, Plan and Share, the
   same on your own recipes and on ideas; the flag stays). Two across it opens inside its own photo. Three across, in a crossword and in a row that slides there
   is no room on the photo, so it opens over the page, under the + that was pressed. Four across and in the list there is no +: holding does the same there, and
   works at every size, with Save or Collections added where the photo has no flag.
   After it did something, that + is a back arrow for a few seconds; holding any + on a photo takes back the last thing too (undoLast, js/app.js: only what
   the action changed, and only where nothing changed since).
   key: "mine|<id>" or "lib|<id>". What a button does is the app's: A.slideDo and the recipes' own (D.act). */
let A = null, D = null, open = "", turn = "", turnT = 0, over = null, mute = 0, h = null;
const svg = (p, n, w) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
const I = { plus:n => svg("M12 5v14M5 12h14", n, 2.8), x:n => svg("M6 6l12 12M18 6L6 18", n, 2.8), back:n => svg("M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3", n, 2.4),
  add:svg("M3 4h3l3 11h10l1.500-4.500M10 17.600a1.400 1.400 0 1 0 0 2.800a1.400 1.400 0 0 0 0-2.800zM18 17.600a1.400 1.400 0 1 0 0 2.800a1.400 1.400 0 0 0 0-2.800zM16 3v6M13 6h6", 22, 2.1), plan:svg("M6.500 5h11a3 3 0 0 1 3 3v9.500a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM3.500 10h17M8 3v4M16 3v4", 22, 2.1),
  share:svg("M12 15V4M8 7.500L12 3.500l4 4M5 12v8h14v-8", 22, 2.1), save:svg("M6 3.500h12v17l-6-4.600-6 4.600z", 22, 2.1), coll:svg("M6 3.500h12v17l-6-4.600-6 4.600z", 22, 2.1) };
const WORD = { add:"Add to list", plan:"Plan", share:"Share", save:"Save", coll:"Collections" };
const word = k => k==="plan" ? A.tf("Plan {x}", { x:"" }).trim() : A.t(WORD[k]);   // the verb: "Plan" alone is a tab's name, another word in French
const row = (k, key) => `<button type="button" data-tpact="${k}|${A.esc(key)}"><span${word(k).length>13 ? ' class="lg"' : ""}>${word(k)}</span><i aria-hidden="true">${I[k]}</i></button>`;
const acts = (key, all) => ["add", "plan", "share"].concat(all ? [key.startsWith("lib|") ? "save" : "coll"] : []);

/* the + and, two across, what it opened. small: the photo has no room for it */
export function plusHTML(key, name, small){ const on = open===key && !small, back = turn===key;
  return `${on ? `<span class="tpo" role="group" aria-label="${A.esc(name)}">${acts(key).map(k=>row(k, key)).join("")}</span>` : ""}<button type="button" class="rwpin tp${on ? " op" : ""}${back ? " bk" : ""}" data-tp="${A.esc(key)}"${small ? " data-tpsmall" : ""} aria-label="${A.esc(back ? A.t("Take back the last action") : on ? A.t("Close") : A.tf("Add to list, plan or share {x}", { x:name }))}"${back ? "" : ` aria-expanded="${on}"`}>${back ? I.back(small ? 17 : 20) : on ? I.x(20) : I.plus(small ? 17 : 21)}</button>`; }
export const plusOpen = key => open===key;

export function plusReset(){ open = ""; shut(); }
function shut(){ if(!over) return; const o = over; over = null; o.el.remove(); document.removeEventListener("keydown", o.esc, true); window.removeEventListener("scroll", shut, true); if(o.from && o.from.isConnected) try{ o.from.focus({ preventScroll:true }); }catch(e){} }
/* over the page: under the +, or at the photo's corner when it was held */
function column(t, key, all, from){ shut(); const q = t.getBoundingClientRect(), z = from && from.getBoundingClientRect(), W = Math.min(innerWidth, 480), L0 = (innerWidth-W)/2, x = (z ? z.left+z.width/2 : q.right-26)-L0, y = z ? z.top+z.height/2 : q.top+26, list = acts(key, all), n = list.length*54+10, up = y+26+n > innerHeight-14, lf = x < W/2;
  const el = document.createElement("div"); el.className = "tpover"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", nameOf(t));
  el.innerHTML = `<div class="tpdim"></div><div class="tphl" style="left:${q.left}px;top:${q.top}px;width:${q.width}px;height:${q.height}px"></div><div class="tpcol${lf ? " lf" : ""}${up ? " up" : ""}" style="${lf ? `left:${L0+Math.max(8, x-23)}px` : `right:${innerWidth-L0-W+Math.max(8, W-x-23)}px`};${up ? `bottom:${innerHeight-y+26}px` : `top:${y+26}px`}">${list.map(k=>row(k, key)).join("")}</div><button type="button" class="tpx" style="left:${L0+x-20}px;top:${y-20}px" aria-label="${A.t("Close")}">${I.x(20)}</button>`;
  const esc = e => { if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); shut(); return; } if(e.key!=="Tab") return; const b = [...el.querySelectorAll("button")], i = b.indexOf(document.activeElement); e.preventDefault(); b[(i+(e.shiftKey ? -1 : 1)+b.length)%b.length].focus(); };
  over = { el, esc, from }; document.body.append(el); el.oncontextmenu = e=>e.preventDefault(); el.addEventListener("touchmove", e=>e.preventDefault(), { passive:false });
  el.onclick = e => { if(Date.now()<mute) return; const b = e.target.closest("[data-tpact]"); if(b){ over.from = null; shut(); act(b.dataset.tpact); return; } if(e.target.closest(".tpdim, .tpx")) shut(); };
  document.addEventListener("keydown", esc, true); window.addEventListener("scroll", shut, true);
  const f = el.querySelector("[data-tpact]"); if(f) f.focus({ preventScroll:true }); }
const nameOf = t => { const b = t.querySelector(".rwt b"); return b ? b.textContent : ""; };

function act(v){ const i = v.indexOf("|"), k = v.slice(0, i), key = v.slice(i+1), n = A.undoCount(); open = "";
  const now = D.act(k, key) || key;
  if(k!=="plan" && k!=="share" && k!=="coll" && A.undoCount()!==n) turned(now); else if(!over) A.render(); }
/* the + of what was just done takes it back, for as long as the message with Undo is a little fresh */
export function turned(key){ turn = key; clearTimeout(turnT); turnT = setTimeout(()=>{ turn = ""; if(document.querySelector(".rwpin.bk")) A.softRender(); }, 6500); A.render(); }
function takeBack(){ turn = ""; open = ""; clearTimeout(turnT); shut(); A.undoLast(); }

/* one set of listeners for the page, whatever is redrawn */
function click(e){ if(Date.now()<mute){ if(e.target.closest("[data-tp], [data-tphold]")){ e.preventDefault(); e.stopPropagation(); } return; }
  const a = e.target.closest(".tpo [data-tpact]"); if(a){ e.stopPropagation(); act(a.dataset.tpact); return; }
  const b = e.target.closest("[data-tp]"); if(!b){ if(open && !e.target.closest(".toast")){ const pic = e.target.closest(".rwopen"); open = ""; if(pic){ e.preventDefault(); e.stopPropagation(); } A.render(); } return; }
  e.stopPropagation(); const key = b.dataset.tp;
  if(b.classList.contains("bk")){ takeBack(); return; }
  if(b.hasAttribute("data-tpsmall")){ open = ""; column(b.closest(".rwc"), key, false, b); return; }
  open = open===key ? "" : key; A.render(); const n = document.querySelector(`.rwpin.tp[data-tp="${CSS.escape(key)}"]`); if(n) n.focus({ preventScroll:true }); }
/* held as long as a hold takes anywhere in the app: a + takes back, a photo or a row opens what its + would */
function down(e){ if(e.button>0 || !e.isPrimary || over) return; const b = e.target.closest("[data-tp]"); let t = b || e.target.closest("[data-tphold]"); if(!t || e.target.closest(".tpo, .slac, .rwmark")) return;
  const at = b ? "tp" : "tphold", key = t.dataset[at];
  h = { x:e.clientX, y:e.clientY, t:setTimeout(()=>{ h = null; if(!t.isConnected) t = document.querySelector(`[data-${at}="${CSS.escape(key)}"]`); if(!t) return;   /* the page may have been drawn again under the finger */ mute = Date.now()+700; A.vibrate(10); if(b){ takeBack(); return; }
    D.hold(); open = ""; const c = t.matches(".rwc") ? t : t.querySelector(".rwc") || t; column(c, t.dataset.tphold, !c.querySelector(".rwmark"), c.querySelector(".rwpin.tp")); }, 450) }; }
const cancel = e => { if(h && (e.type!=="pointermove" || Math.hypot(e.clientX-h.x, e.clientY-h.y)>9)){ clearTimeout(h.t); h = null; } };
export function boot(app, deps){ A = app; D = deps; const r = document;
  r.addEventListener("click", click, true); r.addEventListener("pointerdown", down, true); addEventListener("pointermove", cancel, { passive:true }); addEventListener("pointerup", cancel); addEventListener("pointercancel", cancel); addEventListener("scroll", ()=>{ if(h){ clearTimeout(h.t); h = null; } }, true);
  r.addEventListener("contextmenu", e=>{ if(e.target.closest("[data-tphold], [data-tp]")) e.preventDefault(); }); }
