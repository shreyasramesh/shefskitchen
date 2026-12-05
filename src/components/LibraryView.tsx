import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { RefreshCw, Search, X } from 'lucide-react';
import { PageFrame, PageHeader } from './ui';
import type { Recipe, RecipeProgress } from '../types/recipe';
import { AirbnbCategoryBar, collectionToIcon3D } from './AirbnbIcons3D';
import { AirbnbRecipeCard, AirbnbRecipeShelf } from './AirbnbRecipeShelf';

interface LibraryViewProps {
  recipes: Recipe[];
  collections: string[];
  selectedCollection: string;
  onSelectCollection: (col: string) => void;
  /** Controlled search query (synced to ?q= in the URL) */
  query?: string;
  onQueryChange?: (q: string) => void;
  onSyncNotion?: () => void;
  cartSlugs?: Set<string>;
  onToggleCart?: (slug: string) => void;
  /** Recipes you added (app, video, Notion) — newest first, shown as the first shelf */
  recentlyAdded?: Recipe[];
  notionSyncing?: boolean;
  progressMap: Record<string, RecipeProgress>;
  onOpenRecipe: (slug: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  recipes,
  collections,
  selectedCollection,
  onSelectCollection,
  query: controlledQuery,
  onQueryChange,
  onSyncNotion,
  cartSlugs,
  onToggleCart,
  recentlyAdded = [],
  notionSyncing,
  onOpenRecipe,
}) => {
  const [localQuery, setLocalQuery] = useState('');
  const query = controlledQuery ?? localQuery;
  const setQuery = (q: string) => (onQueryChange ? onQueryChange(q) : setLocalQuery(q));

  const categoryItems = useMemo(
    () => [
      { id: 'All', label: 'All', kind: 'all' as const },
      ...collections.map(c => ({
        id: c,
        label: c,
        kind: collectionToIcon3D(c),
      })),
    ],
    [collections]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipes.filter(r => {
      if (selectedCollection !== 'All' && !r.collections.includes(selectedCollection)) return false;
      if (!q) return true;
      const inTitle = r.title.toLowerCase().includes(q);
      const inCol = r.collections.some(c => c.toLowerCase().includes(q));
      const inIng = r.lines.some(l => l.t.toLowerCase().includes(q));
      return inTitle || inCol || inIng;
    });
  }, [recipes, selectedCollection, query]);

  const grouped = useMemo(() => {
    if (selectedCollection !== 'All' || query.trim()) {
      return [{ name: selectedCollection === 'All' ? 'Matching Recipes' : selectedCollection, items: filtered }];
    }
    const map = new Map<string, Recipe[]>();
    collections.forEach(c => map.set(c, []));
    filtered.forEach(r => {
      const primary = r.collections[0] || 'Recipes to Try';
      if (!map.has(primary)) map.set(primary, []);
      map.get(primary)!.push(r);
    });
    return [...map.entries()]
      .filter(([, list]) => list.length > 0)
      .map(([name, items]) => ({ name, items }));
  }, [filtered, collections, selectedCollection, query]);

  const showCarousels = selectedCollection === 'All' && !query.trim();

  return (
    <PageFrame>
      <PageHeader
        title={selectedCollection === 'All' ? 'Library' : selectedCollection}
        subtitle={
          query.trim()
            ? `${filtered.length} ${filtered.length === 1 ? 'recipe matches' : 'recipes match'} “${query.trim()}”`
            : selectedCollection === 'All'
            ? `${filtered.length} recipes across ${collections.length} collections`
            : `${filtered.length} ${filtered.length === 1 ? 'recipe' : 'recipes'}`
        }
        actions={
          <>
          {onSyncNotion && (
            <button
              type="button"
              onClick={onSyncNotion}
              disabled={notionSyncing}
              title="Pull new and edited recipes from your Notion cookbook"
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold disabled:cursor-wait disabled:opacity-70"
              style={{ borderColor: 'var(--hairline-strong)', background: 'var(--surface-raised)', color: 'var(--ink)' }}
            >
              <RefreshCw className={`h-4 w-4 ${notionSyncing ? 'animate-spin' : ''}`} />
              {notionSyncing ? 'Syncing…' : 'Sync Notion'}
            </button>
          )}
          <div
            className="relative flex min-h-[40px] w-full items-center rounded-full border px-3.5 sm:w-[300px]"
            style={{ borderColor: 'var(--hairline-strong)', background: 'var(--surface-raised)' }}
          >
            <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--ink-3)' }} />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search recipes…"
              aria-label="Search recipes"
              className="w-full border-0 bg-transparent px-2.5 py-1.5 text-[14.5px] outline-none"
              style={{ color: 'var(--ink)' }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent"
                style={{ color: 'var(--ink-3)' }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          </>
        }
      />

      {/* Airbnb 2025 3D Animated Category Icon Strip */}
      <AirbnbCategoryBar
        items={categoryItems}
        activeId={selectedCollection}
        onSelect={onSelectCollection}
        variant="strip"
      />

      {/* Shelves (All) or Grid (Filtered / Single Collection) */}
      {filtered.length === 0 ? (
        <div
          className="rounded-2xl border p-12 text-center"
          style={{ borderColor: 'var(--hairline)', background: 'var(--surface-raised)' }}
        >
          <p className="m-0 text-[15px] font-medium" style={{ color: 'var(--ink-2)' }}>
            {query.trim() ? <>No recipes match &ldquo;{query}&rdquo;.</> : 'No recipes in this collection yet.'}
          </p>
          {(query || selectedCollection !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                onSelectCollection('All');
              }}
              className="mt-4 cursor-pointer rounded-full border px-4 py-2 text-[13px] font-semibold"
              style={{ borderColor: 'var(--hairline-strong)', background: 'transparent', color: 'var(--ink)' }}
            >
              Show all recipes
            </button>
          )}
        </div>
      ) : showCarousels ? (
        <div className="space-y-9">
          {recentlyAdded.length > 0 && (
            <AirbnbRecipeShelf
              title="Recently added"
              items={recentlyAdded.map(r => ({ key: `recent-${r.slug}`, recipe: r, badge: r.origin === 'notion' ? 'From Notion' : 'New' }))}
              onOpenRecipe={onOpenRecipe}
              cartSlugs={cartSlugs}
              onToggleCart={onToggleCart}
            />
          )}
          {grouped.map(group => (
            <AirbnbRecipeShelf
              key={group.name}
              title={group.name}
              items={group.items.map(r => ({ key: `${group.name}-${r.slug}`, recipe: r }))}
              onOpenRecipe={onOpenRecipe}
              onSeeAll={() => onSelectCollection(group.name)}
              cartSlugs={cartSlugs}
              onToggleCart={onToggleCart}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          {filtered.map(r => (
            <AirbnbRecipeCard
              key={r.slug}
              recipe={r}
              compactWidth={false}
              onOpen={() => onOpenRecipe(r.slug)}
              inCart={cartSlugs?.has(r.slug)}
              onToggleCart={onToggleCart ? () => onToggleCart(r.slug) : undefined}
            />
          ))}
        </div>
      )}
    </PageFrame>
  );
};
