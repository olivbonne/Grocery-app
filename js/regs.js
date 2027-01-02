/* Your regulars and More groceries, at the end of Shop (v4.11; O, from the mock-up "Market List all changes"): what the household buys again and again, then the
   app's own common groceries, once each. A tap on a regular puts it on the list or takes it off, a hold edits it; a tap in More groceries keeps it in the regulars.
   How the things look (Variable, as wide as their words; a list, 2 or 3 across) and how the categories do (icons, headings, one row, shelves) are two rows in Look, part of a style.
   Nothing here writes to the list: app.js wires the same data-reg-* handles as before v4.11. It replaces the category folds of v1.24 and the Ideas tiles of v3.31. */
import { IDEAS, IDEAS_CAT9 } from "./data/catalog.js?v=4.14";
let A = null;
export const REG_LAY = [["flow", "Variable"], ["list", "List"], ["two", "2 across"], ["three", "3 across"]];
/* v4.14 (O: "the regular category [buttons] show colour and not text only when selected"; then "can I have that in settings"): the drawing and the name come first now */
export const REG_CAT = [["both", "Drawing and name"], ["row", "One row"], ["icons", "Drawings only"], ["heads", "Headings"], ["shelves", "Shelves"]];
/* v4.14 (O: Tile style, "can I have that in settings"): own = Shop's list as Advanced tile look has it, the regulars coloured once they are on the list; colour and soft = the same everywhere */
export const TILE_STY = [["own", "Each its own"], ["colour", "Colour"], ["soft", "Soft"]];
export const tileSty = () => kept("ml_tilesty", TILE_STY);
const kept = (k, L) => { let v = null; try{ v = localStorage.getItem(k); }catch(e){} return L.some(x=>x[0]===v) ? v : L[0][0]; };
export const regLay = () => kept("ml_reglay", REG_LAY);
export const regCat = () => kept("ml_regcat", REG_CAT);
/* the first of each is what a phone that never chose shows, so it is not stored (as ml_rcpcols) */
export function setReg(k, v){ const L = k==="ml_reglay" ? REG_LAY : k==="ml_tilesty" ? TILE_STY : REG_CAT; try{ if(v===L[0][0]) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){} A.render(); }
/* this visit only: the category picked, the shelf open, and whether More groceries shows all */
let pick = "", pick2 = "", shelf = "", all = false;
export function regsRest(){ pick = pick2 = shelf = ""; all = false; }

const keys = s => { const w = String(s||"").toLowerCase().trim(); return [w, w.replace(/s$/, ""), w.replace(/es$/, "")]; };   // "Bananas", "banana"; "Cheese", "cheeses"
/* what the app can still offer, in the order of the list's own categories: not what is a regular already or on the list, nor what the household took out of its regulars */
export function moreList(){ const S = A.state, cats = A.catList(), thirteen = cats.some(c=>c.id==="pantry"), fr = A.appLang==="fr", gone = Object.keys(S.baTomb||{}).map(k=>k.split("|")[0]);
  const have = new Set(S.buyAgain.map(e=>e.name).concat(S.items.map(i=>i.name), gone).flatMap(keys)), out = [];
  for(const c of cats) for(const [c13, L] of Object.entries(IDEAS)) if((thirteen ? c13 : IDEAS_CAT9[c13])===c.id) for(const [en, f] of L) if(!keys(en).concat(keys(f)).some(k=>have.has(k))) out.push({ name:fr ? f : en, cat:c.id });
  return out; }

const TICK = `<i class="rgt" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></i>`;
const pic = (name, cat, ph) => { const m = ph || A.itemIcon(name, cat.id); return m ? `<span class="rgp" aria-hidden="true">${ph || (/^\s*</.test(m) ? m : `<span class="pei">${m}</span>`)}</span>` : ""; };
const color = c => `--k:${c.color};--kt:${A.catText(c.color)}`;
/* a regular: filled with a tick while it is on the list. The tick sits on the picture, so nothing beside it moves when it is tapped */
function regTile(e, cat, it){ const note = A.noteLine(it || e), amt = A.amtText(it ? it.qty||1 : e.qty||1, it ? it.weight||"" : e.weight||""), nm = A.cap(A.tileName(e.name)), E = A.esc, sub = [note, amt].filter(Boolean).join(" · ");
  return `<button class="rgi ${it ? "reg-in" : "reg-out"}" ${it ? `data-reg-rm="${E(it.id)}"` : `data-reg-add="${E(e.name)}|${E(e.cat)}"`} data-regk="${E(e.name)}|${E(e.cat)}" data-reg-note="${E(e.note||"")}" data-regcat="${E(cat.id)}" aria-pressed="${!!it}" style="${color(cat)}">${pic(e.name, cat, A.photoTile(it && it.ph ? it : e))}<span class="rgn">${E(nm)}${sub ? `<small>${E(sub)}</small>` : ""}</span>${it ? TICK : ""}</button>`; }
