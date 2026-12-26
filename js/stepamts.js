/* Market List — the amounts in a recipe's method (v3.79, O's ask: "show the ingredient, let's say the quantity, so the user doesn't have to go
   back to ingredients", the first of three mock-ups: in the sentence). Pure words: no DOM, no app state. Nothing here changes a saved step;
   it says where an amount goes when the step is drawn.
   The rule is to leave an amount out rather than show a wrong one:
   - it stands at the FIRST place an ingredient is used, and only there;
   - a step that gives an amount itself is left as it is;
   - an ingredient used again later, or only in part ("half the oil", "the remaining flour"), has its amount marked as the total;
   - a name two ingredients could answer to ("oil" beside olive oil and sesame oil) gets none, nor does a word that is part of another
     thing ("jalapeño pepper", "butter the tin", "tomato paste"). */
import { nameAt, NUMS, MEASURE } from "./amounts.js?v=3.83";
const W = s=>new Set(s.split(" "));
/* parts of a thing, dropped to find what a method calls it: "garlic cloves" is "the garlic", "chicken thigh fillets" is "the chicken" */
const PARTS = W("clove cloves fillet fillets breast breasts thigh thighs leaf leaves mince floret florets stalk stalks stick sticks sprig sprigs steak steaks chunks pieces drumsticks wings cutlets shoulder belly loin tenderloin chuck rump sirloin neck leg legs shank shanks");
/* words too general to stand for an ingredient alone: "the sauce" is the one being made, "leave" is a verb */
const VAGUE = W("sauce paste powder mix leaf leave stick stalk sprig clove piece chunk cube flake crumb skin half top");
/* salt, pepper and water are in every kitchen: "pepper" is not the recipe's cayenne pepper, nor "water" its coconut water */
const PANTRY = W("salt pepper water"), PLAIN = W("black white ground cracked freshly fresh coarse sea table kosher cooking rock flaky flakes fine maldon warm hot cold cool boiling iced ice tap lukewarm filtered of");
/* what may stand right before an ingredient; any other word there may make it another thing, so nothing is shown */
const STATE = W("hot warm cold cool chopped sliced diced melted softened ground grated crushed beaten sifted minced cubed drained rinsed cooked toasted shredded peeled trimmed fresh canned frozen dried ripe large small whole");
const BEFORE = W("fresh canned frozen dried ripe large small whole the your all and with of in on to or then a an some half remaining rest reserved more little extra most both this that these plus into over for from until about each every other hot warm cold cool chopped sliced diced melted softened ground grated crushed beaten sifted minced cubed drained rinsed cooked toasted shredded peeled trimmed "
  + "add mix stir whisk pour heat melt rub sift sprinkle drizzle combine season brush toss fry cook boil bring beat cream fold blend place put layer top scatter serve simmer brown soften saute sauté soak marinate coat cover crumble spread dissolve press roll crack break tear slice chop dice grate crush squeeze whip work knead soften sear roast bake grill toast steam poach drain rinse warm return use reserve divide arrange "
  + "le la les l du de des d un une et avec dans sur puis ou votre vos moitié reste peu restant restante au aux en ajouter ajoutez mélanger mélangez verser versez incorporer incorporez faire faites cuire cuisez fondre chauffer chauffez couper coupez hacher hachez émincer émincez parsemer parsemez saler battre battez fouetter fouettez disposer disposez mettre mettez");
