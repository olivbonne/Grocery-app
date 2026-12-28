/* Market List — several recipe photos at once (v4.05). O, 27 December 2026: "Allow user to upload a batch of picture at the same time for different recipes or
   same recipe on multiple page", then, of two mock-ups, "Do A": pick them all, the app puts the pages of one recipe together, and one tap joins or splits them before
   anything is read. Then each recipe is read by the reader a single photo has always used, two at a time, with its own line of progress; each can be opened and checked, and
   they are saved together, in one collection. Fetched when Photo is pressed (batchGet, js/recipes.js). The app's side comes through A, drawings and the sheet of
   collections through H. The photos stay on this phone: only the picture cut from one is saved. */
import { CUISINES, SAID_CODES, TURNS, planFull, planHero, planImpMessage, planKeepMany, planMins, planPicDraw, planReadIng, planExtras, planShrinkImage, planThumb, recipeById, shotCut } from "./plan.js?v=4.10";
let A = null, H = null;
export function boot(app, own){ A = app; H = own; }

const MOST = 10, PAGES = 4, TOGETHER = 2, ROOM = 3300000;   // photos at a time; pages of one recipe; recipes read at the same time; characters of photo the reader takes in one go
/* { y, step:"sort"|"read", pics:Map(id → { id, url, small, tiny }), g:[{ ids, title, st:""|"read"|"ok"|"err"|"saved", err, slow, d }], cols, cui, getting:{ n, of }|null, looking, note, run } */
let B = null, seq = 0;
export function busy(){ return !!B && (!!B.getting || B.looking || B.g.some(g=>g.st==="read")); }
const left = () => B.g.filter(g=>g.st!=="saved"), ready = () => B.g.filter(g=>g.st==="ok"), nPics = () => left().reduce((n, g)=>n+g.ids.length, 0);
const words = (n, one, many) => n===1 ? A.t(one) : A.tf(many, { n });
const nameOf = (g, i) => (g.d && g.d.name) || g.title || A.tf("Recipe {n}", { n:i+1 });

export function start(files, y){ B = fresh(y); add(files, null); }
/* from a single photo: that one is the first page */
export function from(shot, y){ B = fresh(y); const id = "p"+(++seq); B.pics.set(id, { id, url:shot.url, small:shot.small, tiny:"" }); B.g.push(group([id])); A.render(); tiny(B.pics.get(id)).then(()=>{ if(B) A.softRender(); }); }
const fresh = y => ({ y:y||0, step:"sort", pics:new Map(), g:[], cols:H.coll(), cui:"*", getting:null, looking:false, note:"", run:0 });
const group = ids => ({ ids, title:"", st:"", err:"", slow:false, d:null });
const size = (px, q) => (draw, w, h) => { const k = Math.min(1, px/Math.max(w, h)); return draw(Math.round(w*k), Math.round(h*k), w, h, 0).toDataURL("image/jpeg", q); };
async function tiny(p){ p.tiny = await planPicDraw(p.small, size(760, 0.62)).catch(()=>""); }
const late = ms => new Promise((_, no)=>setTimeout(()=>no(new Error("slow")), ms));

/* the photos, one after another (ten large ones at once is more than a phone's memory likes), into recipe `to` or as recipes of their own */
async function add(files, to){ const me = B, room = MOST-nPics(), part = to ? PAGES-to.ids.length : MOST, take = files.slice(0, Math.max(0, Math.min(room, part))); me.note = "";
  if(take.length<files.length) me.note = to && part<room ? A.tf("One recipe can have {n} pages.", { n:PAGES }) : A.tf("{n} photos at a time. Save these first, then add the others.", { n:MOST });
  if(!take.length){ A.render(); return; }
  const got = []; let bad = 0; me.getting = { n:0, of:take.length }; A.render();
  for(const f of take){ me.getting.n++; A.softRender(); const id = "p"+(++seq), p = { id, url:"", small:"", tiny:"" };
    try{ p.url = await Promise.race([planShrinkImage(f, 2000, 0.85), late(20000)]); p.small = await planPicDraw(p.url, size(1400, 0.72)); if(p.small) await tiny(p); }catch(e){}
    if(B!==me) return; if(p.small && p.tiny){ me.pics.set(id, p); got.push(id); } else bad++; }
  me.getting = null; if(bad) me.note = words(bad, "One photo couldn't be opened.", "{n} photos couldn't be opened.");
  if(to && me.g.includes(to)){ if(got.length){ to.ids.push(...got); again(to); } A.render(); return; }
  const mine = got.map(id=>group([id])); me.g.push(...mine); if(mine.length>1) await look(mine); if(B===me) A.render(); }
