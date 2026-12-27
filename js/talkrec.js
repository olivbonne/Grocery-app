/* Talk's record button (O, 27 December 2026: "Yeah, let's do that", after a trial on O's iPhone heard two recordings of three; the third met a
   busy Google). On an iPhone the Talk sheet can listen with the app's own microphone: press it, speak, press again (or press Add), and the words
   land in the box, to be read before they are added. The keyboard's microphone stays, in the same box.

   OFF until a person turns it on, on this phone, on a sheet that says where the voice goes: the household chose in v2.64 not to send voices to
   an AI, and one person's yes is not another's. So ml_talkrec is in both APP_EXCLUDE lists and never follows an account to a second phone.
   The sound goes to api/voice.js only after a recording is stopped; nothing keeps it. Other phones keep their listening sheet (v2.57).

   What shows is drawn from the state below, so a render in mid-recording (another phone ticked something) redraws the same sheet. */
import { canRecord, recordStart, soundOpen, isAppleMobile, isNativeApp } from "./platform.js?v=3.97";

const KEY = "ml_talkrec", MAX_S = 30, QUIET = 0.01;   // the longest recording; below this level nothing was picked up, and a model makes words up from silence
const WHY = { quota:"Today's readings are used up. The keyboard's microphone still works.", busy:"Google is busy right now. Try again, or use the keyboard's microphone.", offline:"You're offline. The keyboard's microphone still works." };
let st = "", err = "", secs = 0, rec = null, run = 0, tick = 0, after = null, A = null;   // st: "" | mic | rec | text; run: the number of this recording, so a late answer to an abandoned one is dropped

export function canTalkRec(){ return isAppleMobile() && !isNativeApp() && canRecord(); }
export function talkRecOn(){ try{ return canTalkRec() && localStorage.getItem(KEY)==="1"; }catch(e){ return false; } }
export function setTalkRec(on){ try{ if(on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); }catch(e){} }
export function talkBusy(){ return !!st; }

const stateText = t => st==="mic" ? t("Waiting for the microphone…") : st==="rec" ? t("Listening… Tap again to stop") : st==="text" ? t("Turning it into text…") : t("Tap the microphone and speak");
const btnLabel = t => st==="rec" ? t("Stop listening") : t("Start listening");
const STOP = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="3"/></svg>';
const icon = ()=> st==="rec" ? STOP : st==="text" || st==="mic" ? '<span class="spin" aria-hidden="true"></span>' : A.mic;

/* the head of the Talk sheet, in place of the picture of the keyboard's key. app: { t, tf, esc, lang, mic, apiFetch, onText } */
export function talkHead(app, close){ A = app; const { t, esc } = A;
  return `<div class="voicehead" id="talkHead"><button class="voicemic" id="talkMic" aria-label="${esc(btnLabel(t))}"${st==="text" || st==="mic" ? " disabled" : ""}>${icon()}</button>
      <div class="voicettl"><div class="voicetitle" id="dictT">${esc(t("Say what you need"))}</div><div class="voicestatus"><span id="talkState" role="status">${esc(stateText(t))}</span> <span id="talkSecs" aria-hidden="true">${st==="rec" ? "· "+secs+" s" : ""}</span></div></div>${close}</div>
    <div class="rpterr" id="talkErr" role="alert"${err ? "" : " hidden"}>${esc(err)}</div>`; }
export function talkOnClass(){ return st==="rec" ? " on" : ""; }
function paint(){ const q = id => document.getElementById(id), b = q("talkMic"); if(!b) return;
  b.innerHTML = icon(); b.setAttribute("aria-label", btnLabel(A.t)); b.disabled = st==="text" || st==="mic"; b.closest(".sheet").classList.toggle("on", st==="rec");
  q("talkState").textContent = stateText(A.t); q("talkSecs").textContent = st==="rec" ? "· "+secs+" s" : ""; q("talkErr").textContent = err; q("talkErr").hidden = !err; }
export function wireTalk(){ const b = document.getElementById("talkMic"); if(b) b.onclick = ()=>{ if(st==="rec") stop(); else if(!st) start(); }; }

/* the sheet was closed, or the app left: let the microphone go, send nothing */
export function talkCancel(){ run++; if(rec){ rec.cancel(); rec = null; } clearInterval(tick); document.removeEventListener("visibilitychange", away); st = ""; err = ""; after = null; }
function away(){ if(!document.hidden || !(st==="rec" || st==="mic")) return; talkCancel(); err = A.t("The app was left while recording, so it stopped."); paint(); }
/* Add pressed while still speaking: stop, and go on once the words are in the box. cb is not called when there are none */
export function talkThen(cb){ if(st==="mic") return; after = cb; if(st==="rec") stop(); }
function end(why){ st = ""; err = why || ""; const cb = after; after = null; document.removeEventListener("visibilitychange", away); paint(); if(!why && cb) cb(); }

