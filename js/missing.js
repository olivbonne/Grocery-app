/* Market List — one photo, and what's probably missing (v4.10). O, 28 December 2026: "when I take a picture of the fridge ... I don't want you to tell me
   what's in there ... I want you to tell me what's missing", "I don't want to go to the menu to say what's in the fridge. I want you to directly know";
   of three mock-ups, "Build 1" (Tap what you want).
   Photo, on Shop and on Recipes, first has a small copy looked at (api/fridge.js, kind "sort"): a fridge or freezer comes here, a recipe, a list and a receipt
   go to the readers they always had. Not sure: it asks. That look failing never stops a photo: the page's own reader takes it, as before.
   Missing is never "not in the photo" alone, because things hide at the back: a tile is something not seen AND due to be bought, by the household's own past
   shops, or needed by a dinner in the next seven days. The rest that wasn't seen waits under "Maybe, or just hidden".
   The photos stay on this phone but for the reading; none is saved. Fetched when Photo is pressed (missGet, js/app.js). The app's side comes through A. */
import { planShrinkImage, planEntries, planIngNorm, planIsWater, planNoteSent, planWeekRows, recipeById } from "./plan.js?v=4.12";
let A = null, M = null;
export function boot(app){ A = app; }

const TILES = 6, MAYBE = 12, ASK = 80, PHOTOS = 4, ROOM = 3300000, DAYS = 7;   // characters of photo the reader takes in one go
/* M: { st:"look"|"ask"|"read"|"res"|"err"|"none", step, files, imgs, o, rows, seen:Set, away:Set, ids:{}, fold, more, note, err, why }
   o: { page:"shop"|"recipes", y, recipe(files), list(file), receipt(file) } */
export const isOpen = () => !!M;
const fresh = (files, o) => ({ st:"look", step:"Looking at the photo…", files, imgs:[], o, rows:[], seen:new Set(), away:new Set(), ids:{}, fold:false, more:false, note:"", err:"", why:"" });
const late = ms => new Promise((_, no)=>setTimeout(()=>no(new Error("slow")), ms));
async function post(body, ms){ const ctl = new AbortController(), timer = setTimeout(()=>ctl.abort(), ms);
  try{ const r = await A.apiFetch("/api/fridge", { method:"POST", headers:{ "content-type":"application/json" }, body:JSON.stringify(body), signal:ctl.signal }), j = await r.json().catch(()=>({}));
    return r.ok ? { j } : { code:(j && j.code) || "HTTP "+r.status }; }
  catch(e){ return { code:navigator.onLine===false ? "network" : e && e.name==="AbortError" ? "timeout" : "network" }; }
  finally{ clearTimeout(timer); } }

/* ── what kind of photo ─────────────────────────────────────────────────────────────────────────────────────────────────── */
export async function start(files, o){ const me = M = fresh(files, o); A.render();
  let small = ""; try{ small = await Promise.race([planShrinkImage(files[0], 760, 0.62), late(20000)]); }catch(e){}
  if(M!==me) return; if(!small){ hand(o.page==="recipes" ? "recipe" : "list"); return; }   // the reader says that it can't open it, as before
  const r = await post({ kind:"sort", image:small }, 14000); if(M!==me) return;
  const what = r.j ? r.j.what : ""; if(r.code) A.uiTrail("photo sort failed: "+r.code);
  if(files.length>1 && what!=="fridge"){ hand("recipe"); return; }   // several at once are only taken on Recipes: cookbook pages, or the fridge in parts
  if(what==="unsure"){ me.st = "ask"; A.render(); return; }
  hand(what || (o.page==="recipes" ? "recipe" : "list")); }
/* to the reader it is for. On Shop a recipe is read for its shopping, as Photo there always did; on Recipes it becomes a recipe */
function hand(what){ const { files, o } = M;
  if(what==="fridge"){ read(); return; }
  M = null; if(what==="receipt") o.receipt(files[0]); else if(what==="recipe" && o.page==="recipes") o.recipe(files); else o.list(files[0]); }

