/* Market List — Recipes as a photo wall (v3.68, O's pick of three designs). Your recipes and the library as tall photo cards two
   across; a tap opens the recipe on its own page; the calendar button on a card plans it; and a web search whose results are
   photo cards with a + that adds the recipe in one tap. Planning, saving and reading a recipe stay in js/plan.js; the app's own
   side comes through A — one object (RECIPES_APP) handed to boot(A). */
import { slideRow, slideClose } from "./slide.js?v=4.14";
import { boot as plusBoot, plusHTML, plusOpen, plusReset, turned } from "./photoplus.js?v=4.14";   /* the + on a recipe's photo */
import { cookFor, addServes, ingWas, planOnce, planEntries, planIngListHTML, planIngScaled, planIngAmt, planWords, planMoveEntry, planUpdateEntry, planRemoveEntry, planSaved, planArchived, planDeleteRecipe, planUnsave, planResave, planCommitAdd, VIA, socialIcon, coursePicker, guessCourse, mealSlotsOn, slotPicker, planAddRecipeTo, planDynHTML, planData, planDiet, planImport, planIngNorm, planIngRow, planMins, planPicBackfill, planPicOk, planQuickAdd, planRecipeStats, planSaveRecipe, planSearchMessage, planStepsHTML, planOriginal, planWeekKeys, playPlan, recipeById, recipeCourse, weekLabel, planCooked, planCookStep, planTimersIn, planPhotoRead, planPhotoGo, planPhotoFix, recipeCuisine, cuisinePicker, stepsShown, recipeColls, inColl, planColls, planCollsOf, planCollPut, planCollDrop, COL_MAX, colClean, planKeepMany, writePlan } from "./plan.js?v=4.14";
import { printWay, printPage, share } from "./platform.js?v=4.14";
import { mainOf } from "./fill.js?v=4.14";
import { textW } from "./tile.js?v=4.14";
let A = null;   // the app's side: set by boot() before anything here runs

/* ── the library's data: sixty recipes, and the photo and credit of each (js/data/, loaded when Recipes is first opened) ──── */
export let LIB = null;
let PHOTOS = {}, libLoading = null, libErr = false;
export function libGet(){ if(LIB) return Promise.resolve(LIB);
  if(!libLoading) libLoading = Promise.all([import("./data/library.js?v=4.14"), import("./data/library-photos.js?v=4.14").catch(()=>({}))])   // without the photos the library still opens
    .then(([m, p])=>{ PHOTOS = p.LIBRARY_PHOTOS || {}; LIB = Array.isArray(m.LIBRARY) ? m.LIBRARY : []; return LIB; }).catch(e=>{ libLoading = null; throw e; });
  return libLoading; }
export function libById(id){ return (LIB||[]).find(r=>r.id===id) || null; }
export function libHeld(L){ return L ? (planData().recipes.find(r=>r && r.lib===L.id) || null) : null; }   // v3.86: also one taken out of Saved that a day still has
export function libMine(L){ const r = libHeld(L); return r && !r.hid ? r : null; }
/* a library recipe becomes one of yours when it is planned or saved — once (lib remembers which), so its ingredients, method and
   link travel with the plan like any recipe, and you can change them */
export function libCopy(L){ return { id:newRid(), name:L.name, emoji:"", ing:L.ing.map(planIngNorm), servings:L.servings||4,
                   src:L.src||"", pic:"", steps:L.steps.slice(), course:L.course||"main", lib:L.id }; }
function newRid(){ return "pr" + Date.now().toString(36) + Math.random().toString(36).slice(2,5); }
function libAdopt(L){ const mine = libHeld(L); if(mine){ planResave(mine.id); return mine.id; } const r = libCopy(L); planSaveRecipe(r); return r.id; }
function libKcal(L){ return L.kcalEst ? A.tf("about {n} kcal", { n:L.kcal }) : A.tf("{n} kcal", { n:L.kcal }); }
const MAINS = [["veg","Vegetarian"],["chicken","Chicken"],["beef","Beef"],["lamb","Lamb"],["pork","Pork"],["fish","Fish & seafood"],["other","Other"]];
const PROTEIN = { chicken:"Chicken", beef:"Beef", lamb:"Lamb", pork:"Pork", fish:"Fish", seafood:"Seafood", vegetarian:"Vegetarian", vegan:"Vegan" };

/* ── what is showing (this visit only) ──────────────────────────────────────────────────────────────────────────────────── */
let q0 = "", quick = false, light = false;   // the search, and the two quick filters
const F = { cuisine:"", course:"", main:"" };   // v3.71: the three filter menus; v4.11: one set, as your recipes and the ideas are one page
let ideasAll = false;   // See all: the ideas as a full wall again
let arch = null;        // the Archive's page: { y } where Recipes was
let menuOpen = "";   // which of them is open
let page = null;    // the recipe page: { kind:"lib"|"mine", id, tab }
let daySheet = null;   // the Plan sheet: { kind:"lib"|"mine"|"read"|"on", id, from, day, slot, serves, at, x } — from = the day its row starts at, x = how far the row is slid; at = { day, id } of the meal being moved
let sortOpen = false;   // the sort menu beside Search
let coll = "", collX = 0;   // v4.05: the collection being looked at in the Library ("" is all of it), and how far their row is slid
let cs = null;         // the sheet of collections: { kind:"of", id | d, sync } the ones a recipe is in (d: one just read in, with its `cols`), or { kind:"one", was, name, ids, err, back } one collection
let rowX = 0;          // how far the row of filters is slid
let W = null;       // Add a recipe, one page: { q, scope:"web"|"tiktok"|…, say, y, busy, err, from:"web"|"model", asked, res:[{ title, url, site, note, pic, st:""|"busy"|"done"|"err", msg, rid }], run }
export function recipesReset(){ plusReset(); page = daySheet = W = cs = arch = null; sortOpen = false; }
/* v4.11: what sliding a recipe does, besides Add to list (js/app.js slideDo) */
export function recipesSlide(act, kind, id){ const prev = A.snapState();
  if(act==="plan"){ daySheet = dayPick(kind, id); A.render(); return; }
  if(act==="arch"){ if(!recipeById(id)) return; planUnsave(id); A.showUndo(prev, A.t("Moved to the archive")); return; }
  if(act==="save"){ const L = libById(id); if(!L) return; const rid = libAdopt(L); A.showUndo(prev, A.t("Saved to Your recipes")); return rid; } }
/* the + on a photo: what its ways do. Saving an idea moves it to your recipes, where its + is the one that takes it back */
function plusAct(k, key){ const i = key.indexOf("|"), kind = key.slice(0, i), id = key.slice(i+1), r = kind==="lib" ? libById(id) : recipeById(id); if(!r) return;
  if(k==="coll"){ cs = { kind:"of", id }; return; }
  if(k==="share"){ A.shareRecipe(r, kind); return; }
  if(k==="save"){ const rid = recipesSlide("save", kind, id); return rid ? "mine|"+rid : ""; }
  if(k==="plan") recipesSlide("plan", kind, id); else A.slideDo(k, key, true); }
export function recipesPageOpen(){ return !!page; }

