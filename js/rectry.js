/* The recording test (O, 26 December 2026: "keep the keyboard microphone. But it'd be good to do a test"). It answers one question: can the
   app, opened from an iPhone's Home Screen, record by itself, again and again? A trial for one phone, not a feature: it opens only with a
   private code that the server checks (api/voice.js), and nothing it hears reaches a list. Run only when it is opened, and built to be
   removed: this file, api/voice.js, and the lines that name them in js/app.js, sw.js and privacy.html.
   Its French is here and not in js/i18n.js, so that it goes away with the file.
   The things to see, each a step on the sheet: whether the words come back, and three of the phone's own, a first recording, a second one without leaving the app (one developer's worked only
   once), and one after the app was closed and opened again (an open WebKit report says the permission is asked at every launch). */
import { canRecord, micPermission, recordStart, soundOpen, isHomeScreenApp, isAppleMobile, hasClipboard, copyText } from "./platform.js?v=3.85";

const KEY = "ml_rectry";            // { code, open, log:[…] } on this phone only; in APP_EXCLUDE and APP_EXCLUDE_BOOT
const LAUNCH = Math.round(performance.timeOrigin);   // one per opening of the app
const MAX_S = 30, QUIET = 0.01;     // the longest recording; below this level nothing was picked up
const FR = {
  "Recording test": "Test d'enregistrement",
  "Only a phone with your code sees this. Nothing is added to your list.": "Seul un téléphone qui a votre code voit ceci. Rien n'est ajouté à votre liste.",
  "Checking your code…": "Vérification de votre code…",
  "That code isn't right. Check the four words and search again.": "Ce code n'est pas le bon. Vérifiez les quatre mots et cherchez à nouveau.",
  "Couldn't check the code ({why}). Try again.": "Impossible de vérifier le code ({why}). Réessayez.",
  "Press Record and say: “two litres of milk, six eggs and a brown onion”.": "Touchez Enregistrer et dites : « deux litres de lait, six œufs et un oignon jaune ».",
  "Record": "Enregistrer", "Stop": "Arrêter", "Close": "Fermer", "Copy the results": "Copier les résultats", "Copied": "Copié", "Couldn't copy": "Impossible de copier",
  "Your voice goes to Google to be turned into text, only when you press Record. The app keeps no recording.": "Votre voix part chez Google pour devenir du texte, seulement quand vous touchez Enregistrer. L'appli ne garde aucun enregistrement.",
  "Waiting for the microphone…": "En attente du micro…",
  "Recording… {n} s": "Enregistrement… {n} s",
  "Turning it into text…": "Transformation en texte…",
  "1. A first recording": "1. Un premier enregistrement",
  "2. A second one, without closing the app": "2. Un deuxième, sans fermer l'appli",
  "3. One after closing and reopening the app": "3. Un autre après avoir fermé et rouvert l'appli",
  "First step done. Press Record again.": "Première étape faite. Touchez Enregistrer à nouveau.",
  "Now swipe the app closed, open it again and press Record. This test comes back by itself.": "Maintenant, fermez l'appli en la balayant, rouvrez-la et touchez Enregistrer. Ce test revient tout seul.",
  "4. The words come back": "4. Les mots reviennent", "It all works.": "Tout marche.",
  "The recording works. Press Record once more to see the words.": "L'enregistrement marche. Touchez Enregistrer encore une fois pour voir les mots.",
  "Heard: “{x}”": "Entendu : « {x} »",
  "Nothing was heard.": "Rien n'a été entendu.",
  "The phone asked for the microphone": "Le téléphone a demandé le micro",
  "The phone probably asked for the microphone": "Le téléphone a sans doute demandé le micro",
  "The phone didn't seem to ask for the microphone": "Le téléphone ne semble pas avoir demandé le micro",
  "Sound: {s} s, {x}": "Son : {s} s, {x}", "good level": "bon niveau", "silent": "silencieux", "level not measured": "niveau non mesuré",
  "Text after {s} s": "Texte après {s} s",
  "The phone refused the microphone.": "Le téléphone a refusé le micro.",
  "The microphone didn't start ({why}).": "Le micro n'a pas démarré ({why}).",
  "The phone never answered about the microphone.": "Le téléphone n'a jamais répondu pour le micro.",
  "This phone doesn't let the app record.": "Ce téléphone ne permet pas à l'appli d'enregistrer.",
  "The recording came back empty.": "L'enregistrement est revenu vide.",
  "It recorded, but only silence.": "Ça a enregistré, mais seulement du silence.",
  "Recording worked, but no text came back ({why}).": "L'enregistrement a marché, mais aucun texte n'est revenu ({why}).",
  "Google doesn't accept the key": "Google n'accepte pas la clé", "Google refused it": "Google a refusé", "Google couldn't open the sound": "Google n'a pas pu ouvrir le son",
  "today's free allowance is used up": "la part gratuite du jour est épuisée", "Google is busy": "Google est occupé",
  "The app was left while recording, so it stopped.": "L'appli a été quittée pendant l'enregistrement, qui s'est arrêté.",
  "Open the app from your Home Screen for this test. Here it runs in a browser.": "Ouvrez l'appli depuis votre écran d'accueil pour ce test. Ici, elle tourne dans un navigateur.",
};
const WHY = { key:"Google doesn't accept the key", refused:"Google refused it", bad_audio:"Google couldn't open the sound", quota:"today's free allowance is used up", busy:"Google is busy" };
let A = null, box = null, busy = "", rec = null, tick = 0, codeNote = "", said = "";
const t = s => (A.appLang==="fr" && FR[s]) || s;
const tf = (s, v) => { let o = t(s); for(const k in v) o = o.split("{"+k+"}").join(String(v[k])); return o; };
const get = ()=>{ let o = null; try{ o = JSON.parse(localStorage.getItem(KEY)); }catch(e){} o = o && typeof o==="object" ? o : {}; return { code:String(o.code||""), open:!!o.open, log:Array.isArray(o.log) ? o.log : [] }; };
const put = o => { try{ localStorage.setItem(KEY, JSON.stringify(o)); }catch(e){} };
const sec = ms => (ms/1000).toFixed(1);

