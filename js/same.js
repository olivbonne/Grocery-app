/* Market List — which ingredient names are the same thing (the week's review, js/plan.js). Pure: no imports, no DOM; answers come in as an object.
   Three outcomes for two names:
   - the same: "onion" and "brown onion", "garlic cloves" and "garlic", "coriander, chopped" and "coriander". Merged, and the row says so;
   - perhaps: "onion" and "red onion", "butter" and "unsalted butter". The household is asked, and its answer is kept;
   - anything else stays apart, unasked: "butter" and "peanut butter", "lemon" and "lemon juice".
   A wrong merge loses something from the shop and a missed one only shows two lines, so a name goes in the first group only when it is
   written here; a word this file does not know is never merged and never asked about. */
const W = s => new Set(s.split(" "));
/* what was done to it in the kitchen, after a comma or behind an adverb: "ginger, finely chopped" */
const PREP = W("finely roughly coarsely thinly thickly freshly lightly well very and or chopped minced diced sliced grated crushed pureed drained rinsed washed trimmed cubed halved quartered torn beaten whisked softened melted squeezed juiced cold chilled warm at room temperature optional extra more plus divided to serve for serving garnish garnishing taste frying shallow deep greasing dusting brushing pitted stoned seeded large medium small sized about approx fine coarse hache emince finement grossierement coupe rape rapee facultatif facultative servir pour au gout en des de morceaux rondelles");
/* sold by the piece: the size changes how much, not what you buy. A small chilli or tortilla is another product, so they are not here. */
const SIZED = W("egg onion garlic carrot potato tomato lemon lime orange apple banana pear zucchini eggplant cucumber capsicum leek beetroot avocado mango cauliflower broccoli cabbage lettuce sweetpotato oeuf oignon carotte tomate citron courgette aubergine concombre poivron poireau ail");
const FRESH = W("lemon lime orange garlic onion tomato carrot spinach lettuce cucumber avocado mango zucchini eggplant capsicum potato citron ail tomate");
const HERB = W("basil coriander parsley mint dill sage oregano thyme rosemary tarragon chive"), MEAT = W("beef lamb pork chicken turkey veal");
const POWDER = W("turmeric cumin cinnamon paprika allspice"), SIZE = W("large medium small big");
/* other names for one thing. The first is the name kept, in the words an Australian shop uses. */
const ALIAS = {};
["onion|brown onion|yellow onion|cooking onion", "oignon|oignon jaune", "spring onion|green onion|scallion|green shallot|salad onion", "eschalot|french shallot",
 "zucchini|courgette", "eggplant|aubergine", "capsicum|bell pepper|sweet pepper", "red capsicum|red bell pepper", "green capsicum|green bell pepper", "yellow capsicum|yellow bell pepper",
 "rocket|arugula|rocket leaf", "fresh coriander|cilantro|fresh cilantro|coriander leaf", "prawn|shrimp", "chickpea|garbanzo bean|garbanzo",
 "flat leaf parsley|italian parsley|continental parsley|flatleaf parsley", "cinnamon stick|cinnamon quill", "kaffir lime leaf|makrut lime leaf",
 "plain flour|all purpose flour|allpurpose flour", "self raising flour|self rising flour|selfraising flour", "cornflour|cornstarch|corn starch",
 "sugar|white sugar|granulated sugar", "caster sugar|castor sugar|superfine sugar", "icing sugar|powdered sugar|confectioner sugar",
 "bicarb soda|bicarbonate of soda|baking soda|bicarbonate soda|bicarb of soda", "chilli flake|red chilli flake|red pepper flake|chilli pepper flake", "chinese cooking wine|shaoxing wine|shaohsing wine|shao hsing wine|shaoxing rice wine",
 "fullcream milk|whole milk|full fat milk", "low fat milk|light milk|lite milk|semi skimmed milk", "skim milk|skimmed milk", "filo pastry|phyllo pastry|filo|phyllo", "egg|free range egg", "black pepper|ground black pepper", "tomato passata|passata", "vegetable oil|cooking oil|neutral oil", "fresh parsley|parsley", "fresh mint|mint"
].forEach(g => { const n = g.split("|"); n.forEach(x => { ALIAS[x] = n[0]; }); });
/* a word in front that may or may not change what you buy: asked about, when the rest of the name is the same */
const KIND = W("red white yellow green black light dark fresh dried dry frozen raw cooked peeled boneless skinless large medium small big baby ripe plain unsalted salted lowsalt lowfat lite skim whole virgin toasted roasted organic grated shredded sliced diced chopped crushed minced ground thickened double heavy greek natural vegetable neutral cooking sea table kosher flaky basmati jasmine wholemeal english lebanese telegraph cherry roma truss kalamata swiss iceberg cos waxy extra fullcream full fat leaf flat firm thin thick mixed");
const NEVER = [/^brown sugar$/, /\b(red|white) wine\b.*vinegar/, /^(black|white|green|red|yellow) (bean|tea|lentil)$/, /^(white|dark) chocolate$/, /^dark soy sauce$/, /^ground clove$/, /\b(crushed|chopped|diced|dried)\b.* tomato$/];
/* the same in French, where the word comes after: "oignon rouge", "beurre doux" */
const KIND_FR = W("rouge blanc blanche vert verte jaune noir noire frais fraiche seche sec doux demi sel entier entiere surgele congele nouveau nouvelle fin complet basmati cerise plate bio concasse pele rape");
const SPLIT = /\s(?:or|and|ou|et|with|avec)\s|[&/+]/;

