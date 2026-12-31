/* Market List — the membership cards' screens (v3.28): My cards, a card at the till, adding and editing one. Moved from js/app.js (its lines 30–246) by .claude/tools/lookmove.js, statement for
   statement, in the same order. What it needs from the app comes through A — one object (CARDSUI_APP) the app hands to
   boot(A) at the very point of start-up where this code used to run. Its getters reach the app's own bindings (A.render,
   A.state, A.t…), so values are read when used. Names the app assigns have a setter here (set_<name>), because an
   imported binding cannot be assigned. */
let A = null;   // the app's side: set by boot() before anything here runs
/* ==== gathered by .claude/tools/gather.js: 15 functions (moved here unchanged; declarations are hoisted) ==== */
function renderCardEdit(){ A.renderOnly("ceSheet", cardEditHTML, wireCards); }
function cardsGet(){ try{ return A.cardsParse(localStorage.getItem("ml_cards")).map(c => c.photo === "idb" ? Object.assign({}, c, { photo:(A._cardPh && A._cardPh.get(c.id)) || "" }) : c); }catch(e){ return []; } }
function cardsPut(a){ a = a.slice(0, A.CARD_MAX);
  const was = new Map(); try{ A.cardsParse(localStorage.getItem("ml_cards")).forEach(c => was.set(c.id, c.photo)); }catch(e){}
  const pend = [];
  const out = a.map(c => { const p = c.photo || "";
    /* v4.11 (O: "all the pictures are now gone"): an empty photo is "not read", never a delete: the store may have failed to open, or be read by another window.
       Only Remove takes a photo off (nophoto, kept with the card so that a start doesn't bring it back). */
    if(p && c.nophoto){ c = Object.assign({}, c); delete c.nophoto; }
    if(!p && !c.nophoto && was.get(c.id) === "idb") return Object.assign({}, c, { photo:"idb" });
    if(A._cardPhOk && /^data:/.test(p)){
      if(was.get(c.id) === "idb" && A._cardPh.get(c.id) === p) return Object.assign({}, c, { photo:"idb" });   // unchanged, already in the store
      A._cardPh.set(c.id, p); pend.push([c.id, p]); }   // inline until the store has it (cardPhMark)
    return c; });
  try{ localStorage.setItem("ml_cards", JSON.stringify(out)); }catch(e){ return false; }
  if(A.cardCopyPut) A.cardCopyPut(JSON.stringify(out));   // v3.43: the second copy on this phone
  { const keep = new Set(out.filter(c => c.photo).map(c => c.id));   // a card deleted, or its photo removed: only those
    for(const [id, p] of was) if(p && !keep.has(id)){ A._cardPh.delete(id); A.cardDbDo("readwrite", st => st.delete(id)).catch(() => {}); } }
  pend.forEach(([id, p]) => A.cardPhStore(id, p));
  return true; }
/* v2.34 (the household's items 1–3): the card comes down from the TOP of the screen — a phone is scanned by its top end —
   with the barcode first. It opens on the card for the shop you are at (or the one asked for), and a swipe left or right
   moves to the others, for when the location is missing or wrong. Since v2.37 it is marked by a band in the
   programme's colour with its name (cardBrand): the programmes' own logos are trademarks and are not shipped with the app. */
/* v2.35 (the household's items 1, 7): Barcode or Photo is remembered (ml_cardview) — a swipe to the next card keeps it.
   Swiping reaches "Add a card" (v2.37: it is before the first card, the + dot on the left): scan it with the camera (or pick a photo) and the app reads the
   name and number (on the phone when it can read the barcode itself, else the AI reader, api/card.js) for you to check;
   or type it in. */
