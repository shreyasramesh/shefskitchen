/** House-style dish photo generation (shared by /api/dish-photo and the Notion sync). */
import { put } from '@vercel/blob';
import { gemini, geminiImage, geminiText, HttpError, slugify } from './server.js';
import {
  buildDishPhotoPrompt,
  DISH_CHECK_MODEL,
  DISH_CHECK_SCHEMA,
  DISH_IMAGE_MODEL,
  dishCheckQuestion,
} from '../../shared/dishPhotoStyle.js';

export const IMAGE_EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/heic': 'heic' };

export async function generateDishPhoto(recipe: {
  slug?: string;
  title: string;
  collections?: string[];
  lines?: string[];
  steps?: string[];
}): Promise<string> {
  const title = recipe.title.trim();
  const slug = slugify(recipe.slug || title);
  let note: string | undefined;
  let lastReason = '';
  // Recipes that genuinely contain meat/fish (e.g. synced from Notion) may show it; never invent it
  const meatOk = /salmon|lox|fish|chicken|mutton|lamb|prawn|shrimp|tuna|bacon/i.test([title, ...(recipe.lines || [])].join(' '));
  for (let attempt = 1; attempt <= 2; attempt++) {
    const prompt =
      buildDishPhotoPrompt({ title, collections: recipe.collections || [], lines: recipe.lines || [], steps: recipe.steps || [] }, note, { vegetarian: !meatOk }) +
      (attempt > 1 ? ` Make it unmistakably ${title}.` : '');
    const img = geminiImage(
      await gemini(DISH_IMAGE_MODEL, {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1' } },
      })
    );
    if (!img) {
      lastReason = 'No image returned';
      continue;
    }
    const check = JSON.parse(
      geminiText(
        await gemini(DISH_CHECK_MODEL, {
          contents: [{ parts: [{ inline_data: { mime_type: img.mimeType, data: img.data } }, { text: dishCheckQuestion(title) }] }],
          generationConfig: { responseMimeType: 'application/json', responseSchema: DISH_CHECK_SCHEMA },
        })
      ) || '{}'
    ) as { showsDish?: boolean; hasMeatOrFish?: boolean; hasText?: boolean; reason?: string };
    lastReason = check.reason || '';
    if (check.showsDish && (meatOk || !check.hasMeatOrFish) && !check.hasText) {
      const saved = await put(`photos/${slug}.${IMAGE_EXT[img.mimeType] || 'png'}`, Buffer.from(img.data, 'base64'), {
        access: 'public',
        contentType: img.mimeType,
        addRandomSuffix: true,
      });
      return saved.url;
    }
    note = check.reason;
  }
  throw new HttpError(502, `Couldn't make a good photo (${lastReason || 'unknown reason'}).`);
}