/* ── likes, dislikes and saves (js/social.js): loaded with the first recipe opened; nothing is drawn until the database answers for this list ─────────── */
let SOC = null, socLoading = null;
function socLoad(){ if(!socLoading) socLoading = import("./social.js?v=4.14").then(m=>{ m.boot(A, { BOOKMARK }); SOC = m; return m; }).catch(e=>{ socLoading = null; throw e; }); return socLoading; }
function soc(){ if(!A.canSplit()) return null; if(!SOC){ socLoad().then(m=>{ m.start(); A.softRender(); }).catch(()=>{}); return null; } SOC.start(); return SOC.live() ? SOC : null; }
export function socStop(){ if(SOC) SOC.stop(); }
/* Delete my account takes this phone's likes back first: it waits for the list's records, five seconds at most */
export async function socWipe(){ if(!A.canSplit() || !socKnown()) return; const m = await socLoad(); m.start(); for(let i=0; i<25 && !m.live(); i++) await new Promise(ok=>setTimeout(ok, 200)); if(m.live()) await m.wipe(); }
/* v4.05: several photos at once (js/batch.js), fetched when Photo is pressed */
let BAT = null, batLoading = null;
export function batchGet(){ if(BAT) return Promise.resolve(BAT); if(!batLoading) batLoading = import("./batch.js?v=4.14").then(m=>{ m.boot(A, { BACK, TICK, PLUS, CUT, JOIN, imgHTML, collsOpen:(d, sync)=>{ cs = { kind:"of", d, sync }; A.render(); }, collsRow, coll:recipesColl, show:n=>{ arch = null; coll = n; q0 = ""; noFilters(); } }); BAT = m; return m; }).catch(e=>{ batLoading = null; throw e; }); return batLoading; }
export function batchFiles(files, y){ batchGet().then(m=>m.start(files, y)).catch(()=>A.showToast("Couldn't open this page. Check your connection and try again.")); }
/* the collection a new recipe goes into without being asked: the one being looked at */
export function recipesColl(){ return coll && !arch && A.planView==="recipes" ? [coll] : []; }
function socKnown(){ try{ return localStorage.getItem("ml_soc_on")==="1"; }catch(e){ return false; } }
/* everyone's comments (js/comments.js) in Settings: its rows, its sheet, its buttons */
export function socRows(rowNL){ return socKnown() && soc() ? SOC.setHTML(rowNL) : ""; }
export function socSheet(){ return SOC ? SOC.commentSheet() : ""; }
export function socWire(){ if(SOC) SOC.wire(null); }
export function socMode(v){ if(A.canSplit()) socLoad().then(m=>{ m.start(); m.setMode(v); }).catch(()=>A.render()); }
/* a recipe saved or taken out of Saved on this phone, wherever that happened (js/plan.js) */
export function socSaved(r, on){ if(socKnown() && A.canSplit()) socLoad().then(m=>m.saved(r, on)).catch(()=>{}); }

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
const CALPLUS = SVG("M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M12 12.500v5M9.500 15h5", 19, 2), PLUS = SVG("M12 5v14M5 12h14", 19, 2.6), BACK = SVG("M15 5l-7 7 7 7", 21, 2.4);
/* v3.86: the icons of the recipe page's three actions and its three dots, as on the approved mock-up */
const FORK = SVG("M7 3v7a2.500 2.500 0 0 0 5 0V3M9.500 12.500V21M17 21V3c-2.500 1.500-3.500 4.500-3.500 7.500 0 2 1.500 3 3.500 3", 32, 1.9);
const BOOKMARK = n => SVG("M6 3.500h12v17l-6-4.600-6 4.600z", n, 2), CART = SVG("M3 4h3l3 11h10l2-7M10 17.600a1.400 1.400 0 1 0 0 2.800a1.400 1.400 0 0 0 0-2.800zM18 17.600a1.400 1.400 0 1 0 0 2.800a1.400 1.400 0 0 0 0-2.800z", 21, 2), CAL = SVG("M6.500 5h11a3 3 0 0 1 3 3v9.500a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM3.500 10h17M8 3v4M16 3v4", 21, 2),
  PEN = SVG("M4 20l1-4L16 5l3 3L8 19z", 22, 2), SEND = SVG("M12 15V4M8 7.500L12 3.500l4 4M5 12v8h14v-8", 22, 2), CLOCK = SVG("M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 7v5l3 2", 14, 2.200),
  POT = n => SVG("M5 10h14v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM2.500 11.500H5M19 11.500h2.500M9 6.500c0-1.500 1.500-1.500 1.500-3M13.500 6.500c0-1.500 1.500-1.500 1.500-3", n, 2.200), CROSS = SVG("M6 6l12 12M18 6L6 18", 22, 2.200), ROWS = SVG("M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01", 22, 2.200), UPDOWN = SVG("M8 19V5M4.500 8.500L8 5l3.500 3.500M16 5v14M12.500 15.500L16 19l3.500-3.500", 21, 2.200), TURN = SVG("M19.500 12a7.500 7.500 0 1 1-2.600-5.700M20 3.500v4.500h-4.500", 19, 2.200), FRAME = SVG("M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5", 19, 2.200), CUT = SVG("M6 3.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 0 0 0-5zM6 15.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 0 0 0-5zM8 7.500L20 17M8 16.500L20 7", 20, 2), JOIN = SVG("M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4", 18, 2.300), BOX = n => SVG("M3.500 5h17v4h-17zM5 9v10.500h14V9M9.500 13h5", n, 2), BIN = SVG("M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13", 20, 2), TICK = n => SVG("M5 12.500l4.500 4.500L19 7.500", n, 2.600), SUN = SVG("M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M18.400 5.600L17 7M7 17l-1.400 1.400", 15, 2.200),
  DOTS = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="19" cy="12" r="2.200"/></svg>`;

/* v3.88: a meal's small picture in the week: its recipe's photo, else the drawing or emoji the app has for it */
/* for sharing (js/sharing.js, js/occasion.js) */
export const picOf = (kind, r) => kind==="lib" ? libPic(r.id) : minePic(r);
export { drawing as recipeDrawing };
export function keepGiven(L){ const out = L.map(r=>{ const lib = r.lib && libById(r.lib) ? r.lib : "", had = lib && libHeld(libById(lib)); if(had){ if(had.hid) planResave(had.id); return had.id; } const id = planKeepMany([r])[0]; if(lib || r.src){ const P = planData(); P.recipes = P.recipes.map(x=>x.id===id ? Object.assign({}, x, lib ? { lib } : {}, r.src ? { src:r.src } : {}) : x); writePlan(P); } return id; }); return out; }
export function mealPic(r, em){ const p = r ? minePic(r) : ""; return `<span class="pcpic" aria-hidden="true">${p ? imgHTML(p, true) : (em || (r ? drawing(r.name, r.ing) : PLATE))}</span>`; }
/* a card: a photo with the name and one line on it. The whole card is the button; the round one on the corner is the second. */
/* v3.92 (O's ask): the wall is a list (1), 2, 3 or 4 across, or variable (0: as wide as its words), as the tiles on Shop are. The markup is one and app.css
   does the rest, but for what a card has room to say: three across and variable keep the first part of the line under the name, four across only the
   name; sorted by longest ago, how long is said there. A name's longest word is made smaller before it is cut in two, as on Shop (textW, js/tile.js). */
/* v4.11: the ideas as one row that slides are photos two across, whatever the layout, as a list or a crossword has no row */
let inRow = false; const cols = () => inRow ? 2 : A.recipeCols();
const wallHTML = (inner, cls) => { const c = cols(); return `<div class="rwall${c===2?"":" c"+(c||"v")}${cls?" "+cls:""}">${inner}</div>`; };
function nameFs(name){ const c = cols(); if(c<3) return ""; const px = c===3 ? 13.5 : 12, box = (Math.min(480, window.innerWidth||390)-28-(c-1)*8)/c - (c===3 ? 22 : 17);
  const w = Math.max(0, ...String(name||"").split(/\s+/).map(x=>textW(x, px, "b")*1.06)); return w>box ? ` style="font-size:${Math.max(9.5, Math.floor(px*box/w*2)/2)}px"` : ""; }
/* o.key: what the + on the photo is for (js/photoplus.js). Four across and in the list there is no room for it, and four across none for the flag: holding does the same */
function cardHTML(o){ const c = cols(); if(c!==2){ const parts = String(o.sub||"").split(" · "); o.sub = c===1 ? o.sub : c===4 ? (sortBy()==="old" && String(o.key||"").startsWith("mine|") ? parts[parts.length-1] : "") : sortBy()==="old" && parts[1] || parts[0]; } const art = o.pic ? imgHTML(o.pic) : `<span class="rwart" aria-hidden="true">${drawing(o.name, o.ing)}</span>`, small = c!==2 || inRow, on = o.key && !small && plusOpen(o.key);
  const card = `<div class="rwc${o.pic?"":" none"}${o.cls?" "+o.cls:""}${on?" tpon":""}"${o.key && !(c===1 && o.slide) ? ` data-tphold="${A.esc(o.key)}"` : ""}><button class="rwopen" ${o.open}>${art}<span class="rwt">${c>0 && c<3 && o.soc ? o.soc.top : ""}<b${nameFs(o.name)}>${A.esc(o.name)}</b>${o.sub || (o.soc && o.soc.sub) ? `<small>${A.esc(o.sub||"")}${o.soc && o.soc.sub ? " "+o.soc.sub : ""}</small>`:""}${o.msg?`<small class="rwmsg">${A.esc(o.msg)}</small>`:""}</span></button>${o.mark && c!==4?`<button class="rwsaved rwmark${o.saved?"":" off"}" ${o.mark[0]} aria-label="${A.esc(o.mark[1])}">${BOOKMARK(18)}</button>`:o.saved && !o.key?`<span class="rwsaved" role="img" aria-label="${A.t("Saved")}">${BOOKMARK(18)}</span>`:""}${o.logo?`<span class="rwlogo">${o.logo}</span>`:""}${o.pin || (o.key && c!==1 && c!==4 ? plusHTML(o.key, o.name, small) : "")}</div>`;
  return c===1 && o.slide ? slideRow(card, o.slide[0], ["add", "plan"], [o.slide[1]], o.key ? `data-tphold="${A.esc(o.key)}"` : "") : card; }   // v4.11: in the list, a recipe slides
function pinHTML(attr, icon, label, cls){ return `<button class="rwpin${cls?" "+cls:""}" ${attr} aria-label="${A.esc(label)}">${icon}</button>`; }

function socTile(r){ const S = soc(); return S ? S.tileHTML(r) : null; }
/* ── your recipes ───────────────────────────────────────────────────────────────────────────────────────────────────────── */
function dayName(k, long){ return new Date(k+"T00:00:00").toLocaleDateString(A.dateLoc(),{ weekday:long===false?"short":"long" }).replace(/\.$/,""); }
function agoWords(k){ const mon = planWeekKeys(0)[0]; if(k>=mon) return A.t("this week");
  const d=new Date(k+"T00:00:00"); d.setDate(d.getDate()-((d.getDay()+6)%7)); const w = Math.max(1, Math.round((new Date(mon+"T00:00:00") - d) / (7*A.DAY_MS)));
  return w===1 ? A.t("last week") : A.tf("{n} weeks ago", { n:w }); }
/* how often and how lately a recipe was planned: "Main · planned 3× · last week" */
function recipeMeta(r, st){ const C = (A.COURSES.find(c=>c[0]===recipeCourse(r)) || [,""])[1], when = !st || !st.n ? A.t("not planned yet") : st.last ? agoWords(st.last) : A.t("coming up");
  return [C ? A.t(C) : "", st && st.n ? A.tf("planned {n}×", { n:st.n }) : "", when].filter(Boolean).join(" · "); }
/* v3.88 (O's pick A): the saved recipes in the order chosen beside Search, kept on this phone (ml_recby, in APP_EXCLUDE_BOOT and APP_EXCLUDE; ml_recsort was v2.05's, and an old phone may still hold it).
   Not had lately (Longest ago until v4.11) goes by the last day a recipe was planned (this week's days count), or cooked, when Cook view was finished. One planned for a later
   week comes after those, and one never planned last. v4.11 (O: "you want to show it on top"): Newest and Oldest go by when a recipe came to the Library: its place in the
   plan's list (recPut, js/plan.js); no date is stored. */
const SORTS = [["old","Not had lately"],["most","Most planned"],["like","Most liked"],["new","Newest"],["first","Oldest"],["az","A to Z"]];
function sortBy(){ let v = ""; try{ v = localStorage.getItem("ml_recby")||""; }catch(e){} return SORTS.some(x=>x[0]===v) && (v!=="like" || soc()) ? v : "most"; }
function lastHad(r, st){ const s = st[r.id] || {}, k = [s.last||"", DAYK.test(r.cooked||"") ? r.cooked : ""].sort().pop();
  return s.next ? { at:"9998", words:A.t("coming up") } : k ? { at:k, words:agoWords(k) } : { at:"9999", words:A.t("not planned yet") }; }
const DAYK = /^\d{4}-\d\d-\d\d$/;
function sortHTML(){ if(planSaved().length<2 && !LIB) return ""; const v = sortBy(), nm = A.t(SORTS.find(x=>x[0]===v)[1]);
  return `<span class="rwsortw"><button class="rwsort${v==="most"?"":" on"}" id="prSort" aria-haspopup="menu" aria-expanded="${sortOpen}" aria-label="${A.esc(A.tf("Sort: {x}", { x:nm }))}">${UPDOWN}</button>${sortOpen ? `<span class="rwsortbg" id="prSortBg"></span><span class="rwsortm" role="menu" aria-label="${A.t("Sort")}">${SORTS.filter(x=>x[0]!=="like" || soc()).map(([k,l])=>`<button role="menuitemradio" aria-checked="${k===v}" data-prsort="${k}"><span>${A.t(l)}</span>${k===v ? TICK(20) : ""}</button>`).join("")}</span>` : ""}</span>`; }
function mineSub(r, st){ const L = r.lib ? libById(r.lib) : null, m = L ? L.minutes : Math.round(+r.minutes||0), s = st[r.id];
  /* v4.11 (O, from the mock-up): the cuisine, then the time. Sorted by not had lately, how long ago takes the time's place; the flag keeps the photo's corner */
  const cu = recipeCuisine(r, L), bits = [cu ? A.t(cu) : "", sortBy()==="old" ? lastHad(r, st).words : m ? planMins(m) : ""].filter(Boolean); if(bits.length<2 && s && s.n && sortBy()!=="old") bits.push(A.tf("planned {n}×", { n:s.n }));
  return bits.length ? A.cap(bits.join(" · ")) : A.t("not planned yet"); }
const cuisWords = r => { const c = recipeCuisine(r, r.lib ? libById(r.lib) : null); return c ? (c+" "+A.t(c)).toLowerCase() : ""; };   // v3.98: "french" in the search finds them too
/* v4.05 (O's pick of four, "Covers on top"): the Library is everything of the household's, and its collections are a row of covers over the wall. A tap on one shows what is
   in it; a tap on the one that is showing opens it to rename it, choose its recipes or delete it. The search and the menus work inside it. */
const collOf = n => planSaved().filter(r=>!n || inColl(r, n));
function coverHTML(rs){ const pics = []; for(let i=rs.length-1; i>=0 && pics.length<4; i--){ const p = minePic(rs[i]); if(p) pics.push(p); }
  return pics.length ? `<span class="rcq${pics.length<4?" one":""}">${pics.slice(0, pics.length<4 ? 1 : 4).map(p=>imgHTML(p)).join("")}</span>` : `<span class="rcq none">${rs.length ? drawing(rs[0].name, rs[0].ing) : BOOKMARK(24)}</span>`; }
function collsHTML(){ if(!planSaved().length) return ""; const all = planColls(); if(coll && !all.includes(coll)) coll = "";
  const b = n => { const rs = collOf(n), on = coll===n, k = rs.length, say = n ? A.tf(k===1 ? "{x}, 1 recipe" : "{x}, {n} recipes", { x:n, n:k }) : ""; return `<button class="rcol${on?" on":""}" data-rcol="${A.esc(n)}" aria-pressed="${on}"${n ? ` aria-label="${A.esc(on ? A.tf("Change {x}", { x:say }) : say)}"` : ""}>${coverHTML(rs)}${on && n ? `<i aria-hidden="true">${PEN}</i>` : ""}<b>${n ? A.esc(n) : A.t("All")}</b><small>${k}</small></button>`; };
  return `<div class="rcols" role="group" aria-label="${A.t("Collections")}">${b("")}${all.map(b).join("")}<button class="rcol new" data-rcolnew><span class="rcq none">${PLUS}</span><b>${A.t("New collection")}</b></button></div>`; }
/* the row on a recipe just read in, and on several */
function collsRow(id, list){ return `<button class="servrow rpserv rpcuis rpcolls" id="${id}"><span class="servlbl">${A.t("Collections")}</span><span class="rpcollv">${list.length ? A.esc(list.join(", ")) : A.t("None")}</span><i aria-hidden="true">›</i></button>`; }
function collSheetHTML(){ if(!cs) return ""; const box = (attr, on, label, extra) => `<button class="rcck" role="checkbox" aria-checked="${!!on}" ${attr}><i aria-hidden="true">${TICK(18)}</i>${label}${extra||""}</button>`;
  if(cs.kind==="of"){ const r = cs.d || recipeById(cs.id); if(!r){ cs = null; return ""; } const held = recipeColls(r), all = planColls(), pic = cs.d ? cs.d.pic || "" : minePic(r);
    return `<div class="sheet-bg" id="collBg"><div class="sheet rcsheet" id="collSheet" role="dialog" aria-modal="true" aria-label="${A.t("Collections")}">
      <div class="disp rdtitle rchead">${pic ? imgHTML(pic, true) : ""}<span>${r.name ? A.esc(r.name) : A.t("Collections")}</span></div>
      <div class="rclist">${all.concat(held.filter(x=>!all.some(y=>y.toLowerCase()===x.toLowerCase()))).map(n=>box(`data-rcin="${A.esc(n)}"`, held.some(x=>x.toLowerCase()===n.toLowerCase()), `<span>${A.esc(n)}</span>`, `<small>${collOf(n).length}</small>`)).join("")}
      <button class="rcck go" id="collNew"><i aria-hidden="true">${PLUS}</i><span>${A.t("New collection")}</span></button>
      ${cs.d ? "" : `<button class="rcck go" id="collRm"><i aria-hidden="true">${BOX(22)}</i><span>${A.t("Archive")}<em>${A.t("Leaves Your recipes. You can put it back.")}</em></span></button>`}</div>
      <button class="newlist" id="collDone">${A.t("Done")}</button></div></div>`; }
  const rs = planSaved().slice().sort((a,b)=>String(a.name||"").localeCompare(String(b.name||""), undefined, { sensitivity:"base" }));
  return `<div class="sheet-bg kbpin" id="collBg"><div class="sheet rcsheet" id="collSheet" role="dialog" aria-modal="true" aria-label="${cs.was ? A.esc(cs.was) : A.t("New collection")}">
    <div class="disp rdtitle">${cs.was ? A.t("Change this collection") : A.t("New collection")}</div>
    <input class="rpin rcname" id="collName" maxlength="${COL_MAX}" value="${A.esc(cs.name)}" placeholder="${A.t("A name, like French cookbook")}" aria-label="${A.t("Name of the collection")}" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" />
    <p class="pimpnote err" id="collErr" role="alert"${cs.err ? "" : " hidden"}>${A.esc(cs.err||"")}</p>
    ${cs.back ? "" : `<p class="palabel">${A.t("Recipes in it")}</p><div class="rclist">${rs.map(r=>box(`data-rcrec="${A.esc(r.id)}"`, cs.ids.has(r.id), `${minePic(r) ? imgHTML(minePic(r)) : `<u aria-hidden="true">${drawing(r.name, r.ing)}</u>`}<span>${A.esc(r.name||"")}</span>`)).join("")}</div>`}
    <button class="newlist" id="collGo">${cs.was ? A.t("Save") : A.t("Create")}</button>
    <div class="rdtwo${cs.was ? "" : " one"}"><button class="optaction" id="collCancel">${A.t("Cancel")}</button>${cs.was ? `<button class="optaction ppdel" id="collDrop">${A.t("Delete collection")}</button>` : ""}</div></div></div>`; }
function wireColls($, on, all){
  { const row = $(".rcols"); if(row){ row.scrollLeft = collX; row.addEventListener("scroll", ()=>{ collX = row.scrollLeft; }, { passive:true }); } }
  const one = (was, back) => { cs = { kind:"one", was, name:was, ids:new Set(was ? collOf(was).map(r=>r.id) : []), err:"", back }; A.render(); if(!was){ const i = $("#collName"); if(i) i.focus({ preventScroll:true }); } };
  all("[data-rcol]", b=>{ const n = b.dataset.rcol; if(n===coll){ if(n) one(n); return; } coll = n; menuOpen = ""; A.render(); });
  all("[data-rcolnew]", ()=>one(""));
  on("#paCols", ()=>{ const d = A.planAdd; if(!d) return; if(!d.cols) d.cols = []; cs = { kind:"of", d }; A.render(); });
  if(!cs) return; const s = cs, bg = $("#collBg"), shut = ()=>{ cs = s.back||null; if(!cs && s.sync) s.sync(); A.render(); }; if(bg){ bg.onclick = e=>{ if(e.target===bg) shut(); }; bg.onkeydown = e=>{ if(e.key==="Escape"){ e.stopPropagation(); shut(); } }; }
  on("#collDone", shut); on("#collCancel", shut); on("#collNew", ()=>one("", s));
  const put = list => { if(s.d) s.d.cols = list; else planCollsOf(s.id, list); };
  all("[data-rcin]", b=>{ const n = b.dataset.rcin, r = s.d || recipeById(s.id); if(!r) return; const l = recipeColls(r), k = l.filter(x=>x.toLowerCase()!==n.toLowerCase()); put(k.length<l.length ? k : l.concat([n])); A.render(); const x = [...A.app.querySelectorAll("[data-rcin]")].find(y=>y.dataset.rcin===n); if(x) x.focus({ preventScroll:true }); });
  on("#collRm", ()=>{ const r = recipeById(s.id); if(!r) return; const prev = A.snapState(); cs = null; if(page && !A.planPick) page = null; planUnsave(r.id); A.showUndo(prev, A.t("Moved to the archive")); });
  /* the ticks of a collection's recipes are drawn where they are: a redraw would drop the keyboard and the place in the list */
  all("[data-rcrec]", b=>{ const id = b.dataset.rcrec, has = !s.ids.has(id); if(has) s.ids.add(id); else s.ids.delete(id); b.setAttribute("aria-checked", has); });
  const i = $("#collName"); if(i){ i.oninput = ()=>{ s.name = i.value; s.err = ""; const e = $("#collErr"); if(e) e.hidden = true; }; i.onkeydown = e=>{ if(e.key==="Enter"){ e.preventDefault(); if(s.was || !s.back) i.blur(); else { const g = $("#collGo"); if(g) g.click(); } } }; }
  { const g = $("#collGo"); if(g) g.onpointerdown = e=>e.preventDefault(); }
  on("#collGo", ()=>{ const n = colClean(s.name), e = $("#collErr"), twin = planColls().some(x=>x.toLowerCase()===n.toLowerCase() && x.toLowerCase()!==s.was.toLowerCase());
    if(!n || twin){ s.err = n ? A.tf("There is already a collection called {x}.", { x:n }) : A.t("Give it a name first."); if(e){ e.textContent = s.err; e.hidden = false; } if(i) i.focus({ preventScroll:true }); return; }
    const prev = A.snapState(); planCollPut(s.was, n, s.ids);
    if(s.back){ const b = s.back, r = b.d || recipeById(b.id); if(r){ const l = recipeColls(r).concat([n]); if(b.d) b.d.cols = l; else planCollsOf(b.id, l); } cs = b; A.render(); return; }
    if(s.was && coll===s.was || !s.was){ coll = n; if(!s.was) collX = 1e6; } cs = null; A.showUndo(prev, s.was ? A.tf("{x} changed", { x:n }) : A.tf("{x} made", { x:n })); });
  on("#collDrop", ()=>{ const prev = A.snapState(); planCollDrop(s.was); coll = ""; cs = null; A.showUndo(prev, A.tf("{x} deleted. Its recipes are still in Your recipes.", { x:s.was })); }); }
function mineList(q, f, skip){ const st = planRecipeStats(), by = sortBy(), n = r => by==="most" ? (st[r.id]||{}).n || 0 : 0, at = r => by==="old" ? lastHad(r, st).at : "", S = by==="like" ? soc() : null, ix = by==="new" || by==="first" ? new Map(planData().recipes.map((r,i)=>[r.id, by==="new" ? -i : i])) : null; q = String(q||"").trim().toLowerCase();
  return collOf(coll).filter(r => (!q || String(r.name||"").toLowerCase().includes(q) || cuisWords(r).includes(q)) && facetFits(mineFacets(r), f, skip) && fast(r))
    .sort((a,b)=>(ix ? ix.get(a.id)-ix.get(b.id) : 0) || (S ? S.score(b)-S.score(a) : 0) || n(b)-n(a) || at(a).localeCompare(at(b)) || String(a.name||"").localeCompare(String(b.name||""), undefined, { sensitivity:"base" })); }
function mineCard(r, st){ const id = A.esc(r.id), day = A.planForDay, nm = r.name || "";
  const add = `data-prplan="${id}|${A.esc(day)}"`;   // v3.63: picking for a day, a tap anywhere on the card plans it there
  return cardHTML({ name:nm, saved:true, slide: day ? null : ["mine|"+id, "arch"], mark: day ? null : [`data-prmark="${id}"`, A.tf("Collections for {x}", { x:nm })], sub:mineSub(r, st), soc:socTile(r), pic:minePic(r), ing:r.ing, open: day ? add : `data-propen="${id}"`,
    key: day ? "" : "mine|"+r.id, pin: day ? pinHTML(add, PLUS, A.tf("Add {x} to {d}", { x:nm, d:dayName(day) }), "add") : "" }); }
/* v3.71 (O's ask): three menus side by side, Cuisine, Course and Main ingredient, the same for Yours and the Library. One is open at a
   time; each choice says how many it would show with the search and the other filters as they are. v3.98: your own recipe has the cuisine it was
   given (recipeCuisine, js/plan.js), else the library's when it came from there. */
function libFacets(L){ return { cuisine:L.cuisine||"", course:L.course||"main", main:mainOf({ name:L.name, ing:L.ing, lib:L.id }, L) }; }
function mineFacets(r){ const L = r.lib ? libById(r.lib) : null; return { cuisine:recipeCuisine(r, L), course:recipeCourse(r), main:mainOf(r, L) }; }
function facetFits(x, f, skip){ return ["cuisine","course","main"].every(k => k===skip || !f[k] || (f[k]==="-" ? !x[k] : x[k]===f[k])); }
function filtered(){ return !!(F.cuisine || F.course || F.main || quick || light); }
function noFilters(){ F.cuisine = F.course = F.main = ""; quick = light = false; }
/* yours and the ideas are one page (v4.11), so a menu counts both. An idea that is saved or in the Archive is counted there and not here */
const ideas = () => { const P = planData().recipes, held = new Set(P.map(r=>r && r.lib).filter(Boolean)); return (LIB||[]).filter(L=>!held.has(L.id)); };
const fast = r => { const L = r.lib ? libById(r.lib) : null, m = L ? L.minutes : Math.round(+r.minutes||0), k = L ? L.kcal : +r.kcal||0; return !(quick && !(m>0 && m<=30)) && !(light && !(k>0 && k<600)); };
/* v3.86 (O's pick): one row that slides: the menus, then the two quick ones; an open menu's choices are under it */
function menusHTML(){ const f = F, mine = collOf(coll), IDS = coll ? [] : ideas(), every = mine.map(mineFacets).concat(IDS.map(libFacets));   // a collection is only what is in it
  const chip = (attr, on, label) => `<button ${attr} class="${on?'on':''}" aria-pressed="${!!on}">${label}</button>`;
  if(!every.length) return "";
  const has = k => new Set(every.map(x=>x[k])), cz = has("cuisine"), cs = has("course"), ms = has("main");
  const opts = { cuisine:[...cz].filter(Boolean).map(c=>[c, A.t(c)]).sort((a,b)=>a[1].localeCompare(b[1])), course:A.COURSES.filter(([k])=>cs.has(k)).map(([k,l])=>[k, A.t(l)]), main:MAINS.filter(([k])=>ms.has(k)).map(([k,l])=>[k, A.t(l)]) };
  if(opts.cuisine.length && cz.has("")) opts.cuisine.push(["-", A.t("No cuisine saved")]);
  const names = { cuisine:A.t("Cuisine"), course:A.t("Course"), main:A.t("Main ingredient") }, keys = Object.keys(names).filter(k=>opts[k].length || f[k]);
  const btn = k => { const on = f[k] && (opts[k].find(o=>o[0]===f[k]) || [,""])[1], open = menuOpen===k;
    return `<button data-rfm="${k}" class="${f[k]?'on':''}" aria-expanded="${open}"${open?' aria-controls="rfPanel"':""} aria-label="${A.esc(on ? names[k]+": "+on : names[k])}"><span>${A.esc(on || names[k])}</span><i aria-hidden="true">${open?"▴":"▾"}</i></button>`; };
  let panel = "";
  if(keys.includes(menuOpen)){ const k = menuOpen, rest = mineList(q0, f, k).map(x=>mineFacets(x)[k]).concat(IDS.filter(L=>libMatch(L, k)).map(x=>libFacets(x)[k])), n = v => rest.filter(y=>v==="-" ? !y : y===v).length;
    const o = (v, l, c) => `<button data-rf="${A.esc(v)}" class="${f[k]===v?'on':''}" aria-pressed="${f[k]===v}"${c || f[k]===v || !v ? "" : " disabled"}>${A.esc(l)} <small>${c}</small></button>`;
    panel = `<div class="prfilt rwcz" id="rfPanel" role="group" aria-label="${A.esc(names[k])}">${o("", A.t("All"), rest.length)}${opts[k].map(([v,l])=>o(v, l, n(v))).join("")}</div>`; }
  return `<div class="prfilt libscroll rfrow" role="group" aria-label="${A.t("Filters")}">${keys.map(btn).join("")}${chip("data-libquick", quick, A.t("Under 30 min"))}${chip("data-liblight", light, A.t("Under 600 kcal"))}</div>${panel}`; }
function noneHTML(q){ return `<div class="rwnone"><p class="hint">${A.t("Nothing found for that.")}</p>${filtered() ? `<button class="optaction" data-rfclear>${A.t("Clear the filters")}</button>` : ""}${q ? `<button class="optaction" data-webq="${A.esc(q)}">${A.SEARCH_SVG} ${A.esc(A.tf("Search the web for “{x}”", { x:q }))}</button>` : ""}</div>`; }
/* v4.11 (O, from the mock-up: page A): Recipes is one page. Your recipes first, with their collections, then the ideas nobody has saved yet, as a full wall until there are
   plenty of your own; then the ideas are one row that slides, with See all. With nothing saved, the ideas are the page. A search or a filter goes through both. */
const PLENTY = 12, ROW_N = 14; let ideasX = 0;
const headHTML = (words, n, act) => `<div class="rwsh"><h2>${words}</h2>${act || `<span>${n}</span>`}</div>`;
function listHTML(){ const st = planRecipeStats(), q = q0.trim(), any = planSaved().length, mine = mineList(q0, F), old = planArchived(), day = A.planForDay, S = soc(), by = sortBy(), pick = q || filtered();
  let L = LIB && !coll ? ideas().filter(x=>libMatch(x)) : [];
  if(by==="az") L.sort((a,b)=>a.name.localeCompare(b.name, undefined, { sensitivity:"base" })); else if(by==="like" && S){ const at = new Map(L.map((x,i)=>[x, i])); L.sort((a,b)=>S.score(b)-S.score(a) || at.get(a)-at.get(b)); }
  const archRow = old.length && !pick && !coll && !day ? `<button class="rwarch" data-archgo>${BOX(22)}<span>${A.t("Archive")}</span><small>${old.length}</small><i aria-hidden="true">›</i></button>` : "";
  let h = "";
  /* v4.11 (O): Just a food is the first tile, only while a dinner is being chosen for a day */
  const c1 = cols()===1, food = day && !q ? `<button class="rwfood${c1 ? " c1" : ""}" id="prFood"><i aria-hidden="true">${FORK}</i><span>${A.t("Just a food")}${cols()===4 ? "" : `<small>${A.t("No recipe needed")}</small>`}</span></button>` : "";
  if(pick && !mine.length && !L.length && (LIB || coll)) return noneHTML(q);
  if(any) h += headHTML(coll ? A.esc(coll) : A.t("Your recipes"), mine.length) + (q || filtered() ? "" : collsHTML()) + (mine.length || food ? wallHTML(food+mine.map(r=>mineCard(r, st)).join(""))
    : coll && !pick ? `<div class="rwnone"><p class="hint">${A.esc(A.tf("Nothing in {x} yet.", { x:coll }))}</p><button class="optaction" data-rcoladd>${A.t("Choose its recipes")}</button></div>` : `<p class="hint rwnomine">${A.t("Nothing of yours matches.")}</p>`);
  else if(!pick) h += `<div class="rwlead"><b>${A.t("Pick a few you like")}</b><span>${A.t("Tap the bookmark to keep one in Your recipes.")}</span></div>`;
  if(food && !any) h = wallHTML(food);
  h += archRow; if(coll) return h;   // a collection is only what is in it, as before v4.11
  if(!LIB) return h + `<p class="hint" role="status" style="text-align:left">${libErr ? A.t("Couldn't open Ideas. Check your connection and try again.") : A.t("Opening Ideas…")}</p>${libErr?`<button class="optaction" id="libRetry">${A.t("Try again")}</button>`:""}`;
  if(!L.length && !pick) return h;   // every idea is saved
  const row = any>=PLENTY && !pick && !ideasAll && !day, words = any ? A.t("More ideas") : A.t("Ideas");
  h += headHTML(words, L.length, row ? `<button data-ideasall>${A.tf("See all {n}", { n:L.length })}</button>` : "");
  if(row){ inRow = true; try{ h += `<div class="rwslide" role="group" aria-label="${words}">${L.slice(0, ROW_N).map(libCard).join("")}</div>`; } finally { inRow = false; } }
  else h += `<div id="libList">${L.length ? wallHTML(L.map(libCard).join("")) : `<p class="hint rwnomine">${A.t("No idea matches.")}</p>`}</div>`;
  return h + `<p class="hint libnote" style="text-align:left">${A.t("Recipes chosen from well-known recipe sites. The method is in our own words; Link opens the original.")} ${A.t("Photos are of the dish, from Wikimedia Commons. Each recipe names its photographer.")}</p>`; }
/* the Archive: a page of Recipes, with its own way back */
function archHTML(){ const l = planArchived(), st = planRecipeStats();
  return `<div class="rwtop"><button type="button" class="rwback" id="archBack" aria-label="${A.t("Back to Recipes")}">${BACK}</button><h2 class="disp">${A.t("Archive")}</h2></div>
    ${l.length ? `<p class="hint rarsay">${A.t("They stay here until you put them back or delete them.")}</p>${l.map(r=>{ const id = A.esc(r.id), p = minePic(r), nm = r.name||"", L = r.lib ? libById(r.lib) : null, m = L ? L.minutes : Math.round(+r.minutes||0), s = st[r.id], at = plannedAhead(r.id);
      const sub = [m ? planMins(m) : "", at ? A.tf("planned for {d}", { d:dayName(at) }) : s && s.n ? A.tf("planned {n}×", { n:s.n }) : ""].filter(Boolean).join(" · ");
      return `<div class="rarc"><button class="raro" data-propen="${id}">${p ? imgHTML(p) : `<u aria-hidden="true">${drawing(r.name, r.ing)}</u>`}<span><b>${A.esc(nm)}</b>${sub ? `<small>${A.esc(sub)}</small>` : ""}</span></button>
        <div class="rarb"><button data-rmback="${id}" aria-label="${A.esc(A.tf("Put {x} back", { x:nm }))}">${A.t("Put back")}</button><button class="del" data-rmdel="${id}" aria-label="${A.esc(A.tf("Delete {x}", { x:nm }))}">${A.t("Delete")}</button></div></div>`; }).join("")}` : `<p class="hint">${A.t("The archive is empty.")}</p>`}`; }

/* ── the library ────────────────────────────────────────────────────────────────────────────────────────────────────────── */
function libMatch(L, skip){ const q = q0.trim().toLowerCase();
  if(q && !(L.name.toLowerCase().includes(q) || L.cuisine.toLowerCase().includes(q) || L.ing.some(x=>String(x.name).toLowerCase().includes(q)))) return false;
  return facetFits(libFacets(L), F, skip) && !(quick && !(L.minutes<=30)) && !(light && !(L.kcal<600)); }
function libCard(L){ const id = A.esc(L.id), day = A.planForDay;
  const mine = libMine(L);
  return cardHTML({ name:L.name, saved:!!mine, slide: day ? null : ["lib|"+id, "save"], mark: day ? null : mine ? [`data-prmark="${A.esc(mine.id)}"`, A.tf("Collections for {x}", { x:L.name })] : [`data-libmark="${id}"`, A.tf("Save {x} to Your recipes", { x:L.name })], sub:A.t(L.cuisine)+" · "+planMins(L.minutes), soc:socTile(L), pic:libPic(L.id), ing:L.ing, open:`data-libopen="${id}"`,
    key: day ? "" : "lib|"+L.id, pin: day ? pinHTML(`data-libplan="${id}|${A.esc(day)}"`, PLUS, A.tf("Add {x} to {d}", { x:L.name, d:dayName(day) }), "add") : "" }); }

/* ── the Recipes view ───────────────────────────────────────────────────────────────────────────────────────────────────── */
export function recipesHTML(){ if(!LIB && !libErr) libGet().then(()=>A.softRender()).catch(()=>{ libErr = true; A.softRender(); });
  const day = A.planForDay;
  const next = day && A.planSeq ? A.dinnerAfter(day) : "";
  const forDay = day ? `<div class="prfor"><span>${A.esc(A.tf(A.planSwap ? "Pick another one for {d}" : A.planSeq ? "Pick a dinner for {d}" : "Adding to {d}", { d:dayName(day) }))}</span>${next ? `<button class="patext" id="prSkip">${A.esc(A.tf("Skip {d}", { d:dayName(day, false) }))}</button>` : ""}<button class="patext" id="prForCancel">${A.t("Cancel")}</button></div>` : "";
  if(W) return `<div class="prview">${forDay}${webHTML()}</div>`;
  if(arch) return `<div class="prview">${archHTML()}</div>`;
  { const S = soc(); if(S){ S.tidy(planSaved()); S.ask(planSaved().concat(ideas()).map(S.key)); } }
  const add = A.plusOn() ? "" : `<button class="rwadd" id="prNew">${PLUS} ${A.t("Add recipe")}</button>`;   // the round + beside the bar adds one (O, 27 December 2026); here only where that button is over Shop's list
  /* v3.63 (O's ask): Add recipe is at the top, and picking for a day has Just a food beside it */
  const find = `<div class="rwfindrow"><label class="rwq">${A.SEARCH_SVG}<input id="prSearch" type="search" enterkeyhint="search" placeholder="${coll ? A.esc(A.tf("Search in {x}", { x:coll })) : A.t("Search")}" value="${A.esc(q0)}" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="${A.t("Search recipes")}" /></label>${sortHTML()}${day ? "" : add}</div>${day && add ? `<div class="rwfindrow two">${add}</div>` : ""}`;
  return `<div class="prview">${forDay}${find}${menusHTML()}<div id="prList">${listHTML()}</div></div>`; }

/* ── a recipe on its own page ───────────────────────────────────────────────────────────────────────────────────────────── */
function hostOf(u){ try{ return new URL(u).hostname.replace(/^www\./,""); }catch(e){ return ""; } }
const httpUrl = u => /^https?:\/\//i.test(String(u||"")) ? String(u) : "";
/* v3.70 (O's ask): Edit happens on this same page. planAdd holds the draft, as it did in the old Edit recipe sheet; the photo, the
   three boxes and the rows stay where they are, and the name, ingredients and steps become fields. */
export function recipeDraft(d){ return JSON.stringify([String(d.name||"").trim(), d.ing, (d.steps||[]).map(x=>String(x||"").trim()).filter(Boolean), d.course||"", typeof d.cuisine==="string" ? d.cuisine : null]); }
/* v3.71: which recipe is open, and from where. Browsed in Recipes, `o` is the page itself; opened from the week, `on` is the planned meal
   and `o` is planPick. `o` holds what is showing: the tab, and which of meal and course is being picked. */
function openRecipe(){ const p = A.planPick;
  if(p){ let e = planEntries(p.day).find(x=>x.id===p.id);
    if(!e){ const D = planData().days, k = Object.keys(D).find(k=>(D[k]||[]).some(x=>x.id===p.id)); if(k){ p.day = k; e = D[k].find(x=>x.id===p.id); } }   // v3.86: moved, or moved back by Undo
    const r = e && e.kind==="recipe" ? recipeById(e.rid) : null; return r ? { on:e, day:p.day, o:p, kind:"mine", r } : null; }
  if(!page) return null;
  /* v3.86: a library recipe that is saved while its page is open goes on as the saved one, and back if Undo takes that away */
  if(page.kind==="lib"){ const m = libMine(libById(page.id)); if(m){ page.lib = page.id; page.kind = "mine"; page.id = m.id; } }
  else if(page.lib && !recipeById(page.id)){ page.kind = "lib"; page.id = page.lib; }
  const r = page.kind==="lib" ? libById(page.id) : recipeById(page.id); return r ? { on:null, o:page, kind:page.kind, r } : null; }
const plannedAhead = id => { const D = planData().days, t = A.dayKey(new Date()); return Object.keys(D).sort().find(k=>k>=t && (D[k]||[]).some(e=>e.rid===id)); };
/* v3.86: the day the Plan button names: the planned meal the page was opened from, else the recipe's next one. None while a recipe is being picked for a day. */
function plannedAt(c){ if(c.on) return { day:c.day, e:c.on }; if(A.planForDay || c.kind!=="mine") return null;
  const D = planData().days, k = plannedAhead(c.r.id); return k ? { day:k, e:D[k].find(e=>e.rid===c.r.id) } : null; }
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
const draftIs = (d, o) => recipeDraft(Object.assign({}, d, { ing:(d.ing||[]).map(planIngNorm).filter(x=>x.name), course:d.course||guessCourse(d.name), cuisine:null }))===recipeDraft(o);   // the cuisine is a label, not a part of the original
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
function tabsHTML(name, idI, idM, tab, n, ns, link, all, site, more, row){ const host = hostOf(link), nm = siteName(link, site);
  const b = (id, k, big, label, ok) => ok ? `<button id="${id}" role="tab" aria-selected="${tab===k}" class="${tab===k?'on':''}"><b>${big}</b><span>${label}</span></button>` : `<button id="${id}" class="ppoff" disabled aria-disabled="true"><b>–</b><span>${label}</span></button>`;
  return `<div class="rphead"><div class="rpbar"><button class="rpbarback" aria-label="${A.t("Back")}">${BACK}</button><span aria-hidden="true">${A.esc(name||"")}</span>${more ? `<button class="rpbarback rpbarmore" data-rpmore aria-label="${A.t("More")}">${DOTS(18)}</button>` : ""}</div><div class="rptabs" role="tablist">${b(idI, "ing", n, A.t("Ingredients"), n || all)}${b(idM, "method", ns===1 ? A.t("1 step") : A.tf("{n} steps", { n:ns }), A.t("Method"), ns || all)}${link ? `<a class="ppsrc" href="${A.esc(link)}" target="_blank" rel="noopener noreferrer" title="${A.esc(host)}" aria-label="${A.esc(A.tf("Link to {x}", { x:nm }))}"><b class="rpsite">${siteIcon(link, nm)}</b><span>${A.esc(nm)}</span></a>` : `<span class="ppsrc ppoff" aria-disabled="true" title="${A.t("No link saved")}"><b>${A.GLOBE_SVG(20)}</b><span>${A.t("Link")}</span></span>`}</div>${row||""}</div>`; }
/* v3.86 (O: "show the name of the website below the little icon ... replace the generic icon for link by relevant icon"): the four social sites have their
   logo here; any other site's own icon is asked for once (the server reads it from the page the recipe came from) and kept on this phone, by site,
   so every recipe from there has it. Until it is here, or when a site has none, the first letter of its name. ml_sites is in APP_EXCLUDE_BOOT and APP_EXCLUDE. */
let _sites = null, _siteBusy = false; const _siteAsked = new Set(), SITE_ICON = /^data:image\/png;base64,[A-Za-z0-9+/=]{1,16000}$/;
function sites(){ if(!_sites){ try{ _sites = JSON.parse(localStorage.getItem("ml_sites")||"{}"); }catch(e){} if(!_sites || typeof _sites!=="object" || Array.isArray(_sites)) _sites = {}; } return _sites; }
function siteName(link, given){ const k = siteKey(link), h = hostOf(link), s = sites()[h]; return k ? VIA[k][0] : given || (s && typeof s.n==="string" && s.n) || h; }
function siteIcon(link, nm){ const k = siteKey(link), s = sites()[hostOf(link)]; if(k) return `<img src="/img/brand/${k}.svg" alt="" />`;
  return s && SITE_ICON.test(s.i||"") ? `<img src="${s.i}" alt="" />` : `<i aria-hidden="true">${A.esc((nm.match(/[\p{L}\p{N}]/u)||["?"])[0].toUpperCase())}</i>`; }
async function siteAsk(link){ const h = hostOf(link), had = sites()[h]; if(!h || siteKey(link) || _siteBusy || _siteAsked.has(h) || navigator.onLine===false) return;
  if(had && Date.now()-(+had.t||0) < (had.i ? 180 : 14)*A.DAY_MS) return;
  _siteAsked.add(h); _siteBusy = true; let d = null;
  try{ const res = await A.apiFetch("/api/recipe", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({ url:link, iconOnly:true }) }); if(res.ok || res.status===404) d = await res.json(); }catch(e){}
  _siteBusy = false; if(!d) return;
  const i = d.icon ? await siteDraw(d.icon) : "", n = String(d.site||"").replace(/\s+/g," ").trim().slice(0,40), all = sites();
  all[h] = Object.assign({ t:Date.now() }, i ? { i } : had && had.i ? { i:had.i } : {}, n ? { n } : {});
  const keys = Object.keys(all).sort((a,b)=>(all[b].t||0)-(all[a].t||0)); keys.slice(60).forEach(k=>{ delete all[k]; });   // the sixty latest
  try{ localStorage.setItem("ml_sites", JSON.stringify(all)); }catch(e){}
  if(i || n) A.softRender(); }
/* drawn at 64 px as a PNG: small, see-through where it was, and nothing of the file itself is kept */
function siteDraw(src){ return new Promise(ok=>{ const im = new Image(); im.onerror = ()=>ok(""); im.onload = ()=>{ try{ const c = document.createElement("canvas"); c.width = c.height = 64; const w = im.naturalWidth||64, h = im.naturalHeight||64, k = 64/Math.max(w,h);
    c.getContext("2d").drawImage(im, (64-w*k)/2, (64-h*k)/2, w*k, h*k); const u = c.toDataURL("image/png"); ok(SITE_ICON.test(u) ? u : ""); }catch(e){ ok(""); } }; im.src = src; }); }
/* v3.86 (O: "show the relevant tag on the picture: total cooking time on right hand side and the rest of tag on left") */
function tagsOf(r, L){ const main = mainOf(r, L), diet = planDiet(r.diet)[0], m = L ? L.minutes : Math.round(+r.minutes||0);
  const kind = L && PROTEIN[L.protein] ? PROTEIN[L.protein] : diet ? PROTEIN[diet] : main && main!=="other" && main!=="veg" ? (MAINS.find(x=>x[0]===main)||[])[1] : "";
  const cz = recipeCuisine(r, L); return { left:[cz ? A.t(cz) : "", kind ? A.t(kind) : "", L && L.kcal ? libKcal(L) : ""].filter(Boolean), time: m ? (!L && r.minutesEst ? A.tf("about {x}", { x:planMins(m) }) : planMins(m)) : "" }; }
const heroHTML = (pic, name, ing, T) => `<div class="rphero${pic?"":" none"}">${pic ? imgHTML(pic, true) : `<span class="rwart" aria-hidden="true">${drawing(name, ing)}</span>`}${T && (T.left.length || T.time) ? `<div class="rptags"><div>${T.left.map(x=>`<span>${A.esc(x)}</span>`).join("")}</div>${T.time ? `<span class="t"><span class="sr">${A.t("Total time")}: </span>${CLOCK}${A.esc(T.time)}</span>` : ""}</div>` : ""}</div>`;
/* v3.86 (O: "I have 3 actions that I think should be displayed: Save, Add to shopping list, Plan"): the same three at the foot of every recipe */
const MORE = SVG("M6 9.500l6 6 6-6", 12, 3);   // Saved opens its collections and Archive
function footHTML(b){ const btn = (x, cls, icon, label, more) => x ? `<button ${x} class="${cls}">${icon}<span>${A.esc(label)}${more||""}</span></button>` : `<button class="${cls}" disabled>${icon}<span>${A.esc(label)}</span></button>`;
  return btn(b.save, "rpact"+(b.saved?" kept":""), BOOKMARK(21), b.saved ? A.t("Saved") : A.t("Save"), b.saved && MORE) + btn(b.list, "rpact", CART, b.for ? A.tf("Add for {n}", { n:b.for }) : A.t("Add to list")) + btn(b.plan, "rpact go", CAL, b.label); }
const PLAN = () => A.tf("Plan {x}", { x:"" }).trim();   // the verb: "Plan" alone is the tab's name, another word in French
const shortDay = k => dayName(k, false), slotName = k => { const x = A.MEAL_SLOTS.find(m=>m[0]===k); return x && mealSlotsOn() ? A.t(x[1]) : ""; };
/* Edit, behind the three dots (O's pick: what is on the page already isn't repeated there). v4.01: Share is a button beside them, and Saved, at the foot, takes a recipe out */
const PRINTER = SVG("M7 8V3.500h10V8M7 17H4.500a1.500 1.500 0 0 1-1.500-1.500V10a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5.500a1.500 1.500 0 0 1-1.500 1.500H17M7 14h10v6.500H7z", 22, 2), BUBBLE = SVG("M5 4.500h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4.500 3.500v-3.500H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z", 22, 2);
/* v4.11 (O: "I want the share to be on top, then I want edit, print, and then feedback at the bottom"), on every recipe, saved or not */
function menuHTML(o, items){ items = [["data-rpshare", SEND, "Share"]].concat(items, [["data-rpprint", PRINTER, "Print"], ["data-rpfeed", BUBBLE, "Feedback"]]); return o.menu ? `<button class="rpdim" data-rpmore aria-label="${A.t("Close")}"></button><div class="rpmenu" role="menu" aria-label="${A.t("More")}">${items.map(([attr, icon, l])=>`<button role="menuitem" ${attr}>${icon}<span>${A.t(l)}</span></button>`).join("")}</div>` : ""; }
/* the recipe as words, for the phone's share sheet, with the amounts for the servings shown */
function ingWords(r, f){ const all = (r.ing||[]).map(planIngNorm).filter(x=>x.name); return all.map(x=>{ const n = planIngScaled(x, f), w = planWords(x, all); return [A.showAmt(planIngAmt(n)), w.main+(w.more ? (/^[,:;]/.test(w.more)?"":" ")+w.more : "")]; }); }
/* v4.11: the recipe on paper (js/printout.js), for the servings shown, with the page's own words and amounts. A Home Screen app on an iPhone shares it as a
   file, and the phone lets that happen only soon after a tap: when the photo took too long, the page is kept and one more tap sends it. */
let PRT = null, prtFile = null, prtBusy = false; const printGet = ()=>PRT || (PRT = import("./printout.js?v=4.14").catch(e=>{ PRT = null; throw e; }));
async function printRecipe(r, serves, L, pic){ const way = printWay(); if(!way){ A.showToast("This phone can't print from the app. Open Market List in Safari and print from there."); return; } if(prtBusy) return; prtBusy = true;
  const n = serves||r.servings||4, f = n/(r.servings||4), ing = ingWords(r, f), steps = stepsShown(r.steps).filter(x=>String(x||"").trim()), link = httpUrl(r.src), cr = L ? PHOTOS[L.id] : null, box = document.createElement("template"), m = L ? L.minutes : Math.round(+r.minutes||0);
  const d = { name:r.name||"", facts:[ing.length ? A.tf("Serves {n}", { n })+(n!==(r.servings||4) ? " ("+A.tf("written for {n}", { n:r.servings||4 })+")" : "") : "", m ? (!L && r.minutesEst ? A.tf("about {x}", { x:planMins(m) }) : planMins(m)) : ""].filter(Boolean).join(" · "), from: link ? A.tf("From {x}", { x:siteName(link, L && L.site) }) : "", pic, credit: pic && cr ? A.tf("Photo: {a}, {b}, cropped", { a:cr.by, b:cr.lic })+". "+A.t("It shows the dish, not this exact recipe.") : "",
    ing, steps:steps.map((_, i)=>{ box.innerHTML = planCookStep(steps, i, r.ing||[], f).html; return [...box.content.childNodes].map(x=>({ t:x.textContent, b:x.nodeName==="B" })); }), w:{ ing:A.t("Ingredients"), method:A.t("Method") } };
  try{ const key = JSON.stringify(d), P = await printGet();
    if(way==="print"){ await P.layPages(await P.drawPages(d)); printPage(); return; }
    A.showToast("In the list that opens, choose Print.");
    if(!prtFile || prtFile.key!==key) prtFile = { key, file:new File([await P.pdfOf(await P.drawPages(d), d.name)], (d.name.replace(/[\\/:*?"<>|\n]+/g, " ").trim().slice(0, 60) || "recipe")+".pdf", { type:"application/pdf" }) };
    await share({ files:[prtFile.file], title:d.name });
  }catch(e){ if(e && e.name==="AbortError") return; A.showToast(e && e.name==="NotAllowedError" && prtFile ? "The page is ready. Choose Print once more." : "Couldn't prepare the page. Try again."); }finally{ prtBusy = false; } }
function recipeWords(r, serves){ const f = (serves||r.servings||4)/(r.servings||4), steps = stepsShown(r.steps).map(x=>String(x||"").trim()).filter(Boolean), link = httpUrl(r.src);
  const ing = ingWords(r, f).map(x=>"- "+x.filter(Boolean).join(" "));
  return [r.name||"", A.tf("Serves {n}", { n:serves||r.servings||4 }), ing.length ? "\n"+A.t("Ingredients")+"\n"+ing.join("\n") : "", steps.length ? "\n"+A.t("Method")+"\n"+steps.map((x,i)=>(i+1)+". "+x).join("\n") : "", link ? "\n"+link : ""].filter(Boolean).join("\n"); }
/* v4.01 (O: "I still want to see serving while I'm on method", then "Side by side for cook and serves"): Cook on the left and Serves on the right, as tall as
   the buttons at the foot, on Ingredients and on Method. While a recipe is read they are part of what stays at the top. In Edit, and on a recipe just read
   in, whose lists are typed in, the row stands in the same place but goes up with the page: the keyboard leaves no room for more over a field.
   `attr` empty: only the number, no buttons. */
function doRow(cook, attr, serves){ const c = cook===undefined ? "" : `<button class="rpcook"${cook ? ` id="${cook}"` : " disabled"}>${POT(24)}${A.t("Cook")}</button>`;
  const s = !serves ? "" : `<div class="servrow rpserv"><span class="servlbl">${A.t("Serves")}</span><div class="qstep2">${attr ? `<button data-${attr}="-1" aria-label="${A.t("Fewer servings")}">−</button>` : "<i></i>"}<span>${serves}</span>${attr ? `<button data-${attr}="1" aria-label="${A.t("More servings")}">+</button>` : "<i></i>"}</div></div>`;
  return c || s ? `<div class="rprow${c && s ? " two" : ""}" role="group">${c}${s}</div>` : ""; }
/* v4.14: whenever the amounts are not the recipe's own, or could be taken for it, a box says for how many they are, why, and what the recipe itself serves. `at` is the planned
   meal the page is about: its number belongs to that day. Otherwise one tap goes back to the recipe's own, or to this home's */
function servesNote(serves, written, at){ const mine = cookFor(), off = serves!==written, n = x => A.esc(String(x)); if(!off && (!mine || mine===written)) return "";
  const own = A.tf("The recipe serves {n}.", { n:n(written) }), usual = mine ? A.tf("You usually cook for {n}.", { n:n(mine) }) : "", far = at && mine ? serves-mine : 0;
  const head = at ? A.tf("For {n} on {d}", { n:n(serves), d:A.esc(shortDay(at.day)) }) : off ? A.tf("Shown for {n}", { n:n(serves) }) : A.tf("As written, for {n}", { n:n(written) });
  const why = at ? (far>0 ? A.tf("{n} more than usual.", { n:far }) : far<0 ? A.tf("{n} fewer than usual.", { n:-far }) : "") : off && mine && serves!==mine ? "" : usual, to = at ? 0 : off ? written : mine;
  return `<div class="ppserves-note rpfor"><span><b>${head}</b><small>${[off ? own : "", why].filter(Boolean).join(" ")}</small></span>${to ? `<button data-rpfor="${to}">${A.tf("Show for {n}", { n:to })}</button>` : ""}</div>`; }
/* on a recipe just read in the amounts are typed in, so they stay as written; the number is for the day and the list */
const readNote = d => { const n = addServes(d), w = d.servings||4; return n===w ? "" : `<div class="ppserves-note rpfor"><span><b>${A.tf("Plan and Add to list use {n}", { n })}</b><small>${A.tf("The recipe serves {n}.", { n:w })} ${A.t("Its amounts below are as written.")}</small></span></div>`; };
/* v3.70 (O's ask: "why do you have a different view? It'd be nice to have the same presentation"). A recipe opened from the web
   search, or read from a link, a photo or text, is laid out like a recipe's own page: photo, name, facts, the three boxes. The name
   and the ingredients can still be put right, and the meal, course and servings are under the list, before it is saved or planned. */
/* v3.98 (O: "it doesn't show status of what it is doing while processing the photo"): the photo itself, and under it the three things being done, each ticked as it
   ends. A failure stays on this page, with the photo, and two ways on. */
function shotPageHTML(d){ const s = d.shot, err = !d.impBusy && d.impErr ? A.t(d.impErr) : "", steps = ["Preparing the photo…", "Reading the recipe…", "Adding the picture…"], done = ["Photo ready", "Recipe read", "Picture added"];
  return `<div class="sheet-bg rpbg" id="paBg"><div class="sheet rpage" id="paSheet" role="dialog" aria-modal="true" aria-label="${A.t("Add recipe")}">
    <div class="rphero shot">${s.url ? imgHTML(s.url, true) : ""}</div><button class="rpback" id="paBack" aria-label="${A.t("Back")}">${BACK}</button>
    <div class="rpbody"><h2 class="disp">${A.t("Recipe from a photo")}</h2>
      ${err ? `<p class="pimpnote err shoterr" role="alert">${A.esc(err)}</p>${s.small ? `<button class="newlist" id="paShotAgain">${A.t("Try again")}</button>` : ""}<button class="optaction" id="paShotOther">${A.t("Choose another photo")}</button>`
      : `<div class="shotsteps" role="status" aria-live="polite">${steps.map((x, i)=>`<p class="${i<s.stage ? "ok" : i===s.stage ? "now" : ""}"${i>s.stage ? ' aria-hidden="true"' : ""}>${i<s.stage ? TICK(20) : i===s.stage ? `<span class="spin" aria-hidden="true"></span>` : `<i aria-hidden="true"></i>`}<span>${A.t(i<s.stage ? done[i] : x)}</span></p>`).join("")}</div>${s.slow && s.stage===1 ? `<p class="pimpnote" role="status">${A.t("Still reading. A full page can take up to a minute.")}</p>` : ""}${s.small ? `<button class="optaction" id="paShotMore">${PLUS} ${A.t("Add a page or another recipe")}</button>` : ""}`}
    </div></div></div>`; }
export function readPageHTML(){ const d = A.planAdd; if(!d || d.edit || d.kind!=="recipe") return "";
  if(d.shot && !d.read && d.step!=="form") return shotPageHTML(d);
  const busy = !!(d.web && d.impBusy); if(!busy && !(d.read && d.step==="form")) return "";
  const steps = stepsShown(d.steps).filter(x=>String(x||"").trim()), n = d.ing.length, ns = steps.length, link = httpUrl(d.src || (busy ? d.web.url : "")), host = hostOf(link);
  const pic = d.hero || (busy || !planPicOk(d.pic) ? d.webPic || "" : d.pic), name = busy ? d.web.title : d.name||"";
  const tab = d.tab==="method" && ns ? "method" : "ing";
  const more = !busy && !!name, r = { name, ing:d.ing, minutes:d.minutes, minutesEst:d.minutesEst, diet:d.diet, cuisine:d.cuisine };
  if(link && !busy) setTimeout(()=>siteAsk(link), 0);
  return `<div class="sheet-bg rpbg kbpin" id="paBg"><div class="sheet rpage" id="paSheet" role="dialog" aria-modal="true" aria-label="${A.t("Add recipe")}">
    ${heroHTML(pic, name, d.ing, busy ? null : tagsOf(r, null))}
    <button class="rpback" id="paBack" aria-label="${A.t("Back")}">${BACK}</button>${more ? `<button class="rpback rpmore" data-rpmore aria-label="${A.t("More")}">${DOTS(22)}</button>` : ""}
    <div class="rpbody">
      ${busy ? `<h2 class="disp">${A.esc(name)}</h2>` : `<input class="rpin rpname" id="paName" value="${A.esc(name)}" placeholder="${A.t("Recipe name")}" aria-label="${A.t("Recipe name")}" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" />`}
      ${busy ? `<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${A.t("Reading the recipe…")}</div>` : `${d.shot && pic ? `<div class="shotfix" role="group" aria-label="${A.t("Picture")}"><button data-shotfix="turn">${TURN}<span>${A.t("Turn")}</span></button>${d.shot.box ? `<button data-shotfix="whole">${FRAME}<span>${A.t(d.shot.whole ? "Only the dish" : "Whole photo")}</span></button>` : ""}${d.many ? "" : `<button id="paShotMore">${PLUS}<span>${A.t("Add a page")}</span></button>`}</div>` : ""}${d.about ? `<p class="paabout">${A.esc(d.about)}</p>` : ""}
      ${tabsHTML(name, "paTabIng", "paTabMethod", tab, n, ns, link, false, "", more)}
      ${doRow(undefined, "paserv", addServes(d))}
      <div class="rppart${d.hold?" hold":""}">${readNote(d)}
      ${tab==="method" ? planStepsHTML(steps, d.ing, 1) : cuisinePicker(recipeCuisine(d))+collsRow("paCols", d.cols||[])+ingEditHTML(d)}</div>`}
    </div>
    ${busy ? "" : `<div class="rpfoot three">${footHTML({ save:'id="paSaveOnly"', list: n ? 'id="paList"' : "", plan: d.pick ? 'id="paGo"' : 'id="paPlan"', label: d.pick ? A.tf("Add to {x}", { x:shortDay(d.pick) }) : PLAN() })}</div>`}
  </div>${more ? menuHTML(d, [['id="paEdit"', PEN, "Edit"]]) : ""}</div>`; }
export function recipePageHTML(){ return recipeHTML() || (BAT && !A.planAdd && A.planView==="recipes" ? BAT.html() : ""); }   // several photos being read stay behind a recipe opened from them
function recipeHTML(){ if(A.planAdd && A.planAdd.edit && !editing()) A.planAdd = null;
  const c = openRecipe(); if(!c){ if(!A.planPick) page = null; return ""; }
  const { on, o, r } = c, isLib = c.kind==="lib", ed = editing(), P = on ? "pp" : "lb";
  if(!isLib && r.lib && !LIB && !libErr) libGet().then(()=>A.softRender()).catch(()=>{ libErr = true; });   // its photo comes with the library, which the week has not opened
  const L = isLib ? r : (r.lib ? libById(r.lib) : null), pic = isLib ? libPic(r.id) : minePic(r), link = httpUrl(r.src), host = hostOf(link), written = r.servings || 4;
  const steps = ed ? ed.steps : stepsShown(r.steps).filter(x=>String(x||"").trim()), ing = ed ? ed.ing : r.ing || [], ns = steps.length, n = ing.length;
  const at = ed ? null : plannedAt(c), v = { serves: (at ? at.e.serves : o.serves || cookFor()) || written };
  const tab = ed ? (o.tab==="method" || (!o.tab && !n && ns) ? "method" : "ing") : o.tab==="method" && ns ? "method" : o.tab==="ing" && n ? "ing" : n ? "ing" : ns ? "method" : "";
  if(!ed && tab!==o.tab) o.tab = tab;   // v3.70: Edit opens on the list being looked at, even after the last step was removed
  const cr = L ? PHOTOS[L.id] : null, id = A.esc(r.id), day = on ? "" : A.planForDay, saved = !isLib && !r.hid, about = r.about || (L && L.about) || "";
  if(ed) o.menu = false; if(link && !ed) setTimeout(()=>siteAsk(link), 0);
  const has = ed ? { s:stepsShown(r.steps).filter(x=>String(x||"").trim()).length, n:(r.ing||[]).length } : { s:ns, n }, row = doRow(has.s ? (ed ? "" : "rpCook") : undefined, ed ? "" : "rpserv", has.n ? (ed ? written : v.serves) : 0);
  const foot = ed ? `<button class="optaction" id="edCancel">${A.t("Cancel")}</button><button class="newlist" id="paGo">${A.t("Save")}</button>`
    : footHTML({ saved, save:'id="lbSave"', for: n && v.serves!==written ? v.serves : 0, list: n ? `id="${on?"ppList":"rpList"}"` : "",
        plan: day ? `data-${isLib?"lib":"pr"}plan="${id}|${A.esc(day)}"` : at ? 'id="rpDay"' : `data-${isLib?"lib":"pr"}days="${id}"`,
        label: day ? A.tf("Add to {x}", { x:shortDay(day) }) : at ? [A.cap(shortDay(at.day)), slotName(at.e.slot)].filter(Boolean).join(" · ") : PLAN() });
  return `<div class="sheet-bg rpbg${ed?" kbpin":""}" id="${P}Bg"><div class="sheet rpage${ed?" editing":""}" id="${P}Sheet" role="dialog" aria-modal="true" aria-label="${ed ? A.t("Edit recipe") : A.esc(r.name||"")}">
    ${heroHTML(pic, r.name, ing, tagsOf(ed && typeof ed.cuisine==="string" ? Object.assign({}, r, { cuisine:ed.cuisine }) : r, L))}
    <button class="rpback" id="lbBack" aria-label="${ed ? A.t("Cancel") : A.t("Back")}">${BACK}</button>${ed ? "" : `<button class="rpback rpmore" data-rpmore aria-label="${A.t("More")}">${DOTS(22)}</button>`}
    <div class="rpbody">
      ${ed ? `<input class="rpin rpname" id="paName" value="${A.esc(ed.name||"")}" placeholder="${A.t("Recipe name")}" aria-label="${A.t("Recipe name")}" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" />` : `<h2 class="disp">${A.esc(r.name||"")}</h2>`}
      ${about ? `<p class="paabout">${A.esc(about)}</p>` : ""}
      ${!ed && soc() ? SOC.rowHTML(r, saved) : ""}
      ${tabsHTML(ed ? ed.name||r.name : r.name, on ? "ppIng" : "lbIng", on ? "ppMethod" : "lbMethod", tab, n, ns, link, !!ed, L && L.site, !ed, ed ? "" : row)}${ed ? row : ""}
      <div class="rppart${o.hold?" hold":""}">${ed || !n ? "" : servesNote(v.serves, written, at)}
      ${ed ? (tab==="method" ? stepsEditHTML(ed) : ingEditHTML(ed)) : tab==="method" ? planStepsHTML(steps, ing, v.serves/written) : tab==="ing" ? planIngListHTML(ing, v.serves/written) : `<p class="hint" style="text-align:left">${A.t("Nothing written yet. Tap Edit to add the ingredients.")}</p>`}
      ${ed ? `<p class="palabel rpcourse">${A.t("Course")}</p>${coursePicker("pacourse", ed.course || guessCourse(ed.name))}${cuisinePicker(typeof ed.cuisine==="string" ? ed.cuisine : recipeCuisine(r, L))}${origHTML(ed, r)}<button class="optaction ppdel" data-precdel="${id}">${A.t("Delete recipe")}</button>` : ""}
      ${!ed && soc() ? SOC.boxHTML(r)+SOC.commentsHTML(r) : ""}
      ${isLib || ed ? "" : `<p class="rpnote">${A.esc(recipeMeta(r, planRecipeStats()[r.id]))}</p>`}
      ${cr && !ed ? `<p class="rpnote">${A.tf("Photo: {a}, {b}, cropped", { a:`<a href="${A.esc(cr.src)}" target="_blank" rel="noopener noreferrer">${A.esc(cr.by)}</a>`, b: cr.url ? `<a href="${A.esc(cr.url)}" target="_blank" rel="noopener noreferrer">${A.esc(cr.lic)}</a>` : A.esc(cr.lic) })}. ${A.t("It shows the dish, not this exact recipe.")} ${A.tf("Timer sound: {a}, Pixabay.", { a:"Fronbondi_Skegs" })}</p>` : ""}
      </div>
    </div>
    <div class="rpfoot${ed ? "" : " three"}">${foot}</div>
  </div>${ed ? "" : cookHTML(c, steps, ing, v.serves/written, pic)}${menuHTML(o, [[isLib ? 'id="lbEdit"' : `data-predit="${id}"`, PEN, "Edit"]])}${!ed && soc() ? SOC.sheetHTML() : ""}</div>`; }

/* ── Cook view (v3.88, O's pick 1): one step at a time over the recipe's page, in large type, with its amounts in the words and its timers as big
   buttons. Closed half-way, it opens on that step again for the rest of the evening. Finish keeps the day a saved recipe was cooked.
   In Edit its button stays, greyed, so that nothing moves when Edit is pressed (v3.80, O's ask). ────────── */
const cookAt = new Map(), COOK_KEEP = 6*3600000;   // recipe → { i, t }: this visit only
const cookKey = c => c.r.lib || c.r.id;
function cookHTML(c, steps, ing, f, pic){ const k = c.o.cook, n = steps.length; if(!k) return ""; if(!n){ c.o.cook = null; return ""; }
  const i = k.i = Math.max(0, Math.min(n-1, k.i)), nm = A.esc(c.r.name||""), last = i===n-1, s = planCookStep(steps, i, ing, f), long = s.text.length>230 ? " longer" : s.text.length>140 ? " long" : "";
  const bar = `<div class="ckbar"><button class="rpbarback" id="ckClose" aria-label="${A.t("Close")}">${CROSS}</button><span><b>${nm}</b>${f!==1 ? `<small>${A.tf("Amounts for {n}, the recipe serves {m}", { n:Math.round(f*(c.r.servings||4)), m:c.r.servings||4 })}</small>` : A.screenKept() ? `<small>${SUN}${A.t("Screen stays on")}</small>` : ""}</span>${ing.length && !k.fin ? `<button class="rpbarback" id="ckIng" aria-label="${A.t("Ingredients")}">${ROWS}</button>` : ""}</div>`;
  const list = ing.map(x=>planIngScaled(x, f)), was = ingWas(ing, f);
  const body = k.fin ? `<div class="ckfin">${pic ? `<div class="ckpic">${imgHTML(pic, true)}</div>` : ""}<h2 class="disp">${A.esc(A.tf("{x} is ready", { x:c.r.name||"" }))}</h2>${k.kept ? `<p>${A.t("Marked as cooked today.")}</p>` : ""}</div>
      <div class="cknav"><button id="ckBack">${A.t("Back")}</button><button class="go" id="ckDone">${A.t("Done")}</button></div>`
    : `<div class="ckseg" role="img" aria-label="${A.tf("Step {n} of {m}", { n:i+1, m:n })}">${steps.map((_, j)=>`<i class="${j<i?"d":j===i?"n":""}"></i>`).join("")}</div>
      ${planTimersIn(steps).filter(x=>x.i!==i).map(x=>`<button class="ckstrip" data-ckto="${x.i}"><span>${A.tf("Step {n} timer", { n:x.i+1 })}</span><b data-ptclk="${A.esc(x.key)}">${x.clock}</b></button>`).join("")}
      <div class="ckbig"><p class="cktext${long}" id="ckText">${s.html}</p>${s.timers}</div>
      <p class="ckthen">${last ? A.t("Last step") : `<b>${A.t("Then:")}</b> ${A.esc(steps[i+1])}`}</p>
      <div class="cknav"><button id="ckBack"${i ? "" : " disabled"}>${A.t("Back")}</button><button class="go" id="ckNext">${last ? A.t("Finish") : A.t("Next")}</button></div>`;
  return `<div class="ckview" id="ckView" role="dialog" aria-modal="true" aria-label="${A.esc(A.tf("Cook: {x}", { x:c.r.name||"" }))}"><div class="ckin">${bar}${body}</div>${k.ing && !k.fin ? `<div class="sheet-bg" id="ckIngBg"><div class="sheet" id="ckIngSheet" role="dialog" aria-modal="true" aria-label="${A.t("Ingredients")}"><div class="disp rdtitle">${A.t("Ingredients")}</div><ul class="ppings">${list.map((x, j)=>planIngRow(x, undefined, list, false, was[j])).join("")}</ul><button class="optaction" id="ckIngOk">${A.t("Close")}</button></div></div>` : ""}</div>`; }
function wireCook(c, $, on){ const n = (Array.isArray(c.r.steps) ? c.r.steps : []).filter(x=>String(x||"").trim()).length, key = cookKey(c), k = c.o.cook;
  const draw = f => { A.render(); const b = $(f||"#ckNext"); if(b) b.focus({ preventScroll:true }); }, keep = ()=>cookAt.set(key, { i:k.i, t:Date.now() });
  on("#rpCook", ()=>{ const m = cookAt.get(key); c.o.menu = false; c.o.cook = { i: m && Date.now()-m.t<COOK_KEEP ? m.i : 0 }; draw(); });
  if(!k) return; const shut = ()=>{ c.o.cook = null; draw("#rpCook"); };
  on("#ckClose", shut); on("#ckDone", shut);
  const ing = v => ()=>{ k.ing = v; draw(v ? "#ckIngOk" : "#ckIng"); }; on("#ckIng", ing(true)); on("#ckIngOk", ing(false));
  { const bg = $("#ckIngBg"); if(bg) bg.onclick = e=>{ if(e.target===bg) ing(false)(); }; }
  A.app.querySelectorAll("[data-ckto]").forEach(b=>{ b.onclick = ()=>{ k.i = +b.dataset.ckto; keep(); draw(); }; });
  on("#ckBack", ()=>{ if(k.fin){ k.fin = false; if(k.kept){ planCooked(c.r.id, k.was); k.kept = false; } } else k.i--; keep(); draw(); });
  on("#ckNext", ()=>{ if(k.i<n-1){ k.i++; keep(); draw(); return; }
    k.fin = true; cookAt.delete(key); if(c.kind==="mine"){ k.was = c.r.cooked||""; k.kept = true; planCooked(c.r.id, A.dayKey(new Date())); } draw("#ckDone"); });
  const v = $("#ckView"); if(v) v.onkeydown = e=>{ if(e.key==="Escape"){ e.stopPropagation(); if(k.ing) ing(false)(); else shut(); } }; }
/* v3.88 (O: "when on methods, make sure the screen stays on as well"): the page asks for the screen while a method is being read, in Cook view or not */
export function recipeAwake(){ if(BAT && BAT.busy()) return true; const d = A.planAdd; if(d && !d.edit) return d.kind==="recipe" && d.step==="form" && !!d.read && d.tab==="method";
  if(editing() || !(A.planPick || A.planView==="recipes")) return false; const c = openRecipe(); return !!c && !!(c.o.cook || c.o.tab==="method"); }

/* ── Plan: the days from today in one row that slides, and the meal, on one sheet; a planned meal is moved, copied or removed on the same one ─────── */
const dayPlus = (k, n) => { const d = new Date(k+"T12:00:00"); d.setDate(d.getDate()+n); return A.dayKey(d); }, sevenFrom = k => [0,1,2,3,4,5,6].map(i=>dayPlus(k, i));
/* v4.01 (O: "I would like to be able to scroll left right with the dates"): twelve weeks from today; from the week of the meal itself when that has passed */
function rowDays(s){ const t = A.dayKey(new Date()), end = [dayPlus(t, 83), dayPlus(s.from, 27)].sort()[1], ks = []; for(let k = s.from<t ? s.from : t; k<=end; k = dayPlus(k, 1)) ks.push(k); return ks; }
const daysAt = (k, not) => planEntries(k).filter(e=>e.id!==not);
/* the first of the seven days that has no such meal yet, else the first */
function freeDay(from, slot){ const ks = sevenFrom(from); return ks.find(k=>!planEntries(k).some(e=>!mealSlotsOn() || (e.slot||"dinner")===slot)) || ks[0]; }
function sheetName(){ const d = daySheet; if(d.kind==="read") return (A.planAdd && A.planAdd.name) || ""; const r = d.kind==="lib" ? libById(d.id) : recipeById(d.id); return r ? r.name||"" : null; }
export function daySheetHTML(){ return dayPlanHTML()+collSheetHTML(); }
function dayPlanHTML(){ if(!daySheet) return ""; const s = daySheet, nm = sheetName(), on = s.kind==="on", me = on ? planEntries(s.at.day).find(e=>e.id===s.at.id) : null;
  if(nm===null || (on && !me) || (s.kind==="read" && !A.planAdd)){ daySheet = null; return ""; }
  const today = A.dayKey(new Date()), fmt = o => { const x = new Intl.DateTimeFormat(A.dateLoc(), o); return k => x.format(new Date(k+"T00:00:00")).replace(/\.$/,""); };
  const f = (k, o) => fmt(o)(k), wd = fmt({ weekday:"short" }), whole = fmt({ weekday:"long", day:"numeric", month:"long" });
  const cell = k => { const n = daysAt(k, on ? s.at.id : "").length; return `<button data-rdday="${k}" class="${k===s.day?'on':''}" aria-pressed="${k===s.day}"${k===today?' aria-current="date"':''} aria-label="${A.esc(whole(k))}${n ? ", "+A.esc(n===1 ? A.t("1 meal") : A.tf("{n} meals", { n })) : ""}">${A.esc(wd(k))}<b>${+k.slice(8)}</b><i${n?' class="has"':''} aria-hidden="true"></i></button>`; };
  const there = daysAt(s.day, on ? s.at.id : "").map(e=>{ const x = e.kind==="recipe" ? recipeById(e.rid) : null; return A.cap((x && x.name) || e.name || ""); }).filter(Boolean);
  const near = s.day>=today && s.day<=dayPlus(today, 6), dl = near ? f(s.day, { weekday:"short" }) : f(s.day, { weekday:"short", day:"numeric", month:"short" }), ml = slotName(s.slot).toLowerCase();
  const same = on && s.day===s.at.day, still = same && (me.slot||"")===(s.slot||""), where = ml ? { d:dl, m:ml } : { d:dl };
  const go = still ? A.t("Pick another day or meal") : on ? (same ? (ml ? A.tf("Change to {m}", { m:ml }) : A.t("Move")) : A.tf(ml ? "Move to {d}, {m}" : "Move to {d}", where)) : A.tf(ml ? "Plan for {d}, {m}" : "Plan for {d}", where);
  return `<div class="sheet-bg" id="rdBg"><div class="sheet" id="rdSheet" role="dialog" aria-modal="true" aria-label="${on ? A.t("Move this meal") : A.esc(A.tf("Plan {x}", { x:nm }))}">
    <div class="disp rdtitle">${on ? A.t("Move this meal") : A.esc(A.tf("Plan {x}", { x:nm }))}</div>
    <div class="rdhead"><b id="rdMonth"></b><button id="rdToday">${A.t("Today")}</button></div>
    <div class="rddays" role="group" aria-label="${A.t("Day")}">${rowDays(s).map(cell).join("")}</div>
    <p class="rdthere">${there.length ? A.esc(A.tf("Already there: {x}", { x:there.join(", ") })) : same ? A.t("It is on this day now") : A.t("Nothing planned that day yet")}</p>
    ${mealSlotsOn() ? `<p class="palabel">${A.t("Meal")}</p>${slotPicker("rdslot", s.slot)}` : ""}
    <button class="newlist" id="rdGo"${still?" disabled":""}>${A.esc(go)}</button>
    ${on ? `<div class="rdtwo"><button class="optaction" id="rdCopy"${still?" disabled":""}>${A.t("Copy instead")}</button><button class="optaction ppdel" id="rdRemove">${A.t("Remove from day")}</button></div>` : ""}
    <button class="optaction rdclose" id="rdCancel">${A.t("Cancel")}</button>
  </div></div>`; }
/* the row of days: it stays where it was slid to when a day or a meal is tapped, and the months in view are named over it. Opened, it starts at its first
   week, or as far on as the chosen day needs to be seen */
function dayRow(row, s, month, back){ const bs = [...row.children], step = bs[1].offsetLeft-bs[0].offsetLeft, at = k => Math.max(0, bs.findIndex(b=>b.dataset.rdday===k)), seen = Math.max(1, Math.floor((row.clientWidth-12)/step));
  const m = new Intl.DateTimeFormat(A.dateLoc(), { month:"long" }), nm = i => A.cap(m.format(new Date(bs[Math.max(0, Math.min(bs.length-1, i))].dataset.rdday+"T00:00:00")));
  if(s.x===undefined) s.x = step*Math.max(at(s.from), at(s.day)-seen+1);
  row.scrollLeft = s.x;
  const name = ()=>{ s.x = row.scrollLeft; const i = Math.round(s.x/step), a = nm(i), b = nm(i+seen-1), t = a===b ? a : a+" – "+b; if(month.textContent!==t) month.textContent = t; };
  row.addEventListener("scroll", name, { passive:true }); name();
  back.onclick = ()=>row.scrollTo({ left:step*at(A.dayKey(new Date())), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
function planned(name, day, prev, rid){ playPlan(true); if(A.planForDay===day) A.planSwapEnd(day); const away = !planWeekKeys(0).includes(day) && !planWeekKeys(1).includes(day);
  const d = away ? new Date(day+"T00:00:00").toLocaleDateString(A.dateLoc(),{ weekday:"long", day:"numeric", month:"short" }) : dayName(day);
  /* v4.11 (O): Single meal in Week's + goes on to the next day without a dinner, until there is none or it is cancelled */
  const next = A.planForDay===day && A.planSeq ? A.dinnerAfter(day) : ""; if(next){ page = daySheet = W = null; A.planForDay = next; A.showUndo(prev, A.tf("{x} added to {d}. Now {n}", { x:name, d, n:dayName(next) })); window.scrollTo(0,0); return; }
  if(A.planForDay){ A.planPickDone(); recipesReset(); } daySheet = null;   // v3.63: picked for a day — back to the week, where it now shows
  const r = recipeById(rid), e = planEntries(day).filter(x=>x.rid===rid).pop();   // v4.14: for how many, when it isn't the recipe's own number
  A.showUndo(prev, r && e && e.serves && e.serves!==(r.servings||4) ? A.tf("{x} added to {d}, for {n}", { x:name, d, n:e.serves }) : A.tf("{x} added to {d}", { x:name, d })); }
/* the sheet starts at today, or at the week the Plan page is showing when that is a later one, on the first day without a dinner, with the servings of the page it was opened from */
function dayPick(kind, id){ const p = page && page.id===id ? page : {}, today = A.dayKey(new Date()), mon = planWeekKeys(A.planWeek)[0], from = mon>today ? mon : today;
  return { kind, id, from, day:freeDay(from, "dinner"), slot:"dinner", serves:p.serves || cookFor() }; }
function planIt(kind, v, o){ const i = v.lastIndexOf("|"), id = v.slice(0,i), day = v.slice(i+1), r = kind==="lib" ? libById(id) : recipeById(id); if(!r || !day) return;
  const p = o || (page && page.id===id ? { serves:page.serves } : {});
  planOnce(day, kind==="lib" ? { lib:r.id, name:r.name } : { rid:r.id, name:r.name, not:A.planSwap && A.planSwap.id }, ()=>{ const prev = A.snapState(), rid = kind==="lib" ? libAdopt(r) : r.id;
    if(planAddRecipeTo(day, rid, p)) planned(r.name||"", day, prev, rid); }); }
/* a recipe just read in: saved first, then planned or opened to edit; its page goes on as the saved recipe's */
function readKeep(){ const d = A.planAdd; if(!d || !(d.name||"").trim()){ A.showToast(A.t("A recipe needs a name.")); return ""; }
  const rid = d.rid = newRid(); d.menu = false; planCommitAdd("keep"); if(d.many) d.many(rid); return rid; }
function readOpen(rid){ if(A.planView!=="recipes"){ A.planView = "recipes"; } page = { kind:"mine", id:rid, tab:"" }; }
function sheetGo(copy, sure){ const s = daySheet; if(!s) return;
  /* v4.07: the same meal on one day twice is asked about first; another meal of the same day for the one that is there is only a change */
  if(!sure && s.kind==="read" && (A.planAdd && (A.planAdd.name||"").trim())){ planOnce(s.day, { name:A.planAdd.name }, ()=>sheetGo(copy, true)); return; }
  if(!sure && s.kind==="on" && (copy || s.day!==s.at.day)){ const e = planEntries(s.at.day).find(x=>x.id===s.at.id); if(e){ planOnce(s.day, { rid:e.rid, name:(recipeById(e.rid)||{}).name || e.name, not:copy ? "" : e.id }, ()=>sheetGo(copy, true)); return; } }
  /* Undo takes the meal back, not the recipe that was read */
  if(s.kind==="read"){ const many = !!(A.planAdd && A.planAdd.many), sv = A.planAdd && A.planAdd.serves, rid = readKeep(); if(!rid) return; const prev = A.snapState(); planAddRecipeTo(s.day, rid, { slot:s.slot, serves:sv }); if(!many) readOpen(rid); planned((recipeById(rid)||{}).name||"", s.day, prev, rid); return; }
  if(s.kind!=="on"){ planIt(s.kind, s.id+"|"+s.day, s); return; }
  const prev = A.snapState(), at = s.at, e = planEntries(at.day).find(x=>x.id===at.id); if(!e){ daySheet = null; A.render(); return; }
  const nm = A.cap((recipeById(e.rid)||{}).name || e.name || ""), dn = dayName(s.day), same = s.day===at.day; daySheet = null;
  if(copy){ planMoveEntry(at.day, at.id, s.day, true); const n = planEntries(s.day).slice(-1)[0]; planUpdateEntry(s.day, n.id, { slot:s.slot||"" }); A.showUndo(prev, A.tf("{x} copied to {d}", { x:nm, d:dn })); return; }
  if(!same) planMoveEntry(at.day, at.id, s.day, false);
  planUpdateEntry(s.day, at.id, { slot:s.slot||"" }); if(A.planPick && A.planPick.id===at.id) A.planPick.day = s.day;
  A.showUndo(prev, same ? A.tf("{x} is now {m}", { x:nm, m:slotName(s.slot).toLowerCase() }) : A.tf("{x} moved to {d}", { x:nm, d:dn })); }

/* ── Add a recipe, one page (O's pick A of three, 27 December 2026: "under type then the options/ filter are all the socials, and google, and user can paste links
   from any of these, or input text"). One box takes a dish, a link or a whole recipe, and works out which it is; the sites are filters under it. Type on the round + opens
   it empty with the keyboard up, Talk with what was said (webSay), a tag or an ingredient's "Search the web" with its words. ─────────────────────────────── */
const webNew = (q, o) => Object.assign({ q:String(q||""), scope:"web", say:false, said:false, cut:false, y:0, busy:false, err:"", from:"", asked:"", res:null, run:0 }, o);
export function webOpen(q, o){ W = webNew(q, o); page = daySheet = null; if(W.q) webGo(); else A.render(); window.scrollTo(0,0); if(!W.q) boxFocus(); }
function boxFocus(){ const b = A.app.querySelector("#webQ"); if(b) b.focus({ preventScroll:true }); }   // inside the tap: an iPhone raises the keyboard only then
/* what is in the box. A link: a web address anywhere in it (some apps copy a sentence with the link in it), unless a whole recipe came with it. A recipe: three lines or more, more
   than the search takes (120 characters; said aloud, 60, as nobody says a dish that long), or two amounts. Anything else is a dish to look for. */
const AMOUNTS = /\d\s*(?:g|kg|ml|cl|dl|l|oz|lbs?|cups?|tbsps?|tsps?|grams?|grammes?|lit(?:re|er)s?|tablespoons?|teaspoons?|tasses?|cuill\S*|c\. ?à\S*)(?![a-zà-ÿ])/gi;
const linkIn = q => { const m = q.match(/https?:\/\/[^\s"'<>]+/i); return m ? m[0] : /^(?:www\.\S+\.\S+|(?:[a-z0-9-]+\.)+[a-z]{2,}\/\S*)$/i.test(q) ? "https://"+q : ""; };
const wordy = q => q.split("\n").filter(x=>x.trim()).length>=3 || q.length>(W && W.said ? 60 : 120) || (q.length>40 && (q.match(AMOUNTS)||[]).length>=2);
export function webKind(q){ q = String(q||"").trim(); if(!q) return ""; const l = linkIn(q), rest = l ? q.replace(/https?:\/\/[^\s"'<>]+/ig,"").trim() : q; return l && !(rest.length>200 && wordy(rest)) ? "link" : wordy(rest) ? "text" : "dish"; }
const webWords = () => W.q.replace(/\s+/g," ").trim();
function webGo(){ if(!W) return; const k = webKind(W.q), b = A.app.querySelector("#webQ"); if(!k){ if(b) b.focus(); return; } if(b) b.blur(); if(k==="dish") webSearch(); else webRead(k); }
/* a link or a whole recipe: read by the same reader as ever, and shown to check (js/plan.js). Back is this page, with the box as it was. */
function webRead(k){ const url = k==="link" ? linkIn(W.q.trim()) : "", text = W.q.trim().slice(0, 7900), via = VIA[siteKey(url)];
  const what = url ? { url } : { text }; webTo({ read:what, imp: url ? "link" : "paste", impVal: url || text, web:{ title: url ? (via ? A.tf("Link from {x}", { x:via[0] }) : hostOf(url)) : A.t("Your recipe"), url } }, what); }
/* once it is kept: picking for a day, on to the week as with any other pick; and a link or a text that has been read is done with. The results of a search stay. */
function webTo(o, payload){ const pick = A.planForDay, day = pick || (A.planWeek===0 ? A.dayKey(new Date()) : planWeekKeys(A.planWeek)[0]), read = payload===o.read; delete o.read;
  o.cols = recipesColl(); o.web.kept = () => { if(pick && A.planForDay===pick) A.planPickDone(); else if(read) W = null; }; A.planAdd = Object.assign(A.newPlanAdd(day, "recipe"), { pick }, o); planImport(payload); }
/* what Talk heard: a dish is searched for, a recipe read out is written down. The words stay in the box, to put right. */
export function webSay(q, o){ W = webNew(String(q||"").trim(), Object.assign({ said:true }, o)); page = daySheet = null; A.render(); window.scrollTo(0,0); if(!W.cut) webGo(); }   // cut: a part was lost on the way, so it is looked over first
/* v3.70 (O's ask): one row of filters, the ones that read best first; five since the one page, as Recipes' own Search finds the saved ones. Google
   is the web search itself, inside the app; under the results, small logo buttons open each site's own search (OUT). A site here has its logo in VIA (js/plan.js) and its rules in SITES (api/recipe-search.js). */
const SCOPES = [["web","Google"],["tiktok","TikTok"],["youtube","YouTube"],["instagram","Instagram"],["facebook","Facebook"]];
const OUT = [["web","Google","https://www.google.com/","search?q="],["tiktok","TikTok","https://www.tiktok.com/","search?q="],["youtube","YouTube","https://www.youtube.com/","results?search_query="],
  ["instagram","Instagram","https://www.instagram.com/","explore/search/keyword/?q="],["facebook","Facebook","https://www.facebook.com/","watch/search/?q="]];
const SITE_OF = { tiktok:/(^|\.)tiktok\.com$/, youtube:/(^|\.)(youtube\.com|youtu\.be)$/, instagram:/(^|\.)instagram\.com$/, facebook:/(^|\.)(facebook\.com|fb\.watch)$/ };
const siteKey = u => { const h = hostOf(u).toLowerCase(); return h ? Object.keys(SITE_OF).find(k=>SITE_OF[k].test(h)) || "" : ""; };
const sameUrl = u => String(u||"").replace(/^https?:\/\/(www\.)?/i,"").replace(/[?#].*$/,"").replace(/\/+$/,"").toLowerCase();
function savedAs(url){ const k = sameUrl(url); return k ? planSaved().find(r=>sameUrl(r.src)===k) || null : null; }
function webCard(x, i){ const held = x.rid ? recipeById(x.rid) : (x.url && savedAs(x.url)), mine = held && !held.hid ? held : null, done = !!mine, add = `data-webadd="${i}"`;
  const pin = x.st==="busy" ? `<span class="rwpin" role="status" aria-label="${A.esc(A.tf("Adding {x}…", { x:x.title }))}"><span class="spin" aria-hidden="true"></span></span>`
    : done ? pinHTML(`data-prdays="${A.esc(mine.id)}"`, CALPLUS, A.tf("Plan {x} on a day", { x:x.title })) : pinHTML(add, PLUS, A.tf("Add {x} to your recipes", { x:x.title }), "add");
  const via = siteKey(x.url);
  return cardHTML({ name:x.title, saved:done, sub:x.site || x.note, logo: via ? socialIcon(via) : "", msg: x.st==="busy" ? A.t("Reading the recipe…") : x.st==="err" ? x.msg : "", pic:x.pic, open: done ? `data-propen="${A.esc(mine.id)}"` : `data-webin="${i}"`, pin, cls: x.st==="err" ? "err" : "" }); }
/* the part under the box, drawn again by itself while the person types: a render would drop the keyboard */
function webMidHTML(){ const k = webKind(W.q), q = webWords(), dish = !k || k==="dish", name = SCOPES.find(x=>x[0]===W.scope)[1], old = k==="dish" && W.asked===q, url = k==="link" ? linkIn(W.q.trim()) : "", via = siteKey(url);
  const seg = `<div class="rwsites" role="group" aria-label="${A.t("Where to look")}">${SCOPES.map(([s,l])=>`<button data-webscope="${s}" class="${dish && W.scope===s?'on':''}" aria-pressed="${dish && W.scope===s}"${dish ? "" : " disabled"}>${VIA[s] ? socialIcon(s) : `<span class="psocic">${A.SEARCH_SVG}</span>`}<span>${l}</span></button>`).join("")}</div>`;
  const act = (kind, ic, t1, t2, go) => `${t1 ? `<div class="rwkind" data-kind="${kind}">${ic}<div><b>${A.esc(t1)}</b><small>${A.t(t2)}</small></div></div>` : ""}<button type="submit" class="newlist rwgo" id="webGo">${A.esc(go)}</button>`;
  const hides = `<p class="hint" style="text-align:left">${A.t("Instagram and Facebook often hide a post's caption from other apps, so some can't be read.")}</p>`;
  if(!k) return seg+`<p class="hint rwsay">${A.t(W.say ? "Tap the microphone on your keyboard, then say a dish, or read a whole recipe out." : "Type a dish to search for it. Paste a link from any site, or a whole recipe, and it's read for you.")}</p>`;
  const lost = W.cut ? `<p class="pimpnote err" role="alert">${A.t("Some of what you said didn't come back. Check the words first.")}</p>` : "";
  if(k==="link") return seg+act(k, via ? socialIcon(via) : `<span class="psocic">${A.LINK_SVG(24)}</span>`, via ? A.tf("Link from {x}", { x:VIA[via][0] }) : hostOf(url), via ? "It reads the recipe from the post's words." : "It reads the recipe from the page.", A.t("Read this recipe"))+(via==="instagram" || via==="facebook" ? hides : "");
  if(k==="text") return seg+lost+act(k, `<span class="psocic">${A.PASTE_SVG(24)}</span>`, A.t("A whole recipe"), "It sorts it into ingredients and steps.", A.t("Read this recipe"));
  if(!old) return seg+lost+act(k, "", "", "", A.tf("Search {x}", { x:name }));
  let body = "";
  if(W.busy) body = `<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${A.t("Searching…")}</div>`;
  else if(W.err) body = `<p class="pimpnote err" role="alert">${A.esc(W.err)}</p>${act(k, "", "", "", A.t("Try again"))}`;
  else if(W.res) body = `<p class="pimpnote" role="status">${W.from==="web" ? A.t("Tap + to add one, or the photo to look inside first.") : A.t("These are ideas from the AI, not web pages, because web search isn't set up yet. + writes the recipe out and adds it.")}</p>
      ${wallHTML(W.res.map(webCard).join(""), "web")}`;
  /* v3.70: a caption is often missing from what Instagram and Facebook show other apps, so say what to do when one can't be read */
  if((W.scope==="instagram" || W.scope==="facebook") && W.res && W.res.length && W.from==="web") body += hides;
  /* ordinary links a finger follows, not fetches: the phone opens the site's app when it has it, and the browser when it doesn't */
  const find = q+" recipe";
  const out = W.busy ? "" : `<div class="rwout"><p class="palabel">${A.t("Or look on the site itself")}</p><div class="rwouts">${OUT.map(([s,n,home,at])=>`<a class="psoc" data-webout="${s}"${s==="web"?' id="webGoogle"':s==="tiktok"?' id="webTok"':""} href="${A.esc(home+at+encodeURIComponent(find))}" target="_blank" rel="noopener noreferrer" aria-label="${A.esc(A.tf("Browse {x}", { x:n }))}"${s==="tiktok" ? ` data-tkq="${A.esc(find)}"` : ""}>${VIA[s] ? socialIcon(s) : `<span class="psocic">${A.SEARCH_SVG}</span>`}<span>${n}</span></a>`).join("")}</div>
      <p class="hint">${A.t("Found one there? Tap Share, then Market List recipe, and it's read in here.")} <button type="button" class="patext" id="webShare">${A.t("Set up sharing")}</button></p></div>`;
  return `${seg}<div id="webBody">${body}</div>${out}`; }
function webHTML(){
  return `<form id="webForm" role="search"><div class="rwtop"><button type="button" class="rwback" id="webBack" aria-label="${A.t("Back")}">${BACK}</button><h2 class="disp">${A.t("Add a recipe")}</h2></div>
    <div class="rwbox"><textarea id="webQ" rows="1" enterkeyhint="go" placeholder="${A.t("A dish, a link or a recipe")}" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="${A.t("A dish, a link or a recipe")}">${A.esc(W.q)}</textarea><button type="button" id="webClear" aria-label="${A.t("Clear")}"${W.q ? "" : " hidden"}>${CROSS}</button></div>
    <div id="webMid">${webMidHTML()}</div></form>`; }
async function webSearch(){ if(!W) return; const q = webWords(); if(!q) return;
  const me = W, run = ++W.run; W.asked = q; W.busy = true; W.err = ""; W.res = null; A.render();
  const ctl = new AbortController(), timer = setTimeout(()=>ctl.abort(), 35000);   // every wait ends
  let res = null, data = null;
  try{ res = await A.apiFetch("/api/recipe-search", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({ q, scope:W.scope, pics:true }), signal:ctl.signal }); data = await res.json(); }catch(e){}
  clearTimeout(timer); if(W!==me || W.run!==run) return;   // closed, or searched again
  W.busy = false;
  if(!res) W.err = A.t("Couldn't reach the search. Check your connection.");
  else if(!res.ok) W.err = planSearchMessage(data && data.code);
  else { W.from = data && data.source==="web" ? "web" : "model"; if(W.from==="web") A.webCount(1);
    W.res = ((data && data.results) || []).map(r=>({ title:String((r&&r.title)||"").trim(), url:httpUrl((r&&r.url)||""), site:String((r&&r.site)||"").trim(), note:String((r&&r.note)||"").trim(), pic: /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test((r&&r.pic)||"") ? r.pic : "", st:"", msg:"" })).filter(x=>x.title);
    if(!W.res.length){ W.res = null; W.err = A.t("Nothing found for that — try a different name."); } }
  A.softRender(); }
/* + : reads the page (or has the idea written out) and keeps it, without leaving the results. Picking for a day, it goes on that day. */
async function webAdd(x){ if(x.st==="busy") return; const day = A.planForDay; x.st = "busy"; x.msg = ""; A.render();
  const got = await planQuickAdd(x.url ? { url:x.url } : { dish:x.title }, { title:x.title, pic:x.pic, cols:recipesColl() });
  if(!got.rid){ x.st = "err"; x.msg = got.err; x.code = got.code; A.softRender(); return; }
  x.st = "done"; x.rid = got.rid; const r = recipeById(got.rid);
  const kept = ()=>A.showAction(A.t("Added to Your recipes"), "Plan it", ()=>{ daySheet = dayPick("mine", got.rid); A.render(); });
  if(day && A.planForDay===day) planOnce(day, { rid:got.rid, name:(r && r.name) || x.title }, ()=>{ const prev = A.snapState(); if(planAddRecipeTo(day, got.rid)) planned((r && r.name) || x.title, day, prev, got.rid); else kept(); }, kept);
  else kept(); }
/* the photo: look inside first — the same check-and-add page as Add recipe, which also has the ways on when a page can't be read */
function webInside(x){ webTo({ imp:"link", impVal:x.url, web:{ title:x.title, url:x.url||"" }, webPic:x.pic||"" }, x.url ? { url:x.url } : { dish:x.title }); }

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
  on("#prSkip", ()=>{ const n = A.dinnerAfter(A.planForDay); if(n) A.planForDay = n; A.render(); window.scrollTo(0,0); });
  on("#prForCancel", ()=>{ A.planPickDone(); recipesReset(); A.render(); });
  /* the search redraws the list only: a render would drop the keyboard */
  const typed = (id, list, set, draw) => { const i = $(id); if(!i) return; i.oninput = ()=>{ set(i.value); if(menuOpen){ menuOpen = ""; const m = $("#rfPanel"); if(m) m.remove(); app.querySelectorAll("[data-rfm]").forEach(b=>{ b.setAttribute("aria-expanded","false"); b.lastElementChild.textContent = "▾"; }); } const l = $(list); if(l){ l.innerHTML = draw(); wireCards(); wireColls($, on, all); } }; i.onkeydown = e=>{ if(e.key==="Enter"){ e.preventDefault(); i.blur(); } }; };
  typed("#prSearch", "#prList", v=>{ q0 = v; }, listHTML);
  on("#archBack", ()=>{ const y = arch.y; arch = null; A.render(); window.scrollTo(0, y||0); });
  all("[data-rfm]", b=>{ menuOpen = menuOpen===b.dataset.rfm ? "" : b.dataset.rfm; A.render(); });
  all("[data-rf]", b=>{ F[menuOpen] = b.dataset.rf; menuOpen = ""; A.render(); });
  on("[data-libquick]", ()=>{ quick = !quick; A.render(); });
  on("[data-liblight]", ()=>{ light = !light; A.render(); });
  on("#prSort", ()=>{ sortOpen = !sortOpen; menuOpen = ""; A.render(); const b = $(sortOpen ? '.rwsortm [aria-checked="true"]' : "#prSort"); if(b) b.focus({ preventScroll:true }); });
  on("#prSortBg", ()=>{ sortOpen = false; A.render(); });
  all("[data-prsort]", b=>{ try{ localStorage.setItem("ml_recby", b.dataset.prsort); }catch(e){} sortOpen = false; A.render(); window.scrollTo(0,0); });
  { const m = $(".rwsortm"); if(m) m.onkeydown = e=>{ if(e.key==="Escape"){ e.stopPropagation(); sortOpen = false; A.render(); const b = $("#prSort"); if(b) b.focus({ preventScroll:true }); } }; }
  on("#libRetry", ()=>{ libErr = false; A.render(); });
  /* the recipe's page */
  on("#lbBack", ()=>{ if(editing()){ keepPart(editStop); return; } if(A.planPick) A.planPick = null; else page = null; A.render(); });
  const c = openRecipe(), put = f => b=>{ f(b); A.render(); };   // v3.71: the choices of a recipe that is not on a day are kept with its page; app.js changes a planned meal
  if(c){ all("[data-rpserv]", put(b=>{ const at = plannedAt(c), was = c.r.servings || 4, n = Math.max(1, Math.min(99, ((at ? at.e.serves : c.o.serves || cookFor()) || was) + (+b.dataset.rpserv)));
      if(at) planUpdateEntry(at.day, at.e.id, { serves:n }); else c.o.serves = n; }));   // v3.86: what the Plan button names is what changes
    on("#rpList", ()=>{ const at = plannedAt(c); A.recipeToList(c.r, at ? at.e.serves : c.o.serves || cookFor(), at ? at.day : ""); });
    all("[data-rpfor]", put(b=>{ c.o.serves = +b.dataset.rpfor; }));
    on("#rpDay", ()=>{ const at = plannedAt(c); if(!at) return; const t = A.dayKey(new Date()), mon = dayPlus(at.day, -((new Date(at.day+"T12:00:00").getDay()+6)%7));
      daySheet = { kind:"on", id:c.r.id, at:{ day:at.day, id:at.e.id }, day:at.day, slot:at.e.slot||"", from: at.day>=t && at.day<=dayPlus(t, 6) ? t : mon }; A.render(); });
    on("#lbSave", ()=>{ if(c.kind!=="lib" && !c.r.hid){ c.o.menu = false; cs = { kind:"of", id:c.r.id }; A.render(); return; } const prev = A.snapState(), was = c.kind==="lib" ? !!(libHeld(c.r)||{}).hid : !!c.r.hid; if(c.kind==="lib") libAdopt(c.r); else planResave(c.r.id); A.showUndo(prev, A.t(was ? "Back in Your recipes" : "Saved to Your recipes")); });
    on("#lbEdit", ()=>{ const rid = libAdopt(c.r); page.menu = false; A.editRecipe(rid); A.showToast(A.t("Saved, so you edit your own copy")); }); }
  if(c && !editing()) wireCook(c, $, on);
  if(SOC) SOC.wire(c && !editing() ? c.r : null, ()=>{ const b = $("#lbSave"); if(b) b.click(); });
  { const o = c ? c.o : A.planAdd;
    all("[data-rpmore]", ()=>{ o.menu = !o.menu; if(o.menu) printGet().catch(()=>{}); A.render(); const b = $(o.menu ? ".rpmenu button" : "[data-rpmore]"); if(b) b.focus({ preventScroll:true }); });
    const m = $(".rpmenu"); if(m) m.onkeydown = e=>{ if(e.key==="Escape"){ e.stopPropagation(); o.menu = false; A.render(); } };
    all("[data-rpprint]", ()=>{ const at = c && plannedAt(c), r = c ? c.r : Object.assign({}, o, { servings:o.servings||4 }), L = !c ? null : c.kind==="lib" ? c.r : c.r.lib ? libById(c.r.lib) : null; o.menu = false; A.render();
      printRecipe(r, (at ? at.e.serves : c ? c.o.serves || cookFor() : addServes(o)), L, c ? (c.kind==="lib" ? libPic(c.r.id) : minePic(c.r)) : o.hero || (planPicOk(o.pic) ? o.pic : o.webPic || "")); });
    all("[data-rpfeed]", ()=>{ o.menu = false; A.feedback(A.tf("Recipe: {x}", { x:(c ? c.r : o).name||"" })); });
    all("[data-rpshare]", ()=>{ const at = c && plannedAt(c), r = c ? c.r : Object.assign({}, o, { servings:o.servings||4 }); o.menu = false; A.render(); if(c) A.shareRecipe(r, c.kind); else A.shareWords(r.name||"", recipeWords(r, addServes(o))); }); }
  /* a recipe just read in */
  { const cz = $("#paCuisine"); if(cz) cz.onchange = ()=>{ if(!A.planAdd) return; A.planAdd.cuisine = cz.value; A.render(); }; }
  all("[data-shotfix]", b=>planPhotoFix(b.dataset.shotfix)); on("#paShotAgain", planPhotoGo);
  on("#paShotMore", ()=>{ const d = A.planAdd; if(!d || !d.shot || !d.shot.small) return; const y = d.fan ? d.fan.y : 0; A.planAdd = null; if(d.pick) A.planForDay = d.pick; A.planView = "recipes"; batchGet().then(m=>m.from(d.shot, y)).catch(()=>{ A.planAdd = d; A.render(); A.showToast("Couldn't open this page. Check your connection and try again."); }); });
  wireColls($, on, all); if(BAT) BAT.wire($, on, all);
  on("#paShotOther", ()=>A.pickFile({ accept:"image/*" }).then(f=>{ if(f && A.planAdd && A.planAdd.shot) planPhotoRead(f); }));
  on("#paSaveOnly", ()=>{ const many = !!(A.planAdd && A.planAdd.many), rid = readKeep(), rec = A.planView==="recipes"; if(!rid) return; const nm = (recipeById(rid)||{}).name||""; if(rec && !many) readOpen(rid); A.render(); A.showToast(A.tf("Saved “{x}”", { x:nm.slice(0,40) })); });
  on("#paList", ()=>A.recipeToList(Object.assign({}, A.planAdd, { servings:A.planAdd.servings||4 }), addServes(A.planAdd)));
  on("#paPlan", ()=>{ const s = dayPick("read", ""); s.slot = "dinner"; daySheet = s; A.render(); });
  on("#paEdit", ()=>{ const rid = readKeep(); if(!rid) return; readOpen(rid); A.editRecipe(rid); A.showToast(A.t("Saved, so you edit your own copy")); });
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
  /* Plan on a day */
  const bg = $("#rdBg"); if(bg) bg.onclick = e=>{ if(e.target===bg){ daySheet = null; A.render(); } };
  on("#rdCancel", ()=>{ daySheet = null; A.render(); });
  all("[data-rdday]", put(b=>{ daySheet.day = b.dataset.rdday; })); all("[data-rdslot]", put(b=>{ daySheet.slot = b.dataset.rdslot; }));
  { const row = $(".rddays"), s = daySheet; if(row && s) dayRow(row, s, $("#rdMonth"), $("#rdToday")); }
  on("#rdGo", ()=>sheetGo(false)); on("#rdCopy", ()=>sheetGo(true));
  on("#rdRemove", ()=>{ const at = daySheet.at, prev = A.snapState(), nm = sheetName(); daySheet = null; if(A.planPick && A.planPick.id===at.id) A.planPick = null; planRemoveEntry(at.day, at.id); A.showUndo(prev, A.tf("{x} removed", { x:nm||"" })); });
  { const row = $(".rfrow"); if(row){ row.scrollLeft = rowX; row.addEventListener("scroll", ()=>{ rowX = row.scrollLeft; }, { passive:true }); } }
  /* the web */
  on("#webBack", ()=>{ const y = W.y; W = null; A.render(); window.scrollTo(0, y||0); });
  wireWeb();
  /* v3.63: a recipe with a link but no picture (v3.68: or only the small one) gets one in the background */
  if(A.planView==="recipes") setTimeout(()=>planPicBackfill(), 0); }
/* the page's own part: wired again whenever the part under the box is drawn again */
function wireWeb(){ const f = A.app.querySelector("#webForm"), q = f && f.querySelector("#webQ"); if(!q) return; const x = f.querySelector("#webClear"), all = (s, g) => f.querySelectorAll(s).forEach(b=>{ b.onclick = ()=>g(b); });
  const fit = ()=>{ q.style.height = "auto"; q.style.height = Math.min(q.scrollHeight, 170)+"px"; };
  const mid = ()=>{ f.querySelector("#webMid").innerHTML = webMidHTML(); wireCards(); wireWeb(); };
  fit(); f.onsubmit = e=>{ e.preventDefault(); W.q = q.value; webGo(); };
  q.oninput = ()=>{ W.q = q.value; W.cut = false; x.hidden = !q.value; fit(); mid(); };
  q.onkeydown = e=>{ if(e.key==="Enter" && !e.shiftKey && !e.isComposing){ e.preventDefault(); W.q = q.value; webGo(); } };
  x.onclick = ()=>{ q.value = W.q = ""; W.run++; W.busy = false; W.asked = ""; W.res = null; W.err = ""; x.hidden = true; fit(); mid(); q.focus(); };
  const g = f.querySelector("#webGo"); if(g) g.onpointerdown = e=>e.preventDefault();   // the first tap acts, with the keyboard up as well
  const sh = f.querySelector("#webShare"); if(sh) sh.onclick = ()=>{ A.shareInOpen = true; A.render(); };
  /* another site: the same search there at once; with nothing typed yet, only the choice moves and the keyboard stays */
  all("[data-webscope]", b=>{ if(W.scope===b.dataset.webscope && W.asked===webWords()) return; W.scope = b.dataset.webscope; W.run++; W.busy = false; W.err = ""; W.res = null; W.asked = ""; if(webWords()){ q.blur(); webSearch(); } else { mid(); q.focus(); } }); }
function wireCards(){ const all = (s, f) => A.app.querySelectorAll(s).forEach(b=>{ b.onclick = ()=>f(b); });
  all("[data-libopen]", b=>{ page = { kind:"lib", id:b.dataset.libopen, tab:"" }; A.render(); });
  all("[data-propen]", b=>{ page = { kind:"mine", id:b.dataset.propen, tab:"" }; A.render(); });
  all("[data-prmark]", b=>{ cs = { kind:"of", id:b.dataset.prmark }; A.render(); });
  all("[data-libmark]", b=>{ const rid = recipesSlide("save", "lib", b.dataset.libmark); if(rid) turned("mine|"+rid); });
  all("[data-rcoladd]", ()=>{ cs = { kind:"one", was:coll, name:coll, ids:new Set(collOf(coll).map(r=>r.id)), err:"", back:null }; A.render(); });
  all("[data-libdays]", b=>{ daySheet = dayPick("lib", b.dataset.libdays); A.render(); });
  all("[data-prdays]", b=>{ daySheet = dayPick("mine", b.dataset.prdays); A.render(); });
  all("[data-libplan]", b=>planIt("lib", b.dataset.libplan));
  all("[data-prplan]", b=>planIt("mine", b.dataset.prplan));
  all("[data-webq]", b=>webOpen(b.dataset.webq));
  all("[data-rfclear]", ()=>{ noFilters(); A.render(); });
  all("[data-ideasall]", ()=>{ ideasAll = true; A.render(); });
  all("[data-archgo]", ()=>{ arch = { y:window.scrollY||0 }; menuOpen = ""; A.render(); window.scrollTo(0, 0); });
  all("[data-rmback]", b=>{ const prev = A.snapState(); planResave(b.dataset.rmback); A.showUndo(prev, A.t("Back in Your recipes")); });
  all("[data-rmdel]", b=>{ const r = recipeById(b.dataset.rmdel), prev = A.snapState(); if(!r) return; planDeleteRecipe(r.id); A.showUndo(prev, A.tf("{x} deleted", { x:r.name||"" })); });
  { const s = A.app.querySelector(".rwslide"); if(s){ s.scrollLeft = ideasX; s.onscroll = ()=>{ ideasX = s.scrollLeft; }; } }
  all("[data-webadd]", b=>{ const x = W && W.res && W.res[+b.dataset.webadd]; if(x) webAdd(x); });
  all("[data-webin]", b=>{ const x = W && W.res && W.res[+b.dataset.webin]; if(x && x.st!=="busy") webInside(x); });
  A.app.querySelectorAll(".pcpic img").forEach(i=>{ i.onerror = ()=>{ i.parentNode.innerHTML = PLATE; }; });   // v3.88: the week's small pictures
  A.app.querySelectorAll(".rwc img, .rphero img").forEach(i=>{ const u = i.getAttribute("src"); const seen = ()=>{ if(!u.startsWith("data:")) shown.add(u); }; if(i.complete && i.naturalWidth) seen(); else i.onload = seen;   // v3.98: a data: picture is drawn at once anyway, and a photo of a page is a megabyte to remember
   
    i.onerror = ()=>{ const c = i.closest(".rwc, .rphero"); if(c) c.classList.add("none"); i.remove(); }; }); }   // offline and never seen: the card keeps its name on a plain ground

export function boot(app){ A = app; plusBoot(A, { act:plusAct, hold:slideClose }); }
