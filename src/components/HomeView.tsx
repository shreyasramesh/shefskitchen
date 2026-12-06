import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  RefreshCw,
  Check,
  Clock,
  Shuffle,
  ShoppingBasket,
  Snowflake,
  X,
} from 'lucide-react';
import type { Recipe } from '../types/recipe';
import type { DayKey, MealSlot, MealSlotType, PlanSettings, SlotStatus, WeekPlan } from '../lib/planner';
import { enrichRecipe, getWeekDateLabel } from '../lib/planner';
import { getRecipeFreezeHint } from '../lib/ingredients';
import { DishImage } from './DishImage';
import { AirbnbCategoryBar } from './AirbnbIcons3D';
import { Button, PageHeader } from './ui';
import { AirbnbRecipeCard, AirbnbRecipeShelf } from './AirbnbRecipeShelf';
import { SwapDishModal } from './SwapDishModal';

/** Morning (Sunrise) icon */
const MorningIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 26 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-label="Morning" className={`shrink-0 ${className}`}>
    <path d="M2.5 16.5 H23.5" />
    <path d="M7.5 16.5 A5.5 5.5 0 0 1 18.5 16.5" />
    <path d="M13 4.2 V7.2" />
    <path d="M7.2 6.4 L9.1 8.8" />
    <path d="M18.8 6.4 L16.9 8.8" />
    <path d="M3.6 11.4 L6.3 12.6" />
    <path d="M22.4 11.4 L19.7 12.6" />
  </svg>
);

/** Lunch (Full Sun) icon */
const LunchIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-label="Lunch" className={`shrink-0 ${className}`}>
    <circle cx="12" cy="12" r="4.2" />
    <path d="M12 3.2 V5.6" />
    <path d="M12 18.4 V20.8" />
    <path d="M3.2 12 H5.6" />
    <path d="M18.4 12 H20.8" />
    <path d="M5.8 5.8 L7.5 7.5" />
    <path d="M16.5 16.5 L18.2 18.2" />
    <path d="M18.2 5.8 L16.5 7.5" />
    <path d="M7.5 16.5 L5.8 18.2" />
  </svg>
);

/** Dinner (Crescent Moon) icon */
const DinnerIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-label="Dinner" className={`shrink-0 ${className}`}>
    <path d="M15.8 4.4 C11.4 5.1 8.4 9 9.1 13.5 C9.8 17.8 13.7 20.5 18 19.7 C15.1 18.7 13.3 15.8 13.5 12.5 C13.7 9.1 15.4 6.2 17.6 4.7 C17 4.4 16.4 4.3 15.8 4.4 Z" />
  </svg>
);

const FULL_DAY_NAME: Record<DayKey, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};

