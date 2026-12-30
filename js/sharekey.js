/* Market List — the invite link's logic (Share list). Pure: no imports, no DOM; tested in Node by the version's suite.
   A link is ?list=<code>&k=<key>. The key is kept in access/{code}.joinKey: 22 random characters, a dot, and when it ends, in seconds
   since 1970 ("….1800902741"); ".0" is a key nobody was given (the link is off). A key with no dot is from before this version and has
   no end; opening Share list replaces it. The database compares the whole key, so a new key is what makes an old link stop: the app
   refuses a link past its end, and the first of the list's phones to open after that changes the key. */
export const SHARE_DAYS = 7;
export function newKey(){ const b = new Uint8Array(16); crypto.getRandomValues(b); return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
export const openKey = now => newKey() + "." + Math.floor(now/1000 + SHARE_DAYS*86400);
export const shutKey = () => newKey() + ".0";
/* when a key ends, in ms: Infinity for one with no end, 0 for one that is off */
export function keyEnd(k){ const m = /^[A-Za-z0-9_-]+\.(\d{1,10})$/.exec(String(k||"")); return m ? +m[1]*1000 : Infinity; }
export const keyOver = (k, now) => keyEnd(k) <= now;                                   // a link that must not be used
export const keyShares = (k, now) => { const e = keyEnd(k); return e > now && e !== Infinity; };   // one Share list can show
/* the invite in a pasted text (a whole WhatsApp message will do) → { code, k } or null */
export function inviteIn(text){ const s = String(text||""), a = /[?&]list=([A-Za-z0-9_-]{1,64})(?![^&\s])/.exec(s), b = /[?&]k=([A-Za-z0-9_.-]{16,64})/.exec(s);
  return a && b ? Object.assign({ code:a[1], k:b[1].replace(/\.+$/, "") }, /[?&]home=1/.test(s) ? { home:true, more:moreIn((/[?&]more=([^&\s]+)/.exec(s)||[])[1]) } : {}) : null; }
/* v4.11: an invite home carries the other lists too: code~key~name, with commas between */
export function moreIn(x){ let s = String(x||""); try{ s = decodeURIComponent(s); }catch(e){} return s.split(",").map(p=>p.split("~")).filter(p=>/^[A-Za-z0-9_-]{1,64}$/.test(p[0]||"") && /^[A-Za-z0-9_.-]{16,64}$/.test(p[1]||"")).slice(0, 12).map(p=>({ code:p[0], k:p[1], n:String(p[2]||"").slice(0, 40) })); }
export const moreOut = l => encodeURIComponent(l.map(x=>[x.code, x.k, String(x.n||"").replace(/[~,]/g, " ").slice(0, 24)].join("~")).join(","));
/* what an address with a list and a key asks for, when the app starts:
   "start"  — only where a Home Screen app starts: the invite it was put there with, already used here;
   "open"   — a list this phone has, or one of the shortcuts' links (?add=, ?import=): opened at once, as always;
   "invite" — a list this phone does not have: ask first. */
export function startWith({ code, k, shortcut, known, gone, used, home }){ if(!code || !k) return "";
  if(shortcut) return "open"; if(home && used === k && (known || gone)) return "start"; return known && !gone ? "open" : "invite"; }
export const waLink = msg => "https://wa.me/?text=" + encodeURIComponent(msg);
export const smsLink = msg => "sms:?&body=" + encodeURIComponent(msg);
