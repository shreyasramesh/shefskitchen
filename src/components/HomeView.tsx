import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Lock,
  Unlock,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Sun,
  Moon,
  Check,
  Utensils,
  Shuffle,
  Clock,
  CalendarDays,
  List,
} from 'lucide-react';
import type { Recipe } from '../types/recipe';
import type { DayKey, PlanSettings, SlotStatus, WeekPlan } from '../lib/planner';
import { enrichRecipe, estimateWeekCost, getWeekDateLabel } from '../lib/planner';
import { getDishPhoto } from '../lib/dishPhotos';
import { AirbnbCategoryBar } from './AirbnbIcons3D';
import { AirbnbRecipeCard, AirbnbRecipeShelf } from './AirbnbRecipeShelf';

interface HomeViewProps {
  plan: WeekPlan;
  settings: PlanSettings;
  recipes: Recipe[];
  collections: string[];
  bySlug: Record<string, Recipe>;
  savedSlugs: string[];
  ratings: Record<string, 'up' | 'down'>;
  onShiftWeek: (delta: number) => void;
  onRebuildWeek: () => void;
  onSwapSlot: (day: DayKey, slot: 'lunch' | 'dinner') => void;
  onToggleLock: (day: DayKey, slot: 'lunch' | 'dinner') => void;
  onSetSlotStatus: (day: DayKey, slot: 'lunch' | 'dinner', status: SlotStatus) => void;
  onRate: (slug: string, rating: 'up' | 'down') => void;
  onToggleSave: (slug: string) => void;
  onOpenRecipe: (slug: string) => void;
  onJumpToCollection: (col: string) => void;
  onUpdateNotes: (notes: string) => void;
  onGoGrocery: () => void;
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
  savedSlugs,
  ratings,
  onShiftWeek,
  onRebuildWeek,
  onSwapSlot,
  onToggleLock,
  onSetSlotStatus,
  onRate,
  onToggleSave,
  onOpenRecipe,
  onJumpToCollection,
  onUpdateNotes,
  onGoGrocery,
}) => {
  const [selectedPill, setSelectedPill] = useState<string>('All');
  const [planMode, setPlanMode] = useState<'tapcook' | 'grid'>('tapcook');

  const budget = estimateWeekCost(plan, bySlug, settings.people);
  const overBudget = !settings.cheapestMode && budget.total > settings.weeklyBudget;
  const savedSet = useMemo(() => new Set(savedSlugs), [savedSlugs]);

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
  const tonight = useMemo(() => {
    const todayIdx = (new Date().getDay() + 6) % 7;
    return (
      plannedDinners.find(d => d.dayIndex >= todayIdx && d.slot.status !== 'cooked') ||
      plannedDinners.find(d => d.slot.status !== 'cooked') ||
      plannedDinners[0]
    );
  }, [plannedDinners]);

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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-[1160px] space-y-10"
    >
      {/* === SECTION 1: TAPCOOK CURRENT WEEK'S PLAN === */}
      <section className="mx-auto max-w-[760px] space-y-6 lg:max-w-none">
        {/* TapCook Week Pill Tabs + Utility Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {weekTabs.map(tab => {
              const active = plan.weekOffset === tab.offset;
              return (
                <button
                  key={tab.offset}
                  type="button"
                  onClick={() => onShiftWeek(tab.offset - plan.weekOffset)}
                  className="shrink-0 cursor-pointer rounded-full px-5 py-2.5 text-[14.5px] font-semibold transition-all active:scale-[0.97]"
                  style={{
                    background: 'var(--surface-raised)',
                    border: active ? '2px solid var(--ink)' : '1px solid var(--hairline-strong)',
                    color: active ? 'var(--ink)' : 'var(--ink-2)',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex rounded-full border p-0.5"
              style={{ background: 'var(--surface-muted)', borderColor: 'var(--hairline)' }}
            >
              <button
                type="button"
                onClick={() => setPlanMode('tapcook')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border-0 px-3 py-1.5 text-[12.5px] font-semibold"
                style={{
                  background: planMode === 'tapcook' ? 'var(--surface-raised)' : 'transparent',
                  color: planMode === 'tapcook' ? 'var(--ink)' : 'var(--ink-2)',
                  boxShadow: planMode === 'tapcook' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                <List className="h-3.5 w-3.5" />
                Dinners
              </button>
              <button
                type="button"
                onClick={() => setPlanMode('grid')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border-0 px-3 py-1.5 text-[12.5px] font-semibold"
                style={{
                  background: planMode === 'grid' ? 'var(--surface-raised)' : 'transparent',
                  color: planMode === 'grid' ? 'var(--ink)' : 'var(--ink-2)',
                  boxShadow: planMode === 'grid' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Mon–Sun Grid
              </button>
            </div>

            <button
              onClick={onRebuildWeek}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12.5px] font-semibold transition-colors active:scale-[0.98]"
              style={{ background: 'var(--surface-raised)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
            >
              <Shuffle className="h-3.5 w-3.5" />
              Shuffle
            </button>
            <button
              onClick={onGoGrocery}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border-0 px-4 py-2 text-[12.5px] font-semibold transition-transform active:scale-[0.98]"
              style={{ background: 'var(--ink)', color: 'var(--surface)' }}
            >
              Grocery List →
            </button>
          </div>
        </div>

        {/* TapCook Sub-heading + Thin Divider */}
        <div className="border-b pb-2.5" style={{ borderColor: 'var(--ink)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] font-bold tracking-[0.09em] uppercase" style={{ color: 'var(--ink-2)' }}>
              THIS WEEK&apos;S DINNERS
            </span>
            <span className="font-mono-num text-[12.5px] font-semibold" style={{ color: overBudget ? 'var(--accent)' : 'var(--herb)' }}>
              ${budget.total.toFixed(0)} / ${settings.weeklyBudget} est. · ${budget.avgPerServ.toFixed(2)}/serv
            </span>
          </div>
        </div>

        {planMode === 'tapcook' ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left / Top: TapCook TONIGHT Hero Card + Progress */}
            {tonight && tonight.recipe && (
              <div className="space-y-6 lg:sticky lg:top-6 lg:col-span-5">
                <div
                  className="rounded-[28px] p-6 sm:p-7"
                  style={{ background: 'var(--surface-muted)' }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-2">
                      <span
                        className="block text-[12px] font-extrabold tracking-[0.09em] uppercase"
                        style={{ color: '#C2592B' }}
                      >
                        TONIGHT · {tonight.day.toUpperCase()} {tonight.dayNum}
                      </span>
                      <h1
                        className="m-0 text-[28px] leading-[1.12] font-extrabold tracking-[-0.03em] sm:text-[32px]"
                        style={{ color: 'var(--ink)' }}
                      >
                        {tonight.recipe.title}
                      </h1>
                      <div className="flex items-center gap-2 pt-1 text-[14.5px] font-medium" style={{ color: 'var(--ink-2)' }}>
                        <Clock className="h-4 w-4 shrink-0" />
                        <span>{enrichRecipe(tonight.recipe).timeMinutes} min</span>
                        <span>·</span>
                        <span className="font-mono-num">${enrichRecipe(tonight.recipe).costPerServing.toFixed(2)}/serv</span>
                      </div>
                    </div>

                    {/* Circular Framed Dish Photo */}
                    <button
                      type="button"
                      onClick={() => onOpenRecipe(tonight.recipe!.slug)}
                      className="h-[88px] w-[88px] shrink-0 cursor-pointer overflow-hidden rounded-full border-[3px] p-0 shadow-md transition-transform hover:scale-105 sm:h-[96px] sm:w-[96px]"
                      style={{ borderColor: '#FFFFFF' }}
                    >
                      <img
                        src={getDishPhoto(tonight.recipe)}
                        alt={tonight.recipe.title}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  </div>

                  {/* Start Cooking Pill CTA + Cooked Checkmark */}
                  <div className="mt-6 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenRecipe(tonight.recipe!.slug)}
                      className="flex-1 cursor-pointer rounded-full border-0 py-3.5 text-[15.5px] font-bold tracking-[-0.01em] transition-transform active:scale-[0.98]"
                      style={{ background: 'var(--ink)', color: 'var(--surface)' }}
                    >
                      Start Cooking
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSetSlotStatus(
                          tonight.day,
                          'dinner',
                          tonight.slot.status === 'cooked' ? 'planned' : 'cooked'
                        )
                      }
                      aria-label="Mark tonight's meal cooked"
                      title={tonight.slot.status === 'cooked' ? 'Marked cooked' : 'Mark as cooked'}
                      className="grid h-[52px] w-[52px] shrink-0 cursor-pointer place-items-center rounded-full border transition-all active:scale-95"
                      style={{
                        background: tonight.slot.status === 'cooked' ? 'var(--herb)' : 'var(--surface-raised)',
                        borderColor: tonight.slot.status === 'cooked' ? 'var(--herb)' : 'var(--hairline-strong)',
                        color: tonight.slot.status === 'cooked' ? '#FFFFFF' : 'var(--ink-2)',
                      }}
                    >
                      <Check className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                {/* TapCook Weekly Progress Bar */}
                <div className="space-y-2 px-1">
                  <div className="text-[11.5px] font-bold tracking-[0.08em] uppercase" style={{ color: 'var(--ink-3)' }}>
                    THIS WEEK
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[16px] font-bold" style={{ color: 'var(--ink)' }}>
                      {cookedCount} of {plannedDinners.length} dinners cooked
                    </span>
                    <span className="text-[12.5px]" style={{ color: 'var(--ink-3)' }}>
                      Office days: {settings.officeDays.join(' & ')}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--surface-muted)' }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${plannedDinners.length ? (cookedCount / plannedDinners.length) * 100 : 0}%` }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full"
                      style={{ background: 'var(--herb)' }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Right / Main: TapCook Vertical Dinner Rows */}
            <div className="divide-y lg:col-span-7" style={{ borderColor: 'var(--hairline)' }}>
              {plannedDinners.map(item => {
                const r = item.recipe!;
                const enriched = enrichRecipe(r);
                const rating = ratings[r.slug];
                const isCooked = item.slot.status === 'cooked';
                const cuisineLabel = r.collections[0] || 'Indian';

                return (
                  <div
                    key={`${item.day}-${r.slug}`}
                    className="flex items-center gap-4 py-5 first:pt-1"
                  >
                    {/* Square Rounded-2xl Dish Photo */}
                    <button
                      type="button"
                      onClick={() => onOpenRecipe(r.slug)}
                      className="relative h-[96px] w-[96px] shrink-0 cursor-pointer overflow-hidden rounded-[20px] border-0 p-0 shadow-sm transition-transform hover:scale-[1.03] sm:h-[112px] sm:w-[112px]"
                      style={{ background: 'var(--surface-muted)' }}
                    >
                      <img
                        src={getDishPhoto(r)}
                        alt={r.title}
                        className="h-full w-full object-cover"
                      />
                      {isCooked && (
                        <span
                          className="absolute inset-0 grid place-items-center"
                          style={{ background: 'rgba(22, 121, 75, 0.55)' }}
                        >
                          <Check className="h-7 w-7 text-white" strokeWidth={2.8} />
                        </span>
                      )}
                    </button>

                    {/* Details Column */}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      {/* Day + Ratings + Lock */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 text-[12.5px] font-bold">
                          <span style={{ color: '#C2592B' }}>
                            {item.day.toUpperCase()} {item.dayNum}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRate(r.slug, 'up')}
                            className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-[12px] font-semibold"
                            style={{ color: rating === 'up' ? 'var(--ink)' : 'var(--ink-3)' }}
                          >
                            <ThumbsUp className="h-3.5 w-3.5" fill={rating === 'up' ? 'currentColor' : 'none'} />
                            <span>{rating === 'up' ? 5 : 4}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRate(r.slug, 'down')}
                            className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-[12px] font-semibold"
                            style={{ color: rating === 'down' ? 'var(--accent)' : 'var(--ink-3)' }}
                          >
                            <ThumbsDown className="h-3.5 w-3.5" fill={rating === 'down' ? 'currentColor' : 'none'} />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleLock(item.day, 'dinner')}
                            title={item.slot.locked ? 'Unlock slot' : 'Lock slot'}
                            className="grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent"
                            style={{ color: item.slot.locked ? 'var(--ink)' : 'var(--ink-3)' }}
                          >
                            {item.slot.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetSlotStatus(item.day, 'dinner', isCooked ? 'planned' : 'cooked')}
                            title={isCooked ? 'Marked cooked' : 'Mark as cooked'}
                            className="grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent"
                            style={{ color: isCooked ? 'var(--herb)' : 'var(--ink-3)' }}
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* Bold Dish Title */}
                      <button
                        type="button"
                        onClick={() => onOpenRecipe(r.slug)}
                        className="m-0 block cursor-pointer border-0 bg-transparent p-0 text-left text-[18px] leading-[1.2] font-extrabold tracking-[-0.02em] hover:underline sm:text-[20px]"
                        style={{
                          color: isCooked ? 'var(--ink-3)' : 'var(--ink)',
                          textDecoration: isCooked ? 'line-through' : 'none',
                        }}
                      >
                        {r.title}
                      </button>

                      {/* Bottom Row: Price/Time/Cuisine + TapCook Swap Pill */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="min-w-0 space-y-0.5 text-[13px]" style={{ color: 'var(--ink-2)' }}>
                          <div className="flex items-center gap-1.5 font-medium">
                            <span className="font-mono-num">${enriched.costPerServing.toFixed(2)}/serv</span>
                            <span>·</span>
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            <span>{enriched.timeMinutes}m</span>
                          </div>
                          <div className="truncate text-[12.5px]" style={{ color: 'var(--ink-3)' }}>
                            {cuisineLabel}
                            {enriched.isWorkMeal ? ' · Packs for office lunch' : ''}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSwapSlot(item.day, 'dinner')}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-[13.5px] font-bold shadow-xs transition-transform active:scale-95"
                          style={{
                            background: 'var(--surface-raised)',
                            borderColor: 'var(--hairline-strong)',
                            color: 'var(--ink)',
                          }}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Swap
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Mon–Sun 2-Slot Grid matching the exact TapCook Dinners UI/UX */
          <div className="space-y-6">
            <div className="divide-y" style={{ borderColor: 'var(--hairline)' }}>
              {plan.days.map((d, dayIdx) => {
                const isOffice = settings.officeDays.includes(d.day);
                const dayNum = getDayNumberForOffset(plan.weekOffset, dayIdx);

                return (
                  <div key={d.day} className="py-5 first:pt-1">
                    {/* Clean TapCook Day Eyebrow */}
                    <div className="mb-3.5 flex items-center gap-2.5">
                      <span
                        className="text-[12.5px] font-extrabold tracking-[0.07em] uppercase"
                        style={{ color: '#C2592B' }}
                      >
                        {d.day.toUpperCase()} {dayNum}
                      </span>
                      {isOffice && (
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                          style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                        >
                          Office day
                        </span>
                      )}
                    </div>

                    {/* Side-by-Side Lunch & Dinner in TapCook Row Style */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
                      {(['lunch', 'dinner'] as const).map(slotKey => {
                        const slot = d.slots[slotKey];
                        const recipe = slot.recipeSlug ? bySlug[slot.recipeSlug] : undefined;
                        const enriched = recipe ? enrichRecipe(recipe) : null;
                        const rating = recipe ? ratings[recipe.slug] : undefined;
                        const isCooked = slot.status === 'cooked';
                        const isEatOut = slot.status === 'eat-out';
                        const cuisineLabel = recipe?.collections[0] || 'Indian';

                        return (
                          <div key={slotKey} className="flex items-center gap-4">
                            {/* Square Rounded-2xl Dish Photo (or Eat-out / Open tile) */}
                            {recipe && !isEatOut ? (
                              <button
                                type="button"
                                onClick={() => onOpenRecipe(recipe.slug)}
                                className="relative h-[88px] w-[88px] shrink-0 cursor-pointer overflow-hidden rounded-[18px] border-0 p-0 shadow-xs transition-transform hover:scale-[1.03] sm:h-[96px] sm:w-[96px]"
                                style={{ background: 'var(--surface-muted)' }}
                              >
                                <img
                                  src={getDishPhoto(recipe)}
                                  alt={recipe.title}
                                  className="h-full w-full object-cover"
                                />
                                {isCooked && (
                                  <span
                                    className="absolute inset-0 grid place-items-center"
                                    style={{ background: 'rgba(22, 121, 75, 0.55)' }}
                                  >
                                    <Check className="h-6 w-6 text-white" strokeWidth={2.8} />
                                  </span>
                                )}
                              </button>
                            ) : (
                              <div
                                className="grid h-[88px] w-[88px] shrink-0 place-items-center rounded-[18px] border border-dashed sm:h-[96px] sm:w-[96px]"
                                style={{ background: 'var(--surface-muted)', borderColor: 'var(--hairline-strong)', color: 'var(--ink-3)' }}
                              >
                                <Utensils className="h-6 w-6 opacity-60" />
                              </div>
                            )}

                            {/* Details Column */}
                            <div className="min-w-0 flex-1 space-y-1.5">
                              {/* Slot Label + Ratings + Quiet Icon Controls */}
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-[12px] font-bold">
                                  <span className="inline-flex items-center gap-1 uppercase tracking-[0.04em]" style={{ color: 'var(--ink-3)' }}>
                                    {slotKey === 'lunch' ? (
                                      <Sun className="h-3.5 w-3.5" style={{ color: '#C2592B' }} />
                                    ) : (
                                      <Moon className="h-3.5 w-3.5" />
                                    )}
                                    {slotKey}
                                  </span>
                                  {recipe && !isEatOut && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => onRate(recipe.slug, 'up')}
                                        className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-[12px] font-semibold"
                                        style={{ color: rating === 'up' ? 'var(--ink)' : 'var(--ink-3)' }}
                                      >
                                        <ThumbsUp className="h-3.5 w-3.5" fill={rating === 'up' ? 'currentColor' : 'none'} />
                                        <span>{rating === 'up' ? 5 : 4}</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onRate(recipe.slug, 'down')}
                                        className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-[12px] font-semibold"
                                        style={{ color: rating === 'down' ? 'var(--accent)' : 'var(--ink-3)' }}
                                      >
                                        <ThumbsDown className="h-3.5 w-3.5" fill={rating === 'down' ? 'currentColor' : 'none'} />
                                      </button>
                                    </>
                                  )}
                                </div>

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => onSetSlotStatus(d.day, slotKey, isEatOut ? 'planned' : 'eat-out')}
                                    title={isEatOut ? 'Switch back to home-cooked' : 'Mark eating out'}
                                    className="grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent"
                                    style={{ color: isEatOut ? 'var(--accent)' : 'var(--ink-3)' }}
                                  >
                                    <Utensils className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onToggleLock(d.day, slotKey)}
                                    title={slot.locked ? 'Unlock slot' : 'Lock slot'}
                                    className="grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent"
                                    style={{ color: slot.locked ? 'var(--ink)' : 'var(--ink-3)' }}
                                  >
                                    {slot.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                                  </button>
                                  {recipe && !isEatOut && (
                                    <button
                                      type="button"
                                      onClick={() => onSetSlotStatus(d.day, slotKey, isCooked ? 'planned' : 'cooked')}
                                      title={isCooked ? 'Marked cooked' : 'Mark as cooked'}
                                      className="grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent"
                                      style={{ color: isCooked ? 'var(--herb)' : 'var(--ink-3)' }}
                                    >
                                      <Check className="h-4 w-4" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Bold Clickable Dish Title */}
                              {recipe && !isEatOut ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenRecipe(recipe.slug)}
                                  className="m-0 block cursor-pointer border-0 bg-transparent p-0 text-left text-[17px] leading-[1.2] font-extrabold tracking-[-0.02em] hover:underline sm:text-[18.5px]"
                                  style={{
                                    color: isCooked ? 'var(--ink-3)' : 'var(--ink)',
                                    textDecoration: isCooked ? 'line-through' : 'none',
                                  }}
                                >
                                  {recipe.title}
                                </button>
                              ) : (
                                <div className="text-[16px] font-bold" style={{ color: 'var(--ink-2)' }}>
                                  {isEatOut ? 'Eating out / flexible' : slot.freeText || 'Open slot'}
                                </div>
                              )}

                              {/* Bottom Row: Price/Time/Subtitle + TapCook Swap Pill */}
                              <div className="flex items-center justify-between gap-2 pt-0.5">
                                {recipe && enriched && !isEatOut ? (
                                  <div className="min-w-0 space-y-0.5 text-[12.5px]" style={{ color: 'var(--ink-2)' }}>
                                    <div className="flex items-center gap-1.5 font-medium">
                                      <span className="font-mono-num">${enriched.costPerServing.toFixed(2)}/serv</span>
                                      <span>·</span>
                                      <Clock className="h-3 w-3 shrink-0" />
                                      <span>{enriched.timeMinutes}m</span>
                                    </div>
                                    <div className="truncate text-[12px]" style={{ color: slot.isWorkMealLeftover ? 'var(--accent)' : 'var(--ink-3)' }}>
                                      {slot.isWorkMealLeftover ? 'Packed from last night' : cuisineLabel}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-[12.5px]" style={{ color: 'var(--ink-3)' }}>
                                    Tap Swap to plan a recipe
                                  </span>
                                )}

                                <button
                                  type="button"
                                  onClick={() => onSwapSlot(d.day, slotKey)}
                                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-bold shadow-xs transition-transform active:scale-95"
                                  style={{
                                    background: 'var(--surface-raised)',
                                    borderColor: 'var(--hairline-strong)',
                                    color: 'var(--ink)',
                                  }}
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                  Swap
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <section
              className="rounded-2xl border p-4"
              style={{ background: 'var(--surface-muted)', borderColor: 'var(--hairline)' }}
            >
              <label className="mb-1.5 block text-[11.5px] font-bold tracking-[0.06em] uppercase" style={{ color: 'var(--ink-3)' }}>
                Fridge Board Notes
              </label>
              <textarea
                value={plan.notes}
                onChange={e => onUpdateNotes(e.target.value)}
                rows={2}
                placeholder="Chipotle Tuesday, Whole Foods pistachio croissant, soaking chana overnight..."
                className="w-full resize-none border-0 bg-transparent text-[14px] outline-none"
                style={{ color: 'var(--ink)' }}
              />
            </section>
          </div>
        )}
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
                  saved={savedSet.has(r.slug)}
                  rating={ratings[r.slug]}
                  compactWidth={false}
                  onOpen={() => onOpenRecipe(r.slug)}
                  onToggleSave={e => {
                    e.stopPropagation();
                    onToggleSave(r.slug);
                  }}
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
                savedSlugs={savedSet}
                ratings={ratings}
                onOpenRecipe={onOpenRecipe}
                onToggleSave={onToggleSave}
                onSeeAll={() => onJumpToCollection(shelf.collection)}
              />
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
};
