/* Market List — reading a receipt (v3.28): the receipt sheet and its steps. Moved from js/app.js (its lines 31–127) by .claude/tools/lookmove.js, statement for
   statement, in the same order. What it needs from the app comes through A — one object (RECEIPTUI_APP) the app hands to
   boot(A) at the very point of start-up where this code used to run. Its getters reach the app's own bindings (A.render,
   A.state, A.t…), so values are read when used. Names the app assigns have a setter here (set_<name>), because an
   imported binding cannot be assigned. */
let A = null;   // the app's side: set by boot() before anything here runs
/* ==== gathered by .claude/tools/gather.js: 9 functions (moved here unchanged; declarations are hoisted) ==== */
function renderRcpt(){ A.renderOnly("rcSheet", rcptSheet, wireRcptSheet); }
/* v2.72: a line's unit price — per kilo / litre from its weight (the printed one preferred when it agrees), else the
   reader's printed one, else per item: price / qty. */
function rcUnit(L){ const pr=+L.price||0, w=A.priceAmt(L.weight), rp=String(L.per||""), ru=+L.unit||0;
  if(w){ if(ru>0 && rp===w.per) return { u:Math.round(ru*100)/100, per:rp }; return { u:Math.round(pr/w.amt*100)/100, per:w.per }; }
  if(ru>0 && (rp==="kg"||rp==="l"||rp==="each")) return { u:Math.round(ru*100)/100, per:rp };
  return { u:Math.round(pr/Math.max(1, +L.qty||1)*100)/100, per:"each" }; }
function rcUnitTxt(L){ const x=rcUnit(L); return x.per==="each" ? A.tf("{x} each", { x:A.priceMoney(x.u) }) : A.priceMoney(x.u)+(x.per==="kg"?"/kg":"/L"); }
function rcSave(){ if(!A.rcpt || !A.rcpt.lines) return;
  const prev=A.snapState();   // v3.17: undoable
  /* v2.72: a shop the receipt names that the list does not have joins the list's shops — unpinned (the receipt may be
     read at home), and without changing which shop is selected */
  if(A.rcpt.store && A.rcpt.store.id==="" && String(A.rcpt.store.name||"").trim()){ const nm=String(A.rcpt.store.name).trim();
    A.rcpt.store=A.receiptShop(nm, true); }   // v4.11: under its chain, or as a shop that is only from receipts
  else if(A.rcpt.store && A.rcpt.store.id) A.rcpt.store.id=A.pickKey(A.rcpt.store.id);
  const used=new Set(); let n=0, m=0; const at=Date.now();   // v2.49 not "t": that name is the translation function
  for(const L of A.rcpt.lines){ const nm=String(L.name||"").trim(); if(!L.keep || !nm || !isFinite(L.price)) continue;
    const un=rcUnit(L), rec={ p:Math.round(L.price*100)/100, s:A.rcpt.store.id||"", sn:A.rcpt.store.name||"", l:A.rcpt.place||"", d:A.rcpt.date, q:L.qty||1, w:L.weight||"", t:at, u:un.u, per:un.per };
    const nk=A.noteKey(L.note); if(nk) rec.n=nk;
    A.priceRecord(nm, rec); n++;   // v2.32 l: the shop's suburb, from the receipt. v2.72: n++ was inside this comment, so the toast said 0
    /* the name may have been corrected in the sheet, so match again on what was saved */
    const it=A.rcMatchItem(nm, used); if(it){ used.add(it.id); it.checked=true; it.checkedBy=A.me; it.checkedAt=at; it.checkedStore=A.rcpt.store.id||""; A.markDirty(it.id); m++; } }
  /* v2.20: a receipt from a member chain that shows the member discount uses up that period's 10% */
  let tenMsg = ""; { const k = A.chainOfStore((A.rcpt.store && A.rcpt.store.name) || A.rcpt.detected), m = A.memb();
    if(k && m[k].on && A.discountSeen(A.rcpt.discounts, k)){ const p = A.membMark(m, k, true, new Date(A.rcpt.date + "T12:00:00")); A.state.memb = m; tenMsg = " · " + A.tf("{chain} {pct}% used for {m}", { chain:A.CHAINS[k].short, pct:m[k].pct, m:A.monthName(p) }); } }
  /* v2.24 R20: the receipt, for "What we spend" — under the same time its prices were saved with, so the rebuild from the
     price memory never counts it twice */
  { const se = A.spendEntry({ t:at, d:A.rcpt.date, s:(A.rcpt.store && A.rcpt.store.id) || "", sn:(A.rcpt.store && A.rcpt.store.name) || "", total:A.rcpt.total,
      lines:A.rcpt.lines.filter(L => L.keep && String(L.name || "").trim() && isFinite(L.price)).map(L => ({ price:+L.price, cat:L.cat })), discounts:A.rcpt.discounts });
    if(se.tot > 0) A.state.spend = A.spendLog(A.state.spend, se, A.SPEND_MAX); }
  sharedContribute(A.rcpt);   // v2.47: after the prices are saved
  A.rcptNudgeClear(); lastCartClear(); A.save(); A.rcpt=null; A.render(); A.showUndo(prev, (n===1 ? A.tf("Saved 1 price", {}) : A.tf("Saved {n} prices", { n })) + (m ? " · " + A.tf("ticked off {n}", { n:m }) : "") + tenMsg); }