/* what right after it makes it another thing, or shows the word was a verb ("oil the tray") */
const AFTER = /^\s?(?:-|(?:the|a|an|your|each|it|mixture|mix|pot|cooker|press|wash|powder|paste|sauce|juice|stock|broth|skins?|milk|cream|oil|seeds?|flakes|bread|zest|peel|noodles|pan|bowl|dish|water|butter|dough|cheese|vinegar|wine|syrup|crumbs|flour|liquid|fat)(?![\p{L}]))/iu;
const CUT = /^\s(?:wedges?|slices?|strips?|cubes?|rings?|halves|chunks|pieces)(?![\p{L}])/iu;   // still the ingredient, but "2 lime wedges" is not two limes
/* only some of it: "half the oil", "the rest of the flour", "a little more salt" */
const PART_OF = /\b(?:half|third|quarter|some|remaining|rest|reserved|more|little|extra|most|part|bit|last|saved|other|moitié|reste|restante?s?|peu)\b(?:(?!\b(?:and|with|plus|then|into|over|until|while|once|when|et|avec|puis|dans)\b)[^.,;:()])*$/iu;
/* the same one again: "return the chicken", "until the onion softens", "add the beef and onion" */
const BACK = /\b(?:return|until|once|when|while|remove|turn|flip|drain|slice|rest|lift|take|check|leave|let|jusqu['’]à ce que|quand|lorsque|retirer|retirez|retourner|retournez|égoutter|égouttez|laisser|laissez)\b[^.,;:]*$/iu;
const AGAIN = /\b(?:the|this|that|these|those|both)\s(?:(?!(?:with|in|into|on|onto|over|to|of|until|then|add|from|for)\s)[\p{L}-]+(?:,|\sand|\s&)?\s){0,6}$/iu;
/* the step gives an amount itself: "2 tbsp olive oil", "two onions", "a pinch of salt" */
const STATED = new RegExp("(?:(?:^|[^\\p{L}\\p{N}])" + NUMS + "\\s?(?:" + MEASURE + "\\b\\.?|[x×])?|\\b(?:one|two|three|four|five|six|deux|trois|quatre|cinq|six)|\\b(?:an?|une?)\\s(?:tablespoon|teaspoon|cup|drizzle|splash|pinch|handful|knob|dash|dusting|spoonful|filet|pincée|poignée|noisette)\\s(?=of |de |d['’]))\\s?(?:of |de |d['’])?(?:the |les )?(?:(?!min|hour|h\\b|sec|set|time|batch|cm|deg|step|fois|and|with|in|to)[\\p{L}-]+\\s){0,2}$", "iu");
const STATED_AFTER = new RegExp("^\\s?\\(\\s?" + NUMS + "\\s?(?:" + MEASURE + ")?", "iu");
const EACH = /(?:^|[^\p{L}])(?:an?|one|each|every|une?|chaque)\s$/iu;   // "crack an egg into each" is not four eggs
const NO_AMT = /\b(?:serve|taste|garnish|optional|needed|servir|go[uû]t|besoin)\b/iu;   // "to serve" is written where the amount goes
const FRENCH = /(?:^|[^\p{L}])(?:le|la|les|des|une|avec|dans|puis|ajoutez|ajouter|mélangez|mélanger|laissez)(?=[^\p{L}])/giu;

const one = w=>w.length>3 ? w.replace(/ies$/,"y").replace(/ves$/,"ve").replace(/(?<=[osxh])es$/,"").replace(/(?<![su])s$/,"") : w;   // singular, so "onion" and "onions" are one name
/* what a method may call an ingredient, the full name first. English names end on the thing (strong bread FLOUR), French ones start with it (HUILE d'olive). */
function calls(name, fr){
  const out=[], add=a=>{ if(!a.length || (a.length===1 && (STATE.has(a[0]) || VAGUE.has(one(a[0])) || a[0].length<3))) return; const s=a.slice(0,-1).concat(one(a[a.length-1])).join(" "); if(!out.includes(s)) out.push(s); };
  const n=String(name||"").toLowerCase(), alt=(/\((?!for |to |about |optional)([^)]*)\)(?<!version\))/.exec(n)||[])[1], words=t=>t.match(/[\p{L}\p{N}]+/gu)||[];
  if(/^cayenne pepper/.test(n)) out.push("cayenne");
  const main=words(n.replace(/\(.*?\)/g," ").split(/[,;:]/)[0]); if(!main.length) return out;
  out.push(main.slice(0,-1).concat(one(main[main.length-1])).join(" "));
  for(const t of [n.replace(/\(.*?\)/g," ").split(/[,;:]/)[0], alt||""].flatMap(x=>x.split(/\s(?:or|ou)\s/))){ const w=words(t);
    if(fr) for(let k=w.length;k>0;k--){ if(!/^(de|du|des|d|à|au|aux|l|la|le)$/.test(w[k-1])) add(w.slice(0,k)); }
    else { const c=w.slice(); while(c.length>1 && PARTS.has(c[c.length-1])) c.pop();
      if(w.length>1 && w[w.length-1]==="sauce" && w[w.length-2]==="soy") c.pop();   // "the light soy"
      if(w.length>1 && w[w.length-1]==="paste" && w[w.length-2]==="miso") c.pop();
      for(const v of [w, c]) for(let k=0;k<v.length;k++) if(!(PANTRY.has(one(v[v.length-1])) && v.slice(0,k).some(x=>!PLAIN.has(x)))) add(v.slice(k)); } }
  return out; }

