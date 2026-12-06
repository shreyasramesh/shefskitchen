import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  RefreshCw,
  Check,
  Shuffle,
  ShoppingBasket,
} from 'lucide-react';
import type { Recipe } from '../types/recipe';
import type { DayKey, MealSlot, MealSlotType, PlanSettings, SlotStatus, WeekPlan } from '../lib/planner';
import { getWeekDateLabel } from '../lib/planner';
import { AirbnbCategoryBar } from './AirbnbIcons3D';
import { Button, PageHeader } from './ui';
import { AirbnbRecipeCard, AirbnbRecipeShelf } from './AirbnbRecipeShelf';
import { SwapDishModal } from './SwapDishModal';

/** Replicated hand-drawn Morning (Sunrise) icon from the user's paper Meal Plan */
const MorningIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 26 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-label="Morning" className={`shrink-0 ${className}`}>
    {/* Horizon line */}
    <path d="M2.5 16.5 H23.5" />
    {/* Rising half-sun */}
    <path d="M7.5 16.5 A5.5 5.5 0 0 1 18.5 16.5" />
    {/* 5 upward rays */}
    <path d="M13 4.2 V7.2" />
    <path d="M7.2 6.4 L9.1 8.8" />
    <path d="M18.8 6.4 L16.9 8.8" />
    <path d="M3.6 11.4 L6.3 12.6" />
    <path d="M22.4 11.4 L19.7 12.6" />
  </svg>
);

/** Replicated hand-drawn Lunch (Full Sun) icon from the user's paper Meal Plan */
const LunchIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-label="Lunch" className={`shrink-0 ${className}`}>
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

/** Replicated hand-drawn Dinner (Crescent Moon) icon from the user's paper Meal Plan */
const DinnerIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-label="Dinner" className={`shrink-0 ${className}`}>
    <path d="M15.8 4.4 C11.4 5.1 8.4 9 9.1 13.5 C9.8 17.8 13.7 20.5 18 19.7 C15.1 18.7 13.3 15.8 13.5 12.5 C13.7 9.1 15.4 6.2 17.6 4.7 C17 4.4 16.4 4.3 15.8 4.4 Z" />
  </svg>
);

const FULL_DAY_NAME: Record<DayKey, string> = {
  Mon: 'monday',
  Tue: 'tuesday',
  Wed: 'wednesday',
  Thu: 'thursday',
  Fri: 'friday',
  Sat: 'saturday',
  Sun: 'sunday',
};

const HIGHLIGHTED_DAYS = new Set<DayKey>(['Tue', 'Thu', 'Sat']);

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

