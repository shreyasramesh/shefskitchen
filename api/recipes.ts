/**
 * Cloud storage for recipes added in the app or synced from Notion (Vercel Blob, store "yesschef-recipes").
 *
 *   GET    /api/recipes              → { recipes: Recipe[] }         (public)
 *   POST   /api/recipes  { recipe }  → { recipe }                    (passcode)
 *   DELETE /api/recipes?slug=…       → { deleted: slug }             (passcode)
 */
import { handle, HttpError, requirePasscode } from './_lib/server.js';
import { deleteRecipe, readAllRecipes, saveRecipe, type StoredRecipe } from './_lib/store.js';

export const maxDuration = 60;

export const GET = handle(async () => {
  const recipes = await readAllRecipes();
  return new Response(JSON.stringify({ recipes }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
});

export const POST = handle(async request => {
  requirePasscode(request);
  const { recipe } = (await request.json()) as { recipe?: StoredRecipe };
  if (!recipe) throw new HttpError(400, 'Missing recipe.');
  return { recipe: await saveRecipe(recipe) };
});

export const DELETE = handle(async request => {
  requirePasscode(request);
  const slug = new URL(request.url).searchParams.get('slug');
  if (!slug) throw new HttpError(400, 'Missing slug.');
  await deleteRecipe(slug);
  return { deleted: slug };
});
