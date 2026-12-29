/* Market List: a recipe on paper (v4.09, O: "maybe print recipe. People may want to print it"). Fetched when a recipe's three dots open.
   The recipe is drawn once, on white A4 pages, whatever the look: name, servings and time, where it is from, photo, ingredients, method. A browser
   that prints gets those pages through its own print window. An iPhone's Home Screen app may do nothing at all on print() (reported up to iOS 27.2),
   so there the same pages become a PDF for the phone's share sheet, which has Print. No imports; the words come in translated. */
const W = 1654, H = 2339, M = 130, INK = "#1b1b1b", SOFT = "#5a5a5a", FF = "Outfit, -apple-system, system-ui, sans-serif";   // A4 at 200 dots an inch

/* lines of a text made of runs [{ t, b }], b: bold; each line is a list of { t, b, x } */
export function wrapRuns(runs, width, wide){ const lines = [[]]; let x = 0;
  const put = (t, b)=>{ const L = lines[lines.length-1], p = L[L.length-1], w = wide(t, b); if(p && p.b===b) p.t += t; else L.push({ t, b, x }); x += w; };
  const parts = []; for(const r of runs) for(const t of String(r.t||"").split(/(\s+)/)) if(t) parts.push({ t:/^\s+$/.test(t) ? " " : t, b:!!r.b });
  for(let i=0;i<parts.length;i++){ const p = parts[i];
    if(p.t===" "){ if(x) put(" ", p.b); continue; }
    let whole = wide(p.t, p.b); for(let j=i+1; j<parts.length && parts[j].t!==" "; j++) whole += wide(parts[j].t, parts[j].b);   // "250 g," stays together over a change of weight
    if(x && x+whole>width && (!i || parts[i-1].t===" ")){ lines.push([]); x = 0; }
    if(wide(p.t, p.b)<=width){ put(p.t, p.b); continue; }
    for(const c of p.t){ if(x && x+wide(c, p.b)>width){ lines.push([]); x = 0; } put(c, p.b); } }   // a word longer than the line, as a web address
  return lines.filter(L=>L.length); }

const photo = url => new Promise(ok=>{ if(!url) return ok(null); const im = new Image(), n = setTimeout(()=>ok(null), 4000), end = v=>{ clearTimeout(n); ok(v); }; im.onload = ()=>end(im.naturalWidth ? im : null); im.onerror = ()=>end(null); im.src = url; });
const jpeg = c => new Promise((ok, no)=>c.toBlob(b=>b ? ok(b) : no(new Error("no picture")), "image/jpeg", .86));

/* d: { name, facts, from, pic, credit, ing:[[amount, words]], steps:[runs], w:{ ing, method } } → the pages, as pictures (Blobs) */
export async function drawPages(d){
  const [im] = await Promise.all([photo(d.pic), Promise.race([Promise.all(["400", "700", "800"].map(w=>document.fonts.load(w+" 40px Outfit"))).catch(()=>{}), new Promise(ok=>setTimeout(ok, 1500))])]);
  const pages = []; let g, y; const face = (px, w)=>{ g.font = w+" "+px+"px "+FF; }, wide = px => (t, b)=>{ face(px, b ? 700 : 400); return g.measureText(t).width; };
  const page = ()=>{ const c = document.createElement("canvas"); c.width = W; c.height = H; g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.fillStyle = INK; g.textBaseline = "alphabetic"; pages.push(c); y = M; }, room = h=>{ if(y+h>H-M) page(); };
  const line = (L, x, base, px)=>{ for(const r of L){ face(px, r.b ? 700 : 400); g.fillText(r.t, x+r.x, base); } };
  const plain = (t, width, px, w, lead, col)=>{ const L = wrapRuns([{ t }], width, x=>{ face(px, w); return g.measureText(x).width; }); g.fillStyle = col||INK; for(const l of L){ room(lead); face(px, w); g.fillText(l.map(r=>r.t).join(""), M, y+px); y += lead; } g.fillStyle = INK; };
  page();
  const pw = im ? 560 : 0, ph = im ? 420 : 0, tw = W-2*M-(im ? pw+60 : 0);
  if(im){ const k = Math.max(pw/im.naturalWidth, ph/im.naturalHeight), sw = pw/k, sh = ph/k; g.drawImage(im, (im.naturalWidth-sw)/2, (im.naturalHeight-sh)/2, sw, sh, W-M-pw, M, pw, ph); }
  plain(d.name, tw, 72, 800, 86); y += 14; if(d.facts) plain(d.facts, tw, 36, 700, 50); if(d.from) plain(d.from, tw, 32, 400, 46, SOFT);
  if(pages.length===1) y = Math.max(y, M+ph); y += 56;
  const head = t=>{ room(200); face(46, 800); g.fillText(t, M, y+46); y += 64; g.fillStyle = "#c9c9c9"; g.fillRect(M, y, W-2*M, 3); g.fillStyle = INK; y += 24; };
  if(d.ing.length){ head(d.w.ing); const cols = d.ing.length>5 ? 2 : 1, gap = 70, cw = (W-2*M-gap*(cols-1))/cols, n = Math.ceil(d.ing.length/cols);
    const cells = d.ing.map(([a, w])=>wrapRuns([{ t:a ? a+" " : "", b:true }, { t:w }], cw, wide(36)));
    for(let i=0;i<n;i++){ const row = [cells[i], cols>1 ? cells[i+n] : null].filter(Boolean), h = Math.max(...row.map(c=>c.length))*48+16; room(h); row.forEach((c, k)=>c.forEach((L, j)=>line(L, M+k*(cw+gap), y+36+j*48, 36))); y += h; }
    y += 44; }
  if(d.steps.length){ head(d.w.method); d.steps.forEach((s, i)=>{ const L = wrapRuns(s, W-2*M-80, wide(38)); L.forEach((l, j)=>{ room(j ? 54 : Math.min(L.length, 2)*54); if(!j){ face(38, 800); g.fillText((i+1)+".", M, y+40); } line(l, M+80, y+40, 38); y += 54; }); y += 22; }); }
  if(d.credit){ y += 20; plain(d.credit, W-2*M, 26, 400, 38, SOFT); }
  return Promise.all(pages.map(jpeg)); }

