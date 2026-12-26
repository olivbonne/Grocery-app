/* Market List — Recipes as a photo wall (v3.68, O's pick of three designs). Your recipes and the library as tall photo cards two
   across; a tap opens the recipe on its own page; the calendar button on a card plans it; and a web search whose results are
   photo cards with a + that adds the recipe in one tap. Planning, saving and reading a recipe stay in js/plan.js; the app's own
   side comes through A — one object (RECIPES_APP) handed to boot(A). */
import { planEntries, planIngListHTML, planMoveHTML, planRemoveHTML, VIA, socialIcon, coursePicker, guessCourse, mealSlotsOn, slotPicker, planAddRecipeTo, planDynHTML, planData, planFactsHTML, planImport, planIngNorm, planIngRow, planMins, planPicBackfill, planPicOk, planQuickAdd, planRecipeStats, planSaveRecipe, planSearchMessage, planStepsHTML, planOriginal, planWeekKeys, playPlan, recipeById, recipeCourse, weekLabel } from "./plan.js?v=3.80";
import { mainOf } from "./fill.js?v=3.80";
let A = null;   // the app's side: set by boot() before anything here runs

/* ── the library's data: sixty recipes, and the photo and credit of each (js/data/, loaded when Recipes is first opened) ──── */
export let LIB = null;
let PHOTOS = {}, libLoading = null, libErr = false;
export function libGet(){ if(LIB) return Promise.resolve(LIB);
  if(!libLoading) libLoading = Promise.all([import("./data/library.js?v=3.80"), import("./data/library-photos.js?v=3.80").catch(()=>({}))])   // without the photos the library still opens
    .then(([m, p])=>{ PHOTOS = p.LIBRARY_PHOTOS || {}; LIB = Array.isArray(m.LIBRARY) ? m.LIBRARY : []; return LIB; }).catch(e=>{ libLoading = null; throw e; });
  return libLoading; }
export function libById(id){ return (LIB||[]).find(r=>r.id===id) || null; }
export function libMine(L){ return L ? (planData().recipes.find(r=>r && r.lib===L.id) || null) : null; }
/* a library recipe becomes one of yours when it is planned or saved — once (lib remembers which), so its ingredients, method and
   link travel with the plan like any recipe, and you can change them */
export function libCopy(L){ return { id:newRid(), name:L.name, emoji:"", ing:L.ing.map(planIngNorm), servings:L.servings||4,
                   src:L.src||"", pic:"", steps:L.steps.slice(), course:L.course||"main", lib:L.id }; }
function newRid(){ return "pr" + Date.now().toString(36) + Math.random().toString(36).slice(2,5); }
function libAdopt(L){ const mine = libMine(L); if(mine) return mine.id; const r = libCopy(L); planSaveRecipe(r); return r.id; }
function libKcal(L){ return L.kcalEst ? A.tf("about {n} kcal", { n:L.kcal }) : A.tf("{n} kcal", { n:L.kcal }); }
const MAINS = [["veg","Vegetarian"],["chicken","Chicken"],["beef","Beef"],["lamb","Lamb"],["pork","Pork"],["fish","Fish & seafood"],["other","Other"]];
const PROTEIN = { chicken:"Chicken", beef:"Beef", lamb:"Lamb", pork:"Pork", fish:"Fish", seafood:"Seafood", vegetarian:"Vegetarian", vegan:"Vegan" };

/* ── what is showing (this visit only) ──────────────────────────────────────────────────────────────────────────────────── */
let src = "mine", mq = "", lq = "", quick = false, light = false;
const F = { mine:{ cuisine:"", course:"", main:"" }, library:{ cuisine:"", course:"", main:"" } };   // v3.71: the three filter menus, for Yours and for the Library
let menuOpen = "";   // which of them is open
let page = null;    // the recipe page: { kind:"lib"|"mine", id, tab }
let daySheet = null;   // Plan on a day: { kind, id, off } — off = the week shown
let W = null;       // the web search: { q, scope:"web"|"tiktok"|"saved", busy, err, from:"web"|"model", asked, res:[{ title, url, site, note, pic, st:""|"busy"|"done"|"err", msg, rid }], run }
export function recipesReset(){ page = daySheet = W = null; }
export function recipesPageOpen(){ return !!page; }

/* ── pictures ───────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const PLATE = `<svg class="ill" viewBox="0 0 48 48" aria-hidden="true"><path class="ib" d="M7 27a17 17 0 0 0 34 0z"/><path class="if" d="M4.500 27h39M16 44h16"/><path class="id" d="M18 21c-3-4 3-6 0-11M25 21c-3-4 3-6 0-11M32 21c-3-4 3-6 0-11"/></svg>`;
/* no photo: the app's own drawing of the dish, else of its first ingredient that has one, else a bowl */
function drawing(name, ing){ let k = A.drawKey(name); for(const x of ing||[]){ if(k) break; k = A.drawKey(planIngNorm(x).name); } return (k && A.illSVG(k)) || PLATE; }
function libPic(id){ const p = PHOTOS[id]; return p ? "/img/library/" + p.f + ".webp" : ""; }
/* one of yours: the library's photo when it came from there, else the bigger picture kept as its own record, else its small one */
function minePic(r){ if(r.lib && libPic(r.lib)) return libPic(r.lib);
  const c = r.ph ? A.photoGet(r.ph) : null; return (c && c.d) || (planPicOk(r.pic) ? r.pic : ""); }
const shown = new Set();   // photos already drawn this visit are drawn at once, so a redraw never blinks
function imgHTML(url, eager){ return `<img src="${A.esc(url)}" alt="" ${eager || shown.has(url) || url.startsWith("data:") ? 'decoding="sync"' : 'loading="lazy" decoding="async"'} />`; }
const SVG = (d, s, w) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const CALPLUS = SVG("M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M12 12.500v5M9.500 15h5", 19, 2), PLUS = SVG("M12 5v14M5 12h14", 19, 2.6), TICK = SVG("M5 12.500l4.500 4.500L19 7.500", 19, 2.8), BACK = SVG("M15 5l-7 7 7 7", 21, 2.4);

/* a card: a photo with the name and one line on it. The whole card is the button; the round one on the corner is the second. */
function cardHTML(o){ const art = o.pic ? imgHTML(o.pic) : `<span class="rwart" aria-hidden="true">${drawing(o.name, o.ing)}</span>`;
  return `<div class="rwc${o.pic?"":" none"}${o.cls?" "+o.cls:""}"><button class="rwopen" ${o.open}>${art}<span class="rwt"><b>${A.esc(o.name)}</b>${o.sub?`<small>${A.esc(o.sub)}</small>`:""}${o.msg?`<small class="rwmsg">${A.esc(o.msg)}</small>`:""}</span></button>${o.tag?`<span class="rwtag">${o.tag}</span>`:""}${o.logo?`<span class="rwlogo">${o.logo}</span>`:""}${o.pin||""}</div>`; }
function pinHTML(attr, icon, label, cls){ return `<button class="rwpin${cls?" "+cls:""}" ${attr} aria-label="${A.esc(label)}">${icon}</button>`; }

/* ── your recipes ───────────────────────────────────────────────────────────────────────────────────────────────────────── */
function dayName(k, long){ return new Date(k+"T00:00:00").toLocaleDateString(A.dateLoc(),{ weekday:long===false?"short":"long" }).replace(/\.$/,""); }
/* how often and how lately a recipe was planned: "Main · planned 3× · last week" */
function recipeMeta(r, st){ const C = (A.COURSES.find(c=>c[0]===recipeCourse(r)) || [,""])[1], mon = planWeekKeys(0)[0];
  let when = A.t("not planned yet");
  if(st && st.n){
    if(st.last && st.last>=mon) when = A.t("this week");
    else if(st.last){ const d=new Date(st.last+"T00:00:00"); d.setDate(d.getDate()-((d.getDay()+6)%7));
      const w = Math.max(1, Math.round((new Date(mon+"T00:00:00") - d) / (7*A.DAY_MS)));
      when = w===1 ? A.t("last week") : A.tf("{n} weeks ago", { n:w }); }
    else when = A.t("coming up"); }
  return [C ? A.t(C) : "", st && st.n ? A.tf("planned {n}×", { n:st.n }) : "", when].filter(Boolean).join(" · "); }
