/* Market List — likes, dislikes and saves on recipes (O's ask of 27 December 2026: "use shall be able to rate the recipe ... sharing the number of user saving
   recipe, the like dislike"; "the social part should be there first, and then it can be removed in the setting to be just local"; "a bit cleaner and
   neater"; "Move the save icon to left of thumbs up"). One slim row under a recipe's description: save, like, dislike, with everyone's numbers, and under it who
   on the list likes it.
   Loaded when a recipe or the Recipes page is first opened (js/recipes.js), so it costs the start nothing. Until the rules it needs are published
   (firebase/firestore.rules: lists/{code}/social and ratings/{key}) the database refuses the list's records and nothing here is drawn: the app is as before.
   - The list: lists/{code}/social/r_{key}__{uid} = { k:'r', r:key, uid, by, v, at }, one per person and recipe, read by the list's people only.
   - Everyone: ratings/{key} holds sums alone; ratings/{key}/votes/{uid} is this account's own vote, which only it can read. The two change in one step.
   - Comments: beside those, { k:'c', x } and { k:'l', c, v }, a like of one. The list's only.
   - {key} is a scrambled form of the recipe's address, so the same web page is the same recipe in every household. One typed or photographed has no
     address: 'p-' + its id, and it stays in the list.
   What this phone has said is in ml_soc_mine ({ key: { v, t, s, at, sent } }): `sent` is what the sums hold of it, so whatever could not be sent (no signal, the
   question not answered yet) goes later. A = the app's side, H = js/recipes.js's helpers: set by boot(). */
let A = null, H = null;
const FIELDS = ["u", "d", "s", "a", "b", "c", "e", "f"], NIL = "00000000", HOURS = 3600000, FEW = 10;
const WORDS = [["a", "Delicious"], ["b", "Easy"], ["c", "Go-to"], ["e", "Makes leftovers"], ["f", "Kids liked it"]];
const read = (k, d) => { try{ const v = JSON.parse(localStorage.getItem(k) || "null"); return v && typeof v === "object" && !Array.isArray(v) ? v : d; }catch(e){ return d; } };
const keep = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
let mine = null, nums = null;   // ml_soc_mine; ml_soc_nums: { key: { t, n:[8 sums] } }
let recs = null, off = null, forList = "", refused = "", asking = false, busy = false, timer = 0, later = 0;
const pend = new Set();   // keys whose numbers are being read
export function boot(app, helpers){ A = app; H = helpers; mine = read("ml_soc_mine", {}); nums = read("ml_soc_nums", {}); window.addEventListener("online", () => push(500)); }

/* ── who sees it: "e" everyone, "l" the list, "" not asked yet (everyone's numbers show, nothing of this phone's is sent) ─────────────────────────────── */
export function mode(){ let v = ""; try{ v = localStorage.getItem("ml_soc") || ""; }catch(e){} return v === "e" || v === "l" ? v : ""; }
export function setMode(v){ try{ localStorage.setItem("ml_soc", v); }catch(e){} asking = false; later = 0; push(0); A.render(); }

