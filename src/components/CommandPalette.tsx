import React, { useEffect } from 'react';
import { Command } from 'cmdk';
import { AnimatePresence, motion } from 'motion/react';
import { Search } from 'lucide-react';
import type { Recipe } from '../types/recipe';
import { COLLECTION_ICON, FoodIcon } from './Icons';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  recipes: Recipe[];
  onSelect: (slug: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  recipes,
  onSelect,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={e => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
          style={{ background: 'var(--backdrop)' }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -6 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Search recipes"
            className="w-full max-w-[560px] overflow-hidden rounded-2xl"
            style={{
              background: 'var(--surface-raised)',
              color: 'var(--ink)',
              boxShadow: 'inset 0 1px 0 var(--specular), var(--shadow-card)',
            }}
          >
            <Command label="Search recipes">
              <div
                className="flex items-center gap-3 border-b px-5 py-4"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <Search className="h-[18px] w-[18px] shrink-0" style={{ color: 'var(--ink-3)' }} />
                <Command.Input
                  autoFocus
                  placeholder="Search dishes, desserts, cocktails…"
                  className="w-full border-0 bg-transparent text-[16px] outline-none focus-visible:outline-none"
                  style={{ color: 'var(--ink)' }}
                />
                <button
                  onClick={onClose}
                  className="cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-bold"
                  style={{ background: 'var(--surface)', borderColor: 'var(--hairline-strong)', color: 'var(--ink-3)' }}
                >
                  Esc
                </button>
              </div>

              <Command.List className="max-h-[min(420px,60vh)] scroll-py-2 overflow-y-auto p-2">
                <Command.Empty className="p-6 text-center text-[13.5px]" style={{ color: 'var(--ink-3)' }}>
                  No matching recipes.
                </Command.Empty>

                {recipes.map(r => {
                  const col = r.collections[0] || 'Cookbook';
                  return (
                    <Command.Item
                      key={r.slug}
                      value={`${r.title} ${r.collections.join(' ')}`}
                      onSelect={() => {
                        onSelect(r.slug);
                        onClose();
                      }}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[14px] aria-selected:bg-[var(--bg-subtle)]"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <FoodIcon name={COLLECTION_ICON[col] || 'bowl'} className="h-5 w-5 shrink-0" />
                        <span className="truncate font-semibold">{r.title}</span>
                      </span>
                      <span className="shrink-0 text-[12px]" style={{ color: 'var(--ink-3)' }}>
                        {col}
                      </span>
                    </Command.Item>
                  );
                })}
              </Command.List>
              <div
                className="flex items-center justify-between gap-3 border-t px-4 py-2.5 text-[12px]"
                style={{ borderColor: 'var(--hairline)', color: 'var(--ink-3)' }}
              >
                <span>{recipes.length} recipes</span>
                <span className="flex items-center gap-3">
                  <span><kbd className="font-sans">↑↓</kbd> to move</span>
                  <span><kbd className="font-sans">↵</kbd> to open</span>
                </span>
              </div>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
