/* Sliding a row, and moving a planned meal by holding it (v4.11; O, from the mock-up "Market List all changes": a long slide fills up, a meal is dropped on
   the day). On Week and in the Recipes list. A short slide shows the button, a tap on it does it; past half the row the colour takes over and letting go
   does it; sliding back changes your mind. Held for as long as a hold takes anywhere in the app, a planned meal lifts and follows the finger to another day.
   The row takes sideways moves only (touch-action: pan-y), so the page keeps its own scroll; a slide that starts within 26 px of the left edge is left alone:
   that is the iPhone's own way back. What a button does is the app's (A.slideDo), so nothing here writes. A redraw while a finger is down would take the row
   away from under it: render() asks slideBusy() and waits. */
let A = null;
const HOLD = 450, FAR = .55, EDGE = 26, $$ = (q, e) => [...e.querySelectorAll(q)];
let g = null, h = null, dg = null, mute = 0, due = false, t0 = 0, firing = false;
const ICON = { swap:() => svg('<path d="M4 8.500h13M13.500 5l3.500 3.500-3.500 3.500M20 15.500H7M10.500 12L7 15.500l3.500 3.500"/>'), add:() => A.CART_SVG, plan:() => A.CAL_NAV_SVG, arch:() => svg('<rect x="3.500" y="4.500" width="17" height="4.500" rx="1.500"/><path d="M5.500 9v8.500a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V9M10 13h4"/>'), save:() => svg('<path d="M6 3.500h12v17l-6-4.600-6 4.600z"/>'), rm:() => svg('<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 12.500h9l1-12.500M10.500 11v5M13.500 11v5"/>') };
const svg = p => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const NAME = { swap:"Swap", add:"Add to list", plan:"Plan", arch:"Archive", save:"Save", rm:"Remove" };

/* `front` in a row that slides. l and r are the actions behind it, from the row's outer edge inwards: the outermost is the one a long slide does.
   They are out of the reach of a screen reader and of the keyboard until shown: the same things are on the recipe's or the meal's page. */
export function slideRow(front, key, l, r, attrs){ const bt = (k, on) => `<button type="button" tabindex="-1" class="sl-${k}${on ? " prm" : ""}" data-slact="${k}|${key}">${ICON[k]()}<span>${k==="plan" ? A.tf("Plan {x}", { x:"" }).trim() : A.t(NAME[k])}</span></button>`;
  const w = a => a.length===1 ? 92 : a.length*78, side = (a, c) => a.length ? `<div class="slac ${c}" aria-hidden="true" style="width:${w(a)}px">${(c==="l" ? a : a.slice().reverse()).map(k=>bt(k, k===a[0])).join("")}</div>` : "";
  return `<div class="slrow" data-l="${l.length ? w(l) : 0}" data-r="${r.length ? w(r) : 0}" ${attrs || ""}>${side(l, "l")}${side(r, "r")}<div class="slfg">${front}</div></div>`; }

const side = s => s.classList.contains("ol") ? 1 : s.classList.contains("or") ? -1 : 0;
function setRow(s, o){ const l = +s.dataset.l, r = +s.dataset.r; if(o>0 && !l || o<0 && !r) o = 0;
  s.classList.remove("dr", "hot", "far"); $$(".slac", s).forEach(a=>{ a.style.width = (a.classList.contains("l") ? l : r)+"px"; });
  s.classList.toggle("ol", o>0); s.classList.toggle("or", o<0); s.querySelector(".slfg").style.transform = o ? `translateX(${o>0 ? l : -r}px)` : ""; }
export function slideClose(x){ $$(".slrow.ol, .slrow.or", A.app).forEach(s=>{ if(s!==x) setRow(s, 0); }); }
/* never longer than a gesture can take, so a lost pointerup can't keep the page from redrawing */
export function slideBusy(){ if(!(dg || firing || (g && g.on))) return false; if(Date.now()-t0 > 20000){ stop(); return false; } due = true; return true; }
function rest(){ if(due && !dg && !firing && !(g && g.on)){ due = false; A.render(); } }
function stop(){ if(h){ clearTimeout(h.t); h = null; } if(dg) drop(false); if(g && g.s.isConnected) setRow(g.s, 0); g = null; firing = false; }

