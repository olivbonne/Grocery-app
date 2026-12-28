/* Market List — comments on recipes (O's ask of 27 December 2026: "comment, and other user can like, the more like the higher the comment"; "settings to allow to
   display comments from everyone, comment from only people on my list"). Part of js/social.js, which loads it and holds the list's records.
   - The list: lists/{code}/social: { k:'c', r, uid, by, x, at, c? } a comment, c the everyone's one it also is; { k:'l', c, v } a like of one.
   - Everyone: ratings/{key}/comments/{cid} = { uid, by, x, at, n, q, k, s } (firebase/firestore.rules), read when a recipe is opened, forty at most, the most
     liked first. A comment for everyone is in the list as well, so My list has it too; beside everyone's it is shown once.
   - Three reports hide a comment until the owner (an account with a record admin/{uid}) keeps or removes it. Hide this person is this phone's alone.
   Until the rules are published the first read is refused and there are only the list's comments, as before.
   Kept on this phone: ml_soc_c ("l" my list only), ml_soc_pub (the rules are there), ml_soc_name (the name others see), ml_soc_cl (comments liked), ml_soc_hid
   ({ uid: name } hidden people), ml_soc_rep (comments reported), ml_soc_own (this account looks after the comments). A = the app, S = js/social.js. */
let A = null, S = null;
const MAX = 40, FRESH = 120000, FIRST = 4;
const get = k => { try{ return localStorage.getItem(k) || ""; }catch(e){ return ""; } }, set = (k, v) => { try{ if(v) localStorage.setItem(k, v); else localStorage.removeItem(k); }catch(e){} };
const map = k => { try{ const v = JSON.parse(get(k) || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }catch(e){ return {}; } }, setMap = (k, v) => set(k, Object.keys(v).length ? JSON.stringify(v) : "");
const why = e => String((e && (e.code || e.message)) || ""), denied = e => /permission/i.test(why(e));
export function boot(app, social){ A = app; S = social; }

let draft = { k:"", x:"", l:false }, off = false, sort = "top", more = "", sending = false, open = "", dots = "";   // off: refused, so the rules are not there; l: this one for the list only
let sheet = null;   // { t:'name' } the name others see (post: and then post), { t:'report', id }, { t:'desk' } the owner's page
const all = new Map(), pend = new Set();   // key → { t, L } everyone's comments of a recipe
export function pub(){ return !off && get("ml_soc_pub") === "1"; }
export function mode(){ return get("ml_soc_c") === "l" ? "l" : "e"; }
export function setMode(v){ set("ml_soc_c", v === "l" ? "l" : ""); A.render(); }
const wide = k => k[0] === "w" && mode() === "e" && !off;

/* ── everyone's: read ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const plain = d => { const x = d.data(); return { id:d.id, uid:String(x.uid || ""), n:String(x.by || "?"), x:String(x.x || ""), at:x.at && x.at.toMillis ? x.at.toMillis() : Date.now(), likes:Math.max(0, +x.n || 0), q:+x.q || 0, s:+x.s || 0, pub:true }; };
function ask(k){ if(!wide(k) || pend.has(k) || !A.top || navigator.onLine === false || !A.myUid()) return; const had = all.get(k); if(had && had.t > Date.now() - FRESH) return; pend.add(k);
  A.top(MAX, "ratings", k, "comments").then(docs => { const L = docs.map(plain), sig = l => l.map(c => c.id + c.likes).join(); all.set(k, { t:Date.now(), L }); const first = get("ml_soc_pub") !== "1"; set("ml_soc_pub", "1"); if(first || !had || sig(had.L) !== sig(L)) A.softRender(); own(); })
    .catch(e => { if(denied(e)){ off = true; set("ml_soc_pub", ""); A.softRender(); } else { all.set(k, { t:Date.now() - FRESH + 20000, L:(had || {}).L || [] }); console.warn("[comments] not read", why(e)); } }).finally(() => pend.delete(k)); }
/* somebody on the list has just written one, or liked one: everyone's are read again at the next look */
export function stale(k){ const a = all.get(k); if(a) a.t = 0; }
export function stop(){ off = false; all.clear(); }

/* ── the list's: [{ id, x, n: name, at, mine, likes, on, c }], one like a name, as with the thumbs ─────────────────────────────────────────────────── */
function lists(k){ const u = A.myUid(), out = [], by = new Map(), recs = S.recs(); if(!recs) return out; const name = x => x.uid === u ? A.me || S.nameOf(x) : S.nameOf(x);
  for(const [id, x] of recs){ if(x.r !== k || !S.onList(x)) continue; if(x.k === "c" && x.x) out.push({ id, uid:x.uid, x:String(x.x), n:name(x), at:+x.at || 0, mine:x.uid === u, c:x.c || "" }); else if(x.k === "l" && x.v === 1){ if(!by.has(x.c)) by.set(x.c, []); by.get(x.c).push(x); } }
  out.forEach(c => { const l = by.get(c.id) || []; c.likes = new Set(l.map(name).filter(n => n !== c.n)).size; c.on = l.some(x => x.uid === u); }); return out; }
const best = (a, b) => b.likes - a.likes || b.at - a.at;
/* what is shown for a recipe. Beside everyone's, a comment that is in both is everyone's one, marked as somebody's on the list */
export function comments(k){ const L = lists(k); if(!wide(k)) return L.sort(best); ask(k); const got = (all.get(k) || {}).L; if(!got) return L.sort(best);
  const u = A.myUid(), hid = map("ml_soc_hid"), rep = map("ml_soc_rep"), cl = map("ml_soc_cl"), seen = new Set(got.map(c => c.id));
  const P = got.filter(c => (c.uid === u || !hid[c.uid]) && !rep[c.id]).map(c => ({ ...c, mine:c.uid === u, near:S.onList(c, true), on:!!cl[c.id] })), out = P.concat(L.filter(c => !seen.has(c.c)).map(c => ({ ...c, near:true })));
  return out.sort(best); }
/* how many, in words short enough for the row: forty are read, so forty may be more */
export function total(k){ const n = comments(k).length; return n ? S.count(n) + (wide(k) && ((all.get(k) || {}).L || []).length >= MAX ? "+" : "") : ""; }

/* ── drawn ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const DOTS = `<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`;
function one(c, every){ const t = A.t, e = A.esc, id = e(c.id); return `<div class="soccm"><span class="socfc" aria-hidden="true"><i class="c${S.tint(c.n)}">${e((c.n[0] || "?").toUpperCase())}</i></span><div><b>${e(c.n)}</b> <small>${e(S.when(c.at))}</small> ${every && (c.pub ? c.near && !c.mine : !c.c) ? `<span class="socbdg">${t(c.pub ? "On your list" : "Only your list sees this")}</span>` : ""}<p>${e(c.x)}</p>
    <span class="socac">${c.mine ? (c.likes ? `<span role="img" aria-label="${e(S.heads(c.likes, t("Like")))}">${S.thumb(1, 17)}${S.count(c.likes)}</span>` : "") + `<button data-socdel="${id}">${t("Delete")}</button>`
      : `<button data-soclike="${id}" class="${c.on?"on up":""}" aria-pressed="${!!c.on}" aria-label="${e(S.heads(c.likes, t("Like this comment")))}">${S.thumb(1, 17)}${c.likes ? S.count(c.likes) : ""}</button>${c.pub && !c.near ? `<button data-socdots="${id}" aria-expanded="${dots===c.id}" aria-label="${t("More about this comment")}">${DOTS}</button>` : ""}`}</span>
    ${dots === c.id && c.pub && !c.near ? `<span class="socac"><button data-socrep="${id}">${t("Report")}</button><button data-sochide="${id}">${t("Hide this person")}</button></span>` : ""}</div></div>`; }
export function html(r){ const k = S.key(r), t = A.t, every = wide(k) && pub(); if(more && more !== k) more = ""; if(open !== k){ open = k; sort = "top"; dots = ""; } const C = comments(k), n = C.length, tabs = every && n > 4, L = !tabs || sort === "top" ? C : sort === "new" ? C.sort((a, b) => b.at - a.at) : C.filter(c => c.near || c.mine), x = draft.k === k ? draft.x : "", only = draft.k === k && draft.l, cut = every && more !== k && L.length > FIRST + 1;
  return `<section class="socbox" id="socCm"><h3>${t("Comments")}${n ? " · " + total(k) : ""}</h3><div class="socnew"><textarea id="socText" rows="1" maxlength="600" placeholder="${t(n ? "Add a comment" : "What would you change?")}" aria-label="${t("Your comment")}" autocapitalize="sentences">${A.esc(x)}</textarea><button id="socPost"${sending?" disabled":""}>${t("Post")}</button></div>
    <p class="rpnote">${every ? `${t(only ? "Only the people on your list can read it." : "Everyone can read it.")} <button class="socto" id="socTo">${t("Change")}</button>` : t("Only the people on your list can read it.")}</p>
    ${tabs ? `<div class="seg socseg" role="group" aria-label="${t("Which comments")}">${[["top", "Most liked"], ["new", "Newest"], ["mine", "My list"]].map(([v, l]) => `<button data-socsort="${v}" class="${sort===v?"on":""}" aria-pressed="${sort===v}">${t(l)}</button>`).join("")}</div>` : ""}
    ${(cut ? L.slice(0, FIRST) : L).map(c => one(c, every)).join("")}${cut ? `<button class="optaction" id="socMore">${A.tf("See all {n}", { n:L.length })}</button>` : ""}</section>`; }

/* ── written ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
/* the same pattern as link() in firebase/firestore.rules */
const LINK = /https?:|www[.]|[a-z0-9-][.](com|net|org|xyz|info|shop|site|online)([^a-z]|$)/i;
const LATER = () => A.t("Not connected yet. Try again in a moment.");
export function post(r){ const k = S.key(r), u = A.myUid(), x = (draft.k === k ? draft.x : "").trim().slice(0, 600), wideOne = wide(k) && pub() && !draft.l; if(sending) return;
  if(!x){ A.showToast(A.t("Write a comment first")); return; } if(!u || !S.recs()){ A.showToast(LATER()); return; }
  if(!wideOne){ draft = { k:"", x:"", l:false }; S.rec(S.newId(k), S.say(k, u, { k:"c", x })); return; }
  if(LINK.test(x)){ A.showToast(A.t("Links can't go in a comment everyone can read")); return; }
  if(!get("ml_soc_name")){ sheet = { t:"name", post:r }; A.render(); return; }
  send(r, k, u, x); }
async function send(r, k, u, x){ const cid = Date.now().toString(36) + Math.random().toString(36).slice(2, 7).padEnd(5, "0"), by = get("ml_soc_name").slice(0, 30), was = draft; sending = true; draft = { k:"", x:"", l:false }; A.render();
  try{ const me = A.ref("talkers", u); await soon(A.steps([me], ([t]) => { const at = A.now(); return [[A.ref("ratings", k, "comments", cid), { uid:u, by, x, at, n:0, q:0, k:false, s:0 }], [me, { at, ids:((t && t.ids) || []).concat(k + "/" + cid).slice(-500) }]]; }));
    const a = all.get(k) || { t:Date.now(), L:[] }; a.L = [{ id:cid, uid:u, n:by, x, at:Date.now(), likes:0, q:0, s:0, pub:true }].concat(a.L); a.t = 0; all.set(k, a); sending = false; S.rec(S.newId(k), S.say(k, u, { k:"c", x, c:cid })); }
  catch(e){ sending = false; if(!draft.x) draft = was; console.warn("[comments] not posted", why(e)); const no = denied(e) && await soon(A.read(A.ref("banned", u))).catch(() => null);
    A.showToast(A.t(no ? "Not posted. This account can't post for everyone. Tap Change to keep it on your list." : denied(e) ? "Not posted. Wait half a minute between comments, then try again." : "Not posted. Check your connection and try again.")); A.render(); } }
const soon = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 15000))]);
const find = (r, id) => comments(S.key(r)).find(c => c.id === id);
export function like(r, id){ const c = find(r, id), k = S.key(r), u = A.myUid(); if(!c || !u) return;
  if(!c.pub){ const at = "l_" + id + "__" + u, was = S.recs().get(at); S.rec(at, S.say(k, u, { k:"l", c:id, v:was && was.v === 1 ? 0 : 1 })); return; }
  const v = c.on ? 0 : 1, here = (all.get(k) || { L:[] }).L.find(x => x.id === id), put = v => { const m = map("ml_soc_cl"); if(v) m[id] = 1; else delete m[id]; setMap("ml_soc_cl", m); };
  put(v); if(here) here.likes = Math.max(0, here.likes + (v ? 1 : -1)); A.render();
  const ref = A.ref("ratings", k, "comments", id), mine = A.ref("ratings", k, "comments", id, "likes", u);
  tried(() => A.steps([ref, mine], ([d, m]) => { if(!d) return []; const n = d.n + v - ((m || {}).v || 0); if(here) here.likes = n; return [[ref, { n, s:d.s < 0 ? -1 : n }, true], [mine, { v }]]; }))
    .catch(e => { put(!v); if(here) here.likes = Math.max(0, here.likes + (v ? -1 : 1)); console.warn("[comments] like not counted", why(e)); A.showToast(A.t("Not counted. Check your connection and try again.")); A.softRender(); }); }