function one(w){   // one word in the singular; a name only has to come out the same each time
  if(/^chil(l)?(i|y|e|ie)s?$/.test(w) || /^chil(l)?ies$/.test(w)) return "chilli";
  if(w === "yogurt" || w === "yoghurts" || w === "yogurts") return "yoghurt"; if(w === "leaves") return "leaf"; if(w === "loaves") return "loaf"; if(w === "tinned") return "canned";
  if(w === "broth" || w === "broths") return "stock"; if(w === "fetta") return "feta"; if(w === "oeufs") return "oeuf";
  if(w.length <= 3 || /(ss|us|is)$|^doux$/.test(w)) return w;
  if(/(aux|eux|oux)$/.test(w)) return w.slice(0, -1);
  if(/[^aeiou]ies$/.test(w) && w.length > 5 && !/^(cookies|brownies|smoothies)$/.test(w)) return w.slice(0, -3) + "y";
  if(/(ch|sh|ss|x|z)es$/.test(w) || /[^aeiou]oes$/.test(w)) return w.slice(0, -2);
  return w.endsWith("s") ? w.slice(0, -1) : w; }
const plain = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/['’](?=s\b)/g, "").replace(/['’]/g, " ").replace(/\s+/g, " ").trim();
const words = s => s.replace(/[^\p{L}\p{N}%]+/gu, " ").trim().split(" ").filter(Boolean);
const allPrep = s => { const w = words(s); return w.length > 0 && w.every(x => PREP.has(x)); };

const seen = new Map();
/* a name read once: { norm, canon, base, more, unit, pick } — norm: its own words in the singular, less the kitchen's · canon: the name the group
   goes by · base/more: the words, and what a bracket or a comma adds · unit: "clove" of the garlic · pick: false for a choice ("parsley or mint") */
