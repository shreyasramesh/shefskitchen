import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

export type Icon3DKind =
  | 'all'
  | 'curry'
  | 'south-indian'
  | 'cocktails'
  | 'desserts'
  | 'work-meal'
  | 'italian'
  | 'mexican'
  | 'bell'
  | 'asian'
  | 'breads-rice'
  | 'indian-snacks'
  | 'brunch'
  | 'chutneys'
  | 'paneer';

const ICON_SRC: Record<Icon3DKind, string> = {
  all: '/assets/icons/all.png',
  curry: '/assets/icons/curry.png',
  'south-indian': '/assets/icons/south-indian.png',
  cocktails: '/assets/icons/cocktails.png',
  desserts: '/assets/icons/desserts.png',
  'work-meal': '/assets/icons/work-meal.png',
  italian: '/assets/icons/italian.png',
  mexican: '/assets/icons/mexican.png',
  bell: '/assets/icons/bell.png',
  asian: '/assets/icons/asian.png',
  'breads-rice': '/assets/icons/breads-rice.png',
  'indian-snacks': '/assets/icons/indian-snacks.png',
  brunch: '/assets/icons/brunch.png',
  chutneys: '/assets/icons/chutneys.png',
  paneer: '/assets/icons/paneer.png',
};

/** Until a dedicated icon exists, fall back to the closest existing one */
const ICON_FALLBACK: Partial<Record<Icon3DKind, Icon3DKind>> = {
  asian: 'italian',
  'breads-rice': 'curry',
  'indian-snacks': 'south-indian',
  brunch: 'desserts',
  chutneys: 'south-indian',
  paneer: 'curry',
};

/** One distinct 3D icon per Notion collection (used in the sidebar, Library strip and Home pills). */
export function collectionToIcon3D(name: string): Icon3DKind {
  const n = name.toLowerCase();
  if (n === 'all') return 'all';
  if (n.includes('cocktail') || n.includes('drink')) return 'cocktails';
  if (n.includes('dessert')) return 'desserts';
  if (n.includes('brunch')) return 'brunch';
  if (n.includes('breakfast') || n.includes('snack')) return 'indian-snacks';
  if (n.includes('chutney') || n.includes('raita') || n.includes('side')) return 'chutneys';
  if (n.includes('south indian')) return 'south-indian';
  if (n.includes('bread') || n.includes('rice')) return 'breads-rice';
  if (n.includes('paneer')) return 'paneer';
  if (n.includes('asian')) return 'asian';
  if (n.includes('work')) return 'work-meal';
  if (n.includes('italian') || n.includes('mediterranean')) return 'italian';
  if (n.includes('mexican')) return 'mexican';
  if (n.includes('try') || n.includes('cook')) return 'bell';
  return 'curry';
}

function getMotionVariants(kind: Icon3DKind) {
  switch (kind) {
    case 'bell':
      return {
        rest: { y: 0, rotate: 0, scale: 1 },
        hover: {
          y: [0, -3, 0, -1.5, 0],
          rotate: [0, -8, 8, -4, 2, 0],
          scale: 1.08,
          transition: { duration: 0.52, ease: [0.22, 1, 0.36, 1] as const },
        },
        tap: { y: 1, scale: 0.94, transition: { duration: 0.1 } },
      };
    case 'cocktails':
      return {
        rest: { y: 0, rotate: 0, scale: 1 },
        hover: {
          y: -2,
          rotate: [0, -10, 8, -3, 0],
          scale: 1.09,
          transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] as const },
        },
        tap: { scale: 0.94, rotate: -5 },
      };
    case 'all':
      return {
        rest: { y: 0, rotate: 0, scale: 1 },
        hover: {
          y: -1.5,
          rotate: [0, -8, 7, -2, 0],
          scale: 1.08,
          transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] as const },
        },
        tap: { scale: 0.94 },
      };
    case 'work-meal':
      return {
        rest: { y: 0, rotate: 0, scale: 1 },
        hover: {
          y: [0, -3, -0.5],
          rotate: [0, -4, 4, 0],
          scale: 1.08,
          transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
        },
        tap: { y: 1, scale: 0.94 },
      };
    default:
      return {
        rest: { y: 0, rotate: 0, scale: 1 },
        hover: {
          y: -2,
          rotate: [0, -5, 4, 0],
          scale: 1.08,
          transition: { duration: 0.44, ease: [0.22, 1, 0.36, 1] as const },
        },
        tap: { scale: 0.94 },
      };
  }
}

