export interface RecipeLine {
  t: string;
  h: boolean;
}

export interface RecipeGroup {
  name: string | null;
  from: number;
  to: number;
}

export interface RecipeCell {
  label: string;
  col: number;
  span: [number, number] | null;
  full: boolean;
  track: number;
  shared: boolean;
  merge: boolean;
  timer: number | null;
  step: number | null;
}

export interface RecipeVideoSource {
  type: 'youtube';
  videoId: string;
  url: string;
  title: string;
  channel: string;
  thumbnail: string;
  isShort: boolean;
  importedAt: string;
}

export interface Recipe {
  id?: string;
  slug: string;
  title: string;
  collections: string[];
  serves: string;
  setup?: string;
  lines: RecipeLine[];
  groups: RecipeGroup[];
  steps: string[];
  cells: RecipeCell[];
  tracks: number;
  /** Present for recipes imported from a video */
  source?: RecipeVideoSource;
  /** Photo stored in the cloud (generated in house style, or the cook's own upload) */
  photoUrl?: string;
  /** How a user-added recipe was created */
  origin?: 'video' | 'name' | 'photo' | 'notion';
  /** Notion page this recipe was synced from */
  notionId?: string;
  notionLastEdited?: string;
  /** Saved to the cloud (Vercel Blob) — syncs across devices */
  cloud?: boolean;
  savedAt?: string;
  summary?: string;
  /** Video timestamp (seconds) where each step in `steps` starts */
  stepTimes?: Array<number | null>;
  keyMoments?: Array<{ seconds: number; caption: string }>;
  transcript?: Array<{ seconds: number; text: string }>;
  tips?: string[];
}

export type ThemeId = 'atelier' | 'hairline' | 'hearth';
export type AppView = 'home' | 'library' | 'cook' | 'calendar' | 'grocery' | 'kitchen' | 'plan';
export type CardMode = 'cook' | 'shop';
export type RecipeKind = 'food' | 'dessert' | 'drink';

export interface CookedEntry {
  slug: string;
  title: string;
  cookedAt: string;
}

/** Local YYYY-MM-DD -> dishes cooked on that date */
export type CookedLog = Record<string, CookedEntry[]>;

export interface ActiveTimer {
  slug: string;
  cellIndex: number;
  recipeTitle: string;
  stepLabel: string;
  totalSec: number;
  remainingSec: number;
  running: boolean;
  finished: boolean;
}

export interface RecipeProgress {
  mode: CardMode;
  baseServ: number;
  serv: number;
  done: number[];
  shop: number[];
  streak: number;
  pts: number;
  prevUnlocked: boolean;
}
