/**
 * Shared shape + Gemini schema for recipe drafts, whatever the input
 * (YouTube video, a dish name, or a photo of a dish / written recipe).
 */

export interface DraftStep {
  text: string;
  label: string;
  startSeconds: number | null;
  endSeconds: number | null;
  timerMinutes: number | null;
}

export interface RecipeDraftResponse {
  origin: 'video' | 'name' | 'photo';
  /** For photos: was it a picture of the finished dish, or of a written/printed recipe? */
  photoKind?: 'dish' | 'recipe' | null;
  // Video-only
  videoId?: string;
  sourceUrl?: string;
  videoTitle?: string;
  channel?: string;
  thumbnail?: string;
  isShort?: boolean;
  // Common
  isRecipe: boolean;
  title: string;
  summary: string;
  servings: number | null;
  prepMinutes: number | null;
  cookMinutes: number | null;
  suggestedCollection: string | null;
  vegetarian: boolean;
  nonVegetarianItems: string[];
  ingredientSections: Array<{ name: string | null; items: string[] }>;
  steps: DraftStep[];
  keyMoments: Array<{ seconds: number; caption: string }>;
  transcript: Array<{ seconds: number; text: string }>;
  tips: string[];
}

export function draftSchema(opts: { video: boolean; photo: boolean }) {
  const properties: Record<string, unknown> = {
    isRecipe: { type: 'BOOLEAN', description: 'False if the input is not a dish/drink that can be cooked.' },
    title: { type: 'STRING', description: 'Short dish name, title case, no channel names or emojis.' },
    summary: { type: 'STRING', description: 'One sentence describing the dish.' },
    servings: { type: 'INTEGER', nullable: true },
    prepMinutes: { type: 'INTEGER', nullable: true },
    cookMinutes: { type: 'INTEGER', nullable: true },
    suggestedCollection: { type: 'STRING', nullable: true, description: 'Best matching collection from the provided list, verbatim.' },
    vegetarian: { type: 'BOOLEAN' },
    nonVegetarianItems: { type: 'ARRAY', items: { type: 'STRING' } },
    ingredientSections: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING', nullable: true, description: 'e.g. "For the tadka"; null for the main list.' },
          items: {
            type: 'ARRAY',
            items: { type: 'STRING' },
            description:
              'One ingredient per line: "<quantity> <unit> <ingredient>, <prep note>", e.g. "2 tbsp ghee", "1 medium onion, finely chopped", "Salt, to taste".',
          },
        },
        required: ['items'],
      },
    },
    steps: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          text: { type: 'STRING', description: 'Imperative instruction, 1–3 sentences, with quantities, heat and time cues.' },
          label: { type: 'STRING', description: '1–2 word lowercase verb phrase, e.g. "temper", "simmer", "fold in".' },
          ...(opts.video
            ? {
                startSeconds: { type: 'INTEGER', nullable: true, description: 'When this step starts in the video.' },
                endSeconds: { type: 'INTEGER', nullable: true },
              }
            : {}),
          timerMinutes: { type: 'INTEGER', nullable: true, description: 'Hands-off cooking/resting time for this step, if any.' },
        },
        required: ['text', 'label'],
      },
    },
    tips: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Up to 4 genuinely useful tips.' },
  };
  const required = ['isRecipe', 'title', 'summary', 'vegetarian', 'nonVegetarianItems', 'ingredientSections', 'steps', 'tips'];
  if (opts.video) {
    properties.keyMoments = {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { seconds: { type: 'INTEGER' }, caption: { type: 'STRING' } }, required: ['seconds', 'caption'] },
      description: 'Up to 8 visually important moments (e.g. "onions golden brown", "final plating").',
    };
    properties.transcript = {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { seconds: { type: 'INTEGER' }, text: { type: 'STRING' } }, required: ['seconds', 'text'] },
      description: 'Condensed, cleaned-up transcript of what is said (English), max ~60 segments.',
    };
    required.push('keyMoments', 'transcript');
  }
  if (opts.photo) {
    properties.photoKind = {
      type: 'STRING',
      enum: ['dish', 'recipe'],
      description: '"dish" if the photo shows prepared food; "recipe" if it shows written/printed recipe text (cookbook page, card, screenshot).',
    };
    required.push('photoKind');
  }
  return { type: 'OBJECT', properties, required };
}

export const COMMON_RULES = (collections: string[]) =>
  [
    '- Ingredients: every ingredient used, in the order used, with realistic quantities for the stated servings.',
    '  Group into sections only when there are clearly separate components (e.g. marinade, tadka, garnish).',
    '- Steps: 3–12 concise imperative steps covering the whole process in order. Merge tiny actions; split long ones.',
    '  Include heat levels, visual cues and times.',
    '- Write in English. Do not invent ingredients that are not used.',
    '- vegetarian = false if any meat, fish, seafood, or gelatin is used (eggs and dairy are fine); list them in nonVegetarianItems.',
    `- suggestedCollection must be one of: ${collections.length ? collections.join(' | ') : 'none (return null)'}.`,
  ].join('\n');

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : null);

export function normalizeDraft(
  data: Partial<RecipeDraftResponse>,
  base: Pick<RecipeDraftResponse, 'origin'> & Partial<RecipeDraftResponse>,
  collections: string[],
  fallbackTitle = 'Untitled recipe'
): RecipeDraftResponse {
  return {
    ...base,
    photoKind: data.photoKind ?? base.photoKind ?? null,
    isRecipe: data.isRecipe !== false,
    title: (data.title || fallbackTitle).trim(),
    summary: data.summary ?? '',
    servings: num(data.servings),
    prepMinutes: num(data.prepMinutes),
    cookMinutes: num(data.cookMinutes),
    suggestedCollection:
      data.suggestedCollection && collections.includes(data.suggestedCollection) ? data.suggestedCollection : null,
    vegetarian: data.vegetarian !== false,
    nonVegetarianItems: data.nonVegetarianItems ?? [],
    ingredientSections: (data.ingredientSections ?? [])
      .map(s => ({ name: s.name?.trim() || null, items: (s.items ?? []).map(i => i.trim()).filter(Boolean) }))
      .filter(s => s.items.length),
    steps: (data.steps ?? [])
      .filter(s => s && typeof s.text === 'string' && s.text.trim())
      .map(s => ({
        text: s.text.trim(),
        label: (s.label || s.text.split(/\s+/).slice(0, 2).join(' ')).toLowerCase().slice(0, 24),
        startSeconds: num(s.startSeconds),
        endSeconds: num(s.endSeconds),
        timerMinutes: num(s.timerMinutes) || null,
      })),
    keyMoments: (data.keyMoments ?? []).filter(k => num(k.seconds) !== null).slice(0, 8),
    transcript: (data.transcript ?? []).filter(t => t.text?.trim()).slice(0, 120),
    tips: (data.tips ?? []).slice(0, 4),
  };
}
