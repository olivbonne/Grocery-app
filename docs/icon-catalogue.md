# Item illustrations — catalogue and backlog

The illustrated tiles (white line drawings on a coloured tile) are being drawn in batches. **The
household's own Regulars come first**; everything else below is the backlog, kept so later batches
have a list to work from.

- **Design canvas:** https://claude.ai/artifact/L5P3LFmXE8r6oYahY8Uzmb (private to the owner). The
  drawings live in its `Illo` component: one 48×48 drawing per item, in three layers (back lines,
  a front shape filled with the tile colour, detail lines on top).
- **Style:** original drawings. The reference was screenshots of another list app's catalogue.
  Only the *item names* and the general style (whole item plus a cut piece, the inside drawn in)
  were taken from them. No drawing was copied.
- **Size rule:** these read at tile size (about 56 px and up). List rows (18 px) keep the simple
  marks, because detail turns to noise at that size.
- **Status (2026-09-28): the catalogue is finished, in v2.06.** 253 drawings (141 since v2.04, 112 new).
  **Every name below is drawn** — the last six (Costume, Hole punch, Reflectors, Table bomb, Toner and Snow
  chains) in v2.27, as simple line drawings made in the repo rather than on the canvas. Items that look the same share one drawing: every
  berry is the berries drawing, every cleaning spray the spray bottle, every tube of cream the cream
  tube. **Every Regular is drawn**, and v2.06 changed none of them. The name map is `DRAW_EXACT` (every
  name below, lower-cased) and then `DRAW_HINTS`, which catches variants such as "Hot dog buns" and
  "Sunflower seeds". Line: clean, by choice. A hand-drawn variant exists as a setting and is off.
- **v4.14 (2027-01-02): 280 drawings.** 32 are new or redrawn (`V414` in `js/data/drawings.js`): the whole thing at the
  back, a cut piece in front. Redrawn: strawberry, pear, mango, peach, watermelon, pineapple, grapes, mushroom, pumpkin,
  potatoes, zucchini, pepper, eggplant, beet, corn, mandarins. Names that had shared one and now have their own: wipes,
  blueberries, raspberries, rocket, bay leaf, cloves, feta, parmesan, yoghurt pot, lollies, sticky notes, peanuts, almonds,
  fettuccine, cocoa, sourdough.
- The ✅ marks below track the reference catalogue's names only. A Regular with a different name
  (Taugeh, Kangkung, Kicap manis…) is drawn but has no row here.

Legend: ✅ drawn · ⬜ not yet. The groups are the reference app's; which categories Market List
itself uses is a separate, open decision.

## Fruit & vegetables
✅ Apples · ✅ Avocado · ✅ Bananas · ✅ Bell pepper · ✅ Broccoli · ✅ Carrots · ✅ Cherries ·
✅ Garlic · ✅ Grapes · ✅ Kiwis · ✅ Lemon · ✅ Mandarins · ✅ Mango · ✅ Mushrooms · ✅ Onions ·
✅ Orange · ✅ Parsley · ✅ Peach · ✅ Pears · ✅ Peas · ✅ Pineapple · ✅ Potatoes · ✅ Pumpkin ·
✅ Scallions · ✅ Spinach · ✅ Strawberries · ✅ Sweet corn · ✅ Tomatoes · ✅ Watermelon · ✅ Zucchini ·
✅ Açaí berries · ✅ Apricot · ✅ Artichokes · ✅ Arugula · ✅ Asparagus · ✅ Basil · ✅ Beets ·
✅ Berries · ✅ Black salsify · ✅ Blackberries · ✅ Blood orange · ✅ Blueberries · ✅ Bok choy ·
✅ Brussels sprouts · ✅ Butternut pumpkin · ✅ Cabbage · ✅ Cauliflower · ✅ Celeriac · ✅ Celery ·
✅ Chanterelles · ✅ Chard · ✅ Cherry tomatoes · ✅ Chestnuts · ✅ Chicory · ✅ Chillies ·
✅ Chinese cabbage · ✅ Chives · ✅ Cilantro · ✅ Clementines · ✅ Coconut · ✅ Cranberries · ✅ Cress ·
✅ Cucumber · ✅ Currants · ✅ Dates · ✅ Dragon fruit · ✅ Eggplant · ✅ Fennel · ✅ Figs · ✅ Fruit ·
✅ Ginger · ✅ Goji berries · ✅ Gooseberries · ✅ Grapefruit · ✅ Guava · ✅ Herbs ·
✅ Hokkaido pumpkin · ✅ Honeydew melon · ✅ Lamb's lettuce · ✅ Leek · ✅ Lemongrass · ✅ Lettuce ·
✅ Lime · ✅ Lychee · ✅ Melon · ✅ Mint · ✅ Mirabelles · ✅ Nectarine · ✅ Olives · ✅ Papaya ·
✅ Parsnips · ✅ Passion fruit · ✅ Pea eggplant · ✅ Prunes · ✅ Purslane · ✅ Quinces · ✅ Radish ·
✅ Raspberries · ✅ Red cabbage · ✅ Rhubarb · ✅ Sage · ✅ Salad · ✅ Savoy cabbage · ✅ Squash ·
✅ Star fruit · ✅ Sun-dried tomatoes · ✅ Sweet potatoes · ✅ Thai basil · ✅ Thyme · ✅ Vegetables ·
✅ Wheatgrass

