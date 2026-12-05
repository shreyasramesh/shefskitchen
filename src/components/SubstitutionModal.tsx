import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Check, Clock, Globe, Repeat, RotateCcw, Sparkles, X } from 'lucide-react';
import { getSubstitutions, type SubstitutionOption } from '../lib/substitutions';
import { canonicalName, displayName as displayIngName } from '../lib/ingredients';
import { IngredientStudioIcon } from './IngredientStudioIcon';

export type SubstitutionScope = 'one-time' | 'recipe-always' | 'all-always';

interface SubstitutionModalProps {
  /** Raw ingredient line or canonical name; null when closed */
  ingredient: string | null;
  /** Recipe title when opened from a recipe card (enables One time / Always choice) */
  recipeTitle?: string | null;
  /** Currently selected replacement name for this ingredient, if any */
  selectedReplacement?: string | null;
  /** Scope of the currently selected replacement, if any */
  activeScope?: SubstitutionScope | null;
  /** Check if a canonical key is stocked in the user's Kitchen */
  inKitchen?: (key: string) => boolean;
  onSelect: (replacement: string | null, scope: SubstitutionScope) => void;
  onClose: () => void;
}

export const SubstitutionModal: React.FC<SubstitutionModalProps> = ({
  ingredient,
  recipeTitle,
  selectedReplacement,
  activeScope,
  inKitchen,
  onSelect,
  onClose,
}) => {
  const showScopePicker = Boolean(recipeTitle);
  const [scope, setScope] = useState<SubstitutionScope>(activeScope || 'one-time');

  useEffect(() => {
    if (!ingredient) return;
    setScope(activeScope || (recipeTitle ? 'one-time' : 'all-always'));
  }, [ingredient, activeScope, recipeTitle]);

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
  const effectiveScope: SubstitutionScope = showScopePicker ? scope : 'all-always';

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

        {/* Scope Picker (One time vs Always for this recipe vs Always for all recipes) */}
        {showScopePicker && (
          <div
            className="border-b px-4 py-3 sm:px-5"
            style={{ borderColor: 'var(--hairline)', background: 'var(--surface-muted)' }}
          >
            <div
              role="radiogroup"
              aria-label="Substitution scope"
              className="grid grid-cols-3 gap-1 rounded-2xl border p-1"
              style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
            >
              {(
                [
                  { id: 'one-time' as const, label: 'One time', sub: 'This cook', Icon: Clock },
                  { id: 'recipe-always' as const, label: 'This recipe', sub: 'Always', Icon: Repeat },
                  { id: 'all-always' as const, label: 'All recipes', sub: 'Always', Icon: Globe },
                ] as const
              ).map(({ id, label, sub, Icon }) => {
                const active = scope === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setScope(id)}
                    className="flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border-0 px-2 py-2 text-center transition-colors"
                    style={{
                      background: active ? 'var(--ink)' : 'transparent',
                      color: active ? 'var(--bg)' : 'var(--ink-2)',
                    }}
                  >
                    <span className="flex items-center gap-1 text-[12px] leading-tight font-bold">
                      <Icon className="h-3 w-3 shrink-0" />
                      <span>{label}</span>
                    </span>
                    <span
                      className="text-[10.5px] leading-tight"
                      style={{ color: active ? 'rgba(255,255,255,0.72)' : 'var(--ink-3)' }}
                    >
                      {sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* DoorDash-style 3 Replacement Cards */}
        <div className="space-y-2.5 p-4 sm:p-5">
          {options.map((opt, idx) => {
            const isSelected = selectedReplacement === opt.name;
            const sameScope = !showScopePicker || activeScope === effectiveScope;
            const optKey = canonicalName(opt.name) || opt.name.toLowerCase();
            const hasInKitchen = inKitchen ? inKitchen(optKey) : false;

            return (
              <button
                key={opt.name}
                type="button"
                onClick={() => {
                  onSelect(isSelected && sameScope ? null : opt.name, effectiveScope);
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
                onSelect(null, effectiveScope);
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
              {showScopePicker
                ? effectiveScope === 'one-time'
                  ? 'Just for this cook — clears when you finish or reset'
                  : effectiveScope === 'recipe-always'
                    ? 'Saved permanently for this recipe only'
                    : 'Saved permanently across all recipes & groceries'
                : 'Pick a replacement to apply across all recipes & groceries'}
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
