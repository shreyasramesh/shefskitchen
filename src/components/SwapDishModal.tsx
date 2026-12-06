import React, { useEffect, useMemo, useState } from 'react';
import { Check, Clock, PencilLine, Search, Shuffle, ShoppingBag, X } from 'lucide-react';
import type { Recipe } from '../types/recipe';
import { enrichRecipe, isMainCourseMeal, isMorningMeal, type MealSlotType } from '../lib/planner';
import { DishImage } from './DishImage';

interface SwapDishModalProps {
  open: boolean;
  dayLabel: string;
  slotType?: MealSlotType;
  currentRecipe: Recipe | null;
  currentFreeText?: string;
  recipes: Recipe[];
  inWeekSlugs: Set<string>;
  onPickRecipe: (slug: string) => void;
  onPickCustomText?: (text: string) => void;
  onBuyFromOutside?: (note?: string) => void;
  onSurpriseMe: () => void;
  onClose: () => void;
}

export const SwapDishModal: React.FC<SwapDishModalProps> = ({
  open,
  dayLabel,
  slotType = 'dinner',
  currentRecipe,
  currentFreeText,
  recipes,
  inWeekSlugs,
  onPickRecipe,
  onPickCustomText,
  onBuyFromOutside,
  onSurpriseMe,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string>('All');

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setCat('All');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const mealRecipes = useMemo(
    () => (slotType === 'morning' ? recipes.filter(r => isMorningMeal(r)) : recipes.filter(r => isMainCourseMeal(r))),
    [recipes, slotType]
  );

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of mealRecipes) {
      const c = r.collections[0];
      if (c) counts.set(c, (counts.get(c) || 0) + 1);
    }
    return ['All', ...[...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c)];
  }, [mealRecipes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    // If user explicitly searches by text, search across ALL recipes (even snacks/desserts if they want);
    // otherwise browse main-course meals.
    const base = q ? recipes : mealRecipes;
    return base
      .filter(r => {
        if (cat !== 'All' && !r.collections.includes(cat)) return false;
        if (!q) return true;
        return (
          r.title.toLowerCase().includes(q) ||
          r.collections.some(c => c.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const aIn = inWeekSlugs.has(a.slug) ? 1 : 0;
        const bIn = inWeekSlugs.has(b.slug) ? 1 : 0;
        return aIn - bIn || a.title.localeCompare(b.title);
      });
  }, [query, cat, recipes, mealRecipes, inWeekSlugs]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Swap ${dayLabel} ${slotType}`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-[640px] flex-col overflow-hidden rounded-t-[24px] border shadow-2xl sm:rounded-[24px]"
        style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-start justify-between gap-3 border-b px-5 pt-5 pb-3.5"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <div className="min-w-0">
            <div className="text-[11px] font-bold tracking-[0.06em] uppercase" style={{ color: 'var(--accent)' }}>
              Swap {dayLabel} {slotType}
            </div>
            <h2 className="m-0 truncate text-[18px] font-extrabold" style={{ color: 'var(--ink)' }}>
              {currentRecipe ? currentRecipe.title : currentFreeText || 'Pick a dish'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close swap dialog"
            className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full border bg-transparent"
            style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Current Pick Preview + Repeatable Surprise Me */}
        <div
          className="space-y-3 border-b px-5 py-3.5"
          style={{ borderColor: 'var(--hairline)', background: 'var(--surface-muted)' }}
        >
          {currentRecipe && (
            <div
              className="flex items-center gap-3 rounded-2xl border p-2.5"
              style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
            >
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                <DishImage recipe={currentRecipe} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14.5px] font-bold" style={{ color: 'var(--ink)' }}>
                  {currentRecipe.title}
                </div>
                <div className="flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--ink-3)' }}>
                  <span>{currentRecipe.collections[0] || 'Meal'}</span>
                  <span>·</span>
                  <span>{enrichRecipe(currentRecipe).timeMinutes}m</span>
                </div>
              </div>
            </div>
          )}

          {/* Quick Actions: Surprise Me + Buy from outside */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSurpriseMe}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-bold transition-transform active:scale-95"
              style={{
                background: 'var(--ink)',
                borderColor: 'var(--ink)',
                color: 'var(--bg)',
              }}
            >
              <Shuffle className="h-3.5 w-3.5" />
              Surprise Me
            </button>
            {onBuyFromOutside && (
              <button
                type="button"
                onClick={() => {
                  const trimmed = query.trim();
                  onBuyFromOutside(trimmed ? `Buy from outside · ${trimmed}` : 'Buy from outside');
                  onClose();
                }}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-bold transition-transform active:scale-95"
                style={{
                  background: 'var(--surface)',
                  borderColor: 'var(--hairline-strong)',
                  color: 'var(--ink)',
                }}
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Buy from outside
              </button>
            )}
          </div>

          {/* Search input */}
          <div
            className="flex items-center rounded-full border px-3.5"
            style={{ borderColor: 'var(--hairline-strong)', background: 'var(--surface)' }}
          >
            <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--ink-3)' }} />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search any dish to swap in…"
              aria-label="Search dish to swap"
              className="w-full border-0 bg-transparent px-2.5 py-2 text-[14.5px] outline-none"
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

          {/* Quick Category Pills */}
          <div className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1">
            {categories.map(c => {
              const active = cat === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCat(c)}
                  className="shrink-0 cursor-pointer rounded-full border px-3 py-1 text-[12px] font-semibold"
                  style={{
                    background: active ? 'var(--ink)' : 'var(--surface)',
                    borderColor: active ? 'var(--ink)' : 'var(--hairline-strong)',
                    color: active ? 'var(--bg)' : 'var(--ink-2)',
                  }}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Dish List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {onPickCustomText && query.trim().length > 0 && (
            <button
              type="button"
              onClick={() => {
                onPickCustomText(query.trim());
                onClose();
              }}
              className="mb-3 flex w-full cursor-pointer items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-[13.5px] font-semibold transition-colors hover:opacity-90"
              style={{
                background: 'var(--surface-muted)',
                borderColor: 'var(--hairline-strong)',
                color: 'var(--ink)',
              }}
            >
              <PencilLine className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <span>
                Write custom meal: <b>&ldquo;{query.trim()}&rdquo;</b>
              </span>
            </button>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {filtered.map(r => {
              const isCurrent = currentRecipe?.slug === r.slug;
              const enriched = enrichRecipe(r);
              return (
                <button
                  key={r.slug}
                  type="button"
                  onClick={() => {
                    onPickRecipe(r.slug);
                    onClose();
                  }}
                  className="flex cursor-pointer items-center gap-3 rounded-2xl border p-2.5 text-left transition-colors hover:opacity-90 active:scale-[0.98]"
                  style={{
                    background: isCurrent ? 'var(--herb-soft)' : 'var(--surface-raised)',
                    borderColor: isCurrent ? 'var(--herb-solid)' : 'var(--hairline)',
                  }}
                >
                  <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                    <DishImage recipe={r} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold" style={{ color: 'var(--ink)' }}>
                      {r.title}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px]" style={{ color: 'var(--ink-3)' }}>
                      <span className="truncate">{r.collections[0] || 'Meal'}</span>
                      <span>·</span>
                      <Clock className="h-3 w-3 shrink-0" />
                      <span>{enriched.timeMinutes}m</span>
                    </span>
                  </span>
                  {isCurrent && (
                    <span
                      className="grid h-6 w-6 shrink-0 place-items-center rounded-full"
                      style={{ background: 'var(--herb-solid)', color: 'var(--on-herb)' }}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {filtered.length === 0 && (
            <p className="py-10 text-center text-[13.5px]" style={{ color: 'var(--ink-3)' }}>
              No matching recipes found.
            </p>
          )}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between gap-2 border-t px-5 py-3"
          style={{ borderColor: 'var(--hairline)', background: 'var(--surface)' }}
        >
          <span className="text-[12px]" style={{ color: 'var(--ink-3)' }}>
            Tap any dish to swap, or keep tapping <b>Surprise Me</b>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full border px-4 py-1.5 text-[13px] font-semibold"
            style={{ background: 'var(--surface-raised)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
