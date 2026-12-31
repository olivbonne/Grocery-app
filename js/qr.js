/* Market List — a QR code drawn on the phone (the Share list sheet), so the invite never goes to a QR website. Pure: no imports, no DOM.
   Byte mode, error correction M, versions 1 to 16 (up to 450 bytes; an invite is about 110, one home with five more lists about 410; v4.11: was 12). The standard is ISO/IEC 18004.
   qrMatrix(text) → rows of true (dark) / false, or null when the text is too long; qrSVG(text, label) → the picture. */
const ECC = [0,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28], BLOCKS = [0,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10];   // level M, by version: check bytes a block, blocks
const EXP = [], LOG = []; for(let i = 0, x = 1; i < 255; i++){ EXP[i] = x; LOG[x] = i; x <<= 1; if(x > 255) x ^= 0x11D; }
const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
function rawModules(v){ let n = (16*v + 128)*v + 64; if(v >= 2){ const a = Math.floor(v/7) + 2; n -= (25*a - 10)*a - 55; if(v >= 7) n -= 36; } return n; }
const dataBytes = v => Math.floor(rawModules(v)/8) - ECC[v]*BLOCKS[v];
function checkBytes(data, n){ let g = [1]; for(let i = 0; i < n; i++){ const h = g.concat(0); for(let j = 0; j < g.length; j++) h[j+1] ^= mul(g[j], EXP[i]); g = h; }
  const r = data.concat(Array(n).fill(0)); for(let i = 0; i < data.length; i++){ const f = r[i]; if(f) for(let j = 0; j < g.length; j++) r[i+j] ^= mul(g[j], f); }
  return r.slice(data.length); }
function codewords(bytes, v){ const bits = [], put = (x, n) => { for(let i = n-1; i >= 0; i--) bits.push(x >> i & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
  const cap = dataBytes(v)*8; put(0, Math.min(4, cap - bits.length)); while(bits.length % 8) bits.push(0);
  const data = []; for(let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i+8).join(""), 2));
  for(let p = 0xEC; data.length < cap/8; p ^= 0xEC ^ 0x11) data.push(p);
  const nb = BLOCKS[v], raw = Math.floor(rawModules(v)/8), short = nb - raw % nb, len = Math.floor(raw/nb) - ECC[v], D = [], C = [];
  for(let i = 0, k = 0; i < nb; i++){ const d = data.slice(k, k += len + (i < short ? 0 : 1)); D.push(d); C.push(checkBytes(d, ECC[v])); }
  const out = []; for(let i = 0; i <= len; i++) D.forEach(d => { if(i < d.length) out.push(d[i]); }); for(let i = 0; i < ECC[v]; i++) C.forEach(c => out.push(c[i]));
  return out; }