/* the pages in one PDF: each is its picture, edge to edge on A4 */
export async function pdfOf(blobs, title){ const enc = new TextEncoder(), out = [], at = []; let size = 0; const N = blobs.length;
  const add = x=>{ const u = typeof x==="string" ? enc.encode(x) : x; out.push(u); size += u.length; }, obj = (n, body)=>{ at[n] = size; add(n+" 0 obj\n"); body.forEach(add); add("\nendobj\n"); };
  const name = "FEFF"+[...String(title||"")].flatMap(c=>c.length>1 ? [c.charCodeAt(0), c.charCodeAt(1)] : [c.charCodeAt(0)]).map(n=>n.toString(16).toUpperCase().padStart(4, "0")).join("");
  add("%PDF-1.4\n"); obj(1, ["<< /Type /Catalog /Pages 2 0 R >>"]); obj(2, [`<< /Type /Pages /Count ${N} /Kids [${blobs.map((_, i)=>(4+i*3)+" 0 R").join(" ")}] >>`]); obj(3, [`<< /Title <${name}> >>`]);
  for(let i=0;i<N;i++){ const p = 4+i*3, u = new Uint8Array(await blobs[i].arrayBuffer()), draw = "q 595.28 0 0 841.89 0 0 cm /P Do Q";
    obj(p, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /P ${p+2} 0 R >> >> /Contents ${p+1} 0 R >>`]); obj(p+1, [`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`]);
    obj(p+2, [`<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${u.length} >>\nstream\n`, u, "\nendstream"]); }
  const x = size, n = at.length; add(`xref\n0 ${n}\n0000000000 65535 f \n`); for(let i=1;i<n;i++) add(String(at[i]).padStart(10, "0")+" 00000 n \n");
  add(`trailer\n<< /Size ${n} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${x}\n%%EOF\n`); return new Blob(out, { type:"application/pdf" }); }

/* puts the pages where only a printer sees them (app.css, @media print). They stay until the next recipe: an iPhone says "afterprint" while its print
   window is still open. */
let held = [];
export async function layPages(blobs){ const old = document.getElementById("printPages"); if(old) old.remove(); held.forEach(u=>URL.revokeObjectURL(u)); held = blobs.map(b=>URL.createObjectURL(b));
  const el = document.createElement("div"); el.id = "printPages"; el.setAttribute("aria-hidden", "true"); held.forEach(u=>{ const i = new Image(); i.alt = ""; i.src = u; el.appendChild(i); }); document.body.appendChild(el);
  await Promise.all([...el.children].map(i=>i.decode().catch(()=>{}))); }
