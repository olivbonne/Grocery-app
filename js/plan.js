/* Market List — Plan & recipes (v3.27): the recipe, week and pick sheets, importing a recipe, and the plan's data helpers. Moved from js/app.js (its lines 29–753) by .claude/tools/lookmove.js, statement for
   statement, in the same order. What it needs from the app comes through A — one object (PLAN_APP) the app hands to
   boot(A) at the very point of start-up where this code used to run. Its getters reach the app's own bindings (A.render,
   A.state, A.t…), so values are read when used. Names the app assigns have a setter here (set_<name>), because an
   imported binding cannot be assigned. */
let A = null;   // the app's side: set by boot() before anything here runs
/* ==== gathered by .claude/tools/gather.js: 63 functions (moved here unchanged; declarations are hoisted) ==== */
/* v2.01: meal slots on a day — default ON. ml_mealslots is in APP_EXCLUDE_BOOT and APP_EXCLUDE. */
function mealSlotsOn(){ try{ return localStorage.getItem("ml_mealslots")!=="0"; }catch(e){ return true; } }
/* v2.05: "Your recipes" folded or open, and sorted A–Z or by course — per device. Both keys are in
   APP_EXCLUDE_BOOT and APP_EXCLUDE (preferences, not a look). */
function recOpen(){ try{ return localStorage.getItem("ml_recopen")!=="0"; }catch(e){ return true; } }
function setRecOpen(on){ try{ localStorage.setItem("ml_recopen", on?"1":"0"); }catch(e){} }
function recSort(){ try{ return localStorage.getItem("ml_recsort")==="course" ? "course" : "az"; }catch(e){ return "az"; } }
function setRecSort(v){ try{ localStorage.setItem("ml_recsort", v==="course"?"course":"az"); }catch(e){} }
function setMealSlots(on){ try{ localStorage.setItem("ml_mealslots", on?"1":"0"); }catch(e){} A.render(); }
function playPlan(add){ if(!A.soundOn) return;
  try { A.__ac = A.__ac || new (window.AudioContext||window.webkitAudioContext)(); if(A.__ac.state==="suspended") A.__ac.resume();
    const o=A.__ac.createOscillator(), g=A.__ac.createGain(), t=A.__ac.currentTime; o.type="triangle";
    if(add){ o.frequency.setValueAtTime(587,t); o.frequency.exponentialRampToValueAtTime(988,t+0.11); }   // adding: rising
    else { o.frequency.setValueAtTime(523,t); o.frequency.exponentialRampToValueAtTime(294,t+0.13); }      // buy again: falling
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.16,t+0.006);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.16);
    o.connect(g); g.connect(A.__ac.destination); o.start(); o.stop(t+0.17);
  } catch(e){} }
function pinAddSheet(){
  if(A._addClosing) return;   // v1.54 item 3: the sheet is on its way out; leave its geometry alone
  const as=document.getElementById("addSheet"); if(!as){ A._pinLast=""; return; }
  const bg=document.getElementById("addBg");
  const vv=(typeof window!=="undefined") ? window.visualViewport : null;
  if(!vv){ as.classList.remove("vvpin"); return; }             // no support → CSS fallback above
  /* v1.46: position:fixed on <body> stops the layout scroll, but iOS still scrolls the VISUAL
     viewport to reveal the focused input — that is the background visibly sliding up behind the
     scrim. Snap it back; the sheet is already sized to sit above the keyboard, so nothing is hidden.
     Only fires while offsetTop is non-zero, so it settles in one pass rather than looping. */
  /* v1.50: scrollTo does not update visualViewport.offsetTop synchronously, so everything measured
     below it in the same call was a frame stale — that stale value went onto the scrim's `top` and
     left an undimmed band of bare paper above it. That band IS the reported white flash. Snap back,
     then invalidate the cache and re-pin on the next frame with values that are actually current. */
  if(A.addOpen && vv.offsetTop > 0){ window.scrollTo(0,0); A._pinLast=""; requestAnimationFrame(()=>{ if(A.addOpen) pinAddSheet(); }); }
  /* v1.50: `_botFloor` is the predicted keyboard strip, held from the moment we focus until a real
     keyboard is measured. Without it the first pins report bot=0 and the sheet deploys to the wrong
     resting place, then jumps when the keyboard lands. */
  const botRaw= Math.max(0, Math.round(window.innerHeight - (vv.offsetTop + vv.height)));
  const kbUp  = (window.innerHeight - vv.height) > 120;          // keyboard actually occupying space
  /* v1.50: learn this device's keyboard height so the NEXT open can reserve exactly the right strip.
     The floor is dropped BEFORE `bot` is computed — clearing it afterwards left this very call still
     using the prediction, and since nothing else fires a viewport event the estimate stuck for good. */
  if(kbUp && botRaw>180 && botRaw<520){ try{ localStorage.setItem("ml_kbh", String(botRaw)); }catch(e){} A._botFloor=0; }
  const bot   = Math.max(botRaw, A._botFloor);
  const gap   = Math.max(20, Math.round(vv.height*0.06));        // sliver of page left visible at the top
  const maxH  = Math.max(180, Math.round(vv.height - gap));
  /* v1.63 item 1: no minimum. v1.47 floored the sheet at 470px so that picking an item would not make
     it grow — the cost was a sheet that is mostly empty paper whenever the content is short, which
     covers the list you are adding to. The sheet is sized by its content now and `#addSheetBody`
     already scrolls once that content passes `maxH`, so expanding Category inside the panel scrolls
     rather than inflating the box. The jump v1.47 was avoiding is the honest consequence of a
     content-sized sheet. */
  const minH = 0;
  /* v1.40 item 1: the visualViewport resize/scroll handlers fire in bursts while scrolling. Re-writing
     identical geometry forces a layout every time, and that churn is what read as jerky scrolling
     and the sheet sliding about. Write only when something actually changed. */
  const key=bot+"|"+maxH+"|"+minH+"|"+kbUp+"|"+Math.round(vv.offsetTop)+"|"+Math.round(vv.height);
  if(key===A._pinLast) return;
  A._pinLast=key;
  const instant=A._pinInstant; A._pinInstant=false;
  const prevTrans=as.style.transition;
  if(instant) as.style.transition="none";
  as.classList.add("vvpin");
  /* v1.46: anchor the sheet's BOTTOM to the visual viewport's bottom and let it grow upward to fit
     its content, instead of forcing a near-full-screen height. The fixed height is what produced the
     large empty grey area above the search bar, and the "full height focus area" whenever the
     keyboard went away (blur) while the sheet stayed open. */
  /* v1.49: the box is CONTENT-sized again and sits directly above the keyboard. v1.47 stretched it to
     the screen bottom and padded it back up, which inflated it to nearly the full screen height — a
     paper rectangle that the deploy animation then swept across the display. The strip below is
     covered by #addUnder instead, which does not move. */
  as.style.top       = "auto";
  as.style.bottom    = bot + "px";
  as.style.height    = "auto";
  as.style.maxHeight = maxH + "px";
  as.style.minHeight = "";
  as.style.maxWidth  = "480px";
  const und=document.getElementById("addUnder");
  if(und){ und.style.height = bot + "px"; und.style.display = bot>0 ? "block" : "none"; }
  as.style.setProperty("--parkoff", bot + "px");   // v1.52: how far below the screen edge "parked" has to reach
  /* the content still has to sit above the keyboard — `bot` is exactly the keyboard+accessory height,
     so pad by it instead of moving the box up. With the keyboard down `bot` is 0 and the empty string
     hands the padding back to the CSS `calc(10px + env(safe-area-inset-bottom))`. This inline write is
     the authoritative one — `.addsheet.kbup` (driven by kbActive, which focusout clears) could go
     stale and is left in place only because applyKb still toggles it. */
  as.style.paddingBottom = bot > 0 ? "12px" : "";   // v1.49: the keyboard strip is #addUnder's job now; v2.37 (item 5): 12px of the sheet above the keyboard's bar
  /* v1.50: the scrim is no longer positioned from vv.offsetTop at all. It is a plain fixed layer that
     OVERDRAWS the viewport by 500px in each direction (see `.sheet-bg#addBg` in the CSS), so however
     far iOS scrolls the visual viewport there is never an uncovered strip of bare paper on screen.
     Writing an exact top was the thing that could be — and was — wrong by a stale frame. */
  if(bg){ bg.style.top=""; bg.style.height=""; }
  if(instant){ void as.offsetHeight; as.style.transition = prevTrans; }   // reflow before the transition comes back
}
function planFilledPill(i, cat){ const checked=i.checked; const full=A.fillMode()==="full"&&!checked;
  const edge=checked?'var(--done-edge)':cat.color; const qcol = checked ? 'var(--muted2)' : A.metaCol(cat.color, true, full); const qtxt = (checked||full) ? qcol : A.readableOn(qcol, A.tileGroundHex(true));
  /* v1.61 item 2: this tile was missed by v1.60 — it is drawn by its own function and still wrote
     the Full colours inline, so the six pickers had no effect here either. */
  const style=full?A.fullStyle(cat.color,true):(A.fillMode()==="empty"?`border-left:1.5px solid var(--line)`:`border-left:4px solid ${A.catEdge(edge, true)}`);
  const em=A.itemIcon(i.name,i.cat);
  return `<button class="pill plan-in ${checked?'done':''}" data-plan-rm="${i.id}" style="${style}">${em?`<span class="pemoji" aria-hidden="true" style="color:${qcol}">${em}</span>`:""}${(i.qty||1)>1?`<span class="qty" style="color:${qtxt}">${i.qty}×</span>`:""}${i.weight?`<span class="qty" style="color:${qtxt}">${A.esc(A.showAmt(i.weight))} </span>`:""}${A.esc(A.cap(i.name))}${checked?' <span style="color:var(--muted2)">✓</span>':''}<span class="qmore ${A.quickEdit===i.id?'open':''}" data-qmore="${i.id}" aria-label="Quick edit"${full?' style="color:rgba(255,255,255,.92)"':''}>▾</span></button>`; }
