/**
 * Recipe + state storage on Vercel Blob. Everything is written as immutable, timestamped files
 * (`<prefix>/<timestamp>.json`) and older versions are deleted, so reads never hit a stale CDN copy.
 */
import { del, list, put } from '@vercel/blob';
import { HttpError, slugify } from './server.js';

type BlobInfo = { url: string; pathname: string; uploadedAt: Date };

export type StoredRecipe = {
  slug: string;
  title: string;
  lines: unknown[];
  steps: unknown[];
  photoUrl?: string;
  notionId?: string;
  [k: string]: unknown;
};

export async function listBlobs(prefix: string): Promise<BlobInfo[]> {
  const blobs: BlobInfo[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return blobs;
}

const newer = (a: BlobInfo, b: BlobInfo) =>
  new Date(a.uploadedAt).getTime() > new Date(b.uploadedAt).getTime() || (a.uploadedAt === b.uploadedAt && a.pathname > b.pathname);

export function latestByKey(blobs: BlobInfo[], keyIndex = 1) {
  const map = new Map<string, BlobInfo>();
  for (const b of blobs) {
    const key = b.pathname.split('/')[keyIndex];
    if (!key) continue;
    const cur = map.get(key);
    if (!cur || newer(b, cur)) map.set(key, b);
  }
  return map;
}

async function readJson<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { cache: 'no-store' });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Write `<dir>/<timestamp>.json` and delete older versions in that directory. */
async function putVersioned(dir: string, data: unknown) {
  const body = JSON.stringify(data);
  if (body.length > 2_000_000) throw new HttpError(413, 'Payload too large.');
  const before = await listBlobs(`${dir}/`);
  const saved = await put(`${dir}/${Date.now()}.json`, body, { access: 'public', contentType: 'application/json', addRandomSuffix: false });
  const stale = before.map(b => b.url).filter(u => u !== saved.url);
  if (stale.length) await del(stale);
  return saved;
}

/* ---------------- Recipes ---------------- */

export async function readAllRecipes(): Promise<StoredRecipe[]> {
  const latest = latestByKey(await listBlobs('recipes/'));
  const all = await Promise.all([...latest.values()].map(b => readJson<StoredRecipe>(b.url)));
  return all.filter(Boolean) as StoredRecipe[];
}

export async function saveRecipe(recipe: StoredRecipe): Promise<StoredRecipe> {
  if (!recipe || typeof recipe.title !== 'string' || !Array.isArray(recipe.lines) || !Array.isArray(recipe.steps)) {
    throw new HttpError(400, 'Invalid recipe.');
  }
  const slug = slugify(recipe.slug || recipe.title);
  if (!slug) throw new HttpError(400, 'Recipe needs a name.');
  const { cloud: _cloud, ...rest } = recipe as StoredRecipe & { cloud?: unknown };
  void _cloud;
  const data = { ...rest, slug, savedAt: new Date().toISOString() };
  await putVersioned(`recipes/${slug}`, data);
  return data;
}

export async function deleteRecipe(slug: string): Promise<void> {
  const blobs = await listBlobs(`recipes/${slug}/`);
  if (!blobs.length) throw new HttpError(404, 'Recipe not found.');
  const latest = latestByKey(blobs).get(slug);
  const urls = blobs.map(b => b.url);
  if (latest) {
    const r = await readJson<StoredRecipe>(latest.url);
    if (r?.photoUrl && /\.blob\.vercel-storage\.com\//.test(r.photoUrl)) urls.push(r.photoUrl);
  }
  await del(urls);
}

/* ---------------- Small JSON documents (e.g. Notion sync state) ---------------- */

export async function readDoc<T>(name: string): Promise<T | null> {
  const blobs = await listBlobs(`state/${name}/`);
  const latest = latestByKey(blobs, 1).get(name);
  return latest ? readJson<T>(latest.url) : null;
}

export async function writeDoc(name: string, data: unknown) {
  await putVersioned(`state/${name}`, data);
}