/* which steps have been seen to work: three of the phone's (it recorded: O's did all three with v3.85), then the words */
export function steps(log){ const g = log.filter(e => e.rec), first = g[0];
  return [!!first, g.some((e, i) => g.slice(0, i).some(p => p.launch===e.launch)), g.some(e => e.launch!==first.launch), g.some(e => e.text)]; }

async function post(body, ms){ const ctl = new AbortController(), n = setTimeout(()=>ctl.abort(), ms);
  try{ const r = await A.apiFetch("/api/voice", { method:"POST", signal:ctl.signal, headers:{ "content-type":"application/json" }, body:JSON.stringify(body) });
    const j = await r.json().catch(()=>null); return r.ok && j ? j : { err:(j && j.code) || ("http "+r.status) }; }
  catch(e){ return { err: ctl.signal.aborted ? "timeout" : "offline" }; }finally{ clearTimeout(n); } }

/* opened by the code typed in the Settings search, by its row under Help › Diagnostics, or by itself after a restart mid-test */
export async function open(app, code){ A = app; const o = get();
  if(!code){ if(!o.code) return; put({ ...o, open:true }); draw(); return; }
  busy = "code"; codeNote = ""; draw();
  const r = await post({ code, check:true }, 20000); busy = "";
  if(r.ok) put({ ...get(), code, open:true });
  else codeNote = r.err==="trial" ? t("That code isn't right. Check the four words and search again.") : tf("Couldn't check the code ({why}). Try again.", { why:r.err });
  draw(); }
function close(){ if(rec){ rec.cancel(); rec = null; } clearInterval(tick); busy = ""; codeNote = ""; const o = get(); if(o.code) put({ ...o, open:false });
  document.removeEventListener("visibilitychange", away); if(box) box.remove(); box = null; A.render(); }
function away(){ if(document.hidden && rec){ rec.cancel(); rec = null; clearInterval(tick); busy = ""; add({ why:t("The app was left while recording, so it stopped.") }); draw(); } }
let cur = null;
function add(x){ const o = get(); o.log = o.log.concat([{ ...cur, ...x }]).slice(-20); put(o); cur = null; }