interface HomeViewProps {
  plan: WeekPlan;
  settings: PlanSettings;
  recipes: Recipe[];
  collections: string[];
  bySlug: Record<string, Recipe>;
  onShiftWeek: (delta: number) => void;
  onRebuildWeek: () => void;
  onSwapSlot: (day: DayKey, slot: MealSlotType, targetSlug?: string, customText?: string) => void;
  onToggleLock: (day: DayKey, slot: MealSlotType) => void;
  onSetSlotStatus: (day: DayKey, slot: MealSlotType, status: SlotStatus) => void;
  onUpdateNotes: (notes: string) => void;
  onOpenRecipe: (slug: string) => void;
  onJumpToCollection: (col: string) => void;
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

function getShortWeekRange(offset: number): string {
  const now = new Date();
  const day = now.getDay();
  const diffToMon = (day === 0 ? -6 : 1 - day) + offset * 7;
  const mon = new Date(now);
  mon.setDate(now.getDate() + diffToMon);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (offset === 0) return `This week (${fmt(mon)}–${sun.getDate()})`;
  if (offset === 1) return `Next week (${fmt(mon)}–${sun.getDate()})`;
  return `${fmt(mon)} – ${fmt(sun)}`;
}

function getDayMeta(offset: number, dayIdx: number): { dayNum: number; monthShort: string; isToday: boolean } {
  const now = new Date();
  const day = now.getDay();
  const diffToMon = (day === 0 ? -6 : 1 - day) + offset * 7 + dayIdx;
  const d = new Date(now);
  d.setDate(now.getDate() + diffToMon);
  return {
    dayNum: d.getDate(),
    monthShort: d.toLocaleDateString('en-US', { month: 'short' }),
    isToday:
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate(),
  };
}

export const HomeView: React.FC<HomeViewProps> = ({
  plan,
  recipes,
  collections,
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
}) => {
  const [selectedPill, setSelectedPill] = useState<string>('All');
  const [swapTarget, setSwapTarget] = useState<{ day: DayKey; slotType: MealSlotType } | null>(null);

  const inWeekSlugs = useMemo(() => {
    const s = new Set<string>();
    for (const d of plan.days) {
      if (d.slots.morning?.recipeSlug) s.add(d.slots.morning.recipeSlug);
      if (d.slots.lunch.recipeSlug) s.add(d.slots.lunch.recipeSlug);
      if (d.slots.dinner.recipeSlug) s.add(d.slots.dinner.recipeSlug);
    }
    return s;
  }, [plan]);

  const shelves = useMemo(() => {
    const orderedCols = [
      'Work Meals',
      'North Indian',
      'Paneer',
      'South Indian',
      'Indian Breakfast & Snacks',
      'Italian & Mediterranean',
      'Asian',
      'Mexican',
      'Desserts',
      'Cocktails & Drinks',
      ...collections,
    ];
    const seen = new Set<string>();
    const out: Array<{ collection: string; items: Recipe[] }> = [];
    for (const col of orderedCols) {
      if (seen.has(col) || col === 'All') continue;
      seen.add(col);
      const items = recipes.filter(r => r.collections.includes(col));
      if (items.length > 0) out.push({ collection: col, items });
    }
    return out;
  }, [recipes, collections]);

  const filteredByPill = useMemo(() => {
    if (selectedPill === 'All') return recipes;
    return recipes.filter(r => r.collections.includes(selectedPill));
  }, [recipes, selectedPill]);

  const weekTabs = [
    { offset: 0, label: getShortWeekRange(0) },
    { offset: 1, label: getShortWeekRange(1) },
    { offset: 2, label: getShortWeekRange(2) },
  ];

  const renderMealRow = (day: DayKey, slotType: MealSlotType, slot: MealSlot | undefined) => {
    const recipe = slot?.recipeSlug ? bySlug[slot.recipeSlug] : undefined;
    const enriched = recipe ? enrichRecipe(recipe) : null;
    const freezeHint = recipe ? getRecipeFreezeHint(recipe) : null;
    const isCooked = slot?.status === 'cooked';
    const inCart = recipe ? (cartSlugs?.has(recipe.slug) ?? false) : false;
    const label = recipe ? recipe.title : slot?.freeText || '';

    const Icon = slotType === 'morning' ? MorningIcon : slotType === 'lunch' ? LunchIcon : DinnerIcon;

    return (
      <div
        key={slotType}
        role="link"
        tabIndex={0}
        onClick={() => {
          if (recipe) onOpenRecipe(recipe.slug);
          else setSwapTarget({ day, slotType });
        }}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (recipe) onOpenRecipe(recipe.slug);
            else setSwapTarget({ day, slotType });
          }
        }}
        className="group flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
        style={{ borderColor: 'var(--hairline)' }}
      >
        {/* Replicated Morning / Lunch / Dinner icon */}
        <span
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full"
          style={{ background: 'var(--surface-muted)', color: 'var(--ink-2)' }}
          title={slotType.charAt(0).toUpperCase() + slotType.slice(1)}
        >
          <Icon className="h-4 w-4" />
        </span>

