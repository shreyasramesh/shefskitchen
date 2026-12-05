import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Flame, Plus, Search, Trash2, Trophy, X } from 'lucide-react';
import type { CookedLog, Recipe } from '../types/recipe';
import { enrichRecipe, generateWeekPlan, type PlanSettings, type WeekPlan } from '../lib/planner';
import { computeStreakStats, dateKeyForWeekDay, parseDateKey, toDateKey } from '../lib/streaks';
import { DishImage } from './DishImage';
import { PageFrame, PageHeader } from './ui';

interface CalendarViewProps {
  cookedLog: CookedLog;
  recipes: Recipe[];
  bySlug: Record<string, Recipe>;
  weekPlans: Record<number, WeekPlan>;
  settings: PlanSettings;
  onLogCooked: (dateKey: string, recipe: Recipe) => void;
  onRemoveCooked: (dateKey: string, slug: string) => void;
  onOpenRecipe: (slug: string) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const CalendarView: React.FC<CalendarViewProps> = ({
  cookedLog,
  recipes,
  bySlug,
  weekPlans,
  settings,
  onLogCooked,
  onRemoveCooked,
  onOpenRecipe,
}) => {
  const now = new Date();
  const todayKey = toDateKey(now);
  const [cursorMonth, setCursorMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [hoverPreview, setHoverPreview] = useState<{
    recipe: Recipe;
    title: string;
    isCooked: boolean;
    timeMinutes: number;
    costPerServing: number;
    x: number;
    y: number;
  } | null>(null);

  const stats = useMemo(() => computeStreakStats(cookedLog), [cookedLog]);

  // Build Monday-aligned calendar cells for cursorMonth
  const calendarDays = useMemo(() => {
    const y = cursorMonth.getFullYear();
    const m = cursorMonth.getMonth();
    const first = new Date(y, m, 1, 12, 0, 0);
    const last = new Date(y, m + 1, 0, 12, 0, 0);
    const startPad = (first.getDay() + 6) % 7; // Mon=0..Sun=6
    const cells: Array<{ date: Date; key: string; inMonth: boolean }> = [];

    for (let i = startPad - 1; i >= 0; i--) {
      const d = new Date(y, m, -i, 12, 0, 0);
      cells.push({ date: d, key: toDateKey(d), inMonth: false });
    }
    for (let day = 1; day <= last.getDate(); day++) {
      const d = new Date(y, m, day, 12, 0, 0);
      cells.push({ date: d, key: toDateKey(d), inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const nextIdx = cells.length - startPad - last.getDate() + 1;
      const d = new Date(y, m + 1, nextIdx, 12, 0, 0);
      cells.push({ date: d, key: toDateKey(d), inMonth: false });
    }
    return cells;
  }, [cursorMonth]);

  // Map planned dinners for every week visible in the displayed month (uses saved weekPlans first,
  // and deterministically fills any remaining weeks in the month so the calendar is always rich).
  const plannedByDate = useMemo(() => {
    const map: Record<string, Recipe> = {};
    const curDow = (now.getDay() + 6) % 7;
    const curMonUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - curDow);

    const offsets = new Set<number>();
    for (const offStr of Object.keys(weekPlans)) {
      const n = Number(offStr);
      if (Number.isFinite(n)) offsets.add(n);
    }
    for (let i = 0; i < calendarDays.length; i += 7) {
      const d = calendarDays[i].date;
      const utc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
      offsets.add(Math.round((utc - curMonUtc) / (7 * 86400000)));
    }

    for (const off of offsets) {
      const plan =
        weekPlans[off] ||
        (recipes.length >= 10 ? generateWeekPlan(recipes, settings, {}, off) : null);
      if (!plan?.days) continue;
      plan.days.forEach((d, idx) => {
        const slot = d.slots.dinner;
        if (!slot?.recipeSlug || slot.status === 'eat-out' || slot.status === 'away') return;
        const r = bySlug[slot.recipeSlug];
        if (!r) return;
        map[dateKeyForWeekDay(off, idx)] = r;
      });
    }
    return map;
  }, [weekPlans, calendarDays, recipes, settings, bySlug]);

  const monthLabel = cursorMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const selectedEntries = cookedLog[selectedDate] || [];
  const selectedPlanned = plannedByDate[selectedDate];
  const selectedDateLabel = parseDateKey(selectedDate).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const filteredRecipes = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    const list = q
      ? recipes.filter(r => r.title.toLowerCase().includes(q) || r.collections.some(c => c.toLowerCase().includes(q)))
      : recipes;
    return list.slice(0, 24);
  }, [recipes, pickerQuery]);

  const nextPct = stats.nextMilestone
    ? Math.min(100, Math.round((stats.currentStreak / stats.nextMilestone.target) * 100))
    : 100;

  return (
    <PageFrame>
      <PageHeader
        title="Cooking Calendar"
        subtitle="Don't break the chain — every day you cook earns an X and builds your streak rewards."
      />

      {/* Streak & Rewards Summary Card */}
      <section
        className="space-y-4 rounded-[24px] border p-5 sm:p-6"
        style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl p-3.5" style={{ background: 'var(--accent-soft)' }}>
            <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.06em] uppercase" style={{ color: 'var(--accent)' }}>
              <Flame className="h-3.5 w-3.5" />
              Current streak
            </div>
            <div className="font-mono-num mt-1 text-[28px] leading-none font-extrabold" style={{ color: 'var(--ink)' }}>
              {stats.currentStreak}
              <span className="ml-1 text-[13px] font-semibold" style={{ color: 'var(--ink-2)' }}>
                {stats.currentStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>

          <div className="rounded-2xl p-3.5" style={{ background: 'var(--surface-muted)' }}>
            <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.06em] uppercase" style={{ color: 'var(--ink-3)' }}>
              <Trophy className="h-3.5 w-3.5" />
              Best streak
            </div>
            <div className="font-mono-num mt-1 text-[28px] leading-none font-extrabold" style={{ color: 'var(--ink)' }}>
              {stats.longestStreak}
              <span className="ml-1 text-[13px] font-semibold" style={{ color: 'var(--ink-2)' }}>
                {stats.longestStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>

          <div className="rounded-2xl p-3.5" style={{ background: 'var(--surface-muted)' }}>
            <div className="text-[11px] font-bold tracking-[0.06em] uppercase" style={{ color: 'var(--ink-3)' }}>
              This month
            </div>
            <div className="font-mono-num mt-1 text-[28px] leading-none font-extrabold" style={{ color: 'var(--ink)' }}>
              {stats.thisMonthDays}
              <span className="ml-1 text-[13px] font-semibold" style={{ color: 'var(--ink-2)' }}>
                cooked
              </span>
            </div>
          </div>

          <div className="rounded-2xl p-3.5" style={{ background: 'var(--surface-muted)' }}>
            <div className="text-[11px] font-bold tracking-[0.06em] uppercase" style={{ color: 'var(--ink-3)' }}>
              Total dishes
            </div>
            <div className="font-mono-num mt-1 text-[28px] leading-none font-extrabold" style={{ color: 'var(--ink)' }}>
              {stats.totalDishes}
            </div>
          </div>
        </div>

        {/* Next Reward Progress */}
        {stats.nextMilestone && (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
              <span className="font-semibold" style={{ color: 'var(--ink)' }}>
                Next reward: <b>{stats.nextMilestone.label}</b>
              </span>
              <span className="font-mono-num font-semibold" style={{ color: 'var(--accent)' }}>
                {stats.nextMilestone.remaining} more {stats.nextMilestone.remaining === 1 ? 'day' : 'days'} to go
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--surface-muted)' }}>
              <motion.div
                initial={false}
                animate={{ width: `${nextPct}%` }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, var(--accent), var(--herb-solid))' }}
              />
            </div>
          </div>
        )}

        {/* Reward Badges */}
        <div className="flex flex-wrap gap-2">
          {stats.badges.map(b => (
            <div
              key={b.id}
              title={b.description}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold"
              style={{
                background: b.unlocked ? 'var(--herb-soft)' : 'transparent',
                borderColor: b.unlocked ? 'var(--herb-border)' : 'var(--hairline)',
                color: b.unlocked ? 'var(--herb-deep)' : 'var(--ink-3)',
                opacity: b.unlocked ? 1 : 0.72,
              }}
            >
              <span aria-hidden>{b.emoji}</span>
              <span>{b.label}</span>
              {b.unlocked && <span className="text-[10.5px] font-extrabold uppercase">✓</span>}
            </div>
          ))}
        </div>
      </section>

      {/* Month Calendar Grid */}
      <section
        className="rounded-[24px] border"
        style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
      >
        {/* Month Header */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-6"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <h2 className="m-0 text-[18px] font-extrabold tracking-[-0.02em] sm:text-[20px]" style={{ color: 'var(--ink)' }}>
            {monthLabel}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCursorMonth(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
              aria-label="Previous month"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border bg-transparent"
              style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCursorMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                setSelectedDate(todayKey);
              }}
              className="h-9 cursor-pointer rounded-full border bg-transparent px-3.5 text-[12.5px] font-semibold"
              style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setCursorMonth(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
              aria-label="Next month"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border bg-transparent"
              style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Weekday Row */}
        <div
          className="grid grid-cols-7 border-b text-center text-[11px] font-bold tracking-[0.06em] uppercase"
          style={{ borderColor: 'var(--hairline)', background: 'var(--surface-muted)', color: 'var(--ink-3)' }}
        >
          {WEEKDAYS.map(w => (
            <div key={w} className="py-2">
              {w}
            </div>
          ))}
        </div>

        {/* Day Cells */}
        <div
          className="grid grid-cols-7 gap-px overflow-hidden rounded-b-[24px]"
          style={{ background: 'var(--hairline)' }}
          onMouseLeave={() => setHoverPreview(null)}
        >
          {calendarDays.map((cell, cellIdx) => {
            const entries = cookedLog[cell.key] || [];
            const isCooked = entries.length > 0;
            const primaryEntry = entries[0];
            const cookedRecipe = primaryEntry ? bySlug[primaryEntry.slug] : undefined;
            const plannedRecipe = !isCooked ? plannedByDate[cell.key] : undefined;
            const displayRecipe = cookedRecipe || plannedRecipe;
            const enriched = displayRecipe ? enrichRecipe(displayRecipe) : null;
            const isToday = cell.key === todayKey;
            const isSelected = cell.key === selectedDate;
            const inStreak = stats.currentStreakDates.has(cell.key);
            const isBottomLeft = cellIdx === calendarDays.length - 7;
            const isBottomRight = cellIdx === calendarDays.length - 1;

            const updateHover = (e: React.MouseEvent) => {
              if (!displayRecipe || !enriched) {
                setHoverPreview(null);
                return;
              }
              setHoverPreview({
                recipe: displayRecipe,
                title: primaryEntry?.title || displayRecipe.title,
                isCooked,
                timeMinutes: enriched.timeMinutes,
                costPerServing: enriched.costPerServing,
                x: e.clientX,
                y: e.clientY,
              });
            };

            return (
              <div key={cell.key} className="relative">
                <button
                  type="button"
                  onMouseEnter={updateHover}
                  onMouseMove={updateHover}
                  onMouseLeave={() => setHoverPreview(null)}
                  onClick={() => {
                    setHoverPreview(null);
                    setSelectedDate(cell.key);
                    setPickerOpen(false);
                    if (displayRecipe) {
                      onOpenRecipe(displayRecipe.slug);
                    }
                  }}
                  className={`relative flex min-h-[78px] w-full cursor-pointer flex-col justify-between overflow-hidden border-0 p-1.5 text-left transition-colors sm:min-h-[112px] sm:p-2 ${
                    isBottomLeft ? 'rounded-bl-[23px]' : ''
                  } ${isBottomRight ? 'rounded-br-[23px]' : ''}`}
                  style={{
                    background: isSelected
                      ? 'color-mix(in srgb, var(--accent-soft) 55%, var(--surface))'
                      : cell.inMonth
                        ? 'var(--surface)'
                        : 'var(--surface-muted)',
                    boxShadow: isSelected ? 'inset 0 0 0 2px var(--accent)' : 'none',
                    opacity: cell.inMonth ? 1 : 0.45,
                  }}
                >
                  {/* Dish Photo Background ONLY when cooked */}
                  {isCooked && cookedRecipe && (
                    <div className="pointer-events-none absolute inset-0 overflow-hidden">
                      <DishImage recipe={cookedRecipe} />
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.18) 45%, rgba(0,0,0,0.72) 100%)',
                        }}
                      />
                    </div>
                  )}

                  {/* Overlapping Bold Marker X when cooked */}
                  {isCooked && (
                    <svg
                      viewBox="0 0 100 100"
                      aria-label="Cooked"
                      className="pointer-events-none absolute inset-0 z-[2] h-full w-full p-2 sm:p-3"
                    >
                      <motion.path
                        d="M 18 18 L 82 82"
                        fill="none"
                        stroke="rgba(255,255,255,0.85)"
                        strokeWidth="12"
                        strokeLinecap="round"
                        initial={false}
                        animate={{ pathLength: 1 }}
                      />
                      <motion.path
                        d="M 82 18 L 18 82"
                        fill="none"
                        stroke="rgba(255,255,255,0.85)"
                        strokeWidth="12"
                        strokeLinecap="round"
                        initial={false}
                        animate={{ pathLength: 1 }}
                      />
                      <motion.path
                        d="M 18 18 L 82 82"
                        fill="none"
                        stroke={inStreak ? '#FF385C' : '#16A34A'}
                        strokeWidth="7.5"
                        strokeLinecap="round"
                        initial={false}
                        animate={{ pathLength: 1 }}
                      />
                      <motion.path
                        d="M 82 18 L 18 82"
                        fill="none"
                        stroke={inStreak ? '#FF385C' : '#16A34A'}
                        strokeWidth="7.5"
                        strokeLinecap="round"
                        initial={false}
                        animate={{ pathLength: 1 }}
                      />
                    </svg>
                  )}

                  {/* Top row: Day Number + Multi-dish count */}
                  <div className="relative z-[3] flex items-center justify-between gap-1">
                    <span
                      className="font-mono-num inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-1 text-[11.5px] font-bold sm:text-[12px]"
                      style={{
                        background: isToday
                          ? 'var(--accent)'
                          : isCooked
                            ? 'rgba(0,0,0,0.52)'
                            : 'transparent',
                        color: isToday || isCooked ? '#FFFFFF' : 'var(--ink-2)',
                      }}
                    >
                      {cell.date.getDate()}
                    </span>
                    {entries.length > 1 && (
                      <span
                        className="rounded-full px-1.5 py-px text-[10px] font-bold"
                        style={{ background: 'rgba(0,0,0,0.62)', color: '#FFFFFF' }}
                      >
                        +{entries.length - 1}
                      </span>
                    )}
                  </div>

                  {/* Bottom label: Dish made (or clean planned pill) */}
                  {isCooked && primaryEntry ? (
                    <div className="relative z-[3] mt-auto line-clamp-2 text-[10px] leading-[1.15] font-bold text-white drop-shadow-xs sm:text-[11.5px]">
                      {primaryEntry.title}
                    </div>
                  ) : plannedRecipe ? (
                    <div
                      className="relative z-[1] mt-auto line-clamp-2 rounded-md px-1.5 py-0.5 text-[9.5px] leading-[1.15] font-medium sm:text-[11px]"
                      style={{ background: 'var(--surface-muted)', color: 'var(--ink-3)' }}
                    >
                      {plannedRecipe.title}
                    </div>
                  ) : null}
                </button>
              </div>
            );
          })}
        </div>

        {/* Cursor-following Hover Preview Card (positioned right above cursor) */}
        {hoverPreview && typeof document !== 'undefined' && (() => {
          const CARD_W = 228;
          const MARGIN = 12;
          const vw = window.innerWidth;
          const left = Math.min(Math.max(hoverPreview.x - CARD_W / 2, MARGIN), vw - CARD_W - MARGIN);
          const flipBelow = hoverPreview.y < 245;
          const top = flipBelow ? hoverPreview.y + 18 : hoverPreview.y - 16;

          return createPortal(
            <div
              className="pointer-events-none fixed z-50 hidden w-[228px] overflow-hidden rounded-2xl border shadow-xl sm:block"
              style={{
                left,
                top,
                transform: flipBelow ? 'translateY(0)' : 'translateY(-100%)',
                background: 'var(--surface)',
                borderColor: 'var(--hairline-strong)',
              }}
            >
              <div className="relative h-[120px] w-full overflow-hidden">
                <DishImage recipe={hoverPreview.recipe} />
                <span
                  className="absolute top-2 right-2 rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                  style={{
                    background: hoverPreview.isCooked ? 'var(--herb-solid)' : 'rgba(0,0,0,0.62)',
                    color: '#FFFFFF',
                  }}
                >
                  {hoverPreview.isCooked ? 'Cooked ✓' : 'Planned'}
                </span>
              </div>
              <div className="space-y-1 p-3">
                <div className="line-clamp-2 text-[14px] leading-snug font-bold" style={{ color: 'var(--ink)' }}>
                  {hoverPreview.title}
                </div>
                <div className="flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--ink-2)' }}>
                  <span className="truncate">{hoverPreview.recipe.collections[0] || 'Meal'}</span>
                  <span>·</span>
                  <span className="font-mono-num shrink-0">{hoverPreview.timeMinutes}m</span>
                  <span>·</span>
                  <span className="font-mono-num shrink-0">${hoverPreview.costPerServing.toFixed(2)}</span>
                </div>
                <div className="text-[11px] font-medium" style={{ color: 'var(--ink-3)' }}>
                  Click to open recipe →
                </div>
              </div>
            </div>,
            document.body,
          );
        })()}
      </section>

      {/* Selected Day Detail & Quick Log Panel */}
      <section
        className="space-y-4 rounded-[24px] border p-5"
        style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold tracking-[0.06em] uppercase" style={{ color: 'var(--accent)' }}>
              {selectedDate === todayKey ? 'Today' : 'Selected day'}
            </div>
            <h3 className="m-0 text-[18px] font-bold" style={{ color: 'var(--ink)' }}>
              {selectedDateLabel}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setPickerOpen(o => !o);
              setPickerQuery('');
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-transform active:scale-95"
            style={{
              background: 'var(--ink)',
              borderColor: 'var(--ink)',
              color: 'var(--bg)',
            }}
          >
            {pickerOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {pickerOpen ? 'Close' : 'Log a dish'}
          </button>
        </div>

        {/* Dishes cooked on selected day */}
        {selectedEntries.length > 0 ? (
          <div className="space-y-2.5">
            {selectedEntries.map(entry => {
              const r = bySlug[entry.slug];
              return (
                <div
                  key={entry.slug}
                  className="flex items-center gap-3 rounded-2xl border p-3"
                  style={{ borderColor: 'var(--herb-border)', background: 'var(--herb-soft)' }}
                >
                  {r && (
                    <button
                      type="button"
                      onClick={() => onOpenRecipe(r.slug)}
                      className="relative h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-xl border-0 p-0"
                    >
                      <DishImage recipe={r} />
                    </button>
                  )}
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => r && onOpenRecipe(r.slug)}
                      className="m-0 block cursor-pointer truncate border-0 bg-transparent p-0 text-left text-[15.5px] font-bold hover:underline"
                      style={{ color: 'var(--ink)' }}
                    >
                      {entry.title}
                    </button>
                    <div className="text-[12px] font-semibold" style={{ color: 'var(--herb-deep)' }}>
                      Cooked · Marked with X
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveCooked(selectedDate, entry.slug)}
                    aria-label={`Remove ${entry.title}`}
                    className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent"
                    style={{ color: 'var(--ink-3)' }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed p-4"
            style={{ borderColor: 'var(--hairline-strong)', background: 'var(--surface-muted)' }}
          >
            <div className="text-[13.5px]" style={{ color: 'var(--ink-2)' }}>
              {selectedPlanned
                ? `Planned for this day: ${selectedPlanned.title}`
                : 'No dish logged for this day yet.'}
            </div>
            {selectedPlanned && (
              <button
                type="button"
                onClick={() => onLogCooked(selectedDate, selectedPlanned)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-bold transition-transform active:scale-95"
                style={{
                  background: 'var(--herb-solid)',
                  borderColor: 'var(--herb-solid)',
                  color: 'var(--on-herb)',
                }}
              >
                Mark {selectedPlanned.title} cooked (X)
              </button>
            )}
          </div>
        )}

        {/* Quick Recipe Picker to log any dish on selectedDate */}
        {pickerOpen && (
          <div className="space-y-3 rounded-2xl border p-4" style={{ borderColor: 'var(--hairline-strong)', background: 'var(--surface-muted)' }}>
            <div
              className="flex items-center rounded-full border px-3.5"
              style={{ borderColor: 'var(--hairline-strong)', background: 'var(--surface)' }}
            >
              <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--ink-3)' }} />
              <input
                type="search"
                autoFocus
                value={pickerQuery}
                onChange={e => setPickerQuery(e.target.value)}
                placeholder="Search any dish you made…"
                className="w-full border-0 bg-transparent px-2.5 py-2 text-[14px] outline-none"
                style={{ color: 'var(--ink)' }}
              />
            </div>
            <div className="grid max-h-[260px] grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
              {filteredRecipes.map(r => (
                <button
                  key={r.slug}
                  type="button"
                  onClick={() => {
                    onLogCooked(selectedDate, r);
                    setPickerOpen(false);
                  }}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-left transition-colors hover:opacity-90 active:scale-[0.98]"
                  style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
                >
                  <span className="relative block h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                    <DishImage recipe={r} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold" style={{ color: 'var(--ink)' }}>
                      {r.title}
                    </span>
                    <span className="block truncate text-[11.5px]" style={{ color: 'var(--ink-3)' }}>
                      {r.collections[0] || 'Cookbook'}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </PageFrame>
  );
};
