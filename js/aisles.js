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
  health:"protein powder|painkiller|pain relief|plaster|lozenge|probiotic|supplement|melatonin|magnesium",
  personal:"face cream|hand cream|shaving|shaving cream|body lotion|hair oil|baby oil|dental",
  household:"skewer|bamboo skewer|wooden skewer|toothpick|kitchen string|kitchen twine|paint|globes|cocktail stick|pastry brush|paintbrush|baking tray|kitchen roll|kitchen towel|tea towel|toothbrush holder",
  liquor:"red wine|white wine|dry white wine|dry red wine|sake|soju|brandy|cognac|sherry|marsala|port wine|vermouth|tequila|liqueur|cointreau|kahlua|bourbon|vin rouge|vin blanc|biere",
  cleaning:"dish soap|dish detergent|dishwashing liquid",
  paper:"glad wrap|parchment|baking parchment|kitchen paper|greaseproof" };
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

/* v4.12 (O's photos of the aisle guide at Coles Victoria Gardens): a shop's AISLE GUIDE hangs at the end of an aisle and lists about a hundred products, each with
   its aisle. It is finer than a type: juice is aisle 2 and soft drinks 4, both "drinks". So each type has its KINDS, named as such guides name them, and a name goes to its
   kind's aisle first. A type's first kind is what a name of it is when no word says more; `near` is where to look when a guide does not name the kind.
   Written for the wording on Coles' guide; another chain's own words are found by the same rule, the longest word that starts a word in the name. */
