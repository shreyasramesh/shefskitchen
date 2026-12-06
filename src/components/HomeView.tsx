import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  RefreshCw,
  Check,
  Clock,
  Shuffle,
  ShoppingBag,
  ShoppingBasket,
  Snowflake,
  X,
} from 'lucide-react';
import type { Recipe } from '../types/recipe';
import type { DayKey, MealSlot, MealSlotType, PlanSettings, SlotStatus, WeekPlan } from '../lib/planner';
import { enrichRecipe, getNextOfficeDay, getWeekDateLabel } from '../lib/planner';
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
  settings,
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
    const isBuyOutside = slot?.status === 'eat-out' || /^buy from outside/i.test(slot?.freeText || '');
    const inCart = recipe ? (cartSlugs?.has(recipe.slug) ?? false) : false;
    const label = recipe ? recipe.title : slot?.freeText || '';
    const slotLabel = slotType === 'morning' ? 'Morning' : slotType === 'lunch' ? 'Lunch' : 'Dinner';
    const nextOffice = slotType === 'dinner' ? getNextOfficeDay(day, settings.officeDays) : null;
    const isOfficeLunchSlot = slotType === 'lunch' && settings.officeDays.includes(day);
    const Icon = slotType === 'morning' ? MorningIcon : slotType === 'lunch' ? LunchIcon : DinnerIcon;

    return (
      <div key={slotType} className="py-1" style={{ borderColor: 'var(--hairline)' }}>
        <div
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
          className="group -mx-2 flex cursor-pointer items-center gap-3.5 rounded-2xl px-2 py-3.5 transition-colors hover:bg-black/[0.025] dark:hover:bg-white/[0.03] sm:gap-4"
        >
          {/* Recipe Photo (or quiet empty slot square) */}
          {recipe ? (
            <div
              className="relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-[18px] shadow-sm transition-transform group-hover:scale-[1.03] sm:h-[92px] sm:w-[92px]"
              style={{ background: 'var(--surface-muted)' }}
            >
              <DishImage recipe={recipe} />
              {isCooked && (
                <span
                  className="absolute inset-0 grid place-items-center"
                  style={{ background: 'rgba(22, 121, 75, 0.55)' }}
                >
                  <Check className="h-6 w-6 text-white" strokeWidth={2.8} />
                </span>
              )}
            </div>
          ) : isBuyOutside ? (
            <div
              className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-[18px] border sm:h-[92px] sm:w-[92px]"
              style={{
                background: 'var(--surface-muted)',
                borderColor: 'var(--hairline)',
                color: '#C2592B',
              }}
            >
              <ShoppingBag className="h-7 w-7" />
            </div>
          ) : (
            <div
              className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-[18px] border border-dashed sm:h-[92px] sm:w-[92px]"
              style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ink-3)' }}
            >
              <Icon className="h-6 w-6 opacity-60" />
            </div>
          )}

          {/* Details Column */}
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] font-bold tracking-[0.06em] uppercase" style={{ color: 'var(--ink-3)' }}>
              <Icon className="h-3.5 w-3.5" />
              <span>{slotLabel}</span>
              {nextOffice && recipe && (
                <span
                  className="rounded-full px-2 py-px text-[10px] font-bold tracking-[0.02em] normal-case"
                  style={{ background: 'var(--surface-muted)', color: 'var(--ink-2)' }}
                >
                  Packs for {nextOffice} office lunch
                </span>
              )}
              {isOfficeLunchSlot && slot?.isWorkMealLeftover && recipe && (
                <span
                  className="rounded-full px-2 py-px text-[10px] font-bold tracking-[0.02em] normal-case"
                  style={{ background: 'var(--herb-soft)', color: 'var(--herb-deep)' }}
                >
                  Office lunch (packed)
                </span>
              )}
            </div>

            <div
              className="m-0 block truncate text-left text-[17px] leading-[1.2] font-extrabold tracking-[-0.02em] group-hover:underline sm:text-[19px]"
              style={{
                color: !label ? 'var(--ink-3)' : isCooked ? 'var(--ink-3)' : 'var(--ink)',
                textDecoration: isCooked ? 'line-through' : 'none',
              }}
            >
              {label || `Add ${slotLabel.toLowerCase()}…`}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              {recipe && enriched ? (
                <div className="min-w-0 space-y-0.5 text-[12.5px]" style={{ color: 'var(--ink-2)' }}>
                  <div className="flex flex-wrap items-center gap-1.5 font-medium">
                    <span className="font-mono-num">${enriched.costPerServing.toFixed(2)}/serv</span>
                    <span>·</span>
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>{enriched.timeMinutes}m</span>
                    <span>·</span>
                    <span style={{ color: 'var(--ink-3)' }}>{recipe.collections[0] || 'Meal'}</span>
                  </div>
                  {enriched.pairingLabel && (
                    <div className="text-[12px] font-medium" style={{ color: 'var(--ink-2)' }}>
                      {enriched.pairingLabel}
                    </div>
                  )}
                  {freezeHint && !isCooked && (
                    <div className="inline-flex items-center gap-1 text-[12px] font-semibold" style={{ color: '#C2592B' }}>
                      <Snowflake className="h-3 w-3 shrink-0" />
                      <span className="truncate">{freezeHint}</span>
                    </div>
                  )}
                </div>
              ) : isBuyOutside ? (
                <span className="text-[12.5px] font-medium" style={{ color: '#C2592B' }}>
                  Takeout / Eating out · no groceries needed
                </span>
              ) : (
                <span className="text-[12.5px]" style={{ color: 'var(--ink-3)' }}>
                  Tap to choose a recipe or write a custom meal
                </span>
              )}

              {/* Labeled Shef's Kitchen Action Pills */}
              <div
                className="flex flex-wrap items-center gap-2"
                onClick={e => e.stopPropagation()}
              >
                {recipe && onToggleCart && (
                  <button
                    type="button"
                    onClick={() => onToggleCart(recipe.slug)}
                    aria-pressed={inCart}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-bold shadow-xs transition-transform active:scale-95"
                    style={{
                      background: inCart ? 'var(--herb-soft)' : 'var(--surface-raised)',
                      borderColor: inCart ? 'var(--herb-border)' : 'var(--hairline-strong)',
                      color: inCart ? 'var(--herb-deep)' : 'var(--ink)',
                    }}
                  >
                    <ShoppingBasket className="h-3.5 w-3.5" />
                    {inCart ? 'In cart' : 'Add to cart'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSwapTarget({ day, slotType })}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-bold shadow-xs transition-transform active:scale-95"
                  style={{
                    background: 'var(--surface-raised)',
                    borderColor: 'var(--hairline-strong)',
                    color: 'var(--ink)',
                  }}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {label ? 'Swap' : 'Add'}
                </button>

                {label && (
                  <>
                    <button
                      type="button"
                      onClick={() => onSetSlotStatus(day, slotType, isCooked ? 'planned' : 'cooked')}
                      aria-pressed={isCooked}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-bold shadow-xs transition-transform active:scale-95"
                      style={{
                        background: isCooked ? 'var(--herb-solid)' : 'var(--surface-raised)',
                        borderColor: isCooked ? 'var(--herb-solid)' : 'var(--hairline-strong)',
                        color: isCooked ? 'var(--on-herb)' : 'var(--ink)',
                      }}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {isCooked ? 'Cooked' : 'Done'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSwapSlot(day, slotType, undefined, '')}
                      aria-label={`Remove ${day} ${slotType}`}
                      title="Remove meal"
                      className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full border transition-transform active:scale-90"
                      style={{
                        background: 'transparent',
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
          </div>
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

        {/* Full-Width Frameless Editorial Day Sections (Mon → Sun, Morning · Lunch · Dinner) */}
        <div className="space-y-8">
          {plan.days.map((d, idx) => {
            const { dayNum, monthShort, isToday } = getDayMeta(plan.weekOffset, idx);
            return (
              <div key={d.day}>
                {/* Crisp Editorial Day Rule Header */}
                <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: 'var(--ink)' }}>
                  <div className="flex items-center gap-2">
                    <span className="text-[12.5px] font-extrabold tracking-[0.09em] uppercase" style={{ color: '#C2592B' }}>
                      {FULL_DAY_NAME[d.day]} · {monthShort} {dayNum}
                    </span>
                    {isToday && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold tracking-[0.04em] uppercase"
                        style={{ background: 'var(--accent)', color: '#FFFFFF' }}
                      >
                        Today
                      </span>
                    )}
                  </div>
                </div>

                {/* 3 Straight-Divided Meal Rows: Morning · Lunch · Dinner */}
                <div className="divide-y" style={{ borderColor: 'var(--hairline)' }}>
                  {renderMealRow(d.day, 'morning', d.slots.morning)}
                  {renderMealRow(d.day, 'lunch', d.slots.lunch)}
                  {renderMealRow(d.day, 'dinner', d.slots.dinner)}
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
            onBuyFromOutside={note => {
              if (swapTarget) {
                onSwapSlot(swapTarget.day, swapTarget.slotType, undefined, note || 'Buy from outside');
                onSetSlotStatus(swapTarget.day, swapTarget.slotType, 'eat-out');
              }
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
