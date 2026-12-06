import type { Recipe } from '../types/recipe';
import { formatScaledNum, parseIngredientItems } from './scaling';

/**
 * Canonical ingredient names, shared by the Grocery cart and the Kitchen catalog so that
 * "2 medium onions, chopped" in one recipe and "1 onion" in another become the same item.
 */

export type Aisle =
  | 'Fruit & Veg'
  | 'Herbs'
  | 'Dairy & Eggs'
  | 'Spices & Masalas'
  | 'Grains, Dals & Flours'
  | 'Oils, Sauces & Condiments'
  | 'Bakery & Snacks'
  | 'Nuts & Sweeteners'
  | 'Other';

export const AISLES: Aisle[] = [
  'Fruit & Veg',
  'Herbs',
  'Dairy & Eggs',
  'Spices & Masalas',
  'Grains, Dals & Flours',
  'Oils, Sauces & Condiments',
  'Bakery & Snacks',
  'Nuts & Sweeteners',
  'Other',
];

export type GroceryStore = 'trader-joes' | 'indian-store' | 'whole-foods' | 'sprouts';

export interface StoreMeta {
  id: GroceryStore;
  label: string;
  shortLabel: string;
  dotColor: string;
}

export const GROCERY_STORES: StoreMeta[] = [
  { id: 'trader-joes', label: "Trader Joe's", shortLabel: "Trader Joe's", dotColor: '#D93829' },
  { id: 'indian-store', label: 'Indian Store', shortLabel: 'Indian Store', dotColor: '#E07A1F' },
  { id: 'whole-foods', label: 'Whole Foods', shortLabel: 'Whole Foods', dotColor: '#1E7A4C' },
  { id: 'sprouts', label: 'Sprouts', shortLabel: 'Sprouts', dotColor: '#4E8C2F' },
];

export const STORE_BY_ID: Record<GroceryStore, StoreMeta> = Object.fromEntries(
  GROCERY_STORES.map(s => [s.id, s])
) as Record<GroceryStore, StoreMeta>;

/**
 * Store priority rules:
 * 1. Trader Joe's (default for everyday produce, dairy, grains, condiments, basics)
 * 2. Indian Store (Indian spices, dals, flours, paneer, curry leaves, green chilli, Indian veg/snacks)
 * 3. Whole Foods (only specialty/gourmet/artisan items not typically at TJ's or Indian Store)
 * 4. Sprouts (only specialty produce/bulk grains/sprouts/natural-grocer items not typically at TJ's or Indian Store)
 */
const INDIAN_STORE_RE =
  /\b(paneer|khoya|mawa|malai|ghee|hing|asafoetida|kasuri methi|kasturi methi|amchur|amchoor|chaat masala|garam masala|pav bhaji|sambar|rasam|chole masala|biryani masala|tandoori masala|kitchen king|kashmiri|byadgi|guntur|degi|dried red chilli|green chilli|curry leaves|curry leaf|ajwain|carom|fenugreek|methi|mustard seeds?|kalonji|nigella|fennel seeds?|saunf|cumin seeds?|coriander seeds?|shah jeera|poppy seeds?|khus khus|black cardamom|green cardamom|cardamom|star anise|mace|javitri|black salt|kala namak|sendha namak|rock salt|saffron|tamarind|imli|kokum|anardana|toor dal|urad dal|chana dal|moong dal|masoor dal|dal|green moong|black urad|rajma|kala chana|kabuli chana|besan|gram flour|chickpea flour|atta|semolina|rava|sooji|suji|poha|sabudana|sona masoori|idli rice|ponni rice|jowar|bajra|ragi|sattu|vermicelli|seviyan|mustard oil|gingelly|jaggery|gur|rose water|kewra|chutney|papad|sev|papdi|puri|kachori|farsan|pav|murmura|puffed rice|boondi|okra|bhindi|drumstick|lauki|bottle gourd|ridge gourd|bitter gourd|karela|tindora|ivy gourd|ash gourd|gourd|raw mango|raw banana|amla|banana leaf)\b/;

