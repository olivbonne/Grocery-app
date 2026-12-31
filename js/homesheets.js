/* Market List — an At home sheet (v3.28): what we spend (occasions left in v3.96, the fridge in v4.10: js/missing.js). Moved from js/app.js (its lines 33–137) by .claude/tools/lookmove.js, statement for
   statement, in the same order. What it needs from the app comes through A — one object (HOMESHEETS_APP) the app hands to
   boot(A) at the very point of start-up where this code used to run. Its getters reach the app's own bindings (A.render,
   A.state, A.t…), so values are read when used. Names the app assigns have a setter here (set_<name>), because an
   imported binding cannot be assigned. */
let A = null;   // the app's side: set by boot() before anything here runs
/* ==== gathered by .claude/tools/gather.js: functions (moved here unchanged; declarations are hoisted) ==== */
export function spendAll(){ const log = Array.isArray(A.state.spend) ? A.state.spend : [];
  /* v3.19: a shelf price from the feed (f:1) is not a purchase — never counted as spending */
  const P = {}; for(const [k, recs] of Object.entries(A.state.prices || {})){ const a = Array.isArray(recs) ? recs.filter(r => !(r && r.f)) : []; if(a.length) P[k] = a; }
  return log.concat(A.spendFromPrices(P, log, k => (A.knownEntry(k) || {}).cat || A.guessCat(k) || "others")).map(A.shopRec); }   // v4.11: each chain is one shop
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

export { spendSheetHTML, wireSpend };