function fire(s, o){ const b = s.querySelector(o>0 ? ".l .prm" : ".r .prm"), act = b.dataset.slact, out = /^(rm|arch)\|/.test(act), W = s.clientWidth;
  s.classList.remove("dr", o>0 ? "or" : "ol"); s.classList.add("hot", "far", o>0 ? "ol" : "or"); s.querySelector(o>0 ? ".slac.l" : ".slac.r").style.width = "100%"; s.querySelector(".slfg").style.transform = `translateX(${o*W}px)`;
  firing = true; t0 = Date.now(); mute = Date.now()+650; A.vibrate(10);
  setTimeout(()=>{ if(!out && s.isConnected) setRow(s, 0); setTimeout(()=>{ firing = false; due = false; go(act); }, out ? 0 : 180); }, out ? 200 : 300); }
function go(act){ const i = act.indexOf("|"); A.slideDo(act.slice(0, i), act.slice(i+1)); }

function down(e){ if(e.button>0 || !e.isPrimary || firing) return; const s = e.target.closest(".slrow"); if(!s){ if(!e.target.closest(".toast")) slideClose(); return; }
  if(!e.target.closest(".slfg")) return; const x0 = e.clientX, o = side(s);
  if(x0>EDGE) g = { s, x:x0, y:e.clientY, b0: o>0 ? +s.dataset.l : o<0 ? -s.dataset.r : 0, id:e.pointerId, on:false, dx:0, hot:false };
  if(!o) slideClose(s);
  if(s.dataset.drag && x0>EDGE && !o) h = { x:x0, y:e.clientY, id:e.pointerId, t:setTimeout(()=>{ const q = h; h = null; g = null; if(q && s.isConnected) lift(s, q); }, HOLD) }; }
function move(e){ if(h && Math.hypot(e.clientX-h.x, e.clientY-h.y)>9){ clearTimeout(h.t); h = null; }
  if(dg){ if(e.pointerId===dg.id){ dg.mx = e.clientX; dg.my = e.clientY; aim(); } return; }
  if(!g || e.pointerId!==g.id) return; if(!g.s.isConnected){ g = null; return; }
  if(!g.on){ const dx = e.clientX-g.x, dy = e.clientY-g.y; if(Math.abs(dx)<8 && Math.abs(dy)<8) return; if(Math.abs(dy)>=Math.abs(dx)){ g = null; return; }
    g.on = true; t0 = Date.now(); g.dx = g.b0; g.x = e.clientX; const q = A.app.getBoundingClientRect(); g.rt = Math.max(150, q.right-g.x-16); g.lf = Math.max(150, g.x-q.left-16); g.s.classList.add("dr"); try{ g.s.setPointerCapture(e.pointerId); }catch(x){} return; }
  const s = g.s, l = +s.dataset.l, r = +s.dataset.r, W = s.clientWidth, mv = e.clientX-g.x; let v = g.b0+mv;
  /* past the button the row runs a little ahead of the finger, so it is all the way across before the finger reaches the edge of the glass */
  const s1 = Math.sign(v), n = Math.min(s1>0 ? l : r, s1*g.b0>0 ? s1*g.b0 : 78), k = Math.abs(v), av = (s1>0 ? g.rt : g.lf)-(g.b0*s1>0 ? 0 : n), left = W-n;
  if(n && k>n && mv*s1>0 && av<left) v = s1*(n+(k-n)*left/Math.max(50, av));
  if(v>0 && !l || v<0 && !r) v *= .15; v = Math.max(-W, Math.min(W, v)); g.dx = v;
  s.classList.toggle("ol", v>0 && !!l); s.classList.toggle("or", v<0 && !!r); const own = v>0 ? l : r, sd = s.querySelector(v>0 ? ".slac.l" : ".slac.r"), hot = !!own && Math.abs(v)>W*FAR;
  s.classList.toggle("far", Math.abs(v)>own+10); if(sd) sd.style.width = Math.max(own, Math.abs(v))+"px"; s.querySelector(".slfg").style.transform = `translateX(${v}px)`;
  if(hot!==g.hot){ g.hot = hot; s.classList.toggle("hot", hot); if(hot) A.vibrate(10); } }
function up(e){ if(h){ clearTimeout(h.t); h = null; } if(dg){ if(e.pointerId===dg.id) drop(e.type==="pointerup"); return; }
  if(!g || e.pointerId!==g.id) return; const q = g; g = null; if(!q.on) return; mute = Date.now()+350; if(!q.s.isConnected){ rest(); return; }
  if(q.hot && e.type==="pointerup"){ fire(q.s, q.dx>0 ? 1 : -1); return; }
  const f = q.dx-q.b0; setRow(q.s, q.b0 ? (q.b0>0 ? (f<-30 ? 0 : 1) : (f>30 ? 0 : -1)) : q.dx>44 ? 1 : q.dx<-44 ? -1 : 0); rest(); }

