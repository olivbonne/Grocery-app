/* Your shops (v4.11; O, from the mock-up "Market List all changes"). One name for each chain: every Coles is Coles, in the list you pick from, in What we spend, in
   Which store is cheaper and beside a price. Nothing stored is changed for it: each shop keeps its own record, with its own name, place and aisle order (a branch), and
   the chain is read from the name each time, so it can be undone. Woolworths Metro stays apart. Small shops keep their names; two that read the same are asked about once.
   A shop that only came from a receipt stays out of the list you pick from, and keeps its prices.
   The map (js/data/shopmap.js, when there is one) holds the big supermarkets of Australia from OpenStreetMap: it is part of the app and looked up on the phone, so where
   you are is sent nowhere.
   What is kept: a shop from a receipt carries `rc`; storeMeta[id].own is true for one taken into your shops and false for one put back; storeMeta[id].as is the shop it
   was joined to; storeMeta[id].apart lists the ones it was said not to be. */
let A = null, D = null;
const BACK = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`;
const CH = [
  { k:"coles", name:"Coles", re:/\bcoles\b(?!\s*express)/i }, { k:"wmetro", name:"Woolworths Metro", re:/\b(woolworths?|woolies|ww)\b.*\bmetro\b|\bmetro\b.*\bwoolworths?\b/i },
  { k:"woolworths", name:"Woolworths", re:/\bwoolworths?\b|\bwoolies\b/i }, { k:"aldi", name:"Aldi", re:/\baldi\b/i }, { k:"iga", name:"IGA", re:/\biga\b/i }, { k:"costco", name:"Costco", re:/\bcostco\b/i },
  { k:"harris", name:"Harris Farm", re:/\bharris\s*farm\b/i }, { k:"foodworks", name:"FoodWorks", re:/\bfood\s*works\b/i }, { k:"foodland", name:"Foodland", re:/\bfoodland\b/i }, { k:"drakes", name:"Drakes", re:/\bdrakes?\b(?=.*(super|market|food)|$)/i }, { k:"spar", name:"SPAR", re:/\bspar\b/i },
  { k:"bunnings", name:"Bunnings", re:/\bbunnings\b/i }, { k:"officeworks", name:"Officeworks", re:/\boffice\s*works\b/i } ];
export const BIG = ["coles", "woolworths", "aldi", "bunnings", "officeworks"];   // v4.14 (O: "add Bunnings and Officeworks to the location picker"): always in the list, visited or not
export function chainFor(name){ const n = String(name||""); return CH.find(c=>c.re.test(n)) || null; }
const chain = k => CH.find(c=>c.k===k);
/* the shop's name without its chain: "Coles Vic Garden" is Vic Garden */
export function branchOf(name){ const c = chainFor(name); if(!c) return ""; const s = String(name||"").replace(c.k==="wmetro" ? /\b(woolworths?|woolies|ww|metro)\b/ig : c.re, " ").replace(/\b(supermarkets?|cs|pty|ltd)\b\.?/ig, " ").replace(/^[\s,·–-]+|[\s,·–-]+$/g, "").replace(/\s+/g, " ");
  return s && s===s.toUpperCase() ? s.toLowerCase().replace(/(^|\s)\S/g, x=>x.toUpperCase()) : s; }
const meta = id => A.storeOverride(id), custom = () => A.state.stores||[], all = () => [...A.STORES, ...custom()].filter(s=>s && !meta(s.id).removed);
const raw = s => meta(s.id).name || s.name || "";
/* a record's shop, whatever it has: an id, or only a name from a receipt. "c:coles", "id:…" or "n:asian glenferrie" */
export function shopKey(id, name){ const s = id && all().find(x=>x.id===id), n = s ? raw(s) : String(name||"").trim(), c = chainFor(n) || (s ? null : chainFor(name)); if(c) return "c:"+c.k;
  if(s){ const to = meta(id).as; return "id:"+(to && to!==id && all().some(x=>x.id===to) ? to : id); } return n ? "n:"+n.toLowerCase() : id ? "id:"+id : ""; }
export function shopTitle(id, name){ const k = shopKey(id, name); if(k.startsWith("c:")) return chain(k.slice(2)).name; if(k.startsWith("id:")){ const s = all().find(x=>"id:"+x.id===k); return s ? raw(s) : String(name||""); } return String(name||""); }
/* a name that only a receipt would write: capitals, a branch number, a company's letters. A guess, for shops saved before v4.11, and one tap moves it */
const tillName = n => /\b(pty|ltd|abn|eftpos|t\/a)\b/i.test(n) || /\d{3,}/.test(n) || (n.replace(/[^a-z]/ig, "").length>6 && n===n.toUpperCase());
export function onlyReceipts(s){ const m = meta(s.id); if(m.own===true || chainFor(raw(s)) || A.storeLocs[s.id]) return false; if(m.own===false) return true; return !!s.rc || (custom().includes(s) && tillName(raw(s))); }
/* the shops as people think of them: a chain once, each other shop once. { key, name, chain, ids } */
export function shopList(o){ const m = new Map(); for(const s of all()){ if(meta(s.id).hidden || !raw(s)) continue; const rc = onlyReceipts(s); if(rc !== !!(o && o.receipts)) continue; const k = shopKey(s.id); if(o && o.receipts && k.startsWith("c:")) continue;
    const e = m.get(k) || { key:k, name:shopTitle(s.id), chain:k.startsWith("c:") ? k.slice(2) : "", ids:[] }; e.ids.push(s.id); m.set(k, e); }
  if(!(o && o.receipts)) for(const k of BIG) if(!m.has("c:"+k)) m.set("c:"+k, { key:"c:"+k, name:chain(k).name, chain:k, ids:[] });
  const big = e => e.chain ? (BIG.includes(e.chain) ? BIG.indexOf(e.chain) : BIG.length) : BIG.length+1, use = lastUsed();
  return [...m.values()].sort((a, b)=>big(a)-big(b) || (a.chain && b.chain ? a.name.localeCompare(b.name) : Math.max(0, ...b.ids.map(i=>use[i]||0))-Math.max(0, ...a.ids.map(i=>use[i]||0)) || a.name.localeCompare(b.name))); }
/* when each shop was last shopped at: its receipts, and what was ticked there */
function lastUsed(){ const u = {}, put = (id, t)=>{ if(id && t>(u[id]||0)) u[id] = t; }; (A.state.spend||[]).forEach(e=>put(e && e.s, +e.t||0)); (A.state.items||[]).forEach(i=>put(i.checkedStore, i.checkedAt||0)); return u; }
/* the branch a chain's name stands for: the one you are at, else the one used last, else the first with a place. None yet: "" */
export function shopId(key){ const e = shopList().find(x=>x.key===key); if(!e || !e.ids.length) return ""; const L = A.locState, u = lastUsed(); if(L.nearId && e.ids.includes(L.nearId)) return L.nearId;
  return e.ids.slice().sort((a, b)=>(u[b]||0)-(u[a]||0) || !!A.storeLocs[b]-!!A.storeLocs[a])[0]; }
function newShop(name, o){ const s = Object.assign({ id:"c"+A.uid().slice(0, 6), name, aisles:[] }, o); A.state.stores = [...custom(), s]; return s.id; }
/* the id behind a key or an id; a chain with no branch yet gets its first one (the caller saves) */
export function pickKey(key){ if(!String(key||"").includes(":")) return key; let id = shopId(key); if(!id && key.startsWith("c:")) id = newShop(chain(key.slice(2)).name); return id; }
export const sameShop = (a, b) => !!a && !!b && (a===b || shopKey(a)===shopKey(b));
/* Where to buy: ids as they are stored, each shop once */
export function whereToggle(ids, id){ const has = ids.some(i=>sameShop(i, id)), l = ids.filter(i=>!sameShop(i, id)); return has ? l : l.concat(pickKey(id)); }
/* each shop once, with an id to store: what the app's older lists of shops (Where to buy, a card's shops, a receipt's) draw from */
export function shopsSaved(){ return shopList().map(e=>({ id:shopId(e.key)||e.key, name:e.name })); }
/* a price or a receipt as its shop's: Coles for every Coles. What is stored keeps the branch */
export function shopRec(r){ if(!r) return r; const k = shopKey(r.s, r.sn), e = all().find(s=>shopKey(s.id)===k); return Object.assign({}, r, { s:e ? e.id : k.startsWith("c:") ? "" : r.s||"", sn:shopTitle(r.s, r.sn) }); }
/* a receipt's shop: the one its name says, or the last branch used of its chain (the place is on the receipt's own lines), or a new one that is only from receipts */
export function receiptShop(name, make){ const n = String(name||"").trim(), low = n.toLowerCase(); if(!n) return null; const l = all().filter(s=>!meta(s.id).hidden), c = chainFor(n); let hit = l.find(s=>raw(s).toLowerCase()===low);
  if(!hit && c){ const id = make ? pickKey("c:"+c.k) : shopId("c:"+c.k); return { id, name:c.name }; }
  if(!hit) hit = l.filter(s=>!chainFor(raw(s))).find(s=>{ const x = raw(s).toLowerCase(); return x.length>3 && (low.includes(x) || (low.length>3 && x.includes(low))); });
  if(!hit && !make) return null; const id = hit ? hit.id : newShop(n, { rc:1 }); return { id, name:shopTitle(id, n) }; }
export const branchTitle = id => { const s = all().find(x=>x.id===id); return s ? raw(s) : ""; };
/* saving a spot for a shop picked by its chain's name: the branch that is here, or one with no place yet, or a new one */
export function branchHere(id, here){ const k = shopKey(id); if(!k.startsWith("c:")) return id; const e = shopList().find(x=>x.key===k), l = (e ? e.ids : [id]).map(i=>({ i, c:A.storeCoord(A.storeRaw(i)) })), near = l.filter(x=>x.c && A.distM(here, x.c)<=250)[0]; if(near) return near.i;
  if(!l.find(x=>x.i===id && x.c)) return id; const no = l.find(x=>!x.c); return no ? no.i : newShop(chain(k.slice(2)).name); }

/* ── the map of the big shops ── */
let MAP = null, mapping = null;
export function mapGet(){ if(MAP) return Promise.resolve(MAP); return mapping || (mapping = D.map().then(m=>MAP = m.SHOPMAP||[]).catch(()=>{ mapping = null; return []; })); }
/* rows: [chain's letter, latitude and longitude in 1e-5 degrees, where it is] */
const LET = { c:"coles", w:"woolworths", m:"wmetro", a:"aldi", i:"iga", o:"costco", h:"harris", f:"foodworks", l:"foodland", d:"drakes", s:"spar", b:"bunnings", q:"officeworks" };
export function mapNear(here, far){ return (MAP||[]).filter(r=>Math.abs(r[1]/1e5-here.lat)<.01 && Math.abs(r[2]/1e5-here.lng)<.013).map(r=>({ k:LET[r[0]], lat:r[1]/1e5, lng:r[2]/1e5, at:r[3]||"" })).map(r=>Object.assign(r, { d:A.distM(here, r) })).filter(r=>r.d<=far && chain(r.k)).sort((a, b)=>a.d-b.d); }
let said = {};   // the map's shops said No to, this visit
const mk = r => r.k+"|"+r.lat+"|"+r.lng;
/* no saved shop is here: what the map has within reach. One is asked about by name; several, or a No, is "which one" */
export function mapAsk(){ const L = A.locState; if(A.storeSel!=="auto" || !A.useLoc || !L.checked || L.busy || L.err || L.nearId || !L.here || !MAP) return null; const l = mapNear(L.here, Math.max(120, Math.min(200, (L.acc||0)+80))).filter(r=>!said[mk(r)]); if(!l.length) return null;
  const one = l.length===1 || l[1].d-l[0].d > Math.max(40, L.acc||0); return { one:one ? l[0] : null, list:l }; }
export function askHTML(){ if(!MAP && A.storeSel==="auto" && A.locState.here && !A.locState.nearId) mapGet().then(m=>{ if(m.length) A.render(); }); const q = A.onbGet().off ? null : mapAsk(); if(!q) return ""; const nm = r => chain(r.k).name;
  return q.one ? `<div class="shask" role="region" aria-label="${A.t("Which shop?")}"><b>${A.esc(A.tf("At {x}?", { x:nm(q.one) }))}</b><span>${A.esc(A.tf("{x} is {n} m away", { x:[nm(q.one), q.one.at].filter(Boolean).join(" "), n:Math.max(10, Math.round(q.one.d/10)*10) }))}</span><div><button class="newlist" data-shyes="0">${A.t("Yes")}</button><button class="optaction" data-shno>${A.t("No")}</button></div></div>`
    : `<div class="shask" role="region" aria-label="${A.t("Which shop?")}"><b>${A.t("Which shop?")}</b><div class="shgrid">${q.list.slice(0, 4).map((r, i)=>`<button class="optaction" data-shyes="${i}">${A.esc(nm(r))}</button>`).join("")}</div><button class="patext" data-shno>${A.t("Another shop")}</button></div>`; }
function wireAsk(){ const q = mapAsk(), $ = s => A.app.querySelectorAll(s); if(!q) return;
  $("[data-shyes]").forEach(b=>{ b.onclick = ()=>{ const r = q.list[+b.dataset.shyes], nm = [chain(r.k).name, r.at].filter(Boolean).join(" "), had = all().find(s=>chainFor(raw(s)) && chainFor(raw(s)).k===r.k && raw(s).toLowerCase()===nm.toLowerCase()); const id = had ? had.id : newShop(nm); A.save(); A.pin(id, { lat:r.lat, lng:r.lng }); }; });
  $("[data-shno]").forEach(b=>{ b.onclick = ()=>{ q.list.forEach(r=>{ said[mk(r)] = 1; }); D.pickOpen(); }; }); }

/* ── the pages: all your shops, and one of them ── */
let pg = null, moreRc = false, moreOwn = false, moreGone = false, adding = false, other = false, naming = false;
export function shopsOpen(key, y){ if(!key) there = ""; pg = { key:key||"", y:y||0, from:pg && key ? pg : null }; adding = other = naming = false; if(!MAP) mapGet().then(m=>{ if(m.length && pg) A.render(); }); A.render(); }
export function shopsClose(){ pg = null; }
export const shopsShown = () => !!pg;
const row = (o) => `<button class="shoprow" ${o.attr}>${o.icon||""}<span>${A.esc(o.name)}${o.sub ? `<small>${A.esc(o.sub)}</small>` : ""}</span>${o.val ? `<em>${A.esc(o.val)}</em>` : ""}<i aria-hidden="true">›</i></button>`;
const card = (h, inner) => `<section class="shcard">${h ? `<h3>${h}</h3>` : ""}${inner}</section>`;
const places = n => n===1 ? A.t("1 place, with its aisle order") : A.tf("{n} places, each with its aisle order", { n });
const known = id => !!A.storeCoord(A.storeRaw(id)), learned = id => A.aisleKnown(id);   // "map" (typed or from signs), "guide", "built" (the app's own copy of its guide), "learnt" or ""
const plain = n => n.toLowerCase().replace(/[^a-z0-9]+/g, "").replace(/s$/, "");
function doubles(){ const l = shopList().filter(e=>!e.chain); for(let i=0; i<l.length; i++) for(let j=i+1; j<l.length; j++){ const a = l[i], b = l[j], x = plain(a.name), y = plain(b.name), id = b.ids[0]; if(x.length<4 || y.length<4 || !(x===y || (Math.min(x.length, y.length)>7 && (x.startsWith(y) || y.startsWith(x))))) continue;
    if((meta(id).apart||[]).includes(a.ids[0]) || (meta(a.ids[0]).apart||[]).includes(id)) continue; return [a, b]; } return null; }
let there = "";   // a shop just added: "Are you there now?"
const setMeta = (id, o) => { A.state.storeMeta = Object.assign({}, A.state.storeMeta, { [id]:Object.assign({}, meta(id), o) }); };

function listHTML(){ const l = shopList(), big = l.filter(e=>e.chain), own = l.filter(e=>!e.chain), rc = shopList({ receipts:1 }), gone = all().filter(s=>meta(s.id).hidden && !meta(s.id).removed), dup = doubles(), st = A.activeStore(), auto = A.storeSel==="auto", CUT = 5;
  return `${card(A.t("Where you are"), `<div class="shsw"><span>${A.t("Find my shop by itself")}<small>${A.t("Uses your phone’s location while the app is open. It asks when it isn’t sure.")}</small></span><button class="shtog" role="switch" aria-checked="${auto && A.useLoc}" id="shAuto" aria-label="${A.t("Find my shop by itself")}"></button></div>${row({ attr:'id="shAt"', name:A.t("You’re at"), val:st ? (st.id==="home" ? A.t("Home") : shopTitle(st.id, st.name)) : A.t("Not in a shop") })}${row({ attr:'id="shHome"', name:A.t("Home"), sub:A.storeLocs.home ? A.t("Saved. Tap to save it again from where you are.") : A.t("Tap when you’re at home, and the app knows it") })}`)}
  ${dup ? card("", `<div class="shdup"><b>${A.esc(A.tf("Is {x} the same shop as {y}?", { x:dup[1].name, y:dup[0].name }))}</b><span>${A.t("Joined, they’re one shop with all its prices. Asked once.")}</span><div><button class="newlist" id="shJoin">${A.t("Join them")}</button><button class="optaction" id="shApart">${A.t("Keep both")}</button></div></div>`) : ""}
  ${card(A.t("Big ones"), big.map(e=>row({ attr:`data-shgo="${A.esc(e.key)}"`, name:e.name, sub:e.ids.length ? places(e.ids.length) : A.t("Not visited yet") })).join(""))}
  ${card(A.t("Your own"), (moreOwn ? own : own.slice(0, CUT)).map(e=>row({ attr:`data-shgo="${A.esc(e.key)}"`, name:e.name, sub:e.ids.some(known) ? A.t("Knows its place") : A.t("No place yet. The app asks when you’re there.") })).join("")+(own.length>CUT ? `<button class="shmore" id="shOwn">${moreOwn ? A.t("Show fewer") : A.tf("Show all {n}", { n:own.length })}</button>` : "")
    +(adding ? `<div class="shadd"><input id="shNew" placeholder="${A.t("Shop name")}" aria-label="${A.t("Shop name")}" autocomplete="off" enterkeyhint="done" /><button class="newlist" id="shNewGo">${A.t("Add")}</button></div>` : `<button class="shmore" id="shAdd">+ ${A.t("Add a shop")}</button>`))}
  ${rc.length ? card("", `<button class="shfold" id="shRc" aria-expanded="${moreRc}"><span>${A.t("Only from receipts")}</span><em>${rc.length}</em><i aria-hidden="true">${moreRc ? "▾" : "▸"}</i></button>${moreRc ? rc.map(e=>row({ attr:`data-shown="${A.esc(e.ids[0])}"`, name:e.name })).join("")+`<p class="hint">${A.t("They keep their prices. Tap one to add it to your shops.")}</p>` : ""}`) : ""}
  ${gone.length ? card("", `<button class="shfold" id="shGone" aria-expanded="${moreGone}"><span>${A.t("Removed")}</span><em>${gone.length}</em><i aria-hidden="true">${moreGone ? "▾" : "▸"}</i></button>${moreGone ? gone.map(s=>row({ attr:`data-shback="${A.esc(s.id)}"`, name:raw(s) })).join("")+`<p class="hint">${A.t("Tap one to put it back.")}</p>` : ""}`) : ""}
  ${MAP && MAP.length ? `<p class="hint shcred">${A.tf("The map of big supermarkets is part of the app: {x}", { x:`<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>` })}</p>` : ""}`; }
function branchName(id){ const s = all().find(x=>x.id===id); return s ? branchOf(raw(s)) || A.t("No name yet") : ""; }
const nameHTML = (v, ph) => `<div class="shadd"><input id="shName" value="${A.esc(v)}" placeholder="${ph}" aria-label="${ph}" autocomplete="off" enterkeyhint="done" /><button class="newlist" id="shNameGo">${A.t("Save")}</button></div>`;
function oneHTML(e){ const id = shopId(e.key), here = A.activeStore(), at = here && shopKey(here.id)===e.key, cur = at ? here.id : id, sp = A.shopSpent(e.key), n = A.shopPrices(e.key), kn = cur && learned(cur), st = kn==="map" ? A.t("From its signs") : kn==="guide" || kn==="built" ? A.t("From the shop’s aisle guide") : kn ? A.t("Learnt from the order you tick things") : A.t("Nothing yet. It learns from the order you tick things."), use = lastUsed(), rest = e.ids.filter(i=>i!==cur && (use[i] || A.storeLocs[i] || (learned(i) && learned(i)!=="built") || custom().some(s=>s.id===i)));
  const od = cur ? card(A.t("Aisle order"), `${e.chain ? `<div class="shbr"><b>${A.esc(branchName(cur))}</b><small>${at && A.storeSel==="auto" ? A.t("You’re near this one, so its order is in use") : at ? A.t("You picked this one") : A.t("The one you used last")}</small></div>` : ""}${e.chain && naming ? nameHTML(all().filter(s=>s.id===cur).map(s=>branchOf(raw(s)))[0]||"", A.t("Where it is, like Richmond")) : ""}${row({ attr:`data-shmap="${A.esc(cur)}"`, name:A.t("See the order"), sub:st })}${kn==="learnt" ? `<button class="shmore" id="shForget">${A.t("Forget the order learned here")}</button>` : ""}${e.chain ? `<button class="shmore" id="shOther" aria-expanded="${other}">${A.esc(A.tf("It’s another {x}", { x:e.name }))}</button>${other ? otherHTML(e, cur) : ""}<button class="shmore" id="shRename">${A.t("Name this place")}</button>${known(cur) ? "" : `<button class="shmore" id="shPlace">${A.t("I’m there now: save its place")}</button>`}` : ""}`) : "";
  return `<div class="shhead"><b class="disp">${A.esc(e.name)}</b>${e.chain ? `<span>${A.esc(A.tf("Every {x} is this one", { x:e.name }))}</span>` : ""}</div>
  ${there && e.ids.includes(there) ? card("", `<div class="shdup"><b>${A.esc(A.tf("Are you at {x} now?", { x:e.name }))}</b><span>${A.t("Then the app knows this spot, and finds the shop by itself next time.")}</span><div><button class="newlist" id="shThere">${A.t("Yes")}</button><button class="optaction" id="shLater">${A.t("No, ask when I’m there")}</button></div></div>`) : at ? "" : `<button class="newlist shhere" id="shHere">${A.esc(A.tf("I’m at {x}", { x:e.name }))}</button>`}
  ${card("", `${row({ attr:'id="shSpend"', name:A.t("Spent this month"), val:sp ? A.priceMoney(sp) : "—" })}<div class="shoprow still"><span>${A.t("Prices remembered")}</span><em>${n}</em></div>`)}${od}
  ${e.chain && rest.length ? card(A.esc(A.tf("{x} you’ve been to", { x:e.name })), rest.map(i=>row({ attr:`data-shmap="${A.esc(i)}"`, name:branchName(i), val:learned(i)==="map" ? A.t("From its signs") : learned(i)==="learnt" ? A.t("Learnt") : learned(i) ? A.t("From its guide") : "" })).join("")) : ""}
  ${e.chain ? "" : card("", `${naming ? nameHTML(e.name, A.t("Shop name")) : `<button class="shmore" id="shRename">${A.t("Change its name")}</button>`}<button class="shmore" id="shPlace">${A.t(e.ids.some(known) ? "I’m there now: save its place again" : "I’m there now: save its place")}</button><button class="shmore" id="shBackRc">${A.t("Keep it only for receipts")}</button><button class="shmore del" id="shDel">${A.t("Remove from your shops")}</button>`)}`; }
function otherHTML(e, cur){ const L = A.locState, near = L.here && MAP ? mapNear(L.here, 3000).filter(r=>r.k===e.chain).slice(0, 5) : [], has = new Set(e.ids.map(i=>branchName(i).toLowerCase()));
  return `<div class="shoth">${e.ids.filter(i=>i!==cur).map(i=>`<button class="optaction" data-shbr="${A.esc(i)}">${A.esc(branchName(i))}</button>`).join("")}${near.filter(r=>r.at && !has.has(r.at.toLowerCase())).map(r=>`<button class="optaction" data-shmk="${r.lat}|${r.lng}|${A.esc(r.at)}">${A.esc(r.at)}</button>`).join("")}<div class="shadd"><input id="shBrNew" placeholder="${A.t("Where it is, like Richmond")}" aria-label="${A.t("Where it is, like Richmond")}" autocomplete="off" enterkeyhint="done" /><button class="newlist" id="shBrGo">${A.t("Add")}</button></div></div>`; }
export function shopsHTML(){ if(!pg) return ""; const e = pg.key ? shopList().find(x=>x.key===pg.key) || shopList({ receipts:1 }).find(x=>x.key===pg.key) : null; if(pg.key && !e) pg.key = ""; const nm = e ? e.name : A.t("Your shops");
  return `<div class="sheet-bg rpbg" id="shBg"><div class="sheet rpage shpage" id="shSheet" role="dialog" aria-modal="true" aria-label="${A.esc(nm)}"><header class="shtop"><button class="rwback" id="shBack" aria-label="${A.t("Back")}">${BACK}</button>${e ? "" : `<h2 class="disp">${A.esc(nm)}</h2>`}</header><div class="shin">${e ? oneHTML(e) : listHTML()}</div></div></div>`; }
export function wireShops(){ wireAsk(); if(!pg) return; const app = A.app, $ = s => app.querySelector(s), on = (s, f) => { const b = $(s); if(b) b.onclick = f; }, each = (s, f) => app.querySelectorAll(s).forEach(b=>{ b.onclick = ()=>f(b); }), P = $(".shin"); if(!P) return;
  P.scrollTop = pg.y||0; P.onscroll = ()=>{ if(pg) pg.y = P.scrollTop; }; $("#shSheet").onkeydown = x=>{ if(x.key==="Escape"){ x.stopPropagation(); back(); } };
  const back = ()=>{ pg = pg.from; other = naming = adding = false; A.render(); }; on("#shBack", back);
  const enter = (i, b) => { const x = $(i); if(x) x.onkeydown = v=>{ if(v.key==="Enter"){ v.preventDefault(); $(b).click(); } }; }, val = s => String(($(s)||{}).value||"").replace(/\s+/g, " ").trim(), focus = s => { const f = $(s); if(f) f.focus({ preventScroll:true }); };
  each("[data-shgo]", b=>shopsOpen(b.dataset.shgo)); on("#shAt", D.pickOpen); on("#shHome", ()=>A.pin("home"));
  on("#shAuto", ()=>A.setAuto(!(A.storeSel==="auto" && A.useLoc)));
  { const d = doubles(); if(d){ on("#shJoin", ()=>{ const prev = A.snapState(); d[1].ids.forEach(i=>setMeta(i, { as:d[0].ids[0] })); A.save(); A.showUndo(prev, A.tf("{x} is one shop now", { x:d[0].name })); }); on("#shApart", ()=>{ const id = d[1].ids[0]; setMeta(id, { apart:[...(meta(id).apart||[]), d[0].ids[0]] }); A.save(); A.render(); }); } }
  on("#shOwn", ()=>{ moreOwn = !moreOwn; A.render(); }); on("#shRc", ()=>{ moreRc = !moreRc; A.render(); }); on("#shGone", ()=>{ moreGone = !moreGone; A.render(); });
  on("#shAdd", ()=>{ adding = true; A.render(); focus("#shNew"); }); on("#shNewGo", ()=>{ const n = val("#shNew"); if(!n){ focus("#shNew"); return; } adding = false; const had = all().find(s=>raw(s).toLowerCase()===n.toLowerCase()), id = had ? had.id : newShop(n); setMeta(id, { own:true, hidden:false }); there = known(id) ? "" : id; A.save(); shopsOpen(shopKey(id)); }); enter("#shNew", "#shNewGo");
  each("[data-shown]", b=>{ const prev = A.snapState(), id = b.dataset.shown; setMeta(id, { own:true }); A.save(); A.showUndo(prev, A.tf("{x} is in your shops", { x:shopTitle(id) })); });
  each("[data-shback]", b=>{ setMeta(b.dataset.shback, { hidden:false }); A.save(); A.render(); });
  const e = pg.key && shopList().find(x=>x.key===pg.key); if(!e) return; const here = A.activeStore(), cur = here && shopKey(here.id)===e.key ? here.id : shopId(e.key);
  on("#shHere", ()=>{ const id = pickKey(e.key); A.save(); A.pick(id); }); on("#shSpend", D.spendOpen); each("[data-shmap]", b=>D.aisles(b.dataset.shmap)); on("#shForget", ()=>D.forget(cur));
  on("#shOther", ()=>{ other = !other; A.render(); }); each("[data-shbr]", b=>{ other = false; A.pick(b.dataset.shbr); }); const brNew = (n, at)=>{ other = false; const id = newShop(e.name+" "+n); A.save(); if(at) A.learn(id, at); A.pick(id); };
  each("[data-shmk]", b=>{ const [la, ln, ...n] = b.dataset.shmk.split("|"); brNew(n.join("|"), { lat:+la, lng:+ln }); }); on("#shBrGo", ()=>{ const n = val("#shBrNew"); if(n) brNew(n); else focus("#shBrNew"); }); enter("#shBrNew", "#shBrGo");
  on("#shRename", ()=>{ naming = true; A.render(); focus("#shName"); }); on("#shNameGo", ()=>{ const v = val("#shName"), n = e.chain ? (v ? e.name+" "+v : "") : v; if(!n) return; naming = false; const id = e.chain ? cur : e.ids[0]; if(custom().some(s=>s.id===id)) A.state.stores = custom().map(s=>s.id===id ? Object.assign({}, s, { name:n }) : s); else setMeta(id, { name:n }); pg.key = shopKey(id); A.save(); A.render(); }); enter("#shName", "#shNameGo");
  on("#shPlace", ()=>A.pin(cur)); on("#shThere", ()=>{ const id = there; there = ""; A.pin(id); }); on("#shLater", ()=>{ there = ""; A.render(); }); const away = (o, w)=>{ const prev = A.snapState(); e.ids.forEach(i=>{ setMeta(i, o); if(A.storeSel===i) A.setAuto(true, true); }); A.save(); pg = pg.from || { key:"", y:0 }; A.showUndo(prev, w); };
  on("#shBackRc", ()=>away({ own:false }, A.tf("{x} is kept for receipts", { x:e.name }))); on("#shDel", ()=>away({ hidden:true }, A.tf("{x} removed", { x:e.name }))); }

export function boot(app, deps){ A = app; D = deps; }