/* two people in the same second: the database refuses one, and it is asked again */
async function tried(f){ for(let i = 0; ; i++){ try{ return await soon(f()); }catch(e){ if(i >= 4 || !/permission|aborted|failed-precondition/i.test(why(e))) throw e; await new Promise(ok => setTimeout(ok, 200 + Math.random() * 500 * (i + 1))); } } }
async function drop(k, cid){ const u = A.myUid(), me = A.ref("talkers", u); const at = A.ref("ratings", k, "comments", cid); if(await soon(A.read(at))) await soon(A.del(at)); const a = all.get(k); if(a) a.L = a.L.filter(c => c.id !== cid);
  await soon(A.steps([me], ([t]) => t ? [[me, { at:t.at, ids:(t.ids || []).filter(x => x !== k + "/" + cid) }]] : [])).catch(() => {}); }
/* one's own: the list's can be put back; everyone's is gone for good, so it is asked first */
export function unsay(r, id){ const k = S.key(r), c = find(r, id), recs = S.recs(); if(!c || !recs) return; const twin = c.pub ? [...recs].find(([, x]) => x.k === "c" && x.c === id && x.uid === A.myUid()) : null, was = c.pub ? null : recs.get(id), cid = c.pub ? id : (was || {}).c;
  if(cid){ if(!confirm(A.t("Delete this comment for everyone?"))) return; drop(k, cid).then(() => { if(twin) S.rec(twin[0], null); else if(was) S.rec(id, null); A.showToast(A.t("Comment deleted")); A.render(); }).catch(e => { console.warn("[comments] not deleted", why(e)); A.showToast(A.t("Not deleted. Check your connection and try again.")); }); return; }
  S.rec(id, null); A.showAction(A.t("Comment deleted"), A.t("Undo"), () => { if(S.recs()) S.rec(id, was); }); }
