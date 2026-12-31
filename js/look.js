/* Market List — the look (v3.25): themes, colours, bars, tiles' colours and shape, sheets' looks, wallpaper, and the
   functions that apply them. Moved from js/app.js (its lines 287–977) by .claude/tools/lookmove.js, statement for statement,
   in the same order. Not pure: it keeps the look settings (read from localStorage) and applies them to the page.
   What it needs from the app comes through A — one object the app hands to boot(A) at the very point of start-up where
   this code used to run, so it runs then, as before. Its getters reach the app's own bindings: A.render, A.state, A.t…
   Names the app assigns have a setter here (set_<name>), because an imported binding cannot be assigned. */
let A = null;   // the app's side: set by boot() before anything here runs
/* v1.51: --on-accent used to be hard-forced to white, which was safe only while every accent in the
   palette was a dark hue. White and yellow are not, so the readable colour is now chosen from the
   accent's own luminance (Rec. 601 weights — the eye is far more sensitive to green than to blue). */
function onAccent(hex){ const h=String(hex||"").replace("#","");
  if(h.length!==6) return "#fff";
  const r=parseInt(h.slice(0,2),16), g=parseInt(h.slice(2,4),16), b=parseInt(h.slice(4,6),16);
  return (0.299*r + 0.587*g + 0.114*b) > 150 ? "#000000" : "#FFFFFF"; }
/* v3.79: how much of the accent the amounts in a recipe's method can keep (the rest is the ink) and still be read on their tint of it */
function amtMix(ac, ink, paper){ const rgb=h=>[1,3,5].map(i=>parseInt(String(h).slice(i,i+2),16)), mix=(a,b,p)=>a.map((v,i)=>v*p+b[i]*(1-p));
  const lum=c=>c.map(v=>(v/=255)<=.03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4)).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i], 0), a=rgb(ac), k=rgb(ink), p=rgb(paper); if([...a,...k,...p].some(isNaN)) return 72;
  const bg=lum(mix(a, p, .13)); return [72,70,60,50,35].find(n=>{ const fg=lum(mix(a, k, n/100)); return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)>=4.5; }) || 0; }
/* the two HSL conversions. Nothing else in the file works in HSL. */
function rgbToHsl(r,g,b){ r/=255; g/=255; b/=255;
  const mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2, d=mx-mn;
  let h=0, s=0;
  if(d){ s = l>0.5 ? d/(2-mx-mn) : d/(mx+mn);
    h = mx===r ? ((g-b)/d + (g<b?6:0)) : mx===g ? ((b-r)/d + 2) : ((r-g)/d + 4);
    h/=6; }
  return [h,s,l]; }
function hslToHex(h,s,l){
  const p2=n=>Math.max(0,Math.min(255,Math.round(n))).toString(16).padStart(2,"0");
  if(!s){ const v=l*255; return "#"+p2(v)+p2(v)+p2(v); }
  const q = l<0.5 ? l*(1+s) : l+s-l*s, p = 2*l-q;
  const f=t=>{ t=(t+1)%1;
    return t<1/6 ? p+(q-p)*6*t : t<1/2 ? q : t<2/3 ? p+(q-p)*(2/3-t)*6 : p; };
  return "#"+p2(f(h+1/3)*255)+p2(f(h)*255)+p2(f(h-1/3)*255); }
/* v1.72: one step of white (dir +1) or black (dir −1) mixed into a colour. Done in HSL so the hue is
   untouched and only the lightness moves — that is what "a tint" and "a shade" of a colour mean, and
   it is the axis the native overlay makes hardest to walk. 8% a step: fine enough to land on a
   particular shade, coarse enough that a few taps cross the range. */
function shadeHex(hex, dir){
  const h=String(hex||"").replace("#","");
  if(h.length!==6) return null;
  const [hh,s,l]=rgbToHsl(parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16));
  const nl=Math.max(0, Math.min(1, l + dir*0.08));
  return hslToHex(hh, s, nl);
}
/* v1.58 item 2: a neutral and a warm neutral — the two the palette was missing. Both dark
   enough for white text, so onAccent() still resolves sensibly. */
const ACCENTS = { white:"#FFFFFF", black:"#000000", red:"#C62828", orange:"#E2502C", yellow:"#D9A404",
                  green:"#2F9E44", blue:"#1E6FD9", purple:"#7B4FBF", pink:"#D6478A",
                  grey:"#7B838C", sand:"#C2A878" };
const TEXTCOLS = { white:"#FFFFFF", black:"#000000", red:"#C62828", orange:"#E2502C", yellow:"#D9A404",
                   green:"#2F9E44", blue:"#1E6FD9", purple:"#7B4FBF", pink:"#D6478A",
                   grey:"#7B838C", sand:"#C2A878" };
const setLS=(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} };


let accent;
let textCol;
/* v1.68: `quiet` applies the value and repaints the tokens but skips the re-render. It exists for the
   custom colour pickers: a re-render rebuilds app.innerHTML, which destroys the <input type="color">
   the platform's colour overlay is anchored to — so on a phone the overlay was dismissed the instant
   you moved the colour. Live drag is quiet; the full render happens once, when the picker closes. */
function setAccent(v, quiet){ accent=v; localStorage.setItem("ml_accent",v); applyTheme(); if(!quiet) A.render(); }
function setTextCol(v, quiet){ textCol=v; localStorage.setItem("ml_textcol",v); applyTheme(); if(!quiet) A.render(); }
/* v1.75 item 1: Calm is gone, and with it the one thing a row could do on Auto. Calm was a pastel
   FILTER — a colour it could only soften, never take toward black — and on Auto it was the only
   control a row had at all. A signed lightness level does both jobs and does them on every row: the
   value is a step count, not a colour, so it can sit on a row whose colour the theme or the category
   decides and still mean something. A saved Calm becomes +2 (two steps lighter) — the nearest thing
   the new vocabulary has to a pastel, and the closest an old look can be carried forward. */
const SHADE_KEYS = { accent:"ml_accentshade", text:"ml_textcolshade", cat:"ml_cattextshade",
                     tiletext:"ml_tiletextshade", tilebg:"ml_tilebgshade", tilebrd:"ml_tilebrdshade",
                     utiletext:"ml_utiletextshade", utilebg:"ml_utilebgshade", utilebrd:"ml_utilebrdshade",
                     /* v1.76 items 1 & 2: the seven new rows join the same machinery — a row without a
                        step level would be the only one in Settings that could do nothing on Auto. */
                     topbar:"ml_topbarshade", navbar:"ml_navbarshade",
                     cathdbg:"ml_cathdbgshade", cathdbrd:"ml_cathdbrdshade",
                     reghdtext:"ml_reghdtextshade", reghdbg:"ml_reghdbgshade", reghdbrd:"ml_reghdbrdshade",
                     /* v1.78: the search bar is the third overlay tile, so it joins on the same terms. */
                     srchbar:"ml_srchbarshade",
                     /* v2.13: the tiles ON the bars — the top banner's name, count and store, and the bottom
                        bar's selected tab — get their own colour, on the same terms. */
                     toptile:"ml_toptileshade", navsel:"ml_navselshade",
                     /* v2.63 item D: the Edit item pills, on the same terms as the unselected tiles */
                     epilltext:"ml_epilltextshade", epillbg:"ml_epillbgshade", epillbrd:"ml_epillbrdshade" };
/* v2.69: every sliding sheet gets its own look — the sheet's background and text, and its pills' three colours and
   shape. One table builds them all. The Edit item sheet's pill trio and shape stay the v2.63 keys (aliases), so a
   setting someone already made keeps applying; everything else is ml_lk_<sheet>_<prop> (+ "shade"). */
const SHEET_LOOKS = ["edit","smart","add","card","other"];
const SHEET_PROPS = ["bg","text","ptext","pbg","pbrd"];
const LK_ALIAS = { ptext:"epilltext", pbg:"epillbg", pbrd:"epillbrd" };
const LK_NUMALIAS = { rad:"erad", gapx:"egap", gapy:"egapy" };
function lkId(sh,p){ return (sh==="edit" && LK_ALIAS[p]) || ("lk_"+sh+"_"+p); }     // the SHADE_KEYS name of the row
function lkAttr(sh,p){ return (sh==="edit" && LK_ALIAS[p]) ? "opt-"+LK_ALIAS[p] : "opt-lk-"+sh+"-"+p; }
function lkNumKey(sh,g){ return sh==="edit" ? LK_NUMALIAS[g] : "lk_"+sh+"_"+g; }

const SHADE_MAX = 5;

let shadeOn={}; 
function setShade(k,d){ if(!SHADE_KEYS[k]) return;
  shadeOn[k]=Math.max(-SHADE_MAX, Math.min(SHADE_MAX, (shadeOn[k]||0)+d));
  setLS(SHADE_KEYS[k], String(shadeOn[k])); applyTheme(); A.render(); }
