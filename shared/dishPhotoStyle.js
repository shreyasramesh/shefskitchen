/**
 * YessChef house style for generated dish photos — the single source of truth used by both
 * scripts/generate-dish-photos.mjs (CLI) and api/dish-photo.ts (in-app). Change it here only,
 * and only together with regenerating every generated photo, or the library stops looking consistent.
 * See .agents/skills/yesschef-dish-photos/SKILL.md.
 */

/** Pinned image model (Gemini "Nano Banana Pro") */
export const DISH_IMAGE_MODEL = 'gemini-3-pro-image';
/** Model that checks each generated photo */
export const DISH_CHECK_MODEL = 'gemini-flash-latest';

const clean = t =>
  String(t)
    .replace(/\([^)]*\)/g, '')
    .replace(/^[\d\s/½¼¾.–-]+(tbsp|tsp|cups?|g|kg|ml|l|oz|cloves?|medium|large|small|pinch|handful)?\b\s*/i, '')
    .split(',')[0]
    .trim();

/**
 * @param {{ title: string, collections?: string[], lines?: string[], steps?: string[] }} r
 * @param {string} [note] extra guidance, e.g. a mistake to avoid
 * @param {{ vegetarian?: boolean }} [opts] set vegetarian=false only for recipes that really contain meat/fish
 */
export function buildDishPhotoPrompt(r, note, opts = {}) {
  const cols = (r.collections || []).join(', ');
  const isDrink = /cocktail|drink/i.test(cols);
  const isDessert = /dessert/i.test(cols);
  const ingredients = (r.lines || [])
    .map(clean)
    .filter(s => s && !/^(salt|water|oil)\b/i.test(s))
    .slice(0, 10)
    .join(', ');
  const finish = r.steps && r.steps.length ? ` How it is finished: ${String(r.steps[r.steps.length - 1]).slice(0, 220)}` : '';
  return [
    `Professional editorial food photograph of "${r.title}"${cols ? ` (${cols})` : ''}.`,
    ingredients ? `Visible key ingredients: ${ingredients}.` : '',
    finish,
    isDrink
      ? 'A single drink in the correct glassware with its garnish, on a dark marble bar top, moody warm side light.'
      : isDessert
      ? 'A generous portion on simple ceramic tableware, texture clearly visible.'
      : 'Served the way it is traditionally served, in an appropriate bowl or plate, ready to eat.',
    opts.vegetarian === false
      ? 'Show only what the recipe contains; nothing extra.'
      : 'Strictly vegetarian: absolutely no meat, poultry, fish or seafood anywhere in the frame.',
    isDrink
      ? 'Realistic, shallow depth of field.'
      : 'Natural soft daylight, 45-degree angle, shallow depth of field, neutral linen or warm wood surface, appetizing and realistic.',
    'Square composition with the dish centered and filling most of the frame. No text, no labels, no logos, no packaging, no hands, no people, no cutlery clutter.',
    note ? `Avoid this mistake from the previous photo: ${note}.` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

export const DISH_CHECK_SCHEMA = {
  type: 'OBJECT',
  properties: {
    showsDish: { type: 'BOOLEAN' },
    hasMeatOrFish: { type: 'BOOLEAN' },
    hasText: { type: 'BOOLEAN' },
    reason: { type: 'STRING' },
  },
  required: ['showsDish', 'hasMeatOrFish', 'hasText', 'reason'],
};

export const dishCheckQuestion = title =>
  `Does this photo clearly and realistically show the dish "${title}"? Is there any meat, poultry, fish or seafood visible? Is there any text or logo?`;