export function readName(name){ const key = String(name || ""); let r = seen.get(key); if(r) return r;
  if(seen.size > 4000) seen.clear();
  let s = plain(name), more = []; const pick = !SPLIT.test(s);
  if(pick){
    s = s.replace(/\((.*?)(\)|$)/g, (_, x) => { const m = words(x).map(one).join(" "); if(!/^for\s/.test(x) && !allPrep(x)) more.push(m); return " "; });
    s = s.replace(/\b(low|reduced|less)[ -](salt|sodium)\b|\b(salt|sodium)[ -]reduced\b|\bno added salt\b/g, " lowsalt ").replace(/\blow[ -]fat\b(?! milk)/g, " lowfat ");
    const c = s.split(","); s = c.shift();
    for(const x of c){ if(allPrep(x) || !x.trim()) continue; if(x.trim() === "lowsalt") s = "lowsalt " + s; else more.push(words(x).map(one).join(" ")); }
    s = s.replace(/\s(?:to serve|for serving|to taste|to garnish|for garnish|for (?:shallow |deep )?frying|for greasing|pour servir)$/, "")
         .replace(/^\s*(?:finely|roughly|coarsely|thinly|freshly) (?:chopped|minced|diced|sliced|grated|crushed|ground|squeezed)\s+(?=\S)/, "").replace(/\bsweet potato/g, "sweetpotato").replace(/\bchick pea/g, "chickpea").replace(/\bfull cream\b/g, "fullcream");
  }
  let w = words(s).map(one), unit = "";
  if(pick){
    if(w.length > 1 && SIZE.has(w[0]) && SIZED.has(w[w.length - 1]) ) w = w.slice(1);
    if(w.length === 2 && w[0] === "fresh" && FRESH.has(w[1])) w = w.slice(1);
    if(w.length > 1 && w[0] === "ripe") w = w.slice(1);
    const g = /^(?:garlic (clove|head|bulb)|(clove|head|bulb) (?:of )?garlic|(gousse|tete) d ail)$/.exec(w.join(" "));
    if(g){ unit = g[1] || g[2] || g[3]; w = [g[3] ? "ail" : "garlic"]; }
    if(w.length > 1 && w[w.length - 1] === "leaf" && HERB.has(w[w.length - 2]) && w[0] !== "dried") w = (w[0] === "fresh" ? w : ["fresh", ...w]).slice(0, -1);
    if(w.length === 2 && w[0] === "ground" && POWDER.has(w[1])) w = [w[1]];
    if(w.length === 2 && /^(ground|minced|mince)$/.test(w[0]) && MEAT.has(w[1])) w = [w[1], "mince"];
  }
  const b = w.join(" "), base = (pick && ALIAS[b]) || b; more = more.filter(m => (ALIAS[m] || m) !== base);   // "green shallots (spring onions)"
  const norm = [...w, ...(more.length ? ["("] : []), ...more].join(" ");
  r = { norm, canon: more.length ? base + " ( " + more.join(" ") : base, base, more: more.join(" "), unit, pick }; seen.set(key, r); return r; }

const pair = (a, b) => a < b ? a + "|" + b : b + "|" + a;
/* ans: { "onion|red onion": 1, "butter|unsalted butter": 0 } — 1 the same, 0 not; the app keeps it */
export function sameNames(a, b, ans){ const A = readName(a), B = readName(b); ans = ans || {};
  if(A.norm === B.norm) return !!A.norm;
  if(ans[pair(A.norm, B.norm)] === 0 || (A.canon !== B.canon && ans[pair(A.canon, B.canon)] === 0)) return false;
  return (!!A.canon && A.canon === B.canon) || ans[pair(A.canon, B.canon)] === 1; }
/* said to be different, by the household */
export function toldApart(a, b, ans){ const A = readName(a), B = readName(b); return !!ans && (ans[pair(A.norm, B.norm)] === 0 || ans[pair(A.canon, B.canon)] === 0); }
function refines(A, B){   // B is A and a word about its kind
  if(!A.base || !B.base) return false;
  if(A.base === B.base) return !A.more && B.more.split(" ").every(x => KIND.has(x) || x === "bone" || x === "in" || x === "on" || x === "skin");
  if(A.more !== B.more && A.more) return false;
  const a = A.base.split(" "), b = B.base.split(" "); if(b.length <= a.length) return false;
  const kinds = b.length - a.length;
  if(a.every((x, i) => x === b[kinds + i])) return b.slice(0, kinds).every(x => KIND.has(x)) && !NEVER.some(r => r.test(B.base));
  return a.every((x, i) => x === b[i]) && b.slice(a.length).every(x => KIND_FR.has(x)); }
/* worth asking: not the same as far as this file knows, not answered yet, and one is the other with a word about its kind */
export function maybeSame(a, b, ans){ const A = readName(a), B = readName(b); ans = ans || {};
  if(!A.pick || !B.pick || sameNames(a, b, ans) || ans[pair(A.canon, B.canon)] !== undefined || ans[pair(A.norm, B.norm)] !== undefined) return false;
  return refines(A, B) || refines(B, A); }
/* the answer for two names, as a new object. "The same" is kept for the group's names, so "yellow onion" follows "onion"; "different" also for the
   two as written, so names this file holds to be one can be parted. */
export function answerSame(ans, a, b, yes){ const A = readName(a), B = readName(b), o = Object.assign({}, ans);
  delete o[pair(A.norm, B.norm)];
  if(yes){ if(A.canon !== B.canon) o[pair(A.canon, B.canon)] = 1; }
  else { if(A.norm !== B.norm) o[pair(A.norm, B.norm)] = 0; if(A.canon !== B.canon) o[pair(A.canon, B.canon)] = 0; }
  const k = Object.keys(o); if(k.length > 400) k.slice(0, k.length - 400).forEach(x => delete o[x]);
  return o; }