/* one HSL move rather than N clamped calls to shadeHex, so stepping down and back up returns exactly
   where it started. Non-hex input comes back unchanged — several callers pass a var() fallback. */
function shadeBy(hex, n){
  if(!n) return hex;
  const h=String(hex||"").replace("#","");
  if(h.length!==6) return hex;
  const [hh,s,l]=rgbToHsl(parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16));
  return hslToHex(hh, s, Math.max(0, Math.min(1, l + n*0.08)));
}
function autoShade(k, hex){ return shadeBy(hex, shadeOn[k]||0); }
function accentHex(){ return pickHex(accent); }
function textColHex(){ return pickHex(textCol, TEXTCOLS); }
/* v1.57 item 2: tiles have two states and each gets its own three colours. Selected = on the list;
   unselected = a regular that is not. Each of the six carries its own Darker/Lighter step (v1.75);
   the shared per-state switch this comment used to describe is gone. */
let tileBg;
let tileBrd;
let tileTxt;
let uTileBg;
let uTileBrd;
let uTileTxt;
let ePillTxt;   // v2.63 item D: the Edit item pills
let ePillBg;
let ePillBrd;
let catTxt;
function setTileBg(v, quiet){ tileBg=v; setLS("ml_tilebg",v); applyTheme(); if(!quiet) A.render(); }
function setTileBrd(v, quiet){ tileBrd=v; setLS("ml_tilebrd",v); applyTheme(); if(!quiet) A.render(); }
function setTileTxt(v, quiet){ tileTxt=v; setLS("ml_tiletext",v); applyTheme(); if(!quiet) A.render(); }
function setUTileBg(v, quiet){ uTileBg=v; setLS("ml_utilebg",v); applyTheme(); if(!quiet) A.render(); }
function setUTileBrd(v, quiet){ uTileBrd=v; setLS("ml_utilebrd",v); applyTheme(); if(!quiet) A.render(); }
function setUTileTxt(v, quiet){ uTileTxt=v; setLS("ml_utiletext",v); applyTheme(); if(!quiet) A.render(); }
function setEPillTxt(v, quiet){ ePillTxt=v; setLS("ml_epilltext",v); applyTheme(); if(!quiet) A.render(); }
function setEPillBg(v, quiet){ ePillBg=v; setLS("ml_epillbg",v); applyTheme(); if(!quiet) A.render(); }
function setEPillBrd(v, quiet){ ePillBrd=v; setLS("ml_epillbrd",v); applyTheme(); if(!quiet) A.render(); }
/* v2.69: the sheet looks' values. The edit sheet's pill trio reads and writes the v2.63 variables above. */
/* v2.74: a sheet's layout — rows (first level), chcols (its choices, second level), names ("0" = off). "" = today's look.
   A LOOK, so not in APP_EXCLUDE. var: applyTheme() reads it at boot. */
var LK_LAYOUT = ["rows","chcols","names"];
/* v3.74 (the household: "put the variable as the first choice … remove classic and default because it does nothing"): Rows and Choices are Variable ("v")
   or 1 to 5, on every slider. Nothing stored, and what earlier versions stored ("d", Classic), is Variable; a "6" (gone in v3.50) reads as 5. */
function lkLay(sh,k){ const v=localStorage.getItem("ml_lk_"+sh+"_"+k)||""; if(k==="names") return v; return v==="6" ? "5" : /^[1-5]$/.test(v) ? v : "v"; }
function setLkLay(sh,k,v){ if(v===lkLay(sh,k)) return; if(v && v!=="v") localStorage.setItem("ml_lk_"+sh+"_"+k, v); else localStorage.removeItem("ml_lk_"+sh+"_"+k); applyTheme(); A.render(); }
var lookSheet = "edit";   // which sheet the look page is showing — memory only, not stored
const lkVals = {};

function lkGet(sh,p){
  if(sh==="edit" && LK_ALIAS[p]) return p==="ptext" ? ePillTxt : p==="pbg" ? ePillBg : ePillBrd;
  return lkVals[lkId(sh,p)] || "auto"; }
function setLk(sh,p,v,quiet){
  if(sh==="edit" && LK_ALIAS[p]) return (p==="ptext" ? setEPillTxt : p==="pbg" ? setEPillBg : setEPillBrd)(v, quiet);
  lkVals[lkId(sh,p)]=v; setLS("ml_"+lkId(sh,p), v); applyTheme(); if(!quiet) A.render(); }
function setCatTxt(v, quiet){ catTxt=v; setLS("ml_cattext",v); applyTheme(); if(!quiet) A.render(); }
/* v1.76 item 1: the two bars are the only surfaces the user cannot reach — every other colour in the
   app is settable and these two were fixed glass. Untouched they stay exactly that: the colour is
   Auto and the transparency is 100, and in that state nothing is written, so the glass recipe from
   v1.12 is what paints. Touch either one and the bar becomes your colour at your transparency —
   which is the only rule that can be stated in one sentence, and the only one where an untouched
   install is byte-for-byte unchanged. */
let topBar;
let navBar;
/* v1.78: the search bar is the third overlay tile, so it gets what the other two got in v1.76 — the
   same Auto/100 default, the same "nothing is written until you touch it" rule, the same alpha-in-the-
   colour rather than an opacity that would fade the text inside it. */
let srchBar;
/* v2.13: the household asked to colour the overlays on the bars — the tiles behind the list name, "N to buy"
   and the store, and the bottom bar's selected tab. Auto and untouched writes nothing: the theme's --chip
   still paints them, so an install that never opens these rows is unchanged. */
let topTile;
let navSel;
function setTopTile(v, quiet){ topTile=v; setLS("ml_toptile",v); applyTheme(); if(!quiet) A.render(); }
function setNavSel(v, quiet){ navSel=v; setLS("ml_navsel",v); applyTheme(); if(!quiet) A.render(); }
function setSrchBar(v, quiet){ srchBar=v; setLS("ml_srchbar",v); applyTheme(); if(!quiet) A.render(); }
/* v1.88: the search bar could be nudged with "Across" but never actually reach an edge — the wrap holds
   a 14px inset on both sides, and a 2px-per-tap stepper is the wrong instrument for crossing a screen.
   Alignment is one tap; Across still fine-tunes from wherever it lands. */
/* The household picked "bar and round +" (26 Dec 2026): the + is a round button beside the bottom bar, part of the bar itself (bottomNav in
   app.js), and the pill over the list is a choice now. The key is new (ml_addpos; it was ml_srchalign), so a place saved in an old look or
   style does not keep the pill on. */
const SRCH_ALIGN = { bar:"Beside the bar", left:"Left", center:"Centre", right:"Right" };
let _srchAlign0;
let srchAlignV;
function srchAlign(){ return srchAlignV; }
function setSrchAlign(v){ srchAlignV = SRCH_ALIGN[v] ? v : "bar"; setLS("ml_addpos", srchAlignV); applyTheme(); A.render(); }
/* v1.80: tiles of your own. The three bars became settable tiles in v1.78; this is the same idea with
   the list opened up — a label, an optional emoji, and one thing it does. Everything about where it
   sits and what it looks like is stored ON the tile, because unlike the three built-ins these come and
   go and there is no fixed table that could hold a row per tile.
   Device-local, like every other appearance setting: these describe how YOUR phone looks, not what is
   on the list, so they never go near the synced state. */
const TILE_ACTS = {
  add:      "Open add",
  lists:    "Open the list switcher",
  plan:     "Go to Plan",
  shop:     "Go to Shop",
  settings: "Go to Settings",
  finish:   "Finish shopping",
  cat:      "Jump to a category"
};
function userTiles(){ try{ const a=JSON.parse(localStorage.getItem("ml_tiles")||"[]");
  return Array.isArray(a) ? a.filter(t=>t && typeof t==="object" && t.id) : []; }catch(e){ return []; } }
function writeTiles(a){ try{ localStorage.setItem("ml_tiles", JSON.stringify(a)); }catch(e){} }
/* a new tile lands bottom-right, above the nav, where a thumb already is — visible the moment it is
   made rather than needing to be found. */
function addUserTile(){
  const t={ id:"t"+Date.now().toString(36), label:"Shortcut", emoji:"", act:"add", cat:"",
            x:0, y:0, w:0, h:0, r:0, col:"auto", alpha:100, shade:0 };
  writeTiles(userTiles().concat([t])); A.render();
}
function patchTile(id, k, v){ const a=userTiles(); const t=a.find(x=>x.id===id); if(!t) return;
  t[k]=v; writeTiles(a); applyTheme(); A.render(); }
/* the numbers move in the same steps the built-in tiles use, and are clamped the same way, so the two
   kinds of tile cannot drift apart in feel. */
const TILE_NUM = { x:{min:-160,max:160,step:4,label:"Across"}, y:{min:-320,max:80,step:4,label:"Down"},
                   w:{min:0,max:640,step:10,label:"Width"},   h:{min:0,max:60,step:2,label:"Height"},
                   r:{min:0,max:40,step:2,label:"Corner"} };
