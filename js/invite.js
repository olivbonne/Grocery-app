/* Market List — sharing a list: the Share list sheet, the page an invite opens on, and Join with a link.
   What it needs from the app comes through A — one object (INVITE_APP) the app hands to boot(A). The link's logic is js/sharekey.js.

   An iPhone keeps Safari and a Home Screen app apart (storage and sign-in), and a link always opens in Safari. So the page an invite
   opens on has Copy invite, and Your lists has Join with a link, for someone whose lists are in the Home Screen app. */
import { keyEnd, keyOver, keyShares, openKey, shutKey, inviteIn, moreOut, waLink, smsLink, SHARE_DAYS } from "./sharekey.js?v=4.11";
import { qrSVG } from "./qr.js?v=4.11";
let A = null;   // the app's side: set by boot() before anything here runs
export function boot(app){ A = app; }
const SPIN = `<span class="spin" aria-hidden="true"></span>`, MAX_PHONES = 12;   // access/{code}'s limit in firebase/firestore.rules
const later = (p, ms) => { let n; return Promise.race([p, new Promise((_, no) => { n = setTimeout(() => no(new Error("timeout")), ms); })]).finally(() => clearTimeout(n)); };
const refused = e => /permission/i.test(String((e && (e.code || e.message)) || ""));
const slow = () => A.t(typeof navigator !== "undefined" && navigator.onLine === false ? "No connection. Try again when you're online." : "No answer from the database — check the signal and try again.");
function keep(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }

/* ---- the link's key ---- read and changed in ONE step at the server (a transaction), never from this phone's copy: a phone that has
   been away would otherwise hand out, or bring back, a key someone cancelled meanwhile. how: "" (the current link, or a new one when
   there is none), "new", "off", "tidy" (only switch off a link past its end). → the record as it now is */
async function setKey(code, how){ const uid = A.myUid(), r = A.ref("access", code); if(!uid || !r || !A.has("runTransaction")) throw new Error("timeout");
  for(let i = 0; ; i++){ let made = false;
    const d = await later(A.tx(r, d => { const now = Date.now(); made = !d;
      if(!d) return { acl:{ [uid]:true }, names:{ [uid]:A.me||"" }, joinKey:openKey(now), openUntil:now + 30*864e5 };   // the rules want a new record open for 20 days at least; closed on the second turn
      if(!(d.acl||{})[uid]) throw Object.assign(new Error("permission"), { code:"permission-denied" });
      const part = {}, over = keyOver(d.joinKey, now);
      if(how === "off" || (how === "tidy" && over && keyEnd(d.joinKey))) part.joinKey = shutKey();
      else if(how === "new" || (!how && !keyShares(d.joinKey, now))) part.joinKey = openKey(now);
      if(how !== "tidy" && (d.openUntil||0) > now) part.openUntil = 0;   // a new list's first month, when its code alone lets someone in
      const out = Object.keys(d.acl||{}).filter(x => d.acl[x] !== true);   // people taken off still used up places
      if(out.length && how !== "tidy" && A.has("deleteField")) for(const f of ["acl","names","joinProof"]){ const m = {}; out.forEach(x => { if(x in (d[f]||{})) m[x] = A.gone(); }); if(Object.keys(m).length) part[f] = m; }
      return Object.keys(part).length ? part : null; }), 15000);
    if(made && i < 2) continue;
    keep("ml_jk_"+code, d.joinKey); A.accessKnown(code, d); return d; } }
export function linkTidy(code){ setKey(code, "tidy").catch(() => {}); }
/* the shortcuts' links (Siri, a shared recipe) carry the key too: a live one is made ready when their page opens */
let _readying = "";
export function linkReady(code){ let k = ""; try{ k = localStorage.getItem("ml_jk_"+code) || ""; }catch(e){}
  if(keyShares(k, Date.now()) || _readying === code) return; _readying = code;
  setKey(code, "").then(() => A.render()).catch(() => {}).finally(() => { setTimeout(() => { _readying = ""; }, 5000); }); }