function report(r, id){ const k = S.key(r), u = A.myUid(), c = find(r, id); sheet = null; if(!c || !u){ A.render(); return; } const ref = A.ref("ratings", k, "comments", id), mine = A.ref("reports", k + "__" + id + "__" + u);
  tried(() => A.steps([ref], ([d]) => { if(!d) return []; const q = d.q + 1; return [[ref, { q, s:d.s < 0 || (q >= 3 && !d.k) ? -1 : d.s }, true], [mine, { key:k, cid:id, t:String(r.name || "").slice(0, 120), at:A.now() }]]; }))
    .then(() => { const m = map("ml_soc_rep"); m[id] = 1; setMap("ml_soc_rep", m); A.showToast(A.t("Reported. You won't see it any more.")); A.softRender(); }).catch(e => { console.warn("[comments] not reported", why(e)); A.showToast(A.t("Not reported. Check your connection and try again.")); }); A.render(); }
function hide(r, id){ const c = find(r, id); if(!c) return; const m = map("ml_soc_hid"); m[c.uid] = c.n; setMap("ml_soc_hid", m); dots = ""; A.showAction(A.tf("You won't see {x}'s comments", { x:c.n }), A.t("Undo"), () => { const m = map("ml_soc_hid"); delete m[c.uid]; setMap("ml_soc_hid", m); A.render(); }); }