        {/* Recipe Thumbnail */}
        {recipe ? (
          <div
            className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl shadow-xs transition-transform group-hover:scale-[1.04]"
            style={{ background: 'var(--surface-muted)' }}
          >
            <DishImage recipe={recipe} />
            {isCooked && (
              <span
                className="absolute inset-0 grid place-items-center"
                style={{ background: 'rgba(22, 121, 75, 0.58)' }}
              >
                <Check className="h-4 w-4 text-white" strokeWidth={2.8} />
              </span>
            )}
          </div>
        ) : (
          <div
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-dashed text-[11px] font-semibold"
            style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ink-3)' }}
          >
            +
          </div>
        )}

        {/* Meal Title & Compact Meta */}
        <div className="min-w-0 flex-1">
          <div
            className="truncate text-[14.5px] leading-snug font-bold group-hover:underline"
            style={{
              color: !label ? 'var(--ink-3)' : isCooked ? 'var(--ink-3)' : 'var(--ink)',
              textDecoration: isCooked ? 'line-through' : 'none',
            }}
          >
            {label || `Add ${slotType}…`}
          </div>
          {recipe && enriched ? (
            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12px]" style={{ color: 'var(--ink-3)' }}>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 shrink-0" />
                {enriched.timeMinutes}m
              </span>
              <span>·</span>
              <span className="truncate">{recipe.collections[0] || 'Meal'}</span>
              {freezeHint && !isCooked && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 font-semibold" style={{ color: '#C2592B' }}>
                    <Snowflake className="h-2.5 w-2.5 shrink-0" />
                    {freezeHint}
                  </span>
                </>
              )}
            </div>
          ) : (
            <div className="mt-0.5 text-[12px]" style={{ color: 'var(--ink-3)' }}>
              {slotType === 'morning' ? 'Morning' : slotType === 'lunch' ? 'Lunch' : 'Dinner'}
            </div>
          )}
        </div>

        {/* Quiet inline row controls (Cart · Swap · Done) */}
        <div
          className="flex shrink-0 items-center gap-1"
          onClick={e => e.stopPropagation()}
        >
          {recipe && onToggleCart && (
            <button
              type="button"
              onClick={() => onToggleCart(recipe.slug)}
              aria-label={inCart ? `Remove ${recipe.title} from cart` : `Add ${recipe.title} to cart`}
              aria-pressed={inCart}
              title={inCart ? 'In cart' : 'Add to cart'}
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border transition-transform active:scale-90"
              style={{
                background: inCart ? 'var(--herb-soft)' : 'var(--surface-raised)',
                borderColor: inCart ? 'var(--herb-border)' : 'var(--hairline-strong)',
                color: inCart ? 'var(--herb-deep)' : 'var(--ink-2)',
              }}
            >
              <ShoppingBasket className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setSwapTarget({ day, slotType })}
            aria-label={`Swap ${day} ${slotType}`}
            title={`Swap ${slotType}`}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border transition-transform active:scale-90"
            style={{
              background: 'var(--surface-raised)',
              borderColor: 'var(--hairline-strong)',
              color: 'var(--ink-2)',
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          {label && (
            <>
              <button
                type="button"
                onClick={() => onSetSlotStatus(day, slotType, isCooked ? 'planned' : 'cooked')}
                aria-label={isCooked ? `Mark ${day} ${slotType} not cooked` : `Mark ${day} ${slotType} cooked`}
                aria-pressed={isCooked}
                title={isCooked ? 'Cooked' : 'Mark done'}
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border transition-transform active:scale-90"
                style={{
                  background: isCooked ? 'var(--herb-solid)' : 'var(--surface-raised)',
                  borderColor: isCooked ? 'var(--herb-solid)' : 'var(--hairline-strong)',
                  color: isCooked ? 'var(--on-herb)' : 'var(--ink-2)',
                }}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
              </button>
              <button
                type="button"
                onClick={() => onSwapSlot(day, slotType, undefined, '')}
                aria-label={`Remove ${day} ${slotType}`}
                title="Remove meal"
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border transition-transform active:scale-90"
                style={{
                  background: 'var(--surface-raised)',
                  borderColor: 'var(--hairline-strong)',
                  color: 'var(--ink-3)',
                }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={false} // page entry is the CSS blur-in on the wrapper (App)
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="space-y-10 pb-24 md:pb-12"
    >
      {/* === SECTION 1: WEEKLY MEAL PLAN (MORNING · LUNCH · DINNER) === */}
      <section className="space-y-5">
        <PageHeader
          title={plan.weekOffset === 0 ? 'This week' : plan.weekOffset === 1 ? 'Next week' : getWeekDateLabel(plan.weekOffset)}
          subtitle={getWeekDateLabel(plan.weekOffset)}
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

        {/* Week Selector Pills */}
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

        {/* Full-Width Vertical Day Cards (Mon → Sun, Morning · Lunch · Dinner) */}
        <div className="space-y-4">
          {plan.days.map((d, idx) => {
            const { dayNum, monthShort, isToday } = getDayMeta(plan.weekOffset, idx);
            return (
              <section
                key={d.day}
                className="overflow-hidden rounded-2xl border"
                style={{
                  background: 'var(--surface)',
                  borderColor: isToday ? 'var(--ink)' : 'var(--hairline)',
                }}
              >
                {/* Day Header */}
                <div
                  className="flex items-center justify-between border-b px-4 py-2.5"
                  style={{
                    background: 'var(--surface-muted)',
                    borderColor: 'var(--hairline)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <h3 className="m-0 text-[14px] font-extrabold tracking-[-0.01em]" style={{ color: 'var(--ink)' }}>
                      {FULL_DAY_NAME[d.day]}
                    </h3>
                    <span className="font-mono-num text-[12px] font-semibold" style={{ color: 'var(--ink-3)' }}>
                      {monthShort} {dayNum}
                    </span>
                  </div>
                  {isToday && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10.5px] font-bold tracking-[0.04em] uppercase"
                      style={{ background: 'var(--accent)', color: '#FFFFFF' }}
                    >
                      Today
                    </span>
                  )}
                </div>

                {/* 3 Delimited Meal Rows: Morning · Lunch · Dinner */}
                <div className="divide-y" style={{ borderColor: 'var(--hairline)' }}>
                  {renderMealRow(d.day, 'morning', d.slots.morning)}
                  {renderMealRow(d.day, 'lunch', d.slots.lunch)}
                  {renderMealRow(d.day, 'dinner', d.slots.dinner)}
                </div>
              </section>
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
                items={shelf.items.map(r => ({ key: r.slug, recipe: r }))}
                onOpenRecipe={onOpenRecipe}
                onSeeAll={() => onJumpToCollection(shelf.collection)}
                cartSlugs={cartSlugs}
                onToggleCart={onToggleCart}
              />
            ))}
          </div>
        )}
      </section>

      {(() => {
        const dayObj = swapTarget ? plan.days.find(d => d.day === swapTarget.day) : null;
        const slot = dayObj && swapTarget ? dayObj.slots[swapTarget.slotType] : undefined;
        const currentRecipe = slot?.recipeSlug ? bySlug[slot.recipeSlug] ?? null : null;
        return (
          <SwapDishModal
            open={Boolean(swapTarget)}
            dayLabel={swapTarget ? FULL_DAY_NAME[swapTarget.day] : ''}
            slotType={swapTarget?.slotType || 'dinner'}
            currentRecipe={currentRecipe}
            currentFreeText={slot?.freeText}
            recipes={recipes}
            inWeekSlugs={inWeekSlugs}
            onPickRecipe={slug => {
              if (swapTarget) onSwapSlot(swapTarget.day, swapTarget.slotType, slug);
            }}
            onPickCustomText={text => {
              if (swapTarget) onSwapSlot(swapTarget.day, swapTarget.slotType, undefined, text);
            }}
            onSurpriseMe={() => {
              if (swapTarget) onSwapSlot(swapTarget.day, swapTarget.slotType);
            }}
            onClose={() => setSwapTarget(null)}
          />
        );
      })()}
    </motion.div>
  );
};
