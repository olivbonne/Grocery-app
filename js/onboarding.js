/* Market List — the first-time questions (v3.28). Moved from js/app.js (its lines 34–81) by .claude/tools/lookmove.js, statement for
   statement, in the same order. What it needs from the app comes through A — one object (ONBOARDING_APP) the app hands to
   boot(A) at the very point of start-up where this code used to run. Its getters reach the app's own bindings (A.render,
   A.state, A.t…), so values are read when used. Names the app assigns have a setter here (set_<name>), because an
   imported binding cannot be assigned. */
let A = null;   // the app's side: set by boot() before anything here runs
/* ==== gathered by .claude/tools/gather.js: 5 functions (moved here unchanged; declarations are hoisted) ==== */
function onbGet(){ try{ const o=JSON.parse(localStorage.getItem("ml_onb")||"{}"); return (o && typeof o==="object") ? o : {}; }catch(e){ return {}; } }
function onbSet(fn){ try{ const o=onbGet(); fn(o); localStorage.setItem("ml_onb", JSON.stringify(o)); }catch(e){} }
function onbVisit(id){ const d=A.dayKey(new Date()); onbSet(o=>{ o.visits=o.visits||{}; const a=(o.visits[id]||[]).filter(x=>x!==d); a.push(d); o.visits[id]=a.slice(-3); }); }
function onbCard(id, title, body, btns){ return `<div class="installcard" id="${id}" role="note"><div class="ic-t">${title}</div>${body}<div class="ic-btns">${btns}</div></div>`; }
/* v4.06 (O: "This screen doesn't look good"; from the Shop and Week mock-ups: 2): "Which shop are you in?" was a card a third of the screen tall over
   the list. It is asked under the list's name now, where the shop's name goes once it is known (topRowHTML), and its shops open under the
   bar. When it is asked has not changed: auto-detect looked, knows no shop here, and something went in the cart in the last three hours.
   Gives the shops to offer; none: nothing to ask. "Not now" holds for the day (it came back each time the app was opened). */
function onbWhichIds(){
  const onb=onbGet(), fresh3h=i=>i.checked && !i.checkedStore && (Date.now()-(i.checkedAt||0))<3*3600000;
  if(onb.off || !A.shopMode || A.storeSel!=="auto" || !A.useLoc || onb.which==="never" || onb.whichDay===A.dayKey(new Date()) || !(A.state.items||[]).some(fresh3h)) return [];
  A.ensureLocCheck();   // nothing else looks while no tick has a shop
  if(!A.locState.checked || A.locState.busy || A.locState.err || A.locState.nearId) return [];
  if(A.shopMapAsk()) return [];   // v4.11: the built-in map knows a shop here, and asks about that one
  return A.shopList().slice(0, 7).map(e=>e.key);
}
function onbWhichHTML(ids){
  return `<div class="whichbg" id="whBg"><div class="whichpan" id="whPan" role="dialog" aria-label="${A.t("Which shop are you in?")}">
    <div class="whgrid">${ids.map(id=>`<button data-onb-here="${A.esc(id)}">${A.esc((A.shopList().find(e=>e.key===id)||{}).name||"")}</button>`).join("")}</div>
    <div class="whfoot"><button id="onbWhichLater">${A.t("Not now")}</button><button id="whOther">${A.t("Another shop")}</button><button id="onbWhichNever">${A.t("Don't ask again")}</button></div>
  </div></div>`; }
