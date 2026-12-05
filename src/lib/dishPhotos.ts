import type { Recipe } from '../types/recipe';
import { YFL_VIDEOS } from '../data/yflVideos';

// All 134 Notion recipes + 3 starter cocktails have dedicated, verified dish photos
// stored locally in /assets/recipes/<slug>.jpg.
const DEDICATED_SLUGS = new Set([
  'aloo-gobi', 'aloo-paratha', 'apollo-bagels', 'avocado-toast-with-egg', 'baba-ganoush',
  'batatyache-kaap', 'besan-laddu', 'bhindi-masala', 'black-bean-tacos', 'burrito-bowl',
  'cauliflower-chickpea-curry', 'cauliflower-gnocchi-with-zhoug-feta', 'cheesy-mushroom-basil-momo-pockets',
  'chickpea-salad', 'chole', 'chuppi-masala-dosa', 'coconut-chutney', 'creamy-tomato-soup',
  'crispy-paneer-sandwich', 'cucumber-raita', 'curd-rice', 'dahi-bhalla-papdi-chaat', 'dal-khichdi',
  'dal-makhani', 'dal-tadka', 'dhokla', 'egg-fried-rice', 'eggless-triple-chocolate-cheesecake',
  'eggplant-parmigiana', 'falafel-bowl', 'feta-and-olive-oil-dip', 'freezer-aisle-fried-rice',
  'fresh-spring-rolls', 'fudge-brownie-cheesecake-bars', 'gajar-halwa-cookie', 'gajar-ka-halwa',
  'garlic-naan', 'ghee-mysore-pak', 'gnocchi-in-sage-butter', 'greek-salad',
  'green-moong-sprouts-cheela', 'grilled-cheese-with-goat-gouda', 'guacamole', 'gulab-jamun',
  'gyoza-soup', 'hara-bhara-kebab', 'hearty-vegetable-white-bean-soup', 'hidden-veggie-protein-pasta',
  'huevos-rancheros', 'hummus', 'hummus-roasted-vegetable-wraps', 'hyderabadi-paneer-masala',
  'idli', 'instant-sabudana-vada', 'instant-sponge-dosa', 'jeera-rice', 'kachumber-salad',
  'kadai-paneer', 'karauni-basque-cheesecake', 'kerala-vegetable-stew', 'khatti-meethi-kaddu-ki-sabzi',
  'lasooni-corn-palak', 'lemon-rice', 'lentil-roasted-vegetable-salad', 'maddur-vada',
  'maharashtrian-baingan', 'malai-kofta', 'mango-roll-cake', 'mapo-tofu', 'masala-omelette',
  'matar-paneer', 'mediterranean-pasta-salad', 'medu-vada', 'millet-dosa', 'minestrone',
  'mint-coriander-chutney', 'misal-pav', 'miso-soup', 'moong-dal-khichdi',
  'moong-dal-pakode-ki-chaat', 'mushroom-masala', 'mushroom-risotto', 'nova-lox-bagel',
  'pad-woon-sen', 'palak-paneer', 'paneer-afghani', 'paneer-butter-masala', 'paneer-ghee-roast',
  'paneer-tikka', 'peanut-chutney', 'peanut-noodles-with-crunchy-veg', 'pear-blue-cheese-salad',
  'pepper-rasam', 'pesto-pasta', 'phulka', 'pineapple-gojju', 'poha',
  'portobello-goat-cheese-sourdough-sandwich', 'quesadillas', 'quinoa-black-bean-stuffed-peppers',
  'quinoa-bowl-with-tahini-lemon', 'rajma', 'rava-upma', 'regular-dosa', 'rice-kheer',
  'roasted-tomato-pasta', 'sabudana-khichdi', 'sambar', 'samosa', 'samosa-danish',
  'santa-fe-salad', 'shakshuka', 'shaved-paneer-sandwich', 'shrikhand', 'silken-tofu',
  'smoked-salmon-new-potato-salad', 'soba-noodle-salad', 'spanakopita', 'spinach-ricotta-pasta-bake',
  'sweet-potato-black-bean-tacos', 'sweet-potato-fries', 'tender-coconut-pulao', 'thai-green-curry',
  'tortellini-spinach-soup', 'veg-crispy-honey-chilli-noodles', 'vegetable-biryani',
  'vegetable-dumplings', 'vegetable-pad-thai', 'vegetable-pakora', 'vegetable-pulao',
  'vegetable-tom-kha-soup', 'veggie-frittata', 'ven-pongal', 'zesty-chickpea-and-avocado-toast',
  'spicy-mango-margarita', 'cardamom-espresso-martini', 'masala-chai-old-fashioned',
  'temperance', 'blakes-margherita', 'electric-youth', 'paper-plane', 'carajillo-batched',
  'golden-detox', 'the-night-manager', 'chai-tea-ni', 'lychee-on-the-beach', 'paanwala',
  'miss-narangi', 'the-neighbors-wife', 'lets-get-cozy', 'calcutta-express', 'mr-figgin',
  'mint-remedy', 'mimosa-bar', 'aperol-spritz', 'ananas-nimbu-pani', 'bumble-bee-cooler',
  'lilikoi-jaljeera', 'kesari-shikanji', 'mango-lassi', 'bees-knees', 'espresso-martini-tequila',
]);

export interface DishImageInfo {
  src: string;
  /** Local photo to fall back to if a remote image fails to load */
  fallback?: string;
  /** Square-crop focus for 16:9 video thumbnails (see src/data/yflVideos.ts) */
  crop?: { x: number; y: number; z: number };
  credit?: string;
}

function localPhoto(recipe: Recipe): string {
  if (DEDICATED_SLUGS.has(recipe.slug)) return `/assets/recipes/${recipe.slug}.jpg`;
  const cols = (recipe.collections || []).join(' ').toLowerCase();
  if (cols.includes('cocktail')) return '/assets/recipes/spicy-mango-margarita.jpg';
  if (cols.includes('dessert')) return '/assets/recipes/gulab-jamun.jpg';
  if (cols.includes('south indian')) return '/assets/recipes/chuppi-masala-dosa.jpg';
  if (cols.includes('paneer')) return '/assets/recipes/paneer-butter-masala.jpg';
  return '/assets/recipes/dal-tadka.jpg';
}

/** Best photo for a recipe: its own imported video → Your Food Lab video → local photo. */
export function getDishImage(recipe: Recipe): DishImageInfo {
  const local = localPhoto(recipe);
  if (recipe.photoUrl) return { src: recipe.photoUrl, fallback: local };
  if (recipe.source && !YFL_VIDEOS[recipe.slug]) {
    return {
      src: `https://i.ytimg.com/vi/${recipe.source.videoId}/maxresdefault.jpg`,
      fallback: local,
      crop: { x: 50, y: 50, z: 1 },
      credit: recipe.source.channel,
    };
  }
  const yfl = YFL_VIDEOS[recipe.slug];
  if (yfl) {
    return { src: `https://i.ytimg.com/vi/${yfl.videoId}/maxresdefault.jpg`, fallback: local, crop: yfl.crop, credit: 'Your Food Lab' };
  }
  return { src: local };
}

/** Plain URL (for places that can't apply a crop) */
export function getDishPhoto(recipe: Recipe, _slotIndex = 0): string {
  return getDishImage(recipe).src;
}