const again = g => { g.turn = null; g.st = ""; g.err = ""; g.d = null; };

/* which pages go together: all of them are looked at once, small. When that fails each photo is a recipe, and joining is by hand. */
async function look(mine){ const me = B; me.looking = true; A.render(); const ctl = new AbortController(), timer = setTimeout(()=>ctl.abort(), 45000); let d = null;
  try{ const res = await A.apiFetch("/api/recipe", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({ kind:"sort", images:mine.map(g=>me.pics.get(g.ids[0]).tiny) }), signal:ctl.signal }); if(res.ok) d = await res.json(); }catch(e){}
  clearTimeout(timer); if(B!==me) return; me.looking = false;
  const ps = d && Array.isArray(d.pages) && d.pages.length===mine.length ? d.pages : null;
  if(!ps){ me.note = A.t("The pages couldn't be sorted for you. Join the ones that are one recipe."); return; }
  let last = null; mine.forEach((g, i)=>{ const t = String((ps[i] && ps[i].title) || "").trim().slice(0, 80); if(i && ps[i] && ps[i].goesOn===true && last && last.ids.length<PAGES){ last.ids.push(...g.ids); if(!last.title) last.title = t; me.g.splice(me.g.indexOf(g), 1); } else { g.title = t; last = g; } }); }

/* reading: two recipes at a time, each on its own clock. `run` moves on when the person goes back to the pages, which ends the two readers; `turn` is one reading of one recipe, so an answer that comes after that is let go. */
function read(only){ const me = B, run = me.run; me.step = "read"; me.note = ""; (only ? [only] : left().filter(g=>g.st!=="ok")).forEach(g=>{ g.st = "wait"; g.err = ""; });
  const next = async () => { const g = me.g.find(x=>x.st==="wait"); if(!g || B!==me || me.run!==run) return; await one(g, me); if(B!==me) return; A.softRender(); await next(); };
  const going = me.g.filter(g=>g.st==="read").length; for(let i = going; i<TOGETHER; i++) next(); A.render(); window.scrollTo(0, 0); }
async function one(g, me){ g.st = "read"; g.slow = false; const slow = setTimeout(()=>{ g.slow = true; if(B===me) A.softRender(); }, 12000), ctl = new AbortController(); let gone = false; const timer = setTimeout(()=>{ gone = true; ctl.abort(); }, 75000);
  A.softRender(); const turn = g.turn = {}, pics = g.ids.map(id=>me.pics.get(id)); let shots = pics.map(p=>p.small), res = null, data = null;
  const end = err => { clearTimeout(slow); clearTimeout(timer); if(g.turn!==turn) return; g.st = err ? "err" : "ok"; g.err = err||""; };
  try{ for(const px of [1200, 1000, 800]) if(shots.join("").length>ROOM) shots = await Promise.all(shots.map(s=>planPicDraw(s, size(px, 0.66))));
    res = await A.apiFetch("/api/recipe", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(Object.assign({ full:true, both:true }, shots.length>1 ? { images:shots } : { image:shots[0] })), signal:ctl.signal }); data = await res.json(); }catch(e){}
  if(!res || (gone && !data)) return end(gone ? A.t("Reading it took too long. Try again.") : A.t("Couldn't reach the reader. Check your connection and try again."));
  if(!res.ok || !data){ const c = data && data.code; return end(SAID_CODES.has(c) ? planImpMessage(c) : A.t("Couldn't read these pages. Try again, or take closer, straighter photos.")); }
  const ing = planReadIng(data); if(!ing.length) return end(A.t("No ingredients found on these pages. Add the page that has them."));
  const p = data.photo||{}, pic = pics[Number.isInteger(p.page) && p.page>=1 && p.page<=pics.length ? p.page-1 : 0];
  const shot = { url:pic.url, small:pic.small, stage:2, box:Array.isArray(p.box) && p.box.length===4 && p.box.every(n=>n>=0 && n<=1) ? p.box : null, turn:TURNS[p.reads]||0 }; shot.whole = !shot.box;
  shot.cut = await shotCut(shot); const th = shot.cut ? await planThumb(shot.cut) : "";
  const d = Object.assign(A.newPlanAdd(A.dayKey(new Date()), "recipe"), { name:String(data.title||g.title||"").trim().slice(0, 80), ing, steps:Array.isArray(data.steps) ? data.steps.map(x=>String(x)).slice(0, 20) : [], servings:Number.isInteger(data.servings) && data.servings>0 ? data.servings : 4,
    read:true, step:"form", shot, pic:th, hero:th ? await planHero(shot.cut) : "", big:th ? shot.cut : "", cols:me.cols.slice(), many:rid=>{ g.st = "saved"; g.rid = rid; } }, planExtras(data));
  if(CUISINES.includes(data.cuisine)) d.cuisine = data.cuisine; if(me.cui!=="*") d.cuisine = me.cui; if(g.turn!==turn) return end(); g.d = d; end(); }

