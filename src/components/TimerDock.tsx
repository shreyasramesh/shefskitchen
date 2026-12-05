import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ActiveTimer } from '../types/recipe';
import { fmtClock } from '../lib/scaling';
import { classifyAction, FoodIcon } from './Icons';

interface TimerDockProps {
  timers: ActiveTimer[];
  onToggle: (slug: string, cellIndex: number) => void;
  onAddMinute: (slug: string, cellIndex: number) => void;
  onDone: (slug: string, cellIndex: number, e: React.MouseEvent) => void;
  onDismiss: (slug: string, cellIndex: number) => void;
}

const CIRC = 2 * Math.PI * 23;

export const TimerDock: React.FC<TimerDockProps> = ({
  timers,
  onToggle,
  onAddMinute,
  onDone,
  onDismiss,
}) => {
  return (
    <aside
      aria-label="Active kitchen timers"
      className="pointer-events-none fixed right-4 left-4 bottom-20 z-50 flex flex-col gap-3 lg:right-6 lg:left-auto lg:bottom-6 lg:w-[340px]"
    >
      <AnimatePresence mode="popLayout">
        {timers.map(tm => {
          const key = `${tm.slug}:${tm.cellIndex}`;
          const frac = tm.totalSec > 0 ? Math.max(0, tm.remainingSec / tm.totalSec) : 0;
          return (
            <motion.div
              key={key}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.94 }}
              transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
              className="pointer-events-auto flex items-center gap-3 rounded-2xl px-4 py-3"
              style={{
                background: 'var(--surface-raised)',
                color: 'var(--ink)',
                boxShadow: tm.finished
                  ? '0 0 0 3px var(--accent-soft), var(--shadow-card)'
                  : 'inset 0 1px 0 var(--specular), var(--shadow-card)',
              }}
            >
              <div className="relative h-14 w-14 shrink-0">
                <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56">
                  <circle cx="28" cy="28" r="23" fill="none" stroke="var(--bg-subtle)" strokeWidth="4" />
                  <circle
                    cx="28"
                    cy="28"
                    r="23"
                    fill="none"
                    stroke={tm.finished ? 'var(--herb)' : 'var(--accent)'}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={CIRC}
                    strokeDashoffset={CIRC * (1 - frac)}
                    style={{ transition: 'stroke-dashoffset 0.85s linear' }}
                  />
                </svg>
                <div className="font-mono-num absolute inset-0 flex items-center justify-center text-[13px] font-bold">
                  {tm.finished ? 'DONE' : fmtClock(tm.remainingSec)}
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="mb-0.5 flex items-center gap-1.5">
                  <FoodIcon name={classifyAction(tm.stepLabel)} className="h-4 w-4 shrink-0" />
                  <div className="font-display truncate text-[15px] font-semibold">{tm.stepLabel}</div>
                </div>
                <div className="mb-2 truncate text-[11.5px]" style={{ color: 'var(--ink-3)' }}>
                  {tm.recipeTitle}
                </div>
                <div className="flex items-center gap-1.5">
                  {!tm.finished && (
                    <button
                      onClick={() => onToggle(tm.slug, tm.cellIndex)}
                      className="cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-bold transition-transform active:scale-95"
                      style={{ background: 'var(--surface)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
                    >
                      {tm.running ? 'Pause' : 'Resume'}
                    </button>
                  )}
                  <button
                    onClick={() => onAddMinute(tm.slug, tm.cellIndex)}
                    className="cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-bold transition-transform active:scale-95"
                    style={{ background: 'var(--surface)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
                  >
                    +1m
                  </button>
                  <button
                    onClick={e => onDone(tm.slug, tm.cellIndex, e)}
                    className="cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-transform active:scale-95"
                    style={{ background: 'var(--herb-solid)', borderColor: 'var(--herb-solid)', color: 'var(--on-herb)' }}
                  >
                    Done ✓
                  </button>
                  <button
                    onClick={() => onDismiss(tm.slug, tm.cellIndex)}
                    aria-label="Dismiss timer"
                    className="ml-auto cursor-pointer border-0 bg-transparent px-1.5 py-1 text-[14px]"
                    style={{ color: 'var(--ink-3)' }}
                  >
                    ×
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </aside>
  );
};
