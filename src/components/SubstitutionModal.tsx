import React, { useEffect } from 'react';
import { ArrowLeftRight, Check, RotateCcw, Sparkles, X } from 'lucide-react';
import { getSubstitutions, type SubstitutionOption } from '../lib/substitutions';
import { canonicalName, displayName as displayIngName } from '../lib/ingredients';
import { IngredientStudioIcon } from './IngredientStudioIcon';

interface SubstitutionModalProps {
  /** Raw ingredient line or canonical name; null when closed */
  ingredient: string | null;
  /** Currently selected replacement name for this ingredient, if any */
  selectedReplacement?: string | null;
  /** Check if a canonical key is stocked in the user's Kitchen */
  inKitchen?: (key: string) => boolean;
  onSelect: (replacement: string | null) => void;
  onClose: () => void;
}

export const SubstitutionModal: React.FC<SubstitutionModalProps> = ({
  ingredient,
  selectedReplacement,
  inKitchen,
  onSelect,
  onClose,
}) => {
  useEffect(() => {
    if (!ingredient) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ingredient, onClose]);

  if (!ingredient) return null;

  const canon = canonicalName(ingredient);
  const displayName = canon ? displayIngName(canon) : ingredient.trim();
  const options: SubstitutionOption[] = getSubstitutions(ingredient);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Substitutions for ${displayName}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[480px] overflow-hidden rounded-t-[24px] border shadow-2xl sm:rounded-[24px]"
        style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-start justify-between gap-3 border-b px-5 pt-5 pb-4"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border"
              style={{ background: 'var(--surface-muted)', borderColor: 'var(--hairline)' }}
            >
              <IngredientStudioIcon ingredient={displayName} size={28} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.06em] uppercase" style={{ color: 'var(--accent)' }}>
                <ArrowLeftRight className="h-3 w-3" />
                Replacement options
              </div>
              <h2 className="m-0 truncate text-[17px] font-bold" style={{ color: 'var(--ink)' }}>
                If out of {displayName}
              </h2>
              {ingredient.trim().toLowerCase() !== displayName.toLowerCase() && (
                <p className="m-0 truncate text-[12px]" style={{ color: 'var(--ink-3)' }}>
                  {ingredient}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close substitutions"
            className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full border bg-transparent"
            style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* DoorDash-style 3 Replacement Cards */}
        <div className="space-y-2.5 p-4 sm:p-5">
          {options.map((opt, idx) => {
            const isSelected = selectedReplacement === opt.name;
            const optKey = canonicalName(opt.name) || opt.name.toLowerCase();
            const hasInKitchen = inKitchen ? inKitchen(optKey) : false;

            return (
              <button
                key={opt.name}
                type="button"
                onClick={() => {
                  onSelect(isSelected ? null : opt.name);
                  onClose();
                }}
                aria-pressed={isSelected}
                className="flex w-full cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-left transition-all active:scale-[0.99]"
                style={{
                  background: isSelected ? 'var(--herb-soft)' : 'var(--surface-raised)',
                  borderColor: isSelected ? 'var(--herb-solid)' : 'var(--hairline-strong)',
                  boxShadow: isSelected ? '0 0 0 1px var(--herb-solid)' : 'none',
                }}
              >
                {/* Radio indicator */}
                <span
                  className="mt-2.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors"
                  style={{
                    borderColor: isSelected ? 'var(--herb-solid)' : 'var(--hairline-strong)',
                    background: isSelected ? 'var(--herb-solid)' : 'transparent',
                    color: 'var(--on-herb)',
                  }}
                >
                  {isSelected && <Check className="h-3 w-3" />}
                </span>

                {/* 3D Replacement Icon Tile */}
                <div
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border"
                  style={{
                    background: isSelected ? 'var(--surface)' : 'var(--surface-muted)',
                    borderColor: isSelected ? 'var(--herb-border)' : 'var(--hairline)',
                  }}
                >
                  <IngredientStudioIcon ingredient={opt.name} size={30} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[14.5px] font-bold" style={{ color: 'var(--ink)' }}>
                      {opt.name}
                    </span>
                    {idx === 0 && (
                      <span
                        className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                        style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        {opt.tag || 'Best match'}
                      </span>
                    )}
                    {idx > 0 && opt.tag && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                        style={{ background: 'var(--surface-muted)', color: 'var(--ink-2)' }}
                      >
                        {opt.tag}
                      </span>
                    )}
                    {hasInKitchen && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                        style={{ background: 'var(--herb-soft)', color: 'var(--herb-deep)' }}
                      >
                        In Kitchen
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[12px] font-semibold" style={{ color: 'var(--ink-2)' }}>
                    Ratio: {opt.ratio}
                  </div>
                  <p className="mt-0.5 mb-0 text-[12.5px] leading-snug" style={{ color: 'var(--ink-3)' }}>
                    {opt.note}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between gap-2 border-t px-5 py-3"
          style={{ borderColor: 'var(--hairline)', background: 'var(--surface-muted)' }}
        >
          {selectedReplacement ? (
            <button
              type="button"
              onClick={() => {
                onSelect(null);
                onClose();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border-0 bg-transparent p-0 text-[13px] font-semibold"
              style={{ color: 'var(--ink-2)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Use original ({displayName})
            </button>
          ) : (
            <span className="text-[12px]" style={{ color: 'var(--ink-3)' }}>
              Pick a replacement to apply it across your recipe &amp; groceries
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ml-auto cursor-pointer rounded-full border px-4 py-1.5 text-[13px] font-semibold"
            style={{ background: 'var(--surface)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