/* ── the owner's page: what has been reported ──────────────────────────────────────────────────────────────────────────────────────────────────────── */
let desk = null, asked = "", stopped = [];   // desk: [{ key, cid, t, n: reports, ids, c: the comment }]
export function isOwn(){ return get("ml_soc_own") === "1"; }
/* once a session: is this account the one that looks after the comments, and is anything waiting */
function own(){ const u = A.myUid(); if(!u || asked === u || !A.read) return; asked = u; A.read(A.ref("admin", u)).then(d => { set("ml_soc_own", d ? "1" : ""); if(d) return load(); }).then(() => { if(desk && desk.length) A.softRender(); }).catch(() => { asked = ""; }); }
async function load(){ const R = await soon(A.few(100, "reports")), by = new Map(); for(const [id, x] of R){ const at = x.key + "/" + x.cid; if(!by.has(at)) by.set(at, { key:x.key, cid:x.cid, t:String(x.t || ""), n:0, ids:[] }); const g = by.get(at); g.n++; g.ids.push(id); }
  const L = [...by.values()].slice(0, 30); await Promise.all(L.map(async g => { const d = await soon(A.read(A.ref("ratings", g.key, "comments", g.cid))).catch(() => null); g.c = d; })); stopped = await soon(A.few(50, "banned")).catch(() => []);
  L.filter(g => !g.c).forEach(g => clear(g)); desk = L.filter(g => g.c).sort((a, b) => b.n - a.n); }