function bumpTile(id, k, d){ const o=TILE_NUM[k]; if(!o) return;
  const a=userTiles(); const t=a.find(x=>x.id===id); if(!t) return;
  t[k]=Math.max(o.min, Math.min(o.max, (parseInt(t[k],10)||0) + d*o.step));
  writeTiles(a); A.render(); }
function bumpTileAlpha(id, d){ const a=userTiles(); const t=a.find(x=>x.id===id); if(!t) return;
  { const a0=parseInt(t.alpha,10); t.alpha=Math.max(0, Math.min(100, (isFinite(a0)?a0:100) + d*5)); } writeTiles(a); A.render(); }
function bumpTileShade(id, d){ const a=userTiles(); const t=a.find(x=>x.id===id); if(!t) return;
  t.shade=Math.max(-SHADE_MAX, Math.min(SHADE_MAX, (parseInt(t.shade,10)||0) + d)); writeTiles(a); A.render(); }
function deleteTile(id){ writeTiles(userTiles().filter(t=>t.id!==id)); A.render(); }
/* v1.80: the tiles float over whatever page you are on, which is the point of them — a shortcut you
   placed for your thumb should not disappear because you changed page. They hide with the add sheet
   exactly as the search pill does (syncAddChrome), so nothing floats over an open sheet. */
function userTilesHTML(){
  const ts=userTiles(); if(!ts.length) return "";
  return `<div class="utiles" id="utiles">` + ts.map(t=>{
    const bg = (t.col==="auto" && (t.alpha|0)===100) ? "" : (()=>{
      const base = shadeBy(pickHex(t.col) || paperHex(), parseInt(t.shade,10)||0);
      const a = (t.alpha===undefined?100:t.alpha);
      const rgba = hexA(base, a);
      return rgba ? `background:${rgba};color:${a>=60?onAccent(base):"var(--text)"};` : "";
    })();
    const geo = `transform:translate(${parseInt(t.x,10)||0}px, ${parseInt(t.y,10)||0}px);`
      + ((parseInt(t.w,10)||0) ? `width:${parseInt(t.w,10)}px;` : "")
      + ((parseInt(t.h,10)||0) ? `padding-top:calc(12px + ${parseInt(t.h,10)}px);padding-bottom:calc(12px + ${parseInt(t.h,10)}px);` : "")
      + ((parseInt(t.r,10)||0) ? `border-radius:${parseInt(t.r,10)}px;` : "");
    return `<button class="utile" data-utile="${A.esc(t.id)}" style="${geo}${bg}">`
      + (t.emoji ? `<span class="utile-em" aria-hidden="true">${A.esc(t.emoji)}</span>` : "")
      + `<span class="utile-lb">${A.esc(t.label||"")}</span></button>`;
  }).join("") + `</div>`;
}
/* v1.80: one place decides what a tile does, so a shortcut behaves the same whichever page it is
   tapped from. An action whose target has gone (a deleted category) does nothing rather than throwing
   — the tile stays, because the category may come back and a tile that vanished would be worse. */
function wireUserTiles(){
  document.querySelectorAll("[data-utile]").forEach(b=>b.onclick=()=>{
    const t=userTiles().find(x=>x.id===b.dataset.utile); if(!t) return;
    switch(t.act){
      /* v1.87: the Lists page this tile pointed at is gone and the switcher is what replaced it, so a
         tile already made on someone's phone keeps working and opens the nearest true thing. */
      case "lists":    A.listsOpen=true; A.render(); break;
      case "plan":     A.gotoPage(0); break;
      case "shop":     A.gotoPage(1); break;
      case "settings": A.openSettings(); break;
      case "finish":   if(A.state.items.some(i=>i.checked)){ A.finishOpen=true; A.render(); } else { A.gotoPage(1); } break;
      case "cat":      { const c=t.cat ? A.catList().find(x=>x.id===t.cat) : null; if(!c) return;
                         if(A.curPageIdx()!==1){ A.gotoPage(1); }
                         A.catEntry=c.id; A.render();
                         const el=document.querySelector(`[data-add="${c.id}"]`);
                         if(el) el.scrollIntoView({block:"center", behavior:"smooth"});
                         break; }
      default:         A.openAdd(); break;
    }
  });
}
/* v1.78: three tiles is one too many for a two-way ternary, so the storage key comes from a map. */
const BARA_KEY = { top:"ml_topbara", nav:"ml_navbara", srch:"ml_srchbara" };
function barAlpha(k){ const key=BARA_KEY[k]; if(!key) return 100;
  const v=parseInt(localStorage.getItem(key),10);
  return (isFinite(v) && v>=0 && v<=100) ? v : 100; }
function setTopBar(v, quiet){ topBar=v; setLS("ml_topbar",v); applyTheme(); if(!quiet) A.render(); }
function setNavBar(v, quiet){ navBar=v; setLS("ml_navbar",v); applyTheme(); if(!quiet) A.render(); }
function bumpBarAlpha(k,d){ const key=BARA_KEY[k]; if(!key) return;
  const v=Math.max(0, Math.min(100, barAlpha(k) + d*5));   // how SOLID, as stored; Settings says how see-through, so its + sends -1 (v3.83)
  setLS(key, String(v)); applyTheme(); A.render(); }
/* the composed background, or null when the bar has been left alone. `hexA` turns the resolved hex
   into rgba so the transparency is part of the colour rather than an opacity on the element — an
   element opacity would fade the buttons sitting on the bar along with it. */
function hexA(hex, a){ const h=String(hex||"").replace("#","");
  if(h.length!==6) return null;
  return `rgba(${parseInt(h.slice(0,2),16)}, ${parseInt(h.slice(2,4),16)}, ${parseInt(h.slice(4,6),16)}, ${(a/100).toFixed(3)})`; }
/* v1.78: `srch` joins on the same terms — one map from tile to its picker and its shade key, so a
   fourth tile later is a line here rather than another branch. */
function barSel(kind){ return kind==="top" ? topBar : kind==="nav" ? navBar : srchBar; }
function barShadeKey(kind){ return kind==="top" ? "topbar" : kind==="nav" ? "navbar" : "srchbar"; }
function barBg(kind){
  const sel = barSel(kind);
  const a = barAlpha(kind);
  const tinted = sel!=="auto" || (shadeOn[barShadeKey(kind)]||0);   // v3.83: Darker/Lighter alone counts too (on Auto it did nothing)
  if(!tinted && a===100) return null;                 // untouched: the glass recipe still paints
  /* v3.83 (the household: "transparency doesn't look it does anything"): on the glass itself, the setting thins the glass. It used to swap it
     for the page's colour at that strength, and the glass is only about 60% solid, so the first steps made the bar MORE solid. */
  if(!tinted) return `color-mix(in srgb, var(--glass-bg) ${a}%, transparent)`;
  const base = autoShade(barShadeKey(kind), pickHex(sel) || paperHex());
  return hexA(base, a);
}
/* v1.76 item 2: the category heading, treated as the one-line tile it already looks like. Its TEXT
   has been settable since v1.57 (`ml_cattext`); what it never had was the surface under that text.
   The heading in Regulars gets its own three, deliberately separate: it heads a different kind of
   thing — what you are not buying — and someone who wants the two to look different has no other way
   to say so. */
let catHdBg;
let catHdBrd;
let regHdTxt;
let regHdBg;
let regHdBrd;
function setCatHdBg(v, quiet){ catHdBg=v; setLS("ml_cathdbg",v); applyTheme(); if(!quiet) A.render(); }
function setCatHdBrd(v, quiet){ catHdBrd=v; setLS("ml_cathdbrd",v); applyTheme(); if(!quiet) A.render(); }
function setRegHdTxt(v, quiet){ regHdTxt=v; setLS("ml_reghdtext",v); applyTheme(); if(!quiet) A.render(); }
function setRegHdBg(v, quiet){ regHdBg=v; setLS("ml_reghdbg",v); applyTheme(); if(!quiet) A.render(); }
function setRegHdBrd(v, quiet){ regHdBrd=v; setLS("ml_reghdbrd",v); applyTheme(); if(!quiet) A.render(); }
function catHdBgHex(){  return pickHex(catHdBg); }
function catHdBrdHex(){ return pickHex(catHdBrd); }
function regHdTxtHex(){ return pickHex(regHdTxt, TEXTCOLS); }
function regHdBgHex(){  return pickHex(regHdBg); }
function regHdBrdHex(){ return pickHex(regHdBrd); }
/* one place that answers "what colour is actually painted", so applyTheme and the swatch previews in
   Settings can never disagree about it. */
/* v1.56 item 1: "page" is not a fixed colour — it is whatever the current theme paints the page,
   so it is read back from the token rather than stored as a hex. That also means it follows a theme
   change for free. */
