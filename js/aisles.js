/* v2.27 An aisle order you actually walk (the plan's "future improvements", 10 October). Pure: no imports — the app
   passes in what these need, like js/tenpct.js, js/compare.js and js/spend.js.

   AISLE TYPES are the detailed subcategories a supermarket arranges its aisles by ("Pasta, rice & grains", "Canned food"),
   in the spirit of the aisle names in Coles' app — written here from general knowledge of Australian supermarkets, not
   copied from it, and not checkable from this environment. The broad categories stay what the screen shows; a type only
   drives the order.

   A name finds its type by the LONGEST word that starts a word in it — so "peanut butter" is a spread, not dairy; "toilet
   paper" is paper goods and "foil" never reads as oil; "eggplant" is produce, not eggs. (The drawings learned this the
   hard way: a short stem hides inside longer words.)

   A SHOP'S AISLE MAP is the shop's own signs in the order the household walks them, one line each ("5 Pasta, rice & sauces").
   An item goes to the first aisle whose sign names its type, or failing that a word in its name. */

export const AISLE_TYPES = [
  { id:"produce",   label:"Fruit & veg",              words:["fruit","vegetable","veg","salad","herbs","apple","banana","orange","lemon","lime","avocado","tomato","potato","onion","garlic","carrot","broccoli","lettuce","spinach","mushroom","capsicum","bell pepper","cucumber","zucchini","eggplant","pumpkin","berries","berry","grape","mango","pear","kiwi","melon","ginger","chilli","bok choy","kangkung","taugeh","bean sprout","sweet potato","corn","celery","cabbage","cauliflower","leek","spring onion","coriander","parsley","basil","mint"] },
  { id:"meat",      label:"Meat & seafood",           words:["meat","chicken","beef","lamb","pork","mince","steak","sausage","sausages","schnitzel","drumstick","thigh","wings","fish","salmon","barramundi","prawn","prawns","seafood","squid","mussels","kangaroo","veal","ribs","chops","burger","burgers","hamburger","hot dog"] },
  { id:"deli",      label:"Deli",                     words:["deli","ham","salami","prosciutto","bacon","olives","dip","dips","hummus","pate","cold cuts","antipasto","chorizo","pastrami"] },
  { id:"dairy",     label:"Dairy, eggs & fridge",     words:["dairy","milk","cheese","yoghurt","yogurt","butter","cream","egg","eggs","margarine","custard","sour cream","cream cheese","feta","mozzarella","parmesan","fresh pasta","tofu"] },
  { id:"bakery",    label:"Bakery",                   words:["bakery","bread","rolls","roll","buns","bun","wraps","wrap","croissant","bagel","baguette","muffin","crumpets","pita","sourdough","tortilla","hot dog buns","hamburger buns","burger buns","hot dog rolls"] },
  { id:"frozen",    label:"Frozen",                   words:["frozen","ice cream","icecream","ice-cream","icy pole","ice block","frozen peas","frozen veg","fish fingers","pizza","dumplings","spring rolls","ice"] },
  { id:"breakfast", label:"Breakfast & cereal",       words:["breakfast","cereal","cereals","oats","muesli","porridge","granola","weet-bix","weetbix","cornflakes","long life milk","longlife milk","uht milk","uht"] },
  { id:"spreads",   label:"Spreads, honey & jam",     words:["spreads","spread","peanut butter","jam","honey","vegemite","nutella","marmalade","maple syrup","syrup"] },
  { id:"pasta",     label:"Pasta, rice & grains",     words:["pasta","spaghetti","penne","fusilli","macaroni","lasagne","lasagna","noodles","noodle","rice","quinoa","couscous","grains","risotto","vermicelli"] },
  { id:"canned",    label:"Canned food",              words:["canned","tinned","tins","tin","cans","baked beans","tuna","sardines","chickpeas","lentils","kidney beans","beans","soup","canned tomatoes","diced tomatoes","corn kernels"] },
  { id:"sauces",    label:"Sauces & condiments",      words:["sauces","sauce","condiments","ketchup","tomato sauce","mayonnaise","mayo","mustard","dressing","vinegar","stock","gravy","tomato paste","pesto","salsa","relish","chutney","pasta sauce"] },
  { id:"oil",       label:"Oil & vinegar",            words:["olive oil","vegetable oil","canola oil","cooking oil","sesame oil","coconut oil","sunflower oil","spray oil","oils","oil & vinegar"] },
  { id:"spices",    label:"Herbs & spices",           words:["spices","spice","seasoning","salt","black pepper","pepper","cumin","paprika","cinnamon","turmeric","curry powder","oregano","dried herbs","stock cubes","garam masala","chilli flakes"] },
  { id:"baking",    label:"Baking",                   words:["baking","flour","sugar","yeast","cocoa","vanilla","icing","baking powder","bicarb","cake mix","choc chips","sprinkles","brown sugar","caster sugar"] },
  { id:"snacks",    label:"Snacks & confectionery",   words:["snacks","snack","chips","crisps","crackers","rice crackers","biscuits","biscuit","cookies","chocolate","lollies","confectionery","popcorn","nuts","almonds","cashews","muesli bar","muesli bars","pretzels","corn chips","tim tams"] },
  { id:"drinks",    label:"Drinks",                   words:["drinks","drink","water","sparkling water","juice","soft drink","soft drinks","soda","coke","lemonade","cordial","coffee","tea","kombucha","energy drink","coconut water","milo"] },
  { id:"world",     label:"International & Asian",    words:["international","asian","soy sauce","fish sauce","oyster sauce","hoisin","sriracha","sambal","kicap","coconut milk","coconut cream","curry paste","miso","nori","rice paper","mexican","indian","taco","tortilla chips","kimchi","gochujang"] },
  { id:"health",    label:"Health & medicine",        words:["health","vitamin","vitamins","medicine","panadol","paracetamol","nurofen","ibuprofen","bandaid","band-aid","first aid","fish oil","antiseptic","cold & flu","cough"] },
  { id:"personal",  label:"Personal care",            words:["personal care","beauty","shampoo","conditioner","soap","body wash","deodorant","toothpaste","toothbrush","mouthwash","floss","razor","razors","sunscreen","moisturiser","lotion","tampons","pads","cotton","hand wash","hair"] },
  { id:"baby",      label:"Baby",                     words:["baby","nappies","nappy","baby wipes","formula","baby food"] },
  { id:"cleaning",  label:"Cleaning & laundry",       words:["cleaning","laundry","detergent","washing powder","washing liquid","dishwashing","dishwasher","bleach","cleaner","spray","sponge","sponges","toilet cleaner","fabric softener","disinfectant","wipes"] },
  { id:"paper",     label:"Paper, foil & wraps",      words:["paper","toilet paper","toilet roll","tissues","paper towel","foil","cling wrap","baking paper","bin bags","garbage bags","zip lock","sandwich bags","serviettes","napkins"] },
  { id:"pet",       label:"Pet",                      words:["pet","pets","dog food","cat food","dog treats","cat litter","kitty litter","pet food"] },
  { id:"liquor",    label:"Liquor",                   words:["liquor","beer","wine","spirits","vodka","gin","whisky","whiskey","rum","cider","prosecco","champagne"] },
  { id:"household", label:"Household",                words:["household","batteries","battery","light bulb","globe","candles","matches","tape","pegs","bin","storage","kitchenware"] },
];