const moreTile = (x, cat) => `<button class="rgi idea" data-idea="${A.esc(x.name)}|${A.esc(x.cat)}" aria-label="${A.esc(A.tf("Keep {x} in your regulars", { x:x.name }))}" style="${color(cat)}">${pic(x.name, cat)}<span class="rgn">${A.esc(A.cap(x.name))}</span><i class="rga" aria-hidden="true">+</i></button>`;
const newTile = cat => `<button class="rgi rgnew" data-ba-new="${A.esc(cat.id)}" style="${color(cat)}" aria-label="${A.esc(A.tf("Add a Regular to {x}", { x:A.catLabel(cat) }))}"><span aria-hidden="true">+</span></button>`;

const box = h => `<div class="rgbox rg-${regLay()}${tileSty()==="colour" ? " rgsol" : ""}">${h}</div>`;
const mark = c => `<span class="rgm" aria-hidden="true">${A.catMark(c)}</span>`;
const catHead = (c, plus) => `<div class="rgch" style="${color(c)}">${mark(c)}<h3>${A.esc(A.catLabel(c))}</h3>${plus ? newTile(c) : ""}</div>`;
/* the categories to press, three ways (v4.14): "both" a drawing over a short name, all in view; "row" the names in one row that slides; "icons" the drawings, with the
   name of the one that is on. Its own mark always: with Icons, Categories switched off in Look the buttons were empty squares (v4.11 to v4.13) */
const short = c => String(A.catLabel(c)).split(/\s*[,&]\s*|\s+et\s+/)[0];
function catBar(cats, part, at, way){ const words = way==="row", both = way==="both", pic = c => `<span class="rgm" aria-hidden="true">${A.catMark(c) || A.catMarkSure(c)}</span>`; const b = (id, on, h, l, st) => `<button data-rgcat="${part}|${A.esc(id)}" class="${on ? "on" : ""}" aria-pressed="${on}"${l ? ` aria-label="${A.esc(l)}"` : ""}${st ? ` style="${st}"` : ""}>${h}</button>`;
  return `<div class="${words ? "rgrow" : both ? "rgics rgnm" : "rgics"}" role="group" aria-label="${A.t("Category")}">${b("", !at, both ? `<span class="rgm">${A.t("All")}</span><span>${A.t("Everything")}</span>` : A.t("All"), both ? A.t("All") : "")}${cats.map(c=>{ const on = at===c.id; return b(c.id, on, pic(c)+(both ? `<span>${A.esc(short(c))}</span>` : words || on ? `<span>${A.esc(A.catLabel(c))}</span>` : ""), A.catLabel(c), color(c)); }).join("")}</div>`; }
function shelves(groups, part, plus){ return `<div class="rgshl">${groups.map(([c, L, h])=>{ const o = shelf===part+c.id; return `<div class="rgsh${o ? " op" : ""}" style="${color(c)}"><button data-rgshelf="${part}${A.esc(c.id)}" aria-expanded="${o}"><span class="rgsp" aria-hidden="true">${L.slice(0, 3).map(x=>pic(x.name, c)).join("")}</span><b>${A.esc(A.catLabel(c))}</b><small>${L.length}</small><i aria-hidden="true">${o ? "▴" : "▾"}</i></button>${o ? box(h()+(plus ? newTile(c) : "")) : ""}</div>`; }).join("")}</div>`; }