async function start(){ const me = ++run, t = A.t; let n, gone = false; err = ""; st = "mic"; secs = 0; after = null;
  const ask = recordStart(); paint(); document.addEventListener("visibilitychange", away);   // recordStart first: an iPhone wants the microphone asked for inside the tap
  try{ const got = await Promise.race([ask, new Promise((_, rej)=>{ n = setTimeout(()=>{ gone = true; rej(new Error("wait")); }, 60000); })]);
    if(me!==run){ got.cancel(); return; } rec = got; }
  catch(e){ if(gone) ask.then(r=>r.cancel(), ()=>{}); if(me===run) end(e && e.name==="NotAllowedError" ? t("Your phone didn't let the app use the microphone. The keyboard's microphone still works.") : t("The microphone didn't start. Try again, or use the keyboard's microphone.")); return; }
  finally{ clearTimeout(n); }
  st = "rec"; const from = Date.now(); paint();
  clearInterval(tick); tick = setInterval(()=>{ const s = Math.floor((Date.now()-from)/1000); if(s===secs) return; secs = s; const e = document.getElementById("talkSecs"); if(e) e.textContent = "· "+s+" s"; if(s>=MAX_S) stop(); }, 200); }

async function stop(){ if(st!=="rec" || !rec) return; const me = run, r = rec, t = A.t; rec = null; clearInterval(tick); st = "text"; paint();
  let why = "", text = "";
  try{ const blob = await r.stop(), lv = blob.size ? await soundOpen(blob) : null;
    if(me!==run) return;
    if(!blob.size || (lv && lv.peak<QUIET)) why = t("Nothing was heard. Try again, a little closer.");
    else{ const url = await new Promise((res, rej)=>{ const f = new FileReader(); f.onload = ()=>res(String(f.result)); f.onerror = ()=>rej(f.error || new Error("read")); f.readAsDataURL(lv ? lv.wav : blob); });
      const j = await post({ audio:url, lang:A.lang() }); if(me!==run) return;
      if(j.err) why = t(WHY[j.err] || "The words didn't come back. Try again, or use the keyboard's microphone.");
      else if(!(text = String(j.text||"").trim().replace(/\.$/, ""))) why = t("Nothing was heard. Try again, a little closer."); } }
  catch(e){ if(me!==run) return; why = t("The microphone didn't start. Try again, or use the keyboard's microphone."); }
  if(text) A.onText(text);
  end(why); }
async function post(body){ if(navigator.onLine===false) return { err:"offline" }; const ctl = new AbortController(), n = setTimeout(()=>ctl.abort(), 40000);
  try{ const r = await A.apiFetch("/api/voice", { method:"POST", signal:ctl.signal, headers:{ "content-type":"application/json" }, body:JSON.stringify(body) });
    const j = await r.json().catch(()=>null); return r.ok && j ? j : { err:(j && j.code) || "http" }; }
  catch(e){ return { err:"net" }; }finally{ clearTimeout(n); } }

/* what a person reads before the first recording on this phone; done(true) once they have turned it on. Its own element in <body>: Settings opens it too */
export function askTalkRec(app, done){ const { t, esc } = app, d = document.createElement("div"), was = document.activeElement;
  d.className = "sheet-bg"; d.id = "talkAsk"; d.style.zIndex = "70";
  const P = x => `<div class="michint" style="margin-top:10px">${esc(x)}</div>`, B = (id, x, k) => `<button id="${id}" style="padding:13px;border-radius:14px;font-weight:800;font-size:15px;${k}">${esc(x)}</button>`;
  d.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="talkAskT"><div class="disp" id="talkAskT" style="font-weight:800;font-size:17px">${esc(t("Talk without the keyboard?"))}</div>
    ${P(t("Press the microphone and speak, and the app writes it down. You read it before it is added."))}
    <div style="margin-top:10px;font-weight:700;font-size:15px;line-height:1.45">${esc(t("Each time you record, your voice goes to Google to be turned into text. The app keeps no recording."))}</div>
    ${P(t("If the app is on Google's free plan, Google may use what you say to improve its products, and people may review it."))}
    ${P(t("This is for this phone only. You can turn it off in Settings › Shopping › Adding."))}
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px">${B("talkYes", t("Turn it on"), "border:none;background:var(--btn);color:#fff")}${B("talkNo", t("Keep the keyboard's microphone"), "border:2px solid var(--ink);background:transparent;color:var(--text)")}</div></div>`;
  const bye = on => { document.removeEventListener("keydown", key, true); d.remove(); if(on) setTalkRec(true); if(!on && was && was.isConnected) try{ was.focus(); }catch(e){} done(on); };   // the focus first: done may draw the sheet again
  const key = e => { if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); bye(false); } else if(e.key==="Tab"){ e.preventDefault(); const y = d.querySelector("#talkYes"), n = d.querySelector("#talkNo"); (document.activeElement===y ? n : y).focus(); } };
  document.body.appendChild(d); document.addEventListener("keydown", key, true);
  d.onclick = e => { if(e.target===d) bye(false); }; d.querySelector("#talkYes").onclick = ()=>bye(true); d.querySelector("#talkNo").onclick = ()=>bye(false);
  if(was && was.blur) was.blur(); d.querySelector("#talkAskT").tabIndex = -1; d.querySelector("#talkAskT").focus({ preventScroll:true }); }
