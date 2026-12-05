import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  CalendarDays,
  Flame,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  Refrigerator,
  Search,
  ShoppingBasket,
  SlidersHorizontal,
  SunMoon,
  Volume2,
  VolumeX,
  Video,
  Plus,
} from 'lucide-react';
import type { AppView, ThemeId } from '../types/recipe';
import { isModifiedClick, paths } from '../lib/routes';
import { AirbnbIcon3D, collectionToIcon3D } from './AirbnbIcons3D';

interface SidebarProps {
  view: AppView;
  onViewChange: (v: AppView) => void;
  collections: string[];
  countsByCollection: Record<string, number>;
  selectedCollection: string;
  onSelectCollection: (col: string) => void;
  totalCount: number;
  groceryRemaining: number;
  currentStreak?: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  theme: ThemeId;
  onCycleTheme: () => void;
  onOpenCmd: () => void;
  onOpenAddVideo: () => void;
  /** Real URL for each nav item so links can be opened in a new tab / copied */
  hrefForView?: (v: AppView) => string;
}

const ShefsWordmark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`inline-flex items-baseline font-extrabold tracking-[-0.03em] leading-none whitespace-nowrap select-none ${className}`}>
    <span>Shef</span>
    <svg
      viewBox="0 0 18 32"
      aria-hidden
      className="inline-block shrink-0"
      style={{
        height: '0.88em',
        width: 'auto',
        marginLeft: '-0.03em',
        marginRight: '-0.08em',
        transform: 'translateY(-0.22em)',
        overflow: 'visible',
      }}
    >
      {/* Red chef's knife apostrophe: handle with 3 rivets + curved belly blade */}
      <path
        d="M3.2 2.2 L7.0 1.2 L16.2 30.2 C11.4 25.8 6.4 19.6 2.8 13.6 L6.2 12.8 L3.2 2.2 Z"
        fill="#E61E2A"
      />
      <circle cx="5.7" cy="4.7" r="0.95" fill="var(--surface)" />
      <circle cx="6.7" cy="7.9" r="0.95" fill="var(--surface)" />
      <circle cx="7.7" cy="11.1" r="0.95" fill="var(--surface)" />
    </svg>
    <span>s Kitchen</span>
  </span>
);