/* A18/v1.08 — the quantity + weight editor for the selected plan item, shown as a banner
   fixed above the bottom nav (rather than inline in the list). */
function planQBannerHTML(){
  if(A.quickEdit==null) return "";
  const it=A.state.items.find(i=>i.id===A.quickEdit); if(!it) return "";
  const cat=A.CAT(it.cat); const cur=it.weight||"";
  const W=["","100g","200g","300g","400g","500g","600g","700g","800g","900g","1kg","2kg","3kg","4kg","5kg","10kg"];
  return `<div class="qbanner" id="qbanner" style="border-top:3px solid ${cat.color}">
    <div class="qbanner-top"><span class="qbanner-name">${(it.qty||1)>1?it.qty+'× ':''}${cur?A.esc(cur)+' ':''}${A.esc(A.cap(it.name))}</span><span style="display:flex;gap:8px;flex:none"><button class="qbanner-rm" id="qbannerRemove">${A.t("Remove")}</button><button class="qbanner-close" id="qbannerClose">${A.t("Done")}</button></span></div>
    <div class="qbanner-row">
      <div class="qstep2"><button data-qm-minus="${it.id}" aria-label="${A.t("Less")}">−</button><span>${it.qty||1}</span><button data-qm-plus="${it.id}" aria-label="${A.t("More")}">+</button></div>
      <div class="wrowq">${W.map(w=>`<button class="wchipq ${cur===w?'on':''}" data-qm-weight="${it.id}|${w}">${w?(w==="500g"||w==="1kg"?'★'+w:w):A.t('Unit')}</button>`).join("")}</div>
      <button class="qm-edit" data-qm-edit="${it.id}" aria-label="${A.t("Full edit")}">⋯</button>
    </div>
  </div>`;
}
function planOutlineChip(e, cat){ return `<button class="pill plan-out ba-restore" data-restore="${A.esc(e.name)}|${e.cat}" data-reg-note="${A.esc(e.note||"")}" style="background:transparent;border:1.5px dashed ${cat.color}">${(e.qty||1)>1?`<span class="qty" style="color:${cat.color}">${e.qty}×</span>`:""}${e.weight?`<span class="qty" style="color:${cat.color}">${A.esc(e.weight)} </span>`:""}${A.esc(A.cap(e.name))}<span class="qmore" style="visibility:hidden" aria-hidden="true">▾</span></button>`; }
/* ── v1.82 the Plan tab ─────────────────────────────────────────────────────────────
   A week of days, each holding what you mean to eat. It is per-list and it syncs, because
   a meal plan is a household thing in exactly the way the list is — one additive field on
   the state, read defensively so an older document is simply an empty plan.
   DAY_MS is already declared up in the restock-cadence code — one per file. */
/* v1.97: `saved` is carried explicitly. This function rebuilds state.plan from a fixed shape rather
   than merging, so a field it does not name is destroyed by the next write — saved plans would have
   disappeared the first time a meal was added. Any future field has to be added here too. */
function planData(){ const p = (A.state.plan && typeof A.state.plan==="object") ? A.state.plan : null;
  return { days:(p && p.days) || {}, recipes:(p && p.recipes) || [],
           saved:(p && Array.isArray(p.saved)) ? p.saved : [] }; }
function writePlan(next){ A.state.plan = { days:next.days||{}, recipes:next.recipes||[],
  saved:Array.isArray(next.saved)?next.saved:[] }; A.save(); }
function weekStart(off){ const d=new Date(); d.setHours(0,0,0,0);
  d.setDate(d.getDate() - ((d.getDay()+6)%7) + off*7);   // weeks run Monday to Sunday
  return d; }
function weekLabel(off){
  if(off===0) return A.t("This week"); if(off===1) return A.t("Next week"); if(off===-1) return A.t("Last week");
  const s=weekStart(off), e=new Date(s.getTime()+6*A.DAY_MS);
  const f=x=>x.toLocaleDateString(A.dateLoc(),{day:"numeric",month:"short"});
  return f(s)+" – "+f(e); }
function planEntries(k){ return planData().days[k] || []; }
function planAddEntry(k, entry){ const P=planData();
  P.days = Object.assign({}, P.days); P.days[k] = (P.days[k]||[]).concat([entry]); writePlan(P); }
function planRemoveEntry(k, id){ const P=planData();
  P.days = Object.assign({}, P.days);
  P.days[k] = (P.days[k]||[]).filter(e=>e.id!==id);
  if(!P.days[k].length) delete P.days[k];
  writePlan(P); }
function planSaveRecipe(r){ const P=planData();
  P.recipes = P.recipes.filter(x=>x.id!==r.id).concat([r]); writePlan(P); }
/* v1.89: a recipe can be thrown away. Days that had it keep their entry — the chip falls back to the
   name stored on the entry, so a deleted recipe leaves the plan readable instead of blank. */
function planDeleteRecipe(id){
  const P=planData();
  P.recipes = P.recipes.filter(r=>r.id!==id);
  writePlan(P);
}
function recipeById(id){ return planData().recipes.find(r=>r.id===id) || null; }
function planEntryId(){ return "pe" + Date.now().toString(36) + (A._peSeq++).toString(36); }
/* v1.97: a saved week is stored BY WEEKDAY (0 = Monday … 6 = Sunday) so it can be applied to any
   other week. Entries keep only what a plan needs and never the old id — applying mints fresh ones. */
function planWeekKeys(off){ const s=weekStart(off); const out=[];
  for(let i=0;i<7;i++) out.push(A.dayKey(new Date(s.getTime()+i*A.DAY_MS)));
  return out; }
function planWeekCount(off){ const P=planData();
  return planWeekKeys(off).reduce((n,k)=>n+((P.days[k]||[]).length),0); }
function planSavedStrip(e){ return { kind:e.kind||"food", name:e.name||"", emoji:e.emoji||"",
  cat:e.cat||"", rid:e.rid||"", slot:e.slot||"", serves:+e.serves||0 }; }   // v2.01: slot/serves survive a saved week
function planSaveWeek(off, name){
  const P=planData(), ks=planWeekKeys(off), days={};
  ks.forEach((k,i)=>{ const es=(P.days[k]||[]).map(planSavedStrip); if(es.length) days[String(i)]=es; });
  const pl={ id:"pl"+Date.now().toString(36), name:String(name||"").trim().slice(0,40), days };
  P.saved = P.saved.concat([pl]).slice(-20);
  writePlan(P);
}
function planDeleteSaved(id){ const P=planData(); P.saved=P.saved.filter(x=>x.id!==id); writePlan(P); }
function planClearWeek(off){ const P=planData(); P.days=Object.assign({},P.days);
  planWeekKeys(off).forEach(k=>{ delete P.days[k]; }); writePlan(P); }
