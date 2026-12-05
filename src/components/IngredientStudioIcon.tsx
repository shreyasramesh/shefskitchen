import React from 'react';

/**
 * Resolves any recipe or grocery ingredient string to one of our 57 bundled
 * Microsoft Fluent 3D glossy food & pantry icons in /assets/ingredients-3d/*.png.
 */
export function detectCute3DKey(text: string): string {
  const t = text.toLowerCase();

  // Drinks / water / ice
  if (/\bice\b/.test(t)) return 'ice';
  if (/^water\b|hot water|cold water|warm water|boiling water/.test(t)) return 'water';
  if (/broth|stock/.test(t)) return 'broth';
  if (/croissant|pastry|danish/.test(t)) return 'croissant';

  // Specific fresh produce
  if (/sweet potato/.test(t)) return 'sweet-potato';
  if (/potato|aloo/.test(t)) return 'potato';
  if (/cucumber/.test(t)) return 'cucumber';
  if (/zucchini|courgette/.test(t)) return 'zucchini';
  if (/okra|bhindi/.test(t)) return 'okra';
  if (/cauliflower|gobi|broccoli/.test(t)) return 'cauliflower';
  if (/eggplant|brinjal|baingan|aubergine/.test(t)) return 'eggplant';
  if (/tomato|marinara|passata/.test(t)) return 'tomato';
  if (/onion|shallot|scallion|leek/.test(t)) return 'onion';
  if (/garlic/.test(t)) return 'garlic';
  if (/ginger/.test(t)) return 'ginger';
  if (/lemon/.test(t)) return 'lemon';
  if (/lime/.test(t)) return 'lime';
  if (/bell pepper|capsicum/.test(t)) return 'bell-pepper';
  if (/pepper flakes|chilli flakes|chili flakes/.test(t)) return 'chilli-flakes';
  if (/green chill|jalape|serrano/.test(t)) return 'green-chilli';
  if (/red chill|chill|paprika|cayenne/.test(t)) return 'chilli';
  if (/mushroom|shiitake|portobello/.test(t)) return 'mushroom';
  if (/carrot|gajar/.test(t)) return 'carrot';
  if (/avocado/.test(t)) return 'avocado';
  if (/\bpeas\b|matar/.test(t)) return 'peas';
  if (/\bcorn\b|sweetcorn/.test(t)) return 'corn';
  if (/olive\b/.test(t) && !/oil/.test(t)) return 'olive';

  // Herbs & greens
  if (/curry leave|kadi patta/.test(t)) return 'curry-leaves';
  if (/spinach|palak|methi|fenugreek|kale|arugula|rocket|lettuce|cabbage|bok choy|celery/.test(t)) return 'spinach';
  if (/basil|coriander|cilantro|mint|parsley|dill|herb|sage|thyme|rosemary|oregano|chive|tarragon|bay leaf|bay leave|pesto|chutney|zhoug/.test(t)) return 'herbs';

  // Dairy, proteins, fats
  if (/paneer/.test(t)) return 'paneer';
  if (/tofu|tempeh/.test(t)) return 'tofu';
  if (/halloumi|ricotta|parmesan|feta|gouda|goat cheese|mozzarella|cheddar|cotija|queso|cheese/.test(t)) return 'cheese';
  if (/\bbutter\b/.test(t) && !/butter\s*bean|peanut\s*butter|almond\s*butter|cashew\s*butter|butternut|buttermilk/.test(t)) return 'butter';
  if (/ghee/.test(t)) return 'ghee';
  if (/honey|maple|agave|syrup/.test(t)) return 'honey';
  if (/oil/.test(t)) return 'oil';
  if (/curd|dahi|yogurt|cream|milk|buttermilk|khoya/.test(t)) return 'curd';
  if (/egg/.test(t)) return 'egg';

  // Grains, breads, pasta, legumes
  if (/bagel/.test(t)) return 'bagel';
  if (/naan|roti|paratha|chapati|tortilla|wrap|pita|dosa|idli|pav/.test(t)) return 'flatbread';
  if (/bread|sourdough|bun|toast|flour|atta|maida|besan/.test(t)) return 'bread';
  if (/noodle|soba|ramen|udon|chow mein|hakka/.test(t)) return 'noodles';
  if (/pasta|spaghetti|penne|gnocchi|tortellini|lasagna/.test(t)) return 'pasta';
  if (/rice|poha|quinoa|oats|semolina|rava|upma|sabudana|millet|khichdi|biryani|pulao/.test(t)) return 'rice';
  if (/chickpea|chole|garbanzo/.test(t)) return 'chickpeas';
  if (/dal|lentil|moong|toor|tur|urad|chana|masoor/.test(t)) return 'dal';
  if (/hummus|tahini/.test(t)) return 'tahini';
  if (/bean|rajma|edamame/.test(t)) return 'beans';

  // Fruits, nuts, sweets
  if (/coconut/.test(t)) return 'coconut';
  if (/mango/.test(t)) return 'mango';
  if (/pineapple/.test(t)) return 'pineapple';
  if (/\bpear\b/.test(t)) return 'pear';
  if (/cashew|almond|pistachio|peanut|walnut|pine nut|nut/.test(t)) return 'nuts';
  if (/chocolate|cocoa|espresso|coffee/.test(t)) return 'chocolate';
  if (/sugar|jaggery/.test(t)) return 'sugar';

  // Spices, salt, seasonings
  if (/black pepper|peppercorn/.test(t)) return 'black-pepper';
  if (/salt|namak|baking/.test(t)) return 'salt';
  if (/turmeric|haldi/.test(t)) return 'turmeric';
  if (/cumin|jeera/.test(t)) return 'cumin';
  if (/garam masala|chaat masala|sambar|curry powder|masala/.test(t)) return 'garam-masala';
  if (/tamarind|imli|amchur|amchoor/.test(t)) return 'tamarind';
  if (/soy sauce|tamari|coconut aminos/.test(t)) return 'soy-sauce';
  if (/mustard|fennel|cardamom|clove|cinnamon|ajwain|sesame|\bpepper\b|nigella|seed/.test(t)) return 'seeds';
  if (/hing|asafoetida|sauce|vinegar|miso|gochujang|spice|powder|paste/.test(t)) return 'spice-jar';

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