function cardViewPref(){ try{ return localStorage.getItem("ml_cardview")==="photo" ? "photo" : "code"; }catch(e){ return "code"; } }
function cardShowHTML(){ const all=cardsGet();
  if(A.cardShow.grid && !all.length) A.cardShow={ add:true };   // v3.03: a grid with no cards left → the add panel
  if(A.cardShow.grid){   // v3.03: My cards — two columns of tiles; in Edit, move earlier / later and edit
    return `<div class="sheet-bg sheettop" id="cardBg"><div class="sheet" id="cardSheet" data-look="card" role="dialog" aria-labelledby="cardTitle">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><div class="disp" id="cardTitle">${A.t("My cards")}</div>${all.length>1 ? `<button class="optaction" id="cardGridEdit" aria-pressed="${!!A.cardShow.edit}" style="margin-top:0;width:auto">${A.cardShow.edit ? A.t("Done") : A.t("Edit")}</button>` : ""}</div>
      <div class="cardgrid" role="list">${all.map((c,k)=>{ const br=A.cardBrand(c.name, A.cardChain(c));
        return `<div class="cardtile" role="listitem" data-card-id="${A.esc(c.id)}" style="background:${br.bg};color:${br.fg}"><button class="cardtile-open" data-card-pick="${A.esc(c.id)}" ${A.cardShow.edit?'tabindex="-1" aria-hidden="true" disabled':''}><span class="cardtile-n">${A.esc(c.name)}</span></button>${A.cardShow.edit ? `<span class="cardtile-tools">${k>0?`<button data-card-mv="${A.esc(c.id)}|-1" aria-label="${A.tf("Move {x} earlier", { x:A.esc(c.name) })}">${A.PREV_SVG}</button>`:""}${k<all.length-1?`<button data-card-mv="${A.esc(c.id)}|1" aria-label="${A.tf("Move {x} later", { x:A.esc(c.name) })}">${A.NEXT_SVG}</button>`:""}<button data-card-edit="${A.esc(c.id)}" aria-label="${A.tf("Edit {x}", { x:A.esc(c.name) })}">${A.PENCIL_SVG(16)}</button></span>` : ""}</div>`; }).join("")}${all.length<A.CARD_MAX ? `<button class="cardtile cardtile-add" data-card-addpanel="1">+ ${A.t("Add card")}</button>` : ""}</div>
      <div class="hint" style="margin-top:2px">${A.t("Kept on this phone only — never shared with the list or sent anywhere.")}</div>
      ${A.tenRows()}
      <div style="display:flex;gap:8px;margin-top:10px"><button class="optaction" id="cardClose" style="margin-top:0">${A.t("Done")}</button></div>
    </div></div>`; }
  let ix=A.cardShow.add ? all.length : all.findIndex(x=>x.id===A.cardShow.id); if(ix<0) ix=0;
  const dots = `<div class="carddots" role="tablist" aria-label="${ix<all.length ? A.tf("Card {a} of {b}", { a:ix+1, b:all.length }) : A.t("Add a card")}"><button class="carddot carddot-add${ix===all.length?" on":""}" role="tab" aria-selected="${ix===all.length}" data-card-addpanel="1" aria-label="${A.t("Add a card")}">+</button>${all.map((x,k)=>`<button class="carddot${k===ix?" on":""}" role="tab" aria-selected="${k===ix}" data-card-pick="${A.esc(x.id)}" aria-label="${A.esc(x.name)}"></button>`).join("")}</div>`;   /* v2.37 (the household's item 2): the + dot on the left of the first */
  if(ix>=all.length){ const rd=A.cardRead;
    /* v2.37 (the household's item 1): Type it in shows the name and number in the same drop-down.
       v2.38 (the household's items 2, 3): shorter words — Add card, Choose photo, Type it — no explanations under them, and
       the form opens right below the buttons, without a photo row (the Add card tile above is the camera) */
    const typing = !!(A.cardEdit && A.cardEdit.inline);
    return `<div class="sheet-bg sheettop" id="cardBg"><div class="sheet" id="cardSheet" data-look="card" role="dialog" aria-labelledby="cardTitle">
      <div class="cardface cardadd" id="cardSwipe" role="button" tabindex="0" aria-label="${A.t("Take a photo of the card")}" ${rd&&rd.busy?'aria-disabled="true"':""}><span class="cardadd-plus" aria-hidden="true">+</span><div class="disp" id="cardTitle">${A.t("Add card")}</div></div>
      ${rd && rd.busy ? `<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${A.esc(A.t(rd.step||"Reading the card…"))}</div>` : ""}
      ${rd && rd.err ? `<div class="rpterr" role="alert">${A.esc(A.t(rd.err))}</div>` : ""}
      <div class="cardaddbtns"><div class="ppedbtns" style="margin-top:0"><button class="optaction" id="cardPhotoGo" ${rd&&rd.busy?"disabled":""}>${A.t("Choose photo")}</button><button class="optaction${typing?" on":""}" id="cardTypeGo" aria-expanded="${typing}">${A.t("Type it")}</button></div></div>
      ${typing ? `<div id="ceSheet" class="cardtype" role="group" aria-label="${A.t("The card's name and number")}">${cardEditBody()}</div>` : ""}
      ${all.length ? dots : ""}
      ${typing ? "" : A.tenRows()}
      ${typing ? "" : `<div style="display:flex;gap:8px;margin-top:10px"><button class="optaction" id="cardClose" style="margin-top:0">${A.t("Done")}</button></div>`}
    </div></div>`; }
  const c=all[ix];
  const bc=c.num ? A.code128SVG(c.num, 70) : "", want=A.cardShow.view || cardViewPref(), view=((want==="photo" && c.photo) || !bc) ? "photo" : "code";
  const br=A.cardBrand(c.name, A.cardChain(c));   // v2.37 (the household's item 3): the programme's colour and name above the barcode
  return `<div class="sheet-bg sheettop" id="cardBg"><div class="sheet" id="cardSheet" data-look="card" role="dialog" aria-labelledby="cardTitle">
    <div class="cardface" id="cardSwipe"><div class="cardband" style="background:${br.bg};color:${br.fg}"><span class="cardband-n" id="cardTitle">${A.esc(c.name)}</span></div>${view==="photo" && c.photo ? `<img src="${A.esc(c.photo)}" alt="${A.esc(A.tf("Photo of the {name} card", { name:c.name }))}" />` : `${bc}<div class="cardnum">${A.esc(A.cardNumFmt(c.num))}</div>`}</div>
    ${(bc && c.photo) ? `<div class="cardhead"><div class="seg"><button data-card-view="code" class="${view==="code"?'on':''}">${A.t("Barcode")}</button><button data-card-view="photo" class="${view==="photo"?'on':''}">${A.t("Photo")}</button></div></div>` : ""}
    ${dots}
    <div class="hint" style="margin-top:2px">${all.length>1 ? A.t("Swipe the card for your other cards, or to add one") : A.t("Swipe the card to add one")}</div>
    <div class="hint" style="margin-top:8px">${A.t("Turn the brightness up if the scanner struggles.")}${bc && !c.photo ? A.t(" If it won't scan, add a photo of the card.") : ""}</div>
    ${A.tenRows()}
    <div style="display:flex;gap:8px;margin-top:10px">${all.length>1 ? `<button class="optaction" id="cardAll" style="margin-top:0;flex:1">${A.t("All cards")}</button>` : ""}<button class="optaction" id="cardEditThis" data-card-edit="${A.esc(c.id)}" style="margin-top:0;flex:1">${A.t("Edit")}</button><button class="optaction" id="cardClose" style="margin-top:0;flex:1">${A.t("Done")}</button></div>
  </div></div>`; }
function cardScan(capture){ A.pickFile({ accept:"image/*", capture:capture?"environment":"" }).then(file=>{ if(file) cardReadPhoto(file); }); }   // attached to the page, for iOS (js/platform.js)
/* the barcode read on the phone itself, where the browser can (BarcodeDetector) — then the photo need not leave the phone */
async function cardBarcodeHere(img){ try{ if(!A.barcodeSupported()) return "";
  const im=new Image(); im.src=img; await im.decode(); const r=await A.detectBarcodes(im);
  return ((r||[]).map(x=>String(x.rawValue||"").replace(/[\s-]+/g,"")).find(x=>/^[0-9]{6,24}$/.test(x))) || ""; }catch(e){ return ""; } }
function cardReadPhoto(file){
  A.cardRead={ busy:true, step:"Preparing the photo…" }; A.render();
  const ctl=(typeof AbortController!=="undefined") ? new AbortController() : null;
  const timer=setTimeout(()=>{ if(ctl) ctl.abort(); }, 45000);   // every wait ends
  let photo="";
  const done=(name, num)=>{ A.cardRead=null; A.cardShow={ add:true };   // v2.37 (item 1): checked in the same drop-down
    A.cardEdit={ id:"", name:String(name||"") || (/^6008/.test(num) ? "Flybuys" : ""), chain:"", num:String(num||""), photo, fromScan:true, inline:true }; A.render(); };
  A.planShrinkImage(file, 1000, 0.85)
    .then(img=>{ photo=img; return cardBarcodeHere(img); })
    .then(here=>{ if(!A.cardRead) return null;
      if(here){ done("", here); return null; }
      A.cardRead.step="Reading the card…"; A.render();
      return A.apiFetch("/api/card", { method:"POST", headers:{ "content-type":"application/json" }, body:JSON.stringify({ image:photo }), signal: ctl ? ctl.signal : undefined })
        .then(r=>r.json().catch(()=>({})).then(j=>({ ok:r.ok, j }))); })
    .then(res=>{ if(!res || !A.cardRead) return; const { ok, j }=res;
      if(!ok){ const c=j && j.code;
        A.cardRead={ err: c==="signin" ? "This phone isn't signed in yet. Check your connection and try again."
          : c==="appcheck" ? "The app couldn't prove it's the real app. Close it completely and open it again."
          : c==="not_configured" ? "Reading cards isn't set up on the server yet — type it in instead."
          : c==="quota" ? "The free reading allowance is used up for today. Type it in, or try tomorrow."
          : c==="busy" ? "The reader is busy. Try again in a minute, or type it in."
          : (c==="bad_image" || c==="too_large") ? "Couldn't use that photo. Try again, closer to the card."
          : c==="vision_model" ? "Photo reading isn't set up on this account — type it in."
          : "Couldn't read that card. Try again, or type it in." }; A.render(); return; }
      if(!j.number && !j.name){ A.cardRead={ err:"No card number in that photo. Try again with the barcode and its number filling more of it, or type it in." }; A.render(); return; }
      done(j.name, j.number); })
    .catch(e=>{ if(A.cardRead){ A.cardRead={ err: navigator.onLine===false ? "No connection. Type the number in, or try again when you're online."
        : (e && e.name==="AbortError") ? "That took too long. Try again, or type it in."
        : "Couldn't use that photo. Try another, or type it in." }; A.render(); } })
    .finally(()=>clearTimeout(timer)); }
/* v2.37 (the household's item 1): the form's body, shown in the card drop-down itself (inline) or in its own sheet */
function cardEditHTML(){ if(A.cardEdit.inline) return "";
  return `<div class="sheet-bg kbpin" id="ceBg"><div class="sheet" id="ceSheet" role="dialog" aria-labelledby="ceTitle">${cardEditBody()}</div></div>`; }
function cardEditBody(){ const e=A.cardEdit;
  return `
    ${(e.inline && !e.fromScan) ? "" : `<div class="disp" id="ceTitle" style="font-weight:800;font-size:17px;margin-bottom:6px">${e.id ? A.t("Edit card") : e.fromScan ? A.t("Check the card") : A.t("Add a card")}</div>`}
    ${e.fromScan ? `<div class="hint" style="text-align:left;margin:0 0 6px">${A.t("Read from the photo — check the name and number, then save.")}</div>` : ""}
    <p class="palabel">${A.t("Name")}</p>
    <input id="ceName" class="cefield" value="${A.esc(e.name)}" placeholder="Flybuys" autocomplete="off" />
    <p class="palabel">${A.t("Card number")}</p>
    <input id="ceNum" class="cefield" value="${A.esc(e.num)}" inputmode="numeric" placeholder="${A.t("The number under the barcode")}" autocomplete="off" />
    ${(()=>{ const ws=A.rcSavedStores(), on=Array.isArray(e.stores)?e.stores:[]; if(!ws.length) return "";   // v2.56 item 8: the shops this card is for
      return `<p class="palabel">${A.t("Shops")}</p><div style="display:flex;flex-wrap:wrap;gap:6px">${ws.map(s=>`<button class="catchip" data-ce-store="${A.esc(s.id)}" aria-pressed="${on.includes(s.id)}" style="${on.includes(s.id)?'background:var(--btn);border-color:var(--btn);color:#fff':''}">${A.esc(s.name)}</button>`).join("")}</div>`; })()}
    ${e.inline ? "" : `<p class="palabel">${A.t("Photo of the card (if the barcode won't scan)")}</p>
    <div style="display:flex;gap:8px;align-items:center">${e.photo ? `<img class="cethumb" src="${A.esc(e.photo)}" alt="" />` : ""}<button class="optaction" id="cePhoto" style="margin-top:0">${A.CAMERA_SVG(16)} ${e.photo ? A.t("New photo") : A.t("Add a photo")}</button>${e.photo ? `<button class="optaction" id="ceNoPhoto" style="margin-top:0">${A.t("Remove")}</button>` : ""}</div>`}
    ${e.busy ? `<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${A.t("Preparing the photo…")}</div>` : ""}
    ${e.err ? `<div class="rpterr" role="alert">${A.esc(A.t(e.err))}</div>` : ""}
    ${e.inline ? "" : `<div class="hint" style="text-align:left">${A.t("Kept on this phone only — never shared with the list or sent anywhere.")}</div>`}
    <div class="ppedbtns">${(e.id && !e.inline) ? `<button class="optaction" id="ceDel">${A.t("Delete")}</button>` : `<button class="optaction" id="ceCancel">${A.t("Cancel")}</button>`}<button class="newlist" id="ceSave">${A.t("Save")}</button></div>`; }
function cardPick(){ A.pickFile({ accept:"image/*" }).then(file=>{ if(!file || !A.cardEdit) return;   // attached to the page, for iOS (js/platform.js)
    A.cardEdit.busy=true; A.cardEdit.err=""; A.render();
    const slow=new Promise((_,rej)=>setTimeout(()=>rej(new Error("slow")), 20000));   // every wait ends
    Promise.race([A.planShrinkImage(file, 1000, 0.85), slow])
      .then(img=>{ if(!A.cardEdit) return; A.cardEdit.busy=false; A.cardEdit.photo=img; delete A.cardEdit.nophoto; A.render(); })
      .catch(()=>{ if(!A.cardEdit) return; A.cardEdit.busy=false; A.cardEdit.err="Couldn't use that photo. Try another."; A.render(); }); }); }
function cardNudgeClear(){ try{ localStorage.removeItem("ml_cardnudge"); }catch(e){} }
function noCardAdd(id){ if(!id) return; const a=A.noCardGet().filter(x=>x!==id); a.push(id); try{ localStorage.setItem("ml_nocard", JSON.stringify(a.slice(-200))); }catch(e){} }
function noCardDrop(ids){ const a=A.noCardGet(), b=a.filter(x=>!(ids||[]).includes(x)); if(b.length!==a.length){ try{ localStorage.setItem("ml_nocard", JSON.stringify(b)); }catch(e){} } }
function wireCards(){
  { const nd=A.app.querySelector("#cardNudgeDone"), nn=A.app.querySelector("#cardNudgeNo"), nv=A.app.querySelector("#cardNudgeNever"), na=A.app.querySelector("#cardNudgeAdd"), nb=A.app.querySelector("#cardNudgeBig");
    if(nd) nd.onclick=()=>{ cardNudgeClear(); A.render(); };
    if(nn) nn.onclick=()=>{ cardNudgeClear(); A.render(); };
    if(nv) nv.onclick=()=>{ try{ localStorage.setItem("ml_cardask","0"); }catch(e){} cardNudgeClear(); A.render(); };
    const nz=A.app.querySelector("#cardNudgeNone"); if(nz) nz.onclick=()=>{ const st=A.activeStore(); if(st) noCardAdd(st.id); cardNudgeClear(); A.render(); };   // v2.72
    if(nb) nb.onclick=()=>{ const c=A.cardHere().c; if(c){ A.cardShow={ id:c.id }; A.render(); } };
    if(na) na.onclick=()=>{ const st=A.activeStore(), k=A.chainOfStore(st && st.name);
      A.cardEdit={ id:"", name:k==="coles" ? "Flybuys" : k==="woolworths" ? "Everyday Rewards" : "", chain:k||"", num:"", photo:"" }; A.render(); };
    A.app.querySelectorAll("[data-card-use]").forEach(b=>b.onclick=()=>{ const st=A.activeStore(); if(!st) return;   // v2.56 item 8: this card is for this shop
      const a=cardsGet(), c=a.find(x=>x.id===b.dataset.cardUse); if(!c) return;
      a.forEach(x=>{ if(x!==c && Array.isArray(x.stores)) x.stores=x.stores.filter(id=>id!==st.id); });   // v3.39: one card per shop — choosing it here unties the one that was wrong
      c.stores=[...new Set([...(Array.isArray(c.stores)?c.stores:[]), st.id])];
      if(!cardsPut(a)){ A.showToast("This phone's storage is full"); return; } noCardDrop([st.id]); A.render(); });
    A.app.querySelectorAll("[data-opt-cardask]").forEach(b=>b.onclick=()=>{ try{ localStorage.setItem("ml_cardask", b.dataset.optCardask); }catch(e){} A.render(); }); }
  const keep=()=>{ const n=A.app.querySelector("#ceName"), u=A.app.querySelector("#ceNum"); if(A.cardEdit){ if(n) A.cardEdit.name=n.value; if(u) A.cardEdit.num=u.value; } };
  A.app.querySelectorAll("[data-card-add]").forEach(b=>b.onclick=()=>{ if(cardsGet().length>=A.CARD_MAX){ A.showToast(A.tf("Up to {n} cards", { n:A.CARD_MAX })); return; } A.cardShow={ add:true }; A.render(); });   // v2.35: the same add panel as the card sheet's
  A.app.querySelectorAll("[data-card-edit]").forEach(b=>b.onclick=()=>{ const c=cardsGet().find(x=>x.id===b.dataset.cardEdit); if(c){ A.cardEdit=Object.assign({ photo:"" }, c); if(A.cardShow){ A.cardEdit._back=A.cardShow; A.cardShow=null; } A.render(); } });   // v3.03: from the card sheet, it comes back there after
  A.app.querySelectorAll("[data-card-open]").forEach(b=>b.onclick=()=>{ A.cardShow={ id:b.dataset.cardOpen }; A.render(); });
  { const og=A.app.querySelector("#optCardsGrid"); if(og) og.onclick=()=>{ A.cardShow={ grid:true }; A.render(); }; }   // v3.03: Settings › Show all cards
  if(A.cardEdit){
    ["#ceName","#ceNum"].forEach(s=>{ const f=A.app.querySelector(s); if(f) f.oninput=keep; });   // no re-render while typing
    const ph=A.app.querySelector("#cePhoto"); if(ph) ph.onclick=()=>{ keep(); cardPick(); };
    A.app.querySelectorAll("[data-ce-store]").forEach(b=>b.onclick=()=>{ keep(); const id=b.dataset.ceStore, cur=Array.isArray(A.cardEdit.stores)?A.cardEdit.stores:[];   // v2.56 item 8
      A.cardEdit.stores = cur.includes(id) ? cur.filter(x=>x!==id) : [...cur, id]; renderCardEdit(); });
    const np=A.app.querySelector("#ceNoPhoto"); if(np) np.onclick=()=>{ keep(); A.cardEdit.photo=""; A.cardEdit.nophoto=1; renderCardEdit(); };
    const close=()=>{ const back=A.cardEdit && A.cardEdit._back; A.cardEdit=null; if(back) A.cardShow=back; A.render(); };   // v2.37: cardShow is untouched, so an inline Cancel stays on the add panel; v3.03: an edit opened from the card sheet goes back there
    const cc=A.app.querySelector("#ceCancel"); if(cc) cc.onclick=close;
    const bg=A.app.querySelector("#ceBg"); if(bg) bg.onclick=e=>{ if(e.target===bg && !A.cardEdit.busy) close(); };
    const dl=A.app.querySelector("#ceDel"); if(dl) dl.onclick=()=>{ const back=A.cardEdit._back; cardsPut(cardsGet().filter(x=>x.id!==A.cardEdit.id)); A.cardEdit=null;
      if(back) A.cardShow = cardsGet().length ? { grid:true } : null; A.render(); };   // v3.03: after a Delete from the card sheet, My cards
    const sv=A.app.querySelector("#ceSave"); if(sv) sv.onclick=()=>{ keep(); const e=A.cardEdit, num=String(e.num||"").replace(/\s+/g,"");
      if(!e.name.trim()){ e.err="Give the card a name."; A.render(); return; }
      if(!num && !e.photo && !(e.id && !e.nophoto && A.cardPhKept(e.id))){ e.err="Add the card's number, or a photo of it."; A.render(); return; }
      if(num && !A.code128SVG(num)){ e.err="That number has characters a barcode can't carry. Check it, or add a photo instead."; A.render(); return; }
      const c={ id:e.id || ("c"+Date.now().toString(36)), name:e.name.trim().slice(0,40), chain:A.cardChainOf(e.name, num) || e.chain || "", num, photo:e.photo||"" };   // v2.35: worked out, not asked
      if(e.nophoto && !c.photo) c.nophoto=1;   // v4.11: taken off with Remove
      if(Array.isArray(e.stores) && e.stores.length) c.stores=e.stores.slice();   // v2.56 item 8: the shops it is for
      const a=cardsGet(), i=a.findIndex(x=>x.id===c.id);
      if(i<0 && !A.cardRoom(a)){ e.err=A.tf("Up to {n} cards", { n:A.CARD_MAX }); A.render(); return; }   // v3.04: refused with a word, never trimmed away by cardsPut
      if(i>=0) a[i]=c; else a.push(c);
      if(!cardsPut(a)){ e.err="This phone's storage is full — try without the photo."; A.render(); return; }
      if(c.stores) noCardDrop(c.stores);   // v2.72: a card for a shop undoes its "No card at this shop"
      if(e.inline){ A.cardEdit=null; A.cardShow={ id:c.id }; A.render(); return; }   // v2.37 (item 1): show the new card with its band
      close(); }; }
  if(A.cardShow && !A.app.querySelector("#cardSheet")) A.cardShow=null;   // its card was deleted: nothing to show, nothing to come back later
  if(A.cardShow){
    const close=()=>{ A.cardShow=null; A.cardRead=null; if(A.cardEdit && A.cardEdit.inline) A.cardEdit=null; A.render(); };   // v2.37: an inline form goes with it
    const d=A.app.querySelector("#cardClose"); if(d) d.onclick=close;
    const bg=A.app.querySelector("#cardBg"); if(bg) bg.onclick=e=>{ if(e.target===bg) close(); };
    A.app.querySelectorAll("[data-card-pick]").forEach(b=>b.onclick=()=>{ const tl=b.closest(".cardtile"); if(tl && tl._noClick){ tl._noClick=false; return; }   // v3.13: not after a drag
      if(A.cardEdit && A.cardEdit.inline) A.cardEdit=null; A.cardShow={ id:b.dataset.cardPick }; A.render(); });
    /* v3.13: hold a card in the grid, then move, to drag it to a new place (v2.57's tile drag, as for Regulars); release stores
       the new order — the order everywhere (the dots, the swipe, "first match" for a shop). A quick tap still shows the card;
       in edit mode the earlier / later buttons still work. */
    A.app.querySelectorAll(".cardgrid .cardtile[data-card-id]").forEach(tile=>{ if(tile._w) return; tile._w=1; let down=null, drag=null;   // v3.14: wired once (renderCardEdit re-runs wireCards)
      tile.oncontextmenu=e=>e.preventDefault();
      tile.addEventListener("pointerdown", e=>{ tile._noClick=false; if(e.target.closest(".cardtile-tools")) return; A.pressStart(); down={ x:e.clientX, y:e.clientY }; });
      tile.addEventListener("pointermove", e=>{ if(!down) return; const dx=e.clientX-down.x, dy=e.clientY-down.y;
        if(!drag){ if(!A.longFired || Math.hypot(dx,dy)<=8) return;
          drag=A.tileDragStart(tile, e, tile.parentElement, ".cardtile[data-card-id]", els=>{ const all=cardsGet(), byId=new Map(all.map(c=>[c.id, c]));
            const a=els.map(el=>byId.get(el.dataset.cardId)).filter(Boolean);
            if(a.length!==all.length || a.every((x,k)=>x===all[k])) return;
            if(!cardsPut(a)){ A.showToast("This phone's storage is full"); return; } A.render(); });
          if(!drag){ down=null; return; } }
        A.tileDragMove(drag, e, dx, dy); });
      tile.addEventListener("touchmove", e=>{ if(down && A.longFired) e.preventDefault(); }, { passive:false });
      const end=commit=>{ A.pressCancel(); const was=down; down=null;
        if(drag){ const d=drag; drag=null; A.tileDragEnd(d, commit); tile._noClick=true; return; }
        if(was && A.longFired) tile._noClick=true; };
      tile.addEventListener("pointerup", ()=>end(true)); tile.addEventListener("pointercancel", ()=>end(false)); });
    const ca=A.app.querySelector("#cardAll"); if(ca) ca.onclick=()=>{ A.cardShow={ grid:true }; A.render(); };   // v3.03: My cards
    const ge=A.app.querySelector("#cardGridEdit"); if(ge) ge.onclick=()=>{ A.cardShow.edit=!A.cardShow.edit; A.render(); };
    A.app.querySelectorAll("[data-card-mv]").forEach(b=>b.onclick=()=>{ const [id, d]=b.dataset.cardMv.split("|"), all=cardsGet(), a=A.cardMove(all, id, +d);
      if(a.every((x,k)=>x===all[k])) return;
      if(!cardsPut(a)){ A.showToast("This phone's storage is full"); return; } A.render(); });   // v3.03: the stored order is the order everywhere
    /* v2.34 a swipe left or right moves between the cards */
    const sw=A.app.querySelector("#cardSwipe"); if(sw && !sw._w){ sw._w=1; let x0=null;   // v3.14: wired once
      /* v2.35: the add panel is one more place along; v2.37 (item 2): the add panel is first, before the first card. Barcode/Photo is kept from card to card */
      const go=d=>{ const all=cardsGet(), n=all.length+1; let p=A.cardShow.add ? 0 : all.findIndex(x=>x.id===A.cardShow.id)+1; if(p<=0 && !A.cardShow.add) p=1;
        p=(p+d+n)%n; A.cardShow = p===0 ? { add:true, view:A.cardShow.view } : { id:all[p-1].id, view:A.cardShow.view }; A.cardRead=null; A.render(); };
      sw.addEventListener("touchstart", e=>{ x0=e.touches[0].clientX; }, { passive:true });
      sw.addEventListener("touchend", e=>{ if(x0===null) return; const dx=e.changedTouches[0].clientX-x0; x0=null; if(Math.abs(dx)>=50) go(dx<0 ? 1 : -1); }, { passive:true }); }
    A.app.querySelectorAll("[data-card-view]").forEach(b=>b.onclick=()=>{ A.cardShow.view=b.dataset.cardView; try{ localStorage.setItem("ml_cardview", b.dataset.cardView); }catch(e){} A.render(); });
    A.app.querySelectorAll("[data-card-addpanel]").forEach(b=>b.onclick=()=>{ if(A.cardEdit && A.cardEdit.inline) A.cardEdit=null; A.cardShow={ add:true, view:A.cardShow.view }; A.render(); });
    /* v2.36 (the household's item 2): the "+ Add a card" tile itself takes the photo (the camera); Choose a photo picks one */
    const sg=A.app.querySelector("#cardSwipe.cardadd"); if(sg){ const go=()=>{ if(!(A.cardRead && A.cardRead.busy)) cardScan(true); };
      sg.onclick=go; sg.onkeydown=e=>{ if(e.key==="Enter" || e.key===" "){ e.preventDefault(); go(); } }; }
    const pg=A.app.querySelector("#cardPhotoGo"); if(pg) pg.onclick=()=>cardScan(false);
    const tg=A.app.querySelector("#cardTypeGo"); if(tg) tg.onclick=()=>{ if(cardsGet().length>=A.CARD_MAX){ A.showToast(A.tf("Up to {n} cards", { n:A.CARD_MAX })); return; } A.cardRead=null;
      A.cardShow={ add:true, view:A.cardShow.view }; A.cardEdit={ id:"", name:"", chain:"", num:"", photo:"", inline:true }; A.render();   // v2.37 (item 1): in the same drop-down
      const f=A.app.querySelector("#ceName"); if(f) f.focus(); }; } }   // inside the tap, so iOS raises the keyboard
/* ==== end of the gathered functions ==== */


/* start-up: the initial values that read the phone or the app, and the loose statements, in their original order */
export function boot(app){ A = app;
}

export { cardEditHTML, cardShowHTML, cardsGet, cardsPut, wireCards };
