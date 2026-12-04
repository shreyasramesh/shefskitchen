import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, Heart, RefreshCw, Star } from 'lucide-react';
import type { Recipe } from '../types/recipe';
import { getDishPhoto } from '../lib/dishPhotos';
import { enrichRecipe } from '../lib/planner';

interface AirbnbRecipeCardProps {
  recipe: Recipe;
  slotIndex?: number;
  badge?: string;
  subtitle?: string;
  saved: boolean;
  rating?: 'up' | 'down';
  onOpen: () => void;
  onToggleSave: (e: React.MouseEvent) => void;
  onSwap?: (e: React.MouseEvent) => void;
  compactWidth?: boolean;
}

export const AirbnbRecipeCard: React.FC<AirbnbRecipeCardProps> = ({
  recipe,
  slotIndex = 0,
  badge,
  subtitle,
  saved,
  rating,
  onOpen,
  onToggleSave,
  onSwap,
  compactWidth = true,
}) => {
  const enriched = enrichRecipe(recipe);
  const photo = getDishPhoto(recipe, slotIndex);

  const autoBadge =
    badge ??
    (enriched.isWorkMeal
      ? 'Work Meal'
      : enriched.timeMinutes <= 25
      ? 'Under 25m'
      : (recipe.collections || []).includes('Cocktails & Drinks')
      ? 'Craft Drink'
      : (recipe.collections || []).includes('Desserts')
      ? 'Sweet'
      : rating === 'up'
      ? 'Guest favorite'
      : undefined);

  const starScore = rating === 'up' ? '5.0' : rating === 'down' ? '4.2' : '4.9';

  return (
    <motion.article
      onClick={onOpen}
      whileTap={{ scale: 0.985 }}
      className={`group flex shrink-0 cursor-pointer flex-col ${
        compactWidth ? 'w-[176px] sm:w-[196px] lg:w-[208px]' : 'w-full'
      }`}
    >
      {/* Square Airbnb Photo Container */}
      <div
        className="relative aspect-square w-full overflow-hidden rounded-[18px]"
        style={{ background: 'var(--surface-muted)' }}
      >
        <img
          src={photo}
          alt={recipe.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.05]"
        />

        {/* Subtle top gradient for crisp badge/heart legibility */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-16"
          style={{
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.22), rgba(0,0,0,0))',
          }}
        />

        {/* Top-left Airbnb frosted pill badge */}
        {autoBadge && (
          <span
            className="absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-[-0.01em] shadow-sm backdrop-blur-md"
            style={{
              background: 'rgba(255, 255, 255, 0.92)',
              color: '#18181B',
            }}
          >
            {autoBadge}
          </span>
        )}

        {/* Top-right Airbnb Heart Save Button */}
        <motion.button
          type="button"
          onClick={onToggleSave}
          whileHover={{ scale: 1.12 }}
          whileTap={{ scale: 0.84 }}
          aria-label={saved ? 'Remove from saved' : 'Save recipe'}
          className="absolute top-2.5 right-2.5 grid h-8 w-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0"
        >
          <Heart
            className="h-[21px] w-[21px] drop-shadow-sm transition-colors"
            style={{
              fill: saved ? '#FF385C' : 'rgba(0, 0, 0, 0.45)',
              color: '#FFFFFF',
              strokeWidth: 2,
            }}
          />
        </motion.button>

        {/* Optional bottom-right Swap pill for Weekly Plan cards */}
        {onSwap && (
          <button
            type="button"
            onClick={onSwap}
            title="Swap meal"
            className="absolute right-2.5 bottom-2.5 inline-flex cursor-pointer items-center gap-1 rounded-full border-0 px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur-md transition-transform hover:scale-105 active:scale-95"
            style={{
              background: 'rgba(24, 24, 27, 0.78)',
              color: '#FFFFFF',
            }}
          >
            <RefreshCw className="h-3 w-3" />
            Swap
          </button>
        )}
      </div>

      {/* Crisp 3-line Airbnb Editorial Metadata below photo */}
      <div className="mt-2.5 space-y-0.5 px-0.5">
        <h3
          className="m-0 line-clamp-2 text-[14px] leading-[1.28] font-semibold tracking-[-0.012em]"
          style={{ color: 'var(--ink)' }}
        >
          {recipe.title}
        </h3>
        <div
          className="flex items-center gap-1 text-[12.5px] leading-[1.3]"
          style={{ color: 'var(--ink-2)' }}
        >
          <Star className="h-3 w-3 shrink-0 fill-current" style={{ color: 'var(--ink)' }} />
          <span className="font-mono-num font-medium" style={{ color: 'var(--ink)' }}>
            {starScore}
          </span>
          <span>·</span>
          <span className="truncate">{subtitle ?? `${enriched.timeMinutes} min · ${enriched.cleanFat}`}</span>
        </div>
        <div
          className="font-mono-num text-[12.5px] font-medium"
          style={{ color: 'var(--ink-3)' }}
        >
          From ${enriched.costPerServing.toFixed(2)} / serv
        </div>
      </div>
    </motion.article>
  );
};