const WHOLE_FOODS_RE =
  /\b(halloumi|mascarpone|gruyere|pecorino|fontina|comte|creme fraiche|miso|mirin|sake|kombu|dashi|nori|doubanjiang|gochujang|hoisin|shaoxing|black vinegar|chinkiang|za'atar|sumac|harissa|pomegranate molasses|preserved lemon|truffle|capers|worcestershire|liquid smoke|tamari|coconut aminos|arrowroot|tapioca|vital wheat gluten|carnaroli|farro|freekeh|polenta|phyllo|filo|puff pastry|lavash|lemongrass|kaffir|galangal|thai basil|shiso|tarragon|chervil|marjoram|fennel bulb|leek|king oyster|shiitake|maitake|chanterelle|enoki|broccolini|kohlrabi|celeriac|parsnip|watercress|endive|radicchio|microgreens)\b/;

const SPROUTS_RE =
  /\b(avocado oil|flax|hemp|buckwheat|amaranth|teff|spelt|kamut|barley|millet|bulgur|wheat berries|sprouts?|alfalfa|pea shoots|daikon|jicama|tomatillo|poblano|anaheim|serrano|habanero|plantain|yuca|taro|dragon fruit|passion fruit|persimmon|starfruit|kumquat|guava|goji|mulberry|cacao nibs|carob|monk fruit|stevia|erythritol|coconut nectar|molasses)\b/;

/** Default store assignment following TJ's → Indian Store → Whole Foods → Sprouts priority. */
export function defaultStoreFor(key: string): GroceryStore {
  const k = key.toLowerCase();
  if (INDIAN_STORE_RE.test(k)) return 'indian-store';
  if (WHOLE_FOODS_RE.test(k)) return 'whole-foods';
  if (SPROUTS_RE.test(k)) return 'sprouts';
  return 'trader-joes';
}

/** Same ingredient, different words → one name */
const SYNONYMS: Array<[RegExp, string]> = [
  [/^(fresh )?(coriander|cilantro)( leaves| sprigs?| sprig)?$|^chopped coriander$|^fresh coriander$/, 'coriander leaves'],
  [/^(hing|asafoetida)$/, 'hing'],
  [/^(kasuri|kasturi) methi( powder)?$|^dry fenugreek leaves$|^dried fenugreek leaves$/, 'kasuri methi'],
  [/^(jeera|cumin)( seeds?)?$/, 'cumin seeds'],
  [/^(ground cumin|cumin powder|roasted cumin powder)$/, 'cumin powder'],
  [/^(ground coriander|coriander powder|dhania powder)$/, 'coriander powder'],
  [/^(haldi|turmeric)( powder)?$/, 'turmeric'],
  [/^(kashmiri )?(red )?chilli powder$|^kashmiri red chilli powder$|^chili powder$/, 'kashmiri red chilli powder'],
  [/^(green chill?ies?|green chill?i|fresh green chill?ies?|green chili peppers?)$/, 'green chilli'],
  [/^(dried |dry )?(kashmiri )?red chill?ies?$|^dried red chill?i$/, 'dried red chilli'],
  [/^(amchur|amchoor)( powder)?$|^dry mango powder$/, 'amchur'],
  [/^(curd|dahi|plain yog(h)?urt|yog(h)?urt)$/, 'curd'],
  [/^greek yog(h)?urt$|^hung curd$/, 'greek yogurt'],
  [/^(extra[- ]virgin |good )?olive oil$/, 'olive oil'],
  [/^(neutral |cooking |vegetable |sunflower |refined )?oil$/, 'cooking oil'],
  [/^(spring onions?|scallions?|green onions?)( greens)?$/, 'spring onion'],
  [/^(black pepper|freshly ground black pepper|black pepper powder|ground black pepper|pepper)$/, 'black pepper'],
  [/^(lemon juice|fresh lemon juice|lemons?)$/, 'lemon'],
  [/^(lime juice|limes?)$/, 'lime'],
  [/^(tomatoes?|chopped tomatoes?|diced tomato(es)?|ripe tomatoes?)$/, 'tomato'],
  [/^(onions?|chopped onion|finely chopped onion|red onions?)$/, 'onion'],
  [/^(potatoes?|boiled potatoes?)$/, 'potato'],
  [/^(eggs?)$/, 'egg'],
  [/^(paneer|firm paneer|low-fat paneer|cottage cheese)$/, 'paneer'],
  [/^(mint|mint leaves|fresh mint|chopped fresh mint)$/, 'mint leaves'],
  [/^(basil|basil leaves|fresh basil)$/, 'basil'],
  [/^(parsley|chopped (fresh )?parsley|fresh parsley)$/, 'parsley'],
  [/^(dill|chopped fresh dill|fresh dill( fronds)?)$/, 'dill'],
  [/^(garlic( cloves?)?)$/, 'garlic'],
  [/^(ginger|grated (fresh )?ginger)$/, 'ginger'],
  [/^(cardamom|green cardamom|cardamom powder|ground cardamom)$/, 'cardamom'],
  [/^(cinnamon|ground cinnamon|cinnamon stick)$/, 'cinnamon'],
  [/^(cornflour|cornstarch|corn starch)$/, 'cornflour'],
  [/^(maida|all-purpose flour|plain flour|flour)$/, 'all-purpose flour'],
  [/^(atta|whole wheat flour)$/, 'whole wheat flour (atta)'],
  [/^(besan|gram flour|chickpea flour)$/, 'besan'],
  [/^(sooji|suji|rava|semolina|fine semolina)$/, 'semolina (rava)'],
  [/^(soy sauce|light soy sauce)$/, 'soy sauce'],
  [/^(ghee|desi ghee)$/, 'ghee'],
  [/^(salt|fine salt|kosher salt|flaky salt|sea salt)$/, 'salt'],
  [/^(fresh cream|cream|heavy cream|double cream)$/, 'fresh cream'],
  [/^(cashews?|cashew nuts?)$/, 'cashews'],
  [/^(curry leaves|curry leaf)$/, 'curry leaves'],
  [/^(bay leaf|bay leaves)$/, 'bay leaf'],
  [/^sev$|^(thin |thick )?sev$/, 'sev'],
  [/^(khasta )?kachori$/, 'kachori'],
  [/^papdi$/, 'papdi'],
  [/^pomegranate( arils?| seeds)?$/, 'pomegranate'],
  [/^(plain )?(whole-milk |full-fat )?(yog(h)?urt|curd|dahi)$/, 'curd'],
  [/^(sweet )?(tamarind|imli)( date)?( chutney)?$|^(sweet|meethi) chutney$/, 'tamarind chutney'],
  [/^(green )?(mint-coriander|coriander-mint|mint|hari) chutney$|^green chutney$/, 'green chutney'],
  [/^kashmiri red chili powder$|^red chili powder$/, 'kashmiri red chilli powder'],
  [/^(puffed rice|murmura|kurmura|mamra)$/, 'puffed rice'],
  [/^(capsicum|bell peppers?|green bell pepper)$/, 'bell pepper'],
  [/^parmesan cheese$/, 'parmesan'],
  [/^mozzarella cheese$/, 'mozzarella'],
  [/^(melted |white )?butter$/, 'butter'],
  [/^refined flour$/, 'all-purpose flour'],
  [/^(castor|caster|white) sugar$/, 'sugar'],
  [/^icing sugar$/, 'powdered sugar'],
  [/^thai basil leaves$/, 'thai basil'],
  [/^dill fronds?$/, 'dill'],
  [/^virgin olive oil$/, 'olive oil'],
  [/^red tomato$/, 'tomato'],
  [/^spring onion (bulb|white|green)s?$/, 'spring onion'],
  [/^tahini paste$/, 'tahini'],
  [/^(slivered )?pistachio( powder)?$/, 'pistachio'],
  [/^white urad dal$/, 'urad dal'],
  [/^sona masuri rice$/, 'sona masoori rice'],
  [/^tukda basmati rice$/, 'basmati rice'],
  [/^upma rawa$/, 'semolina (rava)'],
  [/^vanilla$/, 'vanilla extract'],
  [/^packed fresh coriander$/, 'coriander leaves'],
  [/^packed fresh parsley$/, 'parsley'],
  [/^each chopped fresh mint$/, 'mint leaves'],
  [/^red chili pepper$/, 'dried red chilli'],
];

const JUNK =
  /^(water|ice|if required|optional|as needed|to taste|to .*|chopped|diced|cubed|crushed|grated|cooled.*|cold.*|drained|crumbled|halved.*|cut .*|in .*|added gradually|dry-roasted.*|flash-fried|soaked.*|seeds? (removed|scooped out)|separated.*|sieved.*|smashed|split.*|squeezed.*|strained.*|thawed.*|torn|unpeeled|wilted.*|rehydrated|slices?|pureed|small|large|black|white|green|red|yellow|fresh|or|palm|handful|pinch|each|per .*|masala|herbs?|whole spices?|beech|puy|seared|prepared.*|the .*|pan-fried.*|and|in|%.*|.*\bwater\b(?<!rose water).*|ice.*|slightly.*|rubbed|gravy|sauce|paste|spice|vegetable|th .*|cups? .*|liters? .*|litres? .*|g .*|kombu and|\d.*|cleaned|between palm|thoroughly .*|trimming|white roughly|zest|live charcoal.*|silken|milk infused|puree of .*|reserved .*|coriander stem|diagonally|slit lengthwise|head trimmed|stem trimmed|medium-thick|slab.*|slivered|sprinkle|rinsed .*|bloomed in .*|moisture blotted|green cut into .*|hung|degi|or oil)$/;

const LEAD_NOISE =
  /^(?:about |approx\.? |a |an |some |few |a few |big |large |small |generous |loose |heaped |lots? of |more |extra |half (?:a |an )?|one full bag of |package |thumb-sized piece of |lemon-sized (?:ball|piece) of |(?:juice|zest)(?: and (?:zest|juice))? of (?:[\d½¼¾⅓⅔⅛\/–-]+ )?)*(?:(?:big |large |small |generous )?(?:handfuls?|pinch(?:es)?|sprinkles?|dash(?:es)?|splash|knob|bunch(?:es)?|sprigs?|piece|sliver|swipe|squeeze|drizzle|cups?|tbsp|tsp|inch(?:es)?|g|kg|ml)(?: each)?(?: of)? )?/;

const ADJECTIVES =
  /^(?:(?:crisp|crispy|firm|chilled|fine|nylon|soft|tender(?! coconut)|fresh|freshly|ripe|warm|hot|cold|good|thick|thin|plain|full-fat|light|low-fat|whole|prepared|seared|marinated|whisked|pan-fried|salted|unsalted|roasted|toasted|charred|frozen|canned|shelled|mixed|finely|roughly|thinly|chopped|diced|minced|sliced|grated|crushed|ground|boiled|cooked|shredded|torn|sweet(?= corn)|spicy|baby|english|button|new|yellow(?= onion)|white(?= onion)|red(?= onion))\s+)+/;

function singular(s: string): string {
  return s
    .replace(/\b(\w+?)ies\b/g, (_, w) => `${w}y`)
    .replace(/\b(tomato|potato|mango)es\b/g, '$1')
    .replace(/\b(\w+[^s])s\b/g, (m, w) => (/(?:leave|pea|bean|noodle|oat|seed|chickpea|lentil|sprout|olive|crumb|chip|nut|flake|grape|cashew|molasse|hummu)$/.test(w) ? m : w))
    .replace(/\bchilly\b/g, 'chilli');
}

/** Clean an ingredient name into a canonical key, or null if it isn't something you'd buy. */
export function canonicalName(raw: string): string | null {
  let n = raw.toLowerCase().trim();
  if (/[^\x00-\x7F½¼¾⅓⅔⅛éèñäöü'’–—]/.test(n)) return null; // non-Latin glosses (the English line is parsed too)
  // "Tempering: 1 tsp mustard seeds" — section labels glued to the line
  n = n.replace(/^[a-z ]{3,30}:\s*/, '');
  n = n.replace(/\([^)]*\)?/g, ' ').replace(/[*_]/g, '').replace(/\s+/g, ' ').trim();
  n = n.replace(/^[\d½¼¾⅓⅔⅛\/.\s–-]+/, '');
  n = n.replace(LEAD_NOISE, '');
  n = n.replace(/^[\d½¼¾⅓⅔⅛\/.\s–-]+/, '');
  n = n.split(/,| or | and | with | - | – | — | plus |\//)[0].trim();
  n = n.replace(ADJECTIVES, '');
  n = n.replace(/\s+(?:and|soaked in .*|under the .*|of any kind|to serve.*|for serving.*)$/, '').trim();
  n = n.replace(/\s+(to taste|as needed|optional|to garnish|for garnish|for frying|for greasing|per sandwich|finely|squeezed|wedges?|floret|florets|kernels?|cap|strands?|threads?|sticks?|pods?|cloves?(?= of)?)$/, '').trim();
  if (/^cloves?$/.test(n)) n = 'clove';
  if (!n || n.length < 2 || n.length > 36 || JUNK.test(n)) return null;
  for (const [re, canon] of SYNONYMS) if (re.test(n)) return canon;
  const s1 = singular(n);
  if (JUNK.test(s1)) return null;
  for (const [re, canon] of SYNONYMS) if (re.test(s1)) return canon;
  return s1;
}

export function displayName(key: string): string {
  return key.charAt(0).toUpperCase() + key.slice(1);
}

const AISLE_RULES: Array<[RegExp, Aisle]> = [
  [/\b(bell pepper|capsicum|chilli$|green chilli|jalape|serrano|bird' eye|french beans|green beans|snow peas)\b/, 'Fruit & Veg'],
  [/\b(seeds?)\b/, 'Spices & Masalas'],
  [/\b(coriander leaves|mint|basil|parsley|dill|curry leaves|chives|thyme|rosemary|sage|oregano leaves|lemongrass|kaffir|thai basil|microgreens|herbs?)/, 'Herbs'],
  [/\b(paneer|milk|curd|yogurt|cream|cheese|butter(?!nut)|ghee|egg(?!plant)|feta|mozzarella|parmesan|ricotta|halloumi|khoya|condensed|mascarpone|cheddar|gouda|mayonnaise)/, 'Dairy & Eggs'],
  [/\b(powder|masala|seeds?|turmeric|hing|cardamom|clove|cinnamon|pepper(corn)?s?|salt|chaat|bay leaf|kasuri methi|saffron|nutmeg|mace|javitri|star anise|ajwain|chilli flakes|paprika|cayenne|oregano|za'atar|sumac|amchur|fenugreek|dried red chilli|byadgi|guntur|black pepper|garam|seasoning|spice)\b/, 'Spices & Masalas'],
  [/\b(rice|dal|lentil|flour|atta|besan|semolina|rava|poha|oats?|millet|quinoa|pasta|penne|spaghetti|noodle|gnocchi|tortellini|couscous|bean|chickpea|rajma|chana|moong|urad|toor|masoor|sabudana|vermicelli|jowar|bajra|ragi|sattu)/, 'Grains, Dals & Flours'],
  [/\b(oil|sauce|vinegar|ketchup|chutney|green chutney|tamarind|paste|mustard|miso|tahini|stock|broth|wine|mirin|sriracha|hoisin|doubanjiang|gochujang|chilli crisp|pesto|hummus|salsa|coconut milk)\b/, 'Oils, Sauces & Condiments'],
  [/\b(bread|pav|bun|tortilla|bagel|pita|naan|roti|sev|papdi|puri|farsan|biscuit|cracker|lavash|filo|pastry|breadcrumb|kachori|chips|crisps|murmura|puffed rice)/, 'Bakery & Snacks'],
  [/\b(cashew|almond|pistachio|walnut|peanut|nut|raisin|date|sugar|jaggery|honey|maple|chocolate|cocoa|coconut|sesame|desiccated)/, 'Nuts & Sweeteners'],
  [/\b(onion|tomato|potato|garlic|ginger|chilli|lemon|lime|carrot|pea|cabbage|cauliflower|broccoli|spinach|palak|methi leaves|capsicum|bell pepper|cucumber|mushroom|eggplant|brinjal|baingan|okra|bhindi|zucchini|pumpkin|corn|beetroot|radish|avocado|mango|banana|apple|pear|pineapple|pomegranate|berr|grape|celery|leek|kale|lettuce|arugula|rocket|cabbage|sprout|tofu|edamame|gourd|drumstick|jalape|shallot|scallion|spring onion|fruit|vegetable|greens|olive|asparagus|squash|sweet potato|yam|beans sprouts)/, 'Fruit & Veg'],
];

export function aisleOf(key: string): Aisle {
  for (const [re, aisle] of AISLE_RULES) if (re.test(key)) return aisle;
  return 'Other';
}

export interface IngredientUse {
  key: string;
  name: string;
  amount: string;
  note: string;
  line: string;
}

/** Every buyable ingredient in a recipe, canonicalised. */
export function recipeIngredients(recipe: Pick<Recipe, 'lines'>): IngredientUse[] {
  const out: IngredientUse[] = [];
  for (const l of recipe.lines) {
    if (l.h) continue;
    for (const item of parseIngredientItems(l.t, 1)) {
      const key = canonicalName(item.name);
      if (!key) continue;
      out.push({ key, name: displayName(key), amount: item.isQualitative ? '' : item.amount === '—' ? '' : item.amount, note: item.note, line: l.t });
    }
  }
  return out;
}

export interface CatalogItem {
  key: string;
  name: string;
  aisle: Aisle;
  /** How many recipes use it */
  uses: number;
}

/** All distinct ingredients across a set of recipes (the Kitchen catalog). */
export function buildCatalog(recipes: Recipe[]): CatalogItem[] {
  const map = new Map<string, CatalogItem>();
  for (const r of recipes) {
    const seen = new Set<string>();
    for (const u of recipeIngredients(r)) {
      if (seen.has(u.key)) continue;
      seen.add(u.key);
      const cur = map.get(u.key);
      if (cur) cur.uses += 1;
      else map.set(u.key, { key: u.key, name: u.name, aisle: aisleOf(u.key), uses: 1 });
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Staples assumed in stock on a fresh install (matches the old default pantry) */
export const DEFAULT_STOCKED = [
  'ghee', 'olive oil', 'butter', 'cooking oil', 'whole wheat flour (atta)', 'basmati rice', 'toor dal', 'urad dal',
  'turmeric', 'cumin seeds', 'coriander powder', 'garam masala', 'salt', 'black pepper', 'onion', 'garlic', 'ginger',
  'kashmiri red chilli powder', 'mustard seeds', 'hing', 'sugar',
];

/** Quick-stock preset: core Indian spice box & dal staples */
export const INDIAN_PANTRY_STAPLES = [
  'ghee', 'cooking oil', 'mustard oil', 'salt', 'turmeric', 'cumin seeds', 'cumin powder',
  'coriander powder', 'kashmiri red chilli powder', 'garam masala', 'hing', 'mustard seeds',
  'kasuri methi', 'amchur', 'chaat masala', 'cardamom', 'cinnamon', 'clove', 'bay leaf',
  'dried red chilli', 'toor dal', 'chana dal', 'urad dal', 'masoor dal', 'moong dal',
  'basmati rice', 'whole wheat flour (atta)', 'besan', 'semolina (rava)', 'poha', 'jaggery',
];

/** Quick-stock preset: everyday global cooking basics */
export const EVERYDAY_BASICS = [
  'olive oil', 'butter', 'salt', 'black pepper', 'sugar', 'all-purpose flour', 'cornflour',
  'soy sauce', 'vinegar', 'honey', 'baking soda', 'onion', 'garlic', 'ginger', 'lemon', 'egg', 'milk',
];

export interface CartGroceryItem {
  key: string;
  name: string;
  aisle: Aisle;
  store: GroceryStore;
  /** Combined shopping quantity & size across all recipes in the cart (e.g. "3 medium", "400 g", "2 tbsp") */
  totalQty?: string;
  /** Amount needed by each recipe in the cart */
  uses: Array<{ slug: string; recipe: string; amount: string }>;
  manual?: boolean;
}

const UNICODE_FRACS: Record<string, number> = {
  '⅛': 0.125,
  '¼': 0.25,
  '⅓': 1 / 3,
  '½': 0.5,
  '⅔': 2 / 3,
  '¾': 0.75,
};

const COUNTABLE_PRODUCE = new Set([
  'avocado', 'onion', 'tomato', 'potato', 'sweet potato', 'lemon', 'lime',
  'bell pepper', 'cucumber', 'carrot', 'zucchini', 'eggplant', 'mango',
  'apple', 'banana', 'pear', 'orange', 'jalapeno', 'shallot', 'beetroot',
]);

function parseQtyNumber(raw: string): number | null {
  let s = raw.trim();
  // Take upper bound of ranges like "2–3" or "2-3" so we don't under-buy
  const range = s.match(/^(?:[\d\s/¼½¾⅓⅔⅛.]+)\s*[–-]\s*([\d\s/¼½¾⅓⅔⅛.]+)$/);
  if (range) s = range[1].trim();
  // Replace unicode fractions with decimals
  const mixedUni = s.match(/^(\d+)\s*([¼½¾⅓⅔⅛])$/);
  if (mixedUni) return parseInt(mixedUni[1], 10) + UNICODE_FRACS[mixedUni[2]];
  if (UNICODE_FRACS[s] != null) return UNICODE_FRACS[s];
  const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return parseInt(mixed[1], 10) + parseInt(mixed[2], 10) / parseInt(mixed[3], 10);
  const frac = s.match(/^(\d+)\/(\d+)$/);
  if (frac) return parseInt(frac[1], 10) / parseInt(frac[2], 10);
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function normalizeUnit(raw: string): string {
  const u = raw.toLowerCase().trim().replace(/\.$/, '');
  if (!u) return '';
  if (/^(g|gm|gms|gram|grams)$/.test(u)) return 'g';
  if (/^(kg|kgs|kilogram|kilograms)$/.test(u)) return 'kg';
  if (/^(ml|milliliter|milliliters)$/.test(u)) return 'ml';
  if (/^(l|liter|liters|litre|litres)$/.test(u)) return 'l';
  if (/^(oz|ounce|ounces)$/.test(u)) return 'oz';
  if (/^(lb|lbs|pound|pounds)$/.test(u)) return 'lb';
  if (/^(tsp|teaspoon|teaspoons)$/.test(u)) return 'tsp';
  if (/^(tbsp|tablespoon|tablespoons)$/.test(u)) return 'tbsp';
  if (/^(c|cup|cups)$/.test(u)) return 'cup';
  if (/^(can|cans|tin|tins)$/.test(u)) return 'can';
  if (/^(bunch|bunches)$/.test(u)) return 'bunch';
  if (/^(clove|cloves)$/.test(u)) return 'clove';
  if (/^(slice|slices)$/.test(u)) return 'slice';
  if (/^(sprig|sprigs)$/.test(u)) return 'sprig';
  if (/^(stalk|stalks)$/.test(u)) return 'stalk';
  if (/^(head|heads)$/.test(u)) return 'head';
  if (/^(pack|packs|pkg|package|packages|packet|packets)$/.test(u)) return 'pack';
  if (/^(bag|bags)$/.test(u)) return 'bag';
  if (/^(block|blocks)$/.test(u)) return 'block';
  if (/^(piece|pieces|pc|pcs)$/.test(u)) return 'piece';
  if (/^(inch|inches)$/.test(u)) return 'inch';
  if (/^(pinch|pinches)$/.test(u)) return 'pinch';
  if (/^(handful|handfuls)$/.test(u)) return 'handful';
  return u;
}

function formatUnit(unit: string, total: number): string {
  if (!unit) return '';
  const plural = total > 1.05;
  const map: Record<string, [string, string]> = {
    cup: ['cup', 'cups'],
    can: ['can', 'cans'],
    bunch: ['bunch', 'bunches'],
    clove: ['clove', 'cloves'],
    slice: ['slice', 'slices'],
    sprig: ['sprig', 'sprigs'],
    stalk: ['stalk', 'stalks'],
    head: ['head', 'heads'],
    pack: ['pack', 'packs'],
    bag: ['bag', 'bags'],
    block: ['block', 'blocks'],
    piece: ['piece', 'pieces'],
    inch: ['inch', 'inches'],
    pinch: ['pinch', 'pinches'],
    handful: ['handful', 'handfuls'],
  };
  if (map[unit]) return plural ? map[unit][1] : map[unit][0];
  return unit;
}

function extractSize(line: string): string | null {
  const m = line.match(/\b(small|medium|large|jumbo|baby)\b/i);
  return m ? m[1].toLowerCase() : null;
}

interface StorePackSpec {
  /** Regex matching canonical ingredient key */
  re: RegExp;
  /** Approximate cups per 1 store unit (used when recipe lists cups/tbsp/tsp) */
  cupsPerUnit?: number;
  /** Approximate grams per 1 store unit (used when recipe lists g/oz/lb) */
  gramsPerUnit?: number;
  /** Approximate pieces/cloves/stalks per 1 store unit */
  countPerUnit?: number;
  /** Format function given estimated store units (already > 0) */
  format: (units: number) => string;
}

/** Round to clean half-units (minimum ½) for fractional produce/packs like "½ medium" or "1 ½ medium". */
function roundHalf(u: number): number {
  if (u <= 0.6) return 0.5;
  return Math.max(0.5, Math.round(u * 2) / 2);
}

function fmtCount(u: number, singular: string, plural?: string): string {
  const n = roundHalf(u);
  const numStr = formatScaledNum(n);
  if (!plural || n <= 1) return `${numStr} ${singular}`;
  return `${numStr} ${plural}`;
}

function fmtWholePack(u: number, singular: string, plural: string): string {
  const n = Math.max(1, Math.ceil(u - 0.1));
  return n === 1 ? `1 ${singular}` : `${n} ${plural}`;
}

const STORE_PACK_SPECS: StorePackSpec[] = [
  // ── Whole countable produce (allows clean halves like "½ medium", "1 ½ medium") ──
  {
    re: /\b(bell pepper|capsicum)\b/,
    cupsPerUnit: 1.0,
    gramsPerUnit: 150,
    format: u => fmtCount(u, 'medium'),
  },
  {
    re: /\bcarrot\b/,
    cupsPerUnit: 0.65,
    gramsPerUnit: 65,
    format: u => fmtCount(u, 'medium'),
  },
  {
    re: /^(?!.*(powder|pickled|fried|spring)).*\b(onion|shallot)\b/,
    cupsPerUnit: 1.0,
    gramsPerUnit: 150,
    format: u => fmtCount(u, 'medium'),
  },
  {
    re: /^cherry tomato$/,
    cupsPerUnit: 2.0,
    gramsPerUnit: 280,
    format: u => fmtWholePack(u, 'pint', 'pints'),
  },
  {
    re: /\btomato\b(?!.*(paste|puree|passata|ketchup|sauce))/,
    cupsPerUnit: 0.85,
    gramsPerUnit: 125,
    format: u => fmtCount(u, 'medium'),
  },
  {
    re: /\b(potato|sweet potato)\b(?!.*(gnocchi|starch))/,
    cupsPerUnit: 1.0,
    gramsPerUnit: 180,
    format: u => fmtCount(u, 'medium'),
  },
  {
    re: /\bcucumber\b/,
    cupsPerUnit: 1.5,
    gramsPerUnit: 200,
    format: u => fmtCount(u, 'medium'),
  },
  {
    re: /\bzucchini\b/,
    cupsPerUnit: 1.25,
    gramsPerUnit: 200,
    format: u => fmtCount(u, 'medium'),
  },
  {
    re: /\bavocado\b(?!.*oil)/,
    cupsPerUnit: 0.75,
    gramsPerUnit: 150,
    format: u => fmtCount(u, 'medium'),
  },
  {
    re: /\b(eggplant|brinjal|baingan)\b/,
    cupsPerUnit: 3.0,
    gramsPerUnit: 450,
    format: u => fmtCount(u, 'medium'),
  },
  {
    re: /\b(pumpkin|ash gourd|bottle gourd)\b/,
    cupsPerUnit: 4.0,
    gramsPerUnit: 650,
    format: u => fmtCount(u, 'small'),
  },
  {
    re: /\b(mango|mango cube)\b(?!.*(pulp|puree|powder))/,
    cupsPerUnit: 1.0,
    gramsPerUnit: 200,
    format: u => fmtCount(u, 'medium'),
  },
  {
    re: /\b(apple|pear|banana|orange|radish)\b(?!.*(peel|twist|juice))/,
    cupsPerUnit: 1.0,
    gramsPerUnit: 150,
    format: u => fmtCount(u, 'medium'),
  },
  {
    re: /\b(lemon|lime)\b(?!.*(leaves|tamarind))/,
    cupsPerUnit: 0.14, // ~2 tbsp juice per medium lemon/lime
    gramsPerUnit: 65,
    format: u => fmtCount(u, 'medium'),
  },
  {
    re: /\bpomegranate\b(?!.*(juice|molasses|powder))/,
    cupsPerUnit: 0.75,
    gramsPerUnit: 175,
    format: u => fmtCount(u, 'medium'),
  },
  {
    re: /\bbroccoli\b/,
    cupsPerUnit: 2.5,
    gramsPerUnit: 300,
    format: u => fmtCount(u, 'crown', 'crowns'),
  },
  {
    re: /\bcauliflower\b(?!.*gnocchi)/,
    cupsPerUnit: 4.0,
    gramsPerUnit: 550,
    format: u => fmtCount(u, 'head', 'heads'),
  },
  {
    re: /\bcabbage\b/,
    cupsPerUnit: 5.0,
    gramsPerUnit: 600,
    format: u => fmtCount(u, 'head', 'heads'),
  },
  {
    re: /\b(romaine lettuce|lettuce|lettuce leaves)\b/,
    cupsPerUnit: 4.0,
    gramsPerUnit: 300,
    format: u => fmtCount(u, 'head', 'heads'),
  },
  {
    re: /\b(spinach|palak|kale|arugula|mixed greens|greens|methi leaves)\b/,
    cupsPerUnit: 5.0,
    gramsPerUnit: 142,
    format: u => fmtWholePack(u, 'bag (5 oz)', 'bags (5 oz)'),
  },
  {
    re: /\bmushroom\b/,
    cupsPerUnit: 2.5,
    gramsPerUnit: 227,
    format: u => fmtWholePack(u, 'pack (8 oz)', 'packs (8 oz)'),
  },
  {
    re: /\b(corn|sweet corn|peas?|green peas|edamame)\b(?!.*(flour|starch|tortilla|snow))/,
    cupsPerUnit: 2.5,
    gramsPerUnit: 340,
    format: u => fmtWholePack(u, 'bag (12 oz)', 'bags (12 oz)'),
  },
  {
    re: /\b(green beans|french beans|snow peas|okra|bhindi|ladyfinger|asparagus|bean sprouts|green moong sprouts|sprouted moth beans)\b/,
    cupsPerUnit: 2.0,
    gramsPerUnit: 227,
    format: u => {
      const lbs = roundHalf(u * 0.5);
      return `${formatScaledNum(lbs)} lb`;
    },
  },
  {
    re: /^garlic$/,
    cupsPerUnit: 0.5,
    gramsPerUnit: 50,
    countPerUnit: 10,
    format: u => fmtCount(u, 'head', 'heads'),
  },
  {
    re: /\b(ginger|galangal)\b(?!.*(paste|powder|syrup))/,
    cupsPerUnit: 0.25,
    gramsPerUnit: 45,
    countPerUnit: 2,
    format: u => {
      if (u <= 1.2) return '1 small knob';
      const n = Math.max(1, Math.ceil(u / 2));
      return n === 1 ? '1 medium knob' : `${n} medium knobs`;
    },
  },
  {
    re: /\b(spring onion|scallion|celery)\b/,
    cupsPerUnit: 1.5,
    gramsPerUnit: 120,
    countPerUnit: 6,
    format: u => fmtCount(u, 'bunch', 'bunches'),
  },
  // ── Fresh herbs ──
  {
    re: /^(coriander leaves|mint leaves|basil|thai basil|parsley|dill)$/,
    cupsPerUnit: 1.5,
    gramsPerUnit: 45,
    countPerUnit: 12,
    format: u => fmtCount(u, 'bunch', 'bunches'),
  },
  {
    re: /\b(curry leaves|thyme|thyme leaves|rosemary|sage|sage leaves|chives?|kaffir lime leaves|lemongrass)\b(?!.*dried)/,
    cupsPerUnit: 0.5,
    gramsPerUnit: 20,
    countPerUnit: 12,
    format: u => fmtWholePack(u, 'pack', 'packs'),
  },
  {
    re: /\b(blueberry|strawberry|raspberry|blackberry|berries)\b/,
    cupsPerUnit: 1.5,
    gramsPerUnit: 170,
    format: u => fmtWholePack(u, 'pack (6 oz)', 'packs (6 oz)'),
  },
  // ── Dairy blocks, Paneer, Tofu, Pasta & Bakery packs ──
  {
    re: /\bpaneer\b/,
    cupsPerUnit: 1.5,
    gramsPerUnit: 227,
    format: u => {
      if (u <= 0.6) return '½ pack (8 oz)';
      if (u <= 1.05) return '1 pack (8 oz)';
      if (u <= 1.85) return '1 pack (14 oz)';
      return `${Math.ceil(u / 1.75)} packs (14 oz)`;
    },
  },
  {
    re: /\btofu\b/,
    cupsPerUnit: 2.0,
    gramsPerUnit: 400,
    format: u => (u <= 0.6 ? '½ block (14 oz)' : fmtWholePack(u, 'block (14 oz)', 'blocks (14 oz)')),
  },
  {
    re: /\bcream cheese\b/,
    cupsPerUnit: 1.0,
    gramsPerUnit: 227,
    format: u => (u <= 0.55 ? '½ block (8 oz)' : fmtWholePack(u, 'block (8 oz)', 'blocks (8 oz)')),
  },
  {
    re: /\bbutter\b(?!.*peanut)/,
    cupsPerUnit: 0.5, // 1 stick = 1/2 cup = 8 tbsp = 113g
    gramsPerUnit: 113,
    format: u => {
      if (u < 0.45) {
        const tbsp = Math.max(1, Math.round(u * 8));
        return `${tbsp} tbsp`;
      }
      return fmtCount(u, 'stick', 'sticks');
    },
  },
  {
    re: /\b(cheese tortellini|tortellini|potato gnocchi|cauliflower gnocchi|gnocchi)\b/,
    cupsPerUnit: 2.5,
    gramsPerUnit: 340,
    format: u => fmtWholePack(u, 'pack (12 oz)', 'packs (12 oz)'),
  },
  {
    re: /\b(penne|penne pasta|gluten-free penne|rigatoni|rigatoni pasta|pasta|spaghetti)\b/,
    cupsPerUnit: 4.0,
    gramsPerUnit: 454,
    format: u => (u <= 0.6 ? '½ box (16 oz)' : fmtWholePack(u, 'box (16 oz)', 'boxes (16 oz)')),
  },
  {
    re: /\b(flat rice noodles|rice noodles|rice vermicelli|noodles|soba)\b/,
    cupsPerUnit: 3.0,
    gramsPerUnit: 227,
    format: u => fmtWholePack(u, 'pack (8 oz)', 'packs (8 oz)'),
  },
  {
    re: /\b(feta|crumbled feta|mozzarella|parmesan|ricotta|cheddar|goat cheese|halloumi|gouda|processed cheese|cheese)\b(?!.*(slice|cream|tortellini))/,
    cupsPerUnit: 1.5,
    gramsPerUnit: 200,
    format: u => (u <= 0.55 ? '½ pack (8 oz)' : fmtWholePack(u, 'pack (8 oz)', 'packs (8 oz)')),
  },
  {
    re: /\bdark chocolate\b(?!.*chips)/,
    cupsPerUnit: 0.75,
    gramsPerUnit: 100,
    format: u => fmtWholePack(u, 'bar (3.5 oz)', 'bars (3.5 oz)'),
  },
  {
    re: /\b(smoked salmon|nova lox)\b/,
    gramsPerUnit: 113,
    format: u => fmtWholePack(u, 'pack (4 oz)', 'packs (4 oz)'),
  },
  {
    re: /\bchocolate cream biscuit\b/,
    gramsPerUnit: 150,
    format: u => fmtWholePack(u, 'pack', 'packs'),
  },
  {
    re: /\bcoconut milk\b/,
    cupsPerUnit: 1.75,
    gramsPerUnit: 400,
    format: u => fmtWholePack(u, 'can (13.5 oz)', 'cans (13.5 oz)'),
  },
  {
    re: /\bcondensed milk\b/,
    cupsPerUnit: 1.25,
    gramsPerUnit: 396,
    format: u => (u <= 0.6 ? '½ can (14 oz)' : fmtWholePack(u, 'can (14 oz)', 'cans (14 oz)')),
  },
  {
    re: /\b(alphonso mango pulp|alphonso mango puree|mango puree|tomato passata|tomato puree)\b/,
    cupsPerUnit: 1.0,
    gramsPerUnit: 240,
    format: u => {
      const c = Math.max(0.25, Math.round(u * 4) / 4);
      return `${formatScaledNum(c)} ${formatUnit('cup', c)}`;
    },
  },
];

function volumeToCups(unit: string, val: number): number | null {
  if (unit === 'cup') return val;
  if (unit === 'tbsp') return val / 16;
  if (unit === 'tsp') return val / 48;
  if (unit === 'ml') return val / 240;
  if (unit === 'l') return (val * 1000) / 240;
  if (unit === 'oz') return val / 8;
  if (unit === 'handful') return val * 0.5;
  if (unit === 'pinch') return val / 384;
  return null;
}

function weightToGrams(unit: string, val: number): number | null {
  if (unit === 'g') return val;
  if (unit === 'kg') return val * 1000;
  if (unit === 'oz') return val * 28.35;
  if (unit === 'lb') return val * 453.6;
  return null;
}

/** Format a cup total into the cleanest US kitchen unit (tsp / tbsp / cups — never g or mL). */
function formatKitchenVolume(cups: number, preferSpoons: boolean): string {
  const tsp = cups * 48;
  const tbsp = cups * 16;
  if (preferSpoons) {
    if (tsp < 2.8) {
      const v = Math.max(0.25, Math.round(tsp * 4) / 4);
      return `${formatScaledNum(v)} tsp`;
    }
    if (tbsp < 16) {
      const v = Math.max(1, Math.round(tbsp * 2) / 2);
      return `${formatScaledNum(v)} tbsp`;
    }
    const v = Math.round(cups * 4) / 4;
    return `${formatScaledNum(v)} ${formatUnit('cup', v)}`;
  }
  if (cups >= 0.22) {
    const v = Math.round(cups * 4) / 4;
    return `${formatScaledNum(v)} ${formatUnit('cup', v)}`;
  }
  if (tbsp >= 0.9) {
    const v = Math.round(tbsp * 2) / 2;
    return `${formatScaledNum(v)} tbsp`;
  }
  const v = Math.max(0.25, Math.round(tsp * 4) / 4);
  return `${formatScaledNum(v)} tsp`;
}

/** Grams per cup for pantry/fridge items so g/kg always convert cleanly to cups/tbsp/tsp. */
function gramsPerCupFor(key: string, aisle: Aisle): number {
  if (/\bsalt\b/.test(key)) return 288; // ~6g/tsp
  if (/\b(flour|atta|besan|rava|semolina|powdered sugar|milk powder|cocoa|cornflour|cornstarch)\b/.test(key)) return 125;
  if (/\b(cashew|almond|peanut|walnut|pistachio|pine nut|raisin|coconut|oats?|poha)\b/.test(key)) return 130;
  if (/\b(rice|dal|lentil|bean|chickpea|rajma|quinoa|millet|sabudana|sugar|jaggery)\b/.test(key)) return 195;
  if (/\b(oil|ghee)\b/.test(key)) return 216;
  if (/\b(honey|syrup|molasses|paste|butter|tahini|miso)\b/.test(key)) return 270;
  if (aisle === 'Spices & Masalas') return 144; // ~3g/tsp
  if (aisle === 'Oils, Sauces & Condiments') return 240;
  if (aisle === 'Dairy & Eggs') return 240;
  if (aisle === 'Grains, Dals & Flours') return 185;
  if (aisle === 'Nuts & Sweeteners') return 160;
  return 180;
}

function isPowderOrSpice(key: string, aisle: Aisle): boolean {
  if (aisle === 'Spices & Masalas') return true;
  return /\b(powder|masala|cornflour|cornstarch|baking soda|baking powder|instant coffee|nutritional yeast|dried basil|dried thyme|dried oregano|dried italian|citric acid|salt)\b/.test(key);
}

function convertToStorePurchase(
  key: string,
  aisle: Aisle,
  buckets: Map<string, { unit: string; size: string | null; total: number }>
): string | null {
  const spec = STORE_PACK_SPECS.find(s => s.re.test(key));
  if (!spec) return null;

  // If every entry is already a bare whole count (e.g., "3 medium" avocados or "2 large" onions),
  // keep explicit sizes if there's only 1 size, otherwise merge all counts into a single store total!
  const vals = [...buckets.values()];
  if (vals.every(b => b.unit === '') && vals.length === 1) return null;

  let totalUnits = 0;
  let convertedAny = false;

  for (const b of vals) {
    if (b.unit === '') {
      totalUnits += b.total;
      convertedAny = true;
      continue;
    }
    // Check weight first for g/kg/lb/oz when spec has gramsPerUnit
    const grams = weightToGrams(b.unit, b.total);
    if (grams != null && spec.gramsPerUnit) {
      totalUnits += grams / spec.gramsPerUnit;
      convertedAny = true;
      continue;
    }
    const cups = volumeToCups(b.unit, b.total);
    if (cups != null && spec.cupsPerUnit) {
      totalUnits += cups / spec.cupsPerUnit;
      convertedAny = true;
      continue;
    }
    if (spec.countPerUnit && /^(clove|stalk|sprig|slice|inch|piece|wedge|bunch)$/.test(b.unit)) {
      totalUnits += b.unit === 'bunch' ? b.total : b.total / spec.countPerUnit;
      convertedAny = true;
      continue;
    }
    // Fallback for produce with stray units (e.g. "2 wedges" lime ≈ 0.5 lime, "1 bunch" spinach ≈ 1 bag)
    if (b.unit === 'wedge') {
      totalUnits += b.total * 0.25;
      convertedAny = true;
      continue;
    }
    if (b.unit === 'bunch') {
      totalUnits += b.total;
      convertedAny = true;
      continue;
    }
    if (b.unit === 'pack' || b.unit === 'bag' || b.unit === 'can' || b.unit === 'block') {
      totalUnits += b.total;
      convertedAny = true;
      continue;
    }
  }

  void aisle;
  return convertedAny && totalUnits > 0 ? spec.format(totalUnits) : null;
}

function aggregateQuantities(
  key: string,
  aisle: Aisle,
  entries: Array<{ amount: string; line: string }>
): string | undefined {
  const buckets = new Map<string, { unit: string; size: string | null; total: number }>();
  const extras: string[] = [];

  for (const { amount, line } of entries) {
    const a = amount.trim();
    if (!a) continue;
    const m = a.match(/^([\d\s/¼½¾⅓⅔⅛.–-]+?)(?:\s+([a-zA-Z.]+))?$/);
    if (!m) {
      if (!extras.includes(a)) extras.push(a);
      continue;
    }
    const num = parseQtyNumber(m[1]);
    if (num == null) {
      if (!extras.includes(a)) extras.push(a);
      continue;
    }
    let unit = normalizeUnit(m[2] || '');
    let val = num;
    if (unit === 'kg') {
      unit = 'g';
      val *= 1000;
    } else if (unit === 'l') {
      unit = 'ml';
      val *= 1000;
    }
    let size: string | null = null;
    if (unit === '') {
      size = extractSize(line) || (COUNTABLE_PRODUCE.has(key) ? 'medium' : null);
    }
    const bucketKey = `${unit}|${size || ''}`;
    const prev = buckets.get(bucketKey);
    if (prev) prev.total += val;
    else buckets.set(bucketKey, { unit, size, total: val });
  }

  // 1. Store-buyable produce / herb / dairy-block / pasta-pack conversion
  if (buckets.size > 0) {
    const storeUnit = convertToStorePurchase(key, aisle, buckets);
    if (storeUnit) return storeUnit;
  }

  // 2. Consolidate all volume & metric (g/ml) measurements into US kitchen units (cups / tbsp / tsp)
  //    Never emit g, kg, ml, or l anywhere in the grocery list!
  const preferSpoons = isPowderOrSpice(key, aisle);
  const gPerCup = gramsPerCupFor(key, aisle);
  let totalCups = 0;
  let hasVolume = false;
  const remaining: Array<{ unit: string; size: string | null; total: number }> = [];

  for (const b of buckets.values()) {
    if (b.unit === 'g') {
      // Non-liquid/non-pantry specialty items in "Other" (e.g. mawa) -> oz; pantry/rice/beans/spices/dairy -> cups/spoons
      if (aisle === 'Other' && !/\b(coffee|tea|soda|syrup|juice|espresso|sugar|boora|sweetener|salt|namak|gochugaru|citric)\b/.test(key)) {
        const oz = Math.max(1, Math.round(b.total / 28.35));
        remaining.push({ unit: 'oz', size: null, total: oz });
      } else {
        totalCups += b.total / gPerCup;
        hasVolume = true;
      }
    } else if (b.unit === 'ml') {
      totalCups += b.total / 240;
      hasVolume = true;
    } else if (b.unit === 'cup' || b.unit === 'tbsp' || b.unit === 'tsp' || b.unit === 'handful' || b.unit === 'pinch') {
      totalCups += volumeToCups(b.unit, b.total) || 0;
      hasVolume = true;
    } else if (b.unit === 'can' && /\b(beans?|chickpeas?|rajma|cannellini)\b/.test(key)) {
      // Per user: rice and beans in cups (~1.75 cups per 15 oz can)
      totalCups += b.total * 1.75;
      hasVolume = true;
    } else {
      remaining.push(b);
    }
  }

  const parts: string[] = [];
  if (hasVolume && totalCups > 0) {
    parts.push(formatKitchenVolume(totalCups, preferSpoons));
  }
  for (const b of remaining) {
    const numStr = formatScaledNum(b.total);
    if (b.unit) {
      parts.push(`${numStr} ${formatUnit(b.unit, b.total)}`);
    } else if (b.size) {
      parts.push(`${numStr} ${b.size}`);
    } else {
      parts.push(numStr);
    }
  }
  // Never leak raw g/ml strings from unparsed extras either
  for (const ex of extras) {
    if (!/\b\d+\s*(g|kg|ml|l)\b/i.test(ex)) parts.push(ex);
  }
  return parts.length > 0 ? parts.join(' + ') : undefined;
}

/** One combined shopping list for every recipe in the cart (+ items added by hand). */
export function buildCartGroceries(
  cart: string[],
  bySlug: Record<string, Recipe>,
  manual: Array<{ id: string; name: string }>,
  storeOverrides: Record<string, GroceryStore> = {}
): CartGroceryItem[] {
  const resolveStore = (key: string): GroceryStore => storeOverrides[key] || defaultStoreFor(key);
  const map = new Map<string, CartGroceryItem>();
  const rawEntries = new Map<string, Array<{ amount: string; line: string }>>();
  for (const slug of cart) {
    const r = bySlug[slug];
    if (!r) continue;
    for (const u of recipeIngredients(r)) {
      const cur = map.get(u.key) || {
        key: u.key,
        name: u.name,
        aisle: aisleOf(u.key),
        store: resolveStore(u.key),
        uses: [],
      };
      const existing = cur.uses.find(x => x.slug === slug);
      if (existing) existing.amount = [existing.amount, u.amount].filter(Boolean).join(' + ');
      else cur.uses.push({ slug, recipe: r.title, amount: u.amount });
      map.set(u.key, cur);
      if (u.amount) {
        rawEntries.set(u.key, [...(rawEntries.get(u.key) || []), { amount: u.amount, line: u.line }]);
      }
    }
  }
  for (const [key, item] of map.entries()) {
    const list = rawEntries.get(key);
    if (list && list.length > 0) {
      item.totalQty = aggregateQuantities(key, item.aisle, list);
    }
  }
  for (const m of manual) {
    const key = canonicalName(m.name) || m.name.toLowerCase().trim();
    const cur = map.get(key);
    if (cur) cur.manual = true;
    else
      map.set(key, {
        key,
        name: m.name.charAt(0).toUpperCase() + m.name.slice(1),
        aisle: aisleOf(key),
        store: resolveStore(key),
        uses: [],
        manual: true,
      });
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export interface StorageTip {
  zone: 'Freeze' | 'Fridge' | 'Counter';
  headline: string;
  detail: string;
  /** Short snowflake callout for Home dinner cards when a pack commonly has leftovers */
  freezeHint?: string;
}

const STORAGE_RULES: Array<[RegExp, StorageTip]> = [
  [
    /\bpaneer\b/,
    {
      zone: 'Freeze',
      headline: 'Freeze extra paneer cubes',
      detail: 'Cube unused paneer, freeze flat on parchment, then bag. Soak in warm salted water 10 min before cooking so it stays pillowy.',
      freezeHint: 'Freeze extra paneer',
    },
  ],
  [
    /\bcurry leaves?\b/,
    {
      zone: 'Freeze',
      headline: 'Freeze extra curry leaves',
      detail: 'Pat completely dry and freeze in a zip bag — drop straight from freezer into hot ghee for tadka with full aroma.',
      freezeHint: 'Freeze extra curry leaves',
    },
  ],
  [
    /\bgreen chilli\b/,
    {
      zone: 'Freeze',
      headline: 'Freeze extra green chillies',
      detail: 'Remove stems, dry well, and freeze whole in a small bag. Slice straight from frozen whenever you need heat.',
      freezeHint: 'Freeze extra green chillies',
    },
  ],
  [
    /\bcoconut milk\b/,
    {
      zone: 'Freeze',
      headline: 'Freeze leftover coconut milk',
      detail: 'Pour unused canned coconut milk into an ice cube tray, then bag the cubes for quick curries and soups.',
      freezeHint: 'Freeze leftover coconut milk',
    },
  ],
  [
    /\bginger\b/,
    {
      zone: 'Freeze',
      headline: 'Freeze whole ginger knob',
      detail: 'Keep peeled or unpeeled ginger in the freezer — it microplanes effortlessly from frozen with zero fibrous strings.',
      freezeHint: 'Freeze extra ginger',
    },
  ],
  [
    /\btofu\b/,
    {
      zone: 'Fridge',
      headline: 'Submerge leftover tofu in fresh water',
      detail: 'Store opened tofu in a covered container of cold water (change water every 2 days) or freeze cubed for a chewier, sauce-soaking texture.',
      freezeHint: 'Freeze extra tofu',
    },
  ],
  [
    /\b(coriander leaves|cilantro)\b/,
    {
      zone: 'Fridge',
      headline: 'Wrap cilantro in a damp paper towel',
      detail: 'Trim stems and store upright in a jar with 1 inch of water loosely tented with a bag, or rolled in a barely damp towel — lasts 10+ days.',
    },
  ],
  [
    /\bmint\b/,
    {
      zone: 'Fridge',
      headline: 'Keep mint stems in water',
      detail: 'Stand mint upright in a glass with an inch of water in the fridge, loosely covered, to prevent blackening.',
    },
  ],
  [
    /\b(basil|thai basil)\b/,
    {
      zone: 'Counter',
      headline: 'Keep basil at room temp (never fridge)',
      detail: 'Cold turns basil leaves black — trim stems and keep in a glass of water on the counter away from direct sun.',
    },
  ],
  [
    /\b(parsley|dill)\b/,
    {
      zone: 'Fridge',
      headline: 'Store herbs upright in water',
      detail: 'Trim ends and refrigerate in a jar with 1 inch of water covered loosely with a produce bag.',
    },
  ],
  [
    /\b(spinach|palak|kale|arugula|greens|lettuce|methi leaves)\b/,
    {
      zone: 'Fridge',
      headline: 'Line greens with a dry paper towel',
      detail: 'Slip a folded paper towel inside the clamshell or bag to absorb condensation and stop wilting.',
    },
  ],
  [
    /\bmushroom\b/,
    {
      zone: 'Fridge',
      headline: 'Move mushrooms to a paper bag',
      detail: 'Plastic traps moisture and makes mushrooms slimy — transfer them to a brown paper bag in the fridge.',
    },
  ],
  [
    /\b(fresh cream|heavy cream|ricotta|mascarpone)\b/,
    {
      zone: 'Fridge',
      headline: 'Store at the back of the fridge',
      detail: 'Keep dairy off the fridge door where temperatures swing; freeze leftover heavy cream in 2-tbsp ice cubes for sauces.',
      freezeHint: 'Freeze extra cream in cubes',
    },
  ],
  [
    /\b(feta|halloumi|goat cheese|mozzarella)\b/,
    {
      zone: 'Fridge',
      headline: 'Keep cheese in its brine or parchment',
      detail: 'Keep feta in its salted brine; wrap other opened cheeses in parchment + loose zip bag so they breathe without drying.',
    },
  ],
  [
    /\b(tomato paste|pesto|harissa|curry paste)\b/,
    {
      zone: 'Freeze',
      headline: 'Freeze leftover paste in 1-tbsp dollops',
      detail: 'Freeze unused tablespoons on parchment and transfer to a bag — no more moldy half-used jars.',
      freezeHint: 'Freeze leftover paste',
    },
  ],
  [
    /\b(naan|pav|tortilla|pita|bagel|bread|bun)\b/,
    {
      zone: 'Freeze',
      headline: 'Freeze extra bread or flatbreads',
      detail: 'Separate slices/flatbreads with parchment and freeze — toast or warm directly on a skillet from frozen.',
      freezeHint: 'Freeze extra flatbreads',
    },
  ],
  [
    /\b(avocado)\b/,
    {
      zone: 'Counter',
      headline: 'Ripen on counter, then move to fridge',
      detail: 'Once it yields slightly to gentle pressure, refrigerate immediately to hold peak ripeness for 3–4 extra days.',
    },
  ],
  [
    /\b(lemon|lime)\b/,
    {
      zone: 'Fridge',
      headline: 'Refrigerate citrus in a sealed bag',
      detail: 'Keeping lemons and limes in a sealed zip bag in the crisper triples their life compared to the fruit bowl.',
    },
  ],
  [
    /\b(okra|bhindi)\b/,
    {
      zone: 'Fridge',
      headline: 'Keep okra bone-dry in paper',
      detail: 'Do not wash until right before cooking — store unwashed in a paper bag in the crisper so it never turns slimy.',
    },
  ],
  [
    /\b(spring onion|scallion)\b/,
    {
      zone: 'Fridge',
      headline: 'Stand scallions in a jar of water',
      detail: 'Trim roots lightly and stand in 1 inch of water in the fridge — they stay crisp and even regrow.',
    },
  ],
];

/** Storage & freeze guidance for perishable / partial-pack ingredients. */
export function getStorageTip(key: string): StorageTip | null {
  const k = key.toLowerCase();
  for (const [re, tip] of STORAGE_RULES) {
    if (re.test(k)) return tip;
  }
  return null;
}

/** Highest-priority short freeze hint for a dinner card (e.g., "Freeze extra paneer"). */
export function getRecipeFreezeHint(recipe: Pick<Recipe, 'lines'>): string | null {
  for (const u of recipeIngredients(recipe)) {
    const tip = getStorageTip(u.key);
    if (tip?.freezeHint) return tip.freezeHint;
  }
  return null;
}