function mineSub(r, st){ const L = r.lib ? libById(r.lib) : null, m = L ? L.minutes : Math.round(+r.minutes||0), s = st[r.id];
  const bits = [m ? planMins(m) : "", s && s.n ? A.tf("planned {n}×", { n:s.n }) : ""].filter(Boolean);
  return bits.length ? bits.join(" · ") : A.t("not planned yet"); }
function mineList(q, f, skip){ const st = planRecipeStats(), n = r => (st[r.id]||{}).n || 0; q = String(q||"").trim().toLowerCase();
  return planData().recipes.filter(r => (!q || String(r.name||"").toLowerCase().includes(q)) && facetFits(mineFacets(r), f, skip))
    .sort((a,b)=>n(b)-n(a) || String(a.name||"").localeCompare(String(b.name||""), undefined, { sensitivity:"base" })); }
function mineCard(r, st){ const id = A.esc(r.id), day = A.planForDay, nm = r.name || "";
  const add = `data-prplan="${id}|${A.esc(day)}"`;   // v3.63: picking for a day, a tap anywhere on the card plans it there
  return cardHTML({ name:nm, sub:mineSub(r, st), pic:minePic(r), ing:r.ing, open: day ? add : `data-propen="${id}"`,
    pin: day ? pinHTML(add, PLUS, A.tf("Add {x} to {d}", { x:nm, d:dayName(day) }), "add") : pinHTML(`data-prdays="${id}"`, CALPLUS, A.tf("Plan {x} on a day", { x:nm })) }); }
/* v3.71 (O's ask): three menus side by side, Cuisine, Course and Main ingredient, the same for Yours and the Library. One is open at a
   time; each choice says how many it would show with the search and the other filters as they are. Your own recipe has a cuisine
   only when it came from the library: nothing else saves one, and it isn't guessed. */
function libFacets(L){ return { cuisine:L.cuisine||"", course:L.course||"main", main:mainOf({ name:L.name, ing:L.ing, lib:L.id }, L) }; }
function mineFacets(r){ const L = r.lib ? libById(r.lib) : null; return { cuisine:(L && L.cuisine) || "", course:recipeCourse(r), main:mainOf(r, L) }; }
function facetFits(x, f, skip){ return ["cuisine","course","main"].every(k => k===skip || !f[k] || (f[k]==="-" ? !x[k] : x[k]===f[k])); }
function filtered(){ const f = F[src]; return !!(f.cuisine || f.course || f.main || (src==="library" && (quick || light))); }
function menusHTML(){ const lib = src==="library", f = F[src], every = lib ? LIB : planData().recipes, facet = lib ? libFacets : mineFacets; if(!every.length) return "";
  const each = every.map(facet), has = k => new Set(each.map(x=>x[k])), cz = has("cuisine"), cs = has("course"), ms = has("main");
  const opts = { cuisine:[...cz].filter(Boolean).map(c=>[c, A.t(c)]).sort((a,b)=>a[1].localeCompare(b[1])), course:A.COURSES.filter(([k])=>cs.has(k)).map(([k,l])=>[k, A.t(l)]), main:MAINS.filter(([k])=>ms.has(k)).map(([k,l])=>[k, A.t(l)]) };
  if(opts.cuisine.length && cz.has("")) opts.cuisine.push(["-", A.t("No cuisine saved")]);
  const names = { cuisine:A.t("Cuisine"), course:A.t("Course"), main:A.t("Main ingredient") }, keys = Object.keys(names).filter(k=>opts[k].length || f[k]);
  const btn = k => { const on = f[k] && (opts[k].find(o=>o[0]===f[k]) || [,""])[1], open = menuOpen===k;
    return `<button data-rfm="${k}" class="${f[k]?'on':''}" aria-expanded="${open}"${open?' aria-controls="rfPanel"':""} aria-label="${A.esc(on ? names[k]+": "+on : names[k])}"><span>${A.esc(on || names[k])}</span><i aria-hidden="true">${open?"▴":"▾"}</i></button>`; };
  let panel = "";
  if(keys.includes(menuOpen)){ const k = menuOpen, rest = (lib ? LIB.filter(L=>libMatch(L, k)) : mineList(mq, f, k)).map(x=>facet(x)[k]), n = v => rest.filter(y=>v==="-" ? !y : y===v).length;
    const o = (v, l, c) => `<button data-rf="${A.esc(v)}" class="${f[k]===v?'on':''}" aria-pressed="${f[k]===v}"${c || f[k]===v || !v ? "" : " disabled"}>${A.esc(l)} <small>${c}</small></button>`;
    panel = `<div class="prfilt rwcz" id="rfPanel" role="group" aria-label="${A.esc(names[k])}">${o("", A.t("All"), rest.length)}${opts[k].map(([v,l])=>o(v, l, n(v))).join("")}</div>`; }
  return `<div class="rfmenus" role="group" aria-label="${A.t("Filters")}">${keys.map(btn).join("")}</div>${panel}`; }
function noneHTML(q){ return `<div class="rwnone"><p class="hint">${A.t("Nothing found for that.")}</p>${filtered() ? `<button class="optaction" data-rfclear>${A.t("Clear the filters")}</button>` : ""}${q ? `<button class="optaction" data-webq="${A.esc(q)}">${A.SEARCH_SVG} ${A.esc(A.tf("Search the web for “{x}”", { x:q }))}</button>` : ""}</div>`; }
function webTile(q){ return `<button class="rwc rwfind" data-webq="${A.esc(q||"")}">${SVG("M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM16 16l4.500 4.500", 30, 2.2)}<b>${A.t("Find one on the web")}</b><span>${A.t("Search")}</span></button>`; }
function mineListHTML(){ const P = planData(), st = planRecipeStats(), q = mq.trim(), list = mineList(mq, F.mine);
  if(!P.recipes.length) return `<p class="hint" style="text-align:left">${A.t("No recipes yet.")}</p><div class="rwall">${webTile("")}</div>`;
  if(!list.length) return noneHTML(q);
  return `<div class="rwall">${webTile(q)}${list.map(r=>mineCard(r, st)).join("")}</div>`; }

/* ── the library ────────────────────────────────────────────────────────────────────────────────────────────────────────── */
function libMatch(L, skip){ const q = lq.trim().toLowerCase();
  if(q && !(L.name.toLowerCase().includes(q) || L.cuisine.toLowerCase().includes(q) || L.ing.some(x=>String(x.name).toLowerCase().includes(q)))) return false;
  return facetFits(libFacets(L), F.library, skip) && !(quick && !(L.minutes<=30)) && !(light && !(L.kcal<600)); }
function libCard(L){ const id = A.esc(L.id), day = A.planForDay;
  return cardHTML({ name:L.name, tag:libMine(L) ? A.t("Yours") : "", sub:planMins(L.minutes)+" · "+libKcal(L), pic:libPic(L.id), ing:L.ing, open:`data-libopen="${id}"`,
    pin: day ? pinHTML(`data-libplan="${id}|${A.esc(day)}"`, PLUS, A.tf("Add {x} to {d}", { x:L.name, d:dayName(day) }), "add") : pinHTML(`data-libdays="${id}"`, CALPLUS, A.tf("Plan {x} on a day", { x:L.name })) }); }
function libListHTML(){ const list = (LIB||[]).filter(L=>libMatch(L)).sort((a,b)=>a.name.localeCompare(b.name, undefined, { sensitivity:"base" }));
  return list.length ? `<div class="rwall">${webTile(lq.trim())}${list.map(libCard).join("")}</div>` : noneHTML(lq.trim()); }
function libHTML(){
  if(!LIB) return `<p class="hint" role="status" style="text-align:left">${libErr ? A.t("Couldn't open the library. Check your connection and try again.") : A.t("Opening the library…")}</p>${libErr?`<button class="optaction" id="libRetry">${A.t("Try again")}</button>`:""}`;
  const chip = (attr, on, label) => `<button ${attr} class="${on?'on':''}" aria-pressed="${!!on}">${label}</button>`;
  return `${menusHTML()}<div class="prfilt libscroll" role="group" aria-label="${A.t("More filters")}">${chip("data-libquick", quick, A.t("Under 30 min"))}${chip("data-liblight", light, A.t("Under 600 kcal"))}</div>
    <div id="libList">${libListHTML()}</div>
    <p class="hint libnote" style="text-align:left">${A.t("Recipes chosen from well-known recipe sites. The method is in our own words; Link opens the original.")} ${A.t("Photos are of the dish, from Wikimedia Commons. Each recipe names its photographer.")}</p>`; }

