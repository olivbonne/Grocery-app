/* Talk without the keyboard, on an iPhone. O, 27 December 2026: "make the option to talk directly on for everyone. The listening shall be automatic as
   soon user press the talk microphone, make a small animation showing listening. The transcription should send it directly to the smart add without user
   having to do anything".

   Pressing Talk opens this sheet and listens. At each pause the words said so far go to Google (api/voice.js) and what comes back goes to Smart add by
   itself, so the items show while the person goes on; a few seconds of quiet end it. Then one press adds them all. A bin takes a row away, a press on
   a row opens it in Smart add's own review. Google gets whole pieces of sound, not a stream, so words cannot show in the middle of a sentence.

   ON unless a person turns it off on their phone (ml_talkrec = "0", in both APP_EXCLUDE lists): O's choice, which replaced the start switched off of v3.95.
   The line that says where the voice goes stays on the sheet, and the keyboard's microphone is one press away. Other phones keep their own listening
   sheet (v2.57).

   On Recipes the same sheet writes down a dish or a whole recipe read out (O, 27 December 2026: "talk, type, photo same as shop"): the app passes words(), nothing goes to
   Smart add, what was said shows as it comes back, and at the end words() gets all of it. A recipe has longer pauses and takes longer, so it waits longer once more than a dish was said.

   The sheet is its own element in <body>, so a render (another phone ticked something) never touches it. */
import { canRecord, listenStart, soundOpen, isAppleMobile, isNativeApp } from "./platform.js?v=4.04";

const KEY = "ml_talkrec", DONE = 3500, NOTHING = 8000, MAX = 90000, BLIND = 28000, QUIET = 0.01, BARS = 24;   // ms; QUIET: below this peak nothing was picked up, and a model makes words up from silence
const WHY = { quota:"Today's readings are used up. The keyboard's microphone still works.", busy:"Google is busy right now. Try again, or use the keyboard's microphone.", offline:"You're offline. The keyboard's microphone still works." };
const LOST = "The words didn't come back. Try again, or use the keyboard's microphone.", NONE = "Nothing was heard. Try again, a little closer.";
export function canTalkRec(){ return isAppleMobile() && !isNativeApp() && canRecord(); }
export function talkRecOn(){ try{ return canTalkRec() && localStorage.getItem(KEY)!=="0"; }catch(e){ return canTalkRec(); } }
export function setTalkRec(on){ try{ localStorage.setItem(KEY, on ? "1" : "0"); }catch(e){} }

let A = null, box = null, st = "", mic = null, run = 0, err = "", began = 0, blind = false, back = null;   // st: mic (asking the phone) | on (listening) | off
let said = [], kept = [], fresh = [], from = 0, upto = 0, asking = false, ending = false, gen = 0, adding = false, bars = [];
/* said: one { text, done } per piece, in the order spoken. The rows are kept (what a person has changed) then fresh (Smart add's answer for the pieces
   from..upto): each new piece is read together with the ones before it, so "two litres of… milk" is one item */
const heard = ()=>{ const x = said.map(y=>y.text).filter(Boolean); return x.join(x.join(" ").length>60 ? ". " : " "); }, long = ()=>!!A.words && heard().length>60;
const rows = ()=>kept.concat(fresh), waiting = ()=>ending || said.some(x=>!x.done) || asking, live = ()=>st==="mic" || st==="on";

