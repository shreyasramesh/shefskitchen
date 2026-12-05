import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  RefreshCw,
  Check,
  Shuffle,
  Clock,
  ShoppingBasket,
} from 'lucide-react';
import type { Recipe } from '../types/recipe';
import type { DayKey, PlanSettings, SlotStatus, WeekPlan } from '../lib/planner';
import { enrichRecipe, estimateWeekCost, getWeekDateLabel } from '../lib/planner';
import { recipeIngredients } from '../lib/ingredients';
import { DishImage } from './DishImage';
import { AirbnbCategoryBar } from './AirbnbIcons3D';
import { Button, PageHeader } from './ui';
import { AirbnbRecipeCard, AirbnbRecipeShelf } from './AirbnbRecipeShelf';

interface HomeViewProps {
  plan: WeekPlan;
  settings: PlanSettings;
  recipes: Recipe[];
  collections: string[];
  bySlug: Record<string, Recipe>;
  onShiftWeek: (delta: number) => void;
  onRebuildWeek: () => void;
  onSwapSlot: (day: DayKey, slot: 'lunch' | 'dinner') => void;
  onToggleLock: (day: DayKey, slot: 'lunch' | 'dinner') => void;
  onSetSlotStatus: (day: DayKey, slot: 'lunch' | 'dinner', status: SlotStatus) => void;
  onOpenRecipe: (slug: string) => void;
  onJumpToCollection: (col: string) => void;
  onUpdateNotes: (notes: string) => void;
  onGoGrocery: () => void;
  cartSlugs?: Set<string>;
  onToggleCart?: (slug: string) => void;
  inKitchen?: (key: string) => boolean;
}

const HOME_PILLS = [
  { id: 'All', label: 'All', kind: 'all' as const },
  { id: 'North Indian', label: 'North Indian', kind: 'curry' as const },
  { id: 'South Indian', label: 'South Indian', kind: 'south-indian' as const },
  { id: 'Work Meals', label: 'Work Meals', kind: 'work-meal' as const },
  { id: 'Cocktails & Drinks', label: 'Cocktails', kind: 'cocktails' as const },
  { id: 'Desserts', label: 'Desserts', kind: 'desserts' as const },
  { id: 'Italian & Mediterranean', label: 'Italian', kind: 'italian' as const },
  { id: 'Mexican', label: 'Mexican', kind: 'mexican' as const },
  { id: 'Indian Breakfast & Snacks', label: 'Snacks', kind: 'indian-snacks' as const },
  { id: 'Paneer', label: 'Paneer', kind: 'paneer' as const },
  { id: 'Asian', label: 'Asian', kind: 'asian' as const },
  { id: 'Brunch', label: 'Brunch', kind: 'brunch' as const },
  { id: 'Breads & Rice', label: 'Breads & Rice', kind: 'breads-rice' as const },
  { id: 'Chutneys, Raitas & Sides', label: 'Sides', kind: 'chutneys' as const },
  { id: 'Recipes to Try', label: 'Try Next', kind: 'bell' as const },
];

const FEATURED_SHELVES = [
  'North Indian',
  'Paneer',
  'South Indian',
  'Work Meals',
  'Cocktails & Drinks',
  'Desserts',
  'Asian',
  'Italian & Mediterranean',
  'Indian Breakfast & Snacks',
  'Mexican',
  'Brunch',
  'Breads & Rice',
  'Chutneys, Raitas & Sides',
  'Recipes to Try',
];

function getDayNumberForOffset(weekOffset: number, dayIndex: number): number {
  const now = new Date();
  const dow = (now.getDay() + 6) % 7; // Mon = 0
  const monday = new Date(now);
  monday.setDate(now.getDate() - dow + weekOffset * 7 + dayIndex);
  return monday.getDate();
}

function getShortWeekRange(offset: number): string {
  const full = getWeekDateLabel(offset);
  const parts = full.split('·');
  return (parts[1] || full).trim();
}

