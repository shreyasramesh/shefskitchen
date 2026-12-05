import React, { forwardRef } from 'react';
import { ExternalLink } from 'lucide-react';
import type { Recipe } from '../types/recipe';
import { fmtTimestamp, youTubeEmbedUrl } from '../lib/videoImport';

/**
 * "From the video" panel for recipes imported from YouTube: the embedded video (which jumps to
 * whatever step/moment the user taps), key moments and the transcript.
 */
export const RecipeVideoPanel = forwardRef<
  HTMLDivElement,
  { recipe: Recipe; start: { t: number; n: number } | null; onSeek: (seconds: number) => void }
>(({ recipe, start, onSeek }, ref) => {
  const src = recipe.source;
  if (!src) return null;
  return (
    <section ref={ref} className="scroll-mt-6 space-y-4" aria-label="Source video">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="m-0 text-[24px] font-extrabold tracking-[-0.025em]" style={{ color: 'var(--ink)' }}>
          From the video
        </h2>
        <a
          href={src.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[13px] font-semibold no-underline"
          style={{ color: 'var(--ink-2)' }}
        >
          {src.channel} on YouTube <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className={`grid gap-5 ${src.isShort ? 'sm:grid-cols-[minmax(0,280px)_minmax(0,1fr)]' : ''}`}>
        <div className={`overflow-hidden rounded-2xl bg-black ${src.isShort ? 'mx-auto aspect-[9/16] w-full max-w-[300px]' : 'aspect-video w-full'}`}>
          <iframe
            key={start?.n ?? 0}
            src={youTubeEmbedUrl(src.videoId, start?.t ?? 0, !!start)}
            title={src.title}
            loading="lazy"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>

        <div className="min-w-0 space-y-4">
          {recipe.summary && (
            <p className="m-0 text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
              {recipe.summary}
            </p>
          )}
          {recipe.keyMoments && recipe.keyMoments.length > 0 && (
            <div>
              <div className="mb-2 text-[12px] font-bold tracking-[0.08em] uppercase" style={{ color: 'var(--ink-3)' }}>
                Key moments
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recipe.keyMoments.map(k => (
                  <button
                    key={`${k.seconds}-${k.caption}`}
                    type="button"
                    onClick={() => onSeek(k.seconds)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px]"
                    style={{ borderColor: 'var(--hairline-strong)', background: 'var(--surface-raised)', color: 'var(--ink-2)' }}
                  >
                    <span className="font-semibold tabular-nums" style={{ color: 'var(--ink)' }}>
                      {fmtTimestamp(k.seconds)}
                    </span>
                    {k.caption}
                  </button>
                ))}
              </div>
            </div>
          )}
          {recipe.tips && recipe.tips.length > 0 && (
            <div className="rounded-xl p-4 text-[14px]" style={{ background: 'var(--surface-muted)', color: 'var(--ink-2)' }}>
              <div className="mb-1 font-semibold" style={{ color: 'var(--ink)' }}>
                Tips
              </div>
              <ul className="m-0 space-y-1 pl-4">
                {recipe.tips.map(t => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          )}
          {recipe.transcript && recipe.transcript.length > 0 && (
            <details className="rounded-xl border" style={{ borderColor: 'var(--hairline)' }}>
              <summary className="cursor-pointer px-4 py-3 text-[14px] font-semibold">Transcript</summary>
              <div className="max-h-[280px] space-y-1.5 overflow-y-auto px-4 pb-4 text-[14px] leading-relaxed">
                {recipe.transcript.map(t => (
                  <button
                    key={`${t.seconds}-${t.text.slice(0, 12)}`}
                    type="button"
                    onClick={() => onSeek(t.seconds)}
                    className="flex w-full cursor-pointer gap-3 border-0 bg-transparent p-0 text-left"
                    style={{ color: 'var(--ink-2)' }}
                  >
                    <span className="w-11 shrink-0 font-semibold tabular-nums" style={{ color: 'var(--ink-3)' }}>
                      {fmtTimestamp(t.seconds)}
                    </span>
                    <span>{t.text}</span>
                  </button>
                ))}
              </div>
            </details>
          )}
        </div>
      </div>
    </section>
  );
});
RecipeVideoPanel.displayName = 'RecipeVideoPanel';