const MASKS = [(x,y)=>(x+y)%2, (x,y)=>y%2, x=>x%3, (x,y)=>(x+y)%3, (x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2, (x,y)=>x*y%2+x*y%3, (x,y)=>(x*y%2+x*y%3)%2, (x,y)=>((x+y)%2+x*y%3)%2];
function penalty(m){ const n = m.length; let p = 0, dark = 0;
  for(let turn = 0; turn < 2; turn++) for(let y = 0; y < n; y++){ let run = 0, last = null, line = ""; for(let x = 0; x < n; x++){ const c = turn ? m[x][y] : m[y][x]; line += c ? 1 : 0;
      if(c === last){ run++; if(run === 5) p += 3; else if(run > 5) p++; } else { last = c; run = 1; } }
    for(const s of ["10111010000", "00001011101"]) for(let i = line.indexOf(s); i >= 0; i = line.indexOf(s, i+1)) p += 40; }
  for(let y = 0; y < n; y++) for(let x = 0; x < n; x++){ if(m[y][x]) dark++; if(x && y && m[y][x] === m[y-1][x] && m[y][x] === m[y][x-1] && m[y][x] === m[y-1][x-1]) p += 3; }
  return p + Math.floor(Math.abs(dark*20 - n*n*10)/(n*n))*10; }
export function qrMatrix(text){ const bytes = [...new TextEncoder().encode(String(text))]; let v = 1;
  while(v < ECC.length && bytes.length + (v < 10 ? 2 : 3) > dataBytes(v)) v++; if(v >= ECC.length) return null;
  const n = 17 + 4*v, m = Array.from({ length:n }, () => Array(n).fill(false)), fixed = Array.from({ length:n }, () => Array(n).fill(false));
  const set = (x, y, d) => { if(x >= 0 && y >= 0 && x < n && y < n){ m[y][x] = !!d; fixed[y][x] = true; } };
  for(let i = 0; i < n; i++){ set(6, i, i%2 === 0); set(i, 6, i%2 === 0); }
  for(const [cx, cy] of [[3,3],[n-4,3],[3,n-4]]) for(let dy = -4; dy <= 4; dy++) for(let dx = -4; dx <= 4; dx++){ const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx+dx, cy+dy, d !== 2 && d !== 4); }
  if(v > 1){ const a = Math.floor(v/7) + 2, step = Math.ceil((v*4 + 4)/(a*2 - 2))*2, at = [6]; for(let p = n - 7, i = 1; i < a; i++, p -= step) at.splice(1, 0, p);
    at.forEach((y, i) => at.forEach((x, j) => { if((i === 0 && j === 0) || (i === 0 && j === a-1) || (i === a-1 && j === 0)) return;
      for(let dy = -2; dy <= 2; dy++) for(let dx = -2; dx <= 2; dx++) set(x+dx, y+dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); })); }
  if(v >= 7){ let r = v; for(let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11)*0x1F25); const b = v << 12 | r; for(let i = 0; i < 18; i++){ const d = b >> i & 1, x = n - 11 + i%3, y = Math.floor(i/3); set(x, y, d); set(y, x, d); } }
  const format = mask => { let r = mask; for(let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9)*0x537); const b = (mask << 10 | r) ^ 0x5412, d = i => b >> i & 1;   // level M is 00
    for(let i = 0; i <= 5; i++) set(8, i, d(i)); set(8, 7, d(6)); set(8, 8, d(7)); set(7, 8, d(8)); for(let i = 9; i < 15; i++) set(14-i, 8, d(i));
    for(let i = 0; i < 8; i++) set(n-1-i, 8, d(i)); for(let i = 8; i < 15; i++) set(8, n-15+i, d(i)); set(8, n-8, 1); };
  format(0);
  const cw = codewords(bytes, v); let k = 0;
  for(let right = n-1; right >= 1; right -= 2){ if(right === 6) right = 5;
    for(let t = 0; t < n; t++) for(let j = 0; j < 2; j++){ const x = right - j, y = ((right + 1) & 2) === 0 ? n-1-t : t; if(!fixed[y][x] && k < cw.length*8){ m[y][x] = !!(cw[k >> 3] >> (7 - (k & 7)) & 1); k++; } } }
  const flip = f => { for(let y = 0; y < n; y++) for(let x = 0; x < n; x++) if(!fixed[y][x] && f(x, y) === 0) m[y][x] = !m[y][x]; };
  let best = 0, low = Infinity; MASKS.forEach((f, i) => { flip(f); format(i); const p = penalty(m); if(p < low){ low = p; best = i; } flip(f); });
  flip(MASKS[best]); format(best); return m; }
/* always black on white with the quiet edge a camera needs, whatever the theme */
export function qrSVG(text, label){ const m = qrMatrix(text); if(!m) return ""; const n = m.length + 8; let d = "";
  m.forEach((row, y) => { for(let x = 0; x < row.length; x++) if(row[x]){ let w = 1; while(row[x+w]) w++; d += `M${x+4} ${y+4}h${w}v1h-${w}z`; x += w; } });
  return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="${String(label||"").replace(/[<>"&]/g, "")}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#000" d="${d}"/></svg>`; }
