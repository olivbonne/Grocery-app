/* Market List — Fill my week (v3.67): suggests a dinner for each free day of the shown week, from the household's recipes and
   the library, by rules the household sets. Nothing is planned until "Plan these" is tapped, and that is one step Undo takes
   back. The first half is pure (it reads only what it is given, so v367.js tests it in Node); the second half draws the sheet.
   What it needs from the app comes through A — one object (FILL_APP) handed to boot(A). */
let A = null;   // the app's side: set by boot() before anything here runs

/* ── the choosing (pure) ─────────────────────────────────────────────────────────────────────────────────────────────── */
export const FILL_DEFAULTS = { veg:2, quick:true, norep:true, src:"both", days:[0,1,2,3,4,5,6] };   // days: 0 = Monday
export function fillRulesNorm(x){ const r = (x && typeof x==="object") ? x : {}, D = FILL_DEFAULTS;
  const days = Array.isArray(r.days) ? D.days.filter(d=>r.days.includes(d)) : D.days.slice();
  return { veg: Number.isInteger(r.veg) ? Math.max(0, Math.min(7, r.veg)) : D.veg, quick: typeof r.quick==="boolean" ? r.quick : D.quick,
           norep: typeof r.norep==="boolean" ? r.norep : D.norep, src: ["both","mine","library"].includes(r.src) ? r.src : D.src, days: days.length ? days : D.days.slice() }; }
/* a day's dinner is free: nothing planned, or meals with a slot and none of them dinner. A meal with no slot may be the
   dinner, so that day counts as taken. (The week's "+ Dinner" chip asks the same question.) */
export function dinnerFree(es, slotsOn){ es = es || []; if(!es.length) return true; if(!slotsOn) return false;
  const S = ["breakfast","lunch","dinner","snack"]; return es.some(e=>S.includes(e.slot)) && !es.some(e=>e.slot==="dinner"); }

