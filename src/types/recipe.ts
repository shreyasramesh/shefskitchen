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
}

export type ThemeId = 'atelier' | 'hairline' | 'hearth';
export type AppView = 'home' | 'library' | 'cook' | 'grocery' | 'kitchen' | 'plan';
export type CardMode = 'cook' | 'shop';
export type RecipeKind = 'food' | 'dessert' | 'drink';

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