const KINDS = {
  bakery:   { bread:"" },
  frozen:   { frozen:"", icecream:"ice cream|icecream|ice-cream|icy pole|ice block|gelato|sorbet", cones:"ice cream cone|waffle cone|cones" },
  dairy:    { dairy:"", egg:"egg|eggs", longlife:"soy milk|almond milk|oat milk|rice milk|long life|longlife|uht" },
  breakfast:{ cereal:"", oats:"oats|rolled oats|porridge", longlife:"long life milk|longlife milk|uht" },
  spreads:  { spreads:"", honey:"honey", jam:"jam|marmalade|conserve", peanutbutter:"peanut butter|almond butter|cashew butter|nut butter", maple:"maple syrup|pancake syrup", golden:"golden syrup|treacle" },
  pasta:    { pasta:"", rice:"rice|basmati|jasmine|arborio|risotto", noodles:"noodle|noodles|ramen|udon|soba|vermicelli|rice noodle|rice noodles", polenta:"polenta" },
  canned:   { canveg:"", beans:"baked beans", canfish:"tuna|sardine|sardines|anchov|canned fish|tinned fish|canned salmon|tinned salmon|fish", canfruit:"canned fruit|tinned fruit|fruit|peach|pear|pineapple|apricot|lychee|mango", soup:"soup|minestrone", pickled:"pickled|gherkin|cornichon|dill pickle|sauerkraut|caper" },
  sauces:   { sauces:"", mayo:"mayonnaise|mayo|aioli", dressing:"dressing|vinaigrette", pastasauce:"pasta sauce|pasta sauces|bolognese sauce|pasta bake", pesto:"pesto", stock:"gravy|stock|broth|bouillon", vinegar:"vinegar|balsamic" },
  oil:      { oils:"" },
  spices:   { spices:"", salt:"salt|pepper|black pepper", stock:"stock cube|stock powder|vegetable stock powder|chicken stock powder|vegetable stock cube|chicken stock cube|beef stock cube" },
  baking:   { baking:"", flour:"flour", sugar:"sugar|brown sugar|caster sugar|stevia", yeast:"yeast", cocoa:"cocoa|cacao", cakemix:"cake mix|brownie mix|muffin mix", cornflour:"cornflour|corn flour|cornstarch|corn starch", crumbs:"breadcrumb|bread crumb|panko", jelly:"jelly", pancake:"pancake mix|pancake shake", golden:"treacle|molasses", topping:"topping" },
  snacks:   { snacks:"", chips:"chips|crisps|corn chips|pretzel", crackers:"cracker|crackers|savoury biscuit|biscuits savoury", ricecrackers:"rice cracker|rice crackers|rice cake|corn thin", biscuits:"biscuit|biscuits|cookie|tim tam|shortbread|gingerbread", chocolate:"chocolate", gum:"gum|chewing gum|mints", lollies:"lollies|lolly|confectionery|marshmallow|wine gum|winegum",
              bars:"muesli bar|muesli bars|protein bar|nut bar|snack bar|lunchbox", popcorn:"popcorn", nuts:"nut|nuts|almond|almonds|cashew|cashews|peanut|peanuts|walnut|pecan|pistachio|macadamia|hazelnut|pine nut|brazil nut|trail mix|seed", driedfruit:"dried|sultana|raisin|currants|prune|dates|medjool|cranberr" },
  drinks:   { drinks:"", water:"water|coconut water", mineral:"mineral water|sparkling water|soda water|sparkling", soft:"soft drink|soft drinks|coke|cola|coca cola|pepsi|lemonade|ginger beer|ginger ale|tonic|tonic water|soda|fanta|sprite", juice:"juice|orange juice|apple juice", cordial:"cordial", energy:"energy drink|red bull", sports:"sports drink|gatorade|powerade", coffee:"coffee|milo|hot chocolate|drinking chocolate", tea:"tea|green tea|chai" },
  world:    { asian:"", mexican:"mexican|taco|enchilada|tortilla chips|chipotle|adobo|masa|hominy", indian:"indian|pappadum|papadum|chutney|mango pickle|curry paste|curry sauce|tandoori", imported:"international" },
  health:   { medicinal:"", vitamins:"vitamin|vitamins|supplement|fish oil|probiotic|magnesium|melatonin", bandaid:"band aid|bandaid|band-aid|bandage|plaster|first aid", healthfood:"health food|gluten free|protein powder" },
  personal: { beauty:"", hair:"shampoo|conditioner|hair|hair care", soap:"soap|body wash|bodywash|shower gel", handwash:"hand wash|handwash", deodorant:"deodorant", teeth:"toothpaste|toothbrush|floss|dental", mouthwash:"mouthwash|mouth wash", shaving:"razor|razors|shaving", skin:"skincare|skin care|moisturiser|lotion|face cream|hand cream|sunscreen", makeup:"make up|makeup|cosmetic|cosmetics|mascara|lipstick" },
  baby:     { baby:"", babyfood:"baby food|formula", nappies:"nappies|nappy|baby wipes|wipes" },
  cleaning: { cleaning:"", laundry:"laundry|washing powder|washing liquid|fabric softener|detergent|stain remover", dishes:"dishwashing|dishwasher|dish detergent|dish soap|rinse aid", freshener:"air freshener", toiletclean:"toilet cleaner|toilet cleaning|toilet clean", pest:"fly spray|insect spray|insect|pest|mosquito|ant bait|mouse trap", gloves:"glove|gloves|rubber gloves" },
  paper:    { foil:"", toiletpaper:"toilet paper|toilet roll", tissues:"tissue|tissues", towels:"paper towel|paper towels|kitchen towel|kitchen roll|kitchen paper", bags:"garbage bag|garbage bags|bin bag|bin bags|bin liner|rubbish bag", napkins:"napkin|napkins|serviette|serviettes", plates:"paper plate|paper cup" },
  pet:      { pet:"", dog:"dog|puppy", cat:"cat|kitty|kitten", bird:"bird|bird seed" },
  household:{ homewares:"", batteries:"battery|batteries", bulbs:"light bulb|light bulbs|globe|globes", electrical:"electrical|power board|extension lead", cookware:"cookware|kitchenware|baking tray|frying pan|saucepan", party:"party|candle|candles|balloon", stationery:"stationery|pens|pencil|notebook|envelope|glue|sticky tape|tape|wrapping paper|batteries aa", toothpicks:"toothpick|toothpicks|skewer|cocktail stick",
              garden:"garden|gardening|potting mix|fertiliser", bbq:"bbq|barbecue|picnic|charcoal|firelighter|matches", sewing:"sewing|needle|thread", magazines:"magazine|magazines|newspaper", socks:"sock|socks|hosiery|stockings|tights|underwear" } };