/* names → groups of the same thing, as lists of places. apart(i, j): two that must not end up together (already on the list as two lines). */
export function groupNames(names, ans, apart){ const G = [];
  names.forEach((n, i) => { const no = j => toldApart(n, names[j], ans) || (apart && apart(i, j));
    const fit = G.filter(g => g.some(j => sameNames(n, names[j], ans)) && !g.some(no)); if(!fit.length){ G.push([i]); return; }
    fit[0].push(i);
    for(const g of fit.slice(1)) if(!g.some(x => fit[0].some(y => toldApart(names[x], names[y], ans) || (apart && apart(x, y))))){ fit[0].push(...g); G.splice(G.indexOf(g), 1); } });
  return G.map(g => g.sort((x, y) => x - y)); }
/* which name a merged line goes by: the group's own ("onion" for "brown onion"); of two the household called the same, the one that says more
   ("red onion" for "onion"), as it does for both */
export function bestName(names){ const R = names.map(n => ({ n, r: readName(n) }));
  const size = x => x.r.canon.split(" ").length, top = Math.max(...R.map(size)), L = R.filter(x => size(x) === top), canon = L[0].r.canon;
  const C = L.filter(x => x.r.canon === canon);
  return C.slice().sort((x, y) => (x.r.norm === canon ? 0 : 1) - (y.r.norm === canon ? 0 : 1) || (x.r.unit ? 1 : 0) - (y.r.unit ? 1 : 0) || x.n.length - y.n.length)[0].n; }
/* amounts of differently named rows as one: counts are added, amounts are added, and a count next to an amount is written beside it ("2 + 125 ml"),
   so nothing drops out. "2 × 300 g" stays as written: it can be two of 300 g, or two that weigh 300 g. parts: [{ name, q, w }] → { n, w } */
export function foldParts(parts, mergeAmt){ let n = 0, w = ""; const units = {}, side = [];
  parts.forEach(p => { const q = +p.q || 0, u = readName(p.name).unit;
    if(!p.w){ if(u) units[u] = (units[u] || 0) + q; else n += q; }
    else if(q > 1 && !/^\d+ ?(cloves?|sprigs?|stalks?|pieces?|sticks?)$/i.test(p.w)) side.push(q + " × " + p.w);
    else w = mergeAmt(w, p.w); });
  Object.keys(units).forEach(u => { if(units[u]) w = mergeAmt(w, units[u] + " " + u + (units[u] > 1 ? "s" : "")); });
  return { n, w:[w, ...side].filter(Boolean).join(" + ") }; }
/* as a list row: a count alone is the row's count, else everything is in the amount */
export const asRow = f => f.w ? { q:1, w:(f.n ? f.n + " + " : "") + f.w } : { q:f.n, w:"" };
const BASE = { g:["g", 1], kg:["g", 1000], ml:["ml", 1], l:["ml", 1000] };
const term = t => { const m = /^(\d+(?:[.,]\d+)?) ?([^\d×/]*)$/.exec(t); if(!m) return null; const u = m[2].trim().toLowerCase(), b = BASE[u] || [u.replace(/s$/, ""), 1]; return { v:parseFloat(m[1].replace(",", ".")) * b[1], u:b[0], as:m[2].trim() }; };
const say = (v, u, as) => { const r = Math.round(v * 1000) / 1000; return u === "g" || u === "ml" ? (r >= 1000 ? Math.round(r) / 1000 + (u === "g" ? " kg" : " l") : r + " " + u) : r + (as ? " " + as : ""); };
/* what of the amount a is not in b yet: "800 g" less "500 g" is "300 g". Part by part, for "2 cups + 100 g"; a part it can't compare is kept whole. */
export function lessAmt(a, b){ const B = String(b || "").split(" + ").filter(Boolean);
  return String(a || "").split(" + ").filter(Boolean).map(x => {
    const same = B.indexOf(x); if(same >= 0){ B.splice(same, 1); return ""; }
    const X = term(x), i = X ? B.findIndex(y => { const Y = term(y); return Y && Y.u === X.u; }) : -1; if(i < 0) return x;
    const d = X.v - term(B[i]).v; B.splice(i, 1); return d > 0 ? say(d, X.u, X.as) : ""; }).filter(Boolean).join(" + "); }