/* v4.11 (O: ingredients under Others, "is there a way to help with that"): what recipes ask for beyond a weekly shop, English and French. Same rule, the longest word
   that starts a word wins; so a short word that begins a longer one of another type needs the longer one here too ("clove" is a spice, "garlic cloves" stay garlic).
   One of up to six letters is a whole word here ("cod" is no codeine), its plural too; a star marks the start of one. Written without accents: norm() takes them off. A new word: run .claude/tests/v411d.js, which compares the library's 778 lines. */
const MORE = {
  produce:"watermelon|rockmelon|mandarin|clementine|tangerine|grapefruit|strawberr|blueberr|raspberr|blackberr|cranberr|cherry|cherries|cherry tomato|peach|nectarine|plum|apricot|pineapple|papaya|pawpaw|lychee|longan|dragonfruit|dragon fruit|passionfruit|pomegranate|fig|figs|persimmon|guava|quince|rhubarb|plantain|lemon juice|lime juice|lemon zest|lime zest|lemon rind|lemon thyme|lemongrass|lemon grass|kaffir lime lea|makrut|lime lea|curry lea|pandan|fresh bay|thyme|rosemary|dill|sage|tarragon|chives|chervil|marjoram|fresh oregano|oregano leaves|fresh thyme|fresh herbs|thai basil|vietnamese mint|fennel|daikon|radish|beetroot|turnip|parsnip|swede|celeriac|kohlrabi|jicama|artichoke|asparagus|brussels sprout|brussel sprout|sprouts|kale|silverbeet|chard|rocket|arugula|watercress|radicchio|endive|witlof|cos lettuce|butter lettuce|butternut|squash|okra|snow pea|sugar snap|snap pea|peas|green bean|string bean|runner bean|broad bean|french bean|edamame|jalape*|habanero|serrano|poblano|padron|eschalot|shallot|scallion|galangal|fresh turmeric|horseradish|yam|cassava|taro|lotus root|bamboo shoot|water chestnut|choy sum|pak choi|kailan|gai lan|wombok|napa|broccolini|courgette|aubergine|cilantro|cress|pearl onion|pickling onion|corn on the cob|corn cob|flat-leaf parsley|kaffir|microgreens|alfalfa|pomme|pomme de terre|pommes de terre|poire|poireau|peche|abricot|cerise|fraise|framboise|myrtille|ananas|pasteque|citron|pamplemousse|raisin frais|carotte|oignon|echalote|ail|gousse d'ail|epinard|champignon|concombre|laitue|chou|chou-fleur|poivron|piment|petits pois|haricots verts|navet|betterave|celeri|fenouil|potiron|citrouille|courge|radis|gingembre|persil|basilic|menthe|coriandre|aneth|romarin|thym|laurier|feuille de laurier|feuilles de laurier|ciboulette|estragon|sauge|legume|coconut|tomate|avocat|noix de coco|mais|gousses d'ail|coriander root|lamb's lettuce",
  meat:"rump|sirloin|brisket|eye fillet|scotch fillet|porterhouse|tenderloin|oxtail|turkey|duck|quail|goose|rabbit|venison|goat|mutton|meatball|bream|snapper|cod|haddock|halibut|trout|tilapia|sea bass|seabass|mackerel|hake|flathead|ling fillet|monkfish|swordfish|sole fillet|lemon sole|white fish|shrimp|crab|lobster|scallop|oysters|clam|calamari|octopus|chicken thigh|chicken breast|porc|poulet|boeuf|agneau|veau|dinde|canard|lapin|poisson|saumon|cabillaud|truite|crevette|moules|viande|saucisse|steak hache|filet mignon|corned beef|corned silverside",
  deli:"guanciale|pancetta|speck|mortadella|nduja|lardons|jambon|saucisson|sun-dried tomato|sundried tomato|semi-dried tomato|tapenade|taramasalata|tzatziki|baba ganoush|black olive|green olive|dolmades",
  dairy:"ghee|gruyere|paneer|queso|ricotta|mascarpone|haloumi|halloumi|cheddar|brie|camembert|gouda|edam|emmental|swiss cheese|pecorino|manchego|provolone|bocconcini|burrata|goat cheese|goat's cheese|blue cheese|cottage cheese|labneh|kefir|creme fraiche|buttermilk|clotted cream|quark|tempeh|fromage|lait|beurre|creme|yaourt|oeuf|chevre",
  bakery:"flatbread|naan|roti|chapati|focaccia|ciabatta|brioche|panettone|tortillas|english muffin|breadstick|garlic bread|pain|brioches|pain au chocolat|pains au chocolat|hot cross bun|scones",
  frozen:"filo|phyllo|shortcrust|puff pastry|pastry sheet|pastry|frozen berries|sorbet|gelato|gyoza|potstickers|wonton|pate feuilletee|pate brisee|pate sablee|creme glacee|sorbets|surgele|chicken nugget|fish cake|ice cream cake",
  breakfast:"rolled oats|porridge oats|quick oats|bran|weetabix",
  spreads:"golden syrup|agave|almond butter|cashew butter|nut butter|miel|confiture|beurre de cacahuete|sirop d'erable|lemon curd|date syrup",
  pasta:"fettuccine|tagliatelle|linguine|pappardelle|rigatoni|farfalle|orzo|gnocchi|ravioli|tortellini|cannelloni|angel hair|ramen noodle|udon|soba|barley|bulgur|burghul|farro|freekeh|polenta|semolina|pearl couscous|rice noodle|egg noodle|glass noodle|pates|riz|nouilles|semoule|boulgour",
  canned:"canned tomato|canned whole|crushed tomato|chopped tomatoes|tinned tomato|tomato passata|passata|tomato puree|tomato polpa|polpa|peeled tomatoes|canned corn|cannellini|borlotti|butter beans|pinto bean|navy beans|haricot beans|black bean|refried bean|red kidney|split pea|lentil|chickpea|dried porcini|dried mushroom|dried shiitake|anchov*|capers|small capers|caperberries|artichoke hearts|pickled|gherkin|cornichon|dill pickle|sauerkraut|pois chiches|lentilles|thon|haricots rouges|haricots blancs|tomates pelees|tomates concassees|capres|anchois|cornichons|vine leaves|baked beans|minestrone",
  sauces:"chicken stock|beef stock|vegetable stock|fish stock|veal stock|salt-reduced chicken stock|low-sodium chicken stock|chicken broth|beef broth|vegetable broth|bone broth|broth|bouillon|tahini|worcestershire|bbq sauce|barbecue sauce|hot sauce|tabasco|harissa|horseradish cream|horseradish sauce|aioli|vinaigrette|sesame paste|apple cider vinegar|rice wine vinegar|wine vinegar|balsamic|apple sauce|applesauce|mint sauce|cranberry sauce|tartare|vinaigre|moutarde|fond de veau|concentre de tomate|coulis de tomate|liquid smoke",
  oil:"oil|olive oil spray|oil spray|peanut oil|neutral oil|grapeseed oil|avocado oil|rice bran oil|mustard oil|chilli oil|garlic oil|truffle oil|lard|shortening|cooking spray|dripping|huile|huile d'olive|saindoux",
  spices:"nutmeg|ground nutmeg|cardamom|green cardamom|black cardamom|clove|cloves|ground clove|star anise|aniseed|sumac|fenugreek|dried fenugreek|amchur|asafoetida|hing|saffron|allspice|ground ginger|ginger powder|garlic powder|garlic salt|garlic granules|onion powder|onion salt|celery salt|chilli powder|chili powder|chili flakes|kashmiri chilli powder|chipotle powder|chipotle|ground chilli|dried chilli|dried chili|dried red chilli|cayenne|ground coriander|coriander seed|coriander powder|mustard seed|black mustard seed|yellow mustard seed|mustard powder|fennel seed|fennel powder|ground fennel|caraway|nigella|poppy seed|sesame seed|toasted sesame seed|black sesame|bay lea|dried bay|dried thyme|dried rosemary|dried basil|dried dill|dried mint|dried parsley|dried sage|mixed herbs|italian herbs|italian mixed herbs|dried mixed herbs|herbes de provence|five spice|ras el hanout|baharat|za'atar|zaatar|dukkah|old bay|cajun|creole seasoning|tandoori|curry|vegetable stock cube|chicken stock cube|beef stock cube|stock powder|vegetable stock powder|chicken stock powder|bouquet garni|msg|juniper|annatto|achiote|pul biber|aleppo|sichuan pepper|szechuan|epice|sel de|sel fin|gros sel|poivre|cannelle|noix de muscade|muscade|curcuma|clou de girofle|clous de girofle|safran|piment en poudre|piment d'espelette|sel",
  baking:"cornflour|corn flour|cornstarch|corn starch|potato starch|potato flour|tapioca|arrowroot|almond meal|almond flour|ground almonds|chickpea flour|coconut flour|desiccated coconut|shredded coconut|coconut sugar|cream of tartar|baking soda|bicarbonate|gelatin|gelatine|agar|food colouring|food coloring|vanilla extract|vanilla bean|almond extract|condensed milk|evaporated milk|milk powder|molasses|treacle|cacao|choc chip|chocolate chip|cooking chocolate|baking chocolate|dark chocolate|panko|breadcrumb|bread crumb|yeast flakes|nutritional yeast|farine|sucre|levure|maizena|fecule|chapelure|poudre d'amande|bicarbonate de soude|cocoa powder|custard powder|jelly crystals|pastry flour",
  snacks:"peanut|peanuts|walnut|pecan|pistachio|macadamia|hazelnut|brazil nut|pine nut|cashew|almond|sunflower seed|pumpkin seed|pepita|chia|linseed|flaxseed|sultana|raisins|currants|dried apricot|dried cranberr|dried fruit|prunes|dates|medjool|trail mix|marshmallow|pappadum|papadum|noix|noisette|amande|pignons|cacahuete|raisins secs|gingerbread|rice cake|shortbread|winegum|wine gum|saltines|protein bar",
  drinks:"orange juice|apple juice|cranberry juice|pineapple juice|tomato juice|grape juice|lime cordial|lemon cordial|ginger beer|ginger ale|tonic water|mineral water|jus de|jus d'orange|eau|hot chocolate|drinking chocolate|iced tea|root beer",
  world:"mirin|cooking sake|cooking wine|chinese cooking wine|shaoxing wine|shaohsing wine|shaoxing|shaohsing|rice wine|tamarind|dashi|bonito|kelp|dried kelp|kombu|wakame|seaweed|wasabi|gochugaru|doubanjiang|pixian|doenjang|black bean sauce|black bean paste|preserved black bean|fermented black bean|chilli bean|chilli paste|chili paste|thai roasted chilli paste|thai chilli paste|roasted chilli paste|chipotle in adobo|chipotle chil|adobo|tom yum|laksa|shrimp paste|belacan|kecap|ketjap|palm sugar|fried shallot|crispy shallot|fried onions|taco shell|taco shells|enchilada|masa|hominy|teriyaki|ponzu|tonkatsu|curry sauce|indian pickle|mango chutney|mango pickle|ghochujang|soy|tamari|sauce soja|lait de coco|creme de coco|vermicelles de riz",
  health:"painkiller|pain relief|plaster|lozenge|probiotic|supplement|melatonin|magnesium",
  personal:"face cream|hand cream|shaving|shaving cream|body lotion|hair oil|baby oil|dental",
  household:"skewer|bamboo skewer|wooden skewer|toothpick|kitchen string|kitchen twine|paint|globes|cocktail stick|pastry brush|paintbrush|baking tray|kitchen roll|kitchen towel|tea towel|toothbrush holder",
  liquor:"red wine|white wine|dry white wine|dry red wine|sake|soju|brandy|cognac|sherry|marsala|port wine|vermouth|tequila|liqueur|cointreau|kahlua|bourbon|vin rouge|vin blanc|biere",
  paper:"parchment|baking parchment|kitchen paper|greaseproof" };