function paperHex(){ try{ const v=getComputedStyle(document.body).getPropertyValue("--paper").trim(); return v||null; }catch(e){ return null; } }
/* v1.75 item 1: read the THEME's own value for a token, with our inline override lifted first —
   reading it while the override is in place would shade the already-shaded value and drift a little
   further every time applyTheme ran. */
function themeToken(name){
  try{
    const els=[document.documentElement.style, document.body.style];
    const saved=els.map(s=>s.getPropertyValue(name));
    els.forEach(s=>s.removeProperty(name));
    const v=getComputedStyle(document.body).getPropertyValue(name).trim();
    els.forEach((s,i)=>{ if(saved[i]) s.setProperty(name, saved[i]); });
    return v||null;
  }catch(e){ return null; }
}
function autoToken(k, name){
  if(!shadeOn[k]) return null;
  const base=themeToken(name);
  if(!base || base.charAt(0)!=="#") return null;
  const out=shadeBy(base, shadeOn[k]);
  return out===base ? null : out;
}
/* v1.57 item 2: one resolver for every picker: "page" is the theme's own paper colour (read back, so
   it follows a theme change) and a palette key is a hex.
   v1.65 item 2: the palette is a parameter now. The five text/accent pickers each looked their key up
   directly and so could not have understood "page" — which is why only Background and Border offered
   that swatch. One resolver, every picker. */
function pickHex(key, pal){
  if(key==="page") return paperHex();
  /* v1.67 item 2: a stored value may be a literal hex — the custom colour picker writes one. */
  if(typeof key==="string" && key.charAt(0)==="#") return key;
  const c=(pal||ACCENTS)[key]; if(!c) return null;
  return c; }
function tileBgHex(){  return pickHex(tileBg); }
function tileBrdHex(){ return pickHex(tileBrd); }
function tileTxtHex(){ return pickHex(tileTxt, TEXTCOLS); }
function uTileBgHex(){  return pickHex(uTileBg); }
function uTileBrdHex(){ return pickHex(uTileBrd); }
function uTileTxtHex(){ return pickHex(uTileTxt, TEXTCOLS); }
function ePillTxtHex(){ return pickHex(ePillTxt, TEXTCOLS); }
function ePillBgHex(){  return pickHex(ePillBg); }
function ePillBrdHex(){ return pickHex(ePillBrd); }
function lkHex(sh,p){ return pickHex(lkGet(sh,p), (p==="text"||p==="ptext") ? TEXTCOLS : undefined); }   // v2.69
function catTxtHex(){ return pickHex(catTxt, TEXTCOLS); }
/* v1.54 item 1: the geometry settings. One table so the stepper UI, the clamping and the CSS
   variable stay in one place instead of eight near-identical globals. Defaults are exactly the
   values the stylesheet used before this version, so an untouched install looks unchanged. */
const NUMOPT = {
  /* v1.55 item 2: the two gaps alone may go negative (overlapping hairlines) and move a pixel at a
     time — they are the only settings where a single pixel is visible. */
  gapx: { ls:"ml_gapx",    vr:"--tilegapx", def:8,  min:-4, max:28,  step:1, label:"Across" },
  gapy: { ls:"ml_gapy",    vr:"--tilegapy", def:8,  min:-4, max:28,  step:1, label:"Down" },
    /* v1.58 item 2: short enough for the shared caption column. */
  rad:  { ls:"ml_tilerad", vr:"--tilerad",  def:12, min:0,  max:28,  step:2, label:"Corner" },
  padl: { ls:"ml_padl",    vr:"--padl",     def:14, min:0,  max:40,  step:2, label:"Left" },
  padr: { ls:"ml_padr",    vr:"--padr",     def:14, min:0,  max:40,  step:2, label:"Right" },
  padt: { ls:"ml_padt",    vr:"--padt",     def:6,  min:0,  max:40,  step:2, label:"Top" },
  /* the bottom is the odd one out: it has no CSS variable, because syncZoomHeight() owns
     padding-bottom outright (it measures the floating nav, the in-cart bar and the search pill and
     reserves exactly that much). This number is the breathing room ON TOP of that clearance — 24px
     is what the code reserved unconditionally before it was settable — so even 0 still clears the
     chrome and the last row of tiles can never end up underneath it. */
  padb: { ls:"ml_padb",                     def:24, min:0,  max:120, step:4, label:"Bottom" },
  /* v1.76 item 1: the bars' own breathing room. These ADD to the padding each bar already has rather
     than replacing it, so zero is exactly today's chrome and an untouched install does not move —
     replacing it would have meant picking a new baseline for everyone who never asked for one. */
  barT: { ls:"ml_barpadt", vr:"--barpadt", def:0, min:0, max:30, step:2, label:"Height" },
  barB: { ls:"ml_barpadb", vr:"--barpadb", def:0, min:0, max:30, step:2, label:"Height" },
  /* v1.78: where the three overlay tiles sit and how big they are. There is no Height here for the two
     bars because they already have one — a bar's height IS its padding, which is what barT/barB are, so
     each simply appears inside its own tile's grid rather than being restated under a second name.
     Across/Down are transforms, so zero is genuinely "where it is now" and nothing is written until it
     is moved. Width and Roundness carry `off:0`: 0px is a real value for both, and the thing they
     actually need to express is "leave it alone" — auto width, and the shape the stylesheet already
     gives the tile — which no number can say, so zero is spent on it. Anyone who truly wants square
     corners can set 2 and will not be able to tell the difference. topy starts at -40 so the top bar
     can be pulled up under the status bar; navy/srchy end at +40 for the same reason at the bottom. */
  topx:  { ls:"ml_topx",  vr:"--topx",  def:0,  min:-60, max:60,  step:2, label:"Across" },
  topy:  { ls:"ml_topy",  vr:"--topy",  def:0,  min:-40, max:120, step:2, label:"Down" },
  topw:  { ls:"ml_topw",  vr:"--topw",  def:0,  min:0,   max:640, step:10, off:0, label:"Width" },
  topr:  { ls:"ml_topr",  vr:"--topr",  def:0,  min:0,   max:40,  step:2, off:0, label:"Corner" },
  navx:  { ls:"ml_navx",  vr:"--navx",  def:0,  min:-60, max:60,  step:2, label:"Across" },
  navy:  { ls:"ml_navy",  vr:"--navy",  def:0,  min:-120,max:40,  step:2, label:"Down" },
  navw:  { ls:"ml_navw",  vr:"--navw",  def:0,  min:0,   max:640, step:10, off:0, label:"Width" },
  navr:  { ls:"ml_navr",  vr:"--navr",  def:0,  min:0,   max:40,  step:2, off:0, label:"Corner" },
  srchx: { ls:"ml_srchx", vr:"--srchx", def:0,  min:-60, max:60,  step:2, label:"Across" },
  srchy: { ls:"ml_srchy", vr:"--srchy", def:0,  min:-120,max:40,  step:2, label:"Down" },
  srchw: { ls:"ml_srchw", vr:"--srchw", def:0,  min:0,   max:640, step:10, off:0, label:"Width" },
  srchh: { ls:"ml_srchh", vr:"--srchh", def:0,  min:0,   max:40,  step:2, label:"Height" },
  srchr: { ls:"ml_srchr", vr:"--srchr", def:0,  min:0,   max:40,  step:2, off:0, label:"Corner" },
  /* v2.63 item D: the Edit item pills. erad's `off` is its default, so an untouched install writes nothing and
     the stylesheet's 999px (fully round) stands. */
  erad:  { ls:"ml_eprad", vr:"--epillrad", def:20, min:0,  max:28,  step:2, off:20, label:"Corner" },
  /* v2.68: the gap is two numbers, like the tiles' — Across (column-gap, the same key and var as before) and Down
     (row-gap of the chip rows and the space between the editor's rows). Both are a LOOK, so an appearance slot carries them. */
  egap:  { ls:"ml_epgap", vr:"--epillgap", def:6,  min:0,  max:16,  step:1, label:"Across" },
  egapy: { ls:"ml_epgapy", vr:"--epillgapy", def:6, min:0,  max:24,  step:1, label:"Down" },
  /* v3.37 (the household): the category headings' shape — on the list and in Regulars. Corner is the radius itself (13px, the
     stylesheet's); Across, Height and Gap ADD to what the stylesheet gives, so 0 is today's look. */
  chdr:  { ls:"ml_chdrad", vr:"--cathdrad", def:13, min:0,  max:30,  step:1, label:"Corner" },
  chdx:  { ls:"ml_chdpx",  vr:"--cathdpx",  def:0,  min:-4, max:30,  step:1, label:"Across" },
  chdy:  { ls:"ml_chdpy",  vr:"--cathdpy",  def:0,  min:-6, max:20,  step:1, label:"Height" },
  chdg:  { ls:"ml_chdgap", vr:"--cathdgap", def:0,  min:0,  max:30,  step:1, label:"Gap" },
  rhdr:  { ls:"ml_rhdrad", vr:"--reghdrad", def:13, min:0,  max:30,  step:1, label:"Corner" },
  rhdx:  { ls:"ml_rhdpx",  vr:"--reghdpx",  def:0,  min:0,  max:30,  step:1, label:"Across" },
  rhdy:  { ls:"ml_rhdpy",  vr:"--reghdpy",  def:0,  min:0,  max:20,  step:1, label:"Height" },
  rhdg:  { ls:"ml_rhdgap", vr:"--reghdgap", def:0,  min:-10,max:30,  step:1, label:"Gap" }
};