const clear = g => Promise.all(g.ids.map(id => A.del(A.ref("reports", id)).catch(() => {})));
async function decide(i, what){ const g = desk && desk[i]; if(!g || g.busy) return; g.busy = true; A.render(); const ref = A.ref("ratings", g.key, "comments", g.cid);
  try{ if(what === "keep") await tried(() => A.steps([ref], ([d]) => d ? [[ref, { k:true, q:0, s:d.n }, true]] : [])); else { if(what === "stop") await soon(A.put(A.ref("banned", g.c.uid), { at:Date.now(), by:String(g.c.by || "").slice(0, 60) })); await soon(A.del(ref)); }
    await clear(g); desk = desk.filter(x => x !== g); if(what === "stop") stopped = await soon(A.few(50, "banned")).catch(() => stopped); all.delete(g.key); A.showToast(A.t(what === "keep" ? "Kept. Everyone sees it again." : what === "stop" ? "Removed, and this person can't comment any more" : "Removed for everyone")); }
  catch(e){ g.busy = false; console.warn("[comments] not decided", why(e)); A.showToast(A.t("Not saved. Check your connection and try again.")); } A.render(); }
function deskHTML(){ const t = A.t, e = A.esc; return `<div class="disp rdtitle">${t("Reported comments")}</div><p class="hint" style="text-align:left">${t("A comment that three people report is hidden from everyone until you decide.")}</p>
    ${!desk ? `<p class="hint">${t("Loading…")}</p>` : !desk.length ? `<p class="hint">${t("Nothing to look at.")}</p>` : desk.map((g, i) => `<div class="soccm"><div><b>${e(g.c.by)}</b> <small>${e(g.t)}</small><p>${e(g.c.x)}</p><small>${e(A.tf(g.n === 1 ? "1 report" : "{n} reports", { n:g.n }))}${g.c.s < 0 ? " · " + t("hidden") : ""}</small>
      <span class="socac"><button data-sockeep="${i}"${g.busy?" disabled":""}>${t("Keep")}</button><button data-socgone="${i}"${g.busy?" disabled":""}>${t("Remove")}</button><button data-socstop="${i}"${g.busy?" disabled":""}>${t("Remove and stop this person")}</button></span></div></div>`).join("")}
    ${stopped.length ? `<h3 class="socst">${t("Stopped people")}</h3>${stopped.map(([id, x]) => `<div class="soccm"><div><b>${e(x.by || "?")}</b><span class="socac"><button data-soclet="${e(id)}">${t("Let them comment again")}</button></span></div></div>`).join("")}` : ""}<button class="optaction" id="socShut">${t("Close")}</button>`; }