function onbCardHTML(){
  const onb=onbGet(), items=A.state.items||[]; if(onb.off) return "";   // v4.11: turned off in Settings
  if(A.shopMode && onb.fresh && !onb.shops && !A._onbLater.shops && (A._onbShopsOpen || (!(A.state.stores||[]).length && !Object.keys(A.state.storeMeta||{}).length))){
    A._onbShopsOpen=true;
    const chips=[...A.STORES.filter(s=>!A.storeOverride(s.id).removed).map(s=>s.id), ...(A.state.stores||[]).map(s=>s.id)].filter((id, i, l)=>l.findIndex(x=>A.sameShop(x, id))===i)   // v4.11: a chain once
      .map(id=>`<button data-onb-store="${A.esc(id)}" class="storechip ${A.storeOverride(id).hidden?'':'on'}">${A.esc(A.storeName(A.storeById(id))||"")}</button>`).join("");
    return onbCard("onbShops", A.t("Where do you usually shop?"),
      `<div class="ic-b">${A.t("Untick the ones you never use, or add yours. The list then walks the shop you're in.")}</div><div class="storegrid">${chips}</div>`+
      `<div class="onbadd"><input id="onbShopName" placeholder="${A.t("Add another shop")}" style="flex:1;min-width:0;padding:10px 12px;border-radius:12px;border:2px solid var(--ink);outline:none;background:var(--card);color:var(--text);font-size:14px;font-weight:600" /><button class="optaction" id="onbShopAdd">${A.t("Add")}</button></div>`+
      (A.useLoc ? `<div class="ic-b">${A.t("Location is asked next, so the list knows which shop you're in.")}</div>` : ""),
      `<button class="newlist" id="onbShopsDone">${A.t("Done")}</button><button class="optaction" id="onbShopsSkip">${A.t("Skip")}</button>`);
  }
  if(A.shopMode && A.isRealStore(A.storeSel) && !A.storeCoord(A.storeById(A.storeSel)) && items.some(i=>i.checked && i.checkedStore===A.storeSel)
     && (onb.pin||{})[A.storeSel]!=="never" && !A._onbLater["pin:"+A.storeSel]){
    return onbCard("onbPin", A.tf("Are you at {x}?", { x:A.esc(A.storeName(A.storeById(A.storeSel))||"") }),
      `<div class="ic-b">${A.t("Pin it here and the list finds this shop by itself next time.")}</div>`,
      `<button class="newlist" id="onbPinGo">${A.t("Pin it")}</button><button class="optaction" id="onbPinLater">${A.t("Not now")}</button><button class="optaction" id="onbPinNever">${A.t("Never for this shop")}</button>`);
  }
  const st=A.shopMode ? A.activeStore() : null;
  if(st && A.isRealStore(st.id) && !(A.state.aislemap&&A.state.aislemap[st.id]&&(A.state.aislemap[st.id].aisles||[]).length) && A.aisleKnown(st.id)!=="built" && !A.amOpen
     && (onb.map||{})[st.id]!=="never" && !A._onbLater["map:"+st.id]){
    const days=new Set((onb.visits||{})[st.id]||[]);
    if(days.size>=2 && days.has(A.dayKey(new Date()))) return onbCard("onbMap", A.tf("Want the list in {x}'s aisle order?", { x:A.esc(A.storeName(st)||"") }),
      `<div class="ic-b">${A.t("Look for the aisle guide, a card that hangs at the end of an aisle, and photograph both sides. No guide? Photograph the sign above each aisle.")}</div>`,
      `<button class="newlist" id="onbMapGo" data-onb-map="${A.esc(st.id)}">${A.t("Start")}</button><button class="optaction" id="onbMapLater">${A.t("Later")}</button><button class="optaction" id="onbMapNever">${A.t("Never for this shop")}</button>`);
  }
  /* v3.33 (the household: a new list should not start blank) — three first steps for a new phone, each ticked when it has
     happened: a few Ideas tapped (they become Regulars), Smart add tried once, a first shop saved to Regulars. Hidden for good
     by Hide, or by Done once all three are ticked. Replaces v2.48's "How it works" tip (its message is step 3). */
  if(A.shopMode && onb.fresh && !onb.guide){
    const steps = [
      { done:(A.state.buyAgain||[]).length>=3, text:A.t("Tap a few in More groceries, at the end of Shop. They stay in your regulars, one tap away."), btn:`<button class="colbtn2" id="onbGuideIdeas">${A.t("Show me")}</button>` },
      { done:!!onb.smart, text:A.t("Paste a message or a list into + — Smart add sorts it into items."), btn:`<button class="colbtn2" id="onbGuideSmart">${A.t("Try it")}</button>` },
      { done:Object.keys(A.state.purch||{}).length>0, text:A.t("In the shop, tick things off, then Save to Regulars."), btn:"" } ];
    const all = steps.every(s=>s.done);
    return onbCard("onbGuide", all ? A.t("You're all set") : A.t("Getting started"),
      `<ol class="onbsteps">${steps.map(s=>`<li class="${s.done?'done':''}"><span class="onbtick" aria-hidden="true">${s.done?'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':''}</span><span class="onbstep">${s.text}</span>${s.done?'':s.btn}</li>`).join("")}</ol>`,
      all ? `<button class="newlist" id="onbGuideDone">${A.t("Done")}</button>` : `<button class="optaction" id="onbGuideHide">${A.t("Hide")}</button>`);
  }
  return "";
}
/* ==== end of the gathered functions ==== */


/* start-up: the initial values that read the phone or the app, and the loose statements, in their original order */
export function boot(app){ A = app;
}

export { onbCardHTML, onbGet, onbSet, onbVisit, onbWhichHTML, onbWhichIds };
