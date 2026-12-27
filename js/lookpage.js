/* Market List — the Advanced look page (v3.26): its sections' markup and its handlers. Moved from js/app.js (its lines 7957–8258) by .claude/tools/lookmove.js, statement for
   statement, in the same order. What it needs from the app comes through A — one object (LOOKPAGE_APP) the app hands to
   boot(A) at the very point of start-up where this code used to run. Its getters reach the app's own bindings (A.render,
   A.state, A.t…), so values are read when used. Names the app assigns have a setter here (set_<name>), because an
   imported binding cannot be assigned. */
import { LK_ALIAS, LK_LAYOUT, SHEET_LOOKS, SHEET_PROPS, SRCH_ALIGN, TEXTCOLS, TILE_ACTS, TILE_NUM, accent, addUserTile, applyTheme, arrowSVG, barAlpha, bumpBarAlpha, bumpNum, bumpTile, bumpTileAlpha, bumpTileShade, catHdBg, catHdBrd, catTxt, deleteTile, factoryNums, fillMode, hasNumDefs, lineW, lkAttr, lkGet, lkId, lkLay, lkNumKey, lookSheet, navBar, navSel, patchTile, regHdBg, regHdBrd, regHdTxt, resetNums, saveNumDefs, setAccent, setCatHdBg, setCatHdBrd, setCatTxt, setEPillBg, setEPillBrd, setEPillTxt, setFill, setLineW, setLk, setLkLay, setNavBar, setNavSel, setRegHdBg, setRegHdBrd, setRegHdTxt, setShade, setSrchAlign, setSrchBar, setTextCol, setTileBg, setTileBrd, setTileTxt, setTopBar, setTopTile, setUTileBg, setUTileBrd, setUTileTxt, set_lookSheet, srchAlign, srchBar, textCol, tileBg, tileBrd, tileTxt, topBar, topTile, uTileBg, uTileBrd, uTileTxt, userTiles, writeTiles } from "./look.js?v=3.95";   /* the look's own names, straight from it */
let A = null;   // the app's side: set by boot() before anything here runs
/* v3.26: the Advanced look page's sections (Layout & motion … Sheets), cut from optionsBody byte for byte — step 1 of
   moving the page out of app.js. L carries optionsBody's helpers it uses. */
