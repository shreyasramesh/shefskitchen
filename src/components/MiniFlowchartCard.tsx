import React from 'react';
import { motion } from 'motion/react';
import type { Recipe } from '../types/recipe';
import { isRowCoveredByDone } from '../lib/flowchart';
import { FoodIcon } from './Icons';

interface MiniFlowchartCardProps {
  recipe: Recipe;
  doneSet: Set<number>;
  pinned: boolean;
  onOpen: () => void;
  onTogglePin: () => void;
}

const BAR_WIDTHS = [78, 62, 86, 54, 72, 66, 48];

export const MiniFlowchartCard: React.FC<MiniFlowchartCardProps> = ({
  recipe,
  doneSet,
  pinned,
  onOpen,
  onTogglePin,
}) => {
  const ingCount = Math.min(7, Math.max(3, recipe.lines.filter(l => !l.h).length));
  const ncols = Math.max(1, Math.min(5, recipe.cells.reduce((m, c) => Math.max(m, c.col + 1), 0)));
  const ntracks = Math.max(1, Math.min(3, recipe.tracks || 1));
  const pct = recipe.cells.length ? Math.round((doneSet.size / recipe.cells.length) * 100) : 0;
  const col = recipe.collections[0] || 'Cookbook';

  return (
    <motion.div
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.985 }}
      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
      role="button"
      tabIndex={0}
      onClick={e => {
        if ((e.target as HTMLElement).closest('[data-pin-btn]')) return;
        onOpen();
      }}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      className="relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border text-left transition-colors"
      style={{
        background: 'var(--surface)',
        color: 'var(--ink)',
        borderColor: 'var(--hairline)',
      }}
    >
      <button
        data-pin-btn="true"
        onClick={e => {
          e.stopPropagation();
          onTogglePin();
        }}
        title={pinned ? 'Remove from Today' : 'Add to Today'}
        aria-label={pinned ? 'Remove from Today' : 'Add to Today'}
        className="absolute top-2 right-2 z-10 grid h-7 w-7 cursor-pointer place-items-center rounded-lg border transition-transform active:scale-90"
        style={{
          background: pinned ? 'var(--herb-solid)' : 'var(--surface)',
          borderColor: pinned ? 'var(--herb-solid)' : 'var(--hairline)',
          color: pinned ? 'var(--on-herb)' : 'var(--ink-3)',
        }}
      >
        <FoodIcon name={pinned ? 'bookmarkFill' : 'bookmark'} className="h-3.5 w-3.5" />
      </button>

      {/* Miniature live flowchart schematic */}
      <div
        className="flex h-[88px] items-stretch gap-2 overflow-hidden border-b px-4 py-3"
        style={{ background: 'var(--surface-muted)', borderColor: 'var(--hairline)' }}
      >
        <div
          className="flex flex-[0_0_42%] flex-col justify-center gap-1 border-r pr-2"
          style={{ borderColor: 'var(--hairline-strong)' }}
        >
          {Array.from({ length: ingCount }, (_, i) => {
            const done = isRowCoveredByDone(recipe, i, doneSet);
            return (
              <div
                key={i}
                className="h-1 rounded-sm"
                style={{
                  width: `${BAR_WIDTHS[i % BAR_WIDTHS.length]}%`,
                  background: done ? 'var(--herb)' : 'var(--hairline-strong)',
                }}
              />
            );
          })}
        </div>

        <div
          className="grid flex-1 gap-1"
          style={{
            gridTemplateColumns: `repeat(${ncols}, 1fr)`,
            gridTemplateRows: `repeat(${ntracks}, 1fr)`,
          }}
        >
          {recipe.cells.slice(0, 6).map((c, ci) => {
            const cCol = Math.min(ncols, c.col + 1);
            const done = doneSet.has(ci);
            const rowSpan = c.full ? `1 / ${ntracks + 1}` : `${Math.min(ntracks, (c.track || 0) + 1)} / span 1`;
            return (
              <div
                key={ci}
                className="rounded border"
                style={{
                  gridColumn: cCol,
                  gridRow: rowSpan,
                  background: done
                    ? 'var(--herb-fill-b)'
                    : c.merge
                      ? 'var(--accent-soft)'
                      : 'var(--surface)',
                  borderColor: done
                    ? 'var(--herb-border)'
                    : c.merge
                      ? 'var(--accent-border)'
                      : 'var(--hairline-strong)',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Card Metadata */}
      <div className="flex flex-1 flex-col gap-1 p-4">
        <div className="font-display text-[16.5px] font-semibold leading-snug" style={{ color: 'var(--ink)' }}>
          {recipe.title}
        </div>
        <p className="m-0 text-[12.5px] leading-snug" style={{ color: 'var(--ink-3)' }}>
          {recipe.serves || col}
        </p>
        <div className="mt-auto flex items-center justify-between pt-2 text-[12px]" style={{ color: 'var(--ink-2)' }}>
          <span>
            {recipe.tracks >= 2 ? `${recipe.tracks} tracks · ` : ''}
            {recipe.cells.length} steps
          </span>
          {pct > 0 && (
            <span className="font-mono-num text-[11.5px] font-semibold" style={{ color: 'var(--herb)' }}>
              {pct}%
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
};
