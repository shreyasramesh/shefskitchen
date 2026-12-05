/**
 * POST /api/draft-recipe   (needs the app passcode)
 *   { mode: 'name',  name: string, notes?: string, collections?: string[] }
 *   { mode: 'photo', image: base64, mimeType: string, notes?: string, collections?: string[] }
 *
 * Writes a recipe draft from just a dish name, or from a photo — either of the finished dish
 * (Gemini identifies it and writes a recipe) or of a written/printed recipe (Gemini transcribes it).
 */
import { gemini, geminiText, handle, HttpError, requirePasscode } from './_lib/server.js';
import { COMMON_RULES, draftSchema, normalizeDraft, type RecipeDraftResponse } from './_lib/recipeDraft.js';

export const maxDuration = 120;

const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
const MAX_IMAGE_BYTES = 7 * 1024 * 1024;

export const POST = handle(async request => {
  requirePasscode(request);
  const body = (await request.json()) as {
    mode?: 'name' | 'photo';
    name?: string;
    image?: string;
    mimeType?: string;
    notes?: string;
    collections?: string[];
  };
  const collections = Array.isArray(body.collections) ? body.collections.slice(0, 40) : [];
  const notes = (body.notes || '').slice(0, 600);

  let parts: unknown[];
  let fallbackTitle = 'Untitled recipe';
  if (body.mode === 'name') {
    const name = (body.name || '').trim().slice(0, 120);
    if (!name) throw new HttpError(400, 'Type a dish name.');
    fallbackTitle = name;
    parts = [
      {
        text: [
          `Write a reliable, home-cook-friendly recipe for: "${name}".`,
          notes ? `The cook adds: ${notes}` : '',
          'Use the classic, well-loved version of the dish (Indian dishes the way a good home cook in India makes them).',
          'Serves 2–4 unless the dish is normally made in bigger batches.',
          '',
          'Rules:',
          COMMON_RULES(collections),
          '- If this is not a real dish or drink, set isRecipe=false.',
        ]
          .filter(Boolean)
          .join('\n'),
      },
    ];
  } else if (body.mode === 'photo') {
    if (!body.image || !body.mimeType?.startsWith('image/')) throw new HttpError(400, 'Attach a photo.');
    if (body.image.length * 0.75 > MAX_IMAGE_BYTES) throw new HttpError(413, 'That photo is too large (max 7 MB).');
    parts = [
      { inline_data: { mime_type: body.mimeType, data: body.image } },
      {
        text: [
          'Look at this photo.',
          '- If it shows written or printed recipe text (cookbook page, recipe card, screenshot, handwritten note): set photoKind="recipe"',
          '  and transcribe that recipe faithfully, keeping its quantities and steps (tidy the wording, fix obvious OCR slips).',
          '- If it shows a prepared dish or drink: set photoKind="dish", identify the dish as specifically as you can, and write a',
          '  reliable home-cook recipe that would produce what is pictured.',
          notes ? `The cook adds: ${notes}` : '',
          '',
          'Rules:',
          COMMON_RULES(collections),
          '- If the photo shows neither food nor a recipe, set isRecipe=false.',
        ]
          .filter(Boolean)
          .join('\n'),
      },
    ];
  } else {
    throw new HttpError(400, 'Unknown mode.');
  }

  const json = await gemini(MODEL, {
    contents: [{ parts }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: draftSchema({ video: false, photo: body.mode === 'photo' }),
      temperature: 0.3,
    },
  });
  let data: Partial<RecipeDraftResponse>;
  try {
    data = JSON.parse(geminiText(json));
  } catch {
    throw new HttpError(502, 'The model returned an unreadable response. Try again.');
  }
  return normalizeDraft(data, { origin: body.mode }, collections, fallbackTitle);
});