/* Applying REPLACES the week rather than merging — merging silently doubles a plan applied twice. */
function planApplySaved(id, off){
  const P=planData(), pl=P.saved.find(x=>x.id===id); if(!pl) return;
  P.days=Object.assign({},P.days);
  const ks=planWeekKeys(off);
  ks.forEach((k,i)=>{ const es=(pl.days&&pl.days[String(i)])||[];
    if(es.length) P.days[k]=es.map(e=>Object.assign({id:planEntryId()}, planSavedStrip(e)));
    else delete P.days[k]; });
  writePlan(P);
}
function slotPicker(attr, cur){
  return `<div class="slotseg" role="group" aria-label="${A.t("Meal")}">${A.MEAL_SLOTS.map(([k,l])=>`<button data-${attr}="${k}" class="${cur===k?'on':''}" aria-pressed="${cur===k?'true':'false'}">${A.t(l)}</button>`).join("")}</div>`;
}
/* v2.05: a course for recipes saved before there were courses, and the starting choice for a new one —
   read from the name, first match wins, "main" when nothing matches. Only a starting point: the form
   shows it selected and one tap changes it. */
function guessCourse(name){ const n=String(name||"").toLowerCase();
  if(/(^|[^\w-])(drinks?|smoothie|juice|cocktail|mocktail|spritz|lemonade|tea|coffee|latte|milkshake|shake|punch|sangria|margarita|mojito|soda)(?=$|[^\w-])/.test(n)) return "drinks";   // a whole word: "Tea-smoked duck" is not a drink
  if(/(cake|cheesecake|dessert|pudding|ice cream|tart\b|brownie|cookie|biscuit|mousse|crumble|pavlova|tiramisu|custard|sorbet|panna cotta|donut|doughnut|muffin|crepe|pancake)/.test(n)) return "dessert";
  if(/\b(salad|soup|starter|entree|entrée|dip|bruschetta|spring rolls?|dumplings?|gyoza|satay|tapas|antipasto|canap)/.test(n)) return "entree";
  return "main"; }
function recipeCourse(r){ return (r && A.COURSES.some(c=>c[0]===r.course)) ? r.course : guessCourse(r && r.name); }
function coursePicker(attr, cur){
  return `<div class="slotseg" role="group" aria-label="${A.t("Course")}">${A.COURSES.map(([k,l])=>`<button data-${attr}="${k}" class="${cur===k?'on':''}" aria-pressed="${cur===k?'true':'false'}">${A.t(l)}</button>`).join("")}</div>`;
}
/* v2.07: the recipe sheet lists ingredients as written ("recipe") or grouped by category ("cat"). A
   preference, not a look, so ml_ingsort is in BOTH APP_EXCLUDE_BOOT and APP_EXCLUDE. */
function ingSort(){ try{ return localStorage.getItem("ml_ingsort")==="cat" ? "cat" : "recipe"; }catch(e){ return "recipe"; } }
function setIngSort(v){ try{ localStorage.setItem("ml_ingsort", v==="cat"?"cat":"recipe"); }catch(e){} }
/* v2.07: an ingredient's category for display — its own, else what the app already knows about the
   name, else Others. The same fallback the review sheet uses when it sends a recipe to the list. */
function ingCatId(x){ const allowed=A.catList().map(c=>c.id), n=planIngNorm(x);
  if(allowed.includes(n.cat)) return n.cat;
  const k=A.knownEntry(n.name); return (k && allowed.includes(k.cat)) ? k.cat : "others"; }
function planUpdateEntry(k, id, patch){ const P=planData(); P.days=Object.assign({},P.days);
  P.days[k]=(P.days[k]||[]).map(x=>x.id===id?Object.assign({},x,patch):x); writePlan(P); }
function planIngNorm(x){
  if(typeof x==="string") return {name:x, cat:"", qty:1, weight:""};
  const q = Math.max(1, Math.min(99, parseInt((x&&x.qty)||1, 10)||1));
  return { name:(x&&x.name)||"", cat:(x&&x.cat)||"",
           qty:q, weight:String((x&&x.weight)||"").trim().slice(0,24) };
}
function planIngName(x){ return planIngNorm(x).name; }
function planIngCat(x){ const c=planIngNorm(x).cat; return c || null; }
function planIngAmt(x){ const n=planIngNorm(x); return n.weight || (n.qty>1 ? n.qty+"\u00d7" : ""); }
/* v1.94: "2 lb beef" is how a person writes an ingredient, so read the amount off the front of it
   rather than making them type the name and then hunt for a picker. A leading count with no unit is
   a count ("3 onions"); a leading number WITH a unit is a weight ("2 lb beef"). Anything it cannot
   read stays in the name, which is the safe direction — a wrong name is visible, a wrong amount is
   not. */
function planIngFromText(t){
  const s=String(t||"").trim(); if(!s) return null;
  const m=s.match(/^(\d+(?:[.,]\d+)?(?:\s+\d+\/\d+)?|\d+\/\d+)\s*([a-zA-Z]{1,12}\.?)?\s+(.+)$/);
  if(m){
    const num=m[1], unit=(m[2]||"").replace(/\.$/,""), rest=m[3].trim();
    if(unit && A.UNIT_TABLE[unit.toLowerCase()]) return { name:rest, cat:"", qty:1, weight:(num+" "+unit).trim() };
    if(!unit){ const n=parseInt(num,10);
      if(n>=1 && n<=99 && String(n)===num) return { name:rest, cat:"", qty:n, weight:"" }; }
  }
  return { name:s, cat:"", qty:1, weight:"" };
}
function planMenuSheet(){
  const d = new Date(A.planMenu+"T00:00:00");
  return `<div class="sheet-bg" id="pmBg"><div class="sheet" id="pmSheet">
    <div class="disp" style="font-weight:800;font-size:17px;margin-bottom:12px">${A.esc(d.toLocaleDateString(A.dateLoc(),{weekday:"long",day:"numeric",month:"long"}))}</div>
    <button class="optaction" id="pmRecipe">${A.t("Add recipe")}</button>
    <button class="optaction" id="pmFood">${A.t("Add food")}</button>
  </div></div>`;
}
/* v1.97: save this week as a reusable plan, clear it, or apply one already saved. The heading names
   the week being acted on — the sheet can be opened on any week, so "Clear this week" must never be
   ambiguous about which. */
function planWeekSheet(){
  const P=planData(), lbl=weekLabel(A.planWeek), n=planWeekCount(A.planWeek);
  const saved=P.saved||[];
  return `<div class="sheet-bg" id="pwBg"><div class="sheet" id="pwSheet">
    <div class="disp" style="font-weight:800;font-size:17px;margin-bottom:4px">${A.esc(lbl)}</div>
    <p class="hint" style="text-align:left;margin:0 0 12px">${n?(n===1?A.t("1 meal planned."):A.tf("{n} meals planned.", { n })):A.t("Nothing planned yet — nothing to save.")}</p>
    <button class="optaction" id="pwSave"${n?"":" disabled"}>${A.SAVE_SVG(16)} ${A.t("Save this week")}</button>
    <button class="optaction" id="pwClear"${n?"":" disabled"} style="border-color:#C24A33;color:#C24A33">${A.BROOM_SVG(16)} ${A.t("Clear this week")}</button>
    <button class="optaction" id="pwEdit">${A.PAGE_EDIT_SVG(16)} ${A.t("Edit this page")}</button>${/* v2.95 */""}
    ${saved.length?`<p class="palabel" style="margin-top:14px">${A.t("Saved plans")}</p>
      <div class="pills">${saved.map(pl=>`<span class="precwrap"><button class="sugchip" data-pwapply="${A.esc(pl.id)}">${pl.name?A.esc(pl.name):A.t("Plan")}</button><button class="precdel" data-pwdel="${A.esc(pl.id)}" aria-label="${A.tf("Delete {x}", { x:pl.name?A.esc(pl.name):A.t("Plan") })}">×</button></span>`).join("")}</div>`:""}
  </div></div>`;
}
/* v1.84: what you type is matched against the app's own items — the same addMatches() the add sheet
   and the category suggestions use, so a plan entry is a real item with a category and an icon rather
   than loose text. Nothing is shown until you type, which is the rule the add sheet already follows. */