const plain = s => String(s||"").toLowerCase().replace(/œ/g,"oe").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’']/g,"'");
/* words that hold a meat or fish name without being one, taken out before the check */
const NOT_MEAT = /\b(?:vegetarian|vegan|plant[- ]based|meat[- ]?free|meatless|mock|veggie|cauliflower|jackfruit|vegetarienne?s?|vegetal(?:e|es)?)\b(?: [\w-]+){0,2}|\boyster mushrooms?\b|\bgoat(?:'?s)?'? (?:cheese|milk|curd|yogh?urt)\b|\bduck eggs?\b|\bbeef(?:steak)? tomato(?:es)?\b|\bcelery ribs?\b|\bfruit mince\b|\btofu steaks?\b/g;
const MEAT = /\b(?:chicken|beef|pork|lamb|mutton|veal|turkey|duck|goose|quail|rabbit|venison|kangaroo|goat|ham|bacon|pancetta|prosciutto|guanciale|speck|salami|pepperoni|chorizo|mortadella|nduja|sausages?|frankfurters?|kransky|mince|meat|meatballs?|steaks?|ribs|brisket|rump|sirloin|liver|lard|gelatine?|fish|salmon|tuna|cod|snapper|bream|barramundi|trout|sole|flathead|ling|basa|hake|haddock|halibut|mackerel|sardines?|anchov(?:y|ies)|prawns?|shrimps?|crab|lobster|scallops?|mussels?|clams?|oysters?|squid|calamari|octopus|seafood|bonito|dashi|worcestershire|poulet|boeuf|porc|agneau|veau|dinde|canard|lapin|jambon|lardons?|saucisses?|merguez|viande|poissons?|saumon|thon|cabillaud|crevettes?|moules?|calamars?|anchois|foie)\b/;
export function hasMeat(name){ return MEAT.test(plain(name).replace(NOT_MEAT, " ")); }
/* most saved recipes say nothing about diet, so it is read from the names of its ingredients: "veg", "meat", or "?" when it has
   none (or one filed under Meat that no word explains). The sheet says "looks vegetarian", never "vegetarian", for these. */
export function recipeDiet(r){ const ing = ((r && r.ing) || []).map(x=>typeof x==="string" ? { name:x, cat:"" } : (x||{})).filter(x=>x.name);
  if(hasMeat(r && r.name) || ing.some(x=>hasMeat(x.name))) return "meat";
  if(!ing.length) return "?";
  return ing.some(x=>x.cat==="meat" && !/tofu|tempeh|seitan|falafel|egg|vegetarian|vegan|plant/.test(plain(x.name))) ? "?" : "veg"; }
/* a library recipe carries its diet; a copy of one keeps it unless a meat or fish was added to the copy */
const isVeg = L => L.protein==="vegetarian" || L.protein==="vegan";
const saidVeg = r => Array.isArray(r.diet) && r.diet.some(k=>k==="vegetarian" || k==="vegan");   // v3.66: what the recipe reader found
function dietOf(r, L){ const d = recipeDiet(r); if(d==="meat") return d; return L ? (isVeg(L) ? "veg" : "meat") : saidVeg(r) ? "veg" : d; }

/* v3.71 (O's ask): what a recipe is mostly made of, for the Main ingredient menu: "veg", "chicken", "beef", "lamb", "pork", "fish" or
   "other". A library recipe says it itself. Yours are read from the name, then from the ingredients in their order; a stock or a
   sauce doesn't count, and bacon, ham, sausage and anchovies only when nothing else does. */
const SEASONING = /\b(?:chicken|beef|veal|pork|lamb|fish|seafood|prawn|shrimp|oyster)(?:(?:,| or| and|\/) ?(?:chicken|beef|veal|pork|lamb|fish|seafood|vegetable))*(?: flavou?red)? (?:stock|broth|bouillon|consomme|sauce|paste|powder|seasoning|salt|gravy|cubes?|crackers?)\b|\b(?:bouillon|fond|sauce|cubes?)(?: de| d'| au)? ?(?:poulet|volaille|boeuf|veau|poisson|huitres?)\b/g;
const MAIN_WORDS = [["lamb", /\b(?:lamb|mutton|merguez|agneau)\b/], ["chicken", /\b(?:chicken|poulet)\b/],
  ["fish", /\b(?:fish|salmon|tuna|cod|snapper|bream|barramundi|trout|sole|flathead|ling|basa|hake|haddock|halibut|mackerel|sardines?|prawns?|shrimps?|crab|lobster|scallops?|mussels?|clams?|oysters?|squid|calamari|octopus|seafood|poissons?|saumon|thon|cabillaud|crevettes?|moules?|calamars?)\b/],
  ["pork", /\b(?:pork|ribs|porc)\b/], ["beef", /\b(?:beef|veal|steaks?|mince|brisket|rump|sirloin|meatballs?|bolognese|boeuf|veau)\b/]];
const MAIN_LAST = [["pork", /\b(?:ham|bacon|pancetta|prosciutto|guanciale|speck|salami|pepperoni|chorizo|nduja|sausages?|jambon|lardons?|saucisses?)\b/], ["fish", /\banchov(?:y|ies)\b|\banchois\b/]];
export function mainOf(r, L){
  if(L && dietOf(r, L)===(isVeg(L) ? "veg" : "meat")) return isVeg(L) ? "veg" : L.protein==="seafood" ? "fish" : L.protein;
  const nm = x => plain(typeof x==="string" ? x : x && x.name).replace(NOT_MEAT, " ").replace(SEASONING, " "), find = (list, s) => (list.find(([,re])=>re.test(s))||[])[0];
  const all = [nm(r), ...((r && r.ing)||[]).map(nm)];
  for(const list of [MAIN_WORDS, MAIN_LAST]) for(const s of all){ const k = find(list, s); if(k) return k; }
  return dietOf(r, null)==="veg" ? "veg" : "other"; }

/* everything that could be suggested: main dishes only. quick: true, false, or null when nobody knows. A library recipe that is
   already one of yours (or has the same name as one) is offered once, as yours. */
export function fillPool(recipes, lib, rules, courseOf){
  const out = [], L = new Map((lib||[]).map(x=>[x.id, x])), names = new Set(), libs = new Set();
  for(const r of recipes||[]){ const nm = plain(r && r.name).trim(); if(!r || !r.id || !nm) continue; if(r.lib) libs.add(r.lib);
    const twin = names.has(nm); names.add(nm); if(twin || rules.src==="library" || courseOf(r)!=="main") continue;
    const src = r.lib ? L.get(r.lib) : null;
    const min = src ? src.minutes : Math.max(0, Math.round(+r.minutes||0)), quick = r.quick==="y" ? true : r.quick==="n" ? false : min ? min<=30 : null;
    out.push({ key:"r:"+r.id, rid:r.id, lib:r.lib||"", name:r.name, mine:true, diet:dietOf(r, src), sure:!!src || saidVeg(r), quick, min, about:!src && !!r.minutesEst, cuisine:typeof r.cuisine==="string" ? r.cuisine : src?src.cuisine:"", protein:src?src.protein:"", ing:r.ing||[], url:r.src||"" }); }
  if(rules.src!=="mine") for(const x of lib||[]){ if(x.course!=="main" || libs.has(x.id) || names.has(plain(x.name).trim())) continue;
    out.push({ key:"l:"+x.id, rid:"", lib:x.id, name:x.name, mine:false, diet:isVeg(x)?"veg":"meat", sure:true, quick:x.minutes<=30, min:x.minutes, cuisine:x.cuisine, protein:x.protein, ing:x.ing, url:x.src }); }
  return out; }

/* the days to fill and what may not come up again. P = { days, recipes }, week and before = the seven day keys of the shown week
   and of the one before it. */
export function fillPlanFor(P, lib, week, before, today, rules, slotsOn){
  const byId = new Map((P.recipes||[]).map(r=>[r.id, r])), L = new Map((lib||[]).map(x=>[x.id, x])), used = new Set();
  const note = e => { const r = e.kind==="recipe" ? byId.get(e.rid) : null; used.add("n:"+plain((r&&r.name)||e.name).trim()); if(e.rid) used.add("r:"+e.rid); if(r && r.lib) used.add("l:"+r.lib); };
  for(const k of week) (P.days[k]||[]).forEach(note);
  if(rules.norep) for(const k of before) (P.days[k]||[]).forEach(note);
  const free = week.filter(k=>k>=today && dinnerFree(P.days[k], slotsOn));
  let veg = 0; for(const k of week) for(const e of (P.days[k]||[])) if(!slotsOn || e.slot==="dinner"){ const r = e.kind==="recipe" ? byId.get(e.rid) : null; if(r && dietOf(r, L.get(r.lib))==="veg"){ veg++; if(!slotsOn) break; } }
  return { free, days: free.filter(k=>rules.days.includes(week.indexOf(k))), used, veg }; }
const isWeeknight = k => { const d = new Date(k+"T00:00:00").getDay(); return d>=1 && d<=5; };
export function fillFits(c, day, W, rules){
  if(W.used.has(c.key) || W.used.has("n:"+plain(c.name).trim()) || (c.lib && W.used.has("l:"+c.lib))) return false;
  return !(rules.quick && isWeeknight(day) && c.quick===false); }   // null (not known) may come up: the sheet says so and asks

/* one dinner per day: fills as many days as the rules allow, then as many vegetarian ones as asked, then keeps what was already
   showing, then mixes yours and new and avoids the same meat or cuisine side by side. Never breaks a rule to fill a day. */
export function fillSuggest(pool, W, rules, keep, rnd){ rnd = rnd || Math.random; keep = keep || {};
  const days = W.days, need = Math.max(0, Math.min(days.length, rules.veg - W.veg)); if(!days.length) return {};
  const lists = {}, want = {}; for(const d of days){ lists[d] = pool.filter(c=>fillFits(c, d, W, rules)); want[d] = rnd()<0.5; }
  const jitter = new Map(pool.map(c=>[c.key, rnd()]));
  let best = null;
  const attempt = vegDays => { const got = {}, by = new Map();
    const score = (c, d) => { let s = jitter.get(c.key) + (c.mine===want[d] ? 0.8 : 0) + (keep[d]===c.key ? 50 : 0); const i = days.indexOf(d);
      for(const o in got){ const x = got[o], near = Math.abs(days.indexOf(o)-i)===1; if(c.protein && x.protein===c.protein) s -= near ? 0.6 : 0.2; if(c.cuisine && x.cuisine===c.cuisine) s -= near ? 0.6 : 0.4; } return s; };
    const place = (d, seen) => { const can = lists[d].filter(c=>!seen.has(c.key) && (!vegDays.has(d) || c.diet==="veg"));
      const open = can.filter(c=>!by.has(c.key)).map(c=>[score(c, d), c]).sort((a,b)=>b[0]-a[0]);
      if(open.length){ got[d] = open[0][1]; by.set(open[0][1].key, d); return true; }
      for(const c of can){ seen.add(c.key); const o = by.get(c.key); if(o!==undefined && o!==d && place(o, seen)){ got[d] = c; by.set(c.key, d); return true; } }
      return false; };
    for(const d of [...days].sort((a,b)=>vegDays.has(b)-vegDays.has(a) || lists[a].length-lists[b].length)) place(d, new Set());
    const cs = days.map(d=>got[d]).filter(Boolean), v = cs.filter(c=>c.diet==="veg").length;
    const total = cs.length*1000 + Math.min(v, need)*100 + days.filter(d=>got[d] && got[d].key===keep[d]).length*10 + rnd();
    if(!best || total>best.total) best = { total, got }; };
  for(let m=0; m<(1<<days.length); m++){ let n = 0; for(let b=m; b; b&=b-1) n++; if(n<=need) attempt(new Set(days.filter((d,i)=>m>>i & 1))); }
  return best.got; }
/* the next dinner for one day: not on another day, not shown for this day yet (until all have been), and vegetarian when
   changing it would break the vegetarian rule. null when nothing else fits. */
export function fillSwap(pool, W, rules, got, day, seen, rnd){ rnd = rnd || Math.random;
  const cur = got[day], taken = new Set(Object.keys(got).filter(d=>d!==day).map(d=>got[d] && got[d].key));
  const vegN = W.veg + Object.values(got).filter(c=>c && c.diet==="veg").length, keepVeg = cur && cur.diet==="veg" && vegN<=rules.veg;
  const can = pool.filter(c=>(!cur || c.key!==cur.key) && !taken.has(c.key) && fillFits(c, day, W, rules) && (!keepVeg || c.diet==="veg"));
  if(!can.length) return null;
  const fresh = can.filter(c=>!seen.has(c.key)); if(!fresh.length){ seen.clear(); if(cur) seen.add(cur.key); }
  const list = fresh.length ? fresh : can; return list[Math.floor(rnd()*list.length)]; }

/* ── the sheet ───────────────────────────────────────────────────────────────────────────────────────────────────────── */
let F = null;   // { off, busy, libErr, got:{day: dinner}, seen:{day:Set}, out:Set of days left free, peek:day, rulesOpen, msg }
/* the rules are a preference of this phone: ml_fillrules is in APP_EXCLUDE_BOOT and APP_EXCLUDE */
function rulesNow(){ try{ return fillRulesNorm(JSON.parse(localStorage.getItem("ml_fillrules")||"null")); }catch(e){ return fillRulesNorm(null); } }
function saveRules(r){ try{ localStorage.setItem("ml_fillrules", JSON.stringify(r)); }catch(e){} }
const dayDate = k => new Date(k+"T00:00:00");
const dayLong = k => dayDate(k).toLocaleDateString(A.dateLoc(), { weekday:"long" });
const dayShort = k => dayDate(k).toLocaleDateString(A.dateLoc(), { weekday:"short" }).replace(/\.$/,"");
function weekNow(rules){ return fillPlanFor(A.planData(), A.LIB, A.planWeekKeys(F ? F.off : A.planWeek), A.planWeekKeys((F ? F.off : A.planWeek)-1), A.dayKey(new Date()), rules, A.mealSlotsOn()); }
function poolNow(rules){ return fillPool(A.planData().recipes.filter(r=>!r.hid), A.LIB, rules, A.recipeCourse); }
/* the shown week's days, from today on, whose dinner is free */
function fillFree(){ return weekNow(rulesNow()).free; }
/* the button under the week: only while a day from today on has no dinner */
function fillButtonHTML(){ const n = weekNow(rulesNow()).free.length; if(!n) return "";
  return `<button class="flbtn" id="pwFill"><span>${A.t("Fill my week")}</span><small>${n===1 ? A.t("1 free dinner") : A.tf("{n} free dinners", { n })}</small></button>`; }
function fillIsOpen(){ return !!F; }
function fillClose(){ F = null; }
function fillOpen(){ F = { off:A.planWeek, busy:true, libErr:false, got:{}, seen:{}, out:new Set(), peek:"", rulesOpen:false, msg:"" };
  const mine = F; A.render(); loadLib().then(okLib=>{ if(F!==mine) return; F.busy = false; F.libErr = !okLib; refill(false); draw(); }); }
/* the library is a file of the app (kept for offline use): 10 s at most, then the household's own recipes alone */
function loadLib(){ return Promise.race([A.libGet().then(()=>true, ()=>false), new Promise(r=>setTimeout(()=>r(false), 10000))]); }
function refill(keep){ const R = rulesNow(), W = weekNow(R), k = {};
  if(keep) for(const d in F.got) if(F.got[d]) k[d] = F.got[d].key;
  F.got = fillSuggest(poolNow(R), W, R, k); F.seen = {}; for(const d in F.got) F.seen[d] = new Set([F.got[d].key]); F.msg = ""; F.peek = ""; }
/* what is on the sheet now: a day another phone has filled since, or that has passed, drops out */
function rowsNow(W){ return W.days.map(d=>({ day:d, c:F.got[d] || null, out:F.out.has(d) })); }
function draw(){ A.renderOnly("flSheet", fillSheet, wireFill); }
function swapDay(day){ const R = rulesNow(), W = weekNow(R); F.msg = ""; F.peek = "";
  const got = {}; for(const r of rowsNow(W)) if(r.c && !r.out) got[r.day] = r.c;
  const seen = F.seen[day] || (F.seen[day] = new Set()), c = fillSwap(poolNow(R), W, R, got, day, seen);
  if(c){ F.got[day] = c; seen.add(c.key); } else F.msg = A.tf("Nothing else fits your rules for {d}.", { d:dayLong(day) });
  return !!c; }
function rowHTML(r, R){ const d = A.esc(r.day), nm = A.esc(dayShort(r.day)), L = A.esc(dayLong(r.day)), c = r.c;
  if(r.out) return `<div class="flrow off" data-flday="${d}"><span class="fld">${nm}</span><span class="fln">${A.t("Stays free")}</span><button class="prplan" data-flback="${d}" aria-label="${A.tf("Put {d} back", { d:L })}">${A.t("Put back")}</button></div>`;
  if(!c) return `<div class="flrow" data-flday="${d}"><span class="fld">${nm}</span><span class="fln">${A.t("Nothing fits your rules")}</span></div>`;
  const ask = R.quick && isWeeknight(r.day) && c.quick===null;
  const meta = [c.cuisine ? A.t(c.cuisine) : "", c.min ? (c.about ? A.tf("about {n} min", { n:c.min }) : A.tf("{n} min", { n:c.min })) : c.quick===true ? A.t("Under 30 min") : c.quick===false ? A.t("over 30 min") : A.t("time not known"),
    c.diet==="veg" ? (c.sure ? A.t("Vegetarian") : A.t("looks vegetarian")) : c.diet==="?" ? A.t("no ingredients to check") : ""].filter(Boolean).join(" · ");
  const open = F.peek===r.day, url = /^https?:\/\//i.test(String(c.url||"")) ? String(c.url) : "";
  return `<div class="flrow" data-flday="${d}"><span class="fld">${nm}</span>
      <button class="prname" data-flpeek="${d}" aria-expanded="${open}"><b>${A.esc(c.name)}</b><small><span class="flsrc">${c.mine ? A.t("Your recipes") : A.t("New")}</span> · ${A.esc(meta)}</small></button>
      <button class="prplan" data-flswap="${d}" aria-label="${A.tf("Swap {d}", { d:L })}">${A.t("Swap")}</button><button class="flx" data-flout="${d}" aria-label="${A.tf("Leave {d} free", { d:L })}">✕</button></div>
    ${ask ? `<div class="flask"><span>${A.t("Can you cook it in 30 min?")}</span><button data-flq="y|${d}">${A.t("Yes")}</button><button data-flq="n|${d}">${A.t("No")}</button></div>` : ""}
    ${open ? `<div class="flpeek">${c.ing.length ? A.esc(c.ing.map(x=>typeof x==="string" ? x : x.name).filter(Boolean).join(", ")) : A.t("No ingredients saved.")}${url ? ` <a href="${A.esc(url)}" target="_blank" rel="noopener noreferrer">${A.t("Open the recipe")}</a>` : ""}</div>` : ""}`; }
function rulesHTML(R, week){
  const seg = (attr, cur, opts, label) => `<p class="palabel">${label}</p><div class="slotseg" role="group" aria-label="${label}">${opts.map(([k,l])=>`<button data-${attr}="${k}" class="${cur===k?'on':''}" aria-pressed="${cur===k}">${l}</button>`).join("")}</div>`;
  const onoff = [["1", A.t("On")], ["0", A.t("Off")]];
  return `<div class="flrules" id="flRules">
    <div class="servrow"><span class="servlbl">${A.t("Vegetarian dinners, at least")}</span><div class="qstep2"><button data-flveg="-1" aria-label="${A.t("Fewer")}" ${R.veg<=0?"disabled":""}>−</button><span>${R.veg}</span><button data-flveg="1" aria-label="${A.t("More")}" ${R.veg>=7?"disabled":""}>+</button></div></div>
    ${seg("flquick", R.quick?"1":"0", onoff, A.t("Monday to Friday, 30 min or less"))}
    ${seg("flnorep", R.norep?"1":"0", onoff, A.t("Nothing from the week before"))}
    ${seg("flsrc", R.src, [["both", A.t("Both")], ["mine", A.t("Your recipes")], ["library", A.t("Ideas")]], A.t("Choose from"))}
    <p class="palabel">${A.t("Days to fill")}</p><div class="slotseg" role="group" aria-label="${A.t("Days to fill")}">${week.map((k,i)=>`<button data-flwd="${i}" class="${R.days.includes(i)?'on':''}" aria-pressed="${R.days.includes(i)}" aria-label="${A.esc(dayLong(k))}">${A.esc(dayShort(k))}</button>`).join("")}</div>
    <p class="hint flnote">${A.t("Only main dishes are suggested. This phone remembers your rules.")}</p></div>`; }
function fillSheet(){ if(!F) return "";
  const head = `<div class="disp" id="flTitle" style="font-weight:800;font-size:18px;margin-bottom:2px">${A.t("Fill my week")}</div><p class="ppsub">${A.esc(A.weekLabel(F.off))}</p>`;
  const wrap = x => `<div class="sheet-bg" id="flBg"><div class="sheet" id="flSheet" role="dialog" aria-labelledby="flTitle">${head}${x}</div></div>`;
  if(F.busy) return wrap(`<p class="hint" role="status" style="text-align:left">${A.t("Choosing dinners…")}</p>`);
  const R = rulesNow(), W = weekNow(R), rows = rowsNow(W), on = rows.filter(r=>r.c && !r.out), veg = on.filter(r=>r.c.diet==="veg").length;
  const none = rows.filter(r=>!r.c && !r.out).length, ns = [];
  if(!W.free.length) ns.push(A.t("Every dinner of this week is planned."));
  else if(!W.days.length) ns.push(A.t("The free days left are not among your days to fill."));
  else if(none===rows.length && R.src==="mine") ns.push(A.t("None of the main dishes in Your recipes fits these rules. Ideas has more."));
  else if(none) ns.push(none===1 ? A.t("1 day has nothing that fits your rules. Change the rules to fill it.") : A.tf("{n} days have nothing that fits your rules. Change the rules to fill them.", { n:none }));
  if(on.length && W.veg+veg<R.veg) ns.push(A.tf("{a} vegetarian this week, not the {b} you asked for.", { a:W.veg+veg, b:R.veg }));
  if(F.libErr && R.src!=="mine") ns.push(A.t("Ideas didn't open, so these come from Your recipes only."));
  if(F.msg) ns.push(F.msg);
  const facts = [on.length===1 ? A.t("1 dinner") : A.tf("{n} dinners", { n:on.length }), veg ? A.tf("{n} vegetarian", { n:veg }) : ""].filter(Boolean).join(", ");
  const by = [R.norep ? A.t("Nothing from the week before") : "", R.quick ? A.t("30 min or less Monday to Friday") : ""].filter(Boolean).join(" · ");
  const looks = on.some(r=>r.c.diet==="veg" && !r.c.sure);
  return wrap(`${rows.length ? `<div class="flsum" role="status"><b>${A.esc(facts)}</b>${by ? `<small>${A.esc(by)}</small>` : ""}</div>` : ""}
    ${ns.map(x=>`<p class="flmsg" role="status">${A.esc(x)}</p>`).join("")}
    ${rows.map(r=>rowHTML(r, R)).join("")}
    ${looks ? `<p class="hint flnote">${A.t("Your own recipes “look vegetarian” when no ingredient name is a meat or fish. Check when it matters.")}</p>` : ""}
    ${on.length ? `<button class="newlist" id="flGo">${on.length===1 ? A.t("Plan this one") : A.tf("Plan these {n}", { n:on.length })}</button>` : ""}
    <button class="optaction" id="flRulesBtn" aria-expanded="${F.rulesOpen}">${F.rulesOpen ? A.t("Hide the rules") : A.t("Change the rules")}</button>
    ${F.rulesOpen ? rulesHTML(R, A.planWeekKeys(F.off)) : ""}`); }
/* accepting: every shown dinner in one write, so Undo takes the whole week back. The days are checked again first. */
function accept(){ const W = weekNow(rulesNow()), picks = [];
  for(const r of rowsNow(W)){ if(!r.c || r.out) continue;
    if(r.c.rid){ if(A.recipeById(r.c.rid)) picks.push({ day:r.day, rid:r.c.rid }); }
    else { const L = A.libById(r.c.lib), mine = L && A.libMine(L); if(L) picks.push(mine ? { day:r.day, rid:mine.id } : { day:r.day, recipe:A.libCopy(L) }); } }
  if(!picks.length){ draw(); return; }
  const prev = A.snapState(); A.planFillDays(picks); F = null; A.playPlan(true);
  A.showUndo(prev, picks.length===1 ? A.t("1 dinner planned") : A.tf("{n} dinners planned", { n:picks.length })); }
function setRule(patch){ saveRules(Object.assign(rulesNow(), patch)); refill(true); draw(); }
function wireFill(){ const q = s => A.app.querySelector(s), all = (s, fn) => A.app.querySelectorAll(s).forEach(b=>b.onclick=()=>fn(b));
  const b = q("#pwFill"); if(b) b.onclick = fillOpen;
  if(!F) return;
  const bg = q("#flBg"); if(bg) bg.onclick = e=>{ if(e.target===bg){ F = null; A.render(); } };
  const go = q("#flGo"); if(go) go.onclick = accept;
  const rb = q("#flRulesBtn"); if(rb) rb.onclick = ()=>{ F.rulesOpen = !F.rulesOpen; draw();
    const r = q("#flRules"); if(r) r.scrollIntoView({ block:"end", behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };   // it opens under the button, often below the fold
  all("[data-flswap]", x=>{ swapDay(x.dataset.flswap); draw(); });
  all("[data-flout]", x=>{ F.out.add(x.dataset.flout); F.msg = ""; draw(); });
  all("[data-flback]", x=>{ const d = x.dataset.flback; F.out.delete(d);   // another day may have taken its dinner meanwhile
    if(F.got[d] && Object.keys(F.got).some(o=>o!==d && F.got[o] && F.got[o].key===F.got[d].key)) swapDay(d); draw(); });
  all("[data-flpeek]", x=>{ F.peek = F.peek===x.dataset.flpeek ? "" : x.dataset.flpeek; draw(); });
  /* the time of a saved recipe, asked once: the answer stays with the recipe. "No" on a weeknight brings another dinner. */
  all("[data-flq]", x=>{ const [a, day] = x.dataset.flq.split("|"), c = F.got[day]; if(!c || !c.rid) return;
    A.planSetQuick(c.rid, a); c.quick = a==="y"; F.msg = ""; if(a==="n") refill(true); draw(); });
  all("[data-flveg]", x=>setRule({ veg:Math.max(0, Math.min(7, rulesNow().veg + (+x.dataset.flveg))) }));
  all("[data-flquick]", x=>setRule({ quick:x.dataset.flquick==="1" }));
  all("[data-flnorep]", x=>setRule({ norep:x.dataset.flnorep==="1" }));
  all("[data-flsrc]", x=>setRule({ src:x.dataset.flsrc }));
  all("[data-flwd]", x=>{ const i = +x.dataset.flwd, d = rulesNow().days, n = d.includes(i) ? d.filter(y=>y!==i) : d.concat([i]); if(n.length) setRule({ days:n }); }); }

export function boot(app){ A = app;
}

export { fillFree, fillOpen, fillButtonHTML, fillClose, fillIsOpen, fillSheet, wireFill };
