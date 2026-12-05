import type { Recipe } from '../types/recipe';

/* ------------------------------------------------------------------ */
/*  Passcode (protects saving + anything that spends Gemini credits)    */
/* ------------------------------------------------------------------ */

const PASSCODE_KEY = 'yesschef-passcode';

export function getPasscode(): string {
  try {
    return localStorage.getItem(PASSCODE_KEY) || '';
  } catch {
    return '';
  }
}

export function setPasscode(code: string) {
  try {
    localStorage.setItem(PASSCODE_KEY, code.trim());
  } catch {
    /* ignore */
  }
}

export class PasscodeError extends Error {}

async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const r = await fetch(path, {
    ...init,
    headers: {
      ...(init.json !== undefined ? { 'Content-Type': 'application/json' } : {}),
      'x-yesschef-passcode': getPasscode(),
      ...(init.headers || {}),
    },
    body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
  });
  const data = await r.json().catch(() => null);
  if (r.status === 401) throw new PasscodeError(data?.error || 'Passcode required.');
  if (!r.ok || !data) throw new Error(data?.error || `Request failed (${r.status}).`);
  return data as T;
}

/* ------------------------------------------------------------------ */
/*  Drafts                                                              */
/* ------------------------------------------------------------------ */

/** Shape returned by /api/extract-recipe and /api/draft-recipe (mirrors api/_lib/recipeDraft.ts) */
export interface RecipeDraftResponse {
  origin: 'video' | 'name' | 'photo';
  photoKind?: 'dish' | 'recipe' | null;
  videoId?: string;
  sourceUrl?: string;
  videoTitle?: string;
  channel?: string;
  thumbnail?: string;
  isShort?: boolean;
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
  steps: Array<{ text: string; label: string; startSeconds: number | null; endSeconds: number | null; timerMinutes: number | null }>;
  keyMoments: Array<{ seconds: number; caption: string }>;
  transcript: Array<{ seconds: number; text: string }>;
  tips: string[];
}
/** @deprecated kept for older imports */
export type ExtractedRecipe = RecipeDraftResponse;

export function requestExtraction(url: string, collections: string[], signal?: AbortSignal) {
  return api<RecipeDraftResponse>('/api/extract-recipe', { method: 'POST', json: { url, collections }, signal });
}

export function requestDraftFromName(name: string, collections: string[], notes = '', signal?: AbortSignal) {
  return api<RecipeDraftResponse>('/api/draft-recipe', { method: 'POST', json: { mode: 'name', name, notes, collections }, signal });
}

export function requestDraftFromPhoto(image: string, mimeType: string, collections: string[], notes = '', signal?: AbortSignal) {
  return api<RecipeDraftResponse>('/api/draft-recipe', {
    method: 'POST',
    json: { mode: 'photo', image, mimeType, notes, collections },
    signal,
  });
}

/** Generate a house-style photo (or store the cook's own photo when `image` is given). */
export function requestDishPhoto(
  recipe: Pick<Recipe, 'slug' | 'title' | 'collections' | 'lines' | 'steps'>,
  own?: { image: string; mimeType: string }
) {
  return api<{ url: string; generated: boolean }>('/api/dish-photo', {
    method: 'POST',
    json: {
      slug: recipe.slug,
      title: recipe.title,
      collections: recipe.collections,
      lines: recipe.lines.filter(l => !l.h).map(l => l.t),
      steps: recipe.steps,
      ...(own || {}),
    },
  });
}

/* ------------------------------------------------------------------ */
/*  Cloud library                                                       */
/* ------------------------------------------------------------------ */

export async function fetchCloudRecipes(): Promise<Recipe[]> {
  const data = await api<{ recipes: Recipe[] }>('/api/recipes', { method: 'GET' });
  return (data.recipes || []).map(r => ({ ...r, cloud: true }));
}

export async function saveRecipeToCloud(recipe: Recipe): Promise<Recipe> {
  const { cloud: _c, ...rest } = recipe;
  void _c;
  const data = await api<{ recipe: Recipe }>('/api/recipes', { method: 'POST', json: { recipe: rest } });
  return { ...data.recipe, cloud: true };
}

export interface NotionSyncResult {
  added: string[];
  updated: string[];
  failed: Array<{ title: string; error: string }>;
  pending: string[];
  removedInNotion: string[];
}

/** Pull new/edited recipes from the Notion cookbook into the cloud library. */
export function syncFromNotion(opts: { limit?: number } = {}) {
  return api<NotionSyncResult>('/api/notion-sync', { method: 'POST', json: opts });
}

export async function deleteRecipeFromCloud(slug: string): Promise<void> {
  await api(`/api/recipes?slug=${encodeURIComponent(slug)}`, { method: 'DELETE' });
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Same rules as the server — lets the UI validate links instantly. */
export function looksLikeYouTube(url: string): boolean {
  return /(?:youtube\.com\/(?:watch\?.*v=|shorts\/|live\/|embed\/)|youtu\.be\/)[\w-]{11}/i.test(url.trim());
}

export function fmtTimestamp(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

export function parseTimestamp(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  const parts = t.split(':').map(p => Number(p));
  if (parts.some(n => !Number.isFinite(n) || n < 0)) return null;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

/** Read a File as base64 (no data: prefix), downscaling big photos to keep uploads fast. */
export async function fileToBase64(file: File, maxSide = 1600): Promise<{ data: string; mimeType: string; previewUrl: string }> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (bitmap && Math.max(bitmap.width, bitmap.height) > maxSide) {
    const scale = maxSide / Math.max(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    return { data: dataUrl.split(',')[1], mimeType: 'image/jpeg', previewUrl: dataUrl };
  }
  const dataUrl: string = await new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(file);
  });
  return { data: dataUrl.split(',')[1], mimeType: file.type || 'image/jpeg', previewUrl: dataUrl };
}

/** Ingredient sections <-> editable text ("Section name:" lines start a new section) */
export function sectionsToText(sections: RecipeDraftResponse['ingredientSections']): string {
  return sections
    .map(s => [s.name ? `${s.name.replace(/:$/, '')}:` : null, ...s.items].filter(Boolean).join('\n'))
    .join('\n\n');
}

export { buildRecipeFromDraft, slugifyTitle } from '../../shared/buildRecipe';
export type { DraftStep, RecipeDraft } from '../../shared/buildRecipe';

export function youTubeEmbedUrl(videoId: string, startSeconds = 0, autoplay = false): string {
  const p = new URLSearchParams({ rel: '0', modestbranding: '1', playsinline: '1' });
  if (startSeconds) p.set('start', String(Math.floor(startSeconds)));
  if (autoplay) p.set('autoplay', '1');
  return `https://www.youtube-nocookie.com/embed/${videoId}?${p.toString()}`;
}
