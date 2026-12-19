/* Market List — styles for every list (v3.52). Pure: the app passes in the library and a list's looks. */
export const STYLE_CAP = 16;
const isObj = o => !!o && typeof o === "object" && !Array.isArray(o);
export function okStyle(s){ return isObj(s) && typeof s.id === "string" && s.id !== "" && typeof s.name === "string" && s.name !== "" && isObj(s.keys); }
export function libEmpty(){ return { list:{}, tomb:{}, def:"", defAt:0, star:null }; }
const cleanStyle = s => ({ id:s.id, name:s.name, keys:s.keys, at:+s.at || 0, by:String(s.by || "") });
const cleanStar = s => (isObj(s) && isObj(s.keys)) ? { at:+s.at || 0, keys:s.keys, by:String(s.by || "") } : null;
export function libNorm(o){ const L = libEmpty(); if(!isObj(o)) return L;
  if(isObj(o.list)) Object.values(o.list).forEach(s => { if(okStyle(s)) L.list[s.id] = cleanStyle(s); });
  if(isObj(o.tomb)) Object.entries(o.tomb).forEach(([id, at]) => { if(typeof at === "number" && isFinite(at)) L.tomb[id] = at; });
  L.def = typeof o.def === "string" ? o.def : "";
  L.defAt = typeof o.defAt === "number" && isFinite(o.defAt) ? o.defAt : 0;
  L.star = cleanStar(o.star);
  return L; }
export function libFold(lib, S, star){ const src = libNorm(lib), L = { list:Object.assign({}, src.list), tomb:Object.assign({}, src.tomb), def:src.def, defAt:src.defAt, star:src.star };
  const s = isObj(S) ? S : {};
  if(isObj(s.tomb)) Object.entries(s.tomb).forEach(([id, at]) => { const n = +at; if(!isFinite(n)) return; if(!(id in L.tomb) || n > L.tomb[id]) L.tomb[id] = n; });
  (Array.isArray(s.list) ? s.list : []).forEach(x => { if(!okStyle(x)) return; const had = L.list[x.id];
    if(!had || (+x.at || 0) > had.at) L.list[x.id] = cleanStyle(x); });
  const dAt = (+s.defAt > 0) ? +s.defAt : (s.def ? (+s.at || 0) : 0);
  if(dAt > L.defAt){ L.def = String(s.def || ""); L.defAt = dAt; }
  if(isObj(star) && isObj(star.keys) && (!L.star || +star.at > L.star.at)) L.star = { at:+star.at, keys:star.keys, by:String(star.by || "") };
  Object.keys(L.list).forEach(id => { if(id in L.tomb && L.tomb[id] >= L.list[id].at) delete L.list[id]; });
  const tombs = Object.entries(L.tomb);
  if(tombs.length > 300){ tombs.sort((a, b) => b[1] - a[1]); L.tomb = Object.fromEntries(tombs.slice(0, 300)); }
  return L; }
export function libWant(lib){ const L = libNorm(lib);
  const list = Object.values(L.list).sort((a, b) => a.at - b.at).slice(-STYLE_CAP);   // a stable sort: styles saved at the same time keep the order the list gave them
  return { list, tomb:Object.assign({}, L.tomb), def:list.some(s => s.id === L.def) ? L.def : "", defAt:L.defAt }; }
export function sameStyles(S, want){ const s = isObj(S) ? S : { list:[], tomb:{}, def:"", defAt:0 }, w = want || {};
  const ids = x => (Array.isArray(x) ? x : []).filter(okStyle).map(y => y.id + "|" + (+y.at || 0)).sort();
  if(JSON.stringify(ids(s.list)) !== JSON.stringify(ids(w.list))) return false;
  if(String(s.def || "") !== String(w.def || "")) return false;
  if((+s.defAt || 0) !== (+w.defAt || 0)) return false;
  const tb = t => JSON.stringify(Object.entries(isObj(t) ? t : {}).map(([k, v]) => [k, +v]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return tb(s.tomb) === tb(w.tomb); }