/* ── what could be missing ──────────────────────────────────────────────────────────────────────────────────────────────── */
/* what the dinners (any planned meal) of the next seven days need: the week's own rows, so that Add to list doesn't bring the same thing again */
function needs(eq){ const keys = Array.from({ length:DAYS }, (_, i)=>{ const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate()+i); return A.dayKey(d); }), want = [];
  keys.forEach(k=>planEntries(k).forEach(e=>{ const r = e.kind==="recipe" ? recipeById(e.rid) : null, dish = String(e.name||(r && r.name)||"").trim();
    if(r && (r.ing||[]).length) r.ing.forEach(x=>{ const n = String(planIngNorm(x).name||"").trim(); if(n && !planIsWater(n)) want.push({ n, dish, k }); }); else if(dish) want.push({ n:dish, dish:"", k }); }));
  return want.length ? [0, 1].flatMap(w=>planWeekRows(w).items).filter(x=>!x.sent).map(x=>{ const w = want.find(z=>(x.names||[x.name]).some(n=>eq(n, z.n))); return w && { row:x, dish:w.dish, day:w.k }; }).filter(Boolean) : []; }
function gather(){ const S = A.same, ans = A.sameAns, eq = (a, b)=>S.sameNames(a, b, ans), rows = [], has = n=>rows.some(r=>eq(r.name, n));
  const all = A.state.items||[], cart = all.filter(i=>i.checked), put = r=>{ const n = String(r.name||"").trim(); if(n && rows.length<ASK && !has(n) && !cart.some(i=>eq(i.name, n))) rows.push(Object.assign({ key:"m"+rows.length }, r, { name:n })); };
  all.filter(i=>!i.checked && i.name).slice(0, 40).forEach(i=>put({ k:"list", name:i.name, id:i.id }));
  needs(eq).sort((a, b)=>a.day<b.day ? -1 : a.day>b.day ? 1 : 0).forEach(({ row:x, dish, day })=>put({ k:x.have ? "maybe" : "dinner", name:x.name, cat:x.category, qty:x.qty, weight:x.weight||"", sub:x.sub||"", dish, day, plan:x }));
  const P = A.bought(); P.due.forEach(d=>put({ k:"due", name:d.name, cat:d.cat, qty:d.qty, weight:d.weight, sub:d.sub, days:d.cadenceDays })); P.other.forEach(d=>put({ k:"maybe", name:d.name, cat:d.cat, qty:d.qty||1, weight:d.weight||"", sub:d.sub||"" }));
  (A.state.buyAgain||[]).forEach(d=>put({ k:"maybe", name:d.name, cat:d.cat, qty:d.qty||1, weight:d.weight||"", sub:d.sub||"" }));
  return rows; }

/* ── the reading ────────────────────────────────────────────────────────────────────────────────────────────────────────── */
async function read(){ const me = M; me.st = "read"; me.err = me.why = ""; if(!me.rows.length) me.rows = gather();
  if(!me.rows.some(r=>r.k!=="list")){ me.st = "none"; A.render(); return; }   // nothing to compare with: the photo isn't sent
  A.render(); const ok = await look(me.files.slice(0, PHOTOS)); if(M!==me) return; me.st = ok ? "res" : "err"; A.render(); }
/* reads these photos together with the ones before. true when it worked; me.err says why not */
async function look(files){ const me = M, imgs = me.imgs.slice();
  try{ for(const f of files){ const u = await Promise.race([planShrinkImage(f, 1600, 0.8), late(20000)]); if(M!==me) return false; if(u) imgs.push(u); } }catch(e){ if(M===me){ me.err = "Couldn't open that photo. Try another one."; me.why = ""; } return false; }
  if(imgs.reduce((n, u)=>n+u.length, 0)>ROOM){ me.err = "These photos are too big together."; me.why = ""; return false; }
  const r = await post({ kind:"missing", images:imgs, names:me.rows.map(x=>x.name.slice(0, 60)) }, 75000); if(M!==me) return false;
  if(r.code || !Array.isArray(r.j.seen)){ me.why = r.code || "unreadable"; me.err = SAID[me.why] || "The reader had a problem. Try again in a minute."; A.uiTrail("fridge failed: "+me.why); return false; }
  const at = n=>me.rows[n] && me.rows[n].key; me.imgs = imgs; me.err = me.why = "";
  r.j.seen.forEach(n=>{ const k = at(n); if(k) me.seen.add(k); }); me.away = new Set((r.j.away||[]).map(at).filter(Boolean)); return true; }
const SAID = { signin:"This phone isn't signed in yet. Check your connection and try again.", appcheck:"The app couldn't prove it's the real app. Close it completely and open it again.", not_configured:"Photo reading isn't set up on the server yet.",
  quota:"The free reading allowance is used up for today. Try again tomorrow.", busy:"The reader is busy. Try again in a minute.", bad_image:"Couldn't use that photo. Try a closer one.", too_large:"Couldn't use that photo. Try a closer one.",
  vision_model:"Photo reading isn't set up on this account.", model:"The photo reader's model has changed on the server — it needs a new setting.", unreadable:"The reader couldn't make sense of that photo. Try again, closer and in good light.",
  network:"No connection. Try again when you're online.", timeout:"That took too long. Try again, or with a closer photo." };
