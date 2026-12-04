import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Search, X } from 'lucide-react';
import type { Recipe, RecipeProgress } from '../types/recipe';
import { AirbnbCategoryBar, collectionToIcon3D } from './AirbnbIcons3D';
import { AirbnbRecipeCard, AirbnbRecipeShelf } from './AirbnbRecipeShelf';

interface LibraryViewProps {
  recipes: Recipe[];
  collections: string[];
  selectedCollection: string;
  onSelectCollection: (col: string) => void;
  progressMap: Record<string, RecipeProgress>;
  todayList: string[];
  ratings?: Record<string, 'up' | 'down'>;
  onOpenRecipe: (slug: string) => void;
  onToggleToday: (slug: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  recipes,
  collections,
  selectedCollection,
  onSelectCollection,
  todayList,
  ratings = {},
  onOpenRecipe,
  onToggleToday,
}) => {
  const [query, setQuery] = useState('');
  const savedSet = useMemo(() => new Set(todayList), [todayList]);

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
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-[1220px] space-y-6"
    >
      {/* Header + Search */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            className="font-display m-0 text-[32px] leading-[1.06] font-semibold tracking-[-0.028em] sm:text-[36px]"
            style={{ color: 'var(--ink)' }}
          >
            {selectedCollection === 'All' ? 'Shrey the Cook' : selectedCollection}
          </h1>
          <p className="mt-1.5 mb-0 text-[14px]" style={{ color: 'var(--ink-2)' }}>
            {filtered.length} {filtered.length === 1 ? 'recipe' : 'recipes'} across {collections.length} Notion collections
          </p>
        </div>

        <div
          className="relative flex w-full items-center border-b pb-1.5 sm:w-[290px]"
          style={{ borderColor: 'var(--hairline-strong)' }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--ink-3)' }} />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Filter by dish or ingredient…"
            aria-label="Filter recipes"
            className="w-full border-0 bg-transparent px-2.5 py-1 text-[14.5px] outline-none"
            style={{ color: 'var(--ink)' }}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              aria-label="Clear filter"
              className="grid h-6 w-6 cursor-pointer place-items-center rounded-full border-0 bg-transparent"
              style={{ color: 'var(--ink-3)' }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Airbnb 2025 3D Animated Category Icon Strip */}
      <AirbnbCategoryBar
        items={categoryItems}
        activeId={selectedCollection}
        onSelect={onSelectCollection}
        variant="strip"
      />

      {/* Shelves (All) or Grid (Filtered / Single Collection) */}
      {grouped.length === 0 ? (
        <div
          className="rounded-2xl border p-12 text-center"
          style={{ borderColor: 'var(--hairline)', background: 'var(--surface-raised)' }}
        >
          <p className="m-0 text-[15px] font-medium" style={{ color: 'var(--ink-2)' }}>
            No recipes match &ldquo;{query}&rdquo;.
          </p>
        </div>
      ) : showCarousels ? (
        <div className="space-y-9">
          {grouped.map(group => (
            <AirbnbRecipeShelf
              key={group.name}
              title={group.name}
              items={group.items.map(r => ({ key: `${group.name}-${r.slug}`, recipe: r }))}
              savedSlugs={savedSet}
              ratings={ratings}
              onOpenRecipe={onOpenRecipe}
              onToggleSave={onToggleToday}
              onSeeAll={() => onSelectCollection(group.name)}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filtered.map(r => (
            <AirbnbRecipeCard
              key={r.slug}
              recipe={r}
              saved={savedSet.has(r.slug)}
              rating={ratings[r.slug]}
              compactWidth={false}
              onOpen={() => onOpenRecipe(r.slug)}
              onToggleSave={e => {
                e.stopPropagation();
                onToggleToday(r.slug);
              }}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
};