const NEAR = { cones:"topping", longlife:"cereal", oats:"cereal", honey:"spreads", jam:"spreads", peanutbutter:"spreads", maple:"golden honey spreads", golden:"maple honey", rice:"pasta", noodles:"asian pasta", polenta:"pasta flour", beans:"canveg", canfish:"canveg", canfruit:"canveg", soup:"canveg", pickled:"canveg sauces",
  mayo:"dressing sauces", dressing:"mayo sauces", pastasauce:"pasta sauces", pesto:"pastasauce pasta", stock:"soup sauces", vinegar:"oils sauces", oils:"vinegar", salt:"spices", flour:"baking", sugar:"baking", yeast:"baking flour", cocoa:"baking", cakemix:"baking flour", cornflour:"flour baking", crumbs:"baking", jelly:"topping baking", pancake:"cakemix baking", topping:"cones baking",
  chips:"snacks", crackers:"ricecrackers biscuits snacks", ricecrackers:"crackers snacks", biscuits:"crackers snacks", chocolate:"lollies snacks", gum:"lollies chocolate", lollies:"chocolate gum snacks", bars:"biscuits snacks", popcorn:"chips snacks", nuts:"driedfruit snacks", driedfruit:"nuts snacks",
  water:"mineral soft drinks", mineral:"water soft drinks", soft:"drinks", juice:"drinks", cordial:"juice soft drinks", energy:"soft drinks", sports:"energy soft drinks", coffee:"tea", tea:"coffee", mexican:"imported asian", indian:"imported asian", asian:"imported indian", imported:"asian", medicinal:"bandaid beauty", vitamins:"healthfood medicinal", bandaid:"medicinal", healthfood:"vitamins",
  hair:"beauty", soap:"handwash beauty", handwash:"soap beauty", deodorant:"beauty", teeth:"mouthwash beauty", mouthwash:"teeth beauty", shaving:"beauty", skin:"beauty makeup", makeup:"beauty skin", beauty:"skin makeup hair", babyfood:"baby", nappies:"baby", dishes:"cleaning", laundry:"cleaning", freshener:"cleaning", toiletclean:"cleaning", pest:"cleaning garden", gloves:"cleaning",
  toiletpaper:"tissues", tissues:"toiletpaper", towels:"toiletpaper tissues", bags:"foil", napkins:"party towels", plates:"party napkins", foil:"bags", dog:"pet", cat:"pet", bird:"pet", pet:"dog cat", batteries:"electrical bulbs", bulbs:"electrical batteries", electrical:"batteries bulbs", cookware:"homewares", homewares:"cookware", party:"plates stationery", toothpicks:"party homewares", bbq:"garden" };
/* headings that two words in them would send elsewhere, whole as a guide prints them */
const HEADINGS = { "asian":"asian", "asian foods":"asian", "health & beauty":"beauty", "medicinal & health":"medicinal", "medicinal":"medicinal", "health foods":"healthfood", "health food":"healthfood", "foil & wrap":"foil", "foil & wraps":"foil", "gravy & stock":"stock", "stock & gravy":"stock", "salt & pepper":"salt", "herbs & spices":"spices", "spices & herbs":"spices", "dried fruit & nuts":"driedfruit nuts", "bbq & picnic":"bbq",
  "hosiery underwear & socks":"socks", "hosiery underwear & so":"socks", "baby":"baby", "party":"party", "drinks":"drinks", "snacks":"snacks", "canned veg":"canveg", "canned vegetables":"canveg", "canned fruit":"canfruit", "canned fish":"canfish", "canned meat":"canfish", "biscuits savoury":"crackers", "biscuits sweet":"biscuits", "ice cream cones":"cones", "chewing gum & mints":"gum",
  "imported international":"imported", "international":"imported", "indian":"indian", "mexican":"mexican", "pet needs":"pet", "pet food":"pet", "toppings":"topping", "homewares":"homewares", "cookware":"cookware", "electrical":"electrical", "soap & body wash":"soap", "shampoo & conditioner":"hair", "salad dressing":"dressing", "sauces & condiments":"sauces", "baking":"baking", "cleaning":"cleaning", "spreads":"spreads", "cereal":"cereal", "make up":"makeup", "band aids":"bandaid" };
