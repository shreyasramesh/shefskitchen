import type { CookedLog } from '../types/recipe';

/** Local YYYY-MM-DD key for a Date */
export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Parse YYYY-MM-DD into a local Date at noon (DST-safe) */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

/** Local YYYY-MM-DD for a dayIndex (0=Mon .. 6=Sun) in a given weekOffset */
export function dateKeyForWeekDay(weekOffset: number, dayIndex: number, now = new Date()): string {
  const dow = (now.getDay() + 6) % 7; // Mon=0..Sun=6
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow + weekOffset * 7 + dayIndex, 12, 0, 0);
  return toDateKey(d);
}

export interface StreakBadge {
  id: string;
  label: string;
  target: number;
  kind: 'streak' | 'dishes';
  emoji: string;
  description: string;
  unlocked: boolean;
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  totalDays: number;
  totalDishes: number;
  thisMonthDays: number;
  cookedToday: boolean;
  /** Date keys belonging to the active current streak */
  currentStreakDates: Set<string>;
  badges: StreakBadge[];
  nextMilestone: { label: string; target: number; remaining: number } | null;
}

const STREAK_MILESTONES = [
  { id: 'spark-3', label: '3-Day Spark', target: 3, emoji: '🔥', description: 'Cook 3 days in a row' },
  { id: 'chef-7', label: '7-Day Home Chef', target: 7, emoji: '🍳', description: 'Keep a full week chain alive' },
  { id: 'regular-14', label: '14-Day Regular', target: 14, emoji: '🏆', description: 'Two straight weeks of home cooking' },
  { id: 'legend-30', label: '30-Day Stove Master', target: 30, emoji: '⭐', description: 'A full month of unbroken cooking' },
];

export function computeStreakStats(log: CookedLog, now = new Date()): StreakStats {
  const activeDates = Object.keys(log)
    .filter(k => Array.isArray(log[k]) && log[k].length > 0)
    .sort();
  const dateSet = new Set(activeDates);

  const todayKey = toDateKey(now);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12, 0, 0);
  const yesterdayKey = toDateKey(yesterday);
  const cookedToday = dateSet.has(todayKey);

  // Current streak: count backwards from today (or yesterday if haven't cooked yet today)
  const currentStreakDates = new Set<string>();
  let currentStreak = 0;
  let cursor = cookedToday ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0) : dateSet.has(yesterdayKey) ? yesterday : null;
  while (cursor) {
    const k = toDateKey(cursor);
    if (!dateSet.has(k)) break;
    currentStreakDates.add(k);
    currentStreak += 1;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1, 12, 0, 0);
  }

  // Longest streak ever
  let longestStreak = 0;
  let run = 0;
  let prevTime: number | null = null;
  for (const k of activeDates) {
    const d = parseDateKey(k);
    const t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    if (prevTime !== null && Math.round((t - prevTime) / 86400000) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevTime = t;
  }

  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-`;
  const thisMonthDays = activeDates.filter(k => k.startsWith(monthPrefix)).length;
  const totalDishes = activeDates.reduce((sum, k) => sum + log[k].length, 0);

  const badges: StreakBadge[] = [
    ...STREAK_MILESTONES.map(m => ({
      ...m,
      kind: 'streak' as const,
      unlocked: longestStreak >= m.target,
    })),
    {
      id: 'dishes-10',
      label: '10 Dishes Made',
      target: 10,
      kind: 'dishes',
      emoji: '👨‍🍳',
      description: 'Log 10 home-cooked dishes',
      unlocked: totalDishes >= 10,
    },
  ];

  const next = STREAK_MILESTONES.find(m => currentStreak < m.target);
  const nextMilestone = next
    ? { label: next.label, target: next.target, remaining: next.target - currentStreak }
    : null;

  return {
    currentStreak,
    longestStreak,
    totalDays: activeDates.length,
    totalDishes,
    thisMonthDays,
    cookedToday,
    currentStreakDates,
    badges,
    nextMilestone,
  };
}