async function record(){ if(busy) return; const o = get(); said = "";
  cur = { at:Date.now(), launch:LAUNCH, home:isHomeScreenApp() };
  if(!canRecord()){ add({ why:t("This phone doesn't let the app record.") }); draw(); return; }
  busy = "mic"; const seen = micPermission(), t0 = performance.now(); let n, gone = false;
  const ask = recordStart(); draw();   // recordStart first: an iPhone wants the microphone asked for inside the tap
  try{ const got = await Promise.race([ask, new Promise((_, rej)=>{ n = setTimeout(()=>{ gone = true; rej(Object.assign(new Error("wait"), { name:"NoAnswer" })); }, 60000); })]);
    if(!box){ got.cancel(); return; } rec = got; }
  catch(e){ busy = ""; const nm = String((e && e.name) || "error"); if(gone) ask.then(r=>r.cancel(), ()=>{});
    add({ perm:await seen, wait:Math.round(performance.now()-t0), why: nm==="NotAllowedError" ? t("The phone refused the microphone.") : nm==="NoAnswer" ? t("The phone never answered about the microphone.") : tf("The microphone didn't start ({why}).", { why:nm }) }); draw(); return; }
  finally{ clearTimeout(n); }
  cur.wait = Math.round(performance.now()-t0); cur.perm = await seen; if(!rec) return;
  busy = "rec"; const from = Date.now(); draw();
  clearInterval(tick); tick = setInterval(()=>{ const s = Math.floor((Date.now()-from)/1000), e = box && box.querySelector("#rtState"); if(e) e.textContent = tf("Recording… {n} s", { n:s }); if(s>=MAX_S) stop(); }, 250); }

async function stop(){ if(busy!=="rec" || !rec) return; clearInterval(tick); const r = rec; rec = null; busy = "text"; draw();
  try{ const blob = await r.stop(); cur.size = blob.size; cur.type = blob.type;
    if(!blob.size){ add({ why:t("The recording came back empty.") }); return; }
    const lv = await soundOpen(blob); if(lv){ cur.peak = Math.round(lv.peak*1000)/1000; cur.secs = Math.round(lv.secs*10)/10; }
    if(lv && lv.peak<QUIET){ add({ why:t("It recorded, but only silence.") }); return; }   // not sent: the model makes words up from silence
    cur.rec = 1;
    const url = await new Promise((res, rej)=>{ const f = new FileReader(); f.onload = ()=>res(String(f.result)); f.onerror = ()=>rej(f.error || new Error("read")); f.readAsDataURL(lv ? lv.wav : blob); });
    const t0 = performance.now(), j = await post({ code:get().code, audio:url, lang:A.appLang==="fr" ? "fr" : "en" }, 40000); cur.took = Math.round(performance.now()-t0);
    if(j.err) add({ why:tf("Recording worked, but no text came back ({why}).", { why:t(WHY[j.err] || j.err) }) });
    else add({ text:String(j.text||""), ai:j.ms, ...(j.text ? {} : { why:t("Nothing was heard.") }) }); }
  catch(e){ if(cur) add({ why:tf("The microphone didn't start ({why}).", { why:String((e && e.name) || "error") }) }); }
  finally{ busy = ""; if(box) draw(); } }

/* the browser may say it was allowed already; when it doesn't, only a person takes longer than about 1.5 seconds */
function asked(e){ return e.perm==="granted" ? "The phone didn't seem to ask for the microphone" : e.wait>1500 ? (e.perm==="prompt" ? "The phone asked for the microphone" : "The phone probably asked for the microphone") : "The phone didn't seem to ask for the microphone"; }
function facts(e){ const out = []; if(e.wait!==undefined) out.push(t(asked(e))+` (${sec(e.wait)} s)`);
  if(e.size) out.push(tf("Sound: {s} s, {x}", { s:e.secs===undefined ? "?" : e.secs, x:t(e.peak===undefined ? "level not measured" : e.peak<QUIET ? "silent" : "good level") }));
  if(e.took!==undefined) out.push(tf("Text after {s} s", { s:sec(e.took) })); return out; }
function plain(){ const o = get(), s = steps(o.log), ua = /OS (\d+[_\d]*) like Mac/.exec(navigator.userAgent||"");
  return [`Market List recording test, ${A.APP_VERSION}, ${isHomeScreenApp() ? "Home Screen" : "browser"}${isAppleMobile() ? ", iOS "+(ua ? ua[1].replace(/_/g, ".") : "?") : ""}`, `Steps: ${s.map((x, i)=>`${i+1} ${x ? "yes" : "no"}`).join(", ")}`,
    ...o.log.map(e=>`${new Date(e.at).toLocaleString("en-AU")} · launch ${String(e.launch).slice(-6)} · ${[...facts(e), e.type, e.size && e.size+" bytes", e.perm && "permission "+e.perm, e.text && "heard: "+e.text, e.why].filter(Boolean).join(" · ")}`)].join("\n"); }

