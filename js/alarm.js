/* Market List — the kitchen alarm (v3.78, O's ask: "some kind of alarm to ring at the same time ... I don't want scary alarms, more
   like the old style, mechanical", "using 3 seconds ticking"). It ticks as the timer runs out, then rings,
   pauses and rings again until alarmStop(). The sound itself is js/eggtimer.js.
   v3.81 (O: "can't hear timer when finished, I wasn't on silent"): it is played the way a phone plays music, by an <audio> element, and
   no longer by the sound engine alone (AudioContext). An engine opened minutes earlier can say it is running and give no sound (WebKit
   bug 276687), nothing on the page can tell, and it was told only at the ring, outside any tap, that it was playing something. An
   element that a tap has played once may play again later without one, answers yes or no, moves its clock when it really plays, and is
   heard in silent mode too. The engine stays as the second way, for when the element says no or its clock stands still.
   v3.90 (O, who had tried it: "I want the ringing to repeat, not the tik toking. Have a small pause between the ringing"): the repeats are a file of
   their own, the bell and the pause, and the element goes round it by itself. They were the whole sound started again part-way, at the bell;
   a phone that has played a sound to its end goes back to the start of it first, which is the ticking (likely the cause, not seen here).
   The app's own Sound switch does not apply: a timer someone set is meant to be heard. */
export const TICKS = 3;   // seconds of ticking before the bell; js/eggtimer.js holds 13 ticks, just over 3 seconds
let el = null, tapped = false, egg = null, asking = false;       // the element, whether a tap has played it, the sound
let cx = null, src = null;                                       // the engine, its sound
let on = false, waits = [], said = { way:"", err:"" }, was = null;
const later = (f, s) => { const id = setTimeout(f, Math.max(0, s*1000)); waits.push(id); return id; };