/* ── sheets and Settings ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
export function sheetHTML(){ if(!sheet) return ""; const t = A.t, box = (l, b) => `<div class="sheet-bg" id="socTBg"><div class="sheet" id="socTSheet" role="dialog" aria-modal="true" aria-label="${t(l)}">${b}</div></div>`;
  if(sheet.t === "desk") return box("Reported comments", deskHTML());
  if(sheet.t === "report") return box("Report this comment?", `<div class="disp rdtitle">${t("Report this comment?")}</div><p class="hint" style="text-align:left">${t("You won't see it any more. After three reports it is hidden from everyone until somebody has looked at it.")}</p><button class="newlist" id="socRepGo">${t("Report")}</button><button class="optaction" id="socShut">${t("Cancel")}</button>`);
  return box("Your name for everyone", `<div class="disp rdtitle">${t("Your name for everyone")}</div><p class="hint" style="text-align:left">${t("Anyone who uses the app can read your comment, with this name. A first name is enough.")}</p>
    <input class="setin" id="socName" value="${A.esc(sheet.x !== undefined ? sheet.x : get("ml_soc_name") || A.me || "")}" maxlength="30" autocomplete="off" aria-label="${t("Your name for everyone")}"><button class="newlist" id="socNameGo">${t(sheet.post ? "Post it" : "Save")}</button>${sheet.post ? `<button class="optaction" id="socNear">${t("Keep it on my list")}</button>` : ""}<button class="optaction" id="socShut">${t("Cancel")}</button>`); }
/* the rows under Likes, dislikes and saves, in Settings › Planning */
export function setHTML(rowNL){ if(!pub()) return ""; const t = A.t, e = mode() === "e", hid = Object.keys(map("ml_soc_hid")).length, nm = get("ml_soc_name"); own();
  return `${rowNL(t("Comments"), `<div class="seg"><button data-opt-socc="e" class="${e?"on":""}" aria-pressed="${e}">${t("Everyone")}</button><button data-opt-socc="l" class="${e?"":"on"}" aria-pressed="${!e}">${t("My list")}</button></div>`)}
    <div class="opthint">${t("Everyone: you see everyone's comments, and yours can be read by everyone, with the name below. My list: only your list's comments, and yours stay there.")}</div>
    ${e ? rowNL(t("Your name for everyone"), `<button class="storechip" id="optSocName">${nm ? A.esc(nm) : t("Choose")}</button>`) : ""}${hid ? rowNL(A.tf(hid === 1 ? "1 hidden person" : "{n} hidden people", { n:hid }), `<button class="storechip" id="optSocHid">${t("Show again")}</button>`) : ""}
    ${isOwn() ? rowNL(t("Reported comments"), `<button class="storechip" id="optSocDesk">${desk && desk.length ? A.tf("{n} to look at", { n:desk.length }) : t("Open")}</button>`) : ""}`; }