function draw(){ if(!box){ box = document.createElement("div"); box.className = "sheet-bg"; box.id = "rtBg"; box.style.zIndex = "70"; document.body.appendChild(box);
    box.innerHTML = `<div class="sheet" id="rtSheet" role="dialog" aria-modal="true" aria-labelledby="rtT"></div>`;   // kept from one drawing to the next: a new one would slide in again
    box.addEventListener("click", e=>{ if(e.target===box && !busy) close(); }); document.addEventListener("visibilitychange", away); }
  const esc = A.esc, o = get(), s = steps(o.log), last = o.log[o.log.length-1], ready = !!o.code && busy!=="code" && !codeNote;
  const next = !last ? "" : s.every(Boolean) ? t("It all works.") : !s[0] ? "" : !s[1] ? t("First step done. Press Record again.") : !s[2] ? t("Now swipe the app closed, open it again and press Record. This test comes back by itself.") : t("The recording works. Press Record once more to see the words.");
  const state = busy==="code" ? t("Checking your code…") : busy==="mic" ? t("Waiting for the microphone…") : busy==="text" ? t("Turning it into text…") : "";
  const P = (x, k)=>`<div class="michint" style="margin-top:8px"${k||""}>${x}</div>`;
  box.firstElementChild.innerHTML = `<div class="disp" id="rtT" style="font-weight:800;font-size:17px">${esc(t("Recording test"))}</div>
    ${P(esc(t("Only a phone with your code sees this. Nothing is added to your list.")))}
    ${codeNote ? `<div class="rpterr" role="alert">${esc(codeNote)}</div>` : ""}
    ${ready ? `${!isHomeScreenApp() ? `<div class="rpterr" id="rtBrowser">${esc(t("Open the app from your Home Screen for this test. Here it runs in a browser."))}</div>` : ""}
      <div style="margin-top:12px;font-weight:700">${esc(t("Press Record and say: “two litres of milk, six eggs and a brown onion”."))}</div>` : ""}
    <div id="rtWait" role="status" aria-live="polite">${state ? `<div class="rcbusy"><span class="spin" aria-hidden="true"></span>${esc(state)}</div>` : busy==="rec" ? `<div class="rcbusy" id="rtState">${esc(tf("Recording… {n} s", { n:0 }))}</div>` : ""}</div>
    ${ready && (!busy || busy==="rec") ? `<button class="newlist" id="rtGo">${esc(t(busy==="rec" ? "Stop" : "Record"))}</button>` : ""}
    ${ready ? `${last && !busy ? `<div id="rtLast" style="margin-top:14px">${last.text ? `<div style="font-weight:800;font-size:16px">${esc(tf("Heard: “{x}”", { x:last.text }))}</div>` : `<div class="rpterr" role="alert">${esc(last.why||"")}</div>`}${facts(last).map(x=>P(esc(x))).join("")}</div>` : ""}
      <div id="rtSteps" style="margin-top:14px">${["1. A first recording", "2. A second one, without closing the app", "3. One after closing and reopening the app", "4. The words come back"].map((x, i)=>`<div data-ok="${s[i] ? 1 : 0}" style="display:flex;gap:8px;margin-top:6px;font-weight:700"><span aria-hidden="true" style="width:18px;flex:none">${s[i] ? "✓" : "○"}</span><span>${esc(t(x))}</span></div>`).join("")}</div>
      ${next && !busy ? `<div id="rtNext" role="status" style="margin-top:12px;font-weight:800">${esc(next)}</div>` : ""}
      ${P(esc(t("Your voice goes to Google to be turned into text, only when you press Record. The app keeps no recording.")))}` : ""}
    <div class="ppedbtns">${ready && last && !busy ? `<button class="optaction" id="rtCopy">${esc(said || t("Copy the results"))}</button>` : ""}<button class="optaction" id="rtClose">${esc(t("Close"))}</button></div>`;
  const on = (id, f)=>{ const b = box.querySelector(id); if(b) b.onclick = f; };
  on("#rtGo", ()=>{ if(busy==="rec") stop(); else record(); }); on("#rtClose", close);
  on("#rtCopy", async()=>{ try{ if(!hasClipboard()) throw 0; await copyText(plain()); said = t("Copied"); }catch(e){ said = t("Couldn't copy"); } draw(); }); }