/* v1.55 item 2: two levels of default. NUMOPT[].def is the FACTORY value — what the stylesheet used
   before any of this was settable, and the thing to fall back to when an experiment goes wrong.
   `ml_numdef` is the user's own baseline, saved from whatever is on screen; once it exists, clearing
   a value returns to THAT rather than to the factory. Stored as one blob because it is one decision
   ("this is how I like my spacing"), not seven. */
function numDefs(){ try{ const o=JSON.parse(localStorage.getItem("ml_numdef")||"null"); return (o && typeof o==="object") ? o : null; }catch(e){ return null; } }
function hasNumDefs(){ return !!numDefs(); }
function saveNumDefs(){ const o={}; Object.keys(NUMOPT).forEach(k=>o[k]=numVal(k));
  try{ localStorage.setItem("ml_numdef", JSON.stringify(o)); }catch(e){}
  A.render(); }
function clearNumDefs(){ try{ localStorage.removeItem("ml_numdef"); }catch(e){} }
function numVal(k){ const o=NUMOPT[k]; if(!o) return 0;
  const inRange=v=>(isFinite(v) && v>=o.min && v<=o.max);
  const v=parseInt(localStorage.getItem(o.ls),10);
  if(inRange(v)) return v;
  const d=numDefs(); if(d){ const dv=parseInt(d[k],10); if(inRange(dv)) return dv; }
  return o.def; }
function numShown(k){ const o=NUMOPT[k]; return o && o.inv ? (o.max-numVal(k))+"%" : numVal(k); }   // v3.83: stored as how solid, said as how see-through
function bumpNum(k,d){ const o=NUMOPT[k]; if(!o) return;
  const v=Math.max(o.min, Math.min(o.max, numVal(k)+d*o.step));
  try{ localStorage.setItem(o.ls, String(v)); }catch(e){}
  applyTheme(); A.render(); }
function resetNums(){ Object.keys(NUMOPT).forEach(k=>{ try{ localStorage.removeItem(NUMOPT[k].ls); }catch(e){} });
  applyTheme(); A.render(); }
/* v1.55 item 2: the factory reset drops the user's own baseline too, otherwise "factory" would still
   land on their saved numbers — which is precisely the state they are trying to escape. */
function factoryNums(){ clearNumDefs(); resetNums(); }
const THEMES = {
  light:    { dark:false, tc:"#F6F2E7" },
  dark:     { dark:true,  tc:"#141C18" }
};
/* v4.12: a palette over the theme (app.css, [data-pal]): the styles Claude light and Claude dark. Kept in ml_pal, which is a look: a style carries it, and putting on a style
   without one takes it off. tc: the page's own colour, for the phone's status bar; br and dot: Settings' two pictures of it */
const PALS = { claude:{ light:{ tc:"#F6F6F6", br:"#E5E5E5", dot:"#2C66C4" }, dark:{ tc:"#191919", br:"#373737", dot:"#3A73CF" } } };
let pal = "";
function themeSwatch(k){ return pal ? PALS[pal][k] : null; }
let theme;

   // v1.28 removed themes migrate
/* v2.63 item A: Ink and Noir are gone from Settings — Ink becomes Light, Noir becomes Dark. Every
   stored look (slots, member looks) is applied through storage + reload, so it lands here too. */
function normTheme(v){ return v==="ink" ? "light" : v==="noir" ? "dark" : v; }