for(const a of AISLE_TYPES) if(MORE[a.id]) a.more = MORE[a.id].split("|").map(w => w.endsWith("*") ? { w:w.slice(0, -1) } : { w, whole: w.length <= 6 });
/* of the produce words, the fruit: the thirteen categories keep them apart */
const FRUIT = new Set("apple|banana|orange|orange zest|lemon|lime|lemon juice|lime juice|lemon zest|lime zest|lemon rind|avocado|fruit|berries|berry|grape|mango|pear|kiwi|melon|watermelon|rockmelon|mandarin|clementine|tangerine|grapefruit|strawberr|blueberr|raspberr|blackberr|cranberr|cherry|cherries|peach|nectarine|plum|apricot|pineapple|papaya|pawpaw|lychee|longan|dragonfruit|dragon fruit|passionfruit|pomegranate|fig|figs|persimmon|guava|quince|plantain|pomme|poire|peche|abricot|cerise|fraise|framboise|myrtille|ananas|pasteque|citron|pamplemousse|raisin frais|avocat|coconut|noix de coco".split("|"));

/* the broad category's usual aisle, for a name that matches nothing */
export const CAT_TYPE = { meat:"meat", vegetable:"produce", fruit:"produce", fresh:"dairy", health:"health", asian:"world", alcohol:"liquor" };

