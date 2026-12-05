import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, Share2, X } from 'lucide-react';
import type { Recipe } from '../types/recipe';
import {
  canShareCardImage,
  downloadCardImage,
  loadRecipeCardImage,
  shareCardImage,
  type LoadedCardImage,
} from '../lib/recipeCardImage';

interface OriginalCardModalProps {
  recipe: Recipe;
  open: boolean;
  onClose: () => void;
}

export const OriginalCardModal: React.FC<OriginalCardModalProps> = ({ recipe, open, onClose }) => {
  const [card, setCard] = useState<LoadedCardImage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let loaded: LoadedCardImage | null = null;
    setLoading(true);
    setError(null);

    loadRecipeCardImage(recipe)
      .then(result => {
        if (cancelled) {
          result.cleanup();
          return;
        }
        loaded = result;
        setCard(result);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Could not load recipe card image.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      if (loaded) loaded.cleanup();
      setCard(null);
    };
  }, [open, recipe]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const showShare = canShareCardImage(card);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${recipe.title} recipe card image`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-[920px] flex-col overflow-hidden rounded-[20px] border shadow-2xl"
        style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <div className="min-w-0">
            <h2 className="m-0 truncate text-[16px] font-bold sm:text-[18px]" style={{ color: 'var(--ink)' }}>
              {recipe.title}
            </h2>
            <p className="m-0 text-[12px]" style={{ color: 'var(--ink-2)' }}>
              {card?.source === 'original' ? 'Original recipe card' : 'Printable recipe card'} · PNG image
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close card viewer"
            className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full border bg-transparent"
            style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Image viewport */}
        <div
          className="flex-1 overflow-auto p-3 sm:p-5"
          style={{ background: 'var(--surface-muted)' }}
        >
          {loading && (
            <div className="grid min-h-[260px] place-items-center text-[13.5px]" style={{ color: 'var(--ink-2)' }}>
              Preparing card image…
            </div>
          )}
          {error && (
            <div className="grid min-h-[260px] place-items-center text-[13.5px]" style={{ color: 'var(--accent)' }}>
              {error}
            </div>
          )}
          {card && !loading && (
            <div className="mx-auto flex justify-center">
              <img
                src={card.previewUrl}
                alt={`${recipe.title} recipe card`}
                className="h-auto max-w-full rounded-xl border bg-white shadow-sm"
                style={{ borderColor: 'var(--hairline)' }}
              />
            </div>
          )}
        </div>

        {/* Actions footer */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 sm:px-5"
          style={{ borderColor: 'var(--hairline)', background: 'var(--surface)' }}
        >
          <span className="hidden text-[12px] sm:inline" style={{ color: 'var(--ink-3)' }}>
            Tip: On phones you can also long-press the image to save to Photos.
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {card && (
              <>
                <a
                  href={card.previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold no-underline transition-transform active:scale-[0.97]"
                  style={{
                    background: 'var(--surface-raised)',
                    borderColor: 'var(--hairline-strong)',
                    color: 'var(--ink)',
                  }}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open
                </a>
                {showShare && (
                  <button
                    type="button"
                    onClick={() => void shareCardImage(card, recipe)}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-transform active:scale-[0.97]"
                    style={{
                      background: 'var(--surface-raised)',
                      borderColor: 'var(--hairline-strong)',
                      color: 'var(--ink)',
                    }}
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => downloadCardImage(card, recipe.slug)}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border px-4 text-[13px] font-semibold transition-transform active:scale-[0.97]"
                  style={{
                    background: 'var(--ink)',
                    borderColor: 'var(--ink)',
                    color: 'var(--bg)',
                  }}
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PNG
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
