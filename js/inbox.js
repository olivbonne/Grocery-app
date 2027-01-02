/* js/inbox.js — v4.11: Settings › Help › Feedback received: what people sent with Send feedback (O, 29 December 2026). The row and the page are only
   for the account that looks after the app (admin/{uid}, as for reported comments); the server checks that itself before it answers (api/feedback.js),
   so a phone that draws this page without being that account gets nothing. Fetched the first time the page is opened. A = the app. */
let A = null, got = null, busy = false, err = "", armed = "", open = 30;   // got: the notes, newest first; armed: the one Delete asks about
export const boot = a => { A = a; };
async function ask(body){ const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 20000);
  try{ const r = await A.apiFetch("/api/feedback", { method:"POST", headers:{ "content-type":"application/json" }, body:JSON.stringify(body), signal:ctl.signal }), j = await r.json().catch(() => ({}));
    if(!r.ok || !Array.isArray(j.items)) throw Object.assign(new Error("no"), { code:j.code }); return j; } finally{ clearTimeout(timer); } }
export async function load(){ if(busy) return; busy = true; err = ""; A.render();
  try{ const j = await ask({ kind:"list" }); got = j.items; if(j.off) err = "The place where feedback is kept isn't connected yet."; }
  catch(e){ console.warn("[inbox] not read", (e && (e.code || e.name)) || "error"); err = e && e.code === "owner" ? "Only the person who looks after the app can read this." : "Couldn't load this page. Check the signal and try again."; }
  busy = false; A.render(); }
const when = at => { const d = new Date(at); return isNaN(d) ? "" : d.toLocaleString(A.dateLoc(), { day:"numeric", month:"short", year:"numeric", hour:"numeric", minute:"2-digit" }); };
const PAGE = { general:"General", recipes:"Recipes", week:"Week", recipe:"Recipe", plan:"Plan", shop:"Shop", settings:"Settings" };
export function html(){ const t = A.t, e = A.esc;
  if(!got || err) return `<div class="inbox">${busy || !err ? `<p role="status"><span class="spin" aria-hidden="true"></span> ${t("Loading…")}</p>` : `<p role="alert">${t(err)}</p><button class="storechip" id="inbAgain">${t("Try again")}</button>`}</div>`;
  return `<div class="inbox"><p class="inbhint">${t("Sent with Send feedback. Only you can read them here.")}</p>${!got.length ? `<p>${t("Nothing yet.")}</p>` : got.slice(0, open).map(x => { const d = x.diag || {};
    return `<div class="inbnote"><p class="inbtext">${e(x.text)}</p><div class="inbmeta">${e([when(x.at), d.version, d.page ? t(PAGE[d.page] || d.page) : ""].filter(Boolean).join(" · "))}${x.seen ? "" : ` <b class="inbnew">${t("New")}</b>`}</div>
      <div class="inbdo">${armed === x.id ? `<span>${t("Delete it for good?")}</span><button data-inbno="1">${t("Cancel")}</button><button class="inbdel" data-inbgo="${e(x.id)}"${busy ? " disabled" : ""}>${t("Delete")}</button>` : `<button data-inbdel="${e(x.id)}">${t("Delete")}</button>`}</div></div>`; }).join("")}
    ${got.length > open ? `<button class="optaction" id="inbMore">${t("Show more")}</button>` : ""}</div>`; }
export function wire(){ const on = (s, f) => A.app.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); });
  if(!got && !busy && !err) load(); on("#inbAgain", load); on("#inbMore", () => { open += 30; A.render(); }); on("[data-inbdel]", b => { armed = b.dataset.inbdel; A.render(); }); on("[data-inbno]", () => { armed = ""; A.render(); });
  on("[data-inbgo]", async b => { if(busy) return; busy = true; A.render(); try{ got = (await ask({ kind:"drop", id:b.dataset.inbgo })).items; armed = ""; }catch(e){ A.showToast(t9()); } busy = false; A.render(); }); }
