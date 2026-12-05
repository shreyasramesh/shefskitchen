import React, { useState } from 'react';
import type { Recipe } from '../types/recipe';
import { getDishImage } from '../lib/dishPhotos';

const THUMB_ASPECT = 16 / 9;

/**
 * Renders a recipe's photo filling its (square-ish) parent. Video thumbnails are 16:9 with title text
 * baked in, so we apply a per-photo crop (centre + zoom) to show just the dish.
 * The parent must be `position: relative; overflow: hidden` with a fixed size.
 */
export const DishImage: React.FC<{ recipe: Recipe; className?: string; alt?: string; eager?: boolean }> = ({
  recipe,
  className = '',
  alt,
  eager,
}) => {
  const info = getDishImage(recipe);
  const [failed, setFailed] = useState(false);
  const src = failed && info.fallback ? info.fallback : info.src;
  const crop = failed ? undefined : info.crop;

  let style: React.CSSProperties | undefined;
  if (crop) {
    // Assume a square box: the 16:9 image is scaled to the box height, so it overflows horizontally.
    const cx = crop.x / 100;
    const cy = crop.y / 100;
    const z = Math.max(1, crop.z);
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const posX = clamp((cx * THUMB_ASPECT - 0.5) / (THUMB_ASPECT - 1)); // object-position fraction
    // Where the desired centre lands inside the box after object-position
    const offset = posX * (THUMB_ASPECT - 1);
    const bx = clamp(cx * THUMB_ASPECT - offset);
    const originX = z > 1 ? clamp((bx * z - 0.5) / (z - 1)) : 0.5;
    const originY = z > 1 ? clamp((cy * z - 0.5) / (z - 1)) : 0.5;
    style = {
      objectPosition: `${posX * 100}% 50%`,
      transform: `scale(${z})`,
      transformOrigin: `${originX * 100}% ${originY * 100}%`,
    };
  }

  return (
    <img
      src={src}
      alt={alt ?? recipe.title}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => info.fallback && setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
      style={style}
    />
  );
};
