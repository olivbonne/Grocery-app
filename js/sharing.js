/* Sharing one thing (v4.11; O, from the mock-up "Market List all changes": "Few buttons"): one page for a recipe, a week, a list or an occasion, with a big Send, a QR code and Copy
   link. What the other person gets is a copy in shares/{id}, which holds that thing and nothing else of yours, on a page of its own (s.html, js/guest.js); id is 130 random bits, after
   the # of the link, so no server is told it. The link can be turned off. ml_shares (this phone): what it has shared, { "recipe|pr1": { id, k, at, ed, got } }: the same link serves again,
   and a shared list keeps up with this phone's while the app is open. */
import { qrSVG } from "./qr.js?v=4.11";
import { newId, parse } from "./occ.js?v=4.11";
let A = null, sh = null; const KEY = "ml_shares";
const read = () => { try{ const o = JSON.parse(localStorage.getItem(KEY)||"{}"); return o && typeof o==="object" ? o : {}; }catch(e){ return {}; } }, write = o => { try{ localStorage.setItem(KEY, JSON.stringify(o)); }catch(e){} };
export const shareLink = id => location.origin+"/s.html#"+id;
export const shareIn = text => { const m = /\/s\.html#([a-z0-9]{24,40})(?![a-z0-9])/.exec(String(text||"")); return m ? m[1] : ""; };
const ico = (p, n) => `<svg width="${n||20}" height="${n||20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = { send:'<path d="M12 15V3.500M8 7l4-3.500L16 7M6 11H5v9.500h14V11h-1"/>', qr:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.500v2.500H14zM18 18h2v2h-2zM14 19v1M19 14v1"/>', link:'<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.300 1.300M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.300-1.300"/>', cart:'<path d="M3 4h3l3 11h10l2-7H7.500"/><circle cx="10" cy="19" r="1.4"/><circle cx="18" cy="19" r="1.4"/>' };
/* what leaves the phone for a recipe: what is on its page, no note of yours, no rating, no collection */
export function giveRecipe(r, pic){ const p = String(pic||r.pic||""), ok = /^(data:image\/|\/img\/|img\/)/.test(p); return { n:String(r.name||"").slice(0, 120), d:String(r.desc||"").slice(0, 600), cu:r.cuisine||"", m:Math.round(+r.minutes||0), s:+r.servings||4, ing:(r.ing||[]).map(x=>({ n:x.name, q:+x.qty||1, w:x.weight||"", c:x.cat||"" })), st:(r.steps||[]).map(String), src:/^https?:\/\//.test(r.src||"") ? r.src : "", course:r.course||"", ...(r.lib || /^lib-/.test(r.id||"") ? { lib:r.lib||r.id } : {}), ...(ok ? { p } : {}) }; }
/* …and back into a recipe of one's own */
export const takeRecipe = x => ({ name:String(x.n||"").slice(0, 120), desc:x.d||"", cuisine:x.cu||"", minutes:+x.m||0, servings:+x.s||4, ing:(x.ing||[]).map(i=>({ name:String(i.n||""), qty:+i.q||1, weight:String(i.w||""), cat:String(i.c||"") })).filter(i=>i.name), steps:(x.st||[]).map(String), src:/^https?:\/\//.test(x.src||"") ? x.src : "", course:x.course||"main", lib:/^lib-[a-z0-9-]{1,80}$/.test(x.lib||"") ? x.lib : "", pic:/^(data:image\/|\/img\/|img\/)/.test(x.p||"") ? x.p : "" });
const listItems = () => (A.state.items||[]).filter(i=>i && i.name).slice(0, 400).map(i=>({ i:String(i.id), n:i.name, q:+i.qty||1, w:i.weight||"", c:i.cat||"", o:String(i.note||"").slice(0, 80), ...(i.checked ? { x:1 } : {}) }));
/* o: { k, key, n (its name), sub, w (what they'll see), pic (html), day, json() } */
export function shareOne(o){ const had = read()[o.key]; sh = Object.assign({ ed:had ? had.ed!==false : true, on:!!had }, o); A.render(); }
export function shareClose(){ sh = null; } export const shareIsOpen = () => !!sh;
export function shareList(){ const n = (A.state.items||[]).filter(i=>!i.checked).length; shareOne({ k:"list", key:"list|"+A.listCode, n:A.state.name||"Groceries", sub:n===1 ? A.t("1 to buy") : A.tf("{n} to buy", { n }), pic:`<span class="shi">${ico(I.cart, 30)}</span>`, day:"", json:()=>JSON.stringify({ items:listItems() }) }); }
function doc(x, id){ const u = A.uid(), h = x.hosts ? x.hosts() : {}; return { k:x.k, owner:u, hosts:Object.assign({}, h, { [u]:true }), n:String(x.n||"").slice(0, 120), by:String(A.me||"").slice(0, 60), at:Date.now(), until:0, off:false, ed:x.k==="list" ? !!x.ed : x.k==="occ", day:x.day||"", json:x.json() }; }
/* the link, at once: its copy is written alongside, because an iPhone opens its share sheet only straight from the tap */
function linkOf(x){ const S = read(), had = S[x.key], id = had ? had.id : newId(26); if(!A.uid() || !A.ready()){ A.showToast("No connection. Try again when you're online."); return null; }
  if(x.id) return { id:x.id, url:shareLink(x.id), ok:Promise.resolve() };
  S[x.key] = Object.assign({ got:[] }, had, { id, k:x.k, at:Date.now(), ed:x.ed }); write(S); x.on = true;
  const ok = A.put(A.ref("shares", id), doc(x, id)); ok.catch(e=>{ console.error(e); if(!had){ const T = read(); delete T[x.key]; write(T); } A.showToast(/permission/i.test(String(e && (e.code||e.message))) ? "Couldn't share it — the new database rules may not be published yet." : "The link isn't ready. Check the signal and try again."); }); if(x.k==="list") setTimeout(shareSync, 50);
  return { id, url:shareLink(id), ok }; }
export function shareHTML1(){ const x = sh; if(!x) return ""; const u = x.qr && x.url;
  return `<div class="sheet-bg" id="s1Bg"><div class="sheet s1sheet" id="s1Sheet" role="dialog" aria-label="${A.t("Share")}">
    <div class="s1top">${x.pic||""}<span><b>${A.esc(x.n)}</b>${x.sub ? `<small>${A.esc(x.sub)}</small>` : ""}</span></div>
    ${x.k==="list" ? `<div class="seg s1ed" role="group" aria-label="${A.t("What they can do")}"><button data-s1ed="1" class="${x.ed?"on":""}" aria-pressed="${!!x.ed}">${A.t("Can add and tick")}</button><button data-s1ed="0" class="${x.ed?"":"on"}" aria-pressed="${!x.ed}">${A.t("Only look")}</button></div>` : ""}
    <p class="s1see">${A.t(x.k==="list" ? (x.ed ? "They see this list, and can add and tick. Not your week or recipes." : "They only see this list. Not your week or recipes.") : x.k==="week" ? "They see these dinners and their recipes, and can copy them. Nothing else of yours." : x.k==="occ" ? "They see this day, and pick what to bring. Nothing else of yours." : "They see this recipe and can keep a copy. Nothing else of yours.")}</p>
    ${u ? `<div class="shqr">${qrSVG(u, A.t("QR code of the link"))}<div class="shnote">${A.t("They point their phone's camera at it.")}</div></div>` : ""}
    <button class="newlist" id="s1Send">${ico(I.send)} ${A.t("Send")}</button>
    <div class="s1two"><button class="optaction" id="s1Qr" aria-expanded="${!!u}">${ico(I.qr)} ${A.t(u ? "Hide the code" : "QR code")}</button><button class="optaction" id="s1Copy">${ico(I.link)} ${A.t("Copy link")}</button></div>
    ${x.on && x.k!=="occ" ? `<button class="patext" id="s1Off">${A.t("Turn the link off")}</button>` : ""}
    ${x.home ? `<button class="patext" id="s1Home">${A.t("Someone at home? Invite them to everything")}</button>` : ""}<button class="patext" id="s1Close">${A.t("Close")}</button>
  </div></div>`; }
export function wireShare1(){ const x = sh; if(!x) return; const on = (s, f)=>{ const b = A.app.querySelector(s); if(b) b.onclick = f; }, bg = A.app.querySelector("#s1Bg"); if(!bg) return; const shut = ()=>{ sh = null; A.render(); };
  bg.onclick = e=>{ if(e.target===bg) shut(); }; on("#s1Close", shut);
  on("#s1Send", ()=>{ const l = linkOf(x); if(!l) return; const text = A.tf("{x}, from {me} on Market List:", { x:x.n, me:A.me||"" }); if(A.hasShare()){ A.share({ title:x.n, text, url:l.url }).catch(()=>{}); } else A.copyText(l.url).then(()=>A.showToast("Link copied"), ()=>{}); sh = null; A.render(); });
  on("#s1Copy", ()=>{ const l = linkOf(x); if(!l) return; Promise.resolve().then(()=>A.copyText(l.url)).then(()=>A.showToast("Link copied"), ()=>A.showToast("Couldn't copy it. Use the QR code instead.")); A.render(); });
  on("#s1Qr", ()=>{ if(x.qr){ x.qr = false; A.render(); return; } const l = linkOf(x); if(!l) return; x.url = l.url; x.qr = true; A.render(); });
  A.app.querySelectorAll("[data-s1ed]").forEach(b=>{ b.onclick = ()=>{ x.ed = b.dataset.s1ed==="1"; const S = read(); if(S[x.key]){ S[x.key].ed = x.ed; write(S); A.put(A.ref("shares", S[x.key].id), { ed:x.ed }, true).catch(e=>console.error(e)); shareSync(); } A.render(); }; });
  on("#s1Off", ()=>{ shareOff(x.key); sh = null; A.showToast("The link is off. Nobody can open it any more."); }); on("#s1Home", ()=>{ sh = null; A.inviteHome(); }); }
export function shareOff(key){ const S = read(), s = S[key]; if(!s) return; delete S[key]; write(S); unlisten(s.id); A.del(A.ref("shares", s.id)).catch(()=>A.put(A.ref("shares", s.id), { off:true, json:"{}" }, true).catch(e=>console.error(e))); }

/* ── a shared list keeps up: what changes here goes to its copy, what a guest ticks or adds comes here. Only on the phone that shared it, while the app is open ── */
let timer = 0, sent = {}, offs = {};
function unlisten(id){ if(offs[id]){ try{ offs[id](); }catch(e){} delete offs[id]; } }
export function shareSync(){ clearTimeout(timer); const S = read(), s = S["list|"+A.listCode]; Object.keys(offs).forEach(id=>{ if(!s || s.id!==id) unlisten(id); }); if(!s || !A.uid() || !A.ready()) return;
  timer = setTimeout(()=>{ const json = JSON.stringify({ items:listItems() }); if(sent[s.id]===json) return; sent[s.id] = json; A.put(A.ref("shares", s.id), { json, at:Date.now(), n:String(A.state.name||"").slice(0, 120) }, true).catch(()=>{ delete sent[s.id]; }); }, 2500);
  if(s.ed && !offs[s.id]) offs[s.id] = A.listenAll(A.col("shares", s.id, "parts"), q=>{ q.docs.forEach(d=>fromGuest(s.id, d.id, d.data()||{})); }, e=>{ console.error(e); unlisten(s.id); }) || null; }
function fromGuest(id, uid, p){ const S = read(), key = "list|"+A.listCode, s = S[key]; if(!s || s.id!==id || s.ed===false) return; const j = parse(p.json, {}), by = String(p.by||"").slice(0, 40)||A.t("A guest"), got = new Set(s.got||[]); let ch = false;
  Object.keys(j.tick||{}).slice(0, 400).forEach(i=>{ const g = uid.slice(0, 6)+"t"+i+"@"+j.tick[i]; if(got.has(g)) return; got.add(g); const it = (A.state.items||[]).find(x=>String(x.id)===i); const yes = j.tick[i]>0; if(it && !!it.checked!==yes){ it.checked = yes; if(yes){ it.checkedBy = by; it.checkedAt = Date.now(); } A.markDirty(it.id); ch = true; } });
  (Array.isArray(j.add) ? j.add : []).slice(0, 60).forEach(a=>{ const n = String(a && a.n||"").replace(/\s+/g, " ").trim().slice(0, 60), g = uid.slice(0, 6)+"a"+(a && a.i); if(!n || got.has(g)) return; got.add(g); A.addItem(n, by); ch = true; });
  s.got = [...got].slice(-600); S[key] = s; write(S); if(ch){ A.save(); A.softRender(); } }

/* ── what arrives by a link, opened in the app: a recipe, a week or a list is copied; an occasion joins the ones on this phone ── */
export async function shareTake(id){ const r = await A.read(A.ref("shares", id)); if(!r || r.off) throw new Error("gone"); return Object.assign({}, r, { j:parse(r.json, {}) }); }
export function sharesMine(){ return Object.entries(read()).map(([key, s])=>Object.assign({ key }, s)); }
export function boot(app){ A = app; }