function lookPageHTML(L){ const { row, rowNL, numCell, colRow, tileColRow, subhead, sectHR } = L;
  return `    ${sectHR("Layout & motion")}
    ${/* v1.79 item 3: Page margins moved out of Tiles and in with the other settings that resize
          everything at once — it measures the whole page, not a tile.
          v2.00: no longer beside Text size; the appearance machinery moved one section down, under
          the folded "Layout & motion", and Page margins moved with it. */""}
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Page margins")}</span><div class="optwide">
      <div class="numgrid">${numCell("padl")}${numCell("padr")}${numCell("padt")}${numCell("padb")}</div>
      <div class="numbtns"><button id="optNumSave" class="colbtn2">${A.t("Set as my default")}</button>${
        hasNumDefs()?`<button id="optNumReset" class="colbtn2">${A.t("Reset to mine")}</button>`:""
      }<button id="optNumFactory" class="colbtn2">${A.t("Factory default")}</button></div></div></div>
    <div class="opthint">${A.t("The space around every page — Plan, Shop and Settings.")}</div>
    <div class="optrow"><span class="optlabel">${A.t("Page layout")}</span><div class="numbtns"><button id="optEditShop" class="colbtn2">${A.t("Edit Shop")}</button><button id="optEditPlan" class="colbtn2">${A.t("Edit Plan")}</button><button id="optPageReset" class="colbtn2">${A.t("Reset all")}</button></div></div>
    <div class="opthint">${A.t("Move, hide and resize the parts of the Shop and Plan pages. Also in each page's ⋯ menu.")}</div>
    ${/* v1.75 item 3: the two page-change controls sit with Text size and the wallpaper — the settings
          that change how the whole app looks and moves rather than one part of it. */""}
    ${/* v3.49: one row — the direction is automatic */""}
    <div class="optrow optrow-wide optnl"><span class="optlabel">${A.t("Page change")}</span><div class="optwide">
      <div class="seg segfull seg5">${["instant","fast","normal","slow","slower"].map(k=>
        `<button data-opt-transspd="${k}" class="${A.transSpd===k?'on':''}">${A.t(k.charAt(0).toUpperCase()+k.slice(1))}</button>`).join("")}</div></div></div>

    ${sectHR("Colour")}
    ${/* v1.57 item 2: "Colour accent" renamed. It has not been only an accent for several versions —
          it drives the nav highlight, the user chips and the selected states. */""}
    ${colRow(A.t("Colour details"), "opt-accent", accent, "accent", {page:true})}
    ${colRow(A.t("Text"), "opt-textcol", textCol, "text", {pal:TEXTCOLS, page:true})}

    ${sectHR("Bars and overlays")}
    ${/* v1.76 items 1 & 3: these two are the app's frame — they belong together and not inside Colour,
          because each is a colour AND a transparency AND a height, which is a different kind of
          decision from "what colour is this one thing".
          v1.78: three tiles now, each read as ONE thing under its own subhead — colour, then where it
          sits and how big it is, then how much of the page shows through it. The old combined
          "Bar transparency" and "Bar height" rows made you hold two tiles in your head at once to
          change one; the height numbers are the same barT/barB, just moved into the grid they belong
          to. Dragging these tiles on the page, and adding tiles of your own, are the next two
          versions — this one is only the numbers. */""}
    ${subhead("Top bar")}
    ${colRow(A.t("Background"), "opt-topbar", topBar, "topbar", {page:true})}
    ${colRow(A.t("Buttons at the top"), "opt-toptile", topTile, "toptile", {page:true})}
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Size and place")}</span><div class="optwide">
      <div class="numgrid">${numCell("topx")}${numCell("topy")}${numCell("topw")}${numCell("barT")}${numCell("topr")}</div></div></div>
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Transparency")}</span><div class="optwide">
      <div class="numgrid">
        <div class="numcell"><span>${A.t("Top")}</span><div class="seg"><button data-opt-bara="top|1" aria-label="${A.t("Less")}">−</button><span class="numval">${100-barAlpha("top")}%</span><button data-opt-bara="top|-1" aria-label="${A.t("More")}">+</button></div></div>
      </div></div></div>
    ${subhead("Bottom bar")}
    ${colRow(A.t("Background"), "opt-navbar", navBar, "navbar", {page:true})}
    ${colRow(A.t("Selected tab"), "opt-navsel", navSel, "navsel", {page:true})}
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Size and place")}</span><div class="optwide">
      <div class="numgrid">${numCell("navx")}${numCell("navy")}${numCell("navw")}${numCell("barB")}${numCell("navr")}</div></div></div>
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Transparency")}</span><div class="optwide">
      <div class="numgrid">
        <div class="numcell"><span>${A.t("Bottom")}</span><div class="seg"><button data-opt-bara="nav|1" aria-label="${A.t("Less")}">−</button><span class="numval">${100-barAlpha("nav")}%</span><button data-opt-bara="nav|-1" aria-label="${A.t("More")}">+</button></div></div>
      </div></div></div>
    ${/* v1.80: tiles of your own, under the same subhead-per-tile rule the three built-ins got in
          v1.78 — one tile reads as ONE thing: what it says, what it does, then colour, transparency
          and where it sits. The controls are deliberately the same shape as the bars' controls, so
          there is nothing new to learn once you have moved the search bar once. */""}
    ${subhead("My tiles")}
    ${userTiles().map(ut=>`
    <div class="optsub">${ut.label?A.esc(ut.label):A.t("Shortcut")}</div>
    <div class="optrow optnl" style="gap:7px">
      <input data-tile-label="${A.esc(ut.id)}" value="${A.esc(ut.label||"")}" placeholder="${A.t("Label")}" autocomplete="off" style="flex:1;min-width:0;padding:10px 12px;border-radius:12px;border:2px solid var(--ink);outline:none;background:var(--card);color:var(--text);font-size:14px;font-weight:600" />
      <input data-tile-emoji="${A.esc(ut.id)}" value="${A.esc(ut.emoji||"")}" placeholder="🙂" autocomplete="off" style="flex:0 0 62px;width:62px;text-align:center;padding:10px 6px;border-radius:12px;border:2px solid var(--ink);outline:none;background:var(--card);color:var(--text);font-size:16px" />
    </div>
    <div class="optrow optrow-wide optnl"><span class="optlabel">${A.t("Does")}</span><div class="optwide">
      <div class="seg segfull" style="flex-wrap:wrap">${Object.keys(TILE_ACTS).map(k=>
        `<button data-tile-act="${A.esc(ut.id)}|${k}" class="${ut.act===k?'on':''}">${A.t(TILE_ACTS[k])}</button>`).join("")}</div></div></div>
    ${ut.act!=="cat" ? "" : `<div class="optrow optrow-wide optnl"><span class="optlabel">${A.t("Category")}</span><div class="optwide">
      <div style="display:flex;flex-wrap:wrap;gap:6px">${A.catList().map(c=>
        `<button class="catchip" data-tile-cat="${A.esc(ut.id)}|${A.esc(c.id)}" style="${ut.cat===c.id?`background:${c.color};border-color:${c.color};color:#fff`:''}">${A.catIcon(c,15)} ${A.esc(A.catLabel(c))}</button>`).join("")}</div></div></div>`}
    ${tileColRow(ut)}
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Transparency")}</span><div class="optwide">
      <div class="numgrid">
        <div class="numcell"><span>${A.t("Tile")}</span><div class="seg"><button data-tile-alpha="${A.esc(ut.id)}|1" aria-label="${A.t("Less")}">−</button><span class="numval">${100-(ut.alpha===undefined?100:parseInt(ut.alpha,10)||0)}%</span><button data-tile-alpha="${A.esc(ut.id)}|-1" aria-label="${A.t("More")}">+</button></div></div>
      </div></div></div>
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Size and place")}</span><div class="optwide">
      <div class="numgrid">${Object.keys(TILE_NUM).map(k=>
        `<div class="numcell"><span>${A.t(TILE_NUM[k].label)}</span><div class="seg"><button data-tile-num="${A.esc(ut.id)}|${k}|-1" aria-label="${A.t("Less")}">−</button><span class="numval">${parseInt(ut[k],10)||0}</span><button data-tile-num="${A.esc(ut.id)}|${k}|1" aria-label="${A.t("More")}">+</button></div></div>`).join("")}</div></div></div>
    <button class="optaction" data-tile-del="${A.esc(ut.id)}" style="border-color:#C24A33;color:#C24A33">${A.t("Delete this tile")}</button>`).join("")}
    <button class="optaction" id="addUserTile">＋ ${A.t("Add a tile")}</button>

    ${sectHR("The + button")}
    ${rowNL(A.t("Place"), `<div class="addplace">${A.addPlaceHTML("data-opt-srchalign", "data-opt-addside")}</div>`)}
    ${/* beside the bar, the wide button's own rows would do nothing; over the list, the round one's */srchAlign()==="bar" ? `<div class="opthint">${A.t("The round + is on Shop and on Plan. It takes the bar's height and your accent colour. Over the list it is a wide button, on Shop only.")}</div>
    ${rowNL(A.t("Colours"), A.addColsHTML())}
    <div class="opthint">${A.t("For the buttons that open when you press +. A style carries them.")}</div>
    ${rowNL(A.t("Order on Recipes"), A.addOrdHTML("plan"))}
    ${rowNL(A.t("Order on Week"), A.addOrdHTML("week"))}
    ${rowNL(A.t("Order on Shop"), A.addOrdHTML("shop"))}
    <div class="opthint">${A.t("Number 1 is the nearest to the +. Hold the + for the one you used last. Each phone keeps its own order.")}</div>` : `${colRow(A.t("Background"), "opt-srchbar", srchBar, "srchbar", {page:true})}
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Size and place")}</span><div class="optwide">
      <div class="numgrid">${numCell("srchx")}${numCell("srchy")}${numCell("srchw")}${numCell("srchh")}${numCell("srchr")}</div></div></div>
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Transparency")}</span><div class="optwide">
      <div class="numgrid">
        <div class="numcell"><span>${A.t("Search")}</span><div class="seg"><button data-opt-bara="srch|1" aria-label="${A.t("Less")}">−</button><span class="numval">${100-barAlpha("srch")}%</span><button data-opt-bara="srch|-1" aria-label="${A.t("More")}">+</button></div></div>
      </div></div></div>`}
    ${/* v2.63 item D: the Edit item pills — the same three colours as a tile state, and their shape */""}
    ${/* v2.69: one section for every sliding sheet — pick the sheet, then its surface, its pills and their shape */""}
    ${sectHR("Sliders")}${/* v3.50: the household calls the sliding sheets "sliders" */""}
    ${/* v3.49: one colour setting for every sheet (Edit item's); shape and layout stay per sheet, picked below */""}
    ${subhead("Every slider")}
    ${colRow(A.t("Background"), lkAttr("edit","bg"), lkGet("edit","bg"), lkId("edit","bg"), {page:true})}
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Transparency")}</span><div class="optwide">
      <div class="numgrid">${numCell("lk_edit_alpha")}</div></div></div>${/* v2.70: how opaque the sheet is, % */""}
    ${colRow(A.t("Text"), lkAttr("edit","text"), lkGet("edit","text"), lkId("edit","text"), {pal:TEXTCOLS, page:true})}
    ${subhead("Buttons and tiles")}
    ${colRow(A.t("Text"), lkAttr("edit","ptext"), lkGet("edit","ptext"), lkId("edit","ptext"), {pal:TEXTCOLS, page:true})}
    ${colRow(A.t("Background"), lkAttr("edit","pbg"), lkGet("edit","pbg"), lkId("edit","pbg"), {page:true})}
    ${colRow(A.t("Border"), lkAttr("edit","pbrd"), lkGet("edit","pbrd"), lkId("edit","pbrd"), {page:true})}
    ${subhead("Shape and layout")}
    ${rowNL(A.t("Slider"), `<div class="stylechips" role="group" aria-label="${A.t("Slider")}">${[["edit","Edit item"],["smart","Smart add"],["add","Add items"],["card","My card"],["other","Other sliders"]].map(([k,l])=>`<button data-lk-sheet="${k}" class="storechip ${lookSheet===k?'on':''}" aria-pressed="${lookSheet===k}">${A.t(l)}</button>`).join("")}</div>`)}${/* v3.74: chips that wrap; as one bar of five it ran past the edge of the phone */""}
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Roundness")}</span><div class="optwide">
      <div class="numgrid">${numCell(lkNumKey(lookSheet,"rad"))}</div></div></div>
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Gap")}</span><div class="optwide">
      <div class="numgrid">${numCell(lkNumKey(lookSheet,"gapx"))}${numCell(lkNumKey(lookSheet,"gapy"))}</div></div></div>
    ${/* v2.74: the layout — Rows and Choices in two levels, the row names, the gap between rows (Choices only for sheets without rows) */""}
    ${subhead("Layout")}
    ${(()=>{ const hasRows = lookSheet==="edit" || lookSheet==="smart";
      const seg=k=>`<div class="smcols lklay">${["v","1","2","3","4","5"].map(v=>{ const on=lkLay(lookSheet,k)===v; return `<button class="colbtn ${on?'on':''}" aria-pressed="${on}" data-lk-${k}="${lookSheet}|${v}"${v==="v"?` aria-label="${A.t("Variable width")}"`:""}>${v==="v"?arrowSVG():v}</button>`; }).join("")}</div>`;   // v3.74: Variable first; Default and Classic are gone
      const wide=(l,c)=>`<div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${l}</span><div class="optwide">${c}</div></div>`;   // the label above (v3.50: optrow-num puts it there), so the buttons sit on one line
      return `${hasRows ? wide(A.t("Rows"), seg("rows")) : ""}
    ${wide(A.t("Choices"), seg("chcols"))}
    ${hasRows ? rowNL(A.t("Row names"), `<div class="seg"><button data-lk-names="${lookSheet}|" class="${lkLay(lookSheet,"names")!=="0"?'on':''}">${A.t("On")}</button><button data-lk-names="${lookSheet}|0" class="${lkLay(lookSheet,"names")==="0"?'on':''}">${A.t("Off")}</button></div>`) : ""}
    ${hasRows ? `<div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Row gap")}</span><div class="optwide">
      <div class="numgrid">${numCell("lk_"+lookSheet+"_rgapx")}${numCell("lk_"+lookSheet+"_rgapy")}${numCell("lk_"+lookSheet+"_l2gap")}</div></div></div>` : ""}`; })()}`; }
