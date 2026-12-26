/* v2.43 (architecture review A3 / S12): one door to the phone.
   Every device feature js/app.js uses — the file picker, location, the screen wake lock, sharing,
   the clipboard, vibration, barcode reading and speech — goes through this file. These are the web
   versions. A future native app (Capacitor) replaces this file's insides, not its callers, so the
   semantics here must stay exactly what the app expects. No imports. */

/* A hidden file <input>, opened at once. Resolves with the chosen File, or null when the change event
   brings none. It is ATTACHED to the page before it opens: iOS Safari does not reliably fire "change"
   on a file input that is not in the document (rcPick, v2.11). If the person cancels, iOS fires nothing
   and the promise simply never settles — exactly as before. */
export function pickFile({ accept, capture } = {}){
  return new Promise(resolve=>{
    const f=document.createElement("input"); f.type="file"; f.accept=accept; if(capture) f.setAttribute("capture",capture);
    f.style.cssText="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0";
    document.body.appendChild(f);   // iOS fires change only for an input in the page (rcPick, v2.11)
    f.onchange=()=>{ const file=f.files && f.files[0]; f.remove(); resolve(file||null); };
    f.click(); }); }

export function hasGeolocation(){ return typeof navigator!=="undefined" && !!navigator.geolocation; }
/* rejects with the browser's own error object (it carries .code) */
export function getPosition(options){
  return new Promise((resolve, reject)=>navigator.geolocation.getCurrentPosition(resolve, reject, options)); }

export function wakeLockSupported(){ return !!(navigator.wakeLock && navigator.wakeLock.request); }
/* the browser's promise for a screen lock sentinel (it may reject) */
export function requestWakeLock(){ return navigator.wakeLock.request("screen"); }

export function hasShare(){ return !!navigator.share; }
export function canShare(data){ return !!(navigator.canShare && navigator.canShare(data)); }
export function share(data){ return navigator.share(data); }

export function hasClipboard(){ return !!(navigator.clipboard && navigator.clipboard.writeText); }
/* throws (or rejects) where there is no clipboard, as the raw call did */
export function copyText(t){ return navigator.clipboard.writeText(t); }
export function vibrate(ms){ if(navigator.vibrate) navigator.vibrate(ms); }

export function barcodeSupported(){ return typeof BarcodeDetector!=="undefined"; }
export function detectBarcodes(source){ return new BarcodeDetector().detect(source); }

/* The recording test (js/rectry.js): the phone's own microphone, recorded by the page. A Home Screen app on an iPhone may not turn
   speech into text itself, but it may record. */
export function canRecord(){ return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder!=="undefined"); }
/* "granted", "prompt", "denied", or "" where the browser does not say */
export async function micPermission(){ try{ return (await navigator.permissions.query({ name:"microphone" })).state || ""; }catch(e){ return ""; } }
/* Call inside a tap. Resolves, once the microphone is on, with { type, stop() → Promise<Blob>, cancel() }; rejects with the browser's
   own error (its .name says why). The microphone is let go on stop, on cancel and on a failure. */
export async function recordStart(){
  const as = navigator.audioSession; let kept = "";   // left at "playback" by another sound, an iPhone gives no microphone
  try{ if(as && as.type && as.type!=="auto" && as.type!=="play-and-record"){ kept = as.type; as.type = "play-and-record"; } }catch(e){}
  let stream = null, dead = false;
  const free = ()=>{ if(dead) return; dead = true; if(stream) stream.getTracks().forEach(x=>x.stop()); if(kept) try{ as.type = kept; }catch(e){} };
  try{
    stream = await navigator.mediaDevices.getUserMedia({ audio:true });
    const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"].find(x=>{ try{ return MediaRecorder.isTypeSupported(x); }catch(e){ return false; } }) || "";
    const r = new MediaRecorder(stream, Object.assign({ audioBitsPerSecond:64000 }, type ? { mimeType:type } : {})), parts = []; let err = null;
    r.ondataavailable = e=>{ if(e.data && e.data.size) parts.push(e.data); };
    const ended = new Promise(res=>{ r.onstop = res; r.onerror = e=>{ err = (e && e.error) || new Error("recorder"); res(); }; });
    r.start();
    return { type:(r.mimeType || type).split(";")[0], cancel(){ try{ if(r.state!=="inactive") r.stop(); }catch(e){} free(); },
      async stop(){ let n; try{ if(r.state!=="inactive") r.stop(); await Promise.race([ended, new Promise((_, rej)=>{ n = setTimeout(()=>rej(Object.assign(new Error("stop"), { name:"NeverStopped" })), 5000); })]); }
        finally{ clearTimeout(n); free(); }
        if(err) throw err; return new Blob(parts, { type:(r.mimeType || type || "audio/mp4").split(";")[0] }); } };
  }catch(e){ free(); throw e; } }