interface AirbnbRecipeShelfProps {
  title: string;
  items: Array<{
    key: string;
    recipe: Recipe;
    badge?: string;
    subtitle?: string;
    onSwap?: () => void;
  }>;
  savedSlugs: Set<string>;
  ratings: Record<string, 'up' | 'down'>;
  onOpenRecipe: (slug: string) => void;
  onToggleSave: (slug: string) => void;
  onSeeAll?: () => void;
}

export const AirbnbRecipeShelf: React.FC<AirbnbRecipeShelfProps> = ({
  title,
  items,
  savedSlugs,
  ratings,
  onOpenRecipe,
  onToggleSave,
  onSeeAll,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  const syncButtons = () => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    syncButtons();
    window.addEventListener('resize', syncButtons);
    return () => window.removeEventListener('resize', syncButtons);
  }, [items.length]);

  const scrollByCards = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(420, el.clientWidth * 0.72), behavior: 'smooth' });
  };

  if (items.length === 0) return null;

  return (
    <section className="space-y-3.5">
      {/* Airbnb Shelf Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onSeeAll}
          disabled={!onSeeAll}
          className={`group flex items-center gap-2 border-0 bg-transparent p-0 text-left ${
            onSeeAll ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          <h2
            className="font-display m-0 text-[20px] leading-tight font-semibold tracking-[-0.02em] sm:text-[22px]"
            style={{ color: 'var(--ink)' }}
          >
            {title}
          </h2>
          {onSeeAll && (
            <span
              className="grid h-7 w-7 place-items-center rounded-full transition-transform group-hover:translate-x-0.5"
              style={{ background: 'var(--surface-muted)', color: 'var(--ink)' }}
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          )}
        </button>

        {/* Circular < > Carousel Controls */}
        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => scrollByCards(-1)}
            disabled={!canLeft}
            aria-label={`Scroll ${title} left`}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border transition-all disabled:cursor-default disabled:opacity-35"
            style={{
              background: 'var(--surface-raised)',
              borderColor: 'var(--hairline-strong)',
              color: 'var(--ink)',
            }}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCards(1)}
            disabled={!canRight}
            aria-label={`Scroll ${title} right`}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border transition-all disabled:cursor-default disabled:opacity-35"
            style={{
              background: 'var(--surface-raised)',
              borderColor: 'var(--hairline-strong)',
              color: 'var(--ink)',
            }}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Card Row */}
      <div
        ref={scrollerRef}
        onScroll={syncButtons}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
        style={{ scrollbarWidth: 'none' }}
      >
        {items.map((item, idx) => (
          <div key={item.key} className="snap-start">
            <AirbnbRecipeCard
              recipe={item.recipe}
              slotIndex={idx}
              badge={item.badge}
              subtitle={item.subtitle}
              saved={savedSlugs.has(item.recipe.slug)}
              rating={ratings[item.recipe.slug]}
              onOpen={() => onOpenRecipe(item.recipe.slug)}
              onToggleSave={e => {
                e.stopPropagation();
                onToggleSave(item.recipe.slug);
              }}
              onSwap={
                item.onSwap
                  ? e => {
                      e.stopPropagation();
                      item.onSwap!();
                    }
                  : undefined
              }
            />
          </div>
        ))}
      </div>
    </section>
  );
};
