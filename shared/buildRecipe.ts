/**
 * Build a full YessChef Recipe (ingredient lines, groups and flowchart cells) from a reviewed draft.
 * Shared by the app (Add recipe) and the server (Notion sync), so recipes look identical either way.
 */
import type { Recipe, RecipeCell, RecipeGroup, RecipeLine } from '../src/types/recipe';

/** The parts of a draft response this builder needs (see api/_lib/recipeDraft.ts) */
export interface DraftSource {
  origin: 'video' | 'name' | 'photo' | 'notion';
  title: string;
  summary: string;
  tips: string[];
  videoId?: string;
  sourceUrl?: string;
  videoTitle?: string;
  channel?: string;
  thumbnail?: string;
  isShort?: boolean;
  keyMoments?: Array<{ seconds: number; caption: string }>;
  transcript?: Array<{ seconds: number; text: string }>;
}

export interface DraftStep {
  text: string;
  label: string;
  startSeconds: number | null;
  timerMinutes: number | null;
}

export interface RecipeDraft {
  title: string;
  collection: string;
  servings: number | null;
  prepMinutes: number | null;
  cookMinutes: number | null;
  ingredientsText: string;
  steps: DraftStep[];
}

const STOP = new Set(['fresh', 'chopped', 'finely', 'sliced', 'diced', 'minced', 'large', 'small', 'medium', 'taste', 'optional', 'powder', 'whole', 'ground', 'cups', 'tbsp', 'tsp', 'grams']);

function keywords(line: string): string[] {
  return line
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .split(',')[0]
    .replace(/[^a-z\s-]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 3 && !STOP.has(w));
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/** Build a full Recipe (including the flowchart cells) from the reviewed draft. */
export function buildRecipeFromDraft(
  draft: RecipeDraft,
  extracted: DraftSource,
  opts: { existingSlugs?: Set<string>; photoUrl?: string; slug?: string; servesText?: string } = {}
): Recipe {
  // Lines + groups from the editable ingredients text
  const lines: RecipeLine[] = [];
  const groups: RecipeGroup[] = [];
  let groupName: string | null = null;
  let groupStart = 0;
  const closeGroup = () => {
    if (lines.length > groupStart) groups.push({ name: groupName, from: groupStart, to: lines.length - 1 });
  };
  draft.ingredientsText
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean)
    .forEach(t => {
      if (/:$/.test(t) && t.length < 40) {
        closeGroup();
        groupName = t.replace(/:$/, '');
        groupStart = lines.length; // groups include their header row (matches the Notion import format)
        lines.push({ t: groupName, h: true });
      } else {
        lines.push({ t, h: false });
      }
    });
  closeGroup();
  if (!groups.length) groups.push({ name: null, from: 0, to: Math.max(0, lines.length - 1) });

  const steps = draft.steps.filter(s => s.text.trim());
  const lastIngIdx = Math.max(0, lines.length - 1);

  // Each step becomes a flowchart column spanning the ingredient rows it mentions
  let prevSpan: [number, number] = [0, lastIngIdx];
  const cells: RecipeCell[] = steps.map((s, idx) => {
    const isLast = idx === steps.length - 1;
    const text = s.text.toLowerCase();
    const hits = lines
      .map((l, i) => (!l.h && keywords(l.t).some(k => text.includes(k)) ? i : -1))
      .filter(i => i >= 0);
    const span: [number, number] = hits.length ? [Math.min(...hits), Math.max(...hits)] : prevSpan;
    prevSpan = span;
    return {
      label: (s.label || s.text.split(/\s+/).slice(0, 2).join(' ')).toLowerCase(),
      col: idx,
      span: isLast ? null : span,
      full: isLast,
      track: isLast ? -1 : 0,
      shared: isLast,
      merge: false,
      timer: s.timerMinutes || null,
      step: idx,
    };
  });

  const serves = [
    draft.servings ? `Serves ${draft.servings}` : null,
    draft.prepMinutes ? `Prep ${draft.prepMinutes} min` : null,
    draft.cookMinutes ? `Cook ${draft.cookMinutes} min` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  // Unique, readable slug (don't collide with built-in or earlier recipes)
  const base = slugifyTitle(draft.title) || 'my-recipe';
  let slug = opts.slug || base;
  if (!opts.slug) for (let n = 2; opts.existingSlugs?.has(slug); n++) slug = `${base}-${n}`;

  const isVideo = extracted.origin === 'video' && !!extracted.videoId;
  return {
    slug,
    title: draft.title.trim() || extracted.title,
    collections: [draft.collection],
    serves: opts.servesText || serves || (isVideo ? 'Imported from video' : 'Added recipe'),
    lines,
    groups,
    steps: steps.map(s => s.text.trim()),
    cells,
    tracks: 1,
    summary: extracted.summary,
    origin: extracted.origin,
    photoUrl: opts.photoUrl,
    tips: extracted.tips,
    ...(isVideo
      ? {
          stepTimes: steps.map(s => s.startSeconds),
          keyMoments: extracted.keyMoments ?? [],
          transcript: extracted.transcript ?? [],
          source: {
            type: 'youtube' as const,
            videoId: extracted.videoId!,
            url: extracted.sourceUrl!,
            title: extracted.videoTitle || '',
            channel: extracted.channel || '',
            thumbnail: extracted.thumbnail || `https://i.ytimg.com/vi/${extracted.videoId}/maxresdefault.jpg`,
            isShort: !!extracted.isShort,
            importedAt: new Date().toISOString(),
          },
        }
      : {}),
  };
}