/* ── the Recipes view ───────────────────────────────────────────────────────────────────────────────────────────────────── */
export function recipesHTML(){ if(!LIB && !libErr) libGet().then(()=>A.softRender()).catch(()=>{ libErr = true; A.softRender(); });   // yours may be library recipes, so their photos are needed on both sides
  const P = planData(), day = A.planForDay, lib = src==="library";
  const forDay = day ? `<div class="prfor"><span>${A.esc(A.tf("Adding to {d}", { d:dayName(day) }))}</span><button class="patext" id="prForCancel">${A.t("Cancel")}</button></div>` : "";
  if(W) return `<div class="prview">${forDay}${webHTML()}</div>`;
  const label = lib ? A.t("Search the library") : A.t("Search your recipes");
  const add = `<button class="rwadd" id="prNew">${PLUS} ${A.t("Add recipe")}</button>`;
  /* v3.63 (O's ask): Add recipe is at the top, and picking for a day has Just a food beside it */
  const find = `<div class="rwfindrow"><label class="rwq">${A.SEARCH_SVG}<input id="${lib?"libSearch":"prSearch"}" type="search" enterkeyhint="search" placeholder="${A.t("Search")}" value="${A.esc(lib?lq:mq)}" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="${label}" /></label>${day ? "" : add}</div>${day ? `<div class="rwfindrow two">${add}<button class="rwadd quiet" id="prFood">${A.t("Just a food")}</button></div>` : ""}`;
  const seg = `<div class="recsort prsrc" role="group" aria-label="${A.t("Recipes")}"><button data-prsrc="mine" class="${lib?'':'on'}" aria-pressed="${!lib}">${A.t("Yours")} · ${P.recipes.length}</button><button data-prsrc="library" class="${lib?'on':''}" aria-pressed="${lib}">${A.t("Library")}${LIB?` · ${LIB.length}`:""}</button></div>`;
  if(lib) return `<div class="prview">${forDay}${find}${seg}${libHTML()}</div>`;
  return `<div class="prview">${forDay}${find}${seg}${menusHTML()}<div id="prList">${mineListHTML()}</div></div>`; }

/* ── a recipe on its own page ───────────────────────────────────────────────────────────────────────────────────────────── */
function hostOf(u){ try{ return new URL(u).hostname.replace(/^www\./,""); }catch(e){ return ""; } }
const httpUrl = u => /^https?:\/\//i.test(String(u||"")) ? String(u) : "";
/* v3.70 (O's ask): Edit happens on this same page. planAdd holds the draft, as it did in the old Edit recipe sheet; the photo, the
   three boxes and the rows stay where they are, and the name, ingredients and steps become fields. */
export function recipeDraft(d){ return JSON.stringify([String(d.name||"").trim(), d.ing, (d.steps||[]).map(x=>String(x||"").trim()).filter(Boolean), d.course||""]); }
/* v3.71: which recipe is open, and from where. Browsed in Recipes, `o` is the page itself; opened from the week, `on` is the planned meal
   and `o` is planPick. `o` holds what is showing: the tab, and which of meal and course is being picked. */
function openRecipe(){ const p = A.planPick;
  if(p){ const e = planEntries(p.day).find(x=>x.id===p.id), r = e && e.kind==="recipe" ? recipeById(e.rid) : null; return r ? { on:e, day:p.day, o:p, kind:"mine", r } : null; }
  const r = !page ? null : page.kind==="lib" ? libById(page.id) : recipeById(page.id); return r ? { on:null, o:page, kind:page.kind, r } : null; }
function editing(){ const d = A.planAdd; if(!d || !d.edit) return null; const c = openRecipe(); return c && c.kind==="mine" && c.r.id===d.rid ? d : null; }
/* v3.80 (O: "when I edit the method ... it's removing the number"): the number is written out, not left to the list: an iPhone draws none beside
   a step that is only a field. It is drawn from the step's place, so it follows when one is added, removed or moved, and is never in the text.
   "Each step should be able to be moved": the number is what moves it, by the app's own gesture (hold, then drag); a tap on it opens Move up and Move down,
   for a screen reader and for anyone who can't drag. d.mv is the step whose two buttons are open. */
function stepsEditHTML(d){ return `<ol class="ppsteps pasteps rpstepsed" role="list">${d.steps.map((x,i)=>`<li${d.mv===i?` class="mv"`:""}>${d.steps.length>1 ? `<button class="rpstepn" data-pstepmv="${i}" aria-expanded="${d.mv===i}" aria-label="${A.tf("Move step {n}", { n:i+1 })}"><span>${i+1}.</span></button>` : `<span class="rpstepn" aria-hidden="true"><span>${i+1}.</span></span>`}<textarea class="rpin" data-pstep="${i}" rows="1" aria-label="${A.tf("Step {n}", { n:i+1 })}">${A.esc(x)}</textarea><button class="ppingx" data-psteprm="${i}" aria-label="${A.tf("Remove step {n}", { n:i+1 })}">×</button>${d.mv===i && d.steps.length>1 ? `<div class="rpstepud"><button data-pstepgo="-1"${i?"":" disabled"}>${A.t("Move up")}</button><button data-pstepgo="1"${i<d.steps.length-1?"":" disabled"}>${A.t("Move down")}</button></div>` : ""}</li>`).join("")}</ol><button class="optaction rpaddstep" id="pStepAdd">${PLUS} ${A.t("Add a step")}</button>${d.steps.length>1 ? `<p class="hint rpstephint">${A.t("To move a step, hold its number, then drag it. Or tap the number.")}</p>` : ""}`; }
/* the app's hold and drag (450 ms, then more than 8px) for the steps. Its own hit-testing: tileDragMove goes by places measured once, and here the
   page scrolls under the finger near its edges, and a step can be many lines tall, so a step gives way once the finger is past its middle. */
function stepsDrag(d){ const sc = A.app.querySelector(".rpage"), lis = [...A.app.querySelectorAll(".rpstepsed > li")]; if(!sc || lis.length<2) return;
  const go = (from, to) => { d.steps.splice(to, 0, d.steps.splice(from, 1)[0]); };
  lis.forEach((li, from)=>{ const h = li.querySelector("[data-pstepmv]"); if(!h) return; let down = null, g = null, held = false;
    const draw = () => { const y = g.y+sc.scrollTop; li.style.transform = `translateY(${y-g.y0}px)`; g.to = g.others.filter(o=>o.mid<y).length;
      g.others.forEach((o, i)=>{ o.el.classList.toggle("regdropb", i===g.to); o.el.classList.toggle("regdropa", g.to===g.others.length && i===g.to-1); }); };
    const edge = () => { if(!g || !li.isConnected) return; const top = sc.querySelector(".rphead").getBoundingClientRect().bottom+34, bot = sc.querySelector(".rpfoot").getBoundingClientRect().top-34;
      const by = g.y<top ? g.y-top : g.y>bot ? g.y-bot : 0; if(by){ sc.scrollTop += Math.sign(by)*Math.min(14, 2+Math.abs(by)/5); draw(); } requestAnimationFrame(edge); };
    h.oncontextmenu = e => e.preventDefault();
    h.onpointerdown = e => { if(e.button) return; held = false; A.pressStart(); down = { x:e.clientX, y:e.clientY }; };
    h.onmousedown = e => e.preventDefault();   // a field being typed in keeps its keyboard
    h.onpointermove = e => { if(!down) return;
      if(!g){ const far = Math.hypot(e.clientX-down.x, e.clientY-down.y)>8; if(!A.longFired){ if(far){ A.pressCancel(); down = null; } return; } if(!far) return;   // moved before the hold: the page scrolls
        g = { y:e.clientY, y0:down.y+sc.scrollTop, to:from, others:lis.filter(x=>x!==li).map(el=>{ const r = el.getBoundingClientRect(); return { el, mid:r.top+r.height/2+sc.scrollTop }; }) };
        li.classList.add("regdrag"); try{ h.setPointerCapture(e.pointerId); }catch(_){} requestAnimationFrame(edge); }
      g.y = e.clientY; draw(); };
    h.addEventListener("touchmove", e=>{ if(down && A.longFired) e.preventDefault(); }, { passive:false });
    const end = ok => { A.pressCancel(); held = !!g || (!!down && A.longFired); down = null; if(!g) return; const to = g.to, others = g.others; g = null;
      li.classList.remove("regdrag"); li.style.transform = ""; others.forEach(o=>o.el.classList.remove("regdropb","regdropa"));
      if(ok && to!==from){ go(from, to); d.mv = -1; A.render(); } };
    h.onpointerup = () => end(true); h.onpointercancel = () => end(false); h.onpointerleave = () => { if(!g){ A.pressCancel(); } };
    h.onclick = () => { if(held){ held = false; return; } d.mv = d.mv===from ? -1 : from; A.render(); const b = A.app.querySelector(`[data-pstepmv="${from}"]`); if(b) b.focus({ preventScroll:true }); }; });
  A.app.querySelectorAll("[data-pstepgo]").forEach(b=>{ b.onclick = ()=>{ const by = +b.dataset.pstepgo, to = d.mv+by; if(!(to>=0 && to<d.steps.length)) return; go(d.mv, to); d.mv = to; A.render();
    const n = A.app.querySelector(`[data-pstepgo="${by}"]:not(:disabled)`) || A.app.querySelector("[data-pstepgo]:not(:disabled)"); if(n) n.focus({ preventScroll:true }); const l = A.app.querySelector(".rpstepsed > li.mv"); if(l) l.scrollIntoView({ block:"nearest" }); }; }); }
