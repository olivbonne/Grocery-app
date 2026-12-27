/* Market List — two At home sheets (v3.28): what we spend, what's in the fridge (occasions left in v3.96). Moved from js/app.js (its lines 33–137) by .claude/tools/lookmove.js, statement for
   statement, in the same order. What it needs from the app comes through A — one object (HOMESHEETS_APP) the app hands to
   boot(A) at the very point of start-up where this code used to run. Its getters reach the app's own bindings (A.render,
   A.state, A.t…), so values are read when used. Names the app assigns have a setter here (set_<name>), because an
   imported binding cannot be assigned. */
let A = null;   // the app's side: set by boot() before anything here runs
/* ==== gathered by .claude/tools/gather.js: 12 functions (moved here unchanged; declarations are hoisted) ==== */
function fridgeSheet(){
  const head=`<div class="disp" style="font-weight:800;font-size:17px;margin-bottom:4px">${A.FRIDGE_SVG(18)} ${A.t("In the photo")}</div>`;
  if(A.fridge.busy) return `<div class="sheet-bg kbpin" id="frBg"><div class="sheet" id="fridgeSheet">${head}
    <div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${A.esc(A.t(A.fridge.step||"Looking at the photo…"))}</div>
    <div class="rcnote" style="text-align:center">${A.t("This usually takes 5–20 seconds.")}</div></div></div>`;
  if(A.fridge.err || !A.fridge.rows) return `<div class="sheet-bg kbpin" id="frBg"><div class="sheet" id="fridgeSheet">${head}
    <div style="padding:6px 2px 16px;color:var(--text);font-weight:600;line-height:1.5">${A.esc(A.t(A.fridge.err||"Couldn't read that photo."))}</div>
    ${A.fridge.why ? `<div class="hint" style="text-align:left;margin:-8px 2px 12px">${A.t("Reason:")} ${A.esc(A.fridge.why)}</div>` : ""}
    <button class="optaction" id="frOk">${A.t("OK")}</button></div></div>`;
  const n=A.fridge.rows.filter(R=>R.on).length;
  const none=!A.fridge.rows.length && !A.fridge.also.length;
  return `<div class="sheet-bg kbpin" id="frBg"><div class="sheet" id="fridgeSheet">
  ${head}
  ${none ? `<div style="padding:6px 2px 16px;color:var(--text);font-weight:600;line-height:1.5">${A.t("Nothing recognised. Try a closer photo, in good light.")}</div>` : ""}
  ${A.fridge.rows.length ? `<p class="palabel">${A.t("On your list — you have these")}</p>
  <div class="rclines">${A.fridge.rows.map((R,i)=>`<div class="rcrow${R.on?"":" off"}">
     <button class="smartcheck ${R.on?"on":""}" data-frkeep="${i}" role="checkbox" aria-checked="${R.on?"true":"false"}" aria-label="${A.esc(R.name)}">✓</button>
     <div class="rcmid"><b>${A.esc(R.name)}</b>${R.note?` · ${A.esc(R.note)}`:""}<span class="rcraw">${A.esc(R.seen)}</span></div></div>`).join("")}</div>` : ""}
  ${A.fridge.also.length ? `<p class="palabel">${A.t("Also seen")}</p>
  <div class="frseen" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">${A.fridge.also.map(a=>`<span class="basub" style="margin-left:0;font-size:12px">${A.esc(a)}</span>`).join("")}</div>` : ""}
  <div class="ppedbtns"><button class="optaction" id="frClose">${A.t("Close")}</button><button class="newlist" id="frTake" ${n?"":"disabled"}>${A.tf("Take {n} off the list", { n })}</button></div>
</div></div>`; }
function fridgeTake(){ if(!A.fridge || !A.fridge.rows) return;
  const ids=new Set(A.fridge.rows.filter(R=>R.on).map(R=>R.id)); let n=0;
  /* a removal like an item's Delete: off the list only — no sweep, no Regular, no purchase recorded */
  (A.state.items||[]).forEach(i=>{ if(ids.has(i.id) && !i.checked){ A.histLog("rm", i.name); n++; } });
  A.state.items=(A.state.items||[]).filter(i=>!(ids.has(i.id) && !i.checked));
  A.fridge=null; if(n) A.save(); A.render();
  if(n) A.showToast(A.tf("Took {n} off the list — you have them", { n })); }
function wireFridge(){
  const close=()=>{ A.fridge=null; A.render(); };
  const bg=A.app.querySelector("#frBg"); if(bg) bg.onclick=e=>{ if(e.target===bg) close(); };
  ["#frOk","#frClose"].forEach(id=>{ const b=A.app.querySelector(id); if(b) b.onclick=close; });
  const tk=A.app.querySelector("#frTake"); if(tk) tk.onclick=fridgeTake;
  A.app.querySelectorAll("[data-frkeep]").forEach(b=>{ b.onclick=()=>{ const R=A.fridge && A.fridge.rows && A.fridge.rows[+b.dataset.frkeep]; if(R){ R.on=!R.on; A.render(); } }; }); }
function spendAll(){ const log = Array.isArray(A.state.spend) ? A.state.spend : [];
  /* v3.19: a shelf price from the feed (f:1) is not a purchase — never counted as spending */
  const P = {}; for(const [k, recs] of Object.entries(A.state.prices || {})){ const a = Array.isArray(recs) ? recs.filter(r => !(r && r.f)) : []; if(a.length) P[k] = a; }
  return log.concat(A.spendFromPrices(P, log, k => (A.knownEntry(k) || {}).cat || A.guessCat(k) || "others")); }
function spendMonthName(m, year){ const [y, mo] = String(m).split("-").map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString(A.dateLoc(), year ? { month:"long", year:"numeric" } : { month:"long" }); }
function spendSheetHTML(){ const all = spendAll(), months = A.spendMonths(all).slice(0, 12);
  const m = (A.spendM && months.includes(A.spendM)) ? A.spendM : (months[0] || A.monthKey(A.dayKey(new Date())));
  const s = A.spendMonth(all, m), p = A.spendMonth(all, A.prevMonth(m)), about = s.est ? A.t("about") + " " : "";
  const bar = (v, max, col) => `<span class="sp-bar" aria-hidden="true"><span style="width:${max > 0 ? Math.max(3, Math.round(v / max * 100)) : 0}%${col ? `;background:${col}` : ""}"></span></span>`;
  const vs = (s.n && p.n) ? ` · ${A.tf(s.tot >= p.tot ? "{x} more than {m}" : "{x} less than {m}", { x:A.priceMoney(Math.abs(s.tot - p.tot)), m:spendMonthName(p.month) })}` : "";
  /* categories as shown: one whose category is gone counts under Others (catShown), merged */
  const cm = {}; for(const x of s.cats){ const id = A.catShown(x.cat); cm[id] = (cm[id] || 0) + x.tot; }
  const cats = Object.entries(cm).map(([id, tot]) => ({ id, tot:Math.round(tot * 100) / 100 })).sort((a, b) => b.tot - a.tot);
  const body = s.n ? `
    <div class="sptot" role="status"><b>${about}${A.priceMoney(s.tot)}</b> ${A.tf("in {m}", { m:A.esc(spendMonthName(m, true)) })} · ${s.n === 1 ? A.t("1 receipt") : A.tf("{n} receipts", { n:s.n })}${vs}</div>
    <div class="elsehd">${A.t("By store")}</div>
    <div class="sprows">${s.stores.map(x => `<div class="sprow"><span class="sp-n">${A.esc(x.sn)}<span class="sp-s">${x.n === 1 ? A.t("1 receipt") : A.tf("{n} receipts", { n:x.n })}</span></span>${bar(x.tot, s.stores[0].tot)}<span class="sp-p">${A.priceMoney(x.tot)}</span></div>`).join("")}</div>
    ${cats.length ? `<div class="elsehd">${A.t("By category")}</div>
    <div class="sprows">${cats.map(x => { const c = A.CAT(x.id); return `<div class="sprow" data-spcat="${A.esc(x.id)}"><span class="sp-n"><span class="sp-c">${A.catIcon(c, 16)}<span>${A.esc(A.catLabel(c))}</span></span></span>${bar(x.tot, cats[0].tot, A.autoShade("cat", c.color))}<span class="sp-p">${A.priceMoney(x.tot)}</span></div>`; }).join("")}</div>` : ""}
    <div class="hint" style="text-align:left;margin:10px 0 0">${A.t("What was paid is each receipt's total; the categories add up its lines.")}${s.est ? " " + A.t("Receipts read before v2.24 are estimated from the price memory.") : ""}</div>`
    : `<div class="hint" style="text-align:left">${months.length ? A.t("No receipts this month.") : A.t("Nothing yet. Read a receipt after a shop and what you spend adds up here — by month, by store and by category.")}</div>`;
  return `<div class="sheet-bg" id="spendBg"><div class="sheet" id="spendSheet" role="dialog" aria-labelledby="spendTitle">
    <div class="disp" id="spendTitle" style="font-weight:800;font-size:17px;margin-bottom:8px">${A.t("What we spend")}</div>
    ${months.length > 1 ? `<div class="spmonths">${months.map(x => `<button class="storechip ${x === m ? "on" : ""}" data-spend-m="${x}" aria-pressed="${x === m}">${A.esc(spendMonthName(x))}</button>`).join("")}</div>` : ""}
    ${body}
    <div style="display:flex;gap:8px;margin-top:12px"><button class="optaction" id="spendClose" style="margin-top:0">${A.t("Close")}</button></div>
  </div></div>`; }
function wireSpend(){
  const o = A.app.querySelector("#optSpend"); if(o) o.onclick = () => { A.spendOpen = true; A.spendM = ""; A.render(); };
  A.app.querySelectorAll("[data-spend-m]").forEach(b => b.onclick = () => { A.spendM = b.dataset.spendM; A.renderOnly("spendSheet", spendSheetHTML, wireSpend); });   // v3.15 (H4)
  const c = A.app.querySelector("#spendClose"); if(c) c.onclick = () => { A.spendOpen = false; A.render(); };
  const bg = A.app.querySelector("#spendBg"); if(bg) bg.onclick = e => { if(e.target === bg){ A.spendOpen = false; A.render(); } };
}
/* ==== end of the gathered functions ==== */


/* start-up: the initial values that read the phone or the app, and the loose statements, in their original order */
export function boot(app){ A = app;
}

export { fridgeSheet, spendSheetHTML, wireFridge, wireSpend };