/* ---- the Share list sheet ---- */
let sheet = null;   // { code, busy, err, d, off, qr }
/* home: one invitation for the week, the recipes and every list (v4.11): the home list's link, with the other lists' keys in it */
export function shareOpen(code, home){ sheet = { code, busy:true, home:!!home && code===A.homeCode() }; A.closeLists(); A.render(); shareKey(""); }
function shareKey(how){ const s = sheet; if(!s) return; s.busy = true; s.err = ""; draw();
  setKey(s.code, how).then(async d => { if(s.home && how !== "off"){ s.more = []; for(const l of A.getLists().filter(l => l.code !== s.code && !/sandbox/i.test(l.name||"")).slice(0, 6)){ try{ const e = await setKey(l.code, ""); s.more.push({ code:l.code, k:e.joinKey, n:l.name }); }catch(e){} } } return d; }).then(d => { if(sheet !== s) return; s.busy = false; s.d = d; s.off = !keyShares(d.joinKey, Date.now()); if(s.off) s.qr = false; draw(); })
    .catch(e => { if(sheet !== s) return; s.busy = false; s.err = refused(e) ? A.t("You're not on this list any more, or its link has changed. Ask someone on it for a new link.") : slow(); draw(); }); }
function draw(){ A.renderOnly("shareBg", shareHTML, wireShare); }
function listName(code){ return (code === A.listCode && A.state.name) || (A.getLists().find(l => l.code === code) || {}).name || "Groceries"; }
export function linkFor(code, k, home, more){ return location.origin + location.pathname + "?list=" + code + "&k=" + encodeURIComponent(k) + (home ? "&home=1" + (more && more.length ? "&more=" + moreOut(more) : "") : ""); }
function until(k){ const e = keyEnd(k); return e - Date.now() > (SHARE_DAYS - .1)*864e5 ? A.tf("Valid for {n} days", { n:SHARE_DAYS })
  : A.tf("Valid until {d}", { d:new Date(e).toLocaleString(A.dateLoc(), { weekday:"short", day:"numeric", month:"short", hour:"numeric", minute:"2-digit" }) }); }