const kindWords = {}; for(const [ty, ks] of Object.entries(KINDS)) kindWords[ty] = Object.entries(ks).flatMap(([k, l]) => l ? l.split("|").map(w => ({ k, w })) : []);
const KIND_TYPE = {}; for(const [ty, ks] of Object.entries(KINDS)) for(const k of Object.keys(ks)) if(!KIND_TYPE[k]) KIND_TYPE[k] = ty;
/* the kind of a name: inside its type, the longest word that starts a word in it, else the type's first; with no type, any kind's word */
export function kindOf(name){ const ty = aisleTypeOf(name), t = norm(name); let k = "", n = 0;
  for(const x of ty ? kindWords[ty] || [] : Object.values(kindWords).flat()) if(x.w.length > n && startsWord(t, x.w)){ k = x.k; n = x.w.length; }
  return k || (KINDS[ty] ? Object.keys(KINDS[ty])[0] : ""); }

/* one line of a map, as typed or read from a sign: "Aisle 5 — Pasta, rice & sauces" → { n:"5", t:"Pasta, rice & sauces" } */
const LINE_MAX = 600;   // a guide's longest aisle has some thirty products (it was 80, for a sign)
export function parseAisleLine(line){ let s = String(line || "").trim(); if(!s) return null;
  let n = ""; const m = s.match(/^(?:aisle\s*)?([0-9]{1,3}[a-z]?)\b[\s.:·—–-]*/i);
  if(m){ n = m[1].toUpperCase(); s = s.slice(m[0].length).trim(); }
  s = s.replace(/^aisle\b[\s.:·—–-]*/i, "").trim();
  if(!s) return null;
  return { n, t:s.slice(0, LINE_MAX) }; }