/* a sound file made here: 16 bits, one channel */
function wav(d, sr, gain){ const n = d.length, v = new DataView(new ArrayBuffer(44+2*n)), w = (p, s) => { for(let i=0;i<s.length;i++) v.setUint8(p+i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36+2*n, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr*2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, 2*n, true);
  for(let i=0;i<n;i++) v.setInt16(44+2*i, Math.round(32767*Math.max(-1, Math.min(1, d[i]*gain))), true);
  return URL.createObjectURL(new Blob([v.buffer], { type:"audio/wav" })); }
/* should the sound file not have come: one plain bell, once a second */
function plain(sr){ const d = new Float32Array(sr); for(let i=0;i<sr;i++) d[i] = Math.sin(2*Math.PI*1180*i/sr)*Math.exp(-5*i/sr)*Math.min(1, i/200); return { data:d, at:0, gain:.4, sr }; }
/* url: all of it, the ticking first; bell: only what comes after the ticking */
function sound(){ const s = egg || plain(44100); if(!s.url){ s.url = wav(s.data, s.sr, s.gain); s.bell = s.at ? wav(s.data.subarray(Math.round(s.at*s.sr)), s.sr, s.gain) : s.url; } return s; }
function put(url, loop){ el.loop = loop; if(el.src!==url) el.src = url; }
function load(){ if(egg || asking) return; asking = true;
  import("./eggtimer.js?v=3.92").then(m=>m.eggTimer()).then(s=>{ egg = s; ready(); }).catch(()=>{}).then(()=>{ asking = false; }); }
function ready(){ if(!on && egg && tapped && el.src!==sound().url){ put(egg.url, false); el.load(); } }
/* what the phone is told about the sound: "ambient" leaves music playing, "playback" is a sound of its own, "" is as it was */
function session(type){ const s = navigator.audioSession; if(!s) return; try{ if(type){ if(was===null) was = s.type; s.type = type; } else if(was!==null){ s.type = was; was = null; } }catch(e){} }

/* called by the tap that starts a timer, and by any later tap while one counts or rings: an iPhone lets sound start only there */
export function alarmReady(){ try{
  if(!el){ el = new Audio(); el.preload = "auto"; el.addEventListener("ended", ()=>{ if(on && !src) media(); }); }   // the first ring is over: the bell from here on
  if(on){ if(!heard()) media(); }
  else if(!tapped){ tapped = true; el.src = wav(new Float32Array(2205), 44100, 0); session("ambient");   // a twentieth of a second of nothing
    const done = ok => { if(!ok) tapped = false; if(!on){ session(""); ready(); } }; const p = el.play(); if(p) p.then(()=>setTimeout(()=>done(true), 150), ()=>done(false)); else done(true); }
  if(!cx || cx.state==="closed" || (cx.state==="interrupted" && !src)){ if(cx) try{ cx.close(); }catch(e){} cx = new (window.AudioContext||window.webkitAudioContext)(); }
  if(!src){ const c = cx; c.resume().then(()=>{ if(!src) return c.suspend(); }).catch(()=>{}); }   // allowed from now on; it rests until needed
}catch(e){ said.err = String(e && e.name || e); }   // the bar on screen still says the timer is done
  load(); }
/* the app is back on the screen, or it is time to look again: go on if the phone had stopped the sound */
export function alarmWake(){ if(!on) return; if(src){ if(cx.state!=="running") cx.resume().catch(()=>{}); } else if(el && el.paused && said.way==="media") media(); }   // a call, a lock
export function alarmRest(){ if(cx && !src && cx.state==="running") cx.suspend().catch(()=>{}); }
export function alarmOn(){ return on; }
/* for the test in Settings: which way it plays, and what the phone answered */
export function alarmSays(){ return { ...said, playing: on && heard() }; }
function heard(){ return src ? cx.state==="running" : !!(el && !el.paused && el.currentTime>0); }

let from = 0, bell = 0;   // when the ticking starts and where in the sound; when the bell rings, by the page's clock
const now = () => performance.now()/1000;
const spot = () => { const s = sound(), t = now()-bell; return t<0 ? Math.max(0, s.at+t) : s.at; };   // where in the sound it should be now
function media(){ const s = sound(), t = now()-bell, ring = t>=0; said.way = "media"; if(!el) return engine("no element");
  put(ring ? s.bell : s.url, ring);
  const at = ring ? 0 : spot(), move = () => { if(on && at>.35 && Math.abs(el.currentTime-at)>.35) try{ el.currentTime = at; }catch(e){} };
  move(); let p; try{ p = el.play(); }catch(e){ return engine(e.name); }
  if(p) p.then(()=>{ if(!on) return el.pause(); move(); }).catch(e=>{ if(on && said.way==="media" && e.name!=="AbortError") engine(e.name); });   // AbortError: the next file took over
  later(()=>{ if(on && !src && (el.paused || el.currentTime===0)) engine("stands still"); }, 1.2); }
function engine(why){ if(!on || src) return; said = { way:"engine", err:String(why||"") }; if(el) try{ el.pause(); }catch(e){}
  try{ const s = sound(), b = cx.createBuffer(1, s.data.length, s.sr), g = cx.createGain(); b.getChannelData(0).set(s.data); g.gain.value = s.gain; g.connect(cx.destination);
    src = cx.createBufferSource(); src.buffer = b; src.loop = true; src.loopStart = s.at; src.loopEnd = b.duration; src.connect(g); src.start(0, spot()); if(cx.state!=="running") cx.resume().catch(()=>{}); }
  catch(e){ src = null; said = { way:"none", err:String(e && e.name || e) }; } }
/* left: the seconds until the bell, a little more than TICKS when it can, so that the ticking starts on time. each: called at the bell, and again as long as it rings */
export function alarmStart(left, each){ if(on) return; on = true; said = { way:"", err:"" }; bell = now()+left; session("playback");
  from = Math.min(left, sound().at); later(media, left-from);
  const ring = () => { alarmWake(); each(); later(ring, 2); }; later(ring, left); }
export function alarmStop(){ on = false; waits.forEach(clearTimeout); waits = [];
  if(el) try{ el.pause(); el.loop = false; }catch(e){} if(src){ try{ src.stop(); src.disconnect(); }catch(e){} src = null; } session(""); ready(); }