/* app: { t, tf, esc, cap, lang(), icons:{ mic, bin, tick }, icon(name, cat), amt(w), has(name), apiFetch, read(text) → rows or null, plain(text) → rows, add(rows), edit(rows, i), keyboard(), words(text, cut) (instead of the rows; cut: a part of it was lost) } */
export function openTalk(app){ if(box) return; A = app; back = document.activeElement;
  said = []; kept = []; fresh = []; from = upto = 0; asking = adding = ending = false; err = ""; gen++; bars = Array(BARS).fill(0);
  box = document.createElement("div"); box.className = "sheet-bg"; box.id = "talkBg"; const { t, esc } = A;
  box.innerHTML = `<div class="sheet voicesheet talksheet" id="talkSheet" role="dialog" aria-modal="true" aria-labelledby="talkT">
    <div class="voicehead"><span class="voicemic" id="talkDot" aria-hidden="true">${A.icons.mic}</span>
      <div class="voicettl"><div class="voicetitle" id="talkT"></div><div class="voicestatus" id="talkState" role="status"></div></div>
      <button class="voiceclose" id="talkX" aria-label="${esc(t("Close"))}">×</button></div>
    <div class="rpterr" id="talkErr" role="alert" hidden></div>
    <div class="voicehint" id="talkHint">${esc(t(A.words ? "Say a dish, like “mushroom quiche”, or read a whole recipe out." : "e.g. “two litres of milk, butter, six eggs…”"))}</div>
    <div class="voicelist" id="talkRows"></div>
    <div class="voicebottom" id="talkFoot"></div>
    <div class="talknote">${esc(t("Your voice goes to Google to become text. The app keeps no recording."))} <button id="talkKbd">${esc(t("Use the keyboard"))}</button></div></div>`;
  box.onclick = e=>{ if(e.target===box && !rows().length && !waiting()) closeTalk(); };   // a press beside it does not throw items away
  document.body.appendChild(box); document.addEventListener("keydown", key, true); document.addEventListener("visibilitychange", away);
  box.querySelector("#talkX").onclick = closeTalk; box.querySelector("#talkKbd").onclick = keys;
  listen(); box.querySelector("#talkX").focus({ preventScroll:true }); }
export function closeTalk(){ if(!box) return; hush(); run++; gen++; st = ""; document.removeEventListener("keydown", key, true); document.removeEventListener("visibilitychange", away);
  box.remove(); box = null; const b = back; back = null; if(b && b.isConnected) try{ b.focus({ preventScroll:true }); }catch(e){} }
function keys(){ closeTalk(); A.keyboard(); }   // inside the tap: an iPhone raises the keyboard only then
function hush(){ if(mic){ mic.cancel(); mic = null; } }
function away(){ if(!document.hidden || !live()) return; hush(); run++; st = "off"; ending = false; said.forEach(x=>{ x.done = true; }); err = A.t("The app was left while listening, so it stopped."); draw(); }
function key(e){ if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); closeTalk(); return; }
  if(e.key!=="Tab") return; const f = [...box.querySelectorAll("button")].filter(b=>!b.disabled), i = f.indexOf(document.activeElement); e.preventDefault(); f[(i+(e.shiftKey ? -1 : 1)+f.length)%f.length].focus(); }

async function listen(){ const me = ++run, t = A.t; let n, late = false; err = ""; st = "mic"; adding = ending = false; bars.fill(0);
  const ask = listenStart({ piece:b=>{ if(me===run) piece(b); }, tick:x=>{ if(me===run && st==="on") tick(x); }, lost:()=>{ if(me===run){ mic = null; st = "off"; settle(); } } });   // first of all: inside the tap
  draw();
  try{ const got = await Promise.race([ask, new Promise((_, rej)=>{ n = setTimeout(()=>{ late = true; rej(new Error("wait")); }, 60000); })]);
    if(me!==run){ got.cancel(); return; } mic = got; st = "on"; began = Date.now(); blind = false; draw(); }
  catch(e){ if(late) ask.then(g=>g.cancel(), ()=>{}); if(me!==run) return; st = "off";
    err = e && e.name==="NotAllowedError" ? t("Your phone didn't let the app use the microphone. The keyboard's microphone still works.") : t("The microphone didn't start. Try again, or use the keyboard's microphone."); draw(); }
  finally{ clearTimeout(n); } }