/* opens a recording: how loud it is, how long, and the same sound as a wav file, 16,000 samples a second in one channel, which every
   reader takes: { peak 0…1, secs, wav }, or null when the browser cannot open it. Offline, so nothing is played */
export async function soundOpen(blob){ let n; const HZ = 16000;
  try{ const cx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, HZ, HZ), buf = await blob.arrayBuffer();
    const a = await Promise.race([cx.decodeAudioData(buf), new Promise(res=>{ n = setTimeout(()=>res(null), 5000); })]); if(!a) return null;
    const d = a.getChannelData(0); let peak = 0; for(let i=0;i<d.length;i++){ const v = Math.abs(d[i]); if(v>peak) peak = v; }
    const v = new DataView(new ArrayBuffer(44+2*d.length)), w = (p, s)=>{ for(let i=0;i<s.length;i++) v.setUint8(p+i, s.charCodeAt(i)); }, hz = a.sampleRate;
    w(0, "RIFF"); v.setUint32(4, 36+2*d.length, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, hz, true); v.setUint32(28, 2*hz, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, 2*d.length, true);
    for(let i=0;i<d.length;i++) v.setInt16(44+2*i, Math.round(32767*Math.max(-1, Math.min(1, d[i]))), true);
    return { peak, secs:a.duration, wav:new Blob([v.buffer], { type:"audio/wav" }) }; }catch(e){ return null; }finally{ clearTimeout(n); } }

export function speechRecognitionCtor(){ return window.SpeechRecognition || window.webkitSpeechRecognition || null; }

// v2.49 S13: true inside a Capacitor shell (the future iPhone/Android app); the web app is never one
/* v2.61: an iPhone or iPad (iPadOS reports a Mac with touch). There, a home-screen web app may not use speech recognition
   at all (the household's phone answered "not allowed" with every setting right), so the app offers Siri and the
   keyboard's own microphone instead. */
export function isAppleMobile(){ try{ const u=navigator.userAgent||""; return /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints>1); }catch(e){ return false; } }
/* v3.65: running from the Home Screen (an installed web app), not a browser tab */
export function isHomeScreenApp(){ try{ return navigator.standalone===true || !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches); }catch(e){ return false; } }
/* v3.65: the address that hands a page to Safari itself from a Home Screen app (x-safari-https://…). Apple does not document
   it; it is reported to work from iOS 17. Only Safari — a web app has no way to reach another default browser. */
export function safariUrl(u){ return String(u||"").replace(/^(https?):\/\//i, (m, s) => "x-safari-" + s.toLowerCase() + "://"); }
export function isNativeApp(){ try{ return !!(window.Capacitor && typeof window.Capacitor.isNativePlatform==="function" && window.Capacitor.isNativePlatform()); }catch(e){ return false; } }

/* v2.60: text handed to the app from outside — Siri through an iPhone Shortcut (?add=…), Android's share sheet (?text=…,
   the manifest's share_target). Returns { text, source } once and removes it from the address, so a reload never adds it
   twice. A native app (Capacitor) replaces this file's insides: Siri App Intents / Google Assistant App Actions / share
   intents call the same handler through onOutsideText(). */
export function takeOutsideText(){
  try{
    const p = new URLSearchParams(location.search);
    let text = "", source = "", drop = [];
    if(p.get("add")){ text = p.get("add"); source = "shortcut"; drop = ["add"]; }
    else if(p.get("text") && !/https?:\/\//i.test(p.get("text"))){ text = p.get("text"); source = "share"; drop = ["text","title"]; }   // a text with a link stays the recipe importer's
    if(!source) return null;
    drop.forEach(k=>p.delete(k));
    const q = p.toString();
    try{ history.replaceState(null, "", location.pathname + (q?("?"+q):"") + location.hash); }catch(e){}
    text = String(text).trim().slice(0, 1000);
    return text ? { text, source } : null;
  }catch(e){ return null; }
}
let _outsideCb = null;   // web: kept for a native shell to call; the web never calls it
export function onOutsideText(cb){ _outsideCb = cb; }
/* what was last copied (Join with a link): on an iPhone the phone asks with its own Paste bubble */
export function canPaste(){ return !!(navigator.clipboard && navigator.clipboard.readText); }
export function readText(){ return navigator.clipboard.readText(); }