## Milk & cheese
✅ Cheese · ✅ Eggs · ✅ Milk ·
✅ Blue cheese · ✅ Butter · ✅ Buttermilk · ✅ Cheddar · ✅ Cottage cheese · ✅ Cream ·
✅ Cream cheese · ✅ Crème fraîche · ✅ Feta · ✅ Gorgonzola · ✅ Grated cheese · ✅ Grilled cheese ·
✅ Margarine · ✅ Mascarpone · ✅ Mozzarella · ✅ Parmesan · ✅ Quark · ✅ Ricotta · ✅ Sour cream ·
✅ Soy milk · ✅ Soy yogurt · ✅ Yogurt

## Bread & pastries
✅ Bread ·
✅ Bagels · ✅ Baguette · ✅ Buns · ✅ Crispbread · ✅ Croissant · ✅ Dinner rolls · ✅ Donuts ·
✅ Muffins · ✅ Pancake mix · ✅ Pie · ✅ Pizza dough · ✅ Puff pastry · ✅ Pumpkin pie · ✅ Rolls ·
✅ Scones · ✅ Sliced bread · ✅ Toast · ✅ Tortillas · ✅ Waffles

## Meat & fish
✅ Chicken (drumsticks) · ✅ Fish · ✅ Steak ·
✅ Anchovies · ✅ Bacon · ✅ Beef · ✅ Bratwurst · ✅ Chicken breast · ✅ Chicken thigh · ✅ Cold cuts ·
✅ Game meat · ✅ Ground meat · ✅ Ham · ✅ Hamburger · ✅ Hot dog · ✅ Lamb · ✅ Lobster · ✅ Meat ·
✅ Mussels · ✅ Oysters · ✅ Pork · ✅ Prosciutto · ✅ Salami · ✅ Salmon · ✅ Sausage · ✅ Sausages ·
✅ Shrimp · ✅ Sliced beef · ✅ Tuna · ✅ Turkey · ✅ Turkey breast · ✅ Veal

