/* v2.43 (architecture review L17): the amount helpers — reading "1 1/2", rounding, scaling for servings
   and adding two amounts together. Moved byte for byte from js/app.js; pure functions, no imports.
   showAmt (which reads the units setting) stays in js/app.js and uses the table from here. */
export const UNIT_TABLE = {
  // imperial -> base (mass in g, volume in ml)
  oz:{g:28.3495}, ounce:{g:28.3495}, ounces:{g:28.3495},
  lb:{g:453.592}, lbs:{g:453.592}, pound:{g:453.592}, pounds:{g:453.592},
  tsp:{ml:4.92892}, teaspoon:{ml:4.92892}, teaspoons:{ml:4.92892},
  tbsp:{ml:14.7868}, tablespoon:{ml:14.7868}, tablespoons:{ml:14.7868},
  cup:{ml:236.588}, cups:{ml:236.588},
  pint:{ml:473.176}, pints:{ml:473.176}, pt:{ml:473.176},
  quart:{ml:946.353}, quarts:{ml:946.353}, qt:{ml:946.353},
  gallon:{ml:3785.41}, gallons:{ml:3785.41}, gal:{ml:3785.41},
  // metric -> base
  g:{g:1, metric:true}, gram:{g:1, metric:true}, grams:{g:1, metric:true},
  kg:{g:1000, metric:true}, kilo:{g:1000, metric:true}, kilos:{g:1000, metric:true}, kilogram:{g:1000, metric:true}, kilograms:{g:1000, metric:true},
  ml:{ml:1, metric:true}, millilitre:{ml:1, metric:true}, milliliter:{ml:1, metric:true}, millilitres:{ml:1, metric:true}, milliliters:{ml:1, metric:true},
  cl:{ml:10, metric:true}, dl:{ml:100, metric:true},
  l:{ml:1000, metric:true}, litre:{ml:1000, metric:true}, liter:{ml:1000, metric:true}, litres:{ml:1000, metric:true}, liters:{ml:1000, metric:true},
};
/* A number the way a recipe writes one: 2, 2.5, 1/2, 1 1/2. */
export function parseNum(s){
  const t=String(s).trim().replace(",", ".");
  let m=t.match(/^(\d+)\s+(\d+)\/(\d+)$/); if(m) return +m[1] + (+m[2])/(+m[3]);
  m=t.match(/^(\d+)\/(\d+)$/);             if(m) return (+m[1])/(+m[2]);
  const n=parseFloat(t); return isFinite(n) ? n : null;
}
export function roundAmt(n){
  if(n>=100) return String(Math.round(n/5)*5);
  if(n>=10)  return String(Math.round(n));
  const r=Math.round(n*10)/10; return String(r).replace(/\.0$/,"");
}
/* v1.97: a spoon is a spoon. "2 tbsp" is written identically in a British and an American recipe,
   so turning it into "30 ml" is noise dressed up as help. These units are neutral: never converted
   out of, and — just as important — never converted INTO, or Imperial would keep reintroducing them
   from millilitres and the problem would simply face the other way.
   v2.01: cups join them — the user asked for cups to stay cups. A cup is a measure people cook with,
   not a quantity they want translated. Imperial therefore never produces cups either (pints above a
   pint, fl oz below). */
export const NEUTRAL_UNITS = /^(tsp|teaspoons?|tbsp|tbs|tablespoons?|cups?)$/i;
/* v3.98 (O: "it also gave me 750 (1lb 10oz) while I have setup the qty to be metric"). A cookbook prints an amount in two systems: "750 g (1 lb 10 oz)",
   "250 ml (9 fl oz/1 cup)", "40 g (1/3 cup)". One amount is kept, the one that fits the setting: two in one line could not be converted, and more
   servings changed only the first. */