function ingEditHTML(d){ return `<div id="paDyn">${planDynHTML()}</div><div class="pingrow rpaddrow"><input class="rpin box" id="paIngIn" placeholder="${A.t("Add an ingredient — “2 lb beef”")}" value="${A.esc(d.q||"")}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" /><button class="pimpgo" id="paIngAdd" aria-label="${A.t("Add this ingredient")}">${A.t("Add")}</button></div>`; }
/* v3.80: Go back to original fills the fields with the recipe as it first was. Nothing is saved by it: Save does that, Cancel leaves the recipe as it is, and
   Undo gives back what was in the fields. */
const draftIs = (d, o) => recipeDraft(Object.assign({}, d, { ing:(d.ing||[]).map(planIngNorm).filter(x=>x.name), course:d.course||guessCourse(d.name) }))===recipeDraft(o);
function origHTML(d, r){ const o = planOriginal(r); return !o || draftIs(d, o) ? "" : `<button class="optaction rporig" id="edOrig">${A.t("Go back to original")}</button><p class="hint rpstephint">${A.t("Fills in the recipe as it first was. Nothing changes until you press Save.")}</p>`; }
function origBack(d){ const o = planOriginal(recipeById(d.rid)); if(!o) return; const keys = ["name","ing","steps","course","servings"], had = Object.fromEntries(keys.map(k=>[k, d[k]]));
  keys.forEach(k=>{ d[k] = o[k]; }); d.mv = -1; A.render();
  A.showAction("The original is filled in. Press Save to keep it.", "Undo", ()=>{ if(A.planAdd===d) Object.assign(d, had); A.render(); }); }
/* going into Edit and out of it takes the meal row away and brings it back: the list stays where it is on the screen, as far as the page can scroll */
export function keepPart(f){ const at = () => { const p = A.app.querySelector(".rpage .rppart"); if(!p) return null; const s = p.closest(".rpage"); return { y:p.getBoundingClientRect().top, s, id:s.id, top:s.scrollTop }; }, a = at(); f(); const b = at();
  if(a && b && a.id===b.id && a.top>0) b.s.scrollTop += b.y-a.y; }
/* leaving without saving: nothing is asked, and Undo brings the changes back */
function editStop(){ const d = A.planAdd, id = d.rid; A.planAdd = null;
  if(recipeDraft(d)===d.was) A.render();
  else { A.render(); A.showAction("Changes not saved", "Undo", ()=>{ if(!recipeById(id)){ A.render(); return; } const c = openRecipe(); if(!c || c.r.id!==id){ A.planPick = null; page = { kind:"mine", id, tab:"" }; } A.planAdd = d; A.render(); }); } }
/* Ingredients | Method | Link, the same three boxes on a recipe's page and on one just read in; `all` leaves both lists open when empty */
/* v3.79 (O's ask: "the title, ingredient method, and link ... stay on top of the screen"): once they are stuck, a bar with the way back and
   the recipe's name stands over them, and the boxes go down to one line of words (app.css, .rphead.stuck) */
function tabsHTML(name, idI, idM, tab, n, ns, link, all){ const host = hostOf(link);
  const b = (id, k, big, label, ok) => ok ? `<button id="${id}" role="tab" aria-selected="${tab===k}" class="${tab===k?'on':''}"><b>${big}</b><span>${label}</span></button>` : `<button id="${id}" class="ppoff" disabled aria-disabled="true"><b>–</b><span>${label}</span></button>`;
  return `<div class="rphead"><div class="rpbar"><button class="rpbarback" aria-label="${A.t("Back")}">${BACK}</button><span aria-hidden="true">${A.esc(name||"")}</span></div><div class="rptabs" role="tablist">${b(idI, "ing", n, A.t("Ingredients"), n || all)}${b(idM, "method", ns===1 ? A.t("1 step") : A.tf("{n} steps", { n:ns }), A.t("Method"), ns || all)}${link ? `<a class="ppsrc" href="${A.esc(link)}" target="_blank" rel="noopener noreferrer" title="${A.esc(host)}"><b>${A.GLOBE_SVG(20)}</b><span>${A.t("Link")}</span></a>` : `<span class="ppsrc ppoff" aria-disabled="true" title="${A.t("No link saved")}"><b>${A.GLOBE_SVG(20)}</b><span>${A.t("Link")}</span></span>`}</div></div>`; }
const heroHTML = (pic, name, ing) => `<div class="rphero${pic?"":" none"}">${pic ? imgHTML(pic, true) : `<span class="rwart" aria-hidden="true">${drawing(name, ing)}</span>`}</div>`;
/* v3.70 (O's ask: "why do you have a different view? It'd be nice to have the same presentation"). A recipe opened from the web
   search, or read from a link, a photo or text, is laid out like a recipe's own page: photo, name, facts, the three boxes. The name
   and the ingredients can still be put right, and the meal, course and servings are under the list, before it is saved or planned. */