## Ingredients & spices
✅ Almond extract · ✅ Almonds · ✅ Amaranth · ✅ Anise · ✅ Apple sauce · ✅ Baking powder ·
✅ Baking soda · ✅ Balsamic vinegar · ✅ BBQ sauce · ✅ Beans · ✅ Black pepper · ✅ Breadcrumbs ·
✅ Canned tomatoes · ✅ Canola oil · ✅ Capers · ✅ Cashews · ✅ Chutney · ✅ Cinnamon · ✅ Coconut milk ·
✅ Coconut oil · ✅ Coconut water · ✅ Cornbread stuffing · ✅ Cornflour · ✅ Cranberry sauce ·
✅ Curry paste · ✅ Dill · ✅ Dip · ✅ Fish sauce · ✅ Flaxseed · ✅ Food colouring · ✅ Gravy ·
✅ Ground almonds · ✅ Hazelnuts · ✅ Hemp seeds · ✅ Hot sauce · ✅ Icing · ✅ Icing sugar ·
✅ Kaffir lime leaves · ✅ Ketchup · ✅ Kidney beans · ✅ Lentils · ✅ Maple syrup · ✅ Marinade ·
✅ Marjoram · ✅ Mashed potatoes · ✅ Mayonnaise · ✅ Meat spice · ✅ Mustard · ✅ Nutmeg ·
✅ Nutritional yeast · ✅ Nuts · ✅ Oil · ✅ Olive oil · ✅ Oregano · ✅ Oyster sauce · ✅ Paprika ·
✅ Pasta sauce · ✅ Peanut butter · ✅ Peppercorns · ✅ Pesto · ✅ Pine nuts · ✅ Pistachio ·
✅ Pumpkin seeds · ✅ Rosemary · ✅ Rum extract · ✅ Salad dressing · ✅ Salt · ✅ Sea salt ·
✅ Soy sauce · ✅ Sprinkles · ✅ Stock · ✅ Sugar · ✅ Sunflower seeds · ✅ Tahini · ✅ Tamarind paste ·
✅ Tomato purée · ✅ Tomato sauce · ✅ Truffle · ✅ Vanilla · ✅ Vanilla bourbon · ✅ Vegetable broth ·
✅ Vinegar · ✅ Walnuts · ✅ Yeast

## Grain products
✅ Rice · ✅ Noodles ·
✅ Basmati rice · ✅ Cereal · ✅ Chia seeds · ✅ Chickpeas · ✅ Corn flakes · ✅ Couscous · ✅ Flour ·
✅ Fusilli · ✅ Jasmine rice · ✅ Muesli · ✅ Oatmeal · ✅ Pasta · ✅ Penne · ✅ Polenta · ✅ Rice noodles ·
✅ Rice paper · ✅ Risotto rice · ✅ Semolina · ✅ Spaghetti · ✅ Spelt flour · ✅ Spirulina · ✅ Tempeh ·
✅ Tofu · ✅ Tortellini · ✅ Wild rice

## Frozen & convenience
✅ Baked beans · ✅ Burritos · ✅ Chicken wings · ✅ Chinese food · ✅ Dumplings · ✅ Fish sticks ·
✅ French fries · ✅ Frozen vegetables · ✅ Ice cream · ✅ Indian food · ✅ Italian food · ✅ Lasagna ·
✅ Mexican food · ✅ Pizza · ✅ Soup · ✅ Thai food · ✅ TV dinner

## Snacks & sweets
✅ Christmas cookies · ✅ Cookies · ✅ Crackers · ✅ Dessert · ✅ Dried fruit · ✅ Gingerbread · ✅ Honey ·
✅ Jam · ✅ Jello · ✅ Lollipops · ✅ Marshmallows · ✅ Nougat cream · ✅ Panettone · ✅ Peanuts ·
✅ Popcorn · ✅ Pretzels · ✅ Pudding · ✅ Snacks · ✅ Tortilla chips

## Beverages
✅ Red wine (wine) ·
✅ Apple juice · ✅ Beer · ✅ Beverages · ✅ Bottled water · ✅ Champagne · ✅ Cider · ✅ Cigarettes ·
✅ Coffee · ✅ Coffee beans · ✅ Coffee capsules · ✅ Coffee pads · ✅ Cola · ✅ Diet cola · ✅ Diet soda ·
✅ Energy drink · ✅ Fruit juice · ✅ Gin · ✅ Ginger ale · ✅ Herbal tea · ✅ Hot chocolate · ✅ Iced tea ·
✅ Orange juice · ✅ Prosecco · ✅ Punch · ✅ Rum · ✅ Smoothie · ✅ Soda · ✅ Spirits · ✅ Sports drink ·
✅ Tea · ✅ Tonic water · ✅ Vodka · ✅ Water · ✅ Whiskey · ✅ White wine