/* ── the two screens ────────────────────────────────────────────────────────────────────────────────────────────────────── */
const top = (title, back) => `<div class="rwtop"><button type="button" class="rwback" id="btBack" aria-label="${A.t(back||"Back")}">${H.BACK}</button><h2 class="disp">${A.esc(title)}</h2></div>`;
const wrap = (body, foot) => `<div class="sheet-bg rpbg" id="btBg"><div class="sheet rpage btpage" id="btSheet" role="dialog" aria-modal="true" aria-label="${A.t("Recipes from photos")}"><div class="btbody">${body}</div>${foot ? `<div class="rpfoot">${foot}</div>` : ""}</div></div>`;
const face = (p, n) => `<span class="btpg">${p && p.tiny ? H.imgHTML(p.tiny, true) : ""}${n ? `<i aria-hidden="true">${n}</i>` : ""}</span>`;
const wait = s => `<div class="rcbusy btwait" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${A.esc(s)}</div>`;
const note = () => B.note ? `<p class="pimpnote" role="status">${A.esc(B.note)}</p>` : "";
export function html(){ if(!B) return ""; B.g.forEach(g=>{ if(g.st==="saved" && g.d && !recipeById(g.rid)) g.st = "ok"; });   // Undo took it out of the Library: it can be saved again
  return B.step==="read" ? readHTML() : sortHTML(); }