function applyTheme(){ A._cardHexMemo=null; const t = THEMES[theme] || THEMES.light;
  document.documentElement.setAttribute("data-theme", theme); document.body.setAttribute("data-theme", theme);
  [document.documentElement, document.body].forEach(e=>{ if(pal) e.setAttribute("data-pal", pal); else e.removeAttribute("data-pal"); });
  document.body.classList.toggle("dark", t.dark); document.documentElement.classList.toggle("dark", t.dark);
  const tc=document.getElementById("themeColor"); if(tc) tc.content = pal ? PALS[pal][theme].tc : t.tc;
  document.body.classList.toggle("haswall", !!(typeof wall!=="undefined" && wall));
  /* v1.71: a flat custom colour skips the paper wash — see body.flatwall::after. */
  document.body.classList.toggle("flatwall", isCustomWall(typeof wall!=="undefined" ? wall : ""));
  const _wp = (typeof wallPos!=="undefined" && wallPos==="top") ? "top" : "bottom";
  /* v1.42 items 5/7/8 — user colour overrides, written as inline custom properties on <html> so they
     beat the theme's own token block. "auto" removes the override and falls back to the theme.
     Every accent in the palette is dark enough for white text, so --on-accent is forced white
     whenever one is active — otherwise Noir's black-on-accent rule would make it unreadable. */
  /* Write to <html> AND <body>: every theme block targets `html[data-theme=…], body[data-theme=…]`,
     so a body-level declaration re-defines the token for everything inside <body>. An inline
     override on <html> alone loses to it — the accent silently did nothing on dark/ink/noir. */
  const els=[document.documentElement.style, document.body.style];
  const ac=accentHex() || autoToken("accent","--accent");
  const tx=textColHex() || autoToken("text","--text"), mixPct=ac && amtMix(ac, themeToken("--ink"), themeToken("--paper"))+"%";
  els.forEach(rs=>{
    if(ac){ rs.setProperty("--accent", ac); rs.setProperty("--accent-tx", ac); rs.setProperty("--on-accent", onAccent(ac)); rs.setProperty("--amtmix", mixPct); }
    else  { rs.removeProperty("--accent"); rs.removeProperty("--accent-tx"); rs.removeProperty("--on-accent"); rs.removeProperty("--amtmix"); }
    rs.removeProperty("--text");
    if(tx) rs.setProperty("--text", tx);
    /* v1.54 item 1: geometry is always written (a number always has a value); the two surface
       colours are written only when the user picked one, so "auto" falls back to the theme token
       through the var() fallback in the stylesheet. */
    /* v1.78: a number whose value equals its `off` is not written at all, so the stylesheet's own
       value stands. Width and roundness need this — 0px is a real value for both, and "auto" cannot be
       expressed as a number, so the escape has to be a value the var simply never takes. */
    Object.keys(NUMOPT).forEach(k=>{ const o=NUMOPT[k]; if(!o.vr) return;
      if(o.off!==undefined && numVal(k)===o.off) rs.removeProperty(o.vr);
      /* v3.83 (the household: "a thin line below the bottom bar"): Down stops at 40, and the bar floats 10px + the phone's own foot (34px on
         an iPhone) above the edge, so its lowest place left 4px of page showing. Its lowest place is now the edge itself, whatever the
         phone, with the bar's own 1px outline just past it. */
      else if(k==="navy" && numVal(k)===o.max) rs.setProperty(o.vr, "calc(11px + env(safe-area-inset-bottom, 0px))");
      else rs.setProperty(o.vr, numVal(k)+(o.unit!==undefined ? o.unit : "px")); });   // v2.70: unit "" for a plain number
    /* v1.57 item 2: six tile tokens plus the category one. Each is written only when its picker has a
       colour, so "auto" falls through to the CSS fallback and the theme keeps deciding. */
    const T={ "--tilebg":tileBgHex(), "--tilebrd":tileBrdHex(), "--tiletext":tileTxtHex(),
              "--utilebg":uTileBgHex(), "--utilebrd":uTileBrdHex(), "--utiletext":uTileTxtHex(),
              "--epillbg":ePillBgHex(), "--epillbrd":ePillBrdHex(), "--epilltext":ePillTxtHex(),   // v2.63 item D
              "--cattext":catTxtHex(),
              /* v1.76 item 2: the heading's own surface, and the Regulars heading's separate three. */
              "--cathdbg":catHdBgHex(), "--cathdbrd":catHdBrdHex(),
              "--reghdtext":regHdTxtHex(), "--reghdbg":regHdBgHex(), "--reghdbrd":regHdBrdHex() };
    Object.keys(T).forEach(k=>{ if(T[k]) rs.setProperty(k, T[k]); else rs.removeProperty(k); });
    /* A chosen tile background can be black or white, so the tile text has to follow it unless the
       user has picked one. Same for the unselected state. */
    if(T["--tilebg"] && !T["--tiletext"]) rs.setProperty("--tiletext", onAccent(T["--tilebg"]));
    if(T["--utilebg"] && !T["--utiletext"]) rs.setProperty("--utiletext", onAccent(T["--utilebg"]));
    if(T["--epillbg"] && !T["--epilltext"]) rs.setProperty("--epilltext", onAccent(T["--epillbg"]));   // v2.63 item D
    /* v2.69: every sheet's look, --lk-<sheet>-<prop>; written only when chosen. A chosen background with no chosen text
       gets the text that reads on it — for the sheet and for its pills. (Shape: the NUMOPT loop above.) */
    /* v3.49: one colour setting for every sheet — Edit item's (the household); the other sheets' old choices stay stored, unused */
    SHEET_LOOKS.forEach(sh=>{ const L={}; SHEET_PROPS.forEach(p=>L[p]=lkHex("edit",p));
      if(L.pbg && !L.ptext) L.ptext=onAccent(L.pbg);
      if(L.bg && !L.text) L.text=onAccent(L.bg);
      SHEET_PROPS.forEach(p=>{ const v="--lk-"+sh+"-"+p; if(L[p]) rs.setProperty(v, L[p]); else rs.removeProperty(v); });
      /* the edit sheet's shape is erad/egap/egapy (--epill*); it is mirrored as --lk-edit-* so the Edit item panel
         inside the add sheet (.addedit, data-look="edit") can take it back from the add sheet's own tokens */
      if(sh==="edit") Object.keys(LK_NUMALIAS).forEach(g=>{ const k=LK_NUMALIAS[g], o=NUMOPT[k], v="--lk-edit-"+g;
        if(o.off!==undefined && numVal(k)===o.off) rs.removeProperty(v); else rs.setProperty(v, numVal(k)+"px"); }); });
    /* v2.70: the attribute that switches a sheet's Transparency on — only when it is not 100 */
    /* v3.49: the Transparency is shared too — every sheet takes Edit item's */
    SHEET_LOOKS.forEach(sh=>{ const k="lk_edit_alpha"; document.documentElement.toggleAttribute("data-lka-"+sh, numVal(k)!==NUMOPT[k].off); });
    { const ea = rs.getPropertyValue("--lk-edit-alpha"); SHEET_LOOKS.forEach(sh=>{ if(sh==="edit") return; if(ea) rs.setProperty("--lk-"+sh+"-alpha", ea); else rs.removeProperty("--lk-"+sh+"-alpha"); }); }
    /* v2.74: each sheet's layout (v3.74: Rows and Choices always, since Variable is what they are untouched) */
    SHEET_LOOKS.forEach(sh=>LK_LAYOUT.forEach(k=>{ const v=lkLay(sh,k), a="data-lk-"+sh+"-"+k;
      if(v) document.documentElement.setAttribute(a, v); else document.documentElement.removeAttribute(a); }));
    /* v2.83: the gap around an open list is set — the rule that uses --lk-<sheet>-l2gap applies only then */
    ["edit","smart"].forEach(sh=>{ const k="lk_"+sh+"_l2gap"; document.documentElement.toggleAttribute("data-lk-"+sh+"-l2gap", numVal(k)!==NUMOPT[k].off); });
    /* v1.76 item 2: the same rule for the two headings — a chosen heading background must not leave
       its label unreadable, but a chosen label colour always wins, so this only fills in the gap. */
    if(T["--cathdbg"] && !T["--cattext"]) rs.setProperty("--cattext", onAccent(T["--cathdbg"]));
    if(T["--reghdbg"] && !T["--reghdtext"]) rs.setProperty("--reghdtext", onAccent(T["--reghdbg"]));
    /* v1.76 item 2: the WIDTH is published, not just the colour — a 1.5px transparent border would
       still take 3px of height on a heading that has never had one, which is exactly the kind of
       silent shift an untouched install must not get. Same for the padding. */
    rs.setProperty("--reghdbw", T["--reghdbrd"] ? "1.5px" : "0px");
    { const boxed = !!(T["--reghdbg"] || T["--reghdbrd"]);   /* v3.37: the box's own inset, which the Shape numbers add to */
      rs.setProperty("--reghdpy0", boxed ? "7px" : "0px"); rs.setProperty("--reghdpx0", boxed ? "11px" : "0px"); }
    /* v1.76 item 1: written only when the bar has been touched, so an untouched install falls through
       to the glass recipe exactly as before. A chosen bar also publishes the text colour that reads
       on it — a dark bar on a light theme would otherwise keep the theme's dark labels and go blank
       (the same lesson as the tile fill in v1.65). Below 60% the bar is mostly page, so the page's own
       text is still the right answer and nothing is published. */
    /* v1.78: the search bar is written on exactly the same terms as the two bars above it. */
    /* v1.78: a tile wider than the box it is anchored in cannot be centred by `margin:auto` — the
       browser gives up on the over-constrained equation and pins it to the left edge. So when a width
       IS set the tile stops being anchored to both edges and is hung from the centre instead, which is
       the only way it can run past both sides evenly. Unset, neither var exists and the stylesheet's
       own left/right stand. */
    [["topw","--topleft","--topright"],["navw","--navleft","--navright"],["srchw","--srchleft","--srchright"]]
      .forEach(([k,lv,rv])=>{
        /* v1.88: when the search bar is aligned to an edge, the alignment owns --srchleft/--srchright —
           centre-anchoring a width on top of that would fight it. */
        if(k==="srchw" && (srchAlign()==="left" || srchAlign()==="right")) return;
        const w=numVal(k);
        if(w>0){ rs.setProperty(lv, "calc(50% - "+(w/2)+"px)"); rs.setProperty(rv, "auto"); }
        else { rs.removeProperty(lv); rs.removeProperty(rv); } });
    /* v1.88: an edge means the edge — the wrap's 14px inset goes with the alignment, or "flush left"
       would still be 14px short of it. Centre leaves every one of these unset, so an install that has
       not touched this is unchanged to the pixel. */
    const _sa = srchAlign();
    if(_sa==="left"){ rs.setProperty("--srchleft","0px"); rs.setProperty("--srchright","auto"); rs.setProperty("--srchpad","0px"); }
    else if(_sa==="right"){ rs.setProperty("--srchleft","auto"); rs.setProperty("--srchright","0px"); rs.setProperty("--srchpad","0px"); }
    else { rs.removeProperty("--srchpad"); }
    const TB=barBg("top"), NB=barBg("nav"), SB=barBg("srch");
    if(TB){ rs.setProperty("--topbar-bg", TB); } else { rs.removeProperty("--topbar-bg"); }
    if(NB){ rs.setProperty("--navbar-bg", NB); } else { rs.removeProperty("--navbar-bg"); }
    if(SB){ rs.setProperty("--srchbar-bg", SB); } else { rs.removeProperty("--srchbar-bg"); }
    /* v3.83: the frosting goes with the last half of the transparency, or a bar with no colour left would still be a blur */
    [["top","--topfrost"],["nav","--navfrost"],["srch","--srchfrost"]].forEach(([k,v])=>{ const a=barAlpha(k); if(a<50) rs.setProperty(v, String(a/50)); else rs.removeProperty(v); });
    const tint = k => barSel(k)!=="auto" || (shadeOn[barShadeKey(k)]||0);   // v3.83: glass keeps the theme's own text
    const tOn = (TB && tint("top") && barAlpha("top")>=60) ? onAccent(autoShade("topbar", pickHex(topBar)||paperHex())) : null;
    const nOn = (NB && tint("nav") && barAlpha("nav")>=60) ? onAccent(autoShade("navbar", pickHex(navBar)||paperHex())) : null;
    const sOn = (SB && tint("srch") && barAlpha("srch")>=60) ? onAccent(autoShade("srchbar", pickHex(srchBar)||paperHex())) : null;
    if(tOn){ rs.setProperty("--topbar-text", tOn); } else { rs.removeProperty("--topbar-text"); }
    if(nOn){ rs.setProperty("--navbar-text", nOn); } else { rs.removeProperty("--navbar-text"); }
    if(sOn){ rs.setProperty("--srchbar-text", sOn); } else { rs.removeProperty("--srchbar-text"); }
    /* v2.13: the bar tiles. The text on them follows the colour, as the bars' own text does. */
    [["toptile",topTile,"--toptile"],["navsel",navSel,"--navsel"]].forEach(([k,sel,v])=>{
      if(sel==="auto" && !(shadeOn[k]||0)){ rs.removeProperty(v+"-bg"); rs.removeProperty(v+"-text"); return; }
      const hex=autoShade(k, pickHex(sel) || themeToken("--chip") || "#EDE7D6");
      rs.setProperty(v+"-bg", hex); const on=onAccent(hex); if(on) rs.setProperty(v+"-text", on); else rs.removeProperty(v+"-text"); });
  });
  /* v1.54 item 1: the qty and weight are painted from the CATEGORY colour by an inline style, which
     no stylesheet rule can outrank without !important — and a category red on a chosen blue tile is
     barely readable. Publish the fact that a background was picked on <html> (the same trick
     applyFill uses for the same reason) so one late rule can hand the meta the tile's own text
     colour. Nothing changes while Tile background is Auto. */
  try{ if(tileBgHex()) document.documentElement.setAttribute("data-tilebg","1");
       else document.documentElement.removeAttribute("data-tilebg"); }catch(e){}
  /* v1.52: a tinted wallpaper is a gradient, not a file — and it has no top/bottom variant. */
  /* v1.54 item 1: two layers now, so the `background:` shorthand can no longer carry the position
     and size — a multi-layer shorthand would apply them to the last layer only and leave the photo
     tiling at its natural size. The ::before rule uses longhands instead. */
  document.body.style.setProperty("--wall", wallLayers((typeof wall!=="undefined" && wall) || "", _wp));
  document.body.style.setProperty("--wall-blend",
    /* v1.56 item 1: `luminosity` alone applies to the background-COLOUR too, so the gradient was
       blending with .wallbtn's grey chip and every colour wallpaper came out the same beige. Only
       the photo layer should blend; the gradient paints normally underneath it. The value is shared
       with the Settings swatches, so it must mean the same thing in both places. */
    (typeof wall!=="undefined" && wall && isTintWall(wall)) ? "luminosity, normal" : "normal");
  if(typeof fill!=="undefined") applyFill();
  applyLineW(); }