let shown = 0, shownN = 0;
function tick(x){ const now = Date.now(), old = now-began;
  const no = !x.measured && old>1500; if(no!==blind){ blind = no; draw(); }   // no level (yet): ✓ ends it
  if(blind ? old>=BLIND : (x.spoke ? x.quiet>=(long() ? 2*DONE : DONE) : x.quiet>=NOTHING) || old>=(A.words ? 3*MAX : MAX)){ finish(); return; }
  if(now-shown<90) return; shown = now; bars.push(x.level); bars.shift(); const e = box.querySelectorAll("#talkWave i"); bars.forEach((v, i)=>{ if(e[i]) e[i].style.transform = `scaleY(${(.12+.88*v).toFixed(2)})`; }); }
async function finish(){ if(st!=="on" || !mic) return; const m = mic, me = run; mic = null; st = "off"; ending = true; draw(); await m.finish(); if(me!==run) return; ending = false; settle(); }   // ending: the last words are still on their way, so Add waits

/* one piece of speech: its words, then Smart add */
async function piece(blob){ const me = run, p = { text:"", done:false }; said.push(p); draw(); let why = "";
  try{ const lv = blob.size ? await soundOpen(blob) : null;
    if(blob.size && !(lv && lv.peak<QUIET)){
      const url = await new Promise((res, rej)=>{ const f = new FileReader(); f.onload = ()=>res(String(f.result)); f.onerror = ()=>rej(f.error || new Error("read")); f.readAsDataURL(lv ? lv.wav : blob); });
      const j = await post({ audio:url, lang:A.lang() }); if(j.err) why = A.t(WHY[j.err] || LOST); else p.text = String(j.text||"").trim().replace(/[.,;]+$/, ""); } }
  catch(e){ why = A.t(LOST); }
  if(!box || p.done) return;   // closed, or left, meanwhile
  p.done = true; if(why) err = why; if(p.text && !A.words) read(); settle(); }
async function post(body){ if(navigator.onLine===false) return { err:"offline" }; const ctl = new AbortController(), n = setTimeout(()=>ctl.abort(), 40000);
  try{ const r = await A.apiFetch("/api/voice", { method:"POST", signal:ctl.signal, headers:{ "content-type":"application/json" }, body:JSON.stringify(body) });
    const j = await r.json().catch(()=>null); return r.ok && j ? j : { err:(j && j.code) || "http" }; }
  catch(e){ return { err:"net" }; }finally{ clearTimeout(n); } }
async function read(){ if(asking) return;   // it asks again when it ends
  let to = said.findIndex(x=>!x.done); if(to<0) to = said.length;   // only as far as the pieces have come back, in order
  const text = said.slice(from, to).map(x=>x.text).filter(Boolean).join(", "); if(!text || to<=upto) return;
  asking = true; const g = gen, got = await A.read(text).catch(()=>null) || A.plain(text);
  if(!box) return; if(g===gen){ fresh = got; upto = to; } asking = false; read(); settle(); }
function settle(){ if(!box) return; if(st==="off" && !waiting()){
    if(A.words){ const x = heard(); if(x){ const f = A.words; const cut = !!err; closeTalk(); f(x, cut); return; } if(!err) err = A.t(NONE); draw(); return; }
    if(!rows().length && !err){ const x = said.map(y=>y.text).filter(Boolean).join(", "); err = x ? A.tf("Heard “{x}”, but found nothing to add.", { x }) : A.t(NONE); }
    if(adding && rows().length){ add(); return; } adding = false; }
  draw(); }
/* a row taken away: what is left is the person's, and Smart add reads only what comes after it */
function drop(i){ kept = rows(); kept.splice(i, 1); fresh = []; from = upto; gen++; draw(); if(said.length>from) read(); }
function add(){ if(live()) finish(); if(waiting() || st==="on"){ adding = true; draw(); return; } const r = rows(); if(!r.length) return; closeTalk(); A.add(r); }