function sharedContribute(r){ if(!r || !r.lines || !A.sharePxOn() || !A.shareEmailAcct() || !A.db) return;
  const chain=A.shareChain((r.store && r.store.name) || ""); if(!chain) return;
  const uidN=A._auth.currentUser.uid; let n=0;
  for(const L of r.lines){ if(n>=40) break; const nm=String(L.name||"").trim(); if(!L.keep || !nm || !isFinite(L.price)) continue;
    const key=A.sharedKey(chain, A.priceKey(nm)); if(!key) continue;
    const p=Math.round((Math.round(L.price*100)/100) / Math.max(1, +L.qty || 1) * 100) / 100; if(!(p>0)) continue; n++;
    try{ A.put(A.ref("shared", key), { by:{ [uidN]:{ p, d:Date.now() } } }, true).catch(()=>{}); }catch(e){} } }
function lastCartClear(){ try{ localStorage.removeItem("ml_lastcart"); }catch(e){} }
function rcCartSummary(){ const cart=A.rcpt.cart, took=new Set(A.rcpt.lines.filter(L=>L.keep && L.cart!==null && L.cart!==undefined).map(L=>L.cart));
  const miss=cart.filter((c,k)=>!took.has(k)), guess=A.rcpt.lines.filter(L=>L.keep && L.how==="order").length;
  return `<div class="rccartsum" role="status"><b>${A.tf(cart.length===1?"{a} of {b} ticked item found on the receipt":"{a} of {b} ticked items found on the receipt", { a:cart.length-miss.length, b:cart.length })}</b>${guess?` · ${A.tf("{n} matched by the order you ticked them — check those", { n:guess })}`:""}
    ${miss.length?`<div class="rcmiss">${A.t("Ticked but not on the receipt:")} ${miss.map(c=>A.esc(c.name)).join(", ")}</div>`:""}</div>`; }
