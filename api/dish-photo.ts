/**
 * POST /api/dish-photo   (needs the app passcode)
 *   { slug, title, collections?, lines?, steps? }            → generate a house-style photo
 *   { slug, title, image: base64, mimeType }                 → store the user's own photo instead
 * → { url }
 *
 * Generated photos use the exact same style as scripts/generate-dish-photos.mjs (shared/dishPhotoStyle.js),
 * are checked by Gemini (right dish, no meat/fish, no text) and stored in Vercel Blob.
 */
import { put } from '@vercel/blob';
import { handle, HttpError, requirePasscode, slugify } from './_lib/server.js';
import { generateDishPhoto, IMAGE_EXT as EXT } from './_lib/dishPhoto.js';

export const maxDuration = 300;


export const POST = handle(async request => {
  requirePasscode(request);
  const body = (await request.json()) as {
    slug?: string;
    title?: string;
    collections?: string[];
    lines?: string[];
    steps?: string[];
    image?: string;
    mimeType?: string;
  };
  const title = (body.title || '').trim();
  if (!title) throw new HttpError(400, 'Missing title.');
  const slug = slugify(body.slug || title);

  // 1) User supplied their own photo — just store it
  if (body.image) {
    const mime = body.mimeType || 'image/jpeg';
    if (!mime.startsWith('image/')) throw new HttpError(400, 'Not an image.');
    const bytes = Buffer.from(body.image, 'base64');
    if (bytes.length > 7 * 1024 * 1024) throw new HttpError(413, 'Photo is too large (max 7 MB).');
    const saved = await put(`photos/${slug}.${EXT[mime] || 'jpg'}`, bytes, { access: 'public', contentType: mime, addRandomSuffix: true });
    return { url: saved.url, generated: false };
  }

  // 2) Generate in the house style (verified, retried once)
  const url = await generateDishPhoto({ slug, title, collections: body.collections, lines: body.lines, steps: body.steps });
  return { url, generated: true };
});