/* the door, a drawer: what turns up in it leaves the page */
async function addMore(files){ const me = M; if(!me || me.more) return; const before = shown(me); me.more = true; me.note = ""; A.render();
  const ok = await look(files.slice(0, PHOTOS-me.imgs.length)); if(M!==me) return; me.more = false;
  if(!ok) me.note = A.t(me.err); else { const now = shown(me), gone = before.filter(r=>!now.includes(r) && me.seen.has(r.key)).map(r=>r.name);
    me.note = gone.length ? A.tf("Found: {x}", { x:gone.join(", ") }) : A.t("Nothing more turned up."); }
  A.render(); }

/* ── the page ───────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const mine = r => { const id = M && M.ids[r.key] && M.ids[r.key].id; return id ? (A.state.items||[]).find(i=>i.id===id && !i.checked) : null; };
/* one added here stays where it is, found or not: it is on the list, and a second tap takes it off */
const open = me => me.rows.filter(r=>r.k!=="list" && (mine(r) || !(me.seen.has(r.key) || me.away.has(r.key))));
function tiles(me){ const L = open(me), due = L.filter(r=>r.k==="due"), din = L.filter(r=>r.k==="dinner"), n = Math.min(din.length, Math.max(TILES/2, TILES-due.length)); return due.slice(0, TILES-n).concat(din.slice(0, n)); }
const maybe = me => { const T = tiles(me); return open(me).filter(r=>!T.includes(r)).sort((a, b)=>(a.k==="maybe")-(b.k==="maybe")).slice(0, MAYBE); };
const shown = me => tiles(me).concat(maybe(me));
const spare = me => me.rows.filter(r=>r.k==="list" && me.seen.has(r.key) && (A.state.items||[]).some(i=>i.id===r.id && !i.checked));   // on the list, and in the photo
const day = k => new Date(k+"T00:00:00").toLocaleDateString(A.dateLoc(), { weekday:"short" }).replace(/\.$/, "");
const why = r => r.k==="due" ? A.every(r.days) : r.k==="dinner" ? (r.dish ? r.dish+", "+day(r.day) : day(r.day)) : "";
const X = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const top = title => `<div class="mstop"><h2 class="disp" id="msTitle">${A.t(title)}</h2><button type="button" class="msx" id="msClose" aria-label="${A.t("Close")}">${X}</button></div>`;
const page = (title, body, foot) => `<div class="sheet-bg rpbg" id="msBg"><div class="sheet rpage mspage" id="msSheet" role="dialog" aria-modal="true" aria-labelledby="msTitle"><div class="btbody">${top(title)}${body}</div>${foot ? `<div class="msfoot">${foot}</div>` : ""}</div></div>`;
const wait = s => `<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${A.esc(A.t(s))}</div>`;
const WAYS = [["fridge", "Fridge or freezer"], ["recipe", "Recipe"], ["list", "Shopping list"], ["receipt", "Receipt"]];
const notFridge = () => `<button class="mslnk" id="msNot">${A.t("Not a fridge?")}</button>`;
export function html(){ const me = M; if(!me) return "";
  if(me.st==="look") return page("Photo", wait(me.step));
  if(me.st==="ask") return `<div class="sheet-bg" id="msBg"><div class="sheet" id="msSheet" role="dialog" aria-modal="true" aria-labelledby="msTitle"><div class="disp phtitle" id="msTitle">${A.t("What's in the photo?")}</div>
    <div class="sprows">${WAYS.map(([k, l])=>`<button class="sprow1 phway" data-ms="${k}"><span>${A.t(l)}</span></button>`).join("")}</div><button class="optaction msask" id="msClose">${A.t("Cancel")}</button></div></div>`;
  if(me.st==="read") return page("Probably missing", wait("Looking for what's missing…")+`<div class="rcnote" style="text-align:center">${A.t("This usually takes 5–20 seconds.")}</div>`);
  if(me.st==="none") return page("Probably missing", `<p class="mssay">${A.t("There is nothing to compare the photo with yet. Finish two shops with Done, or plan a dinner, and a photo of the fridge shows what's missing.")}</p>`, `<button class="newlist" id="msDone">${A.t("Done")}</button>${notFridge()}`);
  if(me.st==="err") return page("Probably missing", `<p class="mssay" role="alert">${A.t(me.err)}</p>${me.why ? `<div class="hint" style="text-align:left">${A.t("Reason:")} ${A.esc(me.why)}</div>` : ""}`, `<button class="newlist" id="msAgain">${A.t("Try again")}</button>${notFridge()}`);
  const T = tiles(me), R = maybe(me), sp = spare(me), n = shown(me).filter(mine).length;
  return page("Probably missing", `<p class="mssub">${T.length ? A.t("Not in the photo, and you're due to buy it or a dinner needs it. Tap to add.") : A.t("Nothing you're due to buy seems to be missing.")}</p>
    ${me.note ? `<p class="msnote" role="status">${A.esc(me.note)}</p>` : ""}
    ${T.length ? A.tiles(T.map(r=>({ r, on:mine(r), note:why(r) }))) : ""}
    ${me.more ? wait("Looking at the photo…") : me.imgs.length<PHOTOS ? `<button class="optaction msrow" id="msMore">${A.camera}<span>${A.t("Add the door or a drawer")}<small>${A.t("Finds things this photo didn't show")}</small></span></button>` : ""}
    ${sp.length ? `<div class="msrow msspare"><span>${A.esc(A.tf("On your list, but in the photo: {x}", { x:sp.map(r=>r.name).join(", ") }))}</span><button id="msOff">${A.t("Take off")}</button></div>` : ""}
    ${R.length ? `<button class="optaction msrow" id="msFold" aria-expanded="${me.fold}"><span>${A.t("Maybe, or just hidden")}</span><em>${R.length} ${me.fold ? "▾" : "▸"}</em></button>${me.fold ? `<div class="mschips">${R.map(r=>{ const on = !!mine(r); return `<button class="storechip ${on ? "on" : ""}" data-msadd="${r.key}" aria-pressed="${on}">${A.esc(r.name)}</button>`; }).join("")}</div>` : ""}` : ""}`,
    `<button class="newlist" id="msDone">${n ? A.tf("Done · {n} added", { n }) : A.t("Done")}</button>${notFridge()}`); }