const FRAC = { "½":"1/2", "⅓":"1/3", "⅔":"2/3", "¼":"1/4", "¾":"3/4", "⅛":"1/8" };
const plainNum = s=>String(s||"").replace(/⁄/g,"/").replace(/(\d?)\s?([½⅓⅔¼¾⅛])/g, (m, d, f)=>(d ? d+" " : "")+FRAC[f]).trim();
const QTY = "\\d+(?:[.,]\\d+)?(?:\\s+\\d+\\/\\d+)?|\\d+\\/\\d+";
const ONE_AMT = new RegExp("^("+QTY+")\\s*(fl\\.?\\s?oz|fluid ounces?|[a-z]{1,12})\\.?$", "i"), LB_OZ = new RegExp("^("+QTY+")\\s*(lbs?|pounds?)\\.?\\s*(?:,\\s*|and\\s+)?("+QTY+")\\s*(oz|ounces?)\\.?$", "i");
/* one measured amount: { n, unit, g or ml (the whole of it), metric, spoon }, or null for anything else ("2 cloves", "a pinch") */
export function readAmt(w){ const s=plainNum(w), two=LB_OZ.exec(s);
  if(two){ const lb=parseNum(two[1]), oz=parseNum(two[3]); return { n:lb, unit:two[2], oz, g:lb*UNIT_TABLE.lb.g+oz*UNIT_TABLE.oz.g, metric:false, spoon:false }; }
  const m=ONE_AMT.exec(s); if(!m) return null; const n=parseNum(m[1]), u=/^fl/i.test(m[2]) ? { ml:29.5735 } : UNIT_TABLE[m[2].toLowerCase()]; if(n===null || !u) return null;
  return { n, unit:m[2], ...(u.g!==undefined ? { g:n*u.g } : { ml:n*u.ml }), metric:!!u.metric, spoon:NEUTRAL_UNITS.test(m[2]) }; }
/* the one amount to keep of two. mode: "metric", "imperial" or "off" (as written: the first). A second one cut short is left out; words that are not an
   amount ("400 g (2 tins)") leave the whole as it is. */