const t9 = () => A.t("Not saved. Check your connection and try again.");
/* leaving the page: the next visit reads it again */
export function leave(){ if(!busy){ got = null; err = ""; armed = ""; open = 30; } }

/* v4.13: Settings › Help › Send diagnostics, on the same account only (O, 1 January 2027: "make a new version where you can read it"). What the three diagnostics show for
   the list that is open. Left out: names of people, notes, cards, the list's code, home, and where the phone is. A shop's place goes as it was saved, with what js/app.js pinLog kept of each save. */
export function pack(){ const S = A.state, pick = (o, ks) => { const r = {}; ks.forEach(k => { if(o[k] !== undefined && o[k] !== null && o[k] !== "") r[k] = o[k]; }); return r; }, lines = m => (m && m.aisles || []).map(a => pick(a, ["n", "t"])); let cart = null, log = [];
  const place = id => { const c = id !== "home" && A.storeCoord(A.storeById(id)); return c ? [c.lat, c.lng, A.storeLocs[id] ? A.storeLocs[id].n || 1 : 0] : 0; };   // the last: readings it rests on, 0 when it is the app's own
  try{ log = (JSON.parse(localStorage.getItem("ml_storelog") || "[]") || []).filter(x => x && x.id !== "home"); }catch(e){}
  try{ const c = JSON.parse(localStorage.getItem("ml_lastcart") || "null"); if(c && c.code === A.listCode) cart = { t:c.t, items:(c.items || []).map(i => [i.name, i.cat]) }; }catch(e){}
  const ids = [...new Set([...A.STORES.map(s => s.id), ...(S.stores || []).map(s => s.id), ...Object.keys(A.aiItems), ...Object.keys(A.aiOrder)])];
  return { v:1, app:A.APP_VERSION, at:Date.now(), tz:new Date().getTimezoneOffset(), list:S.name || "", sort:A.sortModeFor(), shop:A.storeSel, loc:A.useLoc ? 1 : 0, cats:A.catList().map(c => [c.id, c.label]), predict:A.predictCfg, log,
    shops:ids.map(id => { const s = A.storeById(id) || {}, own = (S.aislemap || {})[id]; return { id, ...pick(s, ["name", "chain", "market", "naisles"]), own:S.stores && S.stores.some(x => x.id === id) ? 1 : 0, hidden:A.storeOverride(id).hidden ? 1 : 0, pin:place(id),
      ...(own ? { map:lines(own), mapAt:own.at, g:own.g } : A.builtMap(id) ? { guide:1 } : s.aisles && s.aisles.length ? { layout:1 } : {}),
      items:A.aiItems[id], used:A.aiItemsApplied[id], cats:A.aiOrder[id], sharedAt:((S.aisle || {})[id] || {}).ts }; }),
    bought:Object.values(A.purch).map(r => [r.name, r.cat, r.qty, r.weight || "", r.ts]), buys:A.histRead(A.listCode).filter(h => h.a === "buy").map(h => [h.t, h.n]), cart, now:S.items.map(i => [i.name, i.cat, i.checked ? i.checkedAt || 1 : 0]),
    prices:Object.fromEntries(Object.entries(S.prices || {}).map(([k, a]) => [k, (a || []).map(r => pick(r, ["d", "sn", "s", "p", "q", "w", "u", "per", "n", "l", "f", "t"]))])) }; }
export async function sendDiag(){ const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 30000);
  try{ const r = await A.apiFetch("/api/feedback", { method:"POST", headers:{ "content-type":"application/json" }, body:JSON.stringify({ kind:"diagnostics", data:pack() }), signal:ctl.signal }), j = await r.json().catch(() => ({}));
    if(!r.ok || !j.ok) throw Object.assign(new Error("no"), { code:j.code || "http" }); } finally{ clearTimeout(timer); } }