function planDynHTML(){
  if(!A.planAdd) return "";
  const isR = A.planAdd.kind==="recipe";
  const q = String(isR ? (A.planAdd.q||"") : (A.planAdd.name||"")).trim().toLowerCase();
  const ms = q ? A.addMatches(q).slice(0,12) : [];
  const sug = ms.length ? `<div class="catsug">${ms.map(m=>{ const c=A.CAT(m.cat)||{color:"var(--line)"};
      const em=A.itemIcon(m.name,m.cat);
      return `<button class="catsugchip" data-psug="${A.esc(m.name)}|${A.esc(m.cat)}" style="border-color:${c.color}">${em?`<span class="pcem" aria-hidden="true" style="color:${c.color}">${em}</span> `:""}${A.esc(A.cap(m.name))}</button>`;
    }).join("")}</div>` : "";
  const chips = (isR && A.planAdd.ing.length)
    ? `<div class="pdchips" style="margin-top:10px">${A.planAdd.ing.map((x,i)=>{ const n=planIngNorm(x);
        const em=A.itemIcon(n.name,n.cat); const amt=A.showAmt(planIngAmt(x));
        return `<button class="pchip" data-pingrm="${i}">${em?`<span class="pcem" aria-hidden="true">${em}</span>`:""}${amt?`<span class="pcamt">${A.esc(amt)}</span>`:""}<span class="pcname">${A.esc(A.cap(n.name))}</span><span class="pcx" aria-hidden="true">×</span></button>`;
      }).join("")}</div>` : "";
  return sug + chips;
}
function refreshPlanDyn(){ const d=document.querySelector("#paDyn"); if(!d || !A.planAdd) return;
  d.innerHTML = planDynHTML(); wirePlanDyn(); }
/* Wired separately because #paDyn is rebuilt on its own as you type — a full render would take the
   focused field with it (v1.45). */
function wirePlanDyn(){
  document.querySelectorAll("[data-psug]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault();
    b.onclick=()=>{ if(!A.planAdd) return;
      const p=b.dataset.psug.split("|"); const cat=p.pop(); const nm=p.join("|");
      if(A.planAdd.kind==="recipe"){
        A.planAdd.ing.push({name:nm, cat}); A.planAdd.q="";
        const ii=document.querySelector("#paIngIn"); if(ii){ ii.value=""; ii.focus(); }
        refreshPlanDyn();
      } else {
        A.planAdd.name=nm; A.planAdd.cat=cat; A.planAdd.emoji=A.itemEmoji(nm,cat)||"";
        planCommitAdd();
      } }; });
  document.querySelectorAll("[data-pingrm]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault();
    b.onclick=()=>{ if(!A.planAdd) return;
      A.planAdd.ing.splice(parseInt(b.dataset.pingrm,10),1); refreshPlanDyn(); }; });
}
/* v1.86: a photo from a phone is several megabytes and the request body is capped well below that, so
   the picture is scaled down and re-encoded here before it is ever sent. It also makes the round trip
   quick enough to wait for. */
function planShrinkImage(file, maxPx, quality){
  return new Promise((resolve, reject)=>{
    const fr=new FileReader();
    fr.onerror=()=>reject(new Error("read"));
    fr.onload=()=>{
      const img=new Image();
      img.onerror=()=>reject(new Error("decode"));
      img.onload=()=>{ try{
        const s=Math.min(1, maxPx/Math.max(img.width, img.height));
        const w=Math.max(1, Math.round(img.width*s)), h=Math.max(1, Math.round(img.height*s));
        const cv=document.createElement("canvas"); cv.width=w; cv.height=h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL("image/jpeg", quality));
      }catch(e){ reject(e); } };
      img.src=fr.result;
    };
    fr.readAsDataURL(file);
  });
}
/* Every failure the server can name gets a sentence that says what to do about it. A generic
   "couldn't read that" sends someone hunting in the wrong place — the whole reason the endpoint
   returns a code alongside its message. */
function planImpMessage(code){
  switch(code){
    case "signin":         return A.t("This phone isn't signed in yet. Check your connection and try again.");
    case "appcheck":       return A.t("The app couldn't prove it's the real app. Close it completely and open it again.");
    case "not_configured": return A.t("Recipe reading isn't set up yet — add a GEMINI_API_KEY (or GROQ_API_KEY) in Vercel (see docs/ai-setup.md). You can still type ingredients.");
    case "model":          return A.t("The recipe model is no longer available — set GEMINI_MODEL (or GROQ_MODEL) in Vercel (see docs/ai-setup.md).");
    /* v1.93: a queue and a spent allowance are not "couldn't read that" — one asks you to wait a
       moment, the other until tomorrow, and neither is the input's fault. */
    case "busy":            return A.t("The model is busy right now — give it a moment and try again.");
    case "quota":           return A.t("Today's free quota for this model is used up. It resets tomorrow, or set GEMINI_MODEL in Vercel to a model with more headroom (see docs/ai-setup.md).");
    case "vision_model":   return A.t("Reading photos needs a vision model set up (GROQ_VISION_MODEL — see docs/ai-setup.md). A link or pasted text works now.");
    case "bad_url": case "blocked_url": return A.t("That link can't be opened. Paste the recipe's web address.");
    case "not_a_page":     return A.t("That link isn't a web page.");
    case "no_caption":     return A.t("That TikTok's description doesn't list the ingredients — many put the recipe only in the video. Try pasting the ingredients as text.");
    case "fetch_failed":   return A.t("Couldn't read that page — some sites block it. Try pasting the recipe text instead.");
    case "bad_image": case "too_large": return A.t("That photo didn't work — try a closer, clearer shot.");
    case "too_long":       return A.t("That's a lot of text — paste just the recipe.");
    default:               return A.t("Couldn't read that — try pasting the recipe text instead.");
  }
}
/* v1.89: finding a recipe without leaving the app. The server answers from a real web search when one
   is configured and from the recipe reader's own knowledge when it is not — and says which, because a
   suggestion and a search result are not the same thing and the app should not pretend otherwise. */
async function planSearch(){
  if(!A.planAdd || A.planAdd.impBusy) return;
  const el=document.querySelector("#paImpVal");
  const q=((el && el.value) || A.planAdd.sq || "").trim();
  if(!q){ A.planAdd.impErr="Type what you want to cook."; A.render(); return; }
  A.planAdd.sq=q; A.planAdd.impBusy=true; A.planAdd.impErr=""; A.planAdd.sres=null; A.render();
  let res=null, data=null;
  try{ res=await A.apiFetch("/api/recipe-search",{ method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({q, scope:(A.planAdd.sscope||"web")}) }); }   // v2.05: the TikTok scope still exists server-side, unused by the app — every result links to TikTok anyway
  catch(e){ res=null; }
  if(!A.planAdd) return;
  A.planAdd.impBusy=false;
  if(!res){ A.planAdd.impErr="Couldn't reach the search. Check your connection."; A.render(); return; }
  try{ data=await res.json(); }catch(e){ data=null; }
  if(!res.ok){ A.planAdd.impErr=planSearchMessage(data && data.code); A.render(); return; }
  const raw=(data && Array.isArray(data.results)) ? data.results : [];
  A.planAdd.ssrc = (data && data.source==="web") ? "web" : "model";
  A.planAdd.sres = raw.map(r=>({ title:String((r&&r.title)||"").trim(),
                               url:String((r&&r.url)||"").trim(),
                               site:String((r&&r.site)||"").trim(),
                               note:String((r&&r.note)||"").trim() })).filter(r=>r.title);
  A.render();
}
function planSearchMessage(code){
  switch(code){
    case "no_results":      return A.t("Nothing found for that — try a different name.");
    case "search_key":      return A.t("Web search refused its key (TAVILY_API_KEY / SERPER_API_KEY / SEARCH_API_KEY — see docs/ai-setup.md).");
    /* v1.98: still reachable, but only when nothing at all is set up — no search key and no model,
       so there is nothing to list. (v1.96 used this to refuse TikTok outright; it no longer does.) */
    case "no_video_search": return A.t("Nothing is set up to search with yet — add a search key or a model key in Vercel (docs/ai-setup.md lists them). You can still paste a TikTok link.");
    case "signin":          return A.t("This phone isn't signed in yet. Check your connection and try again.");
    case "appcheck":        return A.t("The app couldn't prove it's the real app. Close it completely and open it again.");
    case "not_configured":  return A.t("Recipe reading isn't set up yet — add a GEMINI_API_KEY (or GROQ_API_KEY) in Vercel (see docs/ai-setup.md).");
    case "model":           return A.t("The recipe model is no longer available — set GEMINI_MODEL (or GROQ_MODEL) in Vercel (see docs/ai-setup.md).");
    /* v1.93: same two, said the same way, on the search path. */
    case "busy":            return A.t("The model is busy right now — give it a moment and try again.");
    case "quota":           return A.t("Today's free quota for this model is used up. It resets tomorrow, or set GEMINI_MODEL in Vercel to a model with more headroom (see docs/ai-setup.md).");
    case "too_long":        return A.t("That's a long one — try just the dish name.");
    default:                return A.t("Couldn't search just now — you can still paste a link or the text.");
  }
}
/* v1.86: link, photo and pasted text all come back as the same thing — a title and a list of
   ingredients — so they all land in the same place: the form, filled in, for you to check before
   anything is added. Nothing is written to a day or to the list here. */