function getWeekOfRange(offset: number): string {
  const now = new Date();
  const day = now.getDay();
  const diffToMon = (day === 0 ? -6 : 1 - day) + offset * 7;
  const mon = new Date(now);
  mon.setDate(now.getDate() + diffToMon);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${fmt(mon)} – ${fmt(sun)}`;
}

function getDayNumber(offset: number, dayIdx: number): number {
  const now = new Date();
  const day = now.getDay();
  const diffToMon = (day === 0 ? -6 : 1 - day) + offset * 7 + dayIdx;
  const d = new Date(now);
  d.setDate(now.getDate() + diffToMon);
  return d.getDate();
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
  onUpdateNotes,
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

  const weekdayDays = plan.days.slice(0, 5); // Mon–Fri
  const weekendDays = plan.days.slice(5, 7); // Sat–Sun

  const renderMealRow = (day: DayKey, slotType: MealSlotType, slot: MealSlot | undefined) => {
    const recipe = slot?.recipeSlug ? bySlug[slot.recipeSlug] : undefined;
    const isCooked = slot?.status === 'cooked';
    const inCart = recipe ? (cartSlugs?.has(recipe.slug) ?? false) : false;
    const label = recipe ? recipe.title : slot?.freeText || '';

    const Icon = slotType === 'morning' ? MorningIcon : slotType === 'lunch' ? LunchIcon : DinnerIcon;

    return (
      <div
        key={slotType}
        className="group flex min-h-[38px] items-center gap-2.5 border-b-[1.5px] py-1.5"
        style={{ borderColor: 'var(--notepad-rule)' }}
      >
        <span style={{ color: 'var(--ink)' }} title={slotType.charAt(0).toUpperCase() + slotType.slice(1)}>
          <Icon className="h-[19px] w-[19px]" />
        </span>

        <button
          type="button"
          onClick={() => {
            if (recipe) onOpenRecipe(recipe.slug);
            else setSwapTarget({ day, slotType });
          }}
          className="min-w-0 flex-1 cursor-pointer truncate border-0 bg-transparent p-0 text-left text-[14.5px] font-semibold transition-opacity hover:opacity-75 sm:text-[15px]"
          style={{
            color: !label ? 'var(--ink-3)' : isCooked ? 'var(--ink-3)' : 'var(--ink)',
            textDecoration: isCooked ? 'line-through' : 'none',
          }}
        >
          {label || `Add ${slotType}…`}
        </button>

        {/* Quiet inline row controls (Cart · Swap · Done) */}
        <div
          className="flex shrink-0 items-center gap-1 opacity-85 transition-opacity sm:opacity-65 sm:group-hover:opacity-100"
          onClick={e => e.stopPropagation()}
        >
          {recipe && onToggleCart && (
            <button
              type="button"
              onClick={() => onToggleCart(recipe.slug)}
              aria-label={inCart ? `Remove ${recipe.title} from cart` : `Add ${recipe.title} to cart`}
              aria-pressed={inCart}
              title={inCart ? 'In cart' : 'Add to cart'}
              className="grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 transition-transform active:scale-90"
              style={{
                background: inCart ? 'var(--herb-solid)' : 'transparent',
                color: inCart ? 'var(--on-herb)' : 'var(--ink-2)',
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
            className="grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent transition-transform active:scale-90"
            style={{ color: 'var(--ink-2)' }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          {label && (
            <button
              type="button"
              onClick={() => onSetSlotStatus(day, slotType, isCooked ? 'planned' : 'cooked')}
              aria-label={isCooked ? `Mark ${day} ${slotType} not cooked` : `Mark ${day} ${slotType} cooked`}
              aria-pressed={isCooked}
              title={isCooked ? 'Cooked' : 'Mark done'}
              className="grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 transition-transform active:scale-90"
              style={{
                background: isCooked ? 'var(--herb-solid)' : 'transparent',
                color: isCooked ? 'var(--on-herb)' : 'var(--ink-2)',
              }}
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderDayBlock = (d: WeekPlan['days'][number], dayIdx: number) => {
    const highlighted = HIGHLIGHTED_DAYS.has(d.day);
    const dayNum = getDayNumber(plan.weekOffset, dayIdx);

    return (
      <div
        key={d.day}
        className="rounded-2xl px-3.5 pt-2.5 pb-3 transition-colors sm:px-4"
        style={{
          background: highlighted ? 'var(--notepad-highlight)' : 'transparent',
        }}
      >
        <div className="mb-1 flex items-baseline justify-center gap-2">
          <h3
            className="m-0 text-[15.5px] font-extrabold tracking-[-0.01em] lowercase sm:text-[16.5px]"
            style={{ color: 'var(--ink)' }}
          >
            {FULL_DAY_NAME[d.day]}
          </h3>
          <span className="font-mono-num text-[11.5px] font-semibold" style={{ color: 'var(--ink-2)' }}>
            {dayNum}
          </span>
        </div>

        <div>
          {renderMealRow(d.day, 'morning', d.slots.morning)}
          {renderMealRow(d.day, 'lunch', d.slots.lunch)}
          {renderMealRow(d.day, 'dinner', d.slots.dinner)}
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
      {/* === SECTION 1: HAND-DRAWN NOTEPAD MEAL PLAN (MORNING · LUNCH · DINNER) === */}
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

        {/* Paper Notepad Meal Plan Sheet */}
        <div
          className="rounded-[24px] border-2 p-4 shadow-sm sm:p-6"
          style={{
            background: 'var(--notepad-bg)',
            borderColor: 'var(--notepad-border)',
          }}
        >
          {/* Notepad Top Header: MEAL PLAN (blue highlighter) + week of: _____ */}
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <span
              className="inline-block rounded-xl px-4 py-1.5 text-[24px] leading-none font-black tracking-[0.04em] uppercase sm:text-[28px]"
              style={{
                background: 'var(--notepad-title-pill)',
                color: 'var(--ink)',
              }}
            >
              MEAL PLAN
            </span>

            <div className="flex min-w-[200px] flex-1 items-baseline gap-2.5 sm:max-w-[340px]">
              <span className="shrink-0 text-[14px] font-bold lowercase" style={{ color: 'var(--ink)' }}>
                week of:
              </span>
              <span
                className="font-mono-num flex-1 border-b-[1.5px] pb-0.5 text-[14px] font-semibold"
                style={{ borderColor: 'var(--notepad-rule)', color: 'var(--ink)' }}
              >
                {getWeekOfRange(plan.weekOffset)}
              </span>
            </div>
          </div>

          {/* 2-Column Notepad Grid: Left = Mon–Fri, Right = Sat, Sun + Notes */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
            {/* Left Column: Monday – Friday */}
            <div className="space-y-2 lg:col-span-7">
              {weekdayDays.map((d, idx) => renderDayBlock(d, idx))}
            </div>

            {/* Right Column: Saturday, Sunday + Notes Box */}
            <div className="flex flex-col gap-3 lg:col-span-5">
              <div className="space-y-2">
                {weekendDays.map((d, idx) => renderDayBlock(d, idx + 5))}
              </div>

              {/* Framed Dotted Notes Box */}
              <div
                className="flex min-h-[210px] flex-1 flex-col rounded-[20px] border-2 p-4"
                style={{
                  borderColor: 'var(--notepad-border)',
                  backgroundImage: 'radial-gradient(var(--notepad-dot) 1.5px, transparent 1.5px)',
                  backgroundSize: '20px 20px',
                }}
              >
                <div className="mb-2.5 flex justify-center">
                  <span
                    className="rounded-full px-3.5 py-0.5 text-[13.5px] font-extrabold lowercase"
                    style={{
                      background: 'var(--notepad-notes-pill)',
                      color: 'var(--ink)',
                    }}
                  >
                    notes:
                  </span>
                </div>
                <textarea
                  value={plan.notes || ''}
                  onChange={e => onUpdateNotes(e.target.value)}
                  placeholder="Prep reminders, leftovers, dessert ideas…"
                  aria-label="Weekly meal plan notes"
                  className="w-full flex-1 resize-none border-0 bg-transparent text-[14px] leading-relaxed outline-none"
                  style={{ color: 'var(--ink)' }}
                />
              </div>
            </div>
          </div>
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