export function readPageHTML(){ const d = A.planAdd; if(!d || d.edit || d.kind!=="recipe") return "";
  const busy = !!(d.web && d.impBusy); if(!busy && !(d.read && d.step==="form")) return "";
  const steps = (d.steps||[]).filter(x=>String(x||"").trim()), n = d.ing.length, ns = steps.length, link = httpUrl(d.src || (busy ? d.web.url : "")), host = hostOf(link);
  const pic = d.hero || (busy || !planPicOk(d.pic) ? d.webPic || "" : d.pic), name = busy ? d.web.title : d.name||"";
  const tab = d.tab==="method" && ns ? "method" : "ing", dayN = new Date(d.day+"T00:00:00").toLocaleDateString(A.dateLoc(), { weekday:"long" });
  return `<div class="sheet-bg rpbg kbpin" id="paBg"><div class="sheet rpage" id="paSheet" role="dialog" aria-modal="true" aria-label="${A.t("Add recipe")}">
    ${heroHTML(pic, name, d.ing)}
    <button class="rpback" id="paBack" aria-label="${A.t("Back")}">${BACK}</button>
    <div class="rpbody">
      ${busy ? `<h2 class="disp">${A.esc(name)}</h2>` : `<input class="rpin rpname" id="paName" value="${A.esc(name)}" placeholder="${A.t("Recipe name")}" aria-label="${A.t("Recipe name")}" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" />`}
      ${host ? `<p class="ppsub pafrom">${A.tf("From {x}", { x:A.esc(host) })}</p>` : ""}
      ${busy ? `<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${A.t("Reading the recipe…")}</div>` : `${planFactsHTML(d, d.servings||0)}
      ${d.about ? `<p class="paabout">${A.esc(d.about)}</p>` : ""}
      ${tabsHTML(name, "paTabIng", "paTabMethod", tab, n, ns, link, false)}
      <div class="rppart${d.hold?" hold":""}">
      ${tab==="method" ? planStepsHTML(steps, d.ing, 1) : ingEditHTML(d)}
      <div class="rpwhen">${mealSlotsOn() ? `<p class="palabel">${A.t("Meal")}</p>${slotPicker("paslot", d.slot||"")}` : ""}
        <p class="palabel">${A.t("Course")}</p>${coursePicker("pacourse", d.course || guessCourse(d.name))}
        <div class="servrow"><span class="servlbl">${A.t("Serves")}</span><div class="qstep2"><button data-paserv="-1" aria-label="${A.t("Fewer servings")}">−</button><span>${d.serves||d.servings||4}</span><button data-paserv="1" aria-label="${A.t("More servings")}">+</button></div></div></div></div>`}
    </div>
    ${busy ? "" : `<div class="rpfoot"><button class="optaction" id="paSaveOnly">${A.t("Save")}</button><button class="newlist" id="paGo">${A.esc(A.tf("Add to {x}", { x:dayN }))}</button></div>`}
  </div></div>`; }
/* v3.71: the meal, the course and the servings, on one line under the facts; the meal and the course open their choices below it.
   On the week they change that day's meal; in Recipes they are what Plan on a day and Add to list will use. */
function setHTML(c, v){ const w = c.on ? "pp" : "rp", o = c.o, lab = (list, k) => (list.find(x=>x[0]===k) || [])[1];
  const chip = (k, name, val) => `<button class="rpchip${o.set===k?' on':''}" data-rpset="${k}" aria-expanded="${o.set===k}" aria-label="${A.t(name)}: ${val}">${val}<span aria-hidden="true">${o.set===k?"▴":"▾"}</span></button>`;
  return `<div class="rpset">${mealSlotsOn() ? chip("meal", "Meal", A.t(lab(A.MEAL_SLOTS, v.slot) || "Meal")) : ""}${chip("course", "Course", A.t(lab(A.COURSES, v.course) || "Course"))}<div class="servrow rpserv"><span class="servlbl">${A.t("Serves")}</span><div class="qstep2"><button data-${w}serv="-1" aria-label="${A.t("Fewer servings")}">−</button><span>${v.serves}</span><button data-${w}serv="1" aria-label="${A.t("More servings")}">+</button></div></div></div>
      ${o.set==="meal" && mealSlotsOn() ? slotPicker(w+"slot", v.slot) : o.set==="course" ? coursePicker(w+"course", v.course) : ""}`; }
export function recipePageHTML(){ if(A.planAdd && A.planAdd.edit && !editing()) A.planAdd = null;
  const c = openRecipe(); if(!c){ if(!A.planPick) page = null; return ""; }
  const { on, o, r } = c, isLib = c.kind==="lib", ed = editing(), P = on ? "pp" : "lb";
  if(!isLib && r.lib && !LIB && !libErr) libGet().then(()=>A.softRender()).catch(()=>{ libErr = true; });   // its photo comes with the library, which the week has not opened
  const L = isLib ? r : (r.lib ? libById(r.lib) : null), pic = isLib ? libPic(r.id) : minePic(r), link = httpUrl(r.src), host = hostOf(link), written = r.servings || 4;
  const steps = ed ? ed.steps : (Array.isArray(r.steps) ? r.steps : []).filter(x=>String(x||"").trim()), ing = ed ? ed.ing : r.ing || [], ns = steps.length, n = ing.length;
  const v = { slot: on ? on.slot||"" : o.slot||"dinner", serves: (on ? on.serves : o.serves) || written, course: isLib ? o.course||L.course||"main" : recipeCourse(r) };
  const tab = ed ? (o.tab==="method" || (!o.tab && !n && ns) ? "method" : "ing") : o.tab==="method" && ns ? "method" : o.tab==="ing" && n ? "ing" : n ? "ing" : ns ? "method" : "";
  if(!ed && tab!==o.tab) o.tab = tab;   // v3.70: Edit opens on the list being looked at, even after the last step was removed
  const facts = [], min = L ? L.minutes : Math.round(+r.minutes||0);
  if(min) facts.push(!L && r.minutesEst ? A.tf("about {x}", { x:planMins(min) }) : planMins(min));
  if(L) facts.push(libKcal(L)+" "+A.t("per serving"));
  if(ed) facts.push(A.tf("serves {n}", { n:written }));
  if(L && PROTEIN[L.protein]) facts.push(A.t(PROTEIN[L.protein])); else if(!L) for(const d of Array.isArray(r.diet)?r.diet:[]) if(PROTEIN[d]) facts.push(A.t(PROTEIN[d]));
  const when = on ? new Date(c.day+"T00:00:00").toLocaleDateString(A.dateLoc(),{ weekday:"short", day:"numeric", month:"short" }) : "";
  const from = [when, host ? (L && L.site) || host : "", L ? A.t(L.cuisine) : ""].filter(Boolean).join(" · ");
  const cr = L ? PHOTOS[L.id] : null, id = A.esc(r.id), day = on ? "" : A.planForDay;
  const plan = day ? `<button class="newlist" ${isLib?`data-libplan`:`data-prplan`}="${id}|${A.esc(day)}">${A.esc(A.tf("Add to {x}", { x:dayName(day) }))}</button>`
                   : `<button class="newlist" ${isLib?`data-libdays`:`data-prdays`}="${id}">${A.t("Plan on a day")}</button>`;
  const other = !isLib ? `<button class="optaction rpfew" data-predit="${id}">${A.t("Edit")}</button>` : libMine(r) ? `<button class="optaction rpfew" disabled aria-label="${A.t("In your recipes")}">${A.t("Saved")}</button>` : `<button class="optaction rpfew" id="lbSave">${A.t("Save")}</button>`;
  const list = n ? `<button class="${on?"newlist":"optaction"}" id="${on?"ppList":"rpList"}">${A.t("Add to list")}</button>` : "";
  const foot = ed ? `<button class="optaction" id="edCancel">${A.t("Cancel")}</button><button class="newlist" id="paGo">${A.t("Save")}</button>`
    : on ? `${o.mc ? planMoveHTML() : ""}${other}<button class="optaction" id="ppMoveCopy" aria-expanded="${!!o.mc}">${A.t("Move or copy")}</button>${list}`
    : other+(day ? "" : list)+plan;
  return `<div class="sheet-bg rpbg${ed?" kbpin":""}" id="${P}Bg"><div class="sheet rpage${ed?" editing":""}" id="${P}Sheet" role="dialog" aria-modal="true" aria-label="${ed ? A.t("Edit recipe") : A.esc(r.name||"")}">
    ${heroHTML(pic, r.name, ing)}
    <button class="rpback" id="lbBack" aria-label="${ed ? A.t("Cancel") : A.t("Back")}">${BACK}</button>
    <div class="rpbody">
      ${ed ? `<input class="rpin rpname" id="paName" value="${A.esc(ed.name||"")}" placeholder="${A.t("Recipe name")}" aria-label="${A.t("Recipe name")}" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" />` : `<h2 class="disp">${A.esc(r.name||"")}</h2>`}
      ${from ? `<p class="ppsub">${A.esc(from)}</p>` : ""}
      ${facts.length ? `<div class="libfacts">${facts.map(x=>`<span>${A.esc(x)}</span>`).join("")}</div>` : ""}
      ${!isLib && r.about ? `<p class="paabout">${A.esc(r.about)}</p>` : ""}
      ${ed ? "" : setHTML(c, v)}
      ${tabsHTML(ed ? ed.name||r.name : r.name, on ? "ppIng" : "lbIng", on ? "ppMethod" : "lbMethod", tab, n, ns, link, !!ed)}
      <div class="rppart${o.hold?" hold":""}">
      ${!ed && v.serves!==written && n && tab==="ing" ? `<div class="ppserves-note">${A.tf("as written it serves {n}", { n:A.esc(String(written)) })}</div>` : ""}
      ${ed ? (tab==="method" ? stepsEditHTML(ed) : ingEditHTML(ed)) : tab==="method" ? planStepsHTML(steps, ing, v.serves/written) : tab==="ing" ? planIngListHTML(ing, v.serves/written) : `<p class="hint" style="text-align:left">${A.t("Nothing written yet. Tap Edit to add the ingredients.")}</p>`}
      ${ed ? `<p class="palabel rpcourse">${A.t("Course")}</p>${coursePicker("pacourse", ed.course || guessCourse(ed.name))}${origHTML(ed, r)}<button class="optaction ppdel" data-precdel="${id}">${A.t("Delete recipe")}</button>` : ""}
      ${on && !ed ? planRemoveHTML(c.day) : ""}
      ${isLib || ed ? "" : `<p class="rpnote">${A.esc(recipeMeta(r, planRecipeStats()[r.id]))}</p>`}
      ${cr && !ed ? `<p class="rpnote">${A.tf("Photo: {a}, {b}, cropped", { a:`<a href="${A.esc(cr.src)}" target="_blank" rel="noopener noreferrer">${A.esc(cr.by)}</a>`, b: cr.url ? `<a href="${A.esc(cr.url)}" target="_blank" rel="noopener noreferrer">${A.esc(cr.lic)}</a>` : A.esc(cr.lic) })}. ${A.t("It shows the dish, not this exact recipe.")} ${A.tf("Timer sound: {a}, Pixabay.", { a:"Fronbondi_Skegs" })}</p>` : ""}
      </div>
    </div>
    <div class="rpfoot">${foot}</div>
  </div></div>`; }

/* ── Plan on a day: the shown week's seven days with what is already on them ──────────────────────────────────────────────── */
export function daySheetHTML(){ if(!daySheet) return "";
  const lib = daySheet.kind==="lib", r = lib ? libById(daySheet.id) : recipeById(daySheet.id); if(!r){ daySheet = null; return ""; }
  const P = planData(), today = A.dayKey(new Date());
  const rows = planWeekKeys(daySheet.off).map(k=>{ const d = new Date(k+"T00:00:00"), es = (P.days[k]||[]).map(e=>{ const x = e.kind==="recipe" ? recipeById(e.rid) : null; return A.cap((x && x.name) || e.name || ""); }).filter(Boolean);
    return `<button class="rdrow${k<today?' past':''}" data-${lib?"lib":"pr"}plan="${A.esc(r.id)}|${k}"><b>${A.esc(d.toLocaleDateString(A.dateLoc(),{ weekday:"short", day:"numeric" }))}</b><span>${es.length ? A.esc(es.join(", ")) : A.t("Free")}</span>${PLUS}</button>`; }).join("");
  /* v3.71 (O's ask): the meal and the course are chosen here too, before the day */
  const slot = daySheet.slot || "dinner", crs = daySheet.course || (lib ? r.course||"main" : recipeCourse(r));
  return `<div class="sheet-bg" id="rdBg"><div class="sheet" id="rdSheet" role="dialog" aria-modal="true" aria-label="${A.t("Plan on a day")}">
    <div class="disp" style="font-weight:800;font-size:18px;margin-bottom:2px">${A.t("Plan on a day")}</div>
    <p class="ppsub">${A.esc(r.name||"")}</p>
    ${mealSlotsOn() ? slotPicker("rdslot", slot) : ""}${coursePicker("rdcourse", crs)}
    <div class="planweek"><button class="pwarrow" id="rdPrev" aria-label="${A.t("Previous week")}">‹</button><span class="pwlbl">${A.esc(weekLabel(daySheet.off))}</span><button class="pwarrow" id="rdNext" aria-label="${A.t("Next week")}">›</button></div>
    <div class="rdrows">${rows}</div>
    <button class="optaction" id="rdCancel">${A.t("Cancel")}</button>
  </div></div>`; }
function planned(name, day, prev){ playPlan(true); const away = !planWeekKeys(0).includes(day) && !planWeekKeys(1).includes(day);
  const d = away ? new Date(day+"T00:00:00").toLocaleDateString(A.dateLoc(),{ weekday:"long", day:"numeric", month:"short" }) : dayName(day);
  if(A.planForDay){ A.planPickDone(); recipesReset(); } daySheet = null;   // v3.63: picked for a day — back to the week, where it now shows
  A.showUndo(prev, A.tf("{x} added to {d}", { x:name, d })); }
/* Plan on a day starts from what was picked on the recipe's page, when it is opened from there */
function dayPick(kind, id){ const p = page && page.kind===kind && page.id===id ? page : {}; return { kind, id, off:A.planWeek, slot:p.slot, serves:p.serves, course:p.course }; }
function planIt(kind, v){ const i = v.lastIndexOf("|"), id = v.slice(0,i), day = v.slice(i+1), r = kind==="lib" ? libById(id) : recipeById(id); if(!r || !day) return;
  const o = daySheet || (page && page.kind===(kind==="lib"?"lib":"mine") && page.id===id ? page : {});   // the meal, course and servings picked on the sheet or the page
  const prev = A.snapState(), rid = kind==="lib" ? libAdopt(r) : r.id, m = recipeById(rid);
  if(o.course && m && recipeCourse(m)!==o.course) planSaveRecipe(Object.assign({}, m, { course:o.course }));
  if(planAddRecipeTo(day, rid, o)) planned(r.name||"", day, prev); }

/* ── the web search ─────────────────────────────────────────────────────────────────────────────────────────────────────── */
export function webOpen(q){ W = { q:String(q||""), scope:"web", busy:false, err:"", from:"", asked:"", res:null, run:0 }; page = daySheet = null; if(W.q) webSearch(); else A.render(); window.scrollTo(0,0); }
/* v3.70 (O's ask): one row of filters, the ones that read best first. Google
   is the web search itself, inside the app; under the results, small logo buttons open each site's own search (OUT). A site here has its logo in VIA (js/plan.js) and its rules in SITES (api/recipe-search.js). */
const SCOPES = [["web","Google"],["tiktok","TikTok"],["youtube","YouTube"],["instagram","Instagram"],["facebook","Facebook"],["saved","Saved"]];
const OUT = [["web","Google","https://www.google.com/","search?q="],["tiktok","TikTok","https://www.tiktok.com/","search?q="],["youtube","YouTube","https://www.youtube.com/","results?search_query="],
  ["instagram","Instagram","https://www.instagram.com/","explore/search/keyword/?q="],["facebook","Facebook","https://www.facebook.com/","watch/search/?q="]];
const SITE_OF = { tiktok:/(^|\.)tiktok\.com$/, youtube:/(^|\.)(youtube\.com|youtu\.be)$/, instagram:/(^|\.)instagram\.com$/, facebook:/(^|\.)(facebook\.com|fb\.watch)$/ };
const siteKey = u => { const h = hostOf(u).toLowerCase(); return h ? Object.keys(SITE_OF).find(k=>SITE_OF[k].test(h)) || "" : ""; };
const sameUrl = u => String(u||"").replace(/^https?:\/\/(www\.)?/i,"").replace(/[?#].*$/,"").replace(/\/+$/,"").toLowerCase();
function savedAs(url){ const k = sameUrl(url); return k ? planData().recipes.find(r=>sameUrl(r.src)===k) || null : null; }
function webCard(x, i){ const mine = x.rid ? recipeById(x.rid) : (x.url && savedAs(x.url)), done = !!mine, add = `data-webadd="${i}"`;
  const pin = x.st==="busy" ? `<span class="rwpin" role="status" aria-label="${A.esc(A.tf("Adding {x}…", { x:x.title }))}"><span class="spin" aria-hidden="true"></span></span>`
    : done ? `<span class="rwpin ok" role="img" aria-label="${A.t("In your recipes")}">${TICK}</span>` : pinHTML(add, PLUS, A.tf("Add {x} to your recipes", { x:x.title }), "add");
  const via = siteKey(x.url);
  return cardHTML({ name:x.title, sub:x.site || x.note, logo: via ? socialIcon(via) : "", msg: x.st==="busy" ? A.t("Reading the recipe…") : x.st==="err" ? x.msg : "", pic:x.pic, open: done ? `data-propen="${A.esc(mine.id)}"` : `data-webin="${i}"`, pin, cls: x.st==="err" ? "err" : "" }); }
function webHTML(){ const q = W.q.trim();
  const seg = `<div class="prfilt libscroll sites" role="group" aria-label="${A.t("Where to look")}">${SCOPES.map(([k,l])=>`<button data-webscope="${k}" class="${W.scope===k?'on':''}" aria-pressed="${W.scope===k}">${VIA[k] ? socialIcon(k) : ""}${A.t(l)}</button>`).join("")}</div>`;
  let body = "";
  if(W.scope==="saved"){ const st = planRecipeStats(), list = mineList(q, ""); body = list.length ? `<div class="rwall">${list.map(r=>mineCard(r, st)).join("")}</div>` : `<p class="hint" style="text-align:left">${A.t("None of your recipes match that.")}</p>`; }
  else if(W.busy) body = `<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${A.t("Searching…")}</div>`;
  else if(W.err) body = `<p class="pimpnote err" role="alert">${A.esc(W.err)}</p>`;
  else if(W.res) body = `<p class="pimpnote" role="status">${W.from==="web" ? A.t("Tap + to add one, or the photo to look inside first.") : A.t("These are ideas from the AI, not web pages, because web search isn't set up yet. + writes the recipe out and adds it.")}</p>
      <div class="rwall web">${W.res.map(webCard).join("")}</div>`;
  /* v3.70: a caption is often missing from what Instagram and Facebook show other apps, so say what to do when one can't be read */
  if((W.scope==="instagram" || W.scope==="facebook") && W.res && W.res.length && W.from==="web") body += `<p class="hint" style="text-align:left">${A.t("Instagram and Facebook often hide a post's caption from other apps. If it can't be read, use From a photo with a screenshot of it.")}</p>`;
  /* ordinary links a finger follows, not fetches: the phone opens the site's app when it has it, and the browser when it doesn't */
  const words = (W.asked || W.q.trim()), dish = words ? words+" recipe" : "";
  const out = W.scope==="saved" ? "" : `<div class="rwout"><p class="palabel">${A.t("Or look on the site itself")}</p><div class="rwouts">${OUT.map(([k,n,home,find])=>`<a class="psoc" data-webout="${k}"${k==="web"?' id="webGoogle"':k==="tiktok"?' id="webTok"':""} href="${A.esc(dish ? home+find+encodeURIComponent(dish) : home)}" target="_blank" rel="noopener noreferrer" aria-label="${A.esc(A.tf("Browse {x}", { x:n }))}"${k==="tiktok" && dish ? ` data-tkq="${A.esc(dish)}"` : ""}>${VIA[k] ? socialIcon(k) : `<span class="psocic">${A.SEARCH_SVG}</span>`}<span>${n}</span></a>`).join("")}</div>
      <p class="hint">${A.t("Found one there? Tap Share, then Market List recipe, and it's read in here.")} <button class="patext" id="webShare">${A.t("Set up sharing")}</button></p></div>`;
  return `<form class="rwfindrow" id="webForm" role="search"><button type="button" class="rwback" id="webBack" aria-label="${A.t("Back")}">${BACK}</button><label class="rwq">${A.SEARCH_SVG}<input id="webQ" type="search" enterkeyhint="search" placeholder="${A.t("What do you want to cook?")}" value="${A.esc(W.q)}" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="${A.t("Search the web for a recipe")}" /></label><button class="rwadd" id="webGo">${A.t("Find")}</button></form>${seg}<div id="webBody">${body}</div>${out}`; }
async function webSearch(){ if(!W) return; const q = W.q.trim();
  if(!q){ W.err = A.t("Type what you want to cook."); W.res = null; A.render(); return; }
  if(W.scope==="saved"){ A.render(); return; }
  const me = W, run = ++W.run; W.asked = q; W.busy = true; W.err = ""; W.res = null; A.render();
  const ctl = new AbortController(), timer = setTimeout(()=>ctl.abort(), 35000);   // every wait ends
  let res = null, data = null;
  try{ res = await A.apiFetch("/api/recipe-search", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({ q, scope:W.scope, pics:true }), signal:ctl.signal }); data = await res.json(); }catch(e){}
  clearTimeout(timer); if(W!==me || W.run!==run) return;   // closed, or searched again
  W.busy = false;
  if(!res) W.err = A.t("Couldn't reach the search. Check your connection.");
  else if(!res.ok) W.err = planSearchMessage(data && data.code);
  else { W.from = data && data.source==="web" ? "web" : "model";
    W.res = ((data && data.results) || []).map(r=>({ title:String((r&&r.title)||"").trim(), url:httpUrl((r&&r.url)||""), site:String((r&&r.site)||"").trim(), note:String((r&&r.note)||"").trim(), pic: /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test((r&&r.pic)||"") ? r.pic : "", st:"", msg:"" })).filter(x=>x.title);
    if(!W.res.length){ W.res = null; W.err = A.t("Nothing found for that — try a different name."); } }
  A.softRender(); }
/* + : reads the page (or has the idea written out) and keeps it, without leaving the results. Picking for a day, it goes on that day. */
async function webAdd(x){ if(x.st==="busy") return; const day = A.planForDay; x.st = "busy"; x.msg = ""; A.render();
  const got = await planQuickAdd(x.url ? { url:x.url } : { dish:x.title }, { title:x.title, pic:x.pic });
  if(!got.rid){ x.st = "err"; x.msg = got.err; x.code = got.code; A.softRender(); return; }
  x.st = "done"; x.rid = got.rid; const r = recipeById(got.rid);
  if(day && A.planForDay===day){ const prev = A.snapState(); if(planAddRecipeTo(day, got.rid)){ planned((r && r.name) || x.title, day, prev); return; } }
  A.showAction(A.t("Added to your recipes"), "Plan it", ()=>{ daySheet = { kind:"mine", id:got.rid, off:A.planWeek }; A.render(); }); }
/* the photo: look inside first — the same check-and-add page as Add recipe, which also has the ways on when a page can't be read */
function webInside(x){ const day = A.planForDay || (A.planWeek===0 ? A.dayKey(new Date()) : planWeekKeys(A.planWeek)[0]); A.planAdd = Object.assign(A.newPlanAdd(day, "recipe"), { imp:"link", impVal:x.url, web:{ title:x.title, url:x.url||"" }, webPic:x.pic||"" });
  planImport(x.url ? { url:x.url } : { dish:x.title }); }

/* v3.78 (O's ask: "the ingredient, method, link ... remains at the top of the screen so I can always change one to the other"). The three
   boxes stick under the status bar while the page scrolls. .stuck is on only then: it paints the strip behind the clock, which would
   cover the servings row the rest of the time.
   v3.79: what sticks is .rphead, the boxes with the title bar over them. */
function tabsAt(){ const t = A.app.querySelector(".rpage .rphead"), s = t && t.closest(".rpage"); if(!t) return null;
  const top = parseFloat(getComputedStyle(t).top)||0, at = t.getBoundingClientRect().top - s.getBoundingClientRect().top; return { t, s, top, stuck: s.scrollTop>0 && at<=top+1 }; }
function tabsStuck(){ const x = tabsAt(); if(!x) return; x.t.classList.toggle("stuck", x.stuck);
  const f = x.stuck && x.s.querySelector("#paName"), b = f && x.t.querySelector(".rpbar span"); if(b && f.value.trim()) b.textContent = f.value; }   // a name just typed
/* a field being typed in is not left behind the boxes, now or once the keyboard is up. By hand: a scroll-padding on the page counts the
   boxes themselves as out of view, so a tap on one moved the page */
function tabsOff(f){ const x = tabsAt(); if(!x || !x.stuck || f!==document.activeElement || !/^(INPUT|TEXTAREA)$/.test(f.tagName) || !f.closest(".rppart")) return;
  const d = x.t.getBoundingClientRect().bottom + 6 - f.getBoundingClientRect().top; if(d>0) x.s.scrollTop -= d; }
/* v3.82: once the foot has come up over the keyboard, the field being typed in is not left behind it: moved by what is missing, once, and
   never so far that its first line goes behind the boxes. A step too long for that is moved only while its end is what is typed. `soon`: a keyboard of that height is on its way. */
export function pageField(s, end, soon){ const f = document.activeElement, foot = s.querySelector(".rpfoot"); if(!foot || !f || !s.contains(f) || !/^(INPUT|TEXTAREA)$/.test(f.tagName)) return;
  const r = f.getBoundingClientRect(), h = s.querySelector(".rphead"), top = r.top - Math.max(s.getBoundingClientRect().top, h && f.closest(".rppart") ? h.getBoundingClientRect().bottom : 0) - 6, d = Math.ceil(r.bottom + 8 - foot.getBoundingClientRect().top + (soon||0));
  if(d>0) s.scrollTop += end ? d : Math.max(0, Math.min(d, Math.floor(top))); }
/* changing from far down the page lands on the start of the other part, with the boxes where the finger is: `hold` keeps the page tall
   enough for that when the other part is short */
function tabTo(o, k){ const was = tabsAt(), stuck = !!(was && was.stuck); o.tab = k; if(stuck) o.hold = true; A.render();
  const x = stuck && tabsAt(); if(!x) return;
  x.t.style.position = "static"; const y = x.s.scrollTop + x.t.getBoundingClientRect().top - x.s.getBoundingClientRect().top - x.top; x.t.style.position = "";
  x.s.scrollTop = Math.ceil(y); tabsStuck();
  x.s.scrollTop += parseFloat(getComputedStyle(x.t).marginBottom)||0; }   // and no gap where the taller boxes were

/* ── wiring ─────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
export function wireRecipes(){ const app = A.app, $ = s => app.querySelector(s), on = (s, f) => { const b = $(s); if(b) b.onclick = f; }, all = (s, f) => app.querySelectorAll(s).forEach(b=>{ b.onclick = ()=>f(b); });
  wireCards();
  on("#prForCancel", ()=>{ A.planPickDone(); recipesReset(); A.render(); });
  /* the search redraws the list only: a render would drop the keyboard */
  const typed = (id, list, set, draw) => { const i = $(id); if(!i) return; i.oninput = ()=>{ set(i.value); if(menuOpen){ menuOpen = ""; const m = $("#rfPanel"); if(m) m.remove(); app.querySelectorAll("[data-rfm]").forEach(b=>{ b.setAttribute("aria-expanded","false"); b.lastElementChild.textContent = "▾"; }); } const l = $(list); if(l){ l.innerHTML = draw(); wireCards(); } }; i.onkeydown = e=>{ if(e.key==="Enter"){ e.preventDefault(); i.blur(); } }; };
  typed("#prSearch", "#prList", v=>{ mq = v; }, mineListHTML);
  typed("#libSearch", "#libList", v=>{ lq = v; }, libListHTML);
  all("[data-prsrc]", b=>{ if(src===b.dataset.prsrc) return; if(b.dataset.prsrc==="library" && !lq) lq = mq; else if(b.dataset.prsrc==="mine" && !mq) mq = lq; src = b.dataset.prsrc; menuOpen = ""; A.render(); });
  all("[data-rfm]", b=>{ menuOpen = menuOpen===b.dataset.rfm ? "" : b.dataset.rfm; A.render(); });
  all("[data-rf]", b=>{ F[src][menuOpen] = b.dataset.rf; menuOpen = ""; A.render(); });
  on("[data-libquick]", ()=>{ quick = !quick; A.render(); });
  on("[data-liblight]", ()=>{ light = !light; A.render(); });
  on("#libRetry", ()=>{ libErr = false; A.render(); });
  /* the recipe's page */
  on("#lbBack", ()=>{ if(editing()){ keepPart(editStop); return; } if(A.planPick) A.planPick = null; else page = null; A.render(); });
  const c = openRecipe(), put = f => b=>{ f(b); A.render(); };   // v3.71: the choices of a recipe that is not on a day are kept with its page; app.js changes a planned meal
  if(c){ all("[data-rpset]", put(b=>{ c.o.set = c.o.set===b.dataset.rpset ? "" : b.dataset.rpset; }));
    all("[data-rpslot]", put(b=>{ c.o.slot = b.dataset.rpslot; c.o.set = ""; }));
    all("[data-rpcourse]", put(b=>{ c.o.set = ""; if(c.kind==="lib") c.o.course = b.dataset.rpcourse; else planSaveRecipe(Object.assign({}, c.r, { course:b.dataset.rpcourse })); }));
    all("[data-rpserv]", put(b=>{ c.o.serves = Math.max(1, Math.min(99, (c.o.serves || c.r.servings || 4) + (+b.dataset.rpserv))); }));
    on("#rpList", ()=>A.recipeToList(c.r, c.o.serves)); }
  on("#edCancel", ()=>keepPart(editStop));
  if(A.planAdd){ on("#paTabIng", ()=>tabTo(A.planAdd, "ing")); on("#paTabMethod", ()=>tabTo(A.planAdd, "method")); }
  const ed = editing();
  if(ed){ /* a step's box is as tall as its words. v3.82: measuring it folds it to two lines for a moment, which made the page shorter and moved it: put back */
    const fit = t => { const s = t.closest(".rpage") || t, y = s.scrollTop, h = t.style.height; t.style.height = "auto"; const n = t.scrollHeight+"px"; t.style.height = n; if(s.scrollTop!==y) s.scrollTop = y;
      if(h && n!==h && t===document.activeElement && t.selectionEnd===t.value.length) pageField(s, true); };
    app.querySelectorAll("[data-pstep]").forEach(t=>{ fit(t); t.oninput = ()=>{ ed.steps[+t.dataset.pstep] = t.value; fit(t); }; });
    all("[data-psteprm]", b=>{ ed.steps.splice(+b.dataset.psteprm, 1); ed.mv = -1; A.render(); });
    stepsDrag(ed); on("#edOrig", ()=>origBack(ed));
    on("#pStepAdd", ()=>{ ed.steps.push(""); ed.mv = -1; A.render(); const t = [...app.querySelectorAll("[data-pstep]")].pop(); if(t) t.focus(); }); }
  if(c) for(const p of ["lb","pp"]){ on(`#${p}Ing`, ()=>tabTo(c.o, "ing")); on(`#${p}Method`, ()=>tabTo(c.o, "method")); }
  const sh = $(".rpage"); if(sh){ sh.addEventListener("scroll", tabsStuck, { passive:true }); on(".rpbarback", ()=>{ const b = $("#lbBack, #paBack"); if(b) b.click(); }); sh.addEventListener("focusin", e=>[0,400].forEach(ms=>setTimeout(()=>tabsOff(e.target), ms))); tabsStuck(); }
  on("#lbSave", ()=>{ const L = page && libById(page.id); if(!L) return; const prev = A.snapState(); libAdopt(L); A.render(); A.showUndo(prev, A.tf("{x} saved to your recipes", { x:L.name })); });
  /* Plan on a day */
  const bg = $("#rdBg"); if(bg) bg.onclick = e=>{ if(e.target===bg){ daySheet = null; A.render(); } };
  on("#rdCancel", ()=>{ daySheet = null; A.render(); });
  all("[data-rdslot]", put(b=>{ daySheet.slot = b.dataset.rdslot; })); all("[data-rdcourse]", put(b=>{ daySheet.course = b.dataset.rdcourse; }));
  on("#rdPrev", ()=>{ daySheet.off--; A.render(); });
  on("#rdNext", ()=>{ daySheet.off++; A.render(); });
  /* the web */
  on("#webBack", ()=>{ W = null; A.render(); });
  const f = $("#webForm"), wq = $("#webQ"); if(f) f.onsubmit = e=>{ e.preventDefault(); W.q = wq.value; wq.blur(); webSearch(); };
  if(wq){ wq.oninput = ()=>{ W.q = wq.value; }; if(!W.q && !W.asked && document.activeElement!==wq) wq.focus(); }
  on("#webShare", ()=>{ A.shareInOpen = true; A.render(); });
  { const row = $(".prfilt.sites"), b = row && row.querySelector(".on"); if(b) row.scrollLeft = Math.max(0, b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth)/2); }   // the filter in use stays in view on the sliding row
  all("[data-webscope]", b=>{ if(W.scope===b.dataset.webscope) return; W.scope = b.dataset.webscope; W.run++; W.busy = false; W.err = ""; W.res = null; if(W.q.trim()) webSearch(); else A.render(); });
  /* v3.63: a recipe with a link but no picture (v3.68: or only the small one) gets one in the background */
  if(A.planView==="recipes") setTimeout(()=>planPicBackfill(), 0); }