/* ── a recipe's key ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const NOISE = /^(utm_.*|fbclid|gclid|igsh|igshid|si|ref|ref_src|source|share|feature|_r|_t|amp|mc_cid|mc_eid)$/i;
export function plainUrl(u){ let x; try{ x = new URL(String(u || "").trim()); }catch(e){ return ""; } if(!/^https?:$/.test(x.protocol)) return "";
  const h = x.hostname.toLowerCase().replace(/^(www|m|amp|mobile)\./, ""), p = x.pathname.replace(/\/+$/, "").replace(/\/amp$/i, ""), m = r => (p.match(r) || [])[1];
  let id = h === "youtu.be" ? m(/^\/([\w-]{6,})/) : h === "youtube.com" ? x.searchParams.get("v") || m(/^\/(?:shorts|embed|live)\/([\w-]{6,})/) : ""; if(id) return "youtube/" + id;
  id = h === "tiktok.com" ? m(/\/(?:video|photo)\/(\d+)/) : ""; if(id) return "tiktok/" + id;
  id = h === "instagram.com" ? m(/\/(?:p|reel|reels|tv)\/([\w-]+)/) : ""; if(id) return "instagram/" + id;
  const q = [...x.searchParams].filter(([k]) => !NOISE.test(k)).map(([k, v]) => k + "=" + v).sort().join("&");
  let path = p; try{ path = decodeURIComponent(p); }catch(e){} return h + path.toLowerCase() + (q ? "?" + q : ""); }
/* two 53-bit halves of cyrb53: short, the same on every phone, and not readable back */
function half(s, seed){ let a = 0xdeadbeef ^ seed, b = 0x41c6ce57 ^ seed; for(let i = 0; i < s.length; i++){ const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(11, "0"); }
const keyOf = new Map();
export function key(r){ const u = String((r && r.src) || ""), at = u || "id:" + ((r && r.id) || ""); if(keyOf.has(at)) return keyOf.get(at);
  const p = u ? plainUrl(u) : "", k = p ? "w-" + half(p, 0) + half(p, 7) : r && r.id ? "p-" + String(r.id).replace(/[^\w-]/g, "").slice(0, 60) : ""; keyOf.set(at, k); return k; }
const wide = k => k[0] === "w" && mode() !== "l";   // everyone's numbers for this one

/* ── the list's records ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
export function stop(){ if(off){ try{ off(); }catch(e){} } off = null; recs = null; forList = ""; refused = ""; }
/* live(): the list's records can be read here, so the rules are published. ml_soc_on remembers it for a start with no signal */
export function live(){ return !!recs; }
export function start(){ const code = A.listCode; if(!A.canSplit() || !code || refused === code || forList === code) return; stop();
  const c = A.col("lists", code, "social"); if(!c) return; forList = code; let sig = "";
  off = A.listenAll(c, snap => { if(A.listCode !== code || forList !== code) return; let known = false; try{ known = localStorage.getItem("ml_soc_on") === "1"; }catch(e){}
    if(snap.metadata.fromCache && !known) return;   // the phone's own empty copy says nothing about the rules
    const m = new Map(); snap.docs.forEach(d => { const x = d.data(); if(x && typeof x === "object") m.set(d.id, x); });
    const s = JSON.stringify([...m.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1)), first = !recs, had = recs; recs = m; if(!first) heard(had); if(!known) try{ localStorage.setItem("ml_soc_on", "1"); }catch(e){}
    if(!snap.metadata.fromCache) adopt(); if(first) push(1500); if(!first && s === sig) return; sig = s; A.softRender(); },
    e => { if(forList !== code) return; stop(); if(/permission/i.test(String((e && (e.code || e.message)) || ""))){ refused = code; try{ localStorage.removeItem("ml_soc_on"); }catch(x){} } A.softRender(); }, { includeMetadataChanges:true }); }
/* somebody on the list has just said something: everyone's numbers of that recipe are read again once theirs has had time to be counted, so the row does
   not say "Leo likes it" beside a number without him */
function heard(had){ const u = A.myUid(), ks = [...recs].filter(([id, x]) => x.k === "r" && x.uid !== u && x.r && (had.get(id) || {}).at !== x.at).map(([, x]) => x.r).filter(k => nums[k]); if(!ks.length) return;
  setTimeout(() => { ks.forEach(k => { if(nums[k]) nums[k].t = 0; }); A.softRender(); }, 3000); }
/* the same account on another phone has said something since: that is this person's word here too */
function adopt(){ const u = A.myUid(); let ch = false; if(!u) return;
  for(const x of recs.values()) if(x.k === "r" && x.uid === u && x.r){ const m = mine[x.r] || {}; if((+x.at || 0) > (+m.at || 0) && (m.v || 0) !== x.v){ mine[x.r] = Object.assign({ s:"" }, m, { v:x.v, t:"", at:x.at }); ch = true; } }
  if(ch){ keep("ml_soc_mine", mine); push(1500); } }
/* who on the list has rated it: [{ n: name, v, me }], this person last, one entry a name (Safari and the Home Screen app are two accounts) */
export function people(k){ const u = A.myUid(), I = A.accessInfo || {}, acl = I.acl || {}, by = new Map(); if(!recs) return [];
  for(const x of recs.values()){ if(x.k !== "r" || x.r !== k || x.uid === u || (I.acl && acl[x.uid] !== true)) continue; const n = String((I.names || {})[x.uid] || x.by || "").trim(); if(!n || n === A.me) continue;
    const had = by.get(n); if(!had || had.at < x.at) by.set(n, { n, v:x.v, at:x.at }); }
  const out = [...by.values()].filter(x => x.v).sort((a, b) => a.at - b.at), v = (mine[k] || {}).v || 0; if(v) out.push({ n:A.me || "", v, me:true }); return out; }

/* ── this person's word ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
function say(k, part){ const m = Object.assign({ v:0, t:"", s:"" }, mine[k], part, { at:Date.now() }); if(m.v !== 1) m.t = ""; mine[k] = m;
  if(!m.v && !m.s && (m.sent || NIL) === NIL) delete mine[k]; keep("ml_soc_mine", mine); return m; }
export function vote(r, v){ const k = key(r), u = A.myUid(); if(!k) return; if(!u){ A.showToast(A.t("Not connected yet. Try again in a moment.")); return; }
  const m = say(k, { v:((mine[k] || {}).v || 0) === v ? 0 : v }), code = A.listCode, rec = { k:"r", r:k, uid:u, by:String(A.me || "").slice(0, 60), v:m.v, at:m.at || Date.now() }, id = "r_" + k + "__" + u;
  if(recs) recs.set(id, rec); A.put(A.ref("lists", code, "social", id), rec).catch(e => console.warn("[likes] not saved", e && (e.code || e.message)));
  if(k[0] === "w" && !mode()) asking = true; push(1200); A.render(); }
export function word(r, w){ const k = key(r), m = mine[k]; if(!m || m.v !== 1) return; say(k, { t:m.t.includes(w) ? m.t.replace(w, "") : m.t + w }); push(1200); A.render(); }
/* a recipe saved, or taken out of Saved, by this person (js/recipes.js tells): s is the list it is saved on, "-" and the list once taken out */
export function saved(r, on){ const k = key(r); if(k[0] !== "w" || !A.listCode) return; const m = mine[k]; if(!on && !(m && m.s === A.listCode)) return; say(k, { s:on ? A.listCode : "-" + A.listCode }); push(1200); }
/* Undo, or somebody else on the list: what is saved there now decides */
export function tidy(list){ const c = A.listCode; if(!c || !list) return; let has = null, ch = false; for(const k in mine){ const m = mine[k]; if(m.s !== c && m.s !== "-" + c) continue; if(!has) has = new Set(list.map(key));
    if((m.s === c) !== has.has(k)){ say(k, { s:has.has(k) ? c : "-" + c }); ch = true; } } if(ch) push(1200); }

/* ── everyone's sums ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
/* `shown`: what this phone draws, so a first like counts on the screen while the question is up; what is sent waits for the answer */
const sig = (m, shown) => !m || (shown ? mode() === "l" : mode() !== "e") ? NIL : [m.v === 1, m.v === -1, m.s && m.s[0] !== "-", ...WORDS.map(w => m.v === 1 && (m.t || "").includes(w[0]))].map(x => x ? "1" : "0").join("");
function push(ms){ clearTimeout(timer); timer = setTimeout(run, ms); }
async function run(){ if(busy || !live() || !mode() || Date.now() < later || navigator.onLine === false) return; const u = A.myUid(); if(!u) return; busy = true; let ch = false;
  try{ for(const k of Object.keys(mine)){ if(k[0] !== "w") continue; const want = sig(mine[k]); if(want === (mine[k].sent || NIL)) continue;
      const n = await move(k, u, want); if(!mine[k]) continue; mine[k].sent = want; if(want === NIL && !mine[k].v && !mine[k].s) delete mine[k]; keep("ml_soc_mine", mine); note(k, n); ch = true; } }
  catch(e){ later = Date.now() + (/permission/i.test(String((e && (e.code || e.message)) || "")) ? 10 * 60000 : 30000); console.warn("[likes] not counted yet", e && (e.code || e.message)); }
  busy = false; if(ch){ A.softRender(); push(0); } }
/* two people voting in the same second: the database refuses one of them, and it is asked again */
async function move(k, u, want){ const next = Object.fromEntries(FIELDS.map((f, i) => [f, +want[i]]));
  for(let i = 0; ; i++){ try{ return await soon(A.tally(A.ref("ratings", k), A.ref("ratings", k, "votes", u), next)); }
    catch(e){ if(i >= 4 || !/permission|aborted|failed-precondition/i.test(String((e && (e.code || e.message)) || ""))) throw e; await new Promise(r => setTimeout(r, 200 + Math.random() * 500 * (i + 1))); } } }
const soon = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 15000))]);
function note(k, d){ nums[k] = { t:Date.now(), n:FIELDS.map(f => Math.max(0, +(d && d[f]) || 0)) }; const all = Object.keys(nums); if(all.length > 500) all.sort((a, b) => nums[a].t - nums[b].t).slice(0, all.length - 500).forEach(x => { delete nums[x]; }); keep("ml_soc_nums", nums); }
/* reads the sums of these recipes, thirty to a question, unless they are fresh: 6 hours on the tiles, 2 minutes on a recipe's own page */
export function ask(keys, fresh){ if(!live() || mode() === "l" || navigator.onLine === false || !A.many) return; const old = Date.now() - (fresh || 6 * HOURS);
  const want = [...new Set(keys)].filter(k => k && k[0] === "w" && !pend.has(k) && !(nums[k] && nums[k].t > old)); if(!want.length) return; want.forEach(k => pend.add(k));
  (async () => { let ch = false; for(let i = 0; i < want.length; i += 30){ const part = want.slice(i, i + 30);
      try{ const got = await soon(A.many("ratings", part)); part.forEach(k => { const was = nums[k] && String(nums[k].n); note(k, got.get(k)); if(was !== String(nums[k].n)) ch = true; }); }
      catch(e){ console.warn("[likes] numbers not read", e && (e.code || e.message)); part.forEach(k => { if(!nums[k]) nums[k] = { t:Date.now() - 6 * HOURS + 60000, n:FIELDS.map(() => 0) }; }); } }
    want.forEach(k => pend.delete(k)); if(ch) A.softRender(); })(); }
