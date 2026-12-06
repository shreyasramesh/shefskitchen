import React from 'react';
import { canonicalName } from '../lib/ingredients';
import { EXACT_INGREDIENT_ICONS } from '../data/ingredientIconManifest';

/**
 * Resolves any recipe, grocery, or kitchen ingredient string to its dedicated
 * overhead mise-en-place studio photo in /assets/ingredients-mise/*.png.
 * Checks the exact 446-item catalog manifest first, then falls back to keyword matching
 * for custom user-added items.
 */
export function detectCute3DKey(text: string): string {
  const rawLow = text.toLowerCase().trim();
  if (EXACT_INGREDIENT_ICONS[rawLow]) return EXACT_INGREDIENT_ICONS[rawLow];
  const canon = canonicalName(text);
  if (canon && EXACT_INGREDIENT_ICONS[canon]) return EXACT_INGREDIENT_ICONS[canon];

  const t = rawLow;

  // Drinks, spirits, water, ice, pastries
  if (/\bice\b/.test(t)) return 'ice';
  if (/^water\b|hot water|cold water|warm water|boiling water/.test(t)) return 'water';
  if (/espresso|coffee/.test(t)) return 'espresso';
  if (/broth|stock/.test(t)) return 'broth';
  if (/croissant|pastry|danish|filo/.test(t)) return 'croissant';
  if (/\b(gin|vodka|tequila|rum|bourbon|whiskey|scotch|mezcal|vermouth|aperol|aperitif|prosecco|brut|wine|amaro|liqueur|cointreau|amaretto|dram|seedlip|bitters?)\b/.test(t)) return 'spirit';
  if (/rose petal|rosewater|rose water/.test(t)) return 'rose-petals';
  if (/vanilla/.test(t)) return 'vanilla';

  // Specific sauces, condiments & aromatics that contain another ingredient's name (match first!)
  if (/ginger[- ]garlic/.test(t)) return 'ginger-garlic-paste';
  if (/tomato paste|passata|tomato puree|marinara/.test(t)) return 'tomato-paste';
  if (/chilli oil|chili oil|chili crisp|chilli crisp/.test(t)) return 'chilli-oil';
  if (/dijon|mustard(?! seed)/.test(t)) return 'dijon';
  if (/vinegar/.test(t)) return 'vinegar';
  if (/sriracha|chilli sauce|chili sauce|schezwan|hot sauce|harissa|doubanjiang|gochujang/.test(t)) return 'sriracha';
  if (/ketchup/.test(t)) return 'ketchup';
  if (/mayonnaise|\bmayo\b/.test(t)) return 'mayo';
  if (/\bmiso\b/.test(t)) return 'miso';
  if (/soy sauce|tamari|coconut aminos|oyster sauce|fish sauce|hoisin/.test(t)) return 'soy-sauce';
  if (/coconut milk/.test(t)) return 'coconut-milk';
  if (/tamarind|imli|amchur|amchoor/.test(t)) return 'tamarind';
  if (/hummus/.test(t)) return 'hummus';
  if (/tahini/.test(t)) return 'tahini';
  if (/peanut butter/.test(t)) return 'peanut-butter';

  // Spices & Masalas
  if (/kasuri methi|kasturi methi|dry fenugreek|dried fenugreek/.test(t)) return 'kasuri-methi';
  if (/garam masala|chaat masala|sambar|biryani masala|curry powder|goda masala|kanda lahsun|masala/.test(t)) return 'garam-masala';
  if (/coriander powder|dhania powder/.test(t)) return 'coriander-powder';
  if (/chilli powder|chili powder|paprika|cayenne|gochugaru|aleppo|sumac/.test(t)) return 'chilli-powder';
  if (/pepper flakes|chilli flakes|chili flakes/.test(t)) return 'chilli-flakes';
  if (/turmeric|haldi/.test(t)) return 'turmeric';
  if (/\bhing\b|asafoetida/.test(t)) return 'hing';
  if (/saffron|kesar/.test(t)) return 'saffron';
  if (/star anise/.test(t)) return 'star-anise';
  if (/bay leaf|bay leave|tej patta/.test(t)) return 'bay-leaf';
  if (/cinnamon/.test(t)) return 'cinnamon';
  if (/cardamom|elaichi/.test(t)) return 'cardamom';
  if (/\bcloves?\b/.test(t)) return 'clove';
  if (/fennel seed|saunf/.test(t)) return 'fennel-seeds';
  if (/mustard seeds?|rai\b/.test(t)) return 'mustard-seeds';
  if (/cumin|jeera/.test(t)) return 'cumin';
  if (/black pepper|peppercorn|white pepper/.test(t)) return 'black-pepper';
  if (/cocoa/.test(t)) return 'cocoa-powder';

  // Specific fresh produce & seafood
  if (/salmon|nova lox/.test(t)) return 'salmon';
  if (/pomegranate|anardana/.test(t)) return 'pomegranate';
  if (/blueberr|berr/.test(t)) return 'blueberry';
  if (/spring onion|scallion|chive/.test(t)) return 'spring-onion';
  if (/celery/.test(t)) return 'celery';
  if (/cherry tomato/.test(t)) return 'cherry-tomato';
  if (/sweet potato/.test(t)) return 'sweet-potato';
  if (/potato|aloo/.test(t)) return 'potato';
  if (/cucumber/.test(t)) return 'cucumber';
  if (/zucchini|courgette|bottle gourd|ash gourd/.test(t)) return 'zucchini';
  if (/okra|bhindi|ladyfinger/.test(t)) return 'okra';
  if (/green beans|french beans|snow peas|drumstick/.test(t)) return 'green-beans';
  if (/broccoli/.test(t)) return 'broccoli';
  if (/cauliflower|gobi/.test(t)) return 'cauliflower';
  if (/cabbage|coleslaw/.test(t)) return 'cabbage';
  if (/pumpkin|kaddu/.test(t)) return 'pumpkin';
  if (/radish/.test(t)) return 'radish';
  if (/eggplant|brinjal|baingan|aubergine/.test(t)) return 'eggplant';
  if (/tomato/.test(t)) return 'tomato';
  if (/onion|shallot|leek|birista/.test(t)) return 'onion';
  if (/garlic/.test(t)) return 'garlic';
  if (/ginger|galangal/.test(t)) return 'ginger';
  if (/lemon(?!grass)/.test(t)) return 'lemon';
  if (/lime(?! leave)/.test(t)) return 'lime';
  if (/red bell pepper/.test(t)) return 'red-bell-pepper';
  if (/bell pepper|capsicum/.test(t)) return 'bell-pepper';
  if (/jalape|serrano/.test(t)) return 'jalapeno';
  if (/green chill/.test(t)) return 'green-chilli';
  if (/red chill|chill/.test(t)) return 'chilli';
  if (/mushroom|shiitake|portobello/.test(t)) return 'mushroom';
  if (/carrot|gajar/.test(t)) return 'carrot';
  if (/avocado/.test(t)) return 'avocado';
  if (/\bpeas\b|matar/.test(t)) return 'peas';
  if (/\bcorn\b|sweetcorn/.test(t)) return 'corn';
  if (/\bolives?\b/.test(t) && !/\boil\b/.test(t)) return 'olive';

  // Herbs & greens
  if (/pesto|green chutney|zhoug/.test(t)) return 'pesto';
  if (/curry leave|kadi patta|kaffir lime/.test(t)) return 'curry-leaves';
  if (/lemongrass/.test(t)) return 'lemongrass';
  if (/coriander|cilantro|dhaniya/.test(t)) return 'cilantro';
  if (/\bmint\b/.test(t)) return 'mint';
  if (/basil/.test(t)) return 'basil';
  if (/parsley/.test(t)) return 'parsley';
  if (/dill/.test(t)) return 'dill';
  if (/thyme|rosemary|oregano/.test(t)) return 'thyme';
  if (/fenugreek seed|methi seed/.test(t)) return 'seeds';
  if (/kale/.test(t)) return 'kale';
  if (/spinach|palak|methi|fenugreek|arugula|rocket|lettuce|bok choy/.test(t)) return 'spinach';
  if (/herb|sage|tarragon|chutney/.test(t)) return 'herbs';

  // Dairy, proteins, fats
  if (/paneer/.test(t)) return 'paneer';
  if (/tofu|tempeh/.test(t)) return 'tofu';
  if (/cream cheese/.test(t)) return 'cream-cheese';
  if (/feta/.test(t)) return 'feta';
  if (/parmesan/.test(t)) return 'parmesan';
  if (/ricotta/.test(t)) return 'ricotta';
  if (/mozzarella|burrata/.test(t)) return 'mozzarella';
  if (/halloumi|gouda|goat cheese|cheddar|cotija|queso|cheese/.test(t)) return 'cheese';
  if (/\bbutter\b/.test(t) && !/butter\s*bean|peanut\s*butter|almond\s*butter|cashew\s*butter|butternut|buttermilk/.test(t)) return 'butter';
  if (/ghee/.test(t)) return 'ghee';
  if (/honey|maple|agave|syrup/.test(t)) return 'honey';
  if (/\boil\b/.test(t)) return 'oil';
  if (/\bmilk\b/.test(t) && !/buttermilk/.test(t)) return 'milk';
  if (/curd|dahi|yogurt|cream|buttermilk|khoya|mawa/.test(t)) return 'curd';
  if (/egg/.test(t)) return 'egg';

  // Grains, breads, pasta, legumes
  if (/tortilla chip|farsan/.test(t)) return 'tortilla-chips';
  if (/bagel/.test(t)) return 'bagel';
  if (/flour|atta|maida|besan|cornflour|cornstarch/.test(t)) return 'flour';
  if (/poha/.test(t)) return 'poha';
  if (/quinoa/.test(t)) return 'quinoa';
  if (/oats?/.test(t)) return 'oats';
  if (/gnocchi/.test(t)) return 'gnocchi';
  if (/rice|semolina|rava|upma|sabudana|millet|khichdi|biryani|pulao|jowar|ragi/.test(t)) return 'rice';
  if (/naan|roti|paratha|chapati|tortilla|wrap|pita|dosa|idli|pav|papdi|wonton/.test(t)) return 'flatbread';
  if (/bread|sourdough|bun|toast/.test(t)) return 'bread';
  if (/noodle|soba|ramen|udon|chow mein|hakka|vermicelli/.test(t)) return 'noodles';
  if (/pasta|spaghetti|penne|rigatoni|tortellini|lasagna/.test(t)) return 'pasta';
  if (/sprout/.test(t)) return 'sprouts';
  if (/black bean/.test(t)) return 'black-beans';
  if (/chickpea|chole|garbanzo/.test(t)) return 'chickpeas';
  if (/black urad|urad gota|kaali dal|whole urad/.test(t)) return 'black-urad-dal';
  if (/urad/.test(t)) return 'urad-dal';
  if (/masoor|red lentil/.test(t)) return 'masoor-dal';
  if (/chana dal/.test(t)) return 'chana-dal';
  if (/green moong|whole moong/.test(t)) return 'green-moong';
  if (/\bdal\b|lentil|moong|\btoor\b|\btur\b/.test(t)) return 'dal';
  if (/bean|rajma|edamame|cannellini/.test(t)) return 'beans';

  // Fruits, nuts, sweets
  if (/coconut/.test(t)) return 'coconut';
  if (/mango/.test(t)) return 'mango';
  if (/pineapple/.test(t)) return 'pineapple';
  if (/\bpear\b/.test(t)) return 'pear';
  if (/cashew|kaju/.test(t)) return 'cashew';
  if (/peanut|moongfali/.test(t)) return 'peanut';
  if (/almond/.test(t)) return 'almond';
  if (/pistachio/.test(t)) return 'pistachio';
  if (/walnut|pine nut|nutmeg|\bnuts?\b/.test(t)) return 'nuts';
  if (/raisin/.test(t)) return 'raisin';
  if (/\bdate/.test(t)) return 'dates';
  if (/chocolate/.test(t)) return 'chocolate';
  if (/jaggery|gur\b/.test(t)) return 'jaggery';
  if (/sugar|boora|sweetener/.test(t)) return 'sugar';

  // Spices, salt, seasonings
  if (/salt|namak|baking|eno|citric/.test(t)) return 'salt';
  if (/ajwain|carom|sesame|nigella|poppy|melon seed|\bpepper\b|seed/.test(t)) return 'seeds';
  if (/sauce|spice|powder|paste|caper|mace|nutritional yeast/.test(t)) return 'spice-jar';

  return 'spice-jar';
}

interface IngredientStudioIconProps {
  ingredient: string;
  size?: number;
  className?: string;
}

export const IngredientStudioIcon: React.FC<IngredientStudioIconProps> = ({
  ingredient,
  size = 40,
  className = '',
}) => {
  const key = detectCute3DKey(ingredient);
  return (
    <img
      src={`/assets/ingredients-mise/${key}.png`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={`mise-icon-img shrink-0 object-contain select-none ${className}`}
      style={{
        width: size,
        height: size,
      }}
    />
  );
};