/* the first few of More groceries: one or two from each category rather than only fruit, in the categories' order */
function taste(groups, n){ const out = new Set(); for(let i=0; out.size<n && i<n; i++) for(const g of groups) if(g[1][i] && out.size<n) out.add(g[1][i]); return groups.flatMap(g=>g[1].filter(x=>out.has(x))); }
export function regsHTML(){ const S = A.state, cats = A.catList(), mode = regCat(), at = id => cats.find(c=>c.id===id), open = A.collapse.regAll !== false, wide = A.collapse.more==null ? A.moreOn() : A.collapse.more;
  const by = c => S.buyAgain.filter(e=>A.catShown(e.cat)===c.id).slice().sort(A.regSortCmp), on = (e, c) => S.items.find(i=>!i.checked && i.name.toLowerCase()===e.name.toLowerCase() && A.catShown(i.cat)===c.id && A.noteKey(i.note)===A.noteKey(e.note));
  const mine = cats.map(c=>[c, by(c)]).filter(x=>x[1].length), more = moreList(), mg = cats.map(c=>[c, more.filter(x=>x.cat===c.id)]).filter(x=>x[1].length), n = S.buyAgain.length, none = !n;
  if(pick && !at(pick)) pick = ""; if(pick2 && !at(pick2)) pick2 = "";
  const tiles = (c, L) => L.map(e=>regTile(e, c, on(e, c))).join(""), one = mode==="icons" || mode==="both", sel = one || mode==="row" ? pick : "", sel2 = one ? pick : mode==="row" ? pick2 : "";
  const old = A.oldRegulars().length;
  const head = (id, words, count, o, attr) => `<button class="rgh" id="${id}" ${attr} aria-expanded="${o}"><span>${words}</span><small>${count}</small><i aria-hidden="true">${o ? "▾" : "▸"}</i></button>`;
  let h = head("rgMine", A.t("Your regulars"), n || "", open, "data-reg-showall");
  const icons = one && (open || wide) ? catBar(cats.filter(c=>mine.some(x=>x[0]===c) || mg.some(x=>x[0]===c)), "a", pick, mode) : "";
  if(open){ const G = mine.filter(x=>!sel || x[0].id===sel);
    h += `<p class="rgl">${none ? A.t("What you buy again and again lives here. Tap a few below to start.") : A.t("Tap to put it on your list. Hold to change it.")}</p>${old ? `<div class="regsort" role="note"><span>${A.tf("{n} of these are from the old categories.", { n:old })}</span><button class="colbtn2" data-reg-sortold>${A.t("Sort them")}</button></div>` : ""}${icons}`;
    if(!none){ if(mode==="row") h += catBar(mine.map(x=>x[0]), "a", pick, "row");
      h += mode==="shelves" ? shelves(mine.map(([c, L])=>[c, L, ()=>tiles(c, L)]), "a", true) : mode==="heads" ? mine.map(([c, L])=>catHead(c, true)+box(tiles(c, L))).join("")
        : G.length ? box(G.map(([c, L])=>tiles(c, L)).join("")+(sel ? newTile(at(sel)) : "")) : `<p class="rgl">${A.esc(A.tf("None of yours in {x}.", { x:A.catLabel(at(sel)) }))}</p>${box(newTile(at(sel)))}`; }
    else if(sel) h += box(newTile(at(sel))); }
  if(!more.length) return `<section class="plansec rg">${h}</section>`;
  const L2 = more.filter(x=>!sel2 || x.cat===sel2), N = regLay()==="list" ? 6 : 12, cut = !all && !sel2 && mode!=="shelves" && !none && more.length>N, show = cut ? taste(mg, N) : L2;
  h += head("rgMore", A.t("More groceries"), sel2 ? A.esc(A.catLabel(at(sel2))) : more.length, wide, "data-rgmore");
  if(wide){ h += `<p class="rgl">${A.t("Tap to keep it in your regulars.")}</p>${!open ? icons : ""}${mode==="row" ? catBar(mg.map(x=>x[0]), "b", pick2, "row") : ""}`;
    h += mode==="shelves" ? shelves(mg.map(([c, L])=>[c, L, ()=>L.map(x=>moreTile(x, c)).join("")]), "b") : mode==="heads" ? cats.map(c=>{ const L = show.filter(x=>x.cat===c.id); return L.length ? catHead(c)+box(L.map(x=>moreTile(x, c)).join("")) : ""; }).join("")
      : show.length ? box(show.map(x=>moreTile(x, at(x.cat))).join("")) : `<p class="rgl">${A.t("Nothing here you don’t have already.")}</p>`;
    if(cut) h += `<button class="rgall" data-rgall>${A.tf("See all {n}", { n:more.length })} <span aria-hidden="true">▾</span></button>`; }
  return `<section class="plansec rg">${h}</section>`; }

export function regsWire(app){ const each = (q, f) => app.querySelectorAll(q).forEach(b=>{ b.onclick = ()=>f(b); });
  each("[data-rgcat]", b=>{ const [p, id] = b.dataset.rgcat.split("|"); if(p==="a") pick = id===pick ? "" : id; else pick2 = id===pick2 ? "" : id; A.render(); });
  each("[data-rgshelf]", b=>{ shelf = shelf===b.dataset.rgshelf ? "" : b.dataset.rgshelf; A.render(); });
  each("[data-rgall]", ()=>{ all = true; A.render(); });
  each("[data-rgmore]", b=>A.foldMore(b.getAttribute("aria-expanded")!=="true"));
  each("[data-idea]", b=>{ const p = b.dataset.idea.split("|"), cat = p.pop(); A.moreKeep(p.join("|"), cat); }); }
/* what stays where it is on screen while a tap here redraws the page (app.js placeSelector) */
export function regsPlace(el){ const q = v => CSS.escape(v), t = el.closest("[data-regk]"); if(t) return `[data-regk="${q(t.dataset.regk)}"][data-reg-note="${q(t.dataset.regNote||"")}"]`;
  const c = el.closest("[data-rgcat]"); if(c) return `[data-rgcat="${q(c.dataset.rgcat)}"]`; const s = el.closest("[data-rgshelf]"); if(s) return `[data-rgshelf="${q(s.dataset.rgshelf)}"]`;
  if(el.closest(".idea, [data-rgall], [data-rgmore]")) return "#rgMore"; return el.closest(".rgh, .rgnew") ? "#rgMine" : null; }
export function boot(app){ A = app; }
