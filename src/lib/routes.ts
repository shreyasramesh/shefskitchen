import type { MouseEvent } from 'react';
import type { AppView, CardMode } from '../types/recipe';

/**
 * URL routing for YessChef (no router dependency — plain History API).
 *
 * Canonical routes
 *   /                              Home (this week's plan)
 *   /week/:offset                  Home for another week   (/week/1 = next, /week/-1 = last)
 *   /library                       Recipe library (all)
 *   /library/:collection           Library filtered to a collection (slugified, e.g. /library/north-indian)
 *   /library?q=paneer              Library search (works with or without a collection)
 *   /recipe/:slug                  Recipe in Cook mode
 *   /recipe/:slug/shop             Recipe in Shop mode (ingredient checklist)
 *   /grocery                       Weekly grocery list
 *   /kitchen                       Kitchen / pantry
 *   /plan                          Plan settings
 *
 * Overlays (append to any route)
 *   ?modal=search                  Command palette (⌘K)
 *   ?modal=add                     Add recipe from video
 *
 * Aliases (redirect to the canonical route)
 *   /home, /today               -> /
 *   /recipes, /browse           -> /library
 *   /collection/:c, /c/:c       -> /library/:c
 *   /cook/:slug, /r/:slug       -> /recipe/:slug
 *   /shop/:slug                 -> /recipe/:slug/shop
 *   /groceries, /shopping, /list-> /grocery
 *   /pantry                     -> /kitchen
 *   /settings, /planner         -> /plan
 *   /search?q=…                 -> /library?q=…   (no q: opens the command palette)
 *   /add, /new                  -> /?modal=add
 *
 * Note: /recipes/* is reserved for static JSON (see vercel.json), so recipe pages live under /recipe/.
 */

export type RouteModal = 'search' | 'add' | null;

export interface Route {
  view: AppView;
  /** Collection slug (library only); null = All */
  collection: string | null;
  /** Recipe slug (cook view only) */
  slug: string | null;
  /** Cook/Shop mode for a recipe */
  mode: CardMode;
  /** Week offset for home */
  week: number;
  /** Library search query */
  q: string;
  modal: RouteModal;
}

export const DEFAULT_ROUTE: Route = {
  view: 'home',
  collection: null,
  slug: null,
  mode: 'cook',
  week: 0,
  q: '',
  modal: null,
};

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function findCollectionBySlug(collections: string[], slug: string): string | undefined {
  return collections.find(c => slugify(c) === slug);
}

const seg = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** Parse a pathname + search string into a Route. Unknown paths fall back to Home (notFound=true). */
export function parseRoute(pathname: string, search = ''): { route: Route; notFound: boolean } {
  const params = new URLSearchParams(search);
  const parts = pathname.replace(/\/+$/, '').split('/').filter(Boolean).map(seg);
  const modalParam = params.get('modal');
  const modal: RouteModal = modalParam === 'search' || modalParam === 'add' ? modalParam : null;
  const q = params.get('q') ?? '';
  const base: Route = { ...DEFAULT_ROUTE, modal };
  const [a, b, c] = parts.map(p => p.toLowerCase());
  const raw = parts; // keep original case for recipe slugs

  if (parts.length === 0 || a === 'home' || a === 'today') return { route: base, notFound: false };

  switch (a) {
    case 'week': {
      const n = Number.parseInt(b ?? '0', 10);
      return { route: { ...base, week: Number.isFinite(n) ? n : 0 }, notFound: !Number.isFinite(n) };
    }
    case 'library':
    case 'recipes':
    case 'browse':
      return { route: { ...base, view: 'library', collection: b ?? null, q }, notFound: false };
    case 'collection':
    case 'c':
      return { route: { ...base, view: 'library', collection: b ?? null, q }, notFound: !b };
    case 'recipe':
    case 'cook':
    case 'r':
      if (!raw[1]) return { route: { ...base, view: 'library' }, notFound: false };
      return {
        route: { ...base, view: 'cook', slug: raw[1], mode: c === 'shop' || params.get('mode') === 'shop' ? 'shop' : 'cook' },
        notFound: false,
      };
    case 'shop':
      if (!raw[1]) return { route: { ...base, view: 'grocery' }, notFound: false };
      return { route: { ...base, view: 'cook', slug: raw[1], mode: 'shop' }, notFound: false };
    case 'grocery':
    case 'groceries':
    case 'shopping':
    case 'list':
      return { route: { ...base, view: 'grocery' }, notFound: false };
    case 'kitchen':
    case 'pantry':
      return { route: { ...base, view: 'kitchen' }, notFound: false };
    case 'plan':
    case 'settings':
    case 'planner':
      return { route: { ...base, view: 'plan' }, notFound: false };
    case 'search':
      return q
        ? { route: { ...base, view: 'library', q }, notFound: false }
        : { route: { ...base, modal: 'search' }, notFound: false };
    case 'add':
    case 'new':
      return { route: { ...base, modal: 'add' }, notFound: false };
    default:
      return { route: base, notFound: true };
  }
}

/** Build the canonical URL (path + query) for a Route. */
export function buildPath(r: Partial<Route>): string {
  const route = { ...DEFAULT_ROUTE, ...r };
  let path = '/';
  const params = new URLSearchParams();

  switch (route.view) {
    case 'home':
      path = route.week ? `/week/${route.week}` : '/';
      break;
    case 'library':
      path = route.collection ? `/library/${encodeURIComponent(route.collection)}` : '/library';
      if (route.q.trim()) params.set('q', route.q.trim());
      break;
    case 'cook':
      path = route.slug
        ? `/recipe/${encodeURIComponent(route.slug)}${route.mode === 'shop' ? '/shop' : ''}`
        : '/library';
      break;
    case 'grocery':
      path = '/grocery';
      break;
    case 'kitchen':
      path = '/kitchen';
      break;
    case 'plan':
      path = '/plan';
      break;
  }
  if (route.modal) params.set('modal', route.modal);
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

/** Convenience builders for links. */
export const paths = {
  home: (week = 0) => buildPath({ view: 'home', week }),
  library: (collectionName?: string | null, q = '') =>
    buildPath({ view: 'library', collection: collectionName && collectionName !== 'All' ? slugify(collectionName) : null, q }),
  recipe: (slug: string, mode: CardMode = 'cook') => buildPath({ view: 'cook', slug, mode }),
  grocery: () => '/grocery',
  kitchen: () => '/kitchen',
  plan: () => '/plan',
  view: (v: AppView) => buildPath({ view: v }),
};

export function currentUrl(): string {
  return window.location.pathname + window.location.search;
}

/** True when a click should be left to the browser (new tab, new window, etc). */
export function isModifiedClick(e: MouseEvent): boolean {
  return e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
}
