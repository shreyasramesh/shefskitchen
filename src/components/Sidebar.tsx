import React from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  CalendarDays,
  Flame,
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
} from 'lucide-react';
import type { AppView, ThemeId } from '../types/recipe';
import { COLLECTION_ICON, FoodIcon } from './Icons';

interface SidebarProps {
  view: AppView;
  onViewChange: (v: AppView) => void;
  collections: string[];
  countsByCollection: Record<string, number>;
  selectedCollection: string;
  onSelectCollection: (col: string) => void;
  totalCount: number;
  groceryRemaining: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  theme: ThemeId;
  onCycleTheme: () => void;
  onOpenCmd: () => void;
  onOpenAddVideo: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  view,
  onViewChange,
  collections,
  countsByCollection,
  selectedCollection,
  onSelectCollection,
  totalCount,
  groceryRemaining,
  collapsed,
  onToggleCollapse,
  soundOn,
  onToggleSound,
  theme,
  onCycleTheme,
  onOpenCmd,
  onOpenAddVideo,
}) => {
  const orderedCols = [
    'Cocktails & Drinks',
    'Desserts',
    ...collections.filter(c => c !== 'Cocktails & Drinks' && c !== 'Desserts'),
  ];

  const primaryItems: Array<{ id: AppView; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'home', label: 'Home', icon: <CalendarDays className="h-[17px] w-[17px] shrink-0" /> },
    { id: 'library', label: 'Library', icon: <BookOpen className="h-[17px] w-[17px] shrink-0" />, count: totalCount },
    { id: 'cook', label: 'Cook', icon: <Flame className="h-[17px] w-[17px] shrink-0" /> },
    { id: 'grocery', label: 'Grocery', icon: <ShoppingBasket className="h-[17px] w-[17px] shrink-0" />, count: groceryRemaining || undefined },
    { id: 'kitchen', label: 'Kitchen', icon: <Refrigerator className="h-[17px] w-[17px] shrink-0" /> },
    { id: 'plan', label: 'Plan', icon: <SlidersHorizontal className="h-[17px] w-[17px] shrink-0" /> },
  ];

  const mobileTabs = primaryItems.filter(p => p.id !== 'cook');

  return (
    <>
      {/* Desktop 21st.dev Collapsible App Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 68 : 252 }}
        transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
        className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r md:flex"
        style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
      >
        <div
          className="flex h-[60px] items-center justify-between border-b px-4"
          style={{ borderColor: 'var(--hairline)' }}
        >
          {!collapsed && (
            <button
              onClick={() => onViewChange('home')}
              className="font-display cursor-pointer border-0 bg-transparent p-0 text-[22px] font-bold tracking-[-0.03em] leading-none"
              style={{ color: 'var(--ink)' }}
            >
              YessChef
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

        {/* Search + Add from Video */}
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
              <Video className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <span>Add from Video</span>
            </button>
          )}
        </div>

        {/* Primary 5+1 Navigation */}
        <nav className="space-y-0.5 px-3" aria-label="Primary navigation">
          {primaryItems.map(item => {
            const active = view === item.id && (item.id !== 'library' || selectedCollection === 'All');
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'library') onSelectCollection('All');
                  onViewChange(item.id);
                }}
                title={item.label}
                className="relative flex w-full cursor-pointer items-center justify-between rounded-xl border-0 px-3 py-2 text-[13.5px] transition-colors active:scale-[0.98]"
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
              </button>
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
                  <button
                    key={col}
                    onClick={() => {
                      onSelectCollection(col);
                      onViewChange('library');
                    }}
                    className="relative flex w-full cursor-pointer items-center justify-between rounded-xl border-0 px-3 py-1.5 text-left text-[13px] transition-colors active:scale-[0.98]"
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
                      <FoodIcon name={COLLECTION_ICON[col] || 'bowl'} className="h-[18px] w-[18px] shrink-0" />
                      <span className="truncate">{col}</span>
                    </span>
                    <span className="font-mono-num relative z-10 ml-2 shrink-0 text-[11px]" style={{ color: 'var(--ink-3)' }}>
                      {countsByCollection[col] || 0}
                    </span>
                  </button>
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
            {!collapsed && <span>{theme === 'atelier' ? 'Light' : theme === 'hairline' ? 'Slate' : 'Dark'}</span>}
          </button>
        </div>
      </motion.aside>

      {/* Mobile Top Header */}
      <header
        className="sticky top-0 z-40 flex h-[56px] items-center justify-between border-b px-4 md:hidden"
        style={{ background: 'var(--bg)', borderColor: 'var(--hairline)', paddingTop: 'env(safe-area-inset-top)' }}
      >
        <button
          onClick={() => onViewChange('home')}
          className="font-display cursor-pointer border-0 bg-transparent p-0 text-[21px] font-bold tracking-[-0.03em]"
          style={{ color: 'var(--ink)' }}
        >
          YessChef
        </button>
        <div className="flex items-center gap-1">
          <button onClick={onOpenAddVideo} aria-label="Add from video" className="grid h-9 w-9 place-items-center rounded-lg border-0 bg-transparent" style={{ color: 'var(--accent)' }}>
            <Video className="h-[18px] w-[18px]" />
          </button>
          <button onClick={onOpenCmd} aria-label="Search" className="grid h-9 w-9 place-items-center rounded-lg border-0 bg-transparent" style={{ color: 'var(--ink-2)' }}>
            <Search className="h-[18px] w-[18px]" />
          </button>
          <button onClick={onToggleSound} aria-label="Toggle sound" className="grid h-9 w-9 place-items-center rounded-lg border-0 bg-transparent" style={{ color: 'var(--ink-2)', opacity: soundOn ? 1 : 0.45 }}>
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
        className="fixed bottom-3 left-1/2 z-50 flex w-[calc(100%-24px)] max-w-[420px] -translate-x-1/2 items-center justify-around rounded-2xl border p-1.5 md:hidden"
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
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className="relative flex flex-1 cursor-pointer flex-col items-center gap-0.5 rounded-xl border-0 bg-transparent py-1.5 text-[10.5px] font-semibold"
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
              <span className="relative z-10">{item.icon}</span>
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