export const HomeView: React.FC<HomeViewProps> = ({
  plan,
  settings,
  recipes,
  bySlug,
  onShiftWeek,
  onRebuildWeek,
  onSwapSlot,
  onSetSlotStatus,
  onOpenRecipe,
  onJumpToCollection,
  onGoGrocery,
  cartSlugs,
  onToggleCart,
  inKitchen,
}) => {
  const [selectedPill, setSelectedPill] = useState<string>('All');

  const budget = estimateWeekCost(plan, bySlug, settings.people);
  const overBudget = !settings.cheapestMode && budget.total > settings.weeklyBudget;

  // Planned dinners for TapCook list & Tonight card
  const plannedDinners = useMemo(() => {
    return plan.days
      .map((d, idx) => {
        const slot = d.slots.dinner;
        const recipe = slot.recipeSlug ? bySlug[slot.recipeSlug] : undefined;
        return { day: d.day, dayIndex: idx, dayNum: getDayNumberForOffset(plan.weekOffset, idx), slot, recipe };
      })
      .filter(item => item.recipe && item.slot.status !== 'eat-out' && item.slot.status !== 'away');
  }, [plan, bySlug]);

  const cookedCount = plannedDinners.filter(d => d.slot.status === 'cooked').length;

  const filteredByPill = useMemo(() => {
    if (selectedPill === 'All') return [];
    return recipes.filter(r => r.collections.includes(selectedPill));
  }, [recipes, selectedPill]);

  const shelves = useMemo(() => {
    return FEATURED_SHELVES.map(col => ({
      collection: col,
      items: recipes
        .filter(r => r.collections.includes(col))
        .slice(0, 12)
        .map(r => ({ key: `${col}-${r.slug}`, recipe: r })),
    })).filter(s => s.items.length > 0);
  }, [recipes]);

  const weekTabs = [
    { offset: 0, label: 'This week' },
    { offset: 1, label: 'Next week' },
    { offset: 2, label: getShortWeekRange(2) },
  ];

  return (
    <motion.div
      initial={false} // page entry is the CSS blur-in on the wrapper (App)
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="space-y-10 pb-24 md:pb-12"
    >
      {/* === SECTION 1: TAPCOOK CURRENT WEEK'S PLAN === */}
      <section className="space-y-6">
        <PageHeader
          title={plan.weekOffset === 0 ? 'This week' : plan.weekOffset === 1 ? 'Next week' : getShortWeekRange(plan.weekOffset)}
          subtitle={`${getShortWeekRange(plan.weekOffset)} · ${cookedCount} of ${plannedDinners.length} dinners cooked`}
          actions={
            <>
              <Button onClick={onRebuildWeek} title="Re-pick every unlocked meal">
                <Shuffle className="h-4 w-4" />
                Shuffle
              </Button>
              <Button variant="primary" onClick={onGoGrocery}>
                <ShoppingBasket className="h-4 w-4" />
                Grocery list
              </Button>
            </>
          }
        />

        {/* Week tabs + view toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="-mx-1 flex max-w-full items-center gap-2 overflow-x-auto px-1 pb-1" style={{ scrollbarWidth: 'none' }} role="tablist" aria-label="Week">
            {weekTabs.map(tab => {
              const active = plan.weekOffset === tab.offset;
              return (
                <button
                  key={tab.offset}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onShiftWeek(tab.offset - plan.weekOffset)}
                  className="min-h-[38px] shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-[13.5px] font-semibold whitespace-nowrap transition-colors active:scale-[0.97]"
                  style={{
                    background: active ? 'var(--ink)' : 'transparent',
                    borderColor: active ? 'var(--ink)' : 'var(--hairline-strong)',
                    color: active ? 'var(--bg)' : 'var(--ink-2)',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* TapCook Sub-heading + Thin Divider */}
        <div className="border-b pb-2.5" style={{ borderColor: 'var(--ink)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] font-bold tracking-[0.09em] uppercase" style={{ color: 'var(--ink-2)' }}>
              THIS WEEK&apos;S DINNERS · {cookedCount}/{plannedDinners.length} COOKED
            </span>
            <span className="font-mono-num text-[12.5px] font-semibold" style={{ color: overBudget ? 'var(--accent)' : 'var(--herb)' }}>
              ${budget.total.toFixed(0)} / ${settings.weeklyBudget} est. · ${budget.avgPerServ.toFixed(2)}/serv
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {plannedDinners.map(item => {
            const r = item.recipe!;
            const enriched = enrichRecipe(r);
            const isCooked = item.slot.status === 'cooked';
            const cuisineLabel = r.collections[0] || 'Indian';
            const inCart = cartSlugs?.has(r.slug) ?? false;

            // Compute unique ingredient readiness against Kitchen stock
            const seen = new Set<string>();
            const uniqueIngs: Array<{ key: string; name: string }> = [];
            for (const u of recipeIngredients(r)) {
              if (seen.has(u.key)) continue;
              seen.add(u.key);
              uniqueIngs.push({ key: u.key, name: u.name });
            }
            const totalIngs = uniqueIngs.length;
            const missingIngs = inKitchen ? uniqueIngs.filter(u => !inKitchen(u.key)) : [];
            const haveCount = totalIngs - missingIngs.length;
            const readyToCook = totalIngs > 0 && missingIngs.length === 0;

            return (
              <div
                key={`${item.day}-${r.slug}`}
                className="flex flex-col justify-between gap-3.5 rounded-[22px] border p-4 transition-colors"
                style={{
                  background: 'var(--surface)',
                  borderColor: isCooked ? 'var(--herb-border)' : 'var(--hairline)',
                }}
              >
                {/* Top Row: Photo + Title & Meta + Small Swap */}
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => onOpenRecipe(r.slug)}
                    className="relative h-[88px] w-[88px] shrink-0 cursor-pointer overflow-hidden rounded-[18px] border-0 p-0 shadow-xs transition-transform hover:scale-[1.03] sm:h-[96px] sm:w-[96px]"
                    style={{ background: 'var(--surface-muted)' }}
                  >
                    <DishImage recipe={r} />
                    {isCooked && (
                      <span
                        className="absolute inset-0 grid place-items-center"
                        style={{ background: 'rgba(22, 121, 75, 0.55)' }}
                      >
                        <Check className="h-7 w-7 text-white" strokeWidth={2.8} />
                      </span>
                    )}
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold tracking-[0.04em]" style={{ color: '#C2592B' }}>
                        {item.day.toUpperCase()} {item.dayNum}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSwapSlot(item.day, 'dinner')}
                        aria-label={`Swap ${item.day} dinner`}
                        title="Swap meal"
                        className="grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent transition-transform active:scale-90"
                        style={{ color: 'var(--ink-3)' }}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenRecipe(r.slug)}
                      className="m-0 block cursor-pointer border-0 bg-transparent p-0 text-left text-[17.5px] leading-[1.2] font-extrabold tracking-[-0.02em] hover:underline sm:text-[19px]"
                      style={{
                        color: isCooked ? 'var(--ink-3)' : 'var(--ink)',
                        textDecoration: isCooked ? 'line-through' : 'none',
                      }}
                    >
                      {r.title}
                    </button>

                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12.5px] font-medium" style={{ color: 'var(--ink-2)' }}>
                      <span className="font-mono-num">${enriched.costPerServing.toFixed(2)}/serv</span>
                      <span>·</span>
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>{enriched.timeMinutes}m</span>
                      <span>·</span>
                      <span className="truncate" style={{ color: 'var(--ink-3)' }}>
                        {cuisineLabel}
                        {enriched.isWorkMeal ? ' · Office lunch' : ''}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Middle Strip: Kitchen Readiness & Missing Ingredients */}
                {inKitchen && totalIngs > 0 && (
                  <div
                    className="rounded-xl px-3 py-2 text-[12px]"
                    style={{
                      background: readyToCook ? 'var(--herb-soft)' : 'var(--surface-muted)',
                    }}
                  >
                    {readyToCook ? (
                      <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--herb-deep)' }}>
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        <span>All {totalIngs} ingredients in Kitchen — ready to cook</span>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold" style={{ color: 'var(--ink-2)' }}>
                            {haveCount}/{totalIngs} in Kitchen
                          </span>
                          <span className="text-[11.5px] font-semibold" style={{ color: 'var(--accent)' }}>
                            Need {missingIngs.length}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          {missingIngs.slice(0, 4).map(m => (
                            <span
                              key={m.key}
                              className="rounded-full border px-2 py-0.5 text-[11px] font-medium"
                              style={{
                                background: 'var(--surface)',
                                borderColor: 'var(--hairline)',
                                color: 'var(--ink-2)',
                              }}
                            >
                              {m.name}
                            </span>
                          ))}
                          {missingIngs.length > 4 && (
                            <span className="px-1 text-[11px] font-semibold" style={{ color: 'var(--ink-3)' }}>
                              +{missingIngs.length - 4} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Bottom Action Row: + Cart & Big Done/Cooked Pill */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  {onToggleCart ? (
                    <button
                      type="button"
                      onClick={() => onToggleCart(r.slug)}
                      aria-pressed={inCart}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-transform active:scale-95"
                      style={{
                        background: inCart ? 'var(--herb-soft)' : 'transparent',
                        borderColor: inCart ? 'var(--herb-border)' : 'var(--hairline-strong)',
                        color: inCart ? 'var(--herb-deep)' : 'var(--ink-2)',
                      }}
                    >
                      <ShoppingBasket className="h-3.5 w-3.5" />
                      {inCart ? 'In cart' : '+ Cart'}
                    </button>
                  ) : (
                    <span />
                  )}

                  <button
                    type="button"
                    onClick={() => onSetSlotStatus(item.day, 'dinner', isCooked ? 'planned' : 'cooked')}
                    aria-pressed={isCooked}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-[13.5px] font-bold shadow-xs transition-transform active:scale-95"
                    style={{
                      background: isCooked ? 'var(--herb-solid)' : 'var(--surface-raised)',
                      borderColor: isCooked ? 'var(--herb-solid)' : 'var(--hairline-strong)',
                      color: isCooked ? 'var(--on-herb)' : 'var(--ink)',
                    }}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {isCooked ? 'Cooked' : 'Done'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* === SECTION 2: AIRBNB 3D ANIMATED CATEGORIES & RECIPE CAROUSELS === */}
      <section className="space-y-6 border-t pt-8" style={{ borderColor: 'var(--hairline)' }}>
        <AirbnbCategoryBar
          items={HOME_PILLS}
          activeId={selectedPill}
          onSelect={setSelectedPill}
          variant="pills"
        />

        {selectedPill !== 'All' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="m-0 text-[24px] font-bold tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
                  {selectedPill}
                </h2>
                <p className="mt-0.5 mb-0 text-[13.5px]" style={{ color: 'var(--ink-2)' }}>
                  {filteredByPill.length} recipes in your Notion collection
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPill('All')}
                className="cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-semibold"
                style={{ background: 'var(--surface-raised)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
              >
                ← All shelves
              </button>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {filteredByPill.map((r, idx) => (
                <AirbnbRecipeCard
                  key={r.slug}
                  recipe={r}
                  slotIndex={idx}
                  compactWidth={false}
                  onOpen={() => onOpenRecipe(r.slug)}
                  inCart={cartSlugs?.has(r.slug)}
                  onToggleCart={onToggleCart ? () => onToggleCart(r.slug) : undefined}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-9">
            {shelves.map(shelf => (
              <AirbnbRecipeShelf
                key={shelf.collection}
                title={shelf.collection}
                items={shelf.items}
                onOpenRecipe={onOpenRecipe}
                onSeeAll={() => onJumpToCollection(shelf.collection)}
                cartSlugs={cartSlugs}
                onToggleCart={onToggleCart}
              />
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
};