const norm = s => " " + String(s || "").toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'").replace(/[^a-z0-9&'-]+/g, " ").replace(/\s+/g, " ").trim() + " ";
/* does `w` start a word in the normalised text `t`? ("oil" starts no word in " toilet paper ", "egg" starts " eggs ") */
const startsWord = (t, w) => t.indexOf(" " + w) >= 0;

/* what a name is, when its last word says it and no longer word covers that: "strawberry jam" is a jam, "sweet chilli sauce" a sauce */
const HEADS = {}; for(const [t, l] of Object.entries({ spreads:"jam|marmalade", drinks:"juice|cordial|tea|squash drink", bakery:"bread|muffin|cake|pie|tart|bun|roll|bagel|croissant|loaf", dairy:"yoghurt|yogurt|milk|cheese|custard|butter|dip",
  sauces:"sauce|stock|broth|gravy|vinegar|dressing|chutney|relish|mayonnaise|mustard|pesto", oil:"oil", canned:"soup", spices:"powder|salt|seasoning|spice|rub", frozen:"sorbet|nuggets", liquor:"cider|liqueur|wine|beer", baking:"flour|sugar|essence|extract",
  snacks:"biscuit|cookie|chips|crisps|cracker|chocolate|bar", breakfast:"cereal|granola|muesli|porridge", pasta:"pasta|noodle|rice", cleaning:"spray|cleaner|wipes", personal:"shampoo|soap|lotion" })) l.split("|").forEach(w => { HEADS[w] = t; });
