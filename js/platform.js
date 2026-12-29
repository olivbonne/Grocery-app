/* v2.43 (architecture review A3 / S12): one door to the phone.
   Every device feature js/app.js uses — the file picker, location, the screen wake lock, sharing,
   the clipboard, vibration, barcode reading and speech — goes through this file. These are the web
   versions. A future native app (Capacitor) replaces this file's insides, not its callers, so the
   semantics here must stay exactly what the app expects. No imports. */

/* A hidden file <input>, opened at once. Resolves with the chosen File, or null when the change event
   brings none. It is ATTACHED to the page before it opens: iOS Safari does not reliably fire "change"
   on a file input that is not in the document (rcPick, v2.11). If the person cancels, iOS fires nothing
   and the promise simply never settles — exactly as before. `multiple` (v4.05): the phone lets several be chosen, and the answer is a list. */
export function pickFile({ accept, capture, multiple } = {}){
  return new Promise(resolve=>{
    const f=document.createElement("input"); f.type="file"; f.accept=accept; if(capture) f.setAttribute("capture",capture); if(multiple) f.multiple=true;
    f.style.cssText="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0";
    document.body.appendChild(f);   // iOS fires change only for an input in the page (rcPick, v2.11)
    f.onchange=()=>{ const all=Array.from(f.files||[]); f.remove(); resolve(multiple ? all : all[0]||null); };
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

/* v4.11, a recipe on paper: "print" (the browser's own print window), "file" (a PDF for the share sheet, which has Print) or "" (neither).
   An iPhone's Home Screen app may take window.print() and do nothing, with no error, so it is never asked there. */
export function printWay(){ let f = false; try{ f = hasShare() && canShare({ files:[new File(["x"], "x.pdf", { type:"application/pdf" })] }); }catch(e){}
  if(isNativeApp() || (isAppleMobile() && isHomeScreenApp())) return f ? "file" : ""; return typeof window.print==="function" ? "print" : f ? "file" : ""; }
export function printPage(){ window.print(); }

export function hasClipboard(){ return !!(navigator.clipboard && navigator.clipboard.writeText); }
/* throws (or rejects) where there is no clipboard, as the raw call did */
export function copyText(t){ return navigator.clipboard.writeText(t); }
export function vibrate(ms){ if(navigator.vibrate) navigator.vibrate(ms); }

export function barcodeSupported(){ return typeof BarcodeDetector!=="undefined"; }
export function detectBarcodes(source){ return new BarcodeDetector().detect(source); }

/* Talk (js/talkrec.js): the phone's own microphone, recorded by the page. A Home Screen app on an iPhone may not turn speech into text
   itself, but it may record. */
export function canRecord(){ return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder!=="undefined"); }
/* Listens, and hands over what is said a piece at a time: a piece ends at each pause, so its words can come back while the person goes on.
   Call inside a tap. on: { piece(blob), tick({ level 0…1, quiet ms since the last sound, spoke, measured }), lost() }. Resolves, once the
   microphone is on, with { finish() → Promise (the last piece has been handed over), cancel() }; rejects with the browser's own error (its .name
   says why). The level comes from a second path beside the recorder; where a browser gives none, measured is false, nothing is cut at a pause and
   all of it comes at finish(). The microphone is let go on finish, on cancel and on a failure. */
export async function listenStart(on){
  const as = navigator.audioSession, AC = window.AudioContext || window.webkitAudioContext, PAUSE = 800, SHORT = 1500, WORD = 150, LONG = 20000; let kept = "";
  try{ if(as && as.type && as.type!=="auto" && as.type!=="play-and-record"){ kept = as.type; as.type = "play-and-record"; } }catch(e){}   // left at "playback" by another sound, an iPhone gives no microphone
  let stream = null, dead = false, cx = null, clock = 0, cur = null, line = Promise.resolve();   // line: the pieces are handed over in the order they were said
  try{ cx = new AC(); if(cx.state!=="running") cx.resume().catch(()=>{}); }catch(e){ cx = null; }   // made inside the tap: later it could stay silent
  const free = ()=>{ if(dead) return; dead = true; clearInterval(clock); if(stream) stream.getTracks().forEach(x=>x.stop()); if(cx) try{ cx.close().catch(()=>{}); }catch(e){} if(kept) try{ as.type = kept; }catch(e){} };
  const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"].find(x=>{ try{ return MediaRecorder.isTypeSupported(x); }catch(e){ return false; } }) || "";
  const take = ()=>{ const r = new MediaRecorder(stream, Object.assign({ audioBitsPerSecond:64000 }, type ? { mimeType:type } : {})), parts = []; let n;
    r.ondataavailable = e=>{ if(e.data && e.data.size) parts.push(e.data); };
    const ended = new Promise(res=>{ r.onstop = r.onerror = res; }); r.start();
    return { from:Date.now(), said:0, drop(){ try{ if(r.state!=="inactive") r.stop(); }catch(e){} },
      async end(){ try{ if(r.state!=="inactive") r.stop(); }catch(e){} await Promise.race([ended, new Promise(res=>{ n = setTimeout(res, 5000); })]); clearTimeout(n);
        return new Blob(parts, { type:(r.mimeType || type || "audio/mp4").split(";")[0] }); } }; };
  try{
    stream = await navigator.mediaDevices.getUserMedia({ audio:{ echoCancellation:true, noiseSuppression:true, autoGainControl:true } });
    let an = null; if(cx) try{ if(cx.state!=="running") cx.resume().catch(()=>{}); an = cx.createAnalyser(); an.fftSize = 1024; cx.createMediaStreamSource(stream).connect(an); }catch(e){ an = null; }
    cur = take(); const buf = new Float32Array(1024), low = []; let last = Date.now(), prev = last, spoke = false, measured = false;
    clock = setInterval(()=>{ const now = Date.now(), gone = Math.min(200, now-prev); prev = now; let v = 0;
      if(an){ an.getFloatTimeDomainData(buf); let q = 0; for(let i=0;i<buf.length;i++) q += buf[i]*buf[i]; v = Math.sqrt(q/buf.length); if(v>0) measured = true; }
      low.push(v); if(low.length>60) low.shift();   // the quietest of the last three seconds is the room itself, so a loud shop raises the bar a voice must pass
      const talk = measured && v > Math.min(.05, Math.max(.008, Math.min(...low)*2.8));
      if(talk){ cur.said += gone; last = now; if(cur.said>=WORD) spoke = true; }
      if((cur.said>=WORD && now-last>=(now-cur.from<3500 ? SHORT : PAUSE)) || (measured && cur.said && now-cur.from>=LONG)){ const old = cur;   // a pause (a longer one when little was said: Google takes only so many calls a minute), or a very long breath
        try{ cur = null; const done = old.end(); line = line.then(()=>done).then(on.piece); cur = take(); }catch(e){ clearInterval(clock); line.then(()=>{ free(); on.lost(); }); return; } }
      on.tick({ level:Math.min(1, v*7), quiet:now-last, spoke, measured }); }, 50);
    return { cancel(){ const c = cur; cur = null; if(c) c.drop(); free(); },
      async finish(){ clearInterval(clock); const c = cur; cur = null; if(!c){ free(); return; } const b = await c.end(); if(dead) return; free(); await line; if(c.said>=WORD || !measured) on.piece(b); } };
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
