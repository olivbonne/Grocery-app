/* Market List — Smart add (v3.28): the sheet that turns a sentence or a recipe into items. Moved from js/app.js (its lines 32–151) by .claude/tools/lookmove.js, statement for
   statement, in the same order. What it needs from the app comes through A — one object (SMART_APP) the app hands to
   boot(A) at the very point of start-up where this code used to run. Its getters reach the app's own bindings (A.render,
   A.state, A.t…), so values are read when used. Names the app assigns have a setter here (set_<name>), because an
   imported binding cannot be assigned. */
let A = null;   // the app's side: set by boot() before anything here runs
/* ==== gathered by .claude/tools/gather.js: 4 functions (moved here unchanged; declarations are hoisted) ==== */
function renderSmart(){ A.renderOnly("smartSheetEl", smartSheet, wireSmartSheet); }
function wireSmartSheet(){
  const sBg=A.app.querySelector("#smartBg"); if(sBg) sBg.onclick=e=>{ if(e.target===sBg){ A.smartOpen=false; A.smartWOpen=null; A.smartCOpen=null; A.smartTitle=""; A.smartFromPhoto=false; A.smartTo=""; A.render(); } };
  const sOk=A.app.querySelector("#smartOk"); if(sOk) sOk.onclick=()=>{ A.smartOpen=false; A.smartError=""; A.render(); };
  const sCancel=A.app.querySelector("#smartCancel"); if(sCancel) sCancel.onclick=()=>{ A.smartOpen=false; A.smartItems=[]; A.smartEdit=null; A.smartWOpen=null; A.smartCOpen=null; A.smartServings=null; A.smartTitle=""; A.smartFromPhoto=false; A.smartTo=""; A.render(); };
  const sConfirm=A.app.querySelector("#smartConfirm"); if(sConfirm) sConfirm.onclick=commitSmartItems;
  /* v3.64 (O's ask): from the Plan, the ingredients can go to another of your lists; this list is the first choice */
  A.app.querySelectorAll("[data-smart-to]").forEach(b=>{ b.onclick=()=>{ const was=!A.smartTo || A.smartTo===A.listCode; A.smartTo=b.dataset.smartTo; const here=A.smartTo===A.listCode; if(was!==here) A.smartItems.forEach(it=>{ if(it.here) it.sel=!here && !it.have; }); renderSmart(); }; });
  A.app.querySelectorAll("[data-recipe-serv]").forEach(b=>{ b.onclick=()=>A.recipeScale(+b.dataset.recipeServ); });
  /* v1.85: selection, not removal — unchecking a row is the same intent and can be changed back. */
  A.app.querySelectorAll("[data-smart-sel]").forEach(b=>{ b.onclick=()=>{ const i=+b.dataset.smartSel;
    if(!A.smartItems[i]) return; A.smartItems[i].sel = (A.smartItems[i].sel===false); renderSmart(); }; });
  const sAll=A.app.querySelector("#smartToggleAll"); if(sAll) sAll.onclick=()=>{
    const any=A.smartItems.some(it=>it.sel!==false);
    A.smartItems.forEach(it=>{ it.sel = !any; }); renderSmart(); };
  A.app.querySelectorAll("[data-smart-edit]").forEach(b=>{ b.onclick=()=>{ const i=+b.dataset.smartEdit; A.smartEdit = (A.smartEdit===i ? null : i); A.smartWOpen=null; A.smartCOpen=null; renderSmart(); }; });
  A.app.querySelectorAll("[data-smart-wopen]").forEach(b=>{ b.onclick=()=>{ const i=+b.dataset.smartWopen; A.smartWOpen = (A.smartWOpen===i ? null : i); if(A.smartWOpen!==null) A.smartCOpen=null; renderSmart(); A.edShowEnd(A.app.querySelector(".smartedit"), "unit"); }; });
  A.app.querySelectorAll("[data-smart-copen]").forEach(b=>{ b.onclick=()=>{ const i=+b.dataset.smartCopen; A.smartCOpen = (A.smartCOpen===i ? null : i); if(A.smartCOpen!==null) A.smartWOpen=null; renderSmart(); A.edShowEnd(A.app.querySelector(".smartedit"), "cat"); }; });
  A.app.querySelectorAll("[data-smart-q]").forEach(b=>{ b.onclick=()=>{ const [i,d]=b.dataset.smartQ.split("|"); const it=A.smartItems[+i]; if(it){ it.qty=Math.max(1,Math.min(999,(it.qty||1)+(+d))); renderSmart(); } }; });
  A.app.querySelectorAll("[data-smart-cat]").forEach(b=>{ b.onclick=()=>{ const [i,cid]=b.dataset.smartCat.split("|"); const it=A.smartItems[+i]; if(it){ if(it.category!==cid) it.sub=""; it.category=cid; it.catPicked=true; renderSmart(); } }; });   // v2.77: the list stays open
  A.app.querySelectorAll("[data-smart-name]").forEach(inp=>{ inp.oninput=()=>{ const it=A.smartItems[+inp.dataset.smartName]; if(!it) return; it.name=inp.value;
    const nm=inp.closest(".smartchip")&&inp.closest(".smartchip").querySelector(".smartchip-name");   // the head follows the name, still without a render
    if(nm) nm.innerHTML=`${(it.qty>1)?`<b>${it.qty}× </b>`:""}${it.weight?`<b>${A.esc(A.showAmt(it.weight))} </b>`:""}${A.esc(A.cap(it.name))}`; }; });   // no re-render: keep focus while typing
  A.app.querySelectorAll("[data-smart-addcat]").forEach(b=>{ b.onclick=()=>{ const it=A.smartItems[+b.dataset.smartAddcat]; if(!it) return; const nm=prompt(A.t("New category name:"),""); if(nm&&nm.trim()){ const id=A.makeCategory(nm); if(id){ it.category=id; it.sub=""; it.catPicked=true; A.smartCOpen=null; A.render(); } } }; });
  A.app.querySelectorAll("[data-smart-wstep]").forEach(b=>{ b.onclick=()=>{ const p=b.dataset.smartWstep.split("|"); const it=A.smartItems[+p[0]]; if(it){ it.weight=A.wStep(it.weight,p[1],+p[2]); renderSmart(); } }; });   // v2.76: smartWOpen stays
  A.app.querySelectorAll("[data-smart-wt]").forEach(b=>{ b.onclick=()=>{ const p=b.dataset.smartWt.split("|"); const i=+p[0], w=p[1]||""; const it=A.smartItems[i]; if(it){ it.weight = (it.weight===w ? "" : w); renderSmart(); } }; });   // v2.77: the list stays open
  A.app.querySelectorAll("[data-smart-same]").forEach(b=>{ b.onclick=()=>{ const [i, y]=b.dataset.smartSame.split("|"), q=A.smartAsks[+i]; if(q) A.planSameAnswer(q.pairs, y==="1"); }; });
  A.app.querySelectorAll("[data-smart-part]").forEach(b=>{ b.onclick=()=>{ const it=A.smartItems[+b.dataset.smartPart]; if(it) A.planSameAnswer(A.planSameParts(it), false); }; });
  A.app.querySelectorAll("[data-smartsort]").forEach(b=>b.onclick=()=>{ A.setIngSort(b.dataset.smartsort); A.render(); });   // v2.08
}
function smartSheet(){
  let inner;
  if(A.smartLoading){
    inner=`<div role="status" style="padding:22px 4px;text-align:center;color:var(--muted);font-weight:700">✨ ${A.t(A.smartStep||"Reading your list…")}</div>`;
  } else if(A.smartError){
    inner=`<div style="padding:6px 2px 16px;color:var(--text);font-weight:600;line-height:1.5">${A.esc(A.t(A.smartError))}</div>
      <button class="optaction" id="smartOk">${A.t("OK")}</button>`;
  } else {
    const n=A.smartItems.length;
    const chipOf=(it,idx)=>{ const c=A.CAT(it.category); const open=A.smartEdit===idx;
      const h=!A.smartTo || A.smartTo===A.listCode ? it.here : null, much=h ? (h.weight ? A.showAmt(h.weight) : h.qty>1 ? h.qty+"×" : "") : "";   // v4.07: with how much of it the list has, under the name, where there is room for it
      const have=!!h || (!it.here && A.state.items.some(i=>!i.checked && (i.name||"").toLowerCase()===it.name.toLowerCase()));
      const editor = open ? `<div class="smartedit">
          <input class="edtitle" data-smart-name="${idx}" value="${A.esc(A.cap(it.name))}" autocomplete="off" autocapitalize="words" aria-label="${A.t("Item name")}" />
          <div class="edrows">${/* v2.74: the rows in cells, as in Edit item */""}
          <div class="edcell" data-row="qty"><div class="editsec edrow"><span class="editsec-l">${A.t("Quantity")}</span><span class="eqty"><button data-smart-q="${idx}|-1" aria-label="${A.t("Less")}">−</button><span>${it.qty||1}</span><button data-smart-q="${idx}|1" aria-label="${A.t("More")}">+</button></span></div></div>
          <div class="edcell" data-row="unit"${A.smartWOpen===idx?' data-open="1"':''}><button class="editsec" data-smart-wopen="${idx}" aria-expanded="${A.smartWOpen===idx}" aria-label="${A.t("Unit")}"><span class="editsec-l">${A.t("Unit")}</span><span class="editsec-v"><span class="edval">${it.weight ? A.esc(it.weight) : A.t("Unit")} <span class="editsec-ch">${A.smartWOpen===idx?'▾':'▸'}</span></span></span></button>
          ${A.smartWOpen===idx ? (()=>{ const chip=w=>`<button class="catchip${((it.weight||"")===w)?' on':''}" data-smart-wt="${idx}|${A.esc(w)}">${w?A.esc(w):A.t("Unit")}</button>`;
            return `<div class="wgrid">${chip("")}${A.wCounters("data-smart-wstep", idx, it.weight)}${A.WEIGHTS.filter(Boolean).map(chip).join("")}</div>`; })() : ""}</div>
          <div class="edcell" data-row="cat"${A.smartCOpen===idx?' data-open="1"':''}><button class="editsec" data-smart-copen="${idx}" aria-expanded="${A.smartCOpen===idx}" aria-label="${A.t("Category")}"><span class="editsec-l">${A.t("Category")}</span><span class="editsec-v"><span class="edval">${A.catIcon(c,14)} ${A.esc(A.catLabel(c))} <span class="editsec-ch">${A.smartCOpen===idx?'▾':'▸'}</span></span></span></button>
          ${A.smartCOpen===idx ? `<div class="edchips">${A.catList().map(cc=>`<button class="catchip" data-smart-cat="${idx}|${cc.id}" style="${cc.id===it.category?`background:${cc.color};border-color:${cc.color};color:#fff`:''}">${A.catIcon(cc,13)} ${A.esc(A.catLabel(cc))}</button>`).join("")}<button class="catchip" data-smart-addcat="${idx}" style="border-style:dashed;font-weight:800">${A.t("＋ New")}</button></div>` : ""}</div>
          </div>${it.planParts && A.planSameParts(it).length ? `
          <button class="optaction smartpart" data-smart-part="${idx}">${A.t("Keep separate")}</button>` : ""}
        </div>` : "";
      return `<div class="smartchip ${open?'open':''}${it.sel===false?' off':''}" style="border-left:4px solid ${c.color}">
        <div class="smartchip-top">
          <button class="smartchip-head" data-smart-edit="${idx}">
            ${/* v1.94: the collapsed row is a SUMMARY, so it converts like every other summary does.
                   The weight chips below it are the editor and deliberately stay literal — same split
                   as a shop pill and its quick-edit. Leaving this one alone would have shown "8 oz"
                   here and "225 g" on the pill it creates, one tap apart. */""}
            <span class="smartchip-name">${(it.qty>1)?`<b>${it.qty}× </b>`:""}${it.weight?`<b>${A.esc(A.showAmt(it.weight))} </b>`:""}${A.esc(A.cap(it.name))}${it.note?` <span class="smartchip-note">· ${A.esc(it.note)}</span>`:""}${withHTML(it)}${h?`<small class="smartchip-with smartchip-here">${A.t("in list")}${much?` · ${A.esc(much)}`:""}</small>`:""}</span>
            ${it.sent?`<span class="smartchip-have" title="${A.t("Already added to the list from this plan")}">${A.t("already added")}</span>`
              : have && !h?`<span class="smartchip-have" title="${A.t("Already on your list")}">${A.t("in list")}</span>`:""}
            ${it.have?`<span class="smartchip-have" title="${it.haveDays===1?A.t("Bought 1 day ago — probably still in the cupboard"):A.tf("Bought {n} days ago — probably still in the cupboard", { n:it.haveDays })}">${A.t("probably have")}</span>`:""}
            <span class="smartchip-cat">${A.catIcon(c,13)} ${A.esc(A.catLabel(c))}</span>
            <span class="smartchip-caret" aria-hidden="true">▾</span>
          </button>
          <button class="smartcheck ${it.sel===false?'':'on'}" data-smart-sel="${idx}" role="checkbox" aria-checked="${it.sel===false?'false':'true'}" aria-label="${it.sel===false?A.tf('Add {x}', { x:A.esc(A.cap(it.name)) }):A.tf('Do not add {x}', { x:A.esc(A.cap(it.name)) })}">✓</button>
        </div>${editor}
      </div>`; };
    /* v2.08: a review that came from a recipe (or the week) can be read in recipe order or grouped by
       category — the same ml_ingsort choice as the recipe sheet. Only the DISPLAY order changes: every
       row keeps its own index, so select/edit still act on the right item. */
    const fromRecipe = !!A.smartServings || !!A.smartTitle;
    const byCat = fromRecipe && n>1 && A.ingSort()==="cat";
    let chips;
    if(byCat){ const ids=A.catList().map(c=>c.id);
      const groups=ids.concat([...new Set(A.smartItems.map(it=>it.category))].filter(id=>!ids.includes(id)));
      chips=groups.map(id=>{ const g=A.smartItems.map((it,idx)=>[it,idx]).filter(([it])=>it.category===id); if(!g.length) return "";
        const c=A.CAT(id); return `<p class="palabel recgroup">${A.esc(c ? A.catLabel(c) : A.t("Others"))} · ${g.length}</p>` + g.map(([it,idx])=>chipOf(it,idx)).join(""); }).join("");
    } else chips=A.smartItems.map(chipOf).join("");
    const sortRow = (fromRecipe && n>1) ? `<div class="recsort" role="group" aria-label="${A.t("Order ingredients")}"><button data-smartsort="recipe" class="${A.ingSort()==='recipe'?'on':''}" aria-pressed="${A.ingSort()==='recipe'?'true':'false'}">${A.t("Recipe order")}</button><button data-smartsort="cat" class="${A.ingSort()==='cat'?'on':''}" aria-pressed="${A.ingSort()==='cat'?'true':'false'}">${A.t("Category")}</button></div>` : "";
    const scaler = A.smartServings ? `<div class="servrow">
        <span class="servlbl">${A.t("Serves")}</span>
        <div class="qstep2"><button data-recipe-serv="-1" aria-label="${A.t("Fewer servings")}">−</button><span>${A.smartServings.target}</span><button data-recipe-serv="1" aria-label="${A.t("More servings")}">+</button></div>
        ${""/* v3.65 (O's ask, on the phone): no "recipe makes {n} · quantities scale" note under Serves; the scaling stays */}
      </div>${/* v4.14: said again, when the amounts are not the recipe's own */A.smartServings.target!==A.smartServings.src ? `<div class="ppserves-note rpfor"><span><b>${A.tf("Amounts for {n}", { n:A.smartServings.target })}</b><small>${A.tf("The recipe serves {n}.", { n:A.smartServings.src })}</small></span></div>` : ""}` : "";
    const sized = A.smartItems.some(it=>it.planWk) ? A.planSized(A.planWeek) : [], sizedRow = sized.length ? `<div class="ppserves-note rpfor"><span><b>${A.t("Amounts changed for how many eat")}</b><small>${A.esc(sized.join(", "))}</small></span></div>` : "";
    const nSel=A.smartItems.filter(it=>it.sel!==false).length;
    const head=`<div class="smarthd" style="justify-content:flex-end">
      <button id="smartToggleAll">${nSel?A.t("Deselect all"):A.t("Select all")}</button></div>`;
    inner=`${scaler}${sizedRow}${listRow()}${asksHTML()}${head}${sortRow}<div class="smartchips">${chips}</div>
      <div style="display:flex;gap:8px;margin-top:14px">
        <button class="optaction" id="smartCancel" style="flex:1">${A.t("Cancel")}</button>
        <button class="optaction" id="smartConfirm" style="flex:1;background:var(--accent);color:var(--on-accent);border-color:var(--accent)${nSel?'':';opacity:.4'}"${nSel?'':' disabled'}>${nSel===1?A.t('Add 1 item'):A.tf('Add {n} items', { n:nSel })}</button>
      </div>`;
  }
  const rec=!!A.smartServings || !!A.smartTitle;
  const ttl=(A.smartFromPhoto && !A.smartTitle) ? "📖 " + A.t("From your photo") : rec ? (A.smartTitle ? `📖 ${A.esc(A.smartTitle)}` : "📖 " + A.t("From recipe")) : "✨ " + A.t("Smart add");
  /* v1.85: only the Smart-add recipe path carries a servings scaler.
     v2.01: a planned recipe has servings now too, so it gets the scaler; the whole-week review does
     not (it mixes recipes), so the line must not promise a control that is not there. */
  return `<div class="sheet-bg" id="smartBg"><div class="sheet" id="smartSheetEl" data-look="smart">
    <div class="disp" style="font-weight:800;font-size:17px;margin-bottom:12px">${ttl}</div>
    ${inner}
  </div></div>`;
}
/* the names a week's row was merged from, when they are not only its own in the plural */
function withHTML(it){ if(!it.planParts) return ""; const S=A.same, own=S.readName(it.name).norm, seen=new Set([own]);
  const L=(it.names||[]).filter(n=>{ const k=S.readName(n).norm; if(seen.has(k)) return false; seen.add(k); return true; });
  return L.length ? `<small class="smartchip-with">${A.esc(A.tf("with {x}", { x:L.join(", ") }))}</small>` : ""; }
/* two names of the week's review that may be the same thing: asked, three at a time; not answered, they stay two lines */
function asksHTML(){ const Q=A.smartItems.some(it=>it.planWk) ? A.smartAsks : []; if(!Q.length) return "";
  return `<div class="predict smartasks"><div class="predict-top"><span class="predict-ttl">${A.t("Are these the same?")}</span>${Q.length>3?`<span class="mergerow-into">${A.tf("{n} more", { n:Q.length-3 })}</span>`:""}</div>
    <div class="mergelist">${Q.slice(0,3).map((q, i)=>`<div class="mergerow"><div class="mergerow-txt"><span class="mergerow-names">${A.esc(A.cap(q.a))} · ${A.esc(A.cap(q.b))}</span></div>
      <div class="mergerow-btns"><button class="smartsame" data-smart-same="${i}|1" aria-label="${A.esc(A.tf("{a} and {b} are the same", { a:q.a, b:q.b }))}">${A.t("Same")}</button><button class="smartsame" data-smart-same="${i}|0" aria-label="${A.esc(A.tf("{a} and {b} are different", { a:q.a, b:q.b }))}">${A.t("Different")}</button></div></div>`).join("")}</div>
    <p class="mergerow-into" style="margin:0">${A.t("Same puts them on one line. Your answer is kept for next time.")}</p></div>`; }
/* v3.64: the lists the review can add to — only from the Plan, and only with two lists or more; this list first */
function listRow(){ const L = A.smartListChoices(); if(!L.length) return "";
  const cur = A.smartTo || A.listCode;
  /* v3.65 (O's ask, on the phone): "Add to list" with the lists, right under Serves (it was at the bottom of the sheet) */
  return `<p class="palabel" style="margin-top:8px">${A.t("Add to list")}</p><div class="smartto" role="group" aria-label="${A.t("Add to list")}" style="margin-bottom:12px">${L.map(l=>`<button data-smart-to="${A.esc(l.code)}" class="${l.code===cur?'on':''}" aria-pressed="${l.code===cur}">${A.esc(l.name||A.t("List"))}</button>`).join("")}</div>`; }
/* v3.64: the rows go onto whichever list is open — this one, or the one picked (addToOtherList opens it first) */
function smartPutRows(rows){ let nAdd=0;
  for(const it of rows){
    if(it.sel===false) continue;
    nAdd++;
    /* v2.70: the same item with a different note is a separate item — merge only when name AND note match */
    const ex=A.itemTwin(it.name, it.category, it.note) || (it.here ? A.itemTwin(it.here.name, it.category, it.note) : null);
    if(ex && (it.planParts || it.here)){   // v4.07: here = it was on the list and was ticked all the same, so it comes on top
        // several names, or a line that goes by another name: what is there and what is new, added so that neither is lost
      const v=A.same.asRow(A.same.foldParts([{ name:ex.name, q:ex.qty||1, w:ex.weight }, { name:it.name, q:it.qty||1, w:it.weight }], A.mergeAmt));
      ex.qty=Math.min(999, v.q||1); ex.weight=v.w; A.markDirty(ex.id); continue; }
    if(ex){ if(it.qty>1 || it.top) ex.qty=(ex.qty||1)+it.qty;   /* v3.53 top: the rest of a planned count, onto the line the plan already put there */
            if(it.weight) ex.weight=it.weight; if(it.sub) ex.sub=it.sub; A.markDirty(ex.id); continue; }   // the AI's own sub only, not the dictionary's
    const known=A.knownEntry(it.name);
    const sub=it.sub || ((known&&known.cat===it.category&&known.sub)||"");
    A.putItem({name:it.name, qty:it.qty, cat:it.category, sub, weight:it.weight, note:it.note}, {fresh:true, catFixed:!!it.catPicked});   // v3.00: the add flow (now logged)
  }
  return nAdd; }
function commitSmartItems(){
  const to = A.smartTo;
  if(to && to!==A.listCode){   // v3.64: another list — the plan notes what went, then that list opens and takes the rows
    const rows = A.smartItems.filter(it=>it.sel!==false).map(it=>Object.assign({}, it));
    if(typeof A.planNoteSent==='function') A.planNoteSent(A.smartItems);
    A.smartOpen=false; A.smartItems=[]; A.smartError=""; A.smartEdit=null; A.smartWOpen=null; A.smartCOpen=null; A.smartServings=null; A.smartTitle=""; A.smartFromPhoto=false; A.smartTo="";
    A.save(); A.addToOtherList(to, rows); return; }
  const prev=A.snapState();   // v3.17: undoable
  const nAdd = smartPutRows(A.smartItems);
  if(typeof A.planNoteSent==='function') A.planNoteSent(A.smartItems);   // v3.53: a week's review remembers what it put on the list (rows from elsewhere are ignored)
  const mi=document.getElementById("mainInput"); if(mi) mi.value="";
  A.draftMain="";
  A.smartOpen=false; A.smartItems=[]; A.smartError=""; A.smartEdit=null; A.smartWOpen=null; A.smartCOpen=null; A.smartServings=null; A.smartTitle=""; A.smartFromPhoto=false; A.smartTo="";
  A.save(); A.render();
  if(nAdd) A.showUndo(prev, A.tf("Added {n} with Smart add", { n:nAdd }));
}
/* ==== end of the gathered functions ==== */


/* start-up: the initial values that read the phone or the app, and the loose statements, in their original order */
export function boot(app){ A = app;
}

export { renderSmart, smartPutRows, smartSheet, wireSmartSheet };