/* the longest word that starts a word in it: { id, word, last: it reaches the name's last word } */
function longest(t){ let id = "", word = "", last = false;
  const take = (a, w, whole) => { if(w.length <= word.length) return; const re = whole ? new RegExp(" " + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?:e?s|x)? ").exec(t) : null, i = whole ? (re ? re.index : -1) : t.indexOf(" " + w); if(i < 0) return;
    id = a.id; word = w; last = t.indexOf(" ", t.lastIndexOf(" " + w) + 1 + w.length) >= t.length - 1; };
  for(const a of AISLE_TYPES){ for(const w of a.words) take(a, w); for(const x of a.more || []) take(a, x.w, x.whole); }
  return { id, word, last }; }
/* the type of a name. Before a comma, a bracket or an "or" is what it is; the rest says how, or what else would do. */
function best(name){ const whole = norm(name); let b = { id:"", word:"", last:false }, t = whole;
  for(const x of [String(name || "").split(/[,(]/)[0].split(/\s(?:or|ou)\s/i)[0], String(name || "").split(/[,(]/)[0], name]){ t = norm(x); b = longest(t); if(b.id) break; }
  const end = t.trim().split(" ").pop() || "", h = HEADS[end] || HEADS[end.replace(/s$/, "")]; if(h && !b.last) b = { id:h, word:end, last:true };
  if(/ frozen /.test(whole)) return { id:"frozen", word:"frozen" };
  if(b.id === "produce" || b.id === "meat"){ if(/ (canned|tinned) /.test(whole)) return { id:"canned", word:"canned" };
    if(b.id === "produce" && / (dried|ground|powdered) /.test(t)) return { id: FRUIT.has(b.word) ? "snacks" : "spices", word:"dried" }; }
  return b; }
export function aisleTypeOf(name){ return best(name).id; }
export function isFruit(name){ const b = best(name); return b.id === "produce" && FRUIT.has(b.word); }

/* one line of a map, as typed or read from a sign: "Aisle 5 — Pasta, rice & sauces" → { n:"5", t:"Pasta, rice & sauces" } */
export function parseAisleLine(line){ let s = String(line || "").trim(); if(!s) return null;
  let n = ""; const m = s.match(/^(?:aisle\s*)?([0-9]{1,3}[a-z]?)\b[\s.:·—–-]*/i);
  if(m){ n = m[1].toUpperCase(); s = s.slice(m[0].length).trim(); }
  s = s.replace(/^aisle\b[\s.:·—–-]*/i, "").trim();
  if(!s) return null;
  return { n, t:s.slice(0, 80) }; }

/* the map's aisles, each with the types and words its sign names */
export function mapAisles(aisles){ return (Array.isArray(aisles) ? aisles : []).filter(a => a && a.t).map(a => {
  const parts = String(a.t).toLowerCase().split(/,|&|\/|\+|\band\b|·|;/).map(x => x.trim()).filter(Boolean);
  const types = new Set(parts.map(aisleTypeOf).filter(Boolean)); const whole = aisleTypeOf(a.t); if(whole) types.add(whole);
  return { n:a.n || "", t:a.t, types, parts }; }); }

/* where an item goes in a mapped shop: the index of the first aisle that names its type — or, failing that, a word of its
   name, or its broad category's usual type — and -1 when the map cannot place it */
export function mapRank(mapped, name, cat){ if(!mapped || !mapped.length) return -1;
  const ty = aisleTypeOf(name);
  if(ty){ const i = mapped.findIndex(a => a.types.has(ty)); if(i >= 0) return i; }
  const t = norm(name);
  const j = mapped.findIndex(a => a.parts.some(p => p.length > 2 && startsWord(t, p)));
  if(j >= 0) return j;
  const ct = CAT_TYPE[cat]; if(ct){ const k = mapped.findIndex(a => a.types.has(ct)); if(k >= 0) return k; }
  return -1; }