export function pickAmt(w, mode){ const s=String(w||"").trim(); if(!/[(\/|]/.test(s)) return s;
  const m=/^([^()|]+?)\s*(?:\(([^()]*)(\))?|[\/|]\s*([^()]+))\s*(.*)$/.exec(plainNum(s).replace(/([a-z.])\s*\/\s*(?=\d)/gi, "$1|")); if(!m) return s;
  const more=(m[2]!==undefined ? m[2] : m[4]).split(/[|;]|,\s/).map(x=>x.trim().replace(/^(?:or|about|approx\.?)\s+/i,"")).filter(Boolean), cut=m[2]!==undefined && !m[3], tail=m[5] ? " "+m[5] : "";
  const L=more.map(t=>({ t, a:readAmt(t) })), ok=L.filter(x=>x.a); if(!ok.length ? !cut || !more.length : L.some((x, i)=>!x.a && !(cut && i===L.length-1))) return s;
  const heads=m[1].split("|").map(x=>x.trim()), head={ t:heads[0], a:readAmt(heads[0]) }; heads.slice(1).forEach(t=>{ const a=readAmt(t); if(a) ok.unshift({ t, a }); });
  if(!head.a){ const n=/^\d+(?:[.,]\d+)?$/.test(head.t) ? parseNum(head.t) : null, o=ok.find(x=>!x.a.metric && !x.a.spoon), k=o && (o.a.g!==undefined ? "g" : "ml");   // "750 (1 lb 10 oz)": the reader left the unit out, and the other amount says which
    if(!n || !o || Math.abs(n-o.a[k])>o.a[k]*0.13) return s; head.t=n+" "+k; head.a=readAmt(head.t); }
  const all=[head].concat(ok), is=mode==="metric" ? x=>x.a.metric : x=>!x.a.metric;
  if(mode!=="metric" && mode!=="imperial") return head.t+tail;
  if(mode==="metric" && head.a.spoon && head.a.ml!==undefined && !/^cup/i.test(head.a.unit) && ok.every(x=>x.a.g===undefined)) return head.t+tail;   // "1 tbsp (15 ml)": a spoon stays a spoon
  return (all.find(x=>is(x) && !x.a.spoon) || all.find(is) || head).t+tail; }
/* the same for a method's words, when they are shown: "180°C (350°F/Gas 4)" and "a 23 cm (9 inch) tin". Only a bracket or a slash that holds nothing but the same
   measure in other words goes; "180°C (160°C fan)" is two temperatures and stays. With Convert amounts off the words are as written. */
const SIZE = "(?:°\\s?[CF]|º\\s?[CF]|degrees\\s[CF]|cm|mm|inch(?:es)?|in|ft)", STEP_UNIT = "(?:"+SIZE+"|fl\\.?\\s?oz|"+Object.keys(UNIT_TABLE).sort((a,b)=>b.length-a.length).join("|")+")", ANY_NUM = "(?:\\d+\\s+\\d\\/\\d|\\d+\\/\\d+|\\d*[½⅓⅔¼¾⅛]|\\d+(?:[.,]\\d+)?)";
const MEAS = "(?:"+ANY_NUM+"(?:\\s?(?:-|–)\\s?"+ANY_NUM+")?\\s?-?"+STEP_UNIT+"(?:\\s"+ANY_NUM+"\\s?(?:oz|ounces?))?|gas(?:\\smark)?\\s"+ANY_NUM+")\\.?(?![\\p{L}\\p{N}])";
const TWO_IN_STEP = new RegExp("(?<![\\p{L}\\p{N}.,/])("+MEAS+")(?:\\s?\\(\\s?("+MEAS+"(?:\\s?[/,;]\\s?"+MEAS+")*)\\s?\\)|\\s?/\\s?("+MEAS+"(?:\\s?/\\s?"+MEAS+")*))", "giu");
const METRIC_STEP = new RegExp("(?:°\\s?C|º\\s?C|degrees\\sC|cm|mm|"+Object.keys(UNIT_TABLE).filter(k=>UNIT_TABLE[k].metric).sort((a,b)=>b.length-a.length).join("|")+")\\.?$", "i");
export function oneSystem(text, mode){ const s=String(text||""); if(mode!=="metric" && mode!=="imperial") return s;
  return s.replace(TWO_IN_STEP, (all, a, b, c)=>{ const L=[a].concat((b||c).split(/\s?[,;]\s?|(?<=[\p{L}.])\s?\/\s?|(?<=gas(?:\smark)?\s\d+)\s?\/\s?/iu).filter(Boolean)), is=x=>METRIC_STEP.test(x.trim())===(mode==="metric");
    if(L.every(is) || !L.some(is)) return all; const x=L.find(y=>is(y) && !/^gas/i.test(y)) || L.find(is); return x.trim(); }); }
/* v2.01: scale an amount for a different number of servings — "500 g" × 1.5 → "750 g", "2 cups" × 0.5
   → "1 cup". Scaling is not converting: the unit is kept exactly, spoons and cups included. Anything
   without a readable leading number ("a pinch", "2 cloves" is fine — it has one) passes through. */
export function scaleAmt(w, f){
  let s=String(w||"").trim(); if(!s || !isFinite(f) || f===1) return s;
  s=plainNum(pickAmt(s, "off"));
  const lb=LB_OZ.exec(s); if(lb){ const oz=Math.round((parseNum(lb[1])*16+parseNum(lb[3]))*f*2)/2, p=Math.floor(oz/16), r=oz-p*16; return [p ? p+" lb" : "", r ? String(r)+" oz" : ""].filter(Boolean).join(" ") || "0.5 oz"; }   // v3.98: "1 lb 10 oz" twice is 3 lb 4 oz
  const m=s.match(/^(\d+\/\d+|\d+(?:[.,]\d+)?(?:\s+\d+\/\d+)?)(\s?[-–]\s?(\d+\/\d+|\d+(?:[.,]\d+)?(?:\s+\d+\/\d+)?))?\s*(.*)$/); if(!m) return s;
  const n=parseNum(m[1]); if(n===null) return s;
  let unit=m[4].trim(); const v=roundAmt(n*f)+(m[3] ? "–"+roundAmt(parseNum(m[3])*f) : "");   // "2-3 tbsp" is scaled at both ends
  if(/^cups?$/i.test(unit)) unit = (v==="1") ? "cup" : "cups";
  return unit ? (v+" "+unit) : v;
}
/* v2.01: two recipes asking for mince should be one line with the total, not two lines. Same unit →
   add the numbers and keep the unit (spoons and cups included — adding is not converting). Same
   family but different units (g and kg, ml and l, lb and g) → add in the base unit and say it in
   metric. Anything else is shown side by side rather than guessed at. */
export function mergeAmt(a, b){
  const A=plainNum(pickAmt(a, "off")), B=plainNum(pickAmt(b, "off"));
  if(!A) return B; if(!B) return A;
  const re=/^(\d+\/\d+|\d+(?:[.,]\d+)?(?:\s+\d+\/\d+)?)\s*(.*)$/;   // v3.98: a fraction first, or "1/2 cup" is read as 1, "/2 cup"
  const ma=A.match(re), mb=B.match(re);
  if(ma && mb){
    const na=parseNum(ma[1]), nb=parseNum(mb[1]);
    if(na!==null && nb!==null){
      const ua=ma[2].trim(), ub=mb[2].trim();
      const ka=ua.toLowerCase().replace(/s$/,""), kb=ub.toLowerCase().replace(/s$/,"");
      const ta=UNIT_TABLE[ua.toLowerCase()], tb=UNIT_TABLE[ub.toLowerCase()];
      /* Two metric amounts are summed exactly and written the way a shop label would: 500 g + 500 g
         is "1 kg", 1 kg + 250 g is "1.25 kg" (not roundAmt's "1.3 kg", which loses 50 g on a
         shopping line). */
      if(ta && tb && ta.metric && tb.metric){
        const trim=(n)=>String(Math.round(n*1000)/1000);
        if(ta.g!==undefined && tb.g!==undefined){ const g=na*ta.g+nb*tb.g; return g>=1000 ? trim(g/1000)+" kg" : trim(g)+" g"; }
        if(ta.ml!==undefined && tb.ml!==undefined){ const ml=na*ta.ml+nb*tb.ml; return ml>=1000 ? trim(ml/1000)+" l" : trim(ml)+" ml"; }
      }
      if(ka===kb){
        const v=roundAmt(na+nb);
        let unit = ub.length>ua.length ? ub : ua;          // the plural spelling, when one side has it
        if(/^cups?$/i.test(unit)) unit = (v==="1") ? "cup" : "cups";
        return unit ? (v+" "+unit) : v;
      }
      if(ta && tb && !NEUTRAL_UNITS.test(ua) && !NEUTRAL_UNITS.test(ub)){
        if(ta.g!==undefined && tb.g!==undefined){ const g=na*ta.g+nb*tb.g; return g>=1000 ? roundAmt(g/1000)+" kg" : roundAmt(g)+" g"; }
        if(ta.ml!==undefined && tb.ml!==undefined){ const ml=na*ta.ml+nb*tb.ml; return ml>=1000 ? roundAmt(ml/1000)+" l" : roundAmt(ml)+" ml"; }
      }
    }
  }
  return A+" + "+B;
}
/* v3.79 (O's ask: the ingredient itself should be clear, with no "The original said" under it): an ingredient in the recipe's own words,
   less the amount, which the row shows beside it, and less the other ingredients named on the same line: "Maldon flaky salt and toppings
   of your choice (rosemary is my favourite!)" is two rows, and each says its own part. Only words the recipe has are ever shown.
   said: the recipe's words · name: the short name the shopping list uses · amt: the amount the row shows · others: the other names.
   → { main, more }: main is the ingredient, more what follows it (after a bracket, a comma or a colon). */
const N1 = "(?:\\d+\\s+\\d\\/\\d|\\d+\\/\\d+|\\d*[½⅓⅔¼¾⅛]|\\d+(?:[.,]\\d+)?)"; export const NUMS = "(?:about |approx\\.? |around |~ ?)?" + N1 + "(?:\\s?(?:-|–|to)\\s?" + N1 + ")?";
export const MEASURE = "(?:" + Object.keys(UNIT_TABLE).sort((a,b)=>b.length-a.length).join("|") + "|mg|tbs|fl\\.? ?oz)";
const rx = s=>s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), EDGE = "(?![\\p{L}\\p{N}])";
export function nameAt(text, name, from){   // where a name stands in a text, singular or plural, as whole words
  const w=String(name||"").toLowerCase().match(/[\p{L}\p{N}]+/gu); if(!w) return null;
  const one=t=>/ies$/.test(t) ? rx(t.slice(0,-3))+"(?:y|ies)" : /[^aeiou]y$/.test(t) ? rx(t.slice(0,-1))+"(?:y|ies)" : rx(t.length>3 ? t.replace(/(?<=[osxh])es$|(?<!s)s$/,"") : t)+"(?:e?s)?";
  const m=new RegExp("(?<![\\p{L}\\p{N}])"+w.map(one).join("[^\\p{L}\\p{N}(),;:]+")+EDGE,"iu").exec(text.slice(from||0));
  return m ? { at:m.index+(from||0), end:m.index+(from||0)+m[0].length } : null; }