/* v3.75 (the household): the tiles' and the category headings' colours and shape are the Advanced tile look page, opened from Look (v3.92; from Shopping › Tiles before) */
function tileLookHTML(L){ const { colRow, row, rowNL, numCell, subhead, sectHR } = L;
  return `${/* v2.18 (R12): the tiles' colours and shape are the look page's; what a tile shows stays in everyday Tiles. */""}
    ${sectHR("Tile colours and shape")}
    ${/* v3.23: moved here from everyday Tiles */""}${A.iconStyle()==="drawn" ? row(A.t("Line weight"), `<div class="seg">${[["fine","Fine"],["thin","Thin"],["regular","Regular"],["bold","Bold"]].map(([k,l])=>`<button data-opt-linew="${k}" class="${lineW()===k?'on':''}">${A.t(l)}</button>`).join("")}</div>`) : ""}
    ${rowNL(A.t("Tile appearance"), `<div class="seg"><button data-opt-fill="full" class="${fillMode()==='full'?'on':''}"><span class="tdswatch" data-sw="full" style="background:var(--accent)"></span>${A.t("Full")}</button><button data-opt-fill="accent" class="${fillMode()==='accent'?'on':''}"><span class="tdswatch" data-sw="accent" style="border:1.5px solid var(--muted2);border-left:4px solid var(--accent)"></span>${A.t("Accent")}</button><button data-opt-fill="empty" class="${fillMode()==='empty'?'on':''}"><span class="tdswatch" data-sw="empty" style="border:1.5px solid var(--muted2)"></span>${A.t("Empty")}</button></div>`)}
    ${/* v1.57 item 2: the two tile states, each with the same three colours in the same order, so the
          two blocks can be read against each other. */""}
    ${subhead("Selected tiles · on the list")}
    ${colRow(A.t("Text"), "opt-tiletext", tileTxt, "tiletext", {pal:TEXTCOLS, page:true})}
    ${colRow(A.t("Background"), "opt-tilebg", tileBg, "tilebg", {page:true})}
    ${colRow(A.t("Border"), "opt-tilebrd", tileBrd, "tilebrd", {page:true})}
    ${subhead("Unselected tiles · in Regulars")}
    ${colRow(A.t("Text"), "opt-utiletext", uTileTxt, "utiletext", {pal:TEXTCOLS, page:true})}
    ${colRow(A.t("Background"), "opt-utilebg", uTileBg, "utilebg", {page:true})}
    ${colRow(A.t("Border"), "opt-utilebrd", uTileBrd, "utilebrd", {page:true})}
    ${/* v2.18: roundness and gap are the tiles' shape, not part of "Unselected tiles" above them — their own subhead */""}
    ${subhead("Shape")}
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Tile roundness")}</span><div class="optwide">
      <div class="numgrid">${numCell("rad")}</div></div></div>
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Tile gap")}</span><div class="optwide">
      <div class="numgrid">${numCell("gapx")}${numCell("gapy")}</div></div></div>

    ${sectHR("Category headings")}
    ${/* v1.76 items 2 & 3: the heading's three colours, twice — the list and Regulars head different
          kinds of thing and someone who wants them to differ has no other way to say so. Category
          text moved out of Colour to sit with the surface it paints on, and Category icons moved up
          from the bottom of Tiles: it is a heading control, not a tile one. */""}
    ${/* v2.18: Category icons and Icon style moved again, into everyday Tiles — this section is colours only now, on the look page. */""}
    ${subhead("On the list")}
    ${colRow(A.t("Text"), "opt-cattext", catTxt, "cat", {pal:TEXTCOLS, page:true})}
    ${colRow(A.t("Background"), "opt-cathdbg", catHdBg, "cathdbg", {page:true})}
    ${colRow(A.t("Border"), "opt-cathdbrd", catHdBrd, "cathdbrd", {page:true})}
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Shape")}</span><div class="optwide">${/* v3.37 */""}
      <div class="numgrid">${numCell("chdr")}${numCell("chdx")}${numCell("chdy")}${numCell("chdg")}</div></div></div>
    ${subhead("In Regulars")}
    ${colRow(A.t("Text"), "opt-reghdtext", regHdTxt, "reghdtext", {pal:TEXTCOLS, page:true})}
    ${colRow(A.t("Background"), "opt-reghdbg", regHdBg, "reghdbg", {page:true})}
    ${colRow(A.t("Border"), "opt-reghdbrd", regHdBrd, "reghdbrd", {page:true})}
    <div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${A.t("Shape")}</span><div class="optwide">${/* v3.37 */""}
      <div class="numgrid">${numCell("rhdr")}${numCell("rhdx")}${numCell("rhdy")}${numCell("rhdg")}</div></div></div>`; }