/* the kinds a heading names: whole as a guide prints it, else each of its parts */
const plainHead = x => String(x || "").toLowerCase().replace(/\s+[-–—]\s+/g, " ").replace(/\band\b/g, "&").replace(/[^a-z0-9&' ]+/g, " ").replace(/\s+/g, " ").trim();
function headKinds(h){ const x = plainHead(h); if(HEADINGS[x]) return HEADINGS[x].split(" "); return x.split(/[&\/+]/).map(y => HEADINGS[y.trim()] || kindOf(y)).join(" ").split(" ").filter(Boolean); }

/* the map's aisles, each with the types, the kinds and the words its sign names. guide: a whole guide, not signs: it is complete, so what it does not name is a fresh
   counter or a fridge; and with so many products in one aisle, a type belongs where most of its products are */
export function mapAisles(aisles, guide){ const out = (Array.isArray(aisles) ? aisles : []).filter(a => a && a.t).map(a => {
  const parts = String(a.t).toLowerCase().split(/,|&|\/|\+|\band\b|·|;/).map(x => x.trim()).filter(Boolean), kinds = String(a.t).split(/[,;·]/).flatMap(headKinds);
  const types = new Set(parts.map(aisleTypeOf).filter(Boolean)); const whole = aisleTypeOf(a.t); if(whole) types.add(whole);
  return { n:a.n || "", t:a.t, types, parts, kinds:new Set(kinds), much:kinds.reduce((o, k) => { const y = KIND_TYPE[k]; o[y] = (o[y] || 0) + 1; return o; }, {}) }; });
  out.guide = !!guide; return out; }

/* on a guide, what is picked up at a fresh counter: meat, vegetables and fruit as they were put on the list, unless the name says it comes in a tin, a bag or a jar */
const COUNTER = new Set(["meat", "vegetable", "fruit"]), FRIDGE = new Set(["produce", "meat", "deli", "dairy"]);
function atCounter(name, cat, ty){ return COUNTER.has(cat) && (!ty || ty === "produce" || ty === "meat" || (ty === "canned" && !/ (canned|tinned|baked|tin|can) /.test(norm(name)))); }

/* where an item goes in a mapped shop: the index of the first aisle that names its kind, or a kind like it, or its type — or, failing that, a word of its
   name, or its broad category's usual type — and -1 when the map cannot place it */
export function mapRank(mapped, name, cat){ if(!mapped || !mapped.length) return -1;
  const ty = aisleTypeOf(name); if(mapped.guide && atCounter(name, cat, ty)) return -1;
  const kds = (HEADINGS[plainHead(name)] || kindOf(name)).split(" "); for(const k of kds.concat(kds.flatMap(x => (NEAR[x] || "").split(" "))).filter(Boolean)){ const i = mapped.findIndex(a => a.kinds.has(k)); if(i >= 0) return i; }
  if(ty && mapped.guide && FRIDGE.has(ty)) return -1; if(ty && mapped.guide){ let i = -1, n = 0; mapped.forEach((a, j) => { if((a.much[ty] || 0) > n){ n = a.much[ty]; i = j; } }); if(i >= 0) return i; }
  else if(ty){ const i = mapped.findIndex(a => a.types.has(ty)); if(i >= 0) return i; }
  const t = norm(name);
  const j = mapped.findIndex(a => a.parts.some(p => p.length > 2 && startsWord(t, p)));
  if(j >= 0) return j; if(mapped.guide) return -1;
  const ct = CAT_TYPE[cat]; if(ct){ const k = mapped.findIndex(a => a.types.has(ct)); if(k >= 0) return k; }
  return -1; }

/* a guide read from a photo, joined to the lines there are: rows [product, aisle]. Each product joins the line with its aisle's number; one that stood on another line moves
   (the newest photo is what the shop says now); a new aisle takes its place by number, when the numbered lines are in order, else the end. One with no number is not put anywhere: its name
   comes back in `lost`, unless a line has it already (the other photo, without the glare). */
export function guideJoin(text, rows){ const key = x => plainHead(x), num = n => parseInt(n, 10) || 0, lines = String(text || "").split(/\n+/).map(parseAisleLine).filter(Boolean).map(l => ({ n:l.n, l:l.t.split(/\s*,\s*/).filter(Boolean) }));
  let added = 0, moved = 0; const lost = [], has = k => lines.some(l => l.l.some(x => key(x) === k));
  for(const [p, n0] of rows || []){ const name = String(p || "").replace(/\s*,\s*/g, " ").trim(), k = key(name), n = String(n0 || "").toUpperCase(); if(!k) continue;
    if(!n){ lost.push(name); continue; }
    let at = lines.find(l => l.n === n); if(at && at.l.some(x => key(x) === k)) continue;
    let was = false; for(const l of lines){ const i = l.l.findIndex(x => key(x) === k); if(i >= 0){ l.l.splice(i, 1); was = true; } }
    if(!at){ at = { n, l:[] }; const N = lines.filter(l => l.n), sorted = N.every((l, i) => !i || num(N[i - 1].n) <= num(l.n)), i = sorted ? lines.findIndex(l => l.n && num(l.n) > num(n)) : -1; if(i >= 0) lines.splice(i, 0, at); else lines.push(at); }
    at.l.push(name); if(was) moved++; else added++; }
  const left = lines.filter(l => l.l.length);
  return { text:left.map(l => (l.n ? l.n + " " : "") + l.l.join(", ")).join("\n"), aisles:left.filter(l => l.n).length, products:left.reduce((a, l) => a + (l.n ? l.l.length : 0), 0), added, moved, lost:lost.filter(x => !has(key(x))) }; }