/* ── a planned meal, held: it lifts off its day and follows the finger; the day under it is where it will land ── */
const days = () => $$(".planday[data-day]", A.app);
function lift(s, q){ const [day, id] = s.dataset.drag.split("|"), b = s.getBoundingClientRect(), n = document.createElement("div"), pic = s.querySelector(".pcpic"), nm = s.querySelector(".pcname");
  t0 = Date.now(); mute = Date.now()+400; A.vibrate(15); slideClose();
  n.className = "slift"; n.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px`; n.innerHTML = `${pic ? pic.outerHTML : ""}<span><b></b><small role="status">${A.t("Drag it to a day")}</small></span>`; n.querySelector("b").textContent = nm ? nm.textContent : "";
  document.body.append(n); s.classList.add("gone"); document.documentElement.classList.add("sldrag");
  dg = { id:q.id, s, day, meal:id, n, x:q.x, y:q.y, mx:q.x, my:q.y, to:null, tm:setInterval(()=>{ if(!dg) return; const H = innerHeight, top = topH(), u = dg.my, v = u<top+54 ? -7 : u>H-140 ? 7 : 0; if(v){ scrollBy(0, v); aim(); } }, 16) }; aim(); }
const topH = () => { const t = document.getElementById("topfix"); return t ? t.getBoundingClientRect().bottom : 56; };
function aim(){ const y = dg.my; dg.n.style.transform = `translate(${(dg.mx-dg.x)*.35}px,${y-dg.y}px) scale(1.03)`; let f = null;
  if(y>topH()) days().forEach(e=>{ const q = e.getBoundingClientRect(); if(y>=q.top && y<q.bottom) f = e; });
  const d = f ? f.dataset.day : null; if(d===dg.to && dg.said) return; dg.said = true; dg.to = d; days().forEach(e=>e.classList.toggle("slover", e===f && d!==dg.day));
  const last = f && d!==dg.day ? $$(".pcname", f).pop() : null, name = d && new Date(d+"T00:00:00").toLocaleDateString(A.dateLoc(), { weekday:"long" });
  dg.n.querySelector("small").textContent = !d ? A.t("Let go to leave it where it was") : d===dg.day ? A.t("Drag it to a day") : last ? A.tf("To {d}, after {x}", { d:name, x:last.textContent }) : A.tf("To {d}", { d:name }); }
function drop(ok){ const q = dg; dg = null; clearInterval(q.tm); q.n.remove(); mute = Date.now()+350; document.documentElement.classList.remove("sldrag"); days().forEach(e=>e.classList.remove("slover")); if(q.s.isConnected) q.s.classList.remove("gone");
  if(ok && q.to && q.to!==q.day){ due = false; A.slideMove(q.day, q.meal, q.to); } else rest(); }

export function boot(app){ A = app; const root = A.app; if(!root) return;
  root.addEventListener("pointerdown", down); document.addEventListener("pointermove", move); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
  /* while a meal is held the page must not scroll with the finger; only on its own row, so scrolling anywhere else stays as light as it is */
  root.addEventListener("touchstart", e=>{ const s = e.target.closest && e.target.closest(".slrow[data-drag]"); if(!s) return;
    const mv = x=>{ if(dg && x.cancelable) x.preventDefault(); }, end = ()=>{ ["touchend", "touchcancel"].forEach(k=>s.removeEventListener(k, end)); s.removeEventListener("touchmove", mv); };
    s.addEventListener("touchmove", mv, { passive:false }); ["touchend", "touchcancel"].forEach(k=>s.addEventListener(k, end)); }, { passive:true });
  root.addEventListener("contextmenu", e=>{ if(e.target.closest(".slrow")) e.preventDefault(); });
  /* the tap that ends a slide or a hold is not a tap; one on a row that is open closes it */
  root.addEventListener("click", e=>{ const s = e.target.closest(".slrow"); if(!s) return; const b = e.target.closest("[data-slact]");
    if(Date.now()<mute){ e.preventDefault(); e.stopPropagation(); return; }
    if(b){ e.stopPropagation(); setRow(s, 0); go(b.dataset.slact); return; }
    if(side(s)){ e.preventDefault(); e.stopPropagation(); setRow(s, 0); } }, true); }