const skel = '<div class="voicerow voiceskel" aria-hidden="true"><span class="voiceico"></span><span class="voicebar"></span></div>';
function draw(){ if(!box) return; const { t, tf, esc } = A, q = id=>box.querySelector(id), r = rows(), n = r.length, on = st==="on", busy = waiting();
  q("#talkSheet").classList.toggle("on", on); q("#talkSheet").classList.toggle("idle", !live());
  q("#talkT").textContent = n ? (n===1 ? t("1 item") : tf("{n} items", { n })) : live() ? t("Speak now!") : t(A.words ? "Say a dish or a recipe" : "Say what you need");
  q("#talkState").textContent = st==="mic" ? t("Waiting for the microphone…") : on ? t(blind ? "Listening… Tap ✓ when you're done" : "Listening…") : busy ? t(A.words ? "Writing it down…" : "Turning it into items…") : n ? t("Ready to add") : "";
  q("#talkErr").textContent = err; q("#talkErr").hidden = !err; q("#talkHint").hidden = !!n || !live() || !!(A.words && heard());
  q("#talkRows").innerHTML = r.map((it, i)=>`<div class="voicerow talkrow"><span class="voiceico" aria-hidden="true">${A.icon(it.name, it.category)}</span>
      <button class="talkname" data-talk-edit="${i}" aria-label="${esc(tf("Edit {x}", { x:A.cap(it.name) }))}">${it.qty>1 ? `<b>${it.qty}× </b>` : ""}${it.weight ? `<b>${esc(A.amt(it.weight))} </b>` : ""}${esc(A.cap(it.name))}${it.note ? ` <span class="smartchip-note">· ${esc(it.note)}</span>` : ""}${A.has(it.name) ? ` <span class="smartchip-have">${t("in list")}</span>` : ""}</button>
      <button class="talkbin" data-talk-bin="${i}" aria-label="${esc(tf("Remove {x}", { x:A.cap(it.name) }))}">${A.icons.bin}</button></div>`).join("") + (A.words && heard() ? `<p class="talkheard">${esc(heard())}</p>` : "") + (on || busy ? skel : "");
  if(n>shownN || A.words) q("#talkRows").scrollTop = 1e6; shownN = n;   // the newest in view
  box.querySelectorAll("[data-talk-bin]").forEach(b=>b.onclick = ()=>drop(+b.dataset.talkBin));
  box.querySelectorAll("[data-talk-edit]").forEach(b=>b.onclick = ()=>{ const i = +b.dataset.talkEdit, all = rows(); closeTalk(); A.edit(all, i); });
  const was = document.activeElement && document.activeElement.closest && document.activeElement.closest("#talkFoot"), mode = live() ? "live" : n || busy ? "add" : "none";
  const foot = q("#talkFoot"), again2 = `<button class="voicedone talkagain" id="talkMore" aria-label="${esc(t(n ? "Add more by voice" : "Try again"))}">${A.icons.mic}</button>`;
  if(mode!=="live" || foot.dataset.mode!=="live") foot.innerHTML = mode==="live"
    ? `<div class="voicewave" id="talkWave" aria-hidden="true">${bars.map(()=>"<i></i>").join("")}</div><button class="voicedone" id="talkDone" aria-label="${esc(t("Done"))}">${A.icons.tick}</button>`
    : mode==="add" ? `<button class="optaction talkadd" id="talkAdd"${n || busy ? "" : " disabled"}>${adding || !n ? `<span class="spin" aria-hidden="true"></span>` : ""}${esc(!n ? t(A.words ? "Writing it down…" : "Turning it into items…") : n===1 ? t("Add 1 item") : tf("Add {n} items", { n }))}</button>${again2}`
    : `<button class="optaction talkadd" id="talkKbd2">${esc(t("Use the keyboard's microphone"))}</button>${again2}`;
  foot.dataset.mode = mode; const on2 = (id, f)=>{ const b = q(id); if(b) b.onclick = f; };
  if(q("#talkDone")) q("#talkDone").disabled = !on;
  on2("#talkDone", finish); on2("#talkAdd", add); on2("#talkMore", ()=>{ if(!live()) listen(); }); on2("#talkKbd2", keys);
  if(was && !foot.contains(document.activeElement)){ const f = foot.querySelector("button:not([disabled])"); if(f) f.focus({ preventScroll:true }); } }