## Household
✅ Toilet paper ·
✅ Aluminium foil · ✅ Baby food · ✅ Balloons · ✅ Barbecue lighter · ✅ Barbecue tongs ·
✅ Bathroom cleaner · ✅ Batteries · ✅ Bowl · ✅ Candles · ✅ Cap · ✅ Christmas tree candles ·
✅ Christmas tree ornaments · ✅ Cinnamon stars · ✅ Cleaning rags · ✅ Cleaning supplies ·
✅ Cocktail umbrellas · ✅ Cookie cutters · ✅ Costume · ✅ Descaling agent · ✅ Dishwasher salt ·
✅ Dishwasher tabs · ✅ Dishwashing liquid · ✅ Drain cleaner · ✅ Envelopes · ✅ Eraser ·
✅ Fabric softener · ✅ Feather duster · ✅ Flashlight · ✅ Flowers · ✅ Furniture polish ·
✅ Garbage bags · ✅ Gift · ✅ Gift ribbon · ✅ Glass cleaner · ✅ Gloves · ✅ Juicer ·
✅ Laundry detergent · ✅ Light bulb · ✅ Lighter · ✅ Marker · ✅ Multi-purpose cleaner · ✅ Napkins ·
✅ Notepad · ✅ Paper · ✅ Paper towels · ✅ Paperclips · ✅ Parchment paper · ✅ Pastry brush · ✅ Pen ·
✅ Pencil · ✅ Plastic wrap · ✅ Post-its · ✅ Hole punch · ✅ Reflectors · ✅ Rubber gloves · ✅ Scarf ·
✅ Sharpener · ✅ Skewers · ✅ Spatula · ✅ Sponge · ✅ Table bomb · ✅ Tinsel · ✅ Toilet brush ·
✅ Toilet cleaner · ✅ Toner · ✅ Vacuum cleaner bags · ✅ Whisk · ✅ Wool socks · ✅ Wrapping paper

## Care & health
✅ Soap ·
✅ After sun · ✅ Aftershave · ✅ Antiseptic cream · ✅ Bandages · ✅ Band-aids · ✅ Bath essence ·
✅ Bath salt · ✅ Beard oil · ✅ Blister plasters · ✅ Body lotion · ✅ Charcoal tablets ·
✅ Children's face paint · ✅ Compresses · ✅ Conditioner · ✅ Condoms · ✅ Contact lens solution ·
✅ Cooling gel · ✅ Cotton pads · ✅ Cotton swabs · ✅ Cough sweets · ✅ Dental floss · ✅ Deodorant ·
✅ Diapers · ✅ Disinfectant spray · ✅ Eye drops · ✅ Face cream · ✅ Face mask · ✅ Facial tissues ·
✅ Hair gel · ✅ Hair oil · ✅ Hair spray · ✅ Hand cream · ✅ Insect repellent · ✅ Lip balm ·
✅ Lipstick · ✅ Makeup remover · ✅ Mouthwash · ✅ Muscle cream · ✅ Nail file · ✅ Nail polish ·
✅ Nail polish remover · ✅ Nasal ointment · ✅ Ointment · ✅ Pads · ✅ Pain reliever · ✅ Peeling ·
✅ Perfume · ✅ Powder · ✅ Razor · ✅ Razor blades · ✅ Shampoo · ✅ Shaving cream · ✅ Shower gel ·
✅ Sunblock · ✅ Tampons · ✅ Thermometer · ✅ Tissues · ✅ Toothbrush · ✅ Toothpaste · ✅ Tweezers ·
✅ Vitamins · ✅ Wet wipes

## Home & garden
✅ Bolts · ✅ Briquettes · ✅ Brush · ✅ Charcoal · ✅ Dibble · ✅ Fertiliser · ✅ Fir green ·
✅ Flower trowel · ✅ Garden tool · ✅ Gardening gloves · ✅ Grill · ✅ Hedge shears · ✅ Hoe ·
✅ Lawnmower · ✅ Nails · ✅ Parasol · ✅ Pesticides · ✅ Planter box · ✅ Plants · ✅ Pots ·
✅ Potting soil · ✅ Propane · ✅ Road salt · ✅ Seed · ✅ Seedlings · ✅ Seeds · ✅ Snow chains ·
✅ Snow shovel · ✅ Watering can

## Pet supplies
✅ Bird food · ✅ Cat food · ✅ Cat litter · ✅ Cat treats · ✅ Dog food · ✅ Dog treats · ✅ Fish food

## Also drawn, outside the reference list
✅ Dumplings (Asian) · ✅ Toilet rolls (Bulk)