function inBrackets(t, i){ let d=0; for(let k=0;k<i;k++) d+=t[k]==="(" ? 1 : t[k]===")" ? -1 : 0; return d>0; }
export function ingWords(said, name, amt, others){
  const nm=String(name||"").trim(), none={ main:nm, more:"" };
  let t=String(said||"").replace(/\s+/g," ").trim().replace(/^[^\p{L}\p{N}~½⅓⅔¼¾⅛(]+/u,""); if(!t || !nm) return none;
  /* the amount in front: "500g", "2 x 400 g", "1 cup / 240 ml", "2 cloves" when the row says cloves, "a pinch of" when it says pinch */
  const unit=((/[\p{L}]+/u.exec(String(amt||"").replace(/×/g,""))||[""])[0]).replace(/s$/i,""), U="(?:"+MEASURE+(unit ? "|"+rx(unit)+"(?:e?s)?" : "")+")\\.?"+EDGE;
  const lead=new RegExp("^"+NUMS+"\\s?(?:[x×]\\s?"+NUMS+"\\s?)?(?:"+U+")?(?:\\s?"+N1+"\\s?(?:oz|ounces?)"+EDGE+")?(?:\\s?[\\/(]\\s?"+NUMS+"\\s?"+U+"(?:\\s?"+N1+"\\s?(?:oz|ounces?)"+EDGE+")?\\)?)*\\s*(?:of |de |d['’])?","iu").exec(t);
  if(lead && lead[0] && (amt || /^1\s/.test(t) || new RegExp(U,"iu").test(lead[0]))) t=t.slice(lead[0].length);
  else if(unit) t=t.replace(new RegExp("^(?:(?:an?|one|une?) )?"+rx(unit)+"(?:e?s)? of ","iu"),"");
  t=t.replace(new RegExp("[\\s:,–-]*"+NUMS+"\\s?"+U+"\\s*$","iu"),"").trim(); if(!t) return none;
  /* the other ingredients of the same line: cut where a comma, "and", "&", "+" or ";" leads to one, outside brackets and never after a
     colon or "choice", where what follows is what to choose from */
  let own=nameAt(t, nm), start=0, end=t.length;
  for(const o of others||[]){ if(!o || String(o).toLowerCase()===nm.toLowerCase()) continue;
    for(let p=nameAt(t, o); p; p=nameAt(t, o, p.end)){ if(inBrackets(t, p.at) || (own && p.at<own.end && p.end>own.at)) continue;
      if(own && p.end<=own.at){ const g=t.slice(p.end, own.at), s=/^(?:[^(]*?)(?:\s(?:and|et|plus)\s|\s?[,;&+]\s?)(?!.*(?:\s(?:and|et|plus)\s|[,;&+]))/i.exec(g); if(s) start=Math.max(start, p.end+s[0].length); }
      else { const a=own ? own.end : 0, g=t.slice(a, p.at), s=/(?:\s(?:and|et|plus)\s|\s?[,;&+]\s?)(?:(?:and|et)\s)?(?:[\p{L}-]+\s){0,2}$/iu.exec(g);
        if(s && a+s.index>0 && !/:|\bchoice\b|\bsuch as\b|\blike\b|\be\.g/i.test(g.slice(0, s.index))) end=Math.min(end, a+s.index); } } }
  t=t.slice(start, end).replace(/^[\s,;:&+.–-]+|[\s,;:&+.–-]+$/g,""); if(!t) return none;
  own=nameAt(t, nm);
  if(!own){ const has=nm.toLowerCase().match(/[\p{L}\p{N}]+/gu).every(w=>nameAt(t, w)); if(!has){ const ws=nm.split(/\s+/); for(let k=1;k<ws.length;k++){ const p=nameAt(t, ws.slice(k).join(" ")); if(p && p.at===0) return { main:nm, more:t.slice(p.end).trim() }; }   // "water (~35°C)" of the warm water
      return { main:nm, more:/[()]/.test(t) ? ", "+t : "("+t+")" }; } own={ at:0, end:0 }; }   // other words for it: the name, then the recipe's
  else if(inBrackets(t, own.at)) return { main:nm, more:", "+t };   // named inside a bracket, as one of the choices
  const c=/\s?[(,:;]|\s[–-]\s/.exec(t.slice(own.end)), at=c ? own.end+c.index : t.length;
  return { main:t.slice(0, at).trim(), more:t.slice(at).trim() }; }
/* a name that is only a kind of thing: on the shopping list it needs the recipe's words to be bought */
export const LOOSE_NAME = /^(optional |extra |your |fresh |mixed |favou?rite )*(toppings?|garnish(es)?|fillings?|seasonings?|spices?|herbs?|veg(etables|gies|gie)?|fruits?|nuts|condiments?|garnitures?|épices|herbes|légumes|sauce)( of (your )?choice)?$/i;
