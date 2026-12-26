/* Market List — the kitchen alarm (v3.78, O's ask: "some kind of alarm to ring at the same time ... I don't want scary alarms, more
   like the old style, mechanical", "using 3 seconds ticking"). It ticks as the timer runs out, then rings
   over and over until alarmStop(). The sound itself is js/eggtimer.js.
   On an iPhone sound may only start from a tap, so alarmReady() is called by the tap that starts a timer (and by any later tap, since
   locking the phone stops the sound engine). The app's own Sound switch does not apply: a timer someone set is meant to be heard.
   The iPhone's silent switch mutes sounds made this way; from iOS 17 a page may say it is playing something ("playback"), which it
   does only while ticking or ringing, so music carries on the rest of the time. */
export const TICKS = 3;   // seconds of ticking before the bell; js/eggtimer.js holds 13 ticks, just over 3 seconds
let cx = null, egg = null, buf = null, asking = false, src = null, buzz = 0, was = null;

function load(){ if(egg || asking) return; asking = true;
  import("./eggtimer.js?v=3.78").then(m=>m.eggTimer(cx)).then(s=>{ egg = s; }).catch(()=>{}).then(()=>{ asking = false; }); }
/* should the sound file not have come: one plain bell */
function plain(sr){ const d = new Float32Array(sr); for(let i=0;i<sr;i++) d[i] = Math.sin(2*Math.PI*1180*i/sr)*Math.exp(-5*i/sr)*Math.min(1, i/200); return { data:d, at:0, gain:.4 }; }
export function alarmReady(){ try{
  if(!cx || cx.state==="closed" || (cx.state==="interrupted" && !src)){ if(cx) try{ cx.close(); }catch(e){} cx = new (window.AudioContext||window.webkitAudioContext)(); buf = null; }
  if(cx.state!=="running"){ cx.resume(); const b = cx.createBufferSource(); b.buffer = cx.createBuffer(1, 1, cx.sampleRate); b.connect(cx.destination); b.start(); }
  load();
}catch(e){ /* no sound here: the bar on screen still says the timer is done */ } }
/* the app is back on the screen: the engine that was started by a tap may go on without a new one */
export function alarmWake(){ if(cx && cx.state!=="running" && cx.state!=="closed") cx.resume().catch(()=>{}); }
/* nothing is counting or ringing any more: let the phone's sound engine rest */
export function alarmRest(){ if(cx && !src && cx.state==="running") cx.suspend().catch(()=>{}); }
function session(type){ const s = navigator.audioSession; if(!s) return; try{ if(type){ was = s.type; s.type = type; } else if(was!==null){ s.type = was; was = null; } }catch(e){} }
export function alarmOn(){ return !!src; }
/* left: the seconds until the bell, a little more than TICKS when it can, so that the ticking starts on time. each: called at the bell, and again as long as it rings */
export function alarmStart(left, each){ if(src) return; try{
  if(!cx) alarmReady(); session("playback");
  if(!buf || !buf.whole){ const s = egg || plain(cx.sampleRate), b = cx.createBuffer(1, s.data.length, cx.sampleRate); b.getChannelData(0).set(s.data); buf = { b, at:s.at, gain:s.gain, whole:!!egg }; }
  const g = cx.createGain(), lead = Math.min(left, TICKS, buf.at); g.gain.value = buf.gain; g.connect(cx.destination);
  src = cx.createBufferSource(); src.buffer = buf.b; src.loop = true; src.loopStart = buf.at; src.loopEnd = buf.b.duration; src.connect(g);   // the ticks once, the bell over and over
  src.start(cx.currentTime+left-lead, buf.at-lead); alarmWake();
  buzz = setTimeout(()=>{ each(); buzz = setInterval(()=>{ alarmWake(); each(); }, 2000); }, left*1000);
}catch(e){ alarmStop(); } }
export function alarmStop(){ clearTimeout(buzz); clearInterval(buzz); buzz = 0; if(src){ try{ src.stop(); src.disconnect(); }catch(e){} src = null; } session(""); }