export function wire(r){ const app = A.app, each = (s, f) => app.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); }), done = () => { sheet = null; A.render(); };
  if(r){ each("#socPost", () => post(r)); each("[data-soclike]", b => like(r, b.dataset.soclike)); each("[data-socdel]", b => unsay(r, b.dataset.socdel)); each("[data-socsort]", b => { sort = b.dataset.socsort; dots = ""; A.render(); }); each("#socMore", () => { more = S.key(r); A.render(); });
    each("[data-socdots]", b => { dots = dots === b.dataset.socdots ? "" : b.dataset.socdots; A.render(); }); each("[data-socrep]", b => { sheet = { t:"report", id:b.dataset.socrep }; A.render(); }); each("#socRepGo", () => report(r, sheet.id)); each("[data-sochide]", b => hide(r, b.dataset.sochide));
    each("#socTo", () => { const k = S.key(r); draft = { k, x:draft.k === k ? draft.x : "", l:!(draft.k === k && draft.l) }; A.render(); });
    const t = app.querySelector("#socText"); if(t){ const fit = () => { t.style.height = "auto"; t.style.height = Math.min(180, t.scrollHeight + 3) + "px"; }; if(t.value) fit(); t.oninput = () => { const k = S.key(r); draft = { k, x:t.value, l:draft.k === k && draft.l }; fit(); }; } }
  each("[data-opt-socc]", b => setMode(b.dataset.optSocc)); each("#optSocName", () => { sheet = { t:"name" }; A.render(); }); each("#optSocHid", () => { set("ml_soc_hid", ""); A.render(); });
  each("#optSocDesk", () => { sheet = { t:"desk" }; desk = null; A.render(); load().then(() => A.render()).catch(e => { console.warn("[comments] reports not read", why(e)); sheet = null; A.showToast(LATER()); A.render(); }); });
  each("[data-sockeep]", b => decide(+b.dataset.sockeep, "keep")); each("[data-socgone]", b => decide(+b.dataset.socgone, "gone")); each("[data-socstop]", b => decide(+b.dataset.socstop, "stop"));
  each("[data-soclet]", b => { const id = b.dataset.soclet; soon(A.del(A.ref("banned", id))).then(() => { stopped = stopped.filter(x => x[0] !== id); A.render(); }).catch(() => A.showToast(LATER())); });
  const nm = app.querySelector("#socName"); if(nm) nm.oninput = () => { sheet.x = nm.value; };
  each("#socNameGo", () => { const x = String(nm ? nm.value : "").trim().slice(0, 30), p = sheet.post; if(!x || LINK.test(x)){ A.showToast(A.t("Type a name first")); return; } set("ml_soc_name", x); sheet = null; if(p) post(p); else A.render(); });
  each("#socNear", () => { const p = sheet.post; sheet = null; draft.l = true; post(p); A.render(); }); each("#socShut", done); const bg = app.querySelector("#socTBg"); if(bg) bg.onclick = e => { if(e.target === bg) done(); }; }
/* Delete my account: everything this account has written for everyone */
export async function wipe(){ const u = A.myUid(); if(!u || !A.read || get("ml_soc_pub") !== "1") return; const me = A.ref("talkers", u), t = await soon(A.read(me)); if(!t) return;
  for(const id of t.ids || []){ const [k, cid] = String(id).split("/"); if(k && cid) await soon(A.del(A.ref("ratings", k, "comments", cid))).catch(() => {}); }
  await soon(A.del(me)).catch(() => A.steps([me], ([t]) => t ? [[me, { at:t.at, ids:[] }]] : [])); }
