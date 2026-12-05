import { aisleOf, canonicalName } from './ingredients';

export interface SubstitutionOption {
  name: string;
  ratio: string;
  note: string;
  tag?: 'Best match' | 'Pantry staple' | 'Lighter' | 'Vegan';
}

type SubRule = {
  match: RegExp;
  options: [SubstitutionOption, SubstitutionOption, SubstitutionOption];
};

const SUB_RULES: SubRule[] = [
  // ---- Dairy & Paneer ----
  {
    match: /\bpaneer\b/i,
    options: [
      { name: 'Extra-firm tofu (pressed)', ratio: '1:1', note: 'Press 15 min and pan-sear for the same firm bite.', tag: 'Vegan' },
      { name: 'Halloumi cheese', ratio: '1:1', note: 'Salty and squeaky — soak 10 min in warm water to cut salt.', tag: 'Best match' },
      { name: 'Queso fresco or ricotta salata', ratio: '1:1', note: 'Mild, non-melting fresh cheese; add gently at the end.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\bghee\b/i,
    options: [
      { name: 'Unsalted butter', ratio: '1:1', note: 'Same rich flavor; watch heat slightly so milk solids don’t brown too fast.', tag: 'Best match' },
      { name: 'Refined avocado oil', ratio: '1:1', note: 'High smoke point for tadka and roasting with neutral taste.', tag: 'Vegan' },
      { name: 'Extra-virgin olive oil', ratio: '1:1', note: 'Great for sabzis and dals on medium heat.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(heavy cream|fresh cream|malai|whipping cream|cream)\b/i,
    options: [
      { name: 'Cashew cream (soaked & blended)', ratio: '1:1', note: 'Gives the exact velvety restaurant-style gravy richness.', tag: 'Best match' },
      { name: 'Full-fat coconut milk', ratio: '1:1', note: 'Rich and silky; works especially well in curries and soups.', tag: 'Vegan' },
      { name: 'Greek yogurt + 1 tsp milk', ratio: '3/4 cup per 1 cup', note: 'Whisk smooth and stir in off-heat so it won’t split.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(curd|dahi|yogurt|yoghurt)\b/i,
    options: [
      { name: 'Greek yogurt (thinned slightly)', ratio: '1:1', note: 'Whisk with a splash of water for smooth marinade or curry base.', tag: 'Best match' },
      { name: 'Sour cream', ratio: '1:1', note: 'Rich tang for marinades, dips, and gravies.', tag: 'Pantry staple' },
      { name: 'Unsweetened coconut or almond yogurt', ratio: '1:1', note: 'Add a squeeze of lemon if mild; dairy-free swap.', tag: 'Vegan' },
    ],
  },
  {
    match: /\bbutter\b/i,
    options: [
      { name: 'Ghee', ratio: '1:1', note: 'Richer, nuttier flavor and higher smoke point.', tag: 'Best match' },
      { name: 'Olive oil', ratio: '3/4 tbsp per 1 tbsp', note: 'Great for sautéing, pasta, and roasting.', tag: 'Lighter' },
      { name: 'Refined avocado oil', ratio: '3/4 tbsp per 1 tbsp', note: 'Neutral flavor for baking or pan-frying.', tag: 'Vegan' },
    ],
  },
  {
    match: /\b(milk|whole milk)\b/i,
    options: [
      { name: 'Oat milk (unsweetened)', ratio: '1:1', note: 'Creamiest plant milk for sauces, kheer, and baking.', tag: 'Best match' },
      { name: 'Almond or soy milk', ratio: '1:1', note: 'Neutral and light; works in batters and curries.', tag: 'Vegan' },
      { name: 'Water + 2 tbsp cream or yogurt', ratio: '1:1 total', note: 'Quick kitchen fallback when out of fresh milk.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(khoya|mawa)\b/i,
    options: [
      { name: 'Milk powder + warm milk + ghee', ratio: '1 cup powder + 1/4 cup milk', note: 'Cook 3 min until thick — classic instant khoya.', tag: 'Best match' },
      { name: 'Whole-milk ricotta (cooked down)', ratio: '1.25:1', note: 'Sauté in 1 tsp ghee until moisture evaporates.', tag: 'Pantry staple' },
      { name: 'Sweetened condensed milk (reduce sugar)', ratio: '3/4 cup per 1 cup', note: 'Adds richness to halwa and desserts; cut added sugar.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(feta|goat cheese)\b/i,
    options: [
      { name: 'Ricotta salata or cotija', ratio: '1:1', note: 'Crumbly and tangy with similar salty finish.', tag: 'Best match' },
      { name: 'Crumbled paneer + pinch of salt & lemon', ratio: '1:1', note: 'Mild, fresh, and holds shape in salads and bakes.', tag: 'Pantry staple' },
      { name: 'Cream cheese (small dollops)', ratio: '3/4:1', note: 'Gives creamy tang in warm dishes and toasts.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(parmesan|parmigiano)\b/i,
    options: [
      { name: 'Pecorino Romano', ratio: '3/4:1', note: 'Sharper and saltier; use slightly less.', tag: 'Best match' },
      { name: 'Aged white cheddar or Asiago', ratio: '1:1', note: 'Nutty savory depth for pastas and bakes.', tag: 'Pantry staple' },
      { name: 'Nutritional yeast + pinch of salt', ratio: '1 tbsp per 2 tbsp', note: 'Cheesy umami finish without dairy.', tag: 'Vegan' },
    ],
  },
  {
    match: /\b(mozzarella|cheddar|gouda|cheese)\b/i,
    options: [
      { name: 'Monterey Jack or Provolone', ratio: '1:1', note: 'Smooth, mild melt for sandwiches, pastas, and bakes.', tag: 'Best match' },
      { name: 'Sharp cheddar', ratio: '1:1', note: 'Bolder flavor; melts nicely when freshly grated.', tag: 'Pantry staple' },
      { name: 'Grated paneer + pinch of salt', ratio: '1:1', note: 'Won’t stretch-melt, but adds rich dairy body.', tag: 'Lighter' },
    ],
  },

  // ---- Indian Spices & Aromatics ----
  {
    match: /\b(amchur|amchoor|dry mango)\b/i,
    options: [
      { name: 'Fresh lemon or lime juice', ratio: '1 tbsp per 1 tsp amchur', note: 'Add off the heat at the end for bright tang.', tag: 'Best match' },
      { name: 'Chaat masala', ratio: '1:1', note: 'Already contains amchur; reduce salt slightly.', tag: 'Pantry staple' },
      { name: 'Tamarind paste', ratio: '1/2 tsp per 1 tsp amchur', note: 'Deeper fruity sourness, great in curries and dals.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(hing|asafoetida)\b/i,
    options: [
      { name: 'Garlic powder + onion powder', ratio: '1/4 tsp each per pinch', note: 'Replicates the savory allium aroma in tadka.', tag: 'Best match' },
      { name: 'Finely minced garlic (1 clove)', ratio: '1 clove per 1/4 tsp', note: 'Sauté gently in ghee/oil at the start of tadka.', tag: 'Pantry staple' },
      { name: 'Omit (add extra cumin seeds)', ratio: '1/4 tsp cumin', note: 'Keeps the dish light and digestion-friendly.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(kasuri methi|dried fenugreek)\b/i,
    options: [
      { name: 'Fresh cilantro + pinch of celery seed', ratio: '1 tbsp per 1 tsp', note: 'Adds herbal lift at the finish.', tag: 'Best match' },
      { name: 'Fresh methi (fenugreek) leaves', ratio: '2 tbsp per 1 tsp dried', note: 'Chop fine and sauté 2 min before finishing.', tag: 'Best match' },
      { name: 'Dried oregano or thyme (tiny pinch)', ratio: '1/2 tsp per 1 tsp', note: 'Different profile but adds warm earthy aroma.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(curry leaves|kadi patta)\b/i,
    options: [
      { name: 'Lime zest + fresh basil leaves', ratio: '1/2 tsp zest + 4 leaves', note: 'Captures the citrusy herbal top note in tadka.', tag: 'Best match' },
      { name: 'Bay leaf (tej patta)', ratio: '1 leaf per 8 curry leaves', note: 'Temper in hot oil for subtle aromatic depth.', tag: 'Pantry staple' },
      { name: 'Fresh cilantro stems (chopped)', ratio: '1 tbsp per sprig', note: 'Gives bright aroma when tempered briefly.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(kashmiri|red chilli powder|chili powder|paprika)\b/i,
    options: [
      { name: 'Sweet paprika + pinch of cayenne', ratio: '1 tsp paprika + 1/8 tsp cayenne', note: 'Matches Kashmiri chilli’s vibrant red color and mild heat.', tag: 'Best match' },
      { name: 'Smoked paprika', ratio: '1:1', note: 'Adds rich color with a gentle smoky warmth.', tag: 'Pantry staple' },
      { name: 'Crushed red pepper flakes', ratio: '1/2 tsp per 1 tsp', note: 'Adds clean heat without heavy color.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(garam masala)\b/i,
    options: [
      { name: 'Cumin + coriander + pinch of cinnamon & clove', ratio: '1/2 + 1/2 + pinch per 1 tsp', note: 'Instant homemade warm spice blend.', tag: 'Best match' },
      { name: 'Kitchen King or curry powder', ratio: '1:1', note: 'Slightly earthier, works well in sabzis and dals.', tag: 'Pantry staple' },
      { name: 'Chaat masala (at finish)', ratio: '3/4:1', note: 'Adds tangy spice; cut salt slightly.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(chaat masala)\b/i,
    options: [
      { name: 'Amchur + roasted cumin + black salt', ratio: '1/2 + 1/4 + 1/4 tsp', note: 'Recreates the exact tangy-savory zing.', tag: 'Best match' },
      { name: 'Lemon juice + cumin powder + salt', ratio: '1 tsp + 1/4 tsp + pinch', note: 'Fresh tangy lift for chaats and snacks.', tag: 'Pantry staple' },
      { name: 'Tajín or lime-chili seasoning', ratio: '3/4:1', note: 'Bright tangy-salty sprinkle.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(cumin seeds|jeera)\b/i,
    options: [
      { name: 'Ground cumin', ratio: '3/4 tsp per 1 tsp seeds', note: 'Add with ground spices instead of sizzling at the start.', tag: 'Best match' },
      { name: 'Caraway seeds or fennel seeds', ratio: '1:1', note: 'Crackles in oil with a slightly sweeter warmth.', tag: 'Pantry staple' },
      { name: 'Mustard seeds (rai)', ratio: '1:1', note: 'Gives a nutty South Indian-style pop in tadka.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(mustard seeds|rai)\b/i,
    options: [
      { name: 'Cumin seeds (jeera)', ratio: '1:1', note: 'Warm earthy tadka when out of mustard seeds.', tag: 'Best match' },
      { name: 'Yellow mustard seeds', ratio: '1:1', note: 'Milder pop, works identically in tempering.', tag: 'Pantry staple' },
      { name: 'Ajwain (carom seeds)', ratio: '1/2 tsp per 1 tsp', note: 'Bold aromatic pop; use half the amount.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(coriander powder|dhania)\b/i,
    options: [
      { name: 'Cumin powder', ratio: '3/4 tsp per 1 tsp', note: 'Earthier warmth; keeps masala balanced.', tag: 'Best match' },
      { name: 'Garam masala', ratio: '1/2 tsp per 1 tsp', note: 'Richer spiced base; reduce slightly.', tag: 'Pantry staple' },
      { name: 'Fresh cilantro stems (finely minced)', ratio: '1 tbsp per 1 tsp', note: 'Sauté with onion-ginger for fresh coriander aroma.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(turmeric|haldi)\b/i,
    options: [
      { name: 'Saffron strands (soaked in warm water)', ratio: '1 pinch per 1/2 tsp', note: 'Gives golden color with delicate floral aroma.', tag: 'Best match' },
      { name: 'Mild curry powder', ratio: '1:1', note: 'Contains turmeric plus gentle warm spices.', tag: 'Pantry staple' },
      { name: 'Smoked paprika (tiny pinch)', ratio: '1/4 tsp per 1/2 tsp', note: 'Adds warm color if you just want visual richness.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(tamarind|imli)\b/i,
    options: [
      { name: 'Lime juice + pinch of brown sugar/jaggery', ratio: '1 tbsp + 1/2 tsp per 1 tbsp', note: 'Matches tamarind’s sweet-tart tang closely.', tag: 'Best match' },
      { name: 'Amchur (dry mango powder)', ratio: '1 tsp per 1 tbsp paste', note: 'Great in dals, sambar, and chaats.', tag: 'Pantry staple' },
      { name: 'Pomegranate molasses', ratio: '1:1', note: 'Rich, syrupy sweet-sour depth.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(jaggery|gur)\b/i,
    options: [
      { name: 'Dark brown sugar', ratio: '1:1', note: 'Same molasses warmth and caramel sweetness.', tag: 'Best match' },
      { name: 'Coconut sugar', ratio: '1:1', note: 'Unrefined caramel note, melts cleanly.', tag: 'Pantry staple' },
      { name: 'Maple syrup or honey', ratio: '3/4 tbsp per 1 tbsp', note: 'Liquid sweetener — reduce other liquids slightly.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(cardamom|elaichi)\b/i,
    options: [
      { name: 'Cinnamon + pinch of nutmeg', ratio: '1:1', note: 'Warm sweet spice profile for desserts and curries.', tag: 'Best match' },
      { name: 'Ground allspice', ratio: '1/2 tsp per 1 tsp', note: 'Fragrant and cozy in kheer, halwa, and biryani.', tag: 'Pantry staple' },
      { name: 'Vanilla extract (for desserts)', ratio: '1/2 tsp per 2 pods', note: 'Smooth aromatic finish in sweets.', tag: 'Pantry staple' },
    ],
  },

  // ---- Produce & Herbs ----
  {
    match: /\b(cilantro|coriander leaves|dhaniya)\b/i,
    options: [
      { name: 'Flat-leaf parsley + squeeze of lemon', ratio: '1:1', note: 'Fresh green finish without the cilantro bite.', tag: 'Best match' },
      { name: 'Fresh mint leaves (chopped fine)', ratio: '1/2:1', note: 'Cooling, bright garnish for Indian and Mexican dishes.', tag: 'Pantry staple' },
      { name: 'Sliced scallions (green tops)', ratio: '1:1', note: 'Crisp, fresh color and mild onion lift.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(green chilli|green chili|serrano|jalapeno|jalapeño|thai chili)\b/i,
    options: [
      { name: 'Serrano or jalapeño pepper', ratio: '1:1 (adjust seeds)', note: 'Remove seeds for mild heat, keep them for kick.', tag: 'Best match' },
      { name: 'Red pepper flakes', ratio: '1/4 tsp per 1 chilli', note: 'Sizzle briefly in oil for clean heat.', tag: 'Pantry staple' },
      { name: 'Freshly cracked black pepper', ratio: '1/2 tsp per 1 chilli', note: 'Warm gentle heat without chilli burn.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(ginger)\b/i,
    options: [
      { name: 'Ground dried ginger', ratio: '1/4 tsp per 1 tbsp fresh', note: 'Concentrated warmth; add with ground spices.', tag: 'Best match' },
      { name: 'Ginger-garlic paste', ratio: '1:1', note: 'Reduce separate garlic slightly.', tag: 'Pantry staple' },
      { name: 'Galangal or lemon zest', ratio: '1:1', note: 'Bright peppery-citrus lift in Asian and Thai dishes.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(garlic)\b/i,
    options: [
      { name: 'Garlic powder', ratio: '1/4 tsp per 2 cloves', note: 'Mix in with spices so it doesn’t scorch.', tag: 'Best match' },
      { name: 'Shallots or scallions', ratio: '1 tbsp per clove', note: 'Milder, sweeter allium base.', tag: 'Lighter' },
      { name: 'Pinch of hing (asafoetida)', ratio: '1/8 tsp per 2 cloves', note: 'Classic no-garlic Indian swap in hot oil.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(onion|shallot)\b/i,
    options: [
      { name: 'Shallots or red/yellow onion', ratio: '1:1', note: 'Any onion type works; shallots cook slightly faster.', tag: 'Best match' },
      { name: 'Leeks (white & light green parts)', ratio: '1:1', note: 'Sweet, mellow base for soups, pastas, and curries.', tag: 'Lighter' },
      { name: 'Onion powder + pinch of hing', ratio: '1 tbsp powder per 1 medium onion', note: 'Instant savory depth when out of fresh onions.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(tomato|tomatoes)\b/i,
    options: [
      { name: 'Canned crushed tomatoes or passata', ratio: '1/2 cup per 1 medium tomato', note: 'Richer color and faster cook-down.', tag: 'Best match' },
      { name: 'Tomato paste + warm water', ratio: '1 tbsp paste + 3 tbsp water', note: 'Great concentrated masala base.', tag: 'Pantry staple' },
      { name: 'Whisked yogurt + squeeze of lemon', ratio: '1/4 cup per tomato', note: 'Creates tangy no-tomato curry gravy.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(spinach|palak)\b/i,
    options: [
      { name: 'Swiss chard or baby kale', ratio: '1:1', note: 'Remove tough stems and cook 2 min longer.', tag: 'Best match' },
      { name: 'Frozen chopped spinach (thawed & squeezed)', ratio: '1/2 cup per 2 cups fresh', note: 'Super convenient for palak paneer and pastas.', tag: 'Pantry staple' },
      { name: 'Arugula or mustard greens (sarson)', ratio: '1:1', note: 'Adds a pleasant peppery edge.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(cauliflower|gobi)\b/i,
    options: [
      { name: 'Broccoli florets', ratio: '1:1', note: 'Cooks 3–4 min faster; bright green crunch.', tag: 'Best match' },
      { name: 'Romanesco or cabbage wedges', ratio: '1:1', note: 'Holds spices nicely when roasted or pan-cooked.', tag: 'Pantry staple' },
      { name: 'Cubed potatoes or paneer', ratio: '1:1', note: 'Hearty swap in curries and sabzis.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(potato|potatoes|aloo)\b/i,
    options: [
      { name: 'Sweet potato', ratio: '1:1', note: 'Slightly sweeter, cooks a touch faster.', tag: 'Lighter' },
      { name: 'Cauliflower florets', ratio: '1:1', note: 'Lower-carb swap that absorbs masala well.', tag: 'Lighter' },
      { name: 'Yukon Gold / russet / baby potatoes', ratio: '1:1', note: 'Any potato variety works — dice evenly.', tag: 'Best match' },
    ],
  },
  {
    match: /\b(eggplant|brinjal|baingan)\b/i,
    options: [
      { name: 'Zucchini or yellow squash', ratio: '1:1', note: 'Tender and quick-cooking; sear on high heat.', tag: 'Best match' },
      { name: 'Portobello or cremini mushrooms', ratio: '1:1', note: 'Meaty texture that soaks up sauces.', tag: 'Pantry staple' },
      { name: 'Cubed potatoes or cauliflower', ratio: '1:1', note: 'Works well in stuffed or masala gravies.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(okra|bhindi)\b/i,
    options: [
      { name: 'Green beans (cut into 1-inch pieces)', ratio: '1:1', note: 'Crisp-tender and zero mucilage; cooks cleanly.', tag: 'Best match' },
      { name: 'Asparagus spears (cut)', ratio: '1:1', note: 'Quick high-heat sauté with dry spices.', tag: 'Lighter' },
      { name: 'Zucchini batons', ratio: '1:1', note: 'Sauté on high heat so edges caramelize.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(mushroom|shiitake|portobello|cremini)\b/i,
    options: [
      { name: 'Button or baby bella mushrooms', ratio: '1:1', note: 'Direct swap with slightly milder earthiness.', tag: 'Best match' },
      { name: 'Pan-seared tofu or paneer cubes', ratio: '1:1', note: 'Gives the same hearty bite in curries and stir-fries.', tag: 'Pantry staple' },
      { name: 'Roasted eggplant or zucchini', ratio: '1:1', note: 'Tender, juicy swap for pastas and bowls.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(avocado)\b/i,
    options: [
      { name: 'Hummus or tahini drizzle', ratio: '2 tbsp per 1/2 avocado', note: 'Same creamy richness on toast, bowls, and tacos.', tag: 'Best match' },
      { name: 'Greek yogurt or sour cream', ratio: '2 tbsp per 1/2 avocado', note: 'Cool creamy contrast for Mexican dishes.', tag: 'Pantry staple' },
      { name: 'Mashed edamame + olive oil', ratio: '1:1', note: 'Bright green, high-protein creamy spread.', tag: 'Vegan' },
    ],
  },
  {
    match: /\b(lemon|lime)\b/i,
    options: [
      { name: 'Lime or lemon (swap the two)', ratio: '1:1', note: 'Virtually interchangeable in cooking and dressings.', tag: 'Best match' },
      { name: 'Apple cider or white wine vinegar', ratio: '1/2 tbsp per 1 tbsp juice', note: 'Clean acidity for dressings, soups, and dals.', tag: 'Pantry staple' },
      { name: 'Amchur (dry mango powder)', ratio: '1/2 tsp per 1 tbsp juice', note: 'Dry tangy finish for Indian sabzis and chaats.', tag: 'Pantry staple' },
    ],
  },

  // ---- Dals, Legumes, Grains & Flours ----
  {
    match: /\b(toor dal|arhar dal)\b/i,
    options: [
      { name: 'Red lentils (masoor dal)', ratio: '1:1', note: 'Cooks 30% faster and turns equally creamy.', tag: 'Best match' },
      { name: 'Yellow moong dal', ratio: '1:1', note: 'Lighter, gentle flavor; great for tadka and khichdi.', tag: 'Lighter' },
      { name: 'Chana dal (soaked 30 min)', ratio: '1:1', note: 'Nuttier with slightly firmer texture.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(urad dal)\b/i,
    options: [
      { name: 'Yellow moong dal', ratio: '1:1', note: 'Works well in khichdi, dosas, and dals.', tag: 'Best match' },
      { name: 'Chana dal (for tempering)', ratio: '1:1', note: 'Same nutty crunch in South Indian tadka.', tag: 'Pantry staple' },
      { name: 'Red lentils (masoor dal)', ratio: '1:1', note: 'Quick-cooking creamy base.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(chole|chickpea|garbanzo)\b/i,
    options: [
      { name: 'Canned white beans (cannellini)', ratio: '1:1', note: 'Creamy interior that soaks up masala and dressings.', tag: 'Best match' },
      { name: 'Black beans or kidney beans (rajma)', ratio: '1:1', note: 'Hearty protein swap for curries, bowls, and tacos.', tag: 'Pantry staple' },
      { name: 'Green peas + cubed paneer', ratio: '1:1', note: 'Great in North Indian gravies.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(besan|gram flour|chickpea flour)\b/i,
    options: [
      { name: 'Cornstarch + all-purpose flour (1:1)', ratio: '1:1', note: 'Gives crisp coating for pakoras and fritters.', tag: 'Best match' },
      { name: 'Rice flour + pinch of turmeric', ratio: '1:1', note: 'Extra crispy and gluten-free.', tag: 'Lighter' },
      { name: 'Whole wheat flour (atta)', ratio: '1:1', note: 'Works for binding kebabs, parathas, and cheelas.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(basmati|rice|sona masoori)\b/i,
    options: [
      { name: 'Jasmine or long-grain white rice', ratio: '1:1', note: 'Use slightly less water (1.5:1) for fluffy grains.', tag: 'Best match' },
      { name: 'Quinoa', ratio: '1:1', note: 'High-protein grain swap for pulaos and bowls.', tag: 'Lighter' },
      { name: 'Cauliflower rice', ratio: '1.25:1', note: 'Quick 5-min low-carb swap.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(quinoa)\b/i,
    options: [
      { name: 'Couscous or bulgur wheat', ratio: '1:1', note: 'Fluffy, quick-cooking base for bowls and salads.', tag: 'Best match' },
      { name: 'Brown or basmati rice', ratio: '1:1', note: 'Hearty pantry staple swap.', tag: 'Pantry staple' },
      { name: 'Farro or pearl barley', ratio: '1:1', note: 'Chewy, nutty bite in salads and stuffed peppers.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(sabudana|tapioca pearls)\b/i,
    options: [
      { name: 'Thick poha (flattened rice)', ratio: '1:1', note: 'Rinses fast for quick khichdi or crispy cutlets.', tag: 'Best match' },
      { name: 'Sama rice (barnyard millet)', ratio: '1:1', note: 'Light, fasting-friendly grain swap.', tag: 'Lighter' },
      { name: 'Mashed boiled potato + rice flour', ratio: '1:1', note: 'Binds crisp vadas when out of sabudana.', tag: 'Pantry staple' },
    ],
  },

  // ---- Oils, Sauces, Asian & Mediterranean ----
  {
    match: /\b(mustard oil|avocado oil|olive oil|oil)\b/i,
    options: [
      { name: 'Refined avocado oil', ratio: '1:1', note: 'High smoke point and clean neutral flavor.', tag: 'Best match' },
      { name: 'Ghee', ratio: '1:1', note: 'Adds rich Indian aroma to sabzis and dals.', tag: 'Pantry staple' },
      { name: 'Extra-virgin olive oil', ratio: '1:1', note: 'Best for medium-heat cooking and dressings.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(soy sauce|tamari)\b/i,
    options: [
      { name: 'Tamari (gluten-free)', ratio: '1:1', note: 'Richer umami with less sharp saltiness.', tag: 'Best match' },
      { name: 'Coconut aminos + pinch of salt', ratio: '1:1', note: 'Slightly sweeter, soy-free swap.', tag: 'Lighter' },
      { name: 'Miso paste dissolved in warm water', ratio: '1 tsp + 1 tbsp water', note: 'Deep savory umami in stir-fries and soups.', tag: 'Vegan' },
    ],
  },
  {
    match: /\b(tahini)\b/i,
    options: [
      { name: 'Smooth cashew or almond butter', ratio: '1:1', note: 'Creamy, neutral nuttiness for bowls and hummus.', tag: 'Best match' },
      { name: 'Unsweetened peanut butter (thinned)', ratio: '1:1', note: 'Bolder nutty flavor; great in dressings and sauces.', tag: 'Pantry staple' },
      { name: 'Greek yogurt + 1 tsp olive oil', ratio: '1:1', note: 'Light creamy base for sauces and wraps.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(coconut milk)\b/i,
    options: [
      { name: 'Cashew cream (soaked cashews + water)', ratio: '1:1', note: 'Rich, silky curry base without coconut flavor.', tag: 'Best match' },
      { name: 'Heavy cream + splash of water', ratio: '3/4 cup + 1/4 cup', note: 'Luscious texture in curries and soups.', tag: 'Pantry staple' },
      { name: 'Evaporated milk or oat milk', ratio: '1:1', note: 'Lighter creamy body.', tag: 'Lighter' },
    ],
  },
  {
    match: /\b(cashew|kaju)\b/i,
    options: [
      { name: 'Blanched almonds', ratio: '1:1', note: 'Soak in hot water 10 min and blend smooth for gravies.', tag: 'Best match' },
      { name: 'Melon seeds (magaj) or sunflower seeds', ratio: '1:1', note: 'Nut-free restaurant trick for thick, creamy gravies.', tag: 'Vegan' },
      { name: 'Heavy cream (for gravies)', ratio: '2 tbsp per 1/4 cup nuts', note: 'Skip blending and stir in at the end.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(peanut|moongfali)\b/i,
    options: [
      { name: 'Roasted cashews or almonds', ratio: '1:1', note: 'Same crunch in poha, sabudana, and noodles.', tag: 'Best match' },
      { name: 'Toasted sunflower or pumpkin seeds', ratio: '1:1', note: 'Nut-free crunch with great toasted flavor.', tag: 'Vegan' },
      { name: 'Roasted chana dal (dalia)', ratio: '1:1', note: 'Classic South Indian crunch for chutneys and rice.', tag: 'Pantry staple' },
    ],
  },
  {
    match: /\b(pesto)\b/i,
    options: [
      { name: 'Mint-cilantro chutney + olive oil', ratio: '1:1', note: 'Vibrant herby fusion twist on pasta or sandwiches.', tag: 'Best match' },
      { name: 'Olive oil + garlic + chopped spinach/basil', ratio: '1:1', note: 'Quick 2-min fresh herb oil.', tag: 'Pantry staple' },
      { name: 'Zhoug or chimichurri', ratio: '1:1', note: 'Zesty, herbaceous sauce with a subtle kick.', tag: 'Vegan' },
    ],
  },
  {
    match: /\b(eggs?|egg)\b/i,
    options: [
      { name: 'Crumbled firm tofu + pinch of turmeric', ratio: '1/4 cup per egg', note: 'Great savory scramble or fried rice swap.', tag: 'Vegan' },
      { name: 'Chickpea flour (besan) batter', ratio: '3 tbsp + 3 tbsp water per egg', note: 'Makes savory omelettes and binds frittatas.', tag: 'Vegan' },
      { name: 'Flax egg (for baking)', ratio: '1 tbsp ground flax + 3 tbsp water', note: 'Let gel 5 min; binds cookies, cakes, and brownies.', tag: 'Vegan' },
    ],
  },
  {
    match: /\b(tofu)\b/i,
    options: [
      { name: 'Paneer (cubed)', ratio: '1:1', note: 'Richer dairy bite for curries, stir-fries, and mapo.', tag: 'Best match' },
      { name: 'Tempeh or halloumi', ratio: '1:1', note: 'Firm, high-protein sear.', tag: 'Pantry staple' },
      { name: 'Chickpeas or mushrooms', ratio: '1:1', note: 'Hearty plant-based texture in bowls and soups.', tag: 'Vegan' },
    ],
  },
  {
    match: /\b(pasta|spaghetti|penne|rigatoni|tortellini|gnocchi|noodles|soba)\b/i,
    options: [
      { name: 'Any short or long pasta on hand', ratio: '1:1', note: 'Match sauce weight; cook 1 min shy of al dente.', tag: 'Best match' },
      { name: 'Chickpea or red-lentil pasta', ratio: '1:1', note: 'Higher protein and gluten-free.', tag: 'Lighter' },
      { name: 'Rice noodles or udon', ratio: '1:1', note: 'Great for stir-fries, peanut sauces, and broths.', tag: 'Pantry staple' },
    ],
  },
];

/**
 * Returns 3 DoorDash-style replacement options for any ingredient name or recipe line.
 * Instant, offline-safe, vegetarian-friendly, and tailored to Indian + global cooking.
 */
export function getSubstitutions(ingredientText: string): [SubstitutionOption, SubstitutionOption, SubstitutionOption] {
  const clean = canonicalName(ingredientText) || ingredientText.trim();
  const probe = `${clean} ${ingredientText}`.toLowerCase();

  for (const rule of SUB_RULES) {
    if (rule.match.test(probe)) {
      return rule.options;
    }
  }

  // Smart aisle-based fallback so every single ingredient always gets 3 sensible options
  const aisle = aisleOf(clean);
  switch (aisle) {
    case 'Spices & Masalas':
      return [
        { name: 'Garam masala (or curry powder)', ratio: '3/4:1', note: 'Balanced warm spice blend when missing a specific spice.', tag: 'Best match' },
        { name: 'Cumin + coriander powder', ratio: '1:1 mix', note: 'Classic savory backbone for most Indian and Mexican dishes.', tag: 'Pantry staple' },
        { name: 'Freshly cracked black pepper + pinch of salt', ratio: '1/2:1', note: 'Keeps the dish bright and clean without overpowering.', tag: 'Lighter' },
      ];
    case 'Dairy & Eggs':
      return [
        { name: 'Greek yogurt (whisked smooth)', ratio: '1:1', note: 'Creamy tang; add off-heat in hot dishes.', tag: 'Best match' },
        { name: 'Cream cheese or sour cream', ratio: '3/4:1', note: 'Adds rich dairy body to sauces and bakes.', tag: 'Pantry staple' },
        { name: 'Cashew cream or coconut milk', ratio: '1:1', note: 'Silky dairy-free alternative.', tag: 'Vegan' },
      ];
    case 'Fruit & Veg':
    case 'Herbs':
      return [
        { name: 'Zucchini or bell pepper', ratio: '1:1', note: 'Mild, quick-cooking veg that takes on any sauce or spice.', tag: 'Best match' },
        { name: 'Cauliflower or broccoli florets', ratio: '1:1', note: 'Hearty bite that roasts and simmers well.', tag: 'Pantry staple' },
        { name: 'Spinach or green peas', ratio: '1:1', note: 'Adds fresh color and sweetness in the last 3 minutes.', tag: 'Lighter' },
      ];
    case 'Grains, Dals & Flours':
      return [
        { name: 'Red lentils (masoor) or moong dal', ratio: '1:1', note: 'Quick-cooking, mild, and versatile.', tag: 'Best match' },
        { name: 'Basmati rice or quinoa', ratio: '1:1', note: 'Reliable grain base for bowls and one-pot meals.', tag: 'Pantry staple' },
        { name: 'Whole wheat flour (atta) or rice flour', ratio: '1:1', note: 'Useful binder and thickener.', tag: 'Pantry staple' },
      ];
    case 'Oils, Sauces & Condiments':
      return [
        { name: 'Ghee', ratio: '1:1', note: 'Rich flavor and high smoke point.', tag: 'Best match' },
        { name: 'Refined avocado oil', ratio: '1:1', note: 'Neutral high-heat cooking oil.', tag: 'Vegan' },
        { name: 'Extra-virgin olive oil', ratio: '1:1', note: 'Great for sautéing and dressings.', tag: 'Lighter' },
      ];
    case 'Nuts & Sweeteners':
      return [
        { name: 'Roasted cashews or almonds', ratio: '1:1', note: 'Rich crunch or creamy blend when soaked.', tag: 'Best match' },
        { name: 'Dark brown sugar or maple syrup', ratio: '1:1', note: 'Warm caramel sweetness.', tag: 'Pantry staple' },
        { name: 'Toasted sunflower or pumpkin seeds', ratio: '1:1', note: 'Nut-free crunch.', tag: 'Vegan' },
      ];
    default:
      return [
        { name: 'Closest pantry equivalent', ratio: '1:1', note: 'Use a similar flavor/texture staple you already have on hand.', tag: 'Best match' },
        { name: 'Lemon juice + pinch of salt (for brightness)', ratio: 'To taste', note: 'Balances flavor if skipping a specialty condiment.', tag: 'Pantry staple' },
        { name: 'Omit & adjust seasoning at the end', ratio: 'Skip', note: 'Taste before serving and adjust salt, heat, or acid.', tag: 'Lighter' },
      ];
  }
}