/* v3.26: the Advanced look page's handlers, moved from wireOptions in their original order */
function wireLookPage(){
  A.app.querySelectorAll("[data-opt-fill]").forEach(b=>b.onclick=()=>{ if(fillMode()!==b.dataset.optFill) setFill(b.dataset.optFill); });
  A.app.querySelectorAll("[data-opt-accent]").forEach(b=>b.onclick=()=>setAccent(b.dataset.optAccent));
  A.app.querySelectorAll("[data-opt-textcol]").forEach(b=>b.onclick=()=>setTextCol(b.dataset.optTextcol));
  A.app.querySelectorAll("[data-opt-tilebg]").forEach(b=>b.onclick=()=>setTileBg(b.dataset.optTilebg));
  A.app.querySelectorAll("[data-opt-tilebrd]").forEach(b=>b.onclick=()=>setTileBrd(b.dataset.optTilebrd));
  A.app.querySelectorAll("[data-opt-tiletext]").forEach(b=>b.onclick=()=>setTileTxt(b.dataset.optTiletext));
  A.app.querySelectorAll("[data-opt-utilebg]").forEach(b=>b.onclick=()=>setUTileBg(b.dataset.optUtilebg));
  A.app.querySelectorAll("[data-opt-utilebrd]").forEach(b=>b.onclick=()=>setUTileBrd(b.dataset.optUtilebrd));
  A.app.querySelectorAll("[data-opt-utiletext]").forEach(b=>b.onclick=()=>setUTileTxt(b.dataset.optUtiletext));
  A.app.querySelectorAll("[data-opt-epilltext]").forEach(b=>b.onclick=()=>setEPillTxt(b.dataset.optEpilltext));   // v2.63 item D
  A.app.querySelectorAll("[data-opt-epillbg]").forEach(b=>b.onclick=()=>setEPillBg(b.dataset.optEpillbg));
  A.app.querySelectorAll("[data-opt-epillbrd]").forEach(b=>b.onclick=()=>setEPillBrd(b.dataset.optEpillbrd));
  /* v2.69: the sheet looks — which sheet the page shows, and every sheet x prop row (the edit pill trio is wired above) */
  /* v2.74: the layout rows — data-lk-<key>="<sheet>|<value>" */
  LK_LAYOUT.forEach(k=>A.app.querySelectorAll("[data-lk-"+k+"]").forEach(b=>b.onclick=()=>{ const [sh,v]=b.getAttribute("data-lk-"+k).split("|"); setLkLay(sh,k,v||""); }));
  A.app.querySelectorAll("[data-lk-sheet]").forEach(b=>b.onclick=()=>{ if(lookSheet!==b.dataset.lkSheet){ set_lookSheet(b.dataset.lkSheet); A.render(); } });
  SHEET_LOOKS.forEach(sh=>SHEET_PROPS.forEach(p=>{ if(sh==="edit" && LK_ALIAS[p]) return; const a="data-"+lkAttr(sh,p);
    A.app.querySelectorAll("["+a+"]").forEach(b=>b.onclick=()=>setLk(sh,p,b.getAttribute(a))); }));
  A.app.querySelectorAll("[data-opt-cattext]").forEach(b=>b.onclick=()=>setCatTxt(b.dataset.optCattext));
  /* v1.76 items 1 & 2: the seven new rows, wired exactly like the nine above them. */
  A.app.querySelectorAll("[data-opt-topbar]").forEach(b=>b.onclick=()=>setTopBar(b.dataset.optTopbar));
  A.app.querySelectorAll("[data-opt-navbar]").forEach(b=>b.onclick=()=>setNavBar(b.dataset.optNavbar));
  A.app.querySelectorAll("[data-opt-srchbar]").forEach(b=>b.onclick=()=>setSrchBar(b.dataset.optSrchbar));
  A.app.querySelectorAll("[data-opt-toptile]").forEach(b=>b.onclick=()=>setTopTile(b.dataset.optToptile));   // v2.13
  A.app.querySelectorAll("[data-opt-navsel]").forEach(b=>b.onclick=()=>setNavSel(b.dataset.optNavsel));
  A.app.querySelectorAll("[data-opt-cathdbg]").forEach(b=>b.onclick=()=>setCatHdBg(b.dataset.optCathdbg));
  A.app.querySelectorAll("[data-opt-cathdbrd]").forEach(b=>b.onclick=()=>setCatHdBrd(b.dataset.optCathdbrd));
  A.app.querySelectorAll("[data-opt-reghdtext]").forEach(b=>b.onclick=()=>setRegHdTxt(b.dataset.optReghdtext));
  A.app.querySelectorAll("[data-opt-reghdbg]").forEach(b=>b.onclick=()=>setRegHdBg(b.dataset.optReghdbg));
  A.app.querySelectorAll("[data-opt-reghdbrd]").forEach(b=>b.onclick=()=>setRegHdBrd(b.dataset.optReghdbrd));
  /* v1.76 item 1: the two transparency steppers — the key and the direction travel in the attribute,
     the same shape [data-opt-shade] uses. */
  A.app.querySelectorAll("[data-opt-bara]").forEach(b=>b.onclick=()=>{
    const [k,d]=b.dataset.optBara.split("|"); bumpBarAlpha(k, parseInt(d,10)); });
  /* v1.67 item 2: one handler for all nine custom pickers — the row's own attribute name says which
     setting it belongs to, so the map is the only thing to keep in step. `input` rather than `change`
     so the page follows the colour while it is being dragged. */
  const CUSTOM_SET = { "opt-accent":setAccent, "opt-textcol":setTextCol, "opt-cattext":setCatTxt,
    "opt-tiletext":setTileTxt, "opt-tilebg":setTileBg, "opt-tilebrd":setTileBrd,
    "opt-utiletext":setUTileTxt, "opt-utilebg":setUTileBg, "opt-utilebrd":setUTileBrd,
    "opt-epilltext":setEPillTxt, "opt-epillbg":setEPillBg, "opt-epillbrd":setEPillBrd,   // v2.63 item D
    /* v1.76 items 1 & 2: sixteen now. Every one of these setters takes `quiet`, so the custom picker
       can follow the drag without rebuilding the page underneath it. */
    "opt-topbar":setTopBar, "opt-navbar":setNavBar,
    /* v1.78: the third overlay tile. */
    "opt-srchbar":setSrchBar,
    "opt-toptile":setTopTile, "opt-navsel":setNavSel,   // v2.13
    "opt-cathdbg":setCatHdBg, "opt-cathdbrd":setCatHdBrd,
    "opt-reghdtext":setRegHdTxt, "opt-reghdbg":setRegHdBg, "opt-reghdbrd":setRegHdBrd };
  SHEET_LOOKS.forEach(sh=>SHEET_PROPS.forEach(p=>{ const a=lkAttr(sh,p); if(!CUSTOM_SET[a]) CUSTOM_SET[a]=(v,q)=>setLk(sh,p,v,q); }));   // v2.69
  A.app.querySelectorAll("[data-opt-custom]").forEach(inp=>{
    const fn=CUSTOM_SET[inp.dataset.optCustom]; if(!fn) return;
    /* v1.70: `change` is NOT "the picker closed" — on iOS it fires for every colour chosen inside the
       still-open overlay, so committing here re-rendered mid-pick and ejected you after one choice.
       Both events are quiet now; the rebuild waits for the picker to actually be finished with. */
    inp.oninput=()=>{ A._colorPicking=true; A.colorPeek(true); fn(inp.value, true); };
    inp.onchange=()=>{ fn(inp.value, true);
      /* …except where `change` really does mean "closed": a desktop dialog returns focus elsewhere
         before firing it, and there is no blur to wait for. */
      if(document.activeElement!==inp) A.endColorPick(); };
    inp.onblur=()=>{ A.endColorPick(); }; });
  /* v1.75 item 1: one selector for all nine step controls on Auto rows — the row's key and the
     direction travel in the attribute, the same shape the Calm switch used. */
  A.app.querySelectorAll("[data-opt-shade]").forEach(b=>b.onclick=()=>{
    const [k,d]=b.dataset.optShade.split("|"); setShade(k, parseInt(d,10)); });
  A.app.querySelectorAll("[data-opt-transspd]").forEach(b=>b.onclick=()=>A.setTransSpd(b.dataset.optTransspd));
  A.app.querySelectorAll("[data-opt-srchalign]").forEach(b=>b.onclick=()=>setSrchAlign(b.dataset.optSrchalign));
  A.app.querySelectorAll("[data-opt-num]").forEach(b=>b.onclick=()=>bumpNum(b.dataset.optNum, +b.dataset.optDelta));
  /* v1.80: the user tiles' controls. Same attribute shape as the bars above — the id, the key and the
     direction travel in the attribute, so a tile added later needs no new handler. */
  A.app.querySelectorAll("[data-tile-num]").forEach(b=>b.onclick=()=>{
    const [id,k,d]=b.dataset.tileNum.split("|"); bumpTile(id, k, parseInt(d,10)); });
  A.app.querySelectorAll("[data-tile-alpha]").forEach(b=>b.onclick=()=>{
    const [id,d]=b.dataset.tileAlpha.split("|"); bumpTileAlpha(id, parseInt(d,10)); });
  A.app.querySelectorAll("[data-tile-shade]").forEach(b=>b.onclick=()=>{
    const [id,d]=b.dataset.tileShade.split("|"); bumpTileShade(id, parseInt(d,10)); });
  A.app.querySelectorAll("[data-tile-col]").forEach(b=>b.onclick=()=>{
    const [id,v]=b.dataset.tileCol.split("|"); patchTile(id,"col",v); });
  A.app.querySelectorAll("[data-tile-act]").forEach(b=>b.onclick=()=>{
    const [id,v]=b.dataset.tileAct.split("|"); patchTile(id,"act",v); });
  A.app.querySelectorAll("[data-tile-cat]").forEach(b=>b.onclick=()=>{
    const [id,v]=b.dataset.tileCat.split("|"); patchTile(id,"cat",v); });
  A.app.querySelectorAll("[data-tile-del]").forEach(b=>b.onclick=()=>deleteTile(b.dataset.tileDel));
  /* v1.80: the two text fields are written on `input` WITHOUT a render — a render rebuilds
     app.innerHTML, which destroys the focused field, and iOS drops the keyboard the instant that
     happens (the v1.45 note; #catInput is handled the same way). The value is persisted on every
     keystroke and the page is rebuilt once, on blur, when the field is finished with. */
  const tileText=(attr,key)=>A.app.querySelectorAll(`[data-tile-${attr}]`).forEach(inp=>{
    const id=inp.dataset[attr==="label"?"tileLabel":"tileEmoji"];
    inp.oninput=()=>{ const a=userTiles(); const t=a.find(x=>x.id===id); if(!t) return;
      t[key]=inp.value; writeTiles(a); };
    inp.onblur=()=>A.render(); });
  tileText("label","label"); tileText("emoji","emoji");
  /* v1.80: the custom picker follows the drag quietly, exactly as the v1.68 pickers do — committing
     on every colour chosen inside a still-open iOS overlay would rebuild the page underneath it. */
  A.app.querySelectorAll("[data-tile-custom]").forEach(inp=>{
    const id=inp.dataset.tileCustom;
    const quietSet=v=>{ const a=userTiles(); const t=a.find(x=>x.id===id); if(!t) return;
      t.col=v; writeTiles(a); applyTheme(); };
    inp.oninput=()=>{ A._colorPicking=true; A.colorPeek(true); quietSet(inp.value); };
    inp.onchange=()=>{ quietSet(inp.value); if(document.activeElement!==inp) A.endColorPick(); };
    inp.onblur=()=>{ A.endColorPick(); }; });
  const aut=A.app.querySelector("#addUserTile"); if(aut) aut.onclick=addUserTile;
  const onr=A.app.querySelector("#optNumReset"); if(onr) onr.onclick=()=>resetNums();
  const ons=A.app.querySelector("#optNumSave"); if(ons) ons.onclick=()=>saveNumDefs();
  const onf=A.app.querySelector("#optNumFactory"); if(onf) onf.onclick=()=>factoryNums();
  A.app.querySelectorAll("[data-opt-linew]").forEach(b=>b.onclick=()=>{ if(lineW()!==b.dataset.optLinew) setLineW(b.dataset.optLinew); });
}


/* start-up: the initial values that read the phone or the app, and the loose statements, in their original order */
export function boot(app){ A = app;
}

export { lookPageHTML, tileLookHTML, wireLookPage };
