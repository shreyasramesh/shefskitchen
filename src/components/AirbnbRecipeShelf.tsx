import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, RefreshCw, ShoppingBasket } from 'lucide-react';
import type { Recipe } from '../types/recipe';
import { DishImage } from './DishImage';
import { enrichRecipe } from '../lib/planner';
import { paths } from '../lib/routes';

interface AirbnbRecipeCardProps {
  recipe: Recipe;
  slotIndex?: number;
  badge?: string;
  subtitle?: string;
  onOpen: () => void;
  onSwap?: (e: React.MouseEvent) => void;
  inCart?: boolean;
  onToggleCart?: () => void;
  compactWidth?: boolean;
}

export const AirbnbRecipeCard: React.FC<AirbnbRecipeCardProps> = ({
  recipe,
  slotIndex = 0,
  badge,
  subtitle,
  onOpen,
  onSwap,
  inCart,
  onToggleCart,
  compactWidth = true,
}) => {
  const enriched = enrichRecipe(recipe);
  void slotIndex;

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
      : undefined);

  return (
    <motion.article
      onClick={e => {
        // Cmd/Ctrl/middle-click opens the recipe's URL in a new tab
        if (e.metaKey || e.ctrlKey) {
          window.open(paths.recipe(recipe.slug), '_blank', 'noopener');
          return;
        }
        onOpen();
      }}
      onAuxClick={e => {
        if (e.button === 1) window.open(paths.recipe(recipe.slug), '_blank', 'noopener');
      }}
      onKeyDown={e => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onOpen();
        }
      }}
      role="link"
      tabIndex={0}
      aria-label={recipe.title}
      data-href={paths.recipe(recipe.slug)}
      whileTap={{ scale: 0.985 }}
      className={`group flex shrink-0 cursor-pointer flex-col rounded-[20px] outline-offset-4 ${
        compactWidth ? 'w-[176px] sm:w-[196px] lg:w-[208px]' : 'w-full'
      }`}
    >
      {/* Square Airbnb Photo Container */}
      <div
        className="relative aspect-square w-full overflow-hidden rounded-[18px]"
        style={{ background: 'var(--surface-muted)' }}
      >
        <div className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.05]">
          <DishImage recipe={recipe} />
        </div>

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

        {/* Top-right Add to cart */}
        {onToggleCart && (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onToggleCart();
            }}
            aria-pressed={!!inCart}
            aria-label={inCart ? `Remove ${recipe.title} from cart` : `Add ${recipe.title} to cart`}
            title={inCart ? 'In your cart — tap to remove' : 'Add to cart'}
            className="absolute top-2.5 right-2.5 grid h-8 w-8 cursor-pointer place-items-center rounded-full border-0 shadow-sm backdrop-blur-md transition-transform active:scale-90"
            style={{ background: inCart ? 'var(--herb-solid)' : 'rgba(255,255,255,0.92)', color: inCart ? '#fff' : '#18181B' }}
          >
            {inCart ? <Check className="h-4 w-4" /> : <ShoppingBasket className="h-4 w-4" />}
          </button>
        )}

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
          <span className="truncate">
            {subtitle ??
              [`${enriched.timeMinutes} min`, enriched.cleanFat !== 'None' ? enriched.cleanFat : null].filter(Boolean).join(' · ')}
          </span>
        </div>
        <div className="text-[12.5px] tabular-nums" style={{ color: 'var(--ink-3)' }}>
          ${enriched.costPerServing.toFixed(2)}/serving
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
  onOpenRecipe: (slug: string) => void;
  onSeeAll?: () => void;
  cartSlugs?: Set<string>;
  onToggleCart?: (slug: string) => void;
}

export const AirbnbRecipeShelf: React.FC<AirbnbRecipeShelfProps> = ({
  title,
  items,
  onOpenRecipe,
  onSeeAll,
  cartSlugs,
  onToggleCart,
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
        style={{
          scrollbarWidth: 'none',
          // Soft edge fade signals there's more to scroll instead of a hard crop
          maskImage: `linear-gradient(to right, ${canLeft ? 'transparent 0, #000 40px' : '#000 0'}, ${
            canRight ? '#000 calc(100% - 56px), transparent 100%' : '#000 100%'
          })`,
          WebkitMaskImage: `linear-gradient(to right, ${canLeft ? 'transparent 0, #000 40px' : '#000 0'}, ${
            canRight ? '#000 calc(100% - 56px), transparent 100%' : '#000 100%'
          })`,
        }}
      >
        {items.map((item, idx) => (
          <div key={item.key} className="snap-start">
            <AirbnbRecipeCard
              recipe={item.recipe}
              slotIndex={idx}
              badge={item.badge}
              subtitle={item.subtitle}
              onOpen={() => onOpenRecipe(item.recipe.slug)}
              inCart={cartSlugs?.has(item.recipe.slug)}
              onToggleCart={onToggleCart ? () => onToggleCart(item.recipe.slug) : undefined}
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
