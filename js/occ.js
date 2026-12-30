/* An occasion's rules (v4.11), for the app (js/occasion.js) and for the guests' page (js/guest.js). Pure: no DOM, no database, no imports.
   shares/{id}.json of an occasion: { tm:"13:00", f:people, ppl:{ uid:name } (the hosts), lines:[{ i, t:"dish"|"item", n, q, c, r (a recipe, as shared), w, at }] }. w: whose it is, "" nobody's, a uid,
   or "=Dan" for someone who hasn't opened the link; at: when a host gave it. parts/{uid}.json, each guest's own: { take:{ i:when }, back:{ i:when }, add:[{ i, t, n, q }] }. A host writes the
   first, a guest only the second, so nobody can undo another's. */
export const parse = (s, d) => { try{ const o = JSON.parse(s||""); return o && typeof o==="object" ? o : d; }catch(e){ return d; } };
export const newId = (n, rnd) => { const A = "abcdefghijklmnopqrstuvwxyz0123456789", b = rnd || crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x=>A[x%36]).join(""); };
const clean = (s, n) => String(s||"").replace(/\s+/g, " ").trim().slice(0, n);
/* doc: the occasion's json; parts: { uid:{ by, json } } → its lines, each with who has it */
export function occLines(doc, parts){ const P = Object.entries(parts||{}).map(([u, p])=>({ u, by:clean(p && p.by, 40), j:parse(p && p.json, {}) })), out = [];
  for(const x of (doc && doc.lines)||[]){ if(!x || !x.i) continue; let w = x.w||""; const mine = w && P.find(p=>p.u===w); if(mine && +((mine.j.back||{})[x.i]||0) > (+x.at||0)) w = "";
    if(!w){ const t = P.filter(p=>+((p.j.take||{})[x.i]||0) > 0).sort((a, b)=>a.j.take[x.i]-b.j.take[x.i])[0]; if(t) w = t.u; }
    out.push(Object.assign({}, x, { w })); }
  for(const p of P) for(const a of (Array.isArray(p.j.add) ? p.j.add : []).slice(0, 40)) if(a && a.i && clean(a.n, 80) && !out.some(x=>x.i===a.i)) out.push({ i:String(a.i).slice(0, 40), t:a.t==="dish" ? "dish" : "item", n:clean(a.n, 80), q:clean(a.q, 30), c:"", w:p.u, by:p.u });
  return out; }
/* a uid's name, or the one written for someone without the link */
export function occName(w, doc, parts){ if(!w) return ""; if(w[0]==="=") return w.slice(1); const p = (parts||{})[w]; return clean(((doc && doc.ppl)||{})[w] || (p && p.by) || "", 40) || "?"; }
export function occPeople(doc, parts){ const o = new Map(); Object.entries((doc && doc.ppl)||{}).forEach(([u, n])=>o.set(u, clean(n, 40))); Object.entries(parts||{}).forEach(([u, p])=>{ if(!o.has(u) && p && p.by) o.set(u, clean(p.by, 40)); });
  const names = new Set([...o.values()].map(n=>n.toLowerCase())); ((doc && doc.lines)||[]).forEach(x=>{ if(x.w && x.w[0]==="=" && !names.has(x.w.slice(1).toLowerCase())){ names.add(x.w.slice(1).toLowerCase()); o.set(x.w, x.w.slice(1)); } }); return [...o].map(([w, n])=>({ w, n })); }
/* a guest's own part after taking, handing back, adding or taking off */
export function partTake(j, i, now){ const o = Object.assign({}, j, { take:Object.assign({}, j && j.take, { [i]:now }), back:Object.assign({}, j && j.back) }); delete o.back[i]; return o; }
export function partBack(j, i, now){ const o = Object.assign({}, j, { take:Object.assign({}, j && j.take), back:Object.assign({}, j && j.back, { [i]:now }), add:((j && j.add)||[]).filter(a=>a.i!==i) }); delete o.take[i]; return o; }
export function partAdd(j, a){ return Object.assign({}, j, { add:((j && j.add)||[]).filter(x=>x.i!==a.i).concat([a]).slice(-40) }); }
/* the amounts of a dish for the people at the table: "500 g" for 4 is "1250 g" for 10; g and ml in tens, kg and L to one place, counted things whole */
export function scaled(ing, f){ if(!(f>0) || f===1) return ing; return (ing||[]).map(x=>{ if(!x.w) return Object.assign({}, x, { q:Math.max(1, Math.ceil((+x.q||1)*f)) }); const m = /^\s*(\d+(?:\.\d+)?)\s*(.*)$/.exec(x.w); if(!m) return x;
    const v = m[1]*f, u = m[2]; return Object.assign({}, x, { w:(/^(kg|l)\b/i.test(u) ? Math.ceil(v*10)/10 : /^(g|ml)\b/i.test(u) ? Math.ceil(v/10)*10 : Math.ceil(v*4)/4)+(u ? " "+u : "") }); }); }
export const dishFor = (x, doc) => scaled((x.r && x.r.ing)||[], (+(x.f||(doc && doc.f))||0)/((x.r && +x.r.s)||4));
export const amount = x => [x.w, +x.q>1 ? (x.w ? "× "+x.q : String(x.q)) : ""].filter(Boolean).join(" ");