interface AirbnbIcon3DProps {
  kind: Icon3DKind;
  size?: number;
  active?: boolean;
  hovered?: boolean;
  className?: string;
}

export const AirbnbIcon3D: React.FC<AirbnbIcon3DProps> = ({
  kind,
  size = 44,
  active = false,
  hovered = false,
  className = '',
}) => {
  const variants = getMotionVariants(kind);
  const [failed, setFailed] = useState(false);
  const src = failed && ICON_FALLBACK[kind] ? ICON_SRC[ICON_FALLBACK[kind]!] : ICON_SRC[kind];

  return (
    <motion.div
      animate={hovered ? 'hover' : active ? { y: -1, scale: 1.07, rotate: 0 } : 'rest'}
      whileTap="tap"
      variants={variants}
      style={{ width: size, height: size }}
      className={`relative shrink-0 select-none ${className}`}
    >
      <img
        src={src}
        onError={() => setFailed(true)}
        alt=""
        width={size}
        height={size}
        loading="eager"
        decoding="async"
        className="airbnb-3d-icon h-full w-full object-contain pointer-events-none"
      />
    </motion.div>
  );
};

export interface AirbnbCategoryItem {
  id: string;
  label: string;
  kind: Icon3DKind;
  count?: number;
}

interface AirbnbCategoryBarProps {
  items: AirbnbCategoryItem[];
  activeId: string;
  onSelect: (id: string) => void;
  variant?: 'pills' | 'strip';
}

export const AirbnbCategoryBar: React.FC<AirbnbCategoryBarProps> = ({
  items,
  activeId,
  onSelect,
  variant = 'pills',
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);
  // Keep the selected category visible when it's off-screen in the scrolling strip
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [activeId]);

  if (variant === 'pills') {
    return (
      <div
        className="flex items-center gap-2 overflow-x-auto pb-1.5"
        style={{ scrollbarWidth: 'none' }}
        role="tablist"
        aria-label="Recipe categories"
      >
        {items.map(item => {
          const active = activeId === item.id;
          const hovered = hoveredId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelect(item.id)}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="group relative flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 transition-colors active:scale-[0.97]"
              style={{
                background: active ? 'var(--surface-raised)' : 'transparent',
                border: active ? '2px solid var(--ink)' : '2px solid transparent',
                color: active ? 'var(--ink)' : 'var(--ink-2)',
              }}
            >
              <AirbnbIcon3D kind={item.kind} size={32} active={active} hovered={hovered} />
              <span className="text-[13.5px] font-semibold tracking-[-0.01em] whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-5 overflow-x-auto border-b pb-1"
      style={{ borderColor: 'var(--hairline)', scrollbarWidth: 'none' }}
      role="tablist"
      aria-label="Recipe collections"
    >
      {items.map(item => {
        const active = activeId === item.id;
        const hovered = hoveredId === item.id;
        return (
          <button
            key={item.id}
            ref={active ? activeRef : undefined}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(item.id)}
            onMouseEnter={() => setHoveredId(item.id)}
            onMouseLeave={() => setHoveredId(null)}
            className="relative flex shrink-0 cursor-pointer flex-col items-center gap-1 border-0 bg-transparent px-1 pb-2.5 pt-1 transition-colors"
            style={{
              color: active ? 'var(--ink)' : 'var(--ink-2)',
              opacity: active || hovered ? 1 : 0.78,
            }}
          >
            <AirbnbIcon3D kind={item.kind} size={42} active={active} hovered={hovered} />
            <span className="text-[11.5px] font-semibold tracking-[-0.005em] whitespace-nowrap">
              {item.label}
            </span>
            {active && (
              <motion.span
                layoutId="airbnb-cat-underline"
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="absolute right-0 bottom-0 left-0 h-[2.5px] rounded-full"
                style={{ background: 'var(--ink)' }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
};