async function planImport(payload){
  if(!A.planAdd) return;
  A.planAdd.impBusy=true; A.planAdd.impErr=""; A.render();
  let res=null, data=null;
  try{
    res=await A.apiFetch("/api/recipe", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(payload) });
  }catch(e){ res=null; }
  if(!A.planAdd) return;
  if(!res){ A.planAdd.impBusy=false; A.planAdd.impErr="Couldn't reach the reader. Check your connection — you can still type ingredients."; A.render(); return; }
  try{ data=await res.json(); }catch(e){ data=null; }
  if(!res.ok){
    A.planAdd.impBusy=false;
    A.planAdd.impErr=planImpMessage(data && data.code);
    A.render(); return;
  }
  const allowed=A.catList().map(c=>c.id);
  const items=(data && Array.isArray(data.items)) ? data.items : [];
  const ing=items.map(it=>({ name:String((it&&it.name)||"").trim(),
                             cat:(it && allowed.includes(String(it.category))) ? String(it.category) : "",
                             qty:Math.max(1, Math.min(99, parseInt((it&&it.qty)||1,10)||1)),
                             weight:String((it&&it.weight)||"").trim().slice(0,24) }))
                 .filter(x=>x.name);
  A.planAdd.impBusy=false;
  if(!ing.length){ A.planAdd.impErr="No ingredients found in that."; A.render(); return; }
  A.planAdd.ing = A.planAdd.ing.concat(ing);
  if(!(A.planAdd.name||"").trim() && data && data.title) A.planAdd.name=String(data.title).slice(0,80);
  if(!A.planAdd.edit) A.planAdd.rid="";
  /* v2.01: keep the method, the servings and the source link. Steps only when there are some — an
     import while editing must not wipe the recipe's steps with nothing. */
  if(data && Array.isArray(data.steps) && data.steps.length) A.planAdd.steps=data.steps.map(x=>String(x)).slice(0,20);
  if(data && Number.isInteger(data.servings) && data.servings>0) A.planAdd.servings=data.servings;
  if(payload && typeof payload.url==="string" && /^https?:\/\//i.test(payload.url.trim())) A.planAdd.src=payload.url.trim();
  A.planAdd.imp=null; A.planAdd.impVal=""; A.planAdd.sres=null; A.planAdd.sq=""; A.planAdd.impErr="";
  A.planAdd.step="form";   // v2.03: a successful import moves on to the check-and-add step
  A.render();
}
function planAddSheet(){
  const isR = A.planAdd.kind==="recipe";
  const saved = planData().recipes;
  const dayName = new Date(A.planAdd.day+"T00:00:00").toLocaleDateString(A.dateLoc(),{weekday:"long"});
  const head = A.planAdd.edit ? A.t("Edit recipe") : (isR ? A.t("Add recipe") : A.t("Add food"));
  const fieldCSS = "width:100%;height:48px;padding:0 14px;border-radius:14px;border:2px solid var(--ink);outline:none;background:var(--card);color:var(--text);font-size:16px;box-sizing:border-box";
  const ingCSS   = "width:100%;height:46px;padding:0 14px;border-radius:14px;border:1.5px solid var(--line);outline:none;background:var(--card);color:var(--text);font-size:16px;box-sizing:border-box";
  /* v2.03: two steps. The one-screen sheet had eleven things on it — four import buttons, a search panel,
     every saved recipe, the meal, the name, servings, ingredients and Add — and focused the name field on
     open, so the keyboard came up over all of it. "choose" picks where the recipe comes from; "form" checks
     it and adds it. Food and edit mode go straight to the form, as before. Nothing is focused on open. */
  const step = (isR && !A.planAdd.edit) ? (A.planAdd.step || "choose") : "form";
  const CHEV = pts => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="${pts}"/></svg>`;
  const title = `<div class="disp" style="font-weight:800;font-size:17px;margin-bottom:12px">${step==="form" && isR && !A.planAdd.edit ? `<button class="paback" id="paBack" aria-label="${A.t("Back")}">${CHEV("10,3 5,8 10,13")}</button>` : ""}${A.esc(head)}${A.planAdd.edit?"":` · ${A.esc(dayName)}`}</div>`;
  /* The ways in — shared by the choose step and by edit mode (v1.89: editing offers them too, and an
     import while editing appends to the recipe being edited). */
  const imports = `
      <div class="pimprow">
        <button class="pimp${A.planAdd.imp==='search'?' on':''}" data-pimp="search">${A.SEARCH_SVG}<span>${A.t("Search")}</span></button>
        <button class="pimp${A.planAdd.imp==='link'?' on':''}" data-pimp="link">${A.LINK_SVG(16)}<span>${A.t("Link")}</span></button>
        <button class="pimp" data-pimp="photo">${A.CAMERA_SVG(16)}<span>${A.t("Photo")}</span></button>
        <button class="pimp${A.planAdd.imp==='paste'?' on':''}" data-pimp="paste">${A.PASTE_SVG(16)}<span>${A.t("Paste text")}</span></button>
      </div>
      <input id="paPhoto" type="file" accept="image/*" style="display:none" />
      ${A.planAdd.impBusy ? `<p class="pimpnote">${A.t("Reading the recipe…")}</p>` : ""}
      ${A.planAdd.impErr ? `<p class="pimpnote err">${A.esc(A.t(A.planAdd.impErr))}</p>` : ""}
      ${A.planAdd.imp==='link' ? `<div class="pimppanel">
          <input id="paImpVal" placeholder="${A.t("Paste a recipe link — a page or a TikTok")}" value="${A.esc(A.planAdd.impVal||"")}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" inputmode="url" style="${ingCSS}" />
          <button class="pimpgo" id="paImpGo"${A.planAdd.impBusy?" disabled":""}>${A.t("Read it")}</button>
        </div>` : ""}
      ${A.planAdd.imp==='search' ? `${/* v1.96: the same search, pointed somewhere else; a tapped result is read through the caption path.
             v1.98: with no search key the TikTok scope offers dish ideas rather than refusing — each one
             carries a 🎵 to TikTok's own search, which is a link, not a lookup. */""}
        <div class="pimppanel">
          <input id="paImpVal" placeholder="${A.t("What do you want to cook?")}" value="${A.esc(A.planAdd.sq||"")}" autocomplete="off" autocapitalize="none" spellcheck="false" style="${ingCSS}" />
          <button class="pimpgo" id="paImpGo"${A.planAdd.impBusy?" disabled":""}>${A.t("Find")}</button>
        </div>
        ${Array.isArray(A.planAdd.sres) ? (A.planAdd.sres.length ? `
          ${/* v1.98: four honest cases — web results, TikTok results, and suggestions (no key), each
                naming the buttons that are actually there. */""}
          ${/* v2.00 item 3d: one clause each. The long versions named every button mid-sentence and
                wrapped to two lines above the results they were introducing; the buttons carry their own
                labels. The no-key line still has to say these are ideas rather than results — that is the
                honesty, not the length. */""}
          <p class="pimpnote">${A.planAdd.ssrc==='web' ? A.t('From the web — tap to read it in, or open it.') : A.t('No search key — these are ideas, not results. Tap to write one out, or go looking.')}</p>
          ${/* v1.94: the page opens in a new context so the phone\'s in-app browser handles it and Done
                comes back here. The URL is from a search engine, so it is untrusted: only http(s), and
                escaped. An iframe was rejected — recipe sites refuse to be framed. */""}
          <div class="presults">${A.planAdd.sres.map((r,i)=>{
            /* v1.95: a suggestion has no page of its own, so the open button searches for it instead of
               disappearing. The two cases stay distinct in what they promise: one opens THE page, the
               other goes looking for one.
               v1.98: two doors on every result, and neither needs a search key — these are links a
               finger follows, not fetches the page makes. That is the whole trick: a key is only
               needed to LIST results inside the app, never to send someone to a search. So even
               with nothing configured, a dish name is one tap from real TikTok videos or real
               pages. Each button says where it actually goes: the result's own page/video when it
               has one, a search for it when it does not. */
            const raw = String(r.url||"");
            const isTk = /^https?:\/\/([a-z0-9-]+\.)*tiktok\.com\//i.test(raw);
            const web  = (/^https?:\/\//i.test(raw) && !isTk) ? raw
                       : "https://duckduckgo.com/?q=" + encodeURIComponent(r.title + " recipe");
            const tok  = isTk ? raw
                       : "https://www.tiktok.com/search?q=" + encodeURIComponent(r.title + " recipe");
            const webL = (/^https?:\/\//i.test(raw) && !isTk) ? A.tf("Open {x}", { x:r.title }) : A.tf("Search the web for {x}", { x:r.title });
            const tokL = isTk ? A.tf("Watch {x} on TikTok", { x:r.title }) : A.tf("Find {x} on TikTok", { x:r.title });
            return `<div class="preswrap"><button class="presult" data-pres="${i}">
            <span class="pres-t">${A.esc(r.title)}</span>
            ${r.site?`<span class="pres-s">${A.esc(r.site)}</span>`:""}
            ${r.note?`<span class="pres-n">${A.esc(r.note)}</span>`:""}
          </button><a class="presopen" href="${A.esc(web)}" target="_blank" rel="noopener noreferrer" data-icon="web" aria-label="${A.esc(webL)}" title="${A.esc(webL)}">${A.GLOBE_SVG(17)}</a><a class="presopen" href="${A.esc(tok)}" target="_blank" rel="noopener noreferrer"${isTk?"":` data-tkq="${A.esc(r.title + " recipe")}"`} data-icon="tiktok" aria-label="${A.esc(tokL)}" title="${A.esc(tokL)}">${A.NOTE_SVG(17)}</a></div>`;
          }).join("")}</div>` : `<p class="pimpnote">${A.t("Nothing found for that.")}</p>`) : ""}` : ""}
      ${A.planAdd.imp==='paste' ? `<div class="pimppanel col">
          <textarea id="paImpVal" rows="5" placeholder="${A.t("Paste the recipe here — ingredients and all")}" style="width:100%;padding:12px 14px;border-radius:14px;border:1.5px solid var(--line);outline:none;background:var(--card);color:var(--text);font-size:15px;box-sizing:border-box;resize:none">${A.esc(A.planAdd.impVal||"")}</textarea>
          <button class="pimpgo wide" id="paImpGo"${A.planAdd.impBusy?" disabled":""}>${A.t("Read it")}</button>
        </div>` : ""}
  `;
  if(step==="choose"){
    /* v2.05: "Your recipes" folds away and sorts A–Z (6-row cap kept) or by course (grouped, no cap). */
    const rOpen = recOpen(), rSort = recSort();
    const byName = (a,b)=>String(a.name||"").localeCompare(String(b.name||""),undefined,{sensitivity:"base"});
    const sorted = saved.slice().sort(byName);
    const shown = A.planAdd.allRecipes ? sorted : sorted.slice(0,6);
    const recRow = r=>`<div class="precline"><button class="precrow" data-precipe="${A.esc(r.id)}"><span class="precname">${A.esc(r.name)}</span>${A.planAdd.manage?`<span class="precedit">${A.t("Edit")}</span>`:CHEV("6,3 11,8 6,13")}</button>${A.planAdd.manage?`<button class="precdel" data-precdel="${A.esc(r.id)}" aria-label="${A.tf("Delete {x}", { x:A.esc(r.name) })}">×</button>`:""}</div>`;
    const recBody = rSort==="course"
      ? A.COURSES.map(([k,l])=>{ const g=sorted.filter(r=>recipeCourse(r)===k); return g.length ? `<p class="palabel recgroup">${A.esc(A.t(l))} · ${g.length}</p><div class="preclist">${g.map(recRow).join("")}</div>` : ""; }).join("")
      : `<div class="preclist">${shown.map(recRow).join("")}</div>
      ${(saved.length>6 && !A.planAdd.allRecipes) ? `<button class="patext" id="paAllRec" style="margin:-10px 0 12px">${A.tf("Show all {n} recipes", { n:saved.length })}</button>` : ""}`;
    /* v2.07: the ways in come first. With ten recipes grouped by course, the list pushed Search · Link · Photo · Paste text off the screen, and those are what a new recipe starts from. */
    return `<div class="sheet-bg kbpin" id="paBg"><div class="sheet" id="paSheet">
    ${title}
    ${A.planAdd.imp ? `<button class="patext" id="paBackChoose">${CHEV("10 4 6 8 10 12")} ${saved.length?A.t("Back to your recipes"):A.t("Back")}</button>` : `<p class="palabel">${A.t("New recipe")}</p>`}
    ${imports}
    ${A.planAdd.imp ? "" : `<button class="patext" id="paWrite" style="display:block;width:100%;text-align:center;margin-top:10px">${A.t("Write it yourself")}</button>`}
    ${(!A.planAdd.imp && saved.length) ? `<div class="palabelrow" style="margin-top:14px"><button id="paRecToggle" aria-expanded="${rOpen?'true':'false'}">${CHEV(rOpen?"4 6 8 10 12 6":"6 4 10 8 6 12")}<span>${A.t("Your recipes")}</span><span class="reccount">·&nbsp;${saved.length}</span></button>${rOpen?`<button class="patext" id="paManage">${A.planAdd.manage?A.t("Done"):A.t("Edit")}</button>`:""}</div>
      ${rOpen ? `<div class="recsort" role="group" aria-label="${A.t("Sort recipes")}"><button data-recsort="az" class="${rSort==='az'?'on':''}" aria-pressed="${rSort==='az'?'true':'false'}">A–Z</button><button data-recsort="course" class="${rSort==='course'?'on':''}" aria-pressed="${rSort==='course'?'true':'false'}">${A.t("Course")}</button></div>
      ${recBody}` : ""}` : ""}
  </div></div>`;
  }
  let srcHost = "";
  if(/^https?:\/\//i.test(A.planAdd.src||"")){ try{ srcHost = new URL(A.planAdd.src).hostname.replace(/^www\./,""); }catch(e){} }
  return `<div class="sheet-bg kbpin" id="paBg"><div class="sheet" id="paSheet">
    ${title}
    ${A.planAdd.edit ? imports : ""}
    ${(isR && srcHost) ? `<p class="pimpnote" style="margin:-6px 0 10px">${A.tf("From {x}", { x:A.esc(srcHost) })}</p>` : ""}
    ${mealSlotsOn() ? slotPicker("paslot", A.planAdd.slot||"") : ""}
    ${isR ? coursePicker("pacourse", A.planAdd.course || guessCourse(A.planAdd.name)) : ""}
    <input id="paName" placeholder="${isR?A.t('Recipe name'):A.t('What are you eating?')}" value="${A.esc(A.planAdd.name||"")}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" style="${fieldCSS}" />
    ${(isR && !A.planAdd.edit) ? `<div class="servrow" style="margin:12px 0 0"><span class="servlbl">${A.t("Serves")}</span>
      <div class="qstep2"><button data-paserv="-1" aria-label="${A.t("Fewer servings")}">−</button><span>${A.planAdd.serves||A.planAdd.servings||4}</span><button data-paserv="1" aria-label="${A.t("More servings")}">+</button></div></div>` : ""}
    ${isR?`<p class="palabel" style="margin-top:14px">${A.t("Ingredients")}</p>
      <div class="pingrow"><input id="paIngIn" placeholder="${A.t("Add an ingredient — “2 lb beef”")}" value="${A.esc(A.planAdd.q||"")}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" style="${ingCSS}" /><button class="pimpgo" id="paIngAdd" aria-label="${A.t("Add this ingredient")}">${A.t("Add")}</button></div>`:""}
    <div id="paDyn">${planDynHTML()}</div>
    <button class="newlist" id="paGo">${A.planAdd.edit ? A.t("Save recipe") : A.tf("Add to {x}", { x:A.esc(dayName) })}</button>
  </div></div>`;
}
function planPickSheet(){
  const es = planEntries(A.planPick.day), e = es.find(x=>x.id===A.planPick.id);
  if(!e) return "";
  const r = e.kind==="recipe" ? recipeById(e.rid) : null;
  const n = r ? (r.ing||[]).length : 0;
  /* v2.01: a planned recipe carries its servings, where it came from and its method. Only an http(s)
     source is ever rendered as a link. */
  const src = (r && /^https?:\/\//i.test(String(r.src||""))) ? String(r.src) : "";
  let host = ""; if(src){ try{ host = new URL(src).hostname.replace(/^www\./,""); }catch(err){} }
  const steps = (r && Array.isArray(r.steps)) ? r.steps.filter(x=>String(x||"").trim()) : [];
  const ns = steps.length;
  /* v2.08: the ingredients fold behind their own button, under Method, and there is no Edit here any
     more (the household's call). The order choice stays inside the fold. */
  let ingHTML = "";
  if(r && n){
    const list = (r.ing||[]).map(planIngNorm);
    const li = x=>{ const cid=ingCatId(x), c=A.CAT(cid)||{}; const em=A.itemIcon(x.name, cid); const amt=A.showAmt(planIngAmt(x));
      return `<li class="pping">${em?`<span class="ppingico" aria-hidden="true" style="color:${c.color||"inherit"}">${em}</span>`:""}<span class="ppingname">${A.esc(A.cap(x.name))}</span>${amt?`<span class="ppingamt">${A.esc(amt)}</span>`:""}</li>`; };
    const ids = A.catList().map(c=>c.id);
    const body = ingSort()==="cat"
        ? A.catList().map(c=>{ const g=list.filter(x=>ingCatId(x)===c.id); return g.length ? `<p class="palabel recgroup">${A.esc(A.catLabel(c))} · ${g.length}</p><ul class="ppings">${g.map(li).join("")}</ul>` : ""; }).join("")
          + (()=>{ const g=list.filter(x=>!ids.includes(ingCatId(x))); return g.length ? `<p class="palabel recgroup">${A.t("Others")} · ${g.length}</p><ul class="ppings">${g.map(li).join("")}</ul>` : ""; })()
        : `<ul class="ppings">${list.map(li).join("")}</ul>`;
    ingHTML = `<button class="optaction" id="ppIng" aria-expanded="${A.planPick.ing?'true':'false'}">${A.t("Ingredients")} · ${n}</button>
      ${A.planPick.ing ? `<div class="ppingpanel">${n>1 ? `<div class="recsort" role="group" aria-label="${A.t("Order ingredients")}"><button data-ppingsort="recipe" class="${ingSort()==='recipe'?'on':''}" aria-pressed="${ingSort()==='recipe'?'true':'false'}">${A.t("Recipe order")}</button><button data-ppingsort="cat" class="${ingSort()==='cat'?'on':''}" aria-pressed="${ingSort()==='cat'?'true':'false'}">${A.t("Category")}</button></div>` : ""}${body}</div>` : ""}`;
  }
  return `<div class="sheet-bg" id="ppBg"><div class="sheet" id="ppSheet">
    <div class="disp" style="font-weight:800;font-size:17px;margin-bottom:12px">${e.emoji?A.esc(e.emoji)+" ":""}${A.esc(r ? (r.name||e.name) : e.name)}</div>
    ${mealSlotsOn() ? slotPicker("ppslot", e.slot||"") : ""}
    ${r ? coursePicker("ppcourse", recipeCourse(r)) : ""}
    ${r ? `<div class="servrow"><span class="servlbl">${A.t("Serves")}</span>
      <div class="qstep2"><button data-ppserv="-1" aria-label="${A.t("Fewer servings")}">−</button><span>${e.serves||r.servings||4}</span><button data-ppserv="1" aria-label="${A.t("More servings")}">+</button></div></div>
    <div class="ppserves-note">${A.tf("as written it serves {n}", { n:A.esc(String(r.servings||4)) })}</div>` : ""}
    ${src ? `<a class="optaction ppsrc" href="${A.esc(src)}" target="_blank" rel="noopener noreferrer">${A.GLOBE_SVG(16)}<span>${A.t("Open link")}</span></a><div class="ppsrcname">${A.esc(host||src)}</div>` : ""}
    ${ns ? `<button class="optaction" id="ppMethod" aria-expanded="${A.planPick.method?'true':'false'}">${A.t("Method")} · ${ns===1?A.t("1 step"):A.tf("{n} steps", { n:ns })}</button>
      ${A.planPick.method ? `<ol class="ppsteps">${steps.map(x=>`<li>${A.esc(String(x))}</li>`).join("")}</ol>` : ""}` : ""}
    ${ingHTML}
    ${r && n ? `<button class="optaction" id="ppList">${A.t("Add to shopping list")}</button>`
             : `<button class="optaction" id="ppList">${A.t("Add to the shopping list")}</button>`}
    <button class="optaction" id="ppDel" style="border-color:#C24A33;color:#C24A33">${A.t("Remove from this day")}</button>
  </div></div>`;
}
/* v2.01: the whole week's shopping in one review — every planned meal, scaled to its servings,
   duplicates merged, and anything the pantry says is probably had left unticked. */
function planWeekToList(){
  const allowed=A.catList().map(c=>c.id);
  const rows=[], byKey={}; let meals=0;
  for(const k of planWeekKeys(A.planWeek)){
    for(const e of planEntries(k)){ meals++;
      const r = e.kind==="recipe" ? recipeById(e.rid) : null;
      let add;
      if(r && (r.ing||[]).length){
        const f = e.serves ? e.serves/(r.servings||4) : 1;   // same default the pick sheet shows
        add = r.ing.map(planIngNorm).map(x=>x.weight   // the amount scales, or else the count — never both
          ? { name:x.name, cat:x.cat, qty:x.qty, weight:A.scaleAmt(x.weight, f) }
          : { name:x.name, cat:x.cat, qty:Math.max(1, Math.round(x.qty*f)), weight:"" });
      } else add = [{ name:e.name||(r&&r.name)||"", cat:e.cat||"", qty:1, weight:"" }];
      for(const x of add){ const nm=String(x.name||"").trim(); if(!nm) continue; const key=nm.toLowerCase();
        const cur=byKey[key];
        if(!cur){ byKey[key]={ name:nm, cats:[x.cat||""], qty:x.qty, weight:x.weight||"" }; rows.push(byKey[key]); }
        /* An amount already says how much: "1 kg" + "500 g" is one line of 1.5 kg, not 2 × 1.5 kg.
           Counts add up only when neither side carries an amount. */
        else { if(cur.weight || x.weight){ cur.weight=A.mergeAmt(cur.weight, x.weight); cur.qty=Math.max(cur.qty, x.qty); }
               else cur.qty+=x.qty;
               cur.cats.push(x.cat||""); } }
    }
  }
  if(!rows.length) return;
  A.smartItems = rows.map(x=>{
    const c0 = x.cats.find(c=>c && allowed.includes(c));
    const known = A.knownEntry(x.name);
    const ai = c0 || ((known && known.cat) || "others"), mapped = A.newCat(ai, x.name);
    const cat = allowed.includes(mapped) ? mapped : (allowed.includes(ai) ? ai : "others");
    const q = Math.min(999, x.qty);
    return A.markHave({ name:x.name, qty:q, baseQty:q, weight:x.weight, baseWeight:x.weight, sub:"", category:cat, sel:true });
  });
  A.smartTitle = weekLabel(A.planWeek) + " — " + (meals===1 ? A.t("1 meal") : A.tf("{n} meals", { n:meals }));
  A.smartServings = null; A.smartOpen = true; A.smartLoading = false; A.smartError = ""; A.smartEdit = null; A.smartWOpen = null; A.smartCOpen = null;
  A.render();
}
/* v1.90: a recipe page shared into the app. Android hands it over directly through the manifest's
   share_target (?title=/?text=/?url=); iOS cannot register a PWA as a share target at all, so there the
   route is a Shortcut that opens ?import=<url>. Same door, two ways of knocking — and either way the
   app lands on the plan with the importer already running. */
function sharedRecipeURL(){
  const raw = A.params.get("import") || A.params.get("url") || A.params.get("text") || "";
  if(!raw) return "";
  /* A shared "text" is usually a sentence with the link inside it, not a bare URL. */
  const m = String(raw).match(/https?:\/\/[^\s"'<>]+/);
  if(!m) return "";
  try{ const u=new URL(m[0]);
    if(u.protocol!=="http:" && u.protocol!=="https:") return "";
    return u.toString(); }catch(e){ return ""; }
}
function takeSharedRecipe(){
  const u = sharedRecipeURL(); if(!u) return;
  /* Strip it out of the address bar before doing anything with it: a reload must not import the same
     page a second time, and the link is not ours to keep in a URL people may share onward. */
  try{ ["import","url","text","title"].forEach(k=>A.params.delete(k));
       const q=A.params.toString();
       history.replaceState(null, "", location.pathname + (q?("?"+q):"")); }catch(e){}
  /* v1.90: gated on having a name, not on Firebase. The plan is written through save(), which already
     keeps a local-only install working without a database — so a device that has never been pointed at
     Firebase can still import a recipe. Guarding on `configured` would have refused them for no reason,
     and would have made this whole path untestable, since the suites run local-only by design. */
  if(!A.me) return;                  // not set up yet — there is nothing to import into
  A.optOpen=false; A.listsOpen=false; A.view="plan"; A.planWeek=0;
  A.planAdd = { day:A.dayKey(new Date()), kind:"recipe", name:"", ing:[], rid:"", edit:false, step:"choose", manage:false, allRecipes:false, q:"",
              imp:"link", impVal:u, impBusy:false, impErr:"", sq:"", sres:null, ssrc:"", sscope:"web", src:"", steps:[], servings:0, slot:"", serves:0, course:"" };
  A.render();
  planImport({ url:u });
}
function planImpGo(){
  if(!A.planAdd || A.planAdd.impBusy) return;
  const el=document.querySelector("#paImpVal");
  const v=((el && el.value) || A.planAdd.impVal || "").trim();
  if(!v){ A.planAdd.impErr="Nothing to read yet."; A.render(); return; }
  planImport(A.planAdd.imp==="link" ? { url:v } : { text:v });
}
function planCommitAdd(){
  if(!A.planAdd) return;
  const nm=(A.planAdd.name||"").trim();
  const ing=(A.planAdd.ing||[]).map(planIngNorm);
  if(!nm){ A.planAdd=null; A.render(); return; }
  const day=A.planAdd.day;
  if(A.planAdd.kind==="recipe"){
    /* v1.84: editing writes back to the recipe and stops — the days that reference it show its name
       through recipeById(), so every day it is on follows the rename without touching their entries. */
    /* v2.01: both paths used to rebuild the recipe as { id, name, emoji, ing } — the fixed-shape trap
       (see writePlan / planIngNorm), which would silently drop servings, src and steps. Start from the
       existing recipe so an edit that did not re-import keeps its source, method and servings. */
    const rid = A.planAdd.rid || ("pr"+Date.now().toString(36));
    const prev = recipeById(rid) || {};
    planSaveRecipe({ id:rid, name:nm, emoji:"", ing, servings: A.planAdd.servings || prev.servings || 4,
                     src: A.planAdd.src || prev.src || "",
                     steps: (A.planAdd.steps && A.planAdd.steps.length) ? A.planAdd.steps : (prev.steps||[]),
                     course: A.planAdd.course || prev.course || guessCourse(nm) });   // v2.05
    if(A.planAdd.edit){ A.planAdd=null; A.render(); return; }
    planAddEntry(day, { id:"pe"+Date.now().toString(36), kind:"recipe", name:nm, emoji:"", rid,
                        slot: A.planAdd.slot||"", serves: A.planAdd.serves||0 });
  } else {
    planAddEntry(day, { id:"pe"+Date.now().toString(36), kind:"food", name:nm,
                        emoji:A.planAdd.emoji||"", cat:A.planAdd.cat||"", slot: A.planAdd.slot||"" });
  }
  A.planAdd=null; A.render();
}
function planRemove(id){ const it=A.state.items.find(i=>i.id===id); if(!it) return; playPlan(false);
  A.state.baTomb = A.state.baTomb || {};
  if(!A.state.buyAgain.some(b=>A.baKey(b)===A.baKey(it))){   // v2.68: the note is part of a Regular's key
    delete A.state.baTomb[A.baKey(it)];
    A.state.buyAgain.push({name:it.name,cat:it.cat,qty:it.qty||1,weight:it.weight||"",sub:it.sub||"",note:it.note||"",where:it.where||"",...(it.ph?{ph:it.ph}:{}),ts:Date.now()}); A.histLog("regadd", it.name); }   // v2.96 PHOTOS hook: ph
  A.histLog("rm", it.name);
  A.state.items = A.state.items.filter(i=>i.id!==id); A.save(); A.render(); }
/* A18 ✨ Smart add — planning-mode AI parse → preview → confirm.
   Calls the server-side /api/parse (Groq); the API key never touches the client. */
// B3 recipe-shaped input (steps / servings / cooking verbs) routes to /api/recipe so servings scale
function looksLikeRecipe(t){
  const s=(t||"").toLowerCase();
  if(/\bserves?\s+\d/.test(s)) return true;
  const steps=/(preheat|bake|roast|simmer|whisk|knead|combine|saut|\bfry\b|\bboil\b|marinat|garnish|drain|dough|batter|\boven\b|\bmin(ute)?s?\b|°|degrees|tbsp|tsp|tablespoon|teaspoon)/;
  const lines=(t||"").split(/\n/).filter(l=>l.trim()).length;
  return steps.test(s) && lines>=3;
}
function recipeScale(delta){
  if(!A.smartServings) return;
  const t=Math.max(1,Math.min(99,(A.smartServings.target||A.smartServings.src)+delta));
  A.smartServings.target=t;
  applyServingsScale();
  A.renderSmart();
}
/* v2.01: the scaling itself, without a render — the plan's review sheet applies an entry's servings
   once on the way in. Weights scale too (scaleAmt keeps the unit). */
function applyServingsScale(){
  if(!A.smartServings) return;
  const f=A.smartServings.target/A.smartServings.src;
  /* An amount carries the scale on its own: "1 kg" at double servings is "2 kg", and the count stays
     1 — scaling both showed "2× 2 kg", four kilos. Only a row without an amount scales its count. */
  for(const it of A.smartItems){ const b=(it.baseQty!=null?it.baseQty:it.qty);
    if(it.baseWeight){ it.weight=A.scaleAmt(it.baseWeight, f); it.qty=b; }
    else it.qty=Math.max(1,Math.round(b*f)); }
}
/* ==== end of the gathered functions ==== */


/* start-up: the initial values that read the phone or the app, and the loose statements, in their original order */
export function boot(app){ A = app;
}

export { applyServingsScale, ingSort, looksLikeRecipe, mealSlotsOn, pinAddSheet, planAddSheet, planApplySaved, planClearWeek, planCommitAdd, planData, planDeleteRecipe, planDeleteSaved, planEntries, planFilledPill, planImpGo, planImport, planIngFromText, planIngNorm, planMenuSheet, planPickSheet, planQBannerHTML, planRemove, planRemoveEntry, planSaveRecipe, planSaveWeek, planSearch, planShrinkImage, planUpdateEntry, planWeekCount, planWeekSheet, planWeekToList, playPlan, recOpen, recipeById, recipeScale, refreshPlanDyn, setIngSort, setMealSlots, setRecOpen, setRecSort, takeSharedRecipe, weekLabel, weekStart, wirePlanDyn };
