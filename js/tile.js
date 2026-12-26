/* Market List — the one tile (v3.24). Pure: no imports, no DOM, no storage — the app passes in what it needs.
   What each layout's tile uses, the amount it shows, and the two decisions made from the text alone (nothing is
   measured): does the corner band push the icon and text down, and do two or more flags stack. The rules, in
   order, are in docs/tile-spec.md; the stylesheet does the rest (@layer tile in app.css). */

/* one set of values per column layout (px at a 390px-wide phone; the tile's own width W comes from the app) */
export const TILE_V = {
  2: { name:19, note:13,   amt:12, amth:22, m:9, flag:24, ic:64, hw:.78 },
  3: { name:17, note:11.5, amt:11, amth:19, m:7, flag:21, ic:44 },
  4: { name:14, note:10,   amt:10, amth:17, m:5, flag:16, ic:32 } };

/* 0 = variable width, 1 = one per row, 2–4 columns; 5 and 6 (no longer offered) show as 4 */
export function tileCols(n){ n = parseInt(n, 10) || 0; return n > 4 ? 4 : n < 0 ? 0 : n; }

/* the amount pill's text: "3 × 500g", "3", "500g" or "" */
export function amtText(qty, weightText){ const q = parseInt(qty, 10) || 1, w = String(weightText || "").trim();
  return q > 1 && w ? q + " × " + w : q > 1 ? String(q) : w; }

/* the pill's width from its text (Outfit 800: letters and digits ≈ .62em, a space .26em, × .5em), padding .3 × its height
   on each side, never narrower than it is tall */
export function amtW(text, v){ const s = String(text || ""); if(!s || !v) return 0;
  let em = 0; for(const c of s) em += c === " " ? .26 : c === "×" ? .5 : .62;
  return Math.max(v.amth, em * v.amt + 2 * Math.round(v.amth * .3)); }

/* v3.89: the New tag's width from its word (kind "new:New", "new:Nouveau"): Outfit 800 at .52 of the mark's size, .4em each side */
export function newW(label, v){ const fs = v.flag * .52; return Math.ceil(textW(label, fs, "b") + .8 * fs); }
/* the corner marks side by side, 2px apart: a star or clock is `flag` wide, the sale tag .72 × 1.4 of it, an aisle badge 1.4 */
export function flagsW(kinds, v){ let w = 0;
  (kinds || []).forEach((k, i) => { w += (i ? 2 : 0) + (k === "tag" ? v.flag * .72 * 1.4 : k === "aisle" ? v.flag * 1.4 : String(k).startsWith("new:") ? newW(k.slice(4), v) : v.flag); });
  return w; }

/* A column tile's corner decisions. cols 2–4; W the tile's width in px; kinds the corner marks in order ("aisle", "star",
   "tag", "clock", "dot", "new:" and its word); amt the amount text; icon whether an icon is shown.
   → { stack, below, band }:
   - the marks sit side by side in the top left; when that would reach the amount, two marks stack one under the other
     (stack); when that still reaches it, or there are three or more, they move to a row under the amount (below);
   - band — px from the top the icon and text must start below (0: they are centred freely). With an icon it counts only
     when the amount or the marks would reach the icon (marks under the amount always do); without one, whenever there
     is a corner mark or an amount. */
export function tileFit(o){ const v = TILE_V[o && o.cols]; const W = +(o && o.W) || 0;
  if(!v || !W) return { stack:false, below:false, band:0 };
  const c = cornerFit(o, v, W);
  return Object.assign(c, textFit(o, v, W, c.band)); }