/* steps: the method · list: [{ name, amt }], amt "" where the row shows none · → for each step, [{ at, amt, total }] by place */
export function stepAmounts(steps, list){
  const T=(steps||[]).map(s=>String(s||"")), out=T.map(()=>[]);
  const fr=(T.join(" ").match(FRENCH)||[]).length>1;
  const who=new Map();   // what it is called → the one it means, or -1 when two could be meant; a full name beats a short one
  (list||[]).forEach((x,i)=>calls(x.name, fr).forEach((c,k)=>{ const e=who.get(c), full=k===0;
    if(!e || (full && !e.full)) who.set(c, { i, full }); else if(e.i!==i && full===e.full) e.i=-1; }));
  const names=[...who.keys()].sort((a,b)=>b.length-a.length), uses=(list||[]).map(()=>[]);
  T.forEach((t, si)=>{ const taken=[];
    for(const c of names) for(let p=nameAt(t, c); p; p=nameAt(t, c, p.end)){
      if(taken.some(q=>p.at<q.end && p.end>q.at)) continue; taken.push(p);   // the longest name takes its words
      const i=who.get(c).i; if(i<0 || /sauces$/i.test(t.slice(p.at, p.end))) continue;   // "the soy sauces": more than one
      const pre=t.slice(0, p.at), post=t.slice(p.end), w=/([\p{L}]+)['’\s-]*$/u.exec(pre), near=w && /^[\s'’-]*$/.test(pre.slice(w.index+w[1].length));
      const cut=CUT.test(post); if(cut && /(?:stock|broth|bouillon)$/.test(c)) continue;   // a stock cube is not the stock
      const stated=STATED.test(pre) || STATED_AFTER.test(post);
      if(!stated && ((near && !BEFORE.has(w[1].toLowerCase()) && !PART_OF.test(pre)) || (AFTER.test(post) && !(fr && !/^\s?-/.test(post))))) continue;
      let at=p.at; for(let m; (m=/([\p{L}]+)\s$/u.exec(t.slice(0, at))) && STATE.has(m[1].toLowerCase()); ) at-=m[0].length;   // "2 chopped onions", not "chopped 2 onions"
      const part=PART_OF.test(pre); uses[i].push({ si, at, end:p.end, stated, part, odd:cut || EACH.test(pre.slice(0, at)), back:cut || !part && !stated && (BACK.test(pre) || (!fr && AGAIN.test(pre))), what:t.slice(p.at, p.end) }); } });
  uses.forEach((u, i)=>{ const amt=String(list[i].amt||""); if(!amt || NO_AMT.test(amt) || !u.length) return;
    u.sort((a,b)=>a.si-b.si || a.at-b.at); const f=u[0]; if(f.stated || (f.odd && /^[\d./\s-]+$/.test(amt))) return;
    const total=f.part || u.slice(1).some(x=>!x.back);
    /* "1/2 onion" of onion, "2 tbsp chopped" of parsley: the number is what is wanted here */
    const say=amt.replace(/(?:\s+(?:chopped|sliced|diced|grated|dried|crushed|minced|cooked|packed))+$/i, "").replace(new RegExp("\\s+"+one(f.what.toLowerCase()).replace(/[^\p{L}\p{N} ]/gu, ".")+"s?$", "iu"), "");
    const pt=/^\d+$/.test(say) && String(list[i].name).toLowerCase().split(/[,(;:]/)[0].trim().split(/\s+/).pop();   // "2 garlic" is two cloves, "15 basil" fifteen leaves
    const more=pt && PARTS.has(pt) && !new RegExp(one(pt).slice(0,4), "i").test(f.what+T[f.si].slice(f.end, f.end+12)) ? " "+pt : "";
    const tail=/^\s(?:stalks?|leaves|cloves?|fillets?|florets?|sprigs?|slices?|cubes?|strips?|wedges?)(?!\p{L})/iu.exec(T[f.si].slice(f.end));   // "the basil stalks 500 ml in total"
    out[f.si].push({ at: total ? f.end+(tail ? tail[0].length : 0) : f.at, amt:say+more, total }); });
  out.forEach(l=>l.sort((a,b)=>a.at-b.at));
  return out; }