export const Sidebar: React.FC<SidebarProps> = ({
  view,
  onViewChange,
  collections,
  countsByCollection,
  selectedCollection,
  onSelectCollection,
  totalCount,
  groceryRemaining,
  currentStreak = 0,
  collapsed,
  onToggleCollapse,
  soundOn,
  onToggleSound,
  theme,
  onCycleTheme,
  onOpenCmd,
  onOpenAddVideo,
  hrefForView = paths.view,
}) => {
  const [hoveredCol, setHoveredCol] = useState<string | null>(null);
  /** Let cmd/ctrl/middle-click open a new tab; otherwise navigate in-app */
  const linkClick = (fn: () => void) => (e: React.MouseEvent) => {
    if (isModifiedClick(e)) return;
    e.preventDefault();
    fn();
  };
  const orderedCols = [
    'Cocktails & Drinks',
    'Desserts',
    ...collections.filter(c => c !== 'Cocktails & Drinks' && c !== 'Desserts'),
  ];

  const primaryItems: Array<{ id: AppView; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'home', label: 'Home', icon: <Home className="h-[17px] w-[17px] shrink-0" /> },
    { id: 'library', label: 'Library', icon: <BookOpen className="h-[17px] w-[17px] shrink-0" />, count: totalCount },
    { id: 'calendar', label: 'Calendar', icon: <CalendarDays className="h-[17px] w-[17px] shrink-0" />, count: currentStreak || undefined },
    { id: 'cook', label: 'Cook', icon: <Flame className="h-[17px] w-[17px] shrink-0" /> },
    { id: 'grocery', label: 'Grocery', icon: <ShoppingBasket className="h-[17px] w-[17px] shrink-0" />, count: groceryRemaining || undefined },
    { id: 'kitchen', label: 'Kitchen', icon: <Refrigerator className="h-[17px] w-[17px] shrink-0" /> },
    { id: 'plan', label: 'Plan', icon: <SlidersHorizontal className="h-[17px] w-[17px] shrink-0" /> },
  ];

  const mobileTabs = primaryItems.filter(p => p.id !== 'cook' && p.id !== 'plan');

  return (
    <>
      {/* Desktop 21st.dev Collapsible App Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 68 : 252 }}
        transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
        className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r lg:flex"
        style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
      >
        <div
          className="flex h-[60px] items-center justify-between border-b px-4"
          style={{ borderColor: 'var(--hairline)' }}
        >
          {!collapsed && (
            <button
              onClick={() => onViewChange('home')}
              aria-label="Shef's Kitchen Home"
              className="font-display cursor-pointer border-0 bg-transparent p-0 text-[20px] leading-none"
              style={{ color: 'var(--ink)' }}
            >
              <ShefsWordmark />
            </button>
          )}
          <button
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent transition-colors active:scale-95"
            style={{ color: 'var(--ink-3)', marginLeft: collapsed ? 'auto' : 0, marginRight: collapsed ? 'auto' : 0 }}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        {/* Search + Add recipe */}
        <div className="space-y-1.5 p-3">
          <button
            onClick={onOpenCmd}
            title="Search recipes (⌘K)"
            className="flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-[13px] transition-colors active:scale-[0.98]"
            style={{
              background: 'var(--surface-muted)',
              borderColor: 'var(--hairline)',
              color: 'var(--ink-3)',
              justifyContent: collapsed ? 'center' : 'space-between',
            }}
          >
            <span className="flex items-center gap-2">
              <Search className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="font-medium">Search…</span>}
            </span>
            {!collapsed && (
              <kbd className="font-mono-num rounded px-1.5 py-0.5 text-[10.5px] font-semibold" style={{ background: 'var(--surface)', color: 'var(--ink-3)' }}>
                ⌘K
              </kbd>
            )}
          </button>

          {!collapsed && (
            <button
              onClick={onOpenAddVideo}
              className="flex w-full cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-[12.5px] font-semibold transition-colors active:scale-[0.98]"
              style={{ background: 'transparent', borderColor: 'var(--hairline)', color: 'var(--ink-2)' }}
            >
              <Plus className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <span>Add recipe</span>
            </button>
          )}
        </div>

        {/* Primary 5+1 Navigation */}
        <nav className="space-y-0.5 px-3" aria-label="Primary navigation">
          {primaryItems.map(item => {
            const active = view === item.id && (item.id !== 'library' || selectedCollection === 'All');
            return (
              <a
                key={item.id}
                href={item.id === 'library' ? paths.library() : hrefForView(item.id)}
                aria-current={active ? 'page' : undefined}
                onClick={linkClick(() => {
                  if (item.id === 'library') onSelectCollection('All');
                  onViewChange(item.id);
                })}
                title={item.label}
                className="relative flex w-full cursor-pointer items-center justify-between rounded-xl border-0 px-3 py-2 text-[13.5px] no-underline transition-colors active:scale-[0.98]"
                style={{
                  background: 'transparent',
                  color: active ? 'var(--ink)' : 'var(--ink-2)',
                  fontWeight: active ? 700 : 500,
                  justifyContent: collapsed ? 'center' : 'space-between',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-bg"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-xl"
                    style={{ background: 'var(--bg-subtle)' }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5">
                  {item.icon}
                  {!collapsed && <span>{item.label}</span>}
                </span>
                {!collapsed && item.count !== undefined && (
                  <span
                    className="font-mono-num relative z-10 text-[11px] font-semibold"
                    style={{ color: active ? 'var(--accent)' : 'var(--ink-3)' }}
                  >
                    {item.count}
                  </span>
                )}
              </a>
            );
          })}
        </nav>

        {/* Notion Collections Tree */}
        {!collapsed && (
          <div className="no-scrollbar mt-4 flex-1 overflow-y-auto px-3 pb-4">
            <div className="mb-1.5 px-3 text-[11.5px] font-semibold" style={{ color: 'var(--ink-3)' }}>
              Notion Collections
            </div>
            <div className="space-y-0.5">
              {orderedCols.map(col => {
                const active = view === 'library' && selectedCollection === col;
                return (
                  <a
                    key={col}
                    href={paths.library(col)}
                    aria-current={active ? 'page' : undefined}
                    onClick={linkClick(() => {
                      onSelectCollection(col);
                      onViewChange('library');
                    })}
                    onMouseEnter={() => setHoveredCol(col)}
                    onMouseLeave={() => setHoveredCol(null)}
                    className="relative flex w-full cursor-pointer items-center justify-between rounded-xl border-0 px-2.5 py-1 text-left text-[13px] no-underline transition-colors active:scale-[0.98]"
                    style={{
                      background: 'transparent',
                      color: active ? 'var(--ink)' : 'var(--ink-2)',
                      fontWeight: active ? 700 : 500,
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-bg"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute inset-0 rounded-xl"
                        style={{ background: 'var(--bg-subtle)' }}
                      />
                    )}
                    <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                      <AirbnbIcon3D kind={collectionToIcon3D(col)} size={26} active={active} hovered={hoveredCol === col} />
                      <span className="truncate">{col}</span>
                    </span>
                    <span className="font-mono-num relative z-10 ml-2 shrink-0 text-[11px]" style={{ color: 'var(--ink-3)' }}>
                      {countsByCollection[col] || 0}
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer Utilities */}
        <div
          className="mt-auto flex items-center justify-between gap-1 border-t p-3"
          style={{ borderColor: 'var(--hairline)', flexDirection: collapsed ? 'column' : 'row' }}
        >
          <button
            onClick={onToggleSound}
            title={soundOn ? 'Mute sound' : 'Unmute sound'}
            className="flex cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent px-2.5 py-2 text-[12px] font-semibold"
            style={{ color: soundOn ? 'var(--ink-2)' : 'var(--ink-3)' }}
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {!collapsed && <span>{soundOn ? 'Sound' : 'Muted'}</span>}
          </button>
          <button
            onClick={onCycleTheme}
            title={`Theme: ${theme}`}
            className="flex cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent px-2.5 py-2 text-[12px] font-semibold capitalize"
            style={{ color: 'var(--ink-2)' }}
          >
            <SunMoon className="h-4 w-4" />
            {!collapsed && <span>{theme === 'atelier' ? 'Light' : 'Dark'}</span>}
          </button>
        </div>
      </motion.aside>

      {/* Mobile Top Header */}
      <header
        className="sticky top-0 z-40 flex h-[56px] items-center justify-between border-b px-4 lg:hidden"
        style={{ background: 'var(--bg)', borderColor: 'var(--hairline)', paddingTop: 'env(safe-area-inset-top)' }}
      >
        <button
          onClick={() => onViewChange('home')}
          aria-label="Shef's Kitchen Home"
          className="font-display cursor-pointer border-0 bg-transparent p-0 text-[19px] leading-none"
          style={{ color: 'var(--ink)' }}
        >
          <ShefsWordmark />
        </button>
        <div className="flex items-center gap-1">
          <button onClick={onOpenAddVideo} aria-label="Add recipe" className="grid h-9 w-9 place-items-center rounded-lg border-0 bg-transparent" style={{ color: 'var(--accent)' }}>
            <Video className="h-[18px] w-[18px]" />
          </button>
          <button onClick={onOpenCmd} aria-label="Search" className="grid h-9 w-9 place-items-center rounded-lg border-0 bg-transparent" style={{ color: 'var(--ink-2)' }}>
            <Search className="h-[18px] w-[18px]" />
          </button>
          <button onClick={onToggleSound} aria-label="Toggle sound and vibration" className="grid h-9 w-9 place-items-center rounded-lg border-0 bg-transparent" style={{ color: 'var(--ink-2)', opacity: soundOn ? 1 : 0.45 }}>
            {soundOn ? <Volume2 className="h-[18px] w-[18px]" /> : <VolumeX className="h-[18px] w-[18px]" />}
          </button>
          <button onClick={onCycleTheme} aria-label="Switch theme" className="grid h-9 w-9 place-items-center rounded-lg border-0 bg-transparent" style={{ color: 'var(--ink-2)' }}>
            <SunMoon className="h-[18px] w-[18px]" />
          </button>
        </div>
      </header>

      {/* Mobile 21st.dev Tubelight 5-Tab Bottom Bar (Home · Kitchen · Plan · Grocery · Library) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-3 left-1/2 z-50 flex w-[calc(100%-24px)] max-w-[520px] -translate-x-1/2 items-center justify-around rounded-2xl border p-1.5 lg:hidden"
        style={{
          background: 'var(--surface-raised)',
          borderColor: 'var(--hairline-strong)',
          boxShadow: 'var(--shadow-card)',
          marginBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        {mobileTabs.map(item => {
          const active = view === item.id;
          return (
            <a
              key={item.id}
              href={item.id === 'library' ? paths.library() : hrefForView(item.id)}
              aria-current={active ? 'page' : undefined}
              onClick={linkClick(() => {
                if (item.id === 'library') onSelectCollection('All');
                onViewChange(item.id);
              })}
              className="relative flex flex-1 cursor-pointer flex-col items-center gap-0.5 rounded-xl border-0 bg-transparent py-1.5 text-[10.5px] font-semibold no-underline"
              style={{ color: active ? 'var(--ink)' : 'var(--ink-3)' }}
            >
              {active && (
                <motion.span
                  layoutId="mobile-tubelight"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-xl"
                  style={{ background: 'var(--bg-subtle)' }}
                >
                  <span
                    className="absolute -top-1.5 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-full"
                    style={{ background: 'var(--accent)' }}
                  />
                </motion.span>
              )}
              <span className="relative z-10">
                {item.icon}
                {item.id === 'grocery' && item.count !== undefined && (
                  <span
                    className="absolute -top-1.5 -right-2.5 min-w-[16px] rounded-full px-1 text-center text-[9.5px] leading-[16px] font-bold tabular-nums"
                    style={{ background: 'var(--accent)', color: '#fff' }}
                  >
                    {item.count > 99 ? '99+' : item.count}
                  </span>
                )}
              </span>
              <span className="relative z-10">{item.label}</span>
            </a>
          );
        })}
      </nav>
    </>
  );
};