function cornerFit(o, v, W){
  const kinds = (o.kinds || []).filter(Boolean), n = kinds.length, pw = amtW(o.amt, v), fw = flagsW(kinds, v);
  const room = W - v.m - pw - 3 - (v.m + 2);                      // between the marks' left edge and the amount
  const one = Math.max(0, ...kinds.map(k => flagsW([k], v)));
  const side = !n || !pw || fw <= room;
  const stack = !side && n === 2 && one <= room;
  const below = !side && !stack;
  const rows = below ? Math.max(1, Math.ceil(fw / Math.max(1, W - 2 * v.m - 4))) : 1;
  const fH = !n ? 0 : stack ? 2 * v.flag + 2 : below ? v.amth + 2 + rows * v.flag + (rows - 1) * 2 : v.flag;
  const tall = Math.max(pw ? v.amth : 0, fH);
  if(!tall) return { stack, below, band:0 };
  if(!o.icon) return { stack, below, band: Math.ceil(v.m + tall + 3) };
  const half = W / 2, ic = v.ic, fW = stack ? one : fw;
  const hit = below || (pw > 0 && half + ic / 2 + 2 > W - v.m - pw) || (n > 0 && v.m + 2 + fW + 2 > half - ic / 2);
  return { stack, below, band: hit ? Math.ceil(v.m + tall + 2) : 0 }; }

/* v3.29: the text, from the text alone (Text size at 120% on the household's phone cut the note off, and broke a long word in
   two). Outfit's advance widths, measured once in Chromium: one character per glyph from space to "~", its width in 50ths
   of an em as (char code − 48); weight 800 for the name, 500 for the note; anything else counts as an "n". */
const ADV = { b:"9?HROSS=@@HM>G?CRCMLOLMJLM?>MMMIVUPSVONXU?KTL[UYPYQNPSTcTSOBCBHJANNINLGMM>>L>\\MMNNGHDKKXKKIA?AM",
  n:":=EPMQQ<??IK>G>DQBKKNKLJKL>=KKKIUSORUMLWT=IRKZTXNYOLORSaSRMADAGH?MMHMKDML<<J<[LLMMEECJIVIJG@>@K" };
export function textW(str, px, w){ const t = ADV[w] || ADV.b; let em = 0;
  for(const ch of String(str || "")){ const k = ch.charCodeAt(0) - 32; em += ((k >= 0 && k < t.length) ? t.charCodeAt(k) : t.charCodeAt(78)) - 48; }
  return em / 50 * px * 1.01; }   // +1%: a little to spare (canvas and layout round differently); more shrank names that fitted
/* how many lines a text takes in a box `box` px wide, wrapping at spaces (a word wider than the box counts as one line) */
export function textLines(str, px, w, box){ const words = String(str || "").trim().split(/\s+/).filter(Boolean); if(!words.length) return 0;
  const sp = textW(" ", px, w); let lines = 1, cur = 0;
  for(const wd of words){ const ww = textW(wd, px, w); if(cur && cur + sp + ww > box){ lines++; cur = ww; } else cur = cur ? cur + sp + ww : ww; }
  return lines; }
/* → { nameFs, noteLines }:
   - nameFs — the name's size in px when its longest word is wider than the tile (smaller, down to 75%, rather than broken
     in the middle of the word); 0 when it fits as it is;
   - noteLines — 1 or 0 when the note's lines (up to 2) do not fit under the corner band and the name in the tile's height
     (the icon gives way first, so it is not counted); null when they fit. With Show all info (o.all) the tile grows, so null. */
function textFit(o, v, W, band){ const box = W - 2 * (v.m - 1) - 5;   // − the borders: the category edge (4px, left) and 1px on the right
  const longest = Math.max(0, ...String(o.name || "").split(/\s+/).map(wd => textW(wd, v.name, "b")));
  const nameFs = longest > box ? Math.max(Math.floor(v.name * .75 * 2) / 2, Math.floor(v.name * box / longest * 2) / 2) : 0;
  if(o.all || !o.note) return { nameFs, noteLines:null };
  const fs = nameFs || v.name, nameH = Math.min(2, textLines(o.name, fs, "b", box)) * fs * 1.12;
  const need = Math.min(2, textLines(o.note, v.note, "n", box));
  const H = W * (v.hw || 1), room = H - 8 - Math.max(0, band - 8) - 2 - nameH - 1 - 2;
  const fit = Math.max(0, Math.floor(room / (v.note * 1.2)));
  return { nameFs, noteLines: fit >= need ? null : fit }; }
