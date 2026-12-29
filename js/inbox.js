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
const PAGE = { plan:"Plan", shop:"Shop", settings:"Settings" };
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