/* what to show: the sums, with this phone's word already in them */
function sums(k){ if(!wide(k)){ const p = people(k); return { u:p.filter(x => x.v > 0).length, d:p.filter(x => x.v < 0).length, s:0, w:[0,0,0,0,0] }; }
  const n = (nums[k] && nums[k].n) || FIELDS.map(() => 0), w = sig(mine[k], true), s = (mine[k] || {}).sent || NIL, v = n.map((x, i) => Math.max(0, x + (+w[i]) - (+s[i])));
  return { u:v[0], d:v[1], s:v[2], w:v.slice(3) }; }
export function score(r){ const k = key(r); if(!k || !live()) return -1; const n = sums(k); return !wide(k) ? n.u - n.d : n.u + n.d >= FEW ? n.u / (n.u + n.d) : (n.u - n.d) / 1000; }

/* ── what is drawn ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const UP = "M3.500 10.500h4v9.500h-4zM7.500 10.500l4-7.500c1.600 0 2.700 1.100 2.700 2.700V9h4.600a2 2 0 0 1 2 2.300l-1.200 7a2 2 0 0 1-2 1.700H7.500";
const thumb = (v, n) => `<svg class="socth${v<0?" dn":""}" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${UP}"/></svg>`;
const count = n => n < 1000 ? String(n) : (Math.floor(n / 100) / 10).toLocaleString(A.dateLoc()) + "k";
const heads = (n, w) => n ? w + ", " + (n === 1 ? A.t("1 person") : A.tf("{n} people", { n })) : w;
const tint = n => [...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 5;   // a face's colour, from the name
const faces = (p, max) => `<span class="socfc" aria-hidden="true">${p.slice(-max).map(x => `<i class="c${tint(x.n)}">${A.esc((x.n[0] || "?").toUpperCase())}<em class="${x.v<0?"dn":"up"}">${thumb(x.v, 9)}</em></i>`).join("")}</span>`;
function names(p){ const some = v => p.filter(x => x.v === v), list = a => a.length < 2 ? a.join("") : A.tf("{x} and {y}", { x:a.slice(0, -1).join(", "), y:a[a.length - 1] });
  const part = v => { const a = some(v), me = a.some(x => x.me), o = a.filter(x => !x.me).map(x => x.n), x = o.length > 4 ? o.slice(0, 3).join(", ") + " +" + (o.length - 3) : list(o); if(!a.length) return "";
    return me && o.length ? A.tf(v>0 ? "You and {x} like it" : "You and {x} don't like it", { x }) : me ? A.t(v>0 ? "You like it" : "You don't like it") : A.tf(o.length > 1 ? (v>0 ? "{x} like it" : "{x} don't like it") : v>0 ? "{x} likes it" : "{x} doesn't like it", { x }); };
  return [part(1), part(-1)].filter(Boolean).join(". "); }
export function rowHTML(r, isSaved){ const k = key(r); if(!live() || !k) return ""; ask([k], 120000);
  const n = sums(k), m = mine[k] || {}, all = wide(k), p = people(k), cs = comments(k).length, btn = (v, c, w) => `<button data-soc="${v}" class="${v>0?"up":"dn"}${m.v===v?" on":""}" aria-pressed="${m.v===v}" aria-label="${A.esc(heads(c, A.t(w)))}">${thumb(v, 22)}${c ? `<span>${count(c)}</span>` : ""}</button>`;
  return `<div class="socrow">${all ? `<button data-socsave class="sv${isSaved?" on":""}" aria-pressed="${!!isSaved}" aria-label="${A.esc(heads(n.s, A.t(isSaved ? "Saved" : "Save")))}">${H.BOOKMARK(21)}${n.s ? `<span>${count(n.s)}</span>` : ""}</button>` : ""}${btn(1, n.u, "Like")}${btn(-1, n.d, "Dislike")}<button data-soccm aria-label="${A.esc(cs ? A.tf(cs === 1 ? "1 comment" : "{n} comments", { n:cs }) : A.t("Write a comment"))}">${BUBBLE(21)}${cs ? `<span>${count(cs)}</span>` : ""}</button></div>
    ${p.some(x => !x.me) ? `<div class="socwho">${faces(p, 5)}<span>${A.esc(names(p))}</span></div>` : ""}
    ${all && m.v === 1 ? `<div class="prfilt libscroll socw" role="group" aria-label="${A.t("What did you like?")}"><span>${A.t("What did you like?")}</span>${WORDS.map(([w, l]) => { const on = (m.t || "").includes(w); return `<button data-socw="${w}" class="${on?"on":""}" aria-pressed="${on}">${A.t(l)}</button>`; }).join("")}</div>` : ""}`; }
/* under the ingredients or the method: how many, and the words picked most. Nothing until somebody has rated it */
export function boxHTML(r){ const k = key(r); if(!live() || !k || !wide(k)) return ""; const n = sums(k), all = n.u + n.d; if(!all) return "";
  const w = WORDS.map((x, i) => [x[1], n.w[i]]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  return `<section class="socbox"><h3>${A.t("Everyone's ratings")}</h3><div class="socbar" aria-hidden="true"><i style="flex:${n.u}"></i><i style="flex:${n.d}"></i></div>
    <p><span class="up">${thumb(1, 18)}${A.esc(A.tf("{n} liked", { n:count(n.u) }))}</span><span class="dn">${thumb(-1, 18)}${A.esc(A.tf("{n} disliked", { n:count(n.d) }))}</span></p>${w.length ? `<div class="socws">${w.map(x => `<span>${A.t(x[0])} ${count(x[1])}</span>`).join("")}</div>` : ""}</section>`; }
/* ── comments (k:'c', x the words; k:'l', c the comment somebody likes): the list's people only ─────────────────────────────────────────────────────────── */
const BUBBLE = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.500 11.500a8 8 0 0 1-8.500 7.500 9 9 0 0 1-3.500-.700L4 20l1.300-3.700A7 7 0 0 1 3.500 11.500 8 8 0 0 1 12 4a8 8 0 0 1 8.500 7.500z"/></svg>`;
let draft = { k:"", x:"" };   // what is being written, kept through a redraw
function onList(x){ const I = A.accessInfo || {}; return x.uid === A.myUid() || !I.acl || I.acl[x.uid] === true; }
const nameOf = x => String(((A.accessInfo || {}).names || {})[x.uid] || x.by || "").trim() || "?";
/* the comments of a recipe, the most liked first, then the newest: [{ id, x, n: name, at, mine, likes, on }]. One like a name, as with the thumbs */
function comments(k){ const u = A.myUid(), out = [], by = new Map(); if(!recs) return out;
  for(const [id, x] of recs){ if(x.r !== k || !onList(x)) continue; if(x.k === "c" && x.x) out.push({ id, x:String(x.x), n:x.uid === u ? A.me || nameOf(x) : nameOf(x), at:+x.at || 0, mine:x.uid === u }); else if(x.k === "l" && x.v === 1){ if(!by.has(x.c)) by.set(x.c, []); by.get(x.c).push(x); } }
  out.forEach(c => { const l = by.get(c.id) || []; c.likes = new Set(l.map(x => x.uid === u ? A.me || nameOf(x) : nameOf(x)).filter(n => n !== c.n)).size; c.on = l.some(x => x.uid === u); }); return out.sort((a, b) => b.likes - a.likes || b.at - a.at); }
function when(at){ const m = Math.round((at - Date.now()) / 60000), R = new Intl.RelativeTimeFormat(A.dateLoc(), { numeric:"auto" }); return m > -2 ? A.t("just now") : m > -60 ? R.format(m, "minute") : m > -1440 ? R.format(Math.round(m / 60), "hour") : m > -43200 ? R.format(Math.round(m / 1440), "day") : m > -525600 ? R.format(Math.round(m / 43200), "month") : R.format(Math.round(m / 525600), "year"); }
export function commentsHTML(r){ const k = key(r); if(!live() || !k) return ""; const L = comments(k), x = draft.k === k ? draft.x : "";
  return `<section class="socbox" id="socCm"><h3>${A.t("Comments")}${L.length ? " · " + L.length : ""}</h3><div class="socnew"><textarea id="socText" rows="1" maxlength="600" placeholder="${A.t(L.length ? "Add a comment" : "What would you change?")}" aria-label="${A.t("Your comment")}" autocapitalize="sentences">${A.esc(x)}</textarea><button id="socPost">${A.t("Post")}</button></div><p class="rpnote">${A.t("Only the people on your list can read it.")}</p>
    ${L.map(c => `<div class="soccm"><span class="socfc" aria-hidden="true"><i class="c${tint(c.n)}">${A.esc((c.n[0] || "?").toUpperCase())}</i></span><div><b>${A.esc(c.n)}</b> <small>${A.esc(when(c.at))}</small><p>${A.esc(c.x)}</p><span class="socac">${c.mine ? (c.likes ? `<span role="img" aria-label="${A.esc(heads(c.likes, A.t("Like")))}">${thumb(1, 17)}${count(c.likes)}</span>` : "") + `<button data-socdel="${A.esc(c.id)}">${A.t("Delete")}</button>` : `<button data-soclike="${A.esc(c.id)}" class="${c.on?"on up":""}" aria-pressed="${c.on}" aria-label="${A.esc(heads(c.likes, A.t("Like this comment")))}">${thumb(1, 17)}${c.likes ? count(c.likes) : ""}</button>`}</span></div></div>`).join("")}</section>`; }
function rec(id, x){ if(x) recs.set(id, x); else recs.delete(id); const at = A.ref("lists", A.listCode, "social", id); (x ? A.put(at, x) : A.del(at)).catch(e => console.warn("[comments] not saved", e && (e.code || e.message))); A.render(); }
const say2 = (k, u, o) => Object.assign({ r:k, uid:u, by:String(A.me || "").slice(0, 60), at:Date.now() }, o);
function post(r){ const k = key(r), u = A.myUid(), x = (draft.k === k ? draft.x : "").trim().slice(0, 600); if(!x){ A.showToast(A.t("Write a comment first")); return; } if(!u || !recs){ A.showToast(A.t("Not connected yet. Try again in a moment.")); return; }
  draft = { k:"", x:"" }; rec("c_" + k + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + "__" + u, say2(k, u, { k:"c", x })); }
function like(r, id){ const u = A.myUid(), at = "l_" + id + "__" + u, was = recs && recs.get(at); if(!u || !recs) return; rec(at, say2(key(r), u, { k:"l", c:id, v:was && was.v === 1 ? 0 : 1 })); }
function unsay(id){ const was = recs && recs.get(id); if(!was) return; rec(id, null); A.showAction(A.t("Comment deleted"), A.t("Undo"), () => { if(recs) rec(id, was); }); }
/* on a tile: the share who like it from ten ratings on, how many before that; faces when it is only the list */
export function tileHTML(r){ const k = key(r); if(!live() || !k) return { sub:"", top:"" }; const n = sums(k);
  if(!wide(k)){ const p = people(k); return { sub:"", top:p.length ? faces(p, 4) + `<span class="sr">${A.esc(names(p))}. </span>` : "" }; }
  const all = n.u + n.d, x = all >= FEW ? Math.round(n.u / all * 100) + "%" : n.u ? count(n.u) : ""; return { top:"", sub:x ? `<span class="soct">${thumb(1, 13)}${x}</span>` : "" }; }
/* asked once, at the first like or dislike: nothing has been sent before the answer */
export function sheetHTML(){ return asking && live() ? `<div class="sheet-bg" id="socBg"><div class="sheet" id="socSheet" role="dialog" aria-modal="true" aria-label="${A.t("Count your likes with everyone's?")}">
    <div class="disp rdtitle">${A.t("Count your likes with everyone's?")}</div>
    <p class="hint" style="text-align:left">${A.t("Your likes, dislikes and saves are added to everyone's numbers, without your name. People on your list see your name.")}</p>
    <button class="newlist" id="socAll">${A.t("Count them with everyone's")}</button><button class="optaction" id="socList">${A.t("Keep them on my list")}</button>
    <p class="hint">${A.t("You can change this in Settings, Planning.")}</p></div></div>` : ""; }
export function wire(r, onSave){ const app = A.app, all = (s, f) => app.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); });
  if(r){ all("[data-soc]", b => vote(r, +b.dataset.soc)); all("[data-socw]", b => word(r, b.dataset.socw)); all("[data-socsave]", () => onSave()); const w = app.querySelector(".socw"); if(w){ w.scrollLeft = wx; w.addEventListener("scroll", () => { wx = w.scrollLeft; }, { passive:true }); } }
  if(r){ all("[data-soccm]", () => { const e = app.querySelector("#socCm"); if(e) e.scrollIntoView({ block:"start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }); all("#socPost", () => post(r)); all("[data-soclike]", b => like(r, b.dataset.soclike)); all("[data-socdel]", b => unsay(b.dataset.socdel));
    const t = app.querySelector("#socText"); if(t){ const fit = () => { t.style.height = "auto"; t.style.height = Math.min(180, t.scrollHeight + 3) + "px"; }; if(t.value) fit(); t.oninput = () => { draft = { k:key(r), x:t.value }; fit(); }; } }
  all("#socAll", () => setMode("e")); all("#socList", () => setMode("l")); const bg = app.querySelector("#socBg"); if(bg) bg.onclick = e => { if(e.target === bg){ asking = false; A.render(); } }; }
let wx = 0;
/* Delete my account: every vote taken back and its record deleted, and this account's words on the open list */
export async function wipe(){ const u = A.myUid(); if(!u) return; try{ localStorage.setItem("ml_soc", "l"); }catch(e){}
  for(const k of Object.keys(mine)) if(k[0] === "w" && (mine[k].sent || NIL) !== NIL){ await move(k, u, NIL); mine[k].sent = NIL; await A.del(A.ref("ratings", k, "votes", u)).catch(() => {}); }
  if(recs) for(const [id, x] of recs) if(x.uid === u) await A.del(A.ref("lists", A.listCode, "social", id)).catch(() => {}); }