function rcptSheet(){
  const head=`<div class="disp" style="font-weight:800;font-size:17px;margin-bottom:4px">${A.CAMERA_SVG(18)} ${A.t("Receipt")}</div>`;
  if(A.rcpt.busy) return `<div class="sheet-bg kbpin" id="rcBg"><div class="sheet" id="rcSheet">${head}
    <div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${A.esc(A.t(A.rcpt.step||"Reading the receipt…"))}</div>
    <div class="rcnote" style="text-align:center">${A.t("This usually takes 5–20 seconds.")}</div></div></div>`;
  if(A.rcpt.err || !A.rcpt.lines) return `<div class="sheet-bg kbpin" id="rcBg"><div class="sheet" id="rcSheet">${head}
    <div style="padding:6px 2px 16px;color:var(--text);font-weight:600;line-height:1.5">${A.esc(A.t(A.rcpt.err||"Couldn't read that receipt."))}</div>
    ${A.rcpt.why ? `<div class="hint" style="text-align:left;margin:-8px 2px 12px">${A.t("Reason:")} ${A.esc(A.rcpt.why)}</div>` : ""}
    <button class="optaction" id="rcOk">${A.t("OK")}</button></div></div>`;
  const keptL=A.rcpt.lines.filter(L=>L.keep), kept=keptL.length, sumKept=Math.round(keptL.reduce((a,L)=>a+(+L.price||0),0)*100)/100;
  const stores=A.rcSavedStores();
  const chips=stores.map(s=>`<button data-rcstore="${A.esc(s.id)}" class="${A.sameShop(A.rcpt.store.id, s.id)?'on':''}">${A.esc(s.name)}</button>`).join("")
    + (A.rcpt.store.id && !stores.some(s=>A.sameShop(s.id, A.rcpt.store.id)) ? `<button data-rcstore="${A.esc(A.rcpt.store.id)}" class="on">${A.esc(A.rcpt.store.name)}</button>` : "")
    + ((A.rcpt.detected && A.rcpt.store.id==="") ? `<button data-rcstore="" class="on">${A.esc(A.rcpt.detected)}</button>` : "");
  return `<div class="sheet-bg kbpin" id="rcBg"><div class="sheet" id="rcSheet">
  ${head}
  <div class="rcnote">${A.t("Check the names. The app remembers each price for this store and ticks off what's on your list.")}</div>
  <p class="palabel">${A.t("Store")}</p>
  <div class="slotseg rcstores">${chips}</div>${A.rcpt.detected && A.rcpt.store.name && A.rcpt.detected.toLowerCase()!==A.rcpt.store.name.toLowerCase() ? `<div class="hint rcunder">${A.esc(A.tf("The receipt says {x}. It goes under {y}.", { x:A.rcpt.detected, y:A.rcpt.store.name }))}</div>` : ""}
  <div class="rcmeta"><label for="rcDate">${A.t("Date")}</label><input id="rcDate" type="date" value="${A.esc(A.rcpt.date)}" /></div>
  <div class="rcsum"><b>${A.tf("Total on the receipt: {x}", { x:A.rcpt.total ? A.priceMoney(A.rcpt.total) : A.t("not read") })}</b><br>${kept===1?A.tf("{n} item kept",{ n:kept }):A.tf("{n} items kept",{ n:kept })} · ${A.priceMoney(sumKept)}${(()=>{ const d=(A.rcpt.discounts||[]).reduce((a,x)=>a+((+x.amount>0)?+x.amount:0),0); return d>0 ? ` · ${A.t("discounts")} −${A.priceMoney(d)}` : ""; })()}${A.rcpt.total && Math.abs(A.rcpt.total-sumKept)>0.05 ? ` · ${A.priceMoney(Math.abs(A.rcpt.total-sumKept))} ${A.rcpt.total>sumKept?A.t("not in the lines read"):A.t("more than the total")}` : ""}</div>
  ${(A.rcpt.cart && A.rcpt.cart.length) ? rcCartSummary() : ""}<div class="rclines">${A.rcpt.lines.map((L,i)=>`<div class="rcrow${L.keep?"":" off"}">
     <button class="smartcheck ${L.keep?"on":""}" data-rckeep="${i}" role="checkbox" aria-checked="${L.keep?"true":"false"}" aria-label="${A.esc(A.tf(L.keep?"Leave out {name}":"Keep {name}", { name:L.name }))}">✓</button>
     <div class="rcmid"><input class="rcname" data-rcname="${i}" value="${A.esc(L.name)}" aria-label="${A.tf("Item {n}", { n:i+1 })}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" />
       <span class="rcraw">${A.esc(L.raw)}${L.note?` · ${A.esc(L.note)}`:""}${L.qty>1?` · ${L.qty}×`:""}${L.weight?` · ${A.esc(L.weight)}`:""} · ${A.esc(rcUnitTxt(L))}${L.match?` · <b>${A.t("on your list")}</b>`:""}</span>${(A.rcpt.cart && A.rcpt.cart.length && L.keep) ? `<select class="rccart${L.how==="order"?" guess":""}" data-rccart="${i}" aria-label="${A.tf("Which ticked item is line {n}", { n:i+1 })}"><option value="">${A.t("Not from the cart")}</option>${A.rcpt.cart.map((c,k)=>`<option value="${k}"${L.cart===k?" selected":""}>${k+1}. ${A.esc(c.name)}${c.weight?` · ${A.esc((+c.qty||1)>1?c.qty+"× "+c.weight:c.weight)}`:((+c.qty||1)>1?` · ${+c.qty}×`:"")}${c.note?` · ${A.esc(c.note)}`:""}</option>`).join("")}</select>${L.how==="order"?`<span class="rcguess">${A.t("Matched by the order you ticked — check")}</span>`:""}` : ""}</div>
     <span class="rcprice">${A.priceMoney(L.price)}</span></div>`).join("")}</div>
  <div class="ppedbtns"><button class="optaction" id="rcCancel">${A.t("Cancel")}</button><button class="newlist" id="rcSaveBtn">${kept===1?A.tf("Save {n} price",{ n:kept }):A.tf("Save {n} prices",{ n:kept })}</button></div>
</div></div>`; }
function wireRcptSheet(){
  const close=()=>{ A.rcpt=null; A.render(); };
  const bg=A.app.querySelector("#rcBg"); if(bg) bg.onclick=e=>{ if(e.target===bg) close(); };
  const ok=A.app.querySelector("#rcOk"); if(ok) ok.onclick=close;
  const cc=A.app.querySelector("#rcCancel"); if(cc) cc.onclick=close;
  if(!A.rcpt || !A.rcpt.lines) return;
  A.app.querySelectorAll("[data-rcstore]").forEach(b=>{ b.onclick=()=>{ const id=b.dataset.rcstore;
    if(!id){ A.rcpt.store={ id:"", name:A.rcpt.detected }; renderRcpt(); return; }
    const s=A.rcSavedStores().find(x=>x.id===id); if(s){ A.rcpt.store={ id:s.id, name:s.name }; renderRcpt(); } }; });
  const dt=A.app.querySelector("#rcDate"); if(dt) dt.onchange=()=>{ if(/^\d{4}-\d{2}-\d{2}$/.test(dt.value)) A.rcpt.date=dt.value; };   // no re-render
  A.app.querySelectorAll("[data-rckeep]").forEach(b=>{ b.onclick=()=>{ const L=A.rcpt.lines[+b.dataset.rckeep]; if(L){ L.keep=!L.keep; renderRcpt(); } }; });
  A.app.querySelectorAll("[data-rcname]").forEach(inp=>{ inp.oninput=()=>{ const L=A.rcpt.lines[+inp.dataset.rcname]; if(L) L.name=inp.value; }; });   // no re-render: keep focus while typing (v1.45)
  /* v2.31: choosing which ticked item a line is — one item per line, so a line that had it gives it up */
  A.app.querySelectorAll("[data-rccart]").forEach(s=>{ s.onchange=()=>{ const L=A.rcpt.lines[+s.dataset.rccart]; if(!L) return;
    const k=s.value==="" ? null : +s.value;
    /* v2.72: the note follows the pairing too, and the reader's comes back on unpair */
    /* v2.73: an item takes up to its quantity of lines; past that, the line that had it longest gives it up */
    if(k!==null){ const others=A.rcpt.lines.filter(M=>M!==L && M.cart===k), capK=Math.max(1, Math.floor(+A.rcpt.cart[k].qty||1));
      others.slice(0, Math.max(0, others.length-capK+1)).forEach(M=>{ M.cart=null; M.how=""; M.name=M.read||M.name; if(M.readNote!==undefined) M.note=M.readNote; }); }
    if(L.readNote===undefined) L.readNote=L.note||"";
    L.cart=k; L.how=k===null ? "" : "you"; L.name=k===null ? (L.read||L.name) : A.rcpt.cart[k].name; L.note=k===null ? L.readNote : (A.rcpt.cart[k].note||""); renderRcpt(); }; });
  const sv=A.app.querySelector("#rcSaveBtn"); if(sv) sv.onclick=rcSave;
}
/* ==== end of the gathered functions ==== */


/* start-up: the initial values that read the phone or the app, and the loose statements, in their original order */
export function boot(app){ A = app;
}

export { rcptSheet, wireRcptSheet };