/* a dinner's thing counts as sent by its week (planNoteSent), so the week's own Add to list doesn't bring it twice; taking it off gives that back */
function tap(key){ const r = M.rows.find(x=>x.key===key); if(!r) return; const got = mine(r), was = M.ids[key];
  if(got){ if(!was.added) return; if(was.sent) was.sent(); delete M.ids[key]; A.drop(got.id); A.render(); return; }
  const res = A.add({ name:r.name, qty:r.qty, cat:r.cat, weight:r.weight, sub:r.sub }); if(!res) return; M.ids[key] = { id:res.item.id, added:res.added };
  if(r.plan){ const p = r.plan, S = () => (A.state.plan && A.state.plan.sent) || {}, ks = (p.planParts||[{ name:p.planKey }]).map(x=>x.name), old = Object.assign({}, S()[p.planWk]);
    planNoteSent([Object.assign({}, p, { sel:true })]);
    M.ids[key].sent = ()=>{ const w = Object.assign({}, S()[p.planWk]); ks.forEach(k=>{ if(old[k]) w[k] = old[k]; else delete w[k]; }); if(A.state.plan) A.state.plan.sent = Object.assign({}, S(), { [p.planWk]:w }); }; }
  A.save(); A.render(); }
function close(){ const y = M ? M.o.y : 0; M = null; A.render(); window.scrollTo(0, y); }
export function wire(){ const me = M; if(!me) return; const $ = s=>A.app.querySelector(s), on = (s, f)=>{ const b = $(s); if(b) b.onclick = f; };
  on("#msClose", close); on("#msDone", close); { const bg = $("#msBg"); if(bg && me.st==="ask") bg.onclick = e=>{ if(e.target===bg) close(); }; }
  on("#msNot", ()=>{ me.st = "ask"; A.render(); }); on("#msAgain", read);
  A.app.querySelectorAll("[data-ms]").forEach(b=>{ b.onclick = ()=>{ if(b.dataset.ms==="fridge" && me.imgs.length){ me.st = "res"; A.render(); } else hand(b.dataset.ms); }; });
  A.app.querySelectorAll("[data-msadd]").forEach(b=>{ b.onclick = ()=>tap(b.dataset.msadd); });
  on("#msFold", ()=>{ me.fold = !me.fold; A.render(); });
  on("#msMore", ()=>A.photoFrom("Photo", fs=>{ if(M===me) addMore(fs); }, true));
  on("#msOff", ()=>{ const ids = spare(me).map(r=>r.id); A.takeOff(ids); }); }