function wireCards(){ const all = (s, f) => A.app.querySelectorAll(s).forEach(b=>{ b.onclick = ()=>f(b); });
  all("[data-libopen]", b=>{ page = { kind:"lib", id:b.dataset.libopen, tab:"" }; A.render(); });
  all("[data-propen]", b=>{ page = { kind:"mine", id:b.dataset.propen, tab:"" }; A.render(); });
  all("[data-libdays]", b=>{ daySheet = dayPick("lib", b.dataset.libdays); A.render(); });
  all("[data-prdays]", b=>{ daySheet = dayPick("mine", b.dataset.prdays); A.render(); });
  all("[data-libplan]", b=>planIt("lib", b.dataset.libplan));
  all("[data-prplan]", b=>planIt("mine", b.dataset.prplan));
  all("[data-webq]", b=>webOpen(b.dataset.webq));
  all("[data-rfclear]", ()=>{ F[src] = { cuisine:"", course:"", main:"" }; if(src==="library") quick = light = false; A.render(); });
  all("[data-webadd]", b=>{ const x = W && W.res && W.res[+b.dataset.webadd]; if(x) webAdd(x); });
  all("[data-webin]", b=>{ const x = W && W.res && W.res[+b.dataset.webin]; if(x && x.st!=="busy") webInside(x); });
  A.app.querySelectorAll(".rwc img, .rphero img").forEach(i=>{ const u = i.getAttribute("src"); if(i.complete && i.naturalWidth) shown.add(u); else i.onload = ()=>shown.add(u);
    i.onerror = ()=>{ const c = i.closest(".rwc, .rphero"); if(c) c.classList.add("none"); i.remove(); }; }); }   // offline and never seen: the card keeps its name on a plain ground

export function boot(app){ A = app; }
