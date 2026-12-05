import React from 'react';

/**
 * Resolves any recipe or grocery ingredient string to one of our 57 bundled
 * Microsoft Fluent 3D glossy food & pantry icons in /assets/ingredients-3d/*.png.
 */
export function detectCute3DKey(text: string): string {
  const t = text.toLowerCase();

  // Drinks / water / ice / pastries
  if (/\bice\b/.test(t)) return 'ice';
  if (/^water\b|hot water|cold water|warm water|boiling water/.test(t)) return 'water';
  if (/broth|stock/.test(t)) return 'broth';
  if (/croissant|pastry|danish/.test(t)) return 'croissant';

  // Specific sauces, condiments & aromatics that contain another ingredient's name (match first!)
  if (/vinegar/.test(t)) return 'vinegar';
  if (/sriracha|chilli sauce|chili sauce|schezwan|hot sauce/.test(t)) return 'sriracha';
  if (/ketchup/.test(t)) return 'ketchup';
  if (/mayonnaise|\bmayo\b/.test(t)) return 'mayo';
  if (/\bmiso\b/.test(t)) return 'miso';
  if (/soy sauce|tamari|coconut aminos|oyster sauce|fish sauce|hoisin/.test(t)) return 'soy-sauce';
  if (/coconut milk/.test(t)) return 'coconut-milk';
  if (/tamarind|imli|amchur|amchoor/.test(t)) return 'tamarind';
  if (/garam masala|chaat masala|sambar|biryani masala|curry powder|goda masala|kanda lahsun|masala/.test(t)) return 'garam-masala';
  if (/coriander powder|dhania powder/.test(t)) return 'coriander-powder';
  if (/chilli powder|chili powder|paprika|cayenne|gochugaru/.test(t)) return 'chilli-powder';
  if (/pepper flakes|chilli flakes|chili flakes/.test(t)) return 'chilli-flakes';
  if (/turmeric|haldi/.test(t)) return 'turmeric';
  if (/\bhing\b|asafoetida/.test(t)) return 'hing';
  if (/saffron|kesar/.test(t)) return 'saffron';
  if (/star anise/.test(t)) return 'star-anise';
  if (/bay leaf|bay leave|tej patta/.test(t)) return 'bay-leaf';
  if (/cinnamon/.test(t)) return 'cinnamon';
  if (/cardamom|elaichi/.test(t)) return 'cardamom';
  if (/\bcloves?\b/.test(t)) return 'clove';
  if (/mustard seeds?|rai\b|dijon mustard/.test(t)) return 'mustard-seeds';
  if (/cumin|jeera/.test(t)) return 'cumin';
  if (/black pepper|peppercorn|white pepper/.test(t)) return 'black-pepper';

  // Specific fresh produce & seafood
  if (/salmon|nova lox/.test(t)) return 'salmon';
  if (/pomegranate|anardana/.test(t)) return 'pomegranate';
  if (/spring onion|scallion|chive/.test(t)) return 'spring-onion';
  if (/sweet potato/.test(t)) return 'sweet-potato';
  if (/potato|aloo/.test(t)) return 'potato';
  if (/cucumber/.test(t)) return 'cucumber';
  if (/zucchini|courgette|bottle gourd|ash gourd/.test(t)) return 'zucchini';
  if (/okra|bhindi|ladyfinger/.test(t)) return 'okra';
  if (/broccoli/.test(t)) return 'broccoli';
  if (/cauliflower|gobi/.test(t)) return 'cauliflower';
  if (/cabbage|coleslaw/.test(t)) return 'cabbage';
  if (/pumpkin|kaddu/.test(t)) return 'pumpkin';
  if (/radish/.test(t)) return 'radish';
  if (/eggplant|brinjal|baingan|aubergine/.test(t)) return 'eggplant';
  if (/tomato|marinara|passata/.test(t)) return 'tomato';
  if (/onion|shallot|leek|birista/.test(t)) return 'onion';
  if (/garlic/.test(t)) return 'garlic';
  if (/ginger|galangal/.test(t)) return 'ginger';
  if (/lemon/.test(t)) return 'lemon';
  if (/lime/.test(t)) return 'lime';
  if (/bell pepper|capsicum/.test(t)) return 'bell-pepper';
  if (/green chill|jalape|serrano/.test(t)) return 'green-chilli';
  if (/red chill|chill/.test(t)) return 'chilli';
  if (/mushroom|shiitake|portobello/.test(t)) return 'mushroom';
  if (/carrot|gajar/.test(t)) return 'carrot';
  if (/avocado/.test(t)) return 'avocado';
  if (/\bpeas\b|matar/.test(t)) return 'peas';
  if (/\bcorn\b|sweetcorn/.test(t)) return 'corn';
  if (/\bolives?\b/.test(t) && !/\boil\b/.test(t)) return 'olive';

  // Herbs & greens
  if (/pesto|green chutney|zhoug/.test(t)) return 'pesto';
  if (/curry leave|kadi patta/.test(t)) return 'curry-leaves';
  if (/coriander|cilantro|dhaniya/.test(t)) return 'cilantro';
  if (/\bmint\b/.test(t)) return 'mint';
  if (/basil/.test(t)) return 'basil';
  if (/fenugreek seed|methi seed/.test(t)) return 'seeds';
  if (/spinach|palak|methi|fenugreek|kale|arugula|rocket|lettuce|bok choy|celery/.test(t)) return 'spinach';
  if (/parsley|dill|herb|sage|thyme|rosemary|oregano|tarragon|chutney/.test(t)) return 'herbs';

  // Dairy, proteins, fats
  if (/paneer/.test(t)) return 'paneer';
  if (/tofu|tempeh/.test(t)) return 'tofu';
  if (/halloumi|ricotta|parmesan|feta|gouda|goat cheese|mozzarella|cheddar|cotija|queso|cheese/.test(t)) return 'cheese';
  if (/\bbutter\b/.test(t) && !/butter\s*bean|peanut\s*butter|almond\s*butter|cashew\s*butter|butternut|buttermilk/.test(t)) return 'butter';
  if (/ghee/.test(t)) return 'ghee';
  if (/honey|maple|agave|syrup/.test(t)) return 'honey';
  if (/\boil\b/.test(t)) return 'oil';
  if (/\bmilk\b/.test(t) && !/buttermilk/.test(t)) return 'milk';
  if (/curd|dahi|yogurt|cream|buttermilk|khoya|mawa/.test(t)) return 'curd';
  if (/egg/.test(t)) return 'egg';

  // Grains, breads, pasta, legumes
  if (/bagel/.test(t)) return 'bagel';
  if (/flour|atta|maida|besan|cornflour|cornstarch/.test(t)) return 'flour';
  if (/rice|poha|quinoa|oats|semolina|rava|upma|sabudana|millet|khichdi|biryani|pulao|jowar|ragi/.test(t)) return 'rice';
  if (/naan|roti|paratha|chapati|tortilla|wrap|pita|dosa|idli|pav|papdi|wonton/.test(t)) return 'flatbread';
  if (/bread|sourdough|bun|toast/.test(t)) return 'bread';
  if (/noodle|soba|ramen|udon|chow mein|hakka|vermicelli/.test(t)) return 'noodles';
  if (/pasta|spaghetti|penne|rigatoni|gnocchi|tortellini|lasagna/.test(t)) return 'pasta';
  if (/chickpea|chole|garbanzo/.test(t)) return 'chickpeas';
  if (/black urad|urad gota|kaali dal|whole urad/.test(t)) return 'black-urad-dal';
  if (/urad/.test(t)) return 'urad-dal';
  if (/masoor|red lentil/.test(t)) return 'masoor-dal';
  if (/chana dal/.test(t)) return 'chana-dal';
  if (/green moong|moong sprout|whole moong/.test(t)) return 'green-moong';
  if (/\bdal\b|lentil|moong|\btoor\b|\btur\b/.test(t)) return 'dal';
  if (/hummus|tahini/.test(t)) return 'tahini';
  if (/bean|rajma|edamame|cannellini/.test(t)) return 'beans';

  // Fruits, nuts, sweets
  if (/coconut/.test(t)) return 'coconut';
  if (/mango/.test(t)) return 'mango';
  if (/pineapple/.test(t)) return 'pineapple';
  if (/\bpear\b/.test(t)) return 'pear';
  if (/cashew|kaju/.test(t)) return 'cashew';
  if (/peanut|moongfali/.test(t)) return 'peanut';
  if (/almond/.test(t)) return 'almond';
  if (/pistachio|walnut|pine nut|nutmeg|\bnuts?\b/.test(t)) return 'nuts';
  if (/chocolate|cocoa|espresso|coffee/.test(t)) return 'chocolate';
  if (/jaggery|gur\b/.test(t)) return 'jaggery';
  if (/sugar|boora|sweetener|raisin|date/.test(t)) return 'sugar';

  // Spices, salt, seasonings
  if (/salt|namak|baking/.test(t)) return 'salt';
  if (/fennel|ajwain|carom|sesame|nigella|poppy|melon seed|\bpepper\b|seed/.test(t)) return 'seeds';
  if (/sauce|spice|powder|paste|vanilla|caper|sumac|mace|rose/.test(t)) return 'spice-jar';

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
      src={`/assets/ingredients-3d/${key}.png`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={`shrink-0 object-contain select-none ${className}`}
      style={{
        width: size,
        height: size,
        filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.12))',
      }}
    />
  );
};