const COPY = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11.5" height="11.5" rx="2.5"/><path d="M5.5 15H5a1.8 1.8 0 0 1-1.8-1.8V5A1.8 1.8 0 0 1 5 3.2h8.2A1.8 1.8 0 0 1 15 5v.5"/></svg>`;
const QR = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><path d="M14 14h2.5v2.5H14zM18.5 18.5H21M18.5 14H21v2M14 20.5h2.5" stroke-linecap="round"/></svg>`;
export function shareHTML(){ const s = sheet; if(!s) return ""; const nm = A.esc(listName(s.code)), d = s.d, url = d ? linkFor(s.code, d.joinKey, s.home, s.more) : "";
  const n = d ? Object.values(d.acl||{}).filter(x => x === true).length : 0;
  const msg = (s.home ? A.t("Join our household on Market List:") : A.tf("Join my list “{x}” on Market List:", { x:listName(s.code) })) + " " + url;
  const body = s.busy ? `<div class="rcbusy" role="status" aria-live="polite">${SPIN}${A.t("Getting the link…")}</div>`
    : s.err ? `<div class="rpterr" role="alert">${A.esc(s.err)}</div><button class="optaction" id="shAgain">${A.t("Try again")}</button>`
    : s.off ? `<div class="shnote" role="status">${A.t("The link is off. Nobody new can join. The people already on the list stay on it.")}</div><button class="newlist" id="shNew">${A.t("Make a new link")}</button>`
    : `<div class="shlink"><span class="shurl" id="shUrl">${A.esc(url)}</span><button class="shic${s.qr?' on':''}" id="shQr" aria-label="${A.t("Show a QR code")}" aria-expanded="${!!s.qr}">${QR}</button><button class="shic" id="shCopy" aria-label="${A.t("Copy link")}">${COPY}</button></div>
      <div class="shnote">${A.esc(until(d.joinKey))}</div>
      ${s.qr ? `<div class="shqr">${qrSVG(url, A.t("QR code of the link"))}<div class="shnote">${A.t("They point their phone's camera at it.")}</div></div>` : ""}
      ${n >= MAX_PHONES ? `<div class="rpterr">${A.tf("{n} phones can open this list, the most it takes. Take one off first, in People.", { n })}</div>` : ""}
      <div class="shrow"><a class="optaction" id="shWa" href="${A.esc(waLink(msg))}" target="_blank" rel="noopener">WhatsApp</a><a class="optaction" id="shSms" href="${A.esc(smsLink(msg))}">SMS</a></div>
      <button class="newlist" id="shGo">${A.t("Share link")}</button>
      <div class="shrow shsmall"><button class="acctlink" id="shNew">${A.t("Make a new link")}</button><button class="acctlink" id="shOff">${A.t("Turn the link off")}</button></div>`;
  return `<div class="sheet-bg" id="shareBg"><div class="sheet" id="shareSheet" role="dialog" aria-labelledby="shareT">
    <div class="disp" id="shareT">${A.t(s.home ? "Invite someone home" : "Add a member")}</div><div class="shsub">${s.home ? A.t("For family or flatmates. They share it all: the week, the recipes and every shopping list.") : A.tf("Anyone with the link becomes a member of {x}.", { x:`<b>${nm}</b>` })}</div>
    ${body}
    ${d && s.code === A.listCode ? `<button class="shppl" id="shPeople"><span>${A.t("People on the list")}</span><b>${A.people().length}</b><span class="shgo" aria-hidden="true">›</span></button>` : ""}
  </div></div>`; }
function copy(text, said){ if(A.hasClipboard()) Promise.resolve().then(() => A.copyText(text)).then(() => A.showToast(said), () => A.showToast("Couldn't copy it. Press and hold the link instead."));
  else A.showToast("Couldn't copy it. Press and hold the link instead."); }
export function wireShare(){ const q = id => document.getElementById(id), s = sheet, bg = q("shareBg"); if(!s || !bg) return;
  bg.onclick = e => { if(e.target === bg){ sheet = null; A.render(); } };
  const on = (id, fn) => { const e = q(id); if(e) e.onclick = fn; }, url = s.d ? linkFor(s.code, s.d.joinKey, s.home, s.more) : "";
  on("shAgain", () => shareKey("")); on("shCopy", () => copy(url, "Link copied"));
  on("shQr", () => { s.qr = !s.qr; draw(); });
  on("shNew", () => { if(s.off || confirm(A.t("Make a new link? The old one stops working for anyone not already on the list."))) shareKey("new"); });
  on("shOff", () => { if(confirm(A.t("Turn the link off? It stops working for anyone not already on the list."))) shareKey("off"); });
  on("shGo", () => { if(A.hasShare()) A.share({ title:"Market List", text:s.home ? A.t("Join our household on Market List:") : A.tf("Join my list “{x}” on Market List:", { x:listName(s.code) }), url }).catch(() => {}); else copy(url, "Link copied"); });
  on("shPeople", () => { sheet = null; A.toPeople(); }); }

/* ---- the page an invite opens on ---- asked before joining, so a tap on a link never adds anyone by itself */
export function inviteHTML(){ const I = A.invite, over = !I.err && keyOver(I.k, Date.now()), bad = over || I.err === "refused", nm = A.me;
  const why = over ? A.t("This invite has expired. Ask for a new one.")
    : I.err === "refused" ? A.t("This invite no longer works: it was turned off or replaced, or the list has as many phones as it takes. Ask for a new one.") : I.err;
  return `<div class="onb" id="invitePage"><h1>${A.t(I.home ? "You're invited to share a household" : "You're invited to a shared list")}<span class="dot">.</span></h1>
    ${why ? `<p class="rpterr" role="alert">${A.esc(why)}</p>` : `<p>${A.t(I.home ? "You'll share one week of dinners, one set of recipes and the shopping lists. What you add, they see, and you see theirs." : "Join, and you see what the others add and tick, and they see yours.")}</p>`}
    ${I.busy ? `<div class="rcbusy" role="status" aria-live="polite" style="margin-top:24px">${SPIN}${A.t("Joining…")}</div>`
      : bad ? `<button class="newlist" id="invPaste" style="margin-top:24px">${A.t("Join with another link")}</button>`
      : nm ? `<button class="newlist" id="invGo" style="margin-top:24px">${A.tf("Join as {x}", { x:A.esc(nm) })}</button>`
      : `<div class="lbl-cap" style="margin-top:24px">${A.t("Your name")}</div><div class="joinrow"><input id="invName" value="${A.esc(I.name||"")}" maxlength="40" autocomplete="given-name" aria-label="${A.t("Your name")}" /><button id="invGo">${A.t("Join")}</button></div>`}
    ${I.busy ? "" : `<button class="optaction" id="invNo">${A.t(A.hold ? "Start my own list instead" : "Not now")}</button>`}
    ${!bad && !I.busy && A.isAppleMobile() && !A.isHomeScreenApp() ? `<div class="installcard invapp"><div class="ic-t">${A.t("Is Market List already on your Home Screen?")}</div><div class="ic-b">${A.t("This is Safari, which doesn't know the app's lists. Copy the invite, open the app, tap the list's name at the top, then Join with a link.")}</div><div class="ic-btns"><button class="optaction" id="invCopy">${A.t("Copy invite")}</button></div></div>` : ""}</div>${joinHTML()}`; }
export function wireInvite(){ const I = A.invite, q = id => document.getElementById(id), on = (id, fn) => { const e = q(id); if(e) e.onclick = fn; }, n = q("invName"), go = () => inviteJoin(n ? n.value : A.me);
  if(n){ n.oninput = () => { I.name = n.value; }; n.onkeydown = e => { if(e.key === "Enter") go(); }; }
  on("invGo", go); on("invNo", () => A.inviteDrop()); on("invCopy", () => copy(linkFor(I.code, I.k, I.home, I.more), "Invite copied. Now open the app.")); on("invPaste", () => { joining = { v:"" }; A.render(); });
  wireJoin(); }
async function inviteJoin(name){ const I = A.invite, nm = String(name||"").trim().slice(0, 40); if(!I || I.busy) return;
  if(!nm){ I.err = A.t("Type your name first."); A.render(); return; }
  I.name = nm; I.err = ""; if(keyOver(I.k, Date.now())){ A.render(); return; } I.busy = true; A.render();
  try{ const end = Date.now() + 15000; while(!(A.myUid() && A.storeReady())){ if(Date.now() > end) throw new Error("timeout"); await new Promise(r => setTimeout(r, 150)); }   // the quiet sign-in of a phone just opened
    const u = A.myUid(); await later(A.put(A.ref("access", I.code), { acl:{ [u]:true }, names:{ [u]:nm }, joinProof:{ [u]:I.k } }, true), 15000);
    if(A.invite === I) A.inviteDone(I, nm); }
  catch(e){ if(A.invite !== I) return; I.busy = false; I.err = refused(e) ? "refused" : slow(); A.render(); } }

/* ---- Join with a link ---- */
let joining = null;   // { v, err }
export function joinOpen(){ joining = { v:"" }; A.closeLists(); A.render(); }
export function joinHTML(){ const j = joining; if(!j) return "";
  return `<div class="sheet-bg kbpin" id="joinBg"><div class="sheet" id="joinSheet" role="dialog" aria-labelledby="joinT">
    <div class="disp" id="joinT">${A.t("Join with a link")}</div><div class="shsub">${A.t("Copy the invite you were sent (press and hold the message), then paste it here.")}</div>
    <div class="shlink"><input id="joinV" value="${A.esc(j.v)}" placeholder="${A.t("Paste the invite")}" aria-label="${A.t("Paste the invite")}" autocomplete="off" autocapitalize="off" spellcheck="false" />${A.canPaste() ? `<button class="shpaste" id="joinPaste">${A.t("Paste")}</button>` : ""}</div>
    ${j.err ? `<div class="rpterr" role="alert">${A.esc(j.err)}</div>` : ""}
    <button class="newlist" id="joinGo">${A.t("Join")}</button></div></div>`; }
export function wireJoin(){ const j = joining, q = id => document.getElementById(id), bg = q("joinBg"); if(!j || !bg) return; const v = q("joinV"), again = () => A.renderOnly("joinBg", joinHTML, wireJoin);
  bg.onclick = e => { if(e.target === bg){ joining = null; A.render(); } };
  v.oninput = () => { j.v = v.value; }; v.onkeydown = e => { if(e.key === "Enter") go(); };
  const go = () => { const one = A.shareIn(j.v); if(one){ joining = null; A.render(); A.shareArrive(one); return; } const i = inviteIn(j.v); if(!i){ j.err = A.t("That isn't a Market List invite. It is a link with ?list= in it."); again(); return; }
    if(keyOver(i.k, Date.now())){ j.err = A.t("This invite has expired. Ask for a new one."); again(); return; }
    joining = null; A.invite = i; A.render(); if(A.me) inviteJoin(A.me); };
  q("joinGo").onclick = go;
  const p = q("joinPaste"); if(p) p.onclick = () => { Promise.resolve().then(() => A.readText()).then(x => { j.v = String(x||"").trim(); if(joining === j){ if(j.v) go(); else { j.err = A.t("Nothing was copied yet."); again(); } } }, () => { j.err = A.t("Press and hold the box, then Paste."); if(joining === j) again(); }); }; }