function sortHTML(){ const gs = left(), n = nPics();
  if(B.getting && !gs.length) return wrap(top(A.t("Recipes from photos"))+wait(B.getting.of===1 ? A.t("Preparing the photo…") : A.tf("Preparing photo {n} of {m}…", { n:B.getting.n, m:B.getting.of })));
  if(B.looking) return wrap(top(words(n, "1 photo", "{n} photos"))+wait(A.t("Looking which pages go together…"))+`<div class="btgrid">${gs.map(g=>g.ids.map(id=>face(B.pics.get(id))).join("")).join("")}</div>`);
  if(!gs.length) return wrap(top(A.t("Recipes from photos"))+note()+`<button class="newlist" id="btMore">${A.t("Choose photos")}</button>`);
  const card = (g, i) => `${i && g.ids.length+gs[i-1].ids.length<=PAGES ? `<button class="btjoin" data-btjoin="${i}" aria-label="${A.esc(A.tf("Join {x} with the recipe above", { x:nameOf(g, i) }))}">${H.JOIN}${A.t("Same recipe? Join")}</button>` : `<div class="btgap"></div>`}<div class="btcard" role="group" aria-label="${A.esc(nameOf(g, i))}"><b>${A.esc(nameOf(g, i))}<small> · ${words(g.ids.length, "1 page", "{n} pages")}</small></b>
    <div class="btrow">${g.ids.map((id, j)=>`${j ? `<button class="btcut" data-btcut="${i},${j}" aria-label="${A.esc(A.tf("Split before page {n}", { n:j+1 }))}">${H.CUT}<span>${A.t("Split")}</span></button>` : ""}${face(B.pics.get(id), g.ids.length>1 ? j+1 : 0)}`).join("")}${g.ids.length<PAGES && n<MOST ? `<button class="btadd" data-btadd="${i}">${H.PLUS}<span>${A.t("Add a page")}</span></button>` : ""}</div></div>`;
  const wantRead = gs.filter(g=>g.st!=="ok").length;
  return wrap(`${top(words(n, "1 photo", "{n} photos")+", "+words(gs.length, "1 recipe", "{n} recipes"))}${note()}${B.getting ? wait(A.tf("Preparing photo {n} of {m}…", { n:B.getting.n, m:B.getting.of })) : ""}${gs.map(card).join("")}
    ${n<MOST ? `<button class="optaction btother" id="btMore">${H.PLUS} ${A.t("Another recipe")}</button>` : ""}`,
    `<button class="newlist" id="btRead"${B.getting ? " disabled" : ""}>${wantRead ? words(wantRead, "Read this recipe", "Read {n} recipes") : A.t("See what was read")}</button>`); }
function readHTML(){ const gs = B.g, on = gs.filter(g=>g.st==="wait" || g.st==="read").length, ok = ready(), done = gs.length-on, bad = gs.filter(g=>g.st==="err").length;
  const row = (g, i) => { const nm = A.esc(nameOf(g, i)), pg = words(g.ids.length, "1 page", "{n} pages"), pic = g.d && g.d.pic ? H.imgHTML(g.d.pic, true) : face(B.pics.get(g.ids[0])), m = g.d && g.d.minutes ? planMins(g.d.minutes) : "";
    const sub = g.st==="ok" ? [m, words(g.d.ing.length, "1 ingredient", "{n} ingredients"), pg].filter(Boolean).join(" · ") : g.st==="saved" ? A.t("In your Library") : g.st==="err" ? g.err : g.st==="read" ? A.t(g.slow ? "Still reading. A full page can take up to a minute." : g.ids.length>1 ? "Reading the pages…" : "Reading the page…") : A.t("Waiting");
    const end = g.st==="ok" ? `<em>${A.t("Check")} ›</em>` : g.st==="saved" ? `<i class="btok">${H.TICK(17)}</i>` : g.st==="err" ? "" : g.st==="read" ? `<span class="spin" aria-hidden="true"></span>` : `<i class="btwt"></i>`, inner = `<span class="btface">${pic}</span><span class="bttx"><b>${nm}</b><small>${A.esc(sub)}</small></span>${end}`;
    return g.st==="ok" ? `<button class="btline" data-btcheck="${i}">${inner}</button>` : `<div class="btline${g.st==="err" ? " err" : ""}">${inner}${g.st==="err" ? `<button class="btagain" data-btagain="${i}">${A.t("Try again")}</button>` : ""}</div>`; };
  const title = on ? A.tf("Reading {n} of {m}", { n:Math.min(done+1, gs.length), m:gs.length }) : ok.length ? words(ok.length, "1 recipe ready", "{n} recipes ready") : bad ? words(bad, "1 recipe couldn't be read", "{n} recipes couldn't be read") : A.t("All saved");
  const cui = ok.length && !on ? `<label class="servrow rpserv rpcuis"><span class="servlbl">${A.t("Cuisine")}</span><span class="rpsel"><select id="btCui">${[["*", A.t("As read")], ["", A.t("None")]].concat(CUISINES.map(c=>[c, A.t(c)]).sort((a,b)=>a[1].localeCompare(b[1]))).map(([v,l])=>`<option value="${v}"${v===B.cui?" selected":""}>${A.esc(l)}</option>`).join("")}</select><i aria-hidden="true">▾</i></span></label>` : "";
  return wrap(`${top(title)}<p class="sr" role="status" aria-live="polite">${A.esc(title)}</p>${note()}<div class="btlist">${gs.map(row).join("")}</div>${ok.length && !on ? H.collsRow("btCols", B.cols)+cui : ""}${on ? `<p class="hint btkeep">${A.t("Keep the app open until they're read.")}</p>` : ""}`,
    on ? "" : ok.length ? `<button class="newlist" id="btSave">${words(ok.length, "Save this recipe", "Save {n} recipes")}</button>` : gs.length===bad ? "" : `<button class="newlist" id="btClose">${A.t("Done")}</button>`); }