function setTheme(v){ v = normTheme(v); if(!THEMES[v]) return; theme = v; localStorage.setItem("ml_theme", theme); applyTheme(); A.render(); }
/* v1.41 item 2: three looks now — full (solid category colour), accent (transparent + coloured left
   bar) and empty (no coloured bar at all). The old "empty" WAS the accent look, so migrate stored
   values across; otherwise everyone silently loses their left bar. */
let fill = (()=>{ const v=localStorage.getItem("ml_fill");
  const migrated = localStorage.getItem("ml_fill_v141")==="1";
  if(v===null){ localStorage.setItem("ml_fill_v141","1"); return "accent"; }
  if(v==="empty" && !migrated){ localStorage.setItem("ml_fill","accent"); localStorage.setItem("ml_fill_v141","1"); return "accent"; }
  localStorage.setItem("ml_fill_v141","1");
  return v; })();
function fillMode(){ return fill; }
/* v1.50 item 3: several rules repaint border-left-color with !important (the Ink/Noir flatteners,
   .pill.done, .shop .pill.done), so an inline "no bar please" style from Empty could never win. The
   mode is published on <html> instead, and one late CSS rule enforces it at equal weight. */
function applyFill(){ try{ document.documentElement.setAttribute("data-fill", fill); }catch(e){} }
function setFill(m){ fill=m; localStorage.setItem("ml_fill", m); applyFill(); A.render(); }
/* v2.82: the width / height arrows are drawn (interface chrome gets drawn marks, CLAUDE.md): iOS showed the ↕ character as a
   blue emoji box. One mark, turned upright for height. A function so it is ready whenever render() first runs. */
function arrowSVG(up){ return `<svg class="arrowmk${up?' up':''}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/></svg>`; }
/* v2.79: Settings › Tiles › Preview — the list in miniature as the tiles across show it. Bars, not real tiles.
   v3.24: there is no height setting now — square tiles at 3 and 4 across, 172:162 at 2 (docs/tile-spec.md). */
/* v2.08: how heavy the drawn lines are — fine, thin, regular (the v2.04 weight) or bold. A LOOK, like the
   icon size, so it is deliberately NOT in APP_EXCLUDE. */
function lineW(){ try{ const v=localStorage.getItem("ml_linew"); return /^(fine|thin|regular|bold)$/.test(v||"") ? v : "regular"; }catch(e){ return "regular"; } }
function applyLineW(){ try{ document.documentElement.setAttribute("data-linew", lineW()); }catch(e){} }
function setLineW(v){ try{ localStorage.setItem("ml_linew", /^(fine|thin|regular|bold)$/.test(v||"") ? v : "regular"); }catch(e){} applyLineW(); A.render(); }
// v1.23 wallpaper — "" (none, default) or wall-1..wall-4, applied as a fixed full-screen backdrop via applyTheme()
let wall;

/* v1.71: a custom colour is painted FLAT and exact — no ramp, no photo band, no wash. Measured, the
   old path turned #000000 into a #525252→#000000→#3d3d3d ramp with a photograph blended over it and
   a third of the paper colour washed on top, so the one thing a colour picker promises — that you get
   the colour you picked — was the one thing it did not do. `--wall` feeds `background-image`, which
   cannot take a bare colour, so a two-stop gradient of the same colour is the flat fill.
   The five shipped tints are photographs and keep their ramp, band and wash: the softening is what
   makes text readable over a picture, and none of it applies to a flat colour you chose deliberately. */
function isCustomWall(v){ return typeof v==="string" && v.charAt(0)==="#"; }
function isTintWall(v){ return !!A.WALL_TINTS[v]; }   // the shipped colour tints, which carry a photo band
function wallBand(v){ return A.TINT_BAND[v] || v; }
function wallLayers(v, pos){
  if(!v) return "none";
  if(isCustomWall(v)) return `linear-gradient(${v}, ${v})`;
  return A.WALL_TINTS[v] ? `url('img/${wallBand(v)}-${pos}.jpg'), ${A.WALL_TINTS[v]}` : `url('img/${v}-${pos}.jpg')`;
}
let wallPos;   // v1.24 food band at "top" or "bottom" of the wallpaper
function setWall(v, quiet){ wall = v; localStorage.setItem("ml_wall", v); applyTheme(); if(!quiet) A.render(); }
function setWallPos(v){ wallPos = v; localStorage.setItem("ml_wallpos", v); applyTheme(); A.render(); }
// ---- Location / at-store detection ----