const close = () => { const y = B ? B.y : 0; B = null; A.render(); window.scrollTo(0, y); };
export function wire($, on, all){ if(!B || !$("#btBg")) return; const me = B, gs = left(), draw = () => A.render();
  on("#btBack", ()=>{ if(me.step==="read" && left().length){ me.run++; me.g.forEach(g=>{ if(g.st==="wait" || g.st==="read"){ g.turn = null; g.st = ""; } }); me.g = left(); me.step = "sort"; me.note = ""; draw(); return; }   // the pages again: what has been read stays read
    if(ready().length && !confirm(A.t("Leave without saving the recipes that were read?"))) return; close(); });
  const pick = to => A.pickFile({ accept:"image/*", multiple:true }).then(fs=>{ if(B!==me || !fs || !fs.length) return; const ok = fs.filter(A.isPicture); if(ok.length) add(ok, to); else A.showToast("That file isn't a picture. Choose a photo or a screenshot."); });
  on("#btMore", ()=>pick(null)); all("[data-btadd]", b=>pick(gs[+b.dataset.btadd]));
  all("[data-btjoin]", b=>{ const i = +b.dataset.btjoin, a = gs[i-1], g = gs[i]; a.ids.push(...g.ids); if(!a.title) a.title = g.title; again(a); me.g.splice(me.g.indexOf(g), 1); me.note = ""; draw(); });
  all("[data-btcut]", b=>{ const [i, j] = b.dataset.btcut.split(",").map(Number), g = gs[i], n = group(g.ids.splice(j)); again(g); me.g.splice(me.g.indexOf(g)+1, 0, n); me.note = ""; draw(); });
  on("#btRead", ()=>{ if(left().some(g=>g.st!=="ok")) read(); else { me.step = "read"; draw(); } });
  all("[data-btagain]", b=>read(me.g[+b.dataset.btagain]));
  all("[data-btcheck]", b=>{ const g = me.g[+b.dataset.btcheck]; if(g.d){ A.planAdd = g.d; draw(); } });
  on("#btCols", ()=>H.collsOpen({ name:"", get cols(){ return me.cols; }, set cols(v){ me.cols = v; me.g.forEach(g=>{ if(g.st==="ok") g.d.cols = v.slice(); }); } }));
  { const s = $("#btCui"); if(s) s.onchange = ()=>{ me.cui = s.value; if(me.cui!=="*") ready().forEach(g=>{ g.d.cuisine = me.cui; }); draw(); }; }
  on("#btSave", ()=>{ const ok = ready(), bare = ok.find(g=>!(g.d.name||"").trim()); if(bare){ A.planAdd = bare.d; draw(); A.showToast("A recipe needs a name."); return; }
    if(planFull(ok.map(g=>g.d))){ me.note = A.t("There is no more room for recipes on this list. Delete some first."); draw(); window.scrollTo(0, 0); return; }
    const prev = A.snapState(), ids = planKeepMany(ok.map(g=>g.d)); ok.forEach((g, i)=>{ g.st = "saved"; g.rid = ids[i]; });
    const c = me.cols[0]||"", say = c ? A.tf(ok.length===1 ? "1 recipe saved in {x}" : "{n} recipes saved in {x}", { n:ok.length, x:c }) : words(ok.length, "1 recipe saved in your Library", "{n} recipes saved in your Library");
    H.show(c); if(!left().length) B = null; A.showUndo(prev, say); if(!B) window.scrollTo(0, 0); });
  on("#btClose", close); }