/* start-up: the initial values that read the phone or the app, and the loose statements, in their original order */
export function boot(app){ A = app;
  /* v1.57 item 2: "Text colour applies to" is retired — Selected/Unselected tile text and Category text
   are their own pickers now. Carry the old scoped choice into whichever picker inherited it, then
   hand the global Text colour back to Auto so it does not repaint everything at once. Runs before the
   `let`s below so this session reads the migrated values rather than waiting for a reload. */
  (function(){ const sc=localStorage.getItem("ml_textscope"); if(!sc || sc==="all") return;
  const tc=localStorage.getItem("ml_textcol");
  if(tc && tc!=="auto" && TEXTCOLS[tc]){
    if(sc==="tile"){ if(!localStorage.getItem("ml_tiletext")) setLS("ml_tiletext", tc);
                     if(!localStorage.getItem("ml_utiletext")) setLS("ml_utiletext", tc); }
    else if(sc==="cat"){ if(!localStorage.getItem("ml_cattext")) setLS("ml_cattext", tc); }
    setLS("ml_textcol","auto");
  }
  try{ localStorage.removeItem("ml_textscope"); }catch(e){} })();
  /* v1.57 item 2: the global "Calm colours" switch is gone; drop any stored value once. */
  try{ localStorage.removeItem("ml_calmcol"); }catch(e){}
  accent = localStorage.getItem("ml_accent")  || "auto";
  textCol = localStorage.getItem("ml_textcol") || "auto";
  SHEET_LOOKS.forEach(sh=>SHEET_PROPS.forEach(p=>{ const id=lkId(sh,p); if(!SHADE_KEYS[id]) SHADE_KEYS[id]="ml_"+id+"shade"; }));
  (function(){ const OLD = { accent:"ml_accentcalm", text:"ml_textcolcalm", cat:"ml_cattextcalm",
    tiletext:"ml_tiletextcalm", tilebg:"ml_tilebgcalm", tilebrd:"ml_tilebrdcalm",
    utiletext:"ml_utiletextcalm", utilebg:"ml_utilebgcalm", utilebrd:"ml_utilebrdcalm" };
  const sel=localStorage.getItem("ml_selcalm"), un=localStorage.getItem("ml_unselcalm");
  const wasCalm=k=> localStorage.getItem(OLD[k])==="1"
    || (sel==="1" && ["tiletext","tilebg","tilebrd"].includes(k) && localStorage.getItem(OLD[k])===null)
    || (un==="1"  && ["utiletext","utilebg","utilebrd"].includes(k) && localStorage.getItem(OLD[k])===null);
  Object.keys(SHADE_KEYS).forEach(k=>{ if(localStorage.getItem(SHADE_KEYS[k])===null && wasCalm(k)) setLS(SHADE_KEYS[k],"2"); });
  try{ Object.keys(OLD).forEach(k=>localStorage.removeItem(OLD[k]));
       localStorage.removeItem("ml_selcalm"); localStorage.removeItem("ml_unselcalm"); }catch(e){}
})();
  Object.keys(SHADE_KEYS).forEach(k=>{
  shadeOn[k]=Math.max(-SHADE_MAX, Math.min(SHADE_MAX, parseInt(localStorage.getItem(SHADE_KEYS[k])||"0",10)||0)); });
  tileBg = localStorage.getItem("ml_tilebg")   || "auto";
  tileBrd = localStorage.getItem("ml_tilebrd")  || "auto";
  tileTxt = localStorage.getItem("ml_tiletext") || "auto";
  uTileBg = localStorage.getItem("ml_utilebg")   || "auto";
  uTileBrd = localStorage.getItem("ml_utilebrd")  || "auto";
  uTileTxt = localStorage.getItem("ml_utiletext") || "auto";
  ePillTxt = localStorage.getItem("ml_epilltext") || "auto";
  ePillBg = localStorage.getItem("ml_epillbg")   || "auto";
  ePillBrd = localStorage.getItem("ml_epillbrd")  || "auto";
  /* v3.50: the Layout buttons stop at 5 (the household: "remove 6 so layout is on one row") — a 6 chosen before becomes 5, so a button is lit */
  SHEET_LOOKS.forEach(sh=>["rows","chcols"].forEach(k=>{ try{ if(localStorage.getItem("ml_lk_"+sh+"_"+k)==="6") localStorage.setItem("ml_lk_"+sh+"_"+k, "5"); }catch(e){} }));
  catTxt = localStorage.getItem("ml_cattext")   || "auto";
  SHEET_LOOKS.forEach(sh=>SHEET_PROPS.forEach(p=>{ if(!(sh==="edit" && LK_ALIAS[p])) lkVals[lkId(sh,p)] = localStorage.getItem("ml_"+lkId(sh,p)) || "auto"; }));
  topBar = localStorage.getItem("ml_topbar") || "auto";
  navBar = localStorage.getItem("ml_navbar") || "auto";
  srchBar = localStorage.getItem("ml_srchbar") || "auto";
  topTile = localStorage.getItem("ml_toptile") || "auto";
  navSel = localStorage.getItem("ml_navsel")  || "auto";
  _srchAlign0 = (typeof localStorage!=="undefined") ? localStorage.getItem("ml_addpos") : null;
  srchAlignV = SRCH_ALIGN[_srchAlign0] ? _srchAlign0 : "bar";
  catHdBg = localStorage.getItem("ml_cathdbg")  || "auto";
  catHdBrd = localStorage.getItem("ml_cathdbrd") || "auto";
  regHdTxt = localStorage.getItem("ml_reghdtext")|| "auto";
  regHdBg = localStorage.getItem("ml_reghdbg")  || "auto";
  regHdBrd = localStorage.getItem("ml_reghdbrd") || "auto";
  /* v2.69: each other sheet's pill shape. Every one has `off` at its default, so an untouched install writes nothing and the
   stylesheet's own radius and gaps stand. (The edit sheet's are erad/egap/egapy above.) */
  SHEET_LOOKS.filter(sh=>sh!=="edit").forEach(sh=>{
  NUMOPT["lk_"+sh+"_rad"]  = { ls:"ml_lk_"+sh+"_rad",  vr:"--lk-"+sh+"-rad",  def:20, min:0, max:28, step:2, off:20, label:"Corner" };
  NUMOPT["lk_"+sh+"_gapx"] = { ls:"ml_lk_"+sh+"_gapx", vr:"--lk-"+sh+"-gapx", def:6,  min:0, max:16, step:1, off:6,  label:"Across" };
  NUMOPT["lk_"+sh+"_gapy"] = { ls:"ml_lk_"+sh+"_gapy", vr:"--lk-"+sh+"-gapy", def:6,  min:0, max:24, step:1, off:6,  label:"Down" }; });
  /* v2.70: every sheet's Transparency — how opaque its background is, 0–100 %. A plain number (unit ""), off at 100, so an
   untouched sheet writes nothing; applyTheme() also marks <html data-lka-<sheet>> so the colour-mix applies only when set. */
  SHEET_LOOKS.forEach(sh=>{
  NUMOPT["lk_"+sh+"_alpha"] = { ls:"ml_lk_"+sh+"_alpha", vr:"--lk-"+sh+"-alpha", def:100, min:0, max:100, step:5, off:100, unit:"", inv:true, label:"Transparency" }; });
  /* v2.74: the gap between an editor's rows, Across and Down — only for the sheets with rows (edit, smart); off at the default */
  ["edit","smart"].forEach(sh=>{
  NUMOPT["lk_"+sh+"_rgapx"] = { ls:"ml_lk_"+sh+"_rgapx", vr:"--lk-"+sh+"-rgapx", def:8,  min:0, max:32, step:2, off:8,  label:"Across" };
  NUMOPT["lk_"+sh+"_rgapy"] = { ls:"ml_lk_"+sh+"_rgapy", vr:"--lk-"+sh+"-rgapy", def:10, min:0, max:32, step:2, off:10, label:"Down" };
  /* v2.83: the gap above and below an open row's list of choices — off (unset) at 0, so an untouched install writes nothing */
  NUMOPT["lk_"+sh+"_l2gap"] = { ls:"ml_lk_"+sh+"_l2gap", vr:"--lk-"+sh+"-l2gap", def:0, min:0, max:40, step:2, off:0, label:"Around choices" }; });
  theme = localStorage.getItem("ml_theme") || ((typeof window!=="undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark");
  /* v1.42 item 6: the theme list is now just light / ink / noir / dark. Calm was a light theme whose
   whole point was pastel category colours — that is exactly what the new "Calm colours" option does,
   so a Calm user becomes light + calm colours and keeps their look. Mono was a dark theme. */
  if(theme==="calm"){ theme="light"; localStorage.setItem("ml_theme","light"); }
else if(theme==="mono"){ theme="dark"; localStorage.setItem("ml_theme","dark"); }
  if(theme==="market") theme="light"; else if(theme==="midnight") theme="dark";
  if(theme==="ink" || theme==="noir"){ theme=normTheme(theme); try{ localStorage.setItem("ml_theme", theme); }catch(e){} }
  /* v1.52: the five tinted themes from v1.51 became WALLPAPERS instead — same colours, but as a
   backdrop under the Light palette rather than a whole token set. Anyone already on one keeps their
   colour: the theme falls back to Light and the matching wallpaper is switched on for them. */
  if(["red","blue","yellow","pink","grey"].includes(theme)){
  try{ if(!localStorage.getItem("ml_wall")) localStorage.setItem("ml_wall", "wall-"+theme); }catch(e){}
  theme="light"; try{ localStorage.setItem("ml_theme","light"); }catch(e){}
}
  if(!THEMES[theme]) theme = "light";
  { const v = localStorage.getItem("ml_pal")||""; pal = Object.prototype.hasOwnProperty.call(PALS, v) ? v : ""; }
  try{ localStorage.setItem("ml_theme", theme); }catch(e){}
  wall = localStorage.getItem("ml_wall") || "";
  /* v1.67 item 2: the red wallpaper is retired. Custom colours exist now, so rather than dropping
   anyone who was using it onto None, it becomes the same colour as a custom value — its own middle
   gradient stop, which is the colour the wallpaper actually read as. */
  if(wall==="wall-red"){ wall="#EFA994"; try{ localStorage.setItem("ml_wall", wall); }catch(e){} }
  wallPos = localStorage.getItem("ml_wallpos") || "bottom";
}
export function set_lookSheet(v){ lookSheet = v; }
export {ACCENTS, LK_ALIAS, LK_LAYOUT, NUMOPT, SHADE_MAX, SHEET_LOOKS, SHEET_PROPS, SRCH_ALIGN, TEXTCOLS, TILE_ACTS, TILE_NUM, accent, accentHex, addUserTile, applyTheme, arrowSVG, autoShade, barAlpha, bumpBarAlpha, bumpNum, bumpTile, bumpTileAlpha, bumpTileShade, catHdBg, catHdBrd, catTxt, deleteTile, factoryNums, fillMode, hasNumDefs, lineW, lkAttr, lkGet, lkId, lkLay, lkNumKey, lookSheet, navBar, navSel, numShown, numVal, onAccent, patchTile, pickHex, regHdBg, regHdBrd, regHdTxt, resetNums, saveNumDefs, setAccent, setCatHdBg, setCatHdBrd, setCatTxt, setEPillBg, setEPillBrd, setEPillTxt, setFill, setLS, setLineW, setLk, setLkLay, setNavBar, setNavSel, setRegHdBg, setRegHdBrd, setRegHdTxt, setShade, setSrchAlign, setSrchBar, setTextCol, setTheme, setTileBg, setTileBrd, setTileTxt, setTopBar, setTopTile, setUTileBg, setUTileBrd, setUTileTxt, setWall, setWallPos, shadeHex, shadeOn, srchAlign, srchBar, textCol, theme, themeSwatch, tileBg, tileBgHex, tileBrd, tileBrdHex, tileTxt, tileTxtHex, topBar, topTile, uTileBg, uTileBgHex, uTileBrd, uTileBrdHex, uTileTxt, uTileTxtHex, userTiles, userTilesHTML, wall, wallPos, wireUserTiles, writeTiles };
