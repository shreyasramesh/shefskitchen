import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ActiveTimer, AppView, CardMode, Recipe, RecipeProgress, ThemeId } from './types/recipe';
import { CRAFT_COCKTAILS } from './data/cocktails';
import { sound } from './lib/audio';
import {
  getBlockingDownstreamLabel,
  getPriorCells,
  isCellLocked,
  isMergeUnlocked,
  isReopenBlocked,
  recipeKind,
  sanitizeDoneIndices,
} from './lib/flowchart';
import { parseBaseServings } from './lib/scaling';
import {
  buildWeeklyGroceries,
  DayKey,
  DEFAULT_PANTRY,
  DEFAULT_PLAN_SETTINGS,
  generateWeekPlan,
  GroceryItem,
  PantryItem,
  PlanSettings,
  SlotStatus,
  StoreChannel,
  WeekPlan,
} from './lib/planner';
import { classifyAction } from './components/Icons';
import { Sidebar } from './components/Sidebar';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { RecipeCard } from './components/RecipeCard';
import { GroceryView } from './components/GroceryView';
import { KitchenView } from './components/KitchenView';
import { PlanView } from './components/PlanView';
import { TimerDock } from './components/TimerDock';
import { CommandPalette } from './components/CommandPalette';
import { AddFromVideoModal } from './components/AddFromVideoModal';

const LS_KEY = 'yesschef-full-v1';
const THEMES: ThemeId[] = ['atelier', 'hairline', 'hearth'];
const THEME_COLORS: Record<ThemeId, string> = {
  atelier: '#FFFFFF',
  hairline: '#F8FAFC',
  hearth: '#0F0F10',
};

function spawnDopamineBurst(clientX: number, clientY: number, ptsText: string | null) {
  const colors = ['#16794B', '#FF385C', '#B45309', '#34D399', '#E31C5F'];
  for (let i = 0; i < 9; i++) {
    const sp = document.createElement('span');
    sp.style.cssText = `position:fixed;width:7px;height:7px;border-radius:50%;pointer-events:none;z-index:200;left:${clientX}px;top:${clientY}px;background:${colors[i % colors.length]};`;
    document.body.appendChild(sp);
    const ang = (Math.PI * 2 * i) / 9 + (Math.random() - 0.5) * 0.45;
    const dist = 26 + Math.random() * 26;
    sp.animate(
      [
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px) scale(0.2)`, opacity: 0 },
      ],
      { duration: 520, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
    ).onfinish = () => sp.remove();
  }
  if (ptsText) {
    const fp = document.createElement('span');
    fp.textContent = ptsText;
    fp.style.cssText = `position:fixed;pointer-events:none;z-index:200;left:${clientX}px;top:${clientY - 12}px;font-family:var(--font-mono);font-size:13px;font-weight:700;color:var(--herb);background:var(--surface-raised);border:1px solid var(--herb-border);padding:4px 8px;border-radius:8px;box-shadow:var(--shadow-sm);`;
    document.body.appendChild(fp);
    fp.animate(
      [
        { transform: 'translate(-50%, 0) scale(0.88)', opacity: 0 },
        { transform: 'translate(-50%, -18px) scale(1.03)', opacity: 1, offset: 0.25 },
        { transform: 'translate(-50%, -44px) scale(0.96)', opacity: 0 },
      ],
      { duration: 820, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
    ).onfinish = () => fp.remove();
  }
}

export const App: React.FC = () => {
  const [recipes, setRecipes] = useState<Recipe[]>(CRAFT_COCKTAILS);
  const [customRecipes, setCustomRecipes] = useState<Recipe[]>([]);
  const [collections, setCollections] = useState<string[]>(['Cocktails & Drinks']);
  const [view, setView] = useState<AppView>('home');
  const [selectedCollection, setSelectedCollection] = useState<string>('All');
  const [activeSlug, setActiveSlug] = useState<string>('maharashtrian-baingan');
  const [todayList, setTodayList] = useState<string[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, RecipeProgress>>({});
  const [ratings, setRatings] = useState<Record<string, 'up' | 'down'>>({});
  const [settings, setSettings] = useState<PlanSettings>(DEFAULT_PLAN_SETTINGS);
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [weekPlans, setWeekPlans] = useState<Record<number, WeekPlan>>({});
  const [pantry, setPantry] = useState<PantryItem[]>(DEFAULT_PANTRY);
  const [manualGroceries, setManualGroceries] = useState<GroceryItem[]>([
    { id: 'man-croissant', name: 'Pistachio croissant', count: 1, recipes: [], channel: 'tj-target', checked: false, manual: true },
  ]);
  const [checkedGroceryIds, setCheckedGroceryIds] = useState<string[]>([]);
  const [channelOverrides, setChannelOverrides] = useState<Record<string, StoreChannel>>({});
  const [timers, setTimers] = useState<ActiveTimer[]>([]);
  const [theme, setTheme] = useState<ThemeId>('atelier');
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [cmdOpen, setCmdOpen] = useState<boolean>(false);
  const [videoModalOpen, setVideoModalOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  // Load persisted state
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      if (raw) {
        if (Array.isArray(raw.todayList)) setTodayList(raw.todayList);
        if (raw.activeSlug) setActiveSlug(raw.activeSlug);
        if (raw.theme && THEMES.includes(raw.theme)) setTheme(raw.theme);
        if (raw.progressMap) setProgressMap(raw.progressMap);
        if (raw.ratings) setRatings(raw.ratings);
        if (raw.settings) setSettings({ ...DEFAULT_PLAN_SETTINGS, ...raw.settings });
        if (raw.weekPlans) setWeekPlans(raw.weekPlans);
        if (Array.isArray(raw.pantry)) setPantry(raw.pantry);
        if (Array.isArray(raw.manualGroceries)) setManualGroceries(raw.manualGroceries);
        if (Array.isArray(raw.checkedGroceryIds)) setCheckedGroceryIds(raw.checkedGroceryIds);
        if (raw.channelOverrides) setChannelOverrides(raw.channelOverrides);
        if (Array.isArray(raw.customRecipes)) setCustomRecipes(raw.customRecipes);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.getElementById('themeColorMeta')?.setAttribute('content', THEME_COLORS[theme]);
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(
        LS_KEY,
        JSON.stringify({
          todayList,
          activeSlug,
          theme,
          progressMap,
          ratings,
          settings,
          weekPlans,
          pantry,
          manualGroceries,
          checkedGroceryIds,
          channelOverrides,
          customRecipes,
        })
      );
    } catch {
      // ignore
    }
  }, [todayList, activeSlug, theme, progressMap, ratings, settings, weekPlans, pantry, manualGroceries, checkedGroceryIds, channelOverrides, customRecipes]);

  // Load all 134 Notion recipes
  useEffect(() => {
    fetch('/recipes/recipes.json')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: { recipes?: Recipe[]; collections?: string[] }) => {
        if (data?.recipes?.length) {
          const combined = [...data.recipes, ...CRAFT_COCKTAILS];
          setRecipes(combined);
          const colSet = new Set(data.collections || []);
          colSet.add('Cocktails & Drinks');
          setCollections([...colSet]);
          setActiveSlug(prev => (combined.some(r => r.slug === prev) ? prev : combined[0].slug));
        }
      })
      .catch(() => {});
  }, []);

  const allRecipes = useMemo(() => [...customRecipes, ...recipes], [customRecipes, recipes]);

  const bySlug = useMemo(() => {
    const map: Record<string, Recipe> = {};
    allRecipes.forEach(r => {
      map[r.slug] = r;
    });
    return map;
  }, [allRecipes]);

  // Auto-seed current week plan once recipes load
  useEffect(() => {
    if (allRecipes.length < 10) return;
    setWeekPlans(prev => {
      if (prev[weekOffset]) return prev;
      return {
        ...prev,
        [weekOffset]: generateWeekPlan(allRecipes, settings, ratings, weekOffset),
      };
    });
  }, [allRecipes, weekOffset, settings, ratings]);

  const currentPlan = useMemo(() => {
    return weekPlans[weekOffset] || generateWeekPlan(allRecipes, settings, ratings, weekOffset);
  }, [weekPlans, weekOffset, allRecipes, settings, ratings]);

  const weeklyGroceries = useMemo(
    () => buildWeeklyGroceries(currentPlan, bySlug, pantry, manualGroceries, new Set(checkedGroceryIds), channelOverrides),
    [currentPlan, bySlug, pantry, manualGroceries, checkedGroceryIds, channelOverrides]
  );

  const groceryRemaining = useMemo(
    () => weeklyGroceries.filter(i => !i.checked && (!i.inPantry || i.manual)).length,
    [weeklyGroceries]
  );

  // ⌘K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(o => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Live timer countdown (silent while running; plays Tick-Tock x2 on start and chime on finish)
  const hasRunningTimer = useMemo(() => timers.some(t => t.running && t.remainingSec > 0), [timers]);
  useEffect(() => {
    if (!hasRunningTimer) return;
    const id = window.setInterval(() => {
      setTimers(prev =>
        prev.map(tm => {
          if (!tm.running || tm.remainingSec <= 0) return tm;
          const nextSec = tm.remainingSec - 1;
          if (nextSec === 0) {
            sound.timerDone();
            showToast(`Timer done for "${tm.stepLabel}"`);
            return { ...tm, remainingSec: 0, running: false, finished: true };
          }
          return { ...tm, remainingSec: nextSec };
        })
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasRunningTimer, showToast]);

  const countsByCollection = useMemo(() => {
    const counts: Record<string, number> = {};
    allRecipes.forEach(r => {
      r.collections.forEach(c => {
        counts[c] = (counts[c] || 0) + 1;
      });
    });
    return counts;
  }, [allRecipes]);

  const getProgress = useCallback(
    (r: Recipe): RecipeProgress => {
      if (progressMap[r.slug]) {
        const cur = progressMap[r.slug];
        const cleanDone = sanitizeDoneIndices(r, cur.done);
        return cleanDone.length === cur.done.length ? cur : { ...cur, done: cleanDone };
      }
      const base = parseBaseServings(r.serves);
      return { mode: 'cook', baseServ: base, serv: base, done: [], shop: [], streak: 0, pts: 0, prevUnlocked: false };
    },
    [progressMap]
  );

  const updateProgress = useCallback((r: Recipe, updater: (cur: RecipeProgress) => RecipeProgress) => {
    setProgressMap(prev => {
      const cur =
        prev[r.slug] ||
        (() => {
          const base = parseBaseServings(r.serves);
          return { mode: 'cook' as CardMode, baseServ: base, serv: base, done: [], shop: [], streak: 0, pts: 0, prevUnlocked: false };
        })();
      return { ...prev, [r.slug]: updater(cur) };
    });
  }, []);

  const openRecipe = useCallback((slug: string) => {
    setActiveSlug(slug);
    setView('cook');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRebuildWeek = useCallback(() => {
    setWeekPlans(prev => ({
      ...prev,
      [weekOffset]: generateWeekPlan(allRecipes, settings, ratings, weekOffset, prev[weekOffset]),
    }));
    showToast('Built a fresh week matching your settings');
  }, [allRecipes, settings, ratings, weekOffset, showToast]);

  const handleSwapSlot = useCallback(
    (day: DayKey, slotType: 'lunch' | 'dinner') => {
      const pool = allRecipes.filter(r => ratings[r.slug] !== 'down');
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (!pick) return;
      setWeekPlans(prev => {
        const cur = prev[weekOffset] || currentPlan;
        const nextDays = cur.days.map(d =>
          d.day === day
            ? {
                ...d,
                slots: {
                  ...d.slots,
                  [slotType]: { type: slotType, recipeSlug: pick.slug, status: 'planned' as SlotStatus, locked: false },
                },
              }
            : d
        );
        return { ...prev, [weekOffset]: { ...cur, days: nextDays } };
      });
      showToast(`Swapped ${day} ${slotType} to ${pick.title}`);
    },
    [allRecipes, ratings, weekOffset, currentPlan, showToast]
  );

  const handleToggleLock = useCallback(
    (day: DayKey, slotType: 'lunch' | 'dinner') => {
      setWeekPlans(prev => {
        const cur = prev[weekOffset] || currentPlan;
        const nextDays = cur.days.map(d =>
          d.day === day
            ? { ...d, slots: { ...d.slots, [slotType]: { ...d.slots[slotType], locked: !d.slots[slotType].locked } } }
            : d
        );
        return { ...prev, [weekOffset]: { ...cur, days: nextDays } };
      });
    },
    [weekOffset, currentPlan]
  );

  const handleSetSlotStatus = useCallback(
    (day: DayKey, slotType: 'lunch' | 'dinner', status: SlotStatus) => {
      setWeekPlans(prev => {
        const cur = prev[weekOffset] || currentPlan;
        const nextDays = cur.days.map(d =>
          d.day === day
            ? {
                ...d,
                slots: {
                  ...d.slots,
                  [slotType]: {
                    ...d.slots[slotType],
                    status,
                    freeText: status === 'eat-out' ? 'Eating out' : d.slots[slotType].freeText,
                  },
                },
              }
            : d
        );
        return { ...prev, [weekOffset]: { ...cur, days: nextDays } };
      });
    },
    [weekOffset, currentPlan]
  );

  const handleTapCell = useCallback(
    (r: Recipe, ci: number, cx: number, cy: number) => {
      const cur = getProgress(r);
      const doneSet = new Set(cur.done);
      const cell = r.cells[ci];
      if (!doneSet.has(ci) && isCellLocked(r, cell, doneSet)) {
        sound.locked();
        showToast('Complete all feeding tracks first');
        return;
      }

      if (doneSet.has(ci)) {
        if (isReopenBlocked(r, ci, doneSet)) {
          const blocker = getBlockingDownstreamLabel(r, ci, doneSet);
          sound.locked();
          showToast(blocker ? `Undo "${blocker}" first to reopen this step` : 'Undo later steps first');
          return;
        }
        doneSet.delete(ci);
        sound.undo();
        updateProgress(r, p => ({ ...p, done: [...doneSet], streak: 0, prevUnlocked: isMergeUnlocked(r, doneSet) }));
      } else {
        const wasUnlocked = isMergeUnlocked(r, doneSet);
        doneSet.add(ci);
        getPriorCells(r, ci).forEach(oi => doneSet.add(oi));
        const nowUnlocked = isMergeUnlocked(r, doneSet);
        const nextStreak = cur.streak + 1;
        const earned = 10 + Math.min(nextStreak - 1, 5) * 5;
        const actionKey = classifyAction(cell.label, recipeKind(r));

        if (doneSet.size === r.cells.length) {
          sound.playAction(actionKey, nextStreak);
          setTimeout(() => sound.dishComplete(), 220);
          spawnDopamineBurst(cx, cy, `+${earned + 50} READY!`);
          updateProgress(r, p => ({ ...p, done: [...doneSet], streak: nextStreak, pts: p.pts + earned + 50, prevUnlocked: nowUnlocked }));
        } else {
          sound.playAction(actionKey, nextStreak);
          spawnDopamineBurst(cx, cy, nextStreak >= 2 ? `+${earned} · ${nextStreak}×` : `+${earned}`);
          updateProgress(r, p => ({ ...p, done: [...doneSet], streak: nextStreak, pts: p.pts + earned, prevUnlocked: nowUnlocked }));
        }

        if (!wasUnlocked && nowUnlocked && r.cells.some(c => c.shared && c.merge)) {
          setTimeout(() => sound.mergeUnlock(), 260);
          showToast('Tracks merged, bring it together');
        }
      }
    },
    [getProgress, updateProgress, showToast]
  );

  const handleTapTimer = useCallback(
    (r: Recipe, ci: number) => {
      const c = r.cells[ci];
      const cur = getProgress(r);
      const doneSet = new Set(cur.done);
      if (!doneSet.has(ci) && isCellLocked(r, c, doneSet)) {
        sound.locked();
        showToast('Finish earlier steps first to unlock this timer');
        return;
      }
      const totalSec = (c.timer || 5) * 60;
      setTimers(prev => {
        const idx = prev.findIndex(t => t.slug === r.slug && t.cellIndex === ci);
        if (idx === -1) {
          sound.timerStart();
          showToast(`Timer started: ${c.timer || 5} min for "${c.label}"`);
          return [...prev, { slug: r.slug, cellIndex: ci, recipeTitle: r.title, stepLabel: c.label, totalSec, remainingSec: totalSec, running: true, finished: false }];
        }
        const willRun = !prev[idx].running;
        if (willRun) sound.timerStart();
        else sound.undo();
        return prev.map((t, i) => (i === idx ? { ...t, running: willRun } : t));
      });
    },
    [getProgress, showToast]
  );

  const activeRecipe = bySlug[activeSlug] || allRecipes[0];
  const activeProgress = activeRecipe ? getProgress(activeRecipe) : null;
  const activeRecipeTimers = useMemo(() => {
    const map: Record<number, ActiveTimer> = {};
    timers
      .filter(t => t.slug === activeRecipe?.slug)
      .forEach(t => {
        map[t.cellIndex] = t;
      });
    return map;
  }, [timers, activeRecipe?.slug]);

  return (
    <div className="min-h-dvh md:flex">
      <Sidebar
        view={view}
        onViewChange={setView}
        collections={collections}
        countsByCollection={countsByCollection}
        selectedCollection={selectedCollection}
        onSelectCollection={setSelectedCollection}
        totalCount={allRecipes.length}
        groceryRemaining={groceryRemaining}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(c => !c)}
        soundOn={soundOn}
        onToggleSound={() => {
          const next = !soundOn;
          sound.enabled = next;
          setSoundOn(next);
          showToast(next ? 'Culinary sound on' : 'Sound muted');
          if (next) sound.stepDone(2);
        }}
        theme={theme}
        onCycleTheme={() => {
          const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
          setTheme(next);
          showToast(`Theme: ${next.charAt(0).toUpperCase() + next.slice(1)}`);
        }}
        onOpenCmd={() => setCmdOpen(true)}
        onOpenAddVideo={() => setVideoModalOpen(true)}
      />

      <main className="min-w-0 flex-1 px-4 pt-6 sm:px-8 sm:pt-8">
        <div className="mx-auto max-w-[1060px]">
          <AnimatePresence mode="wait">
            {view === 'home' && (
              <HomeView
                key={`home-${weekOffset}`}
                plan={currentPlan}
                settings={settings}
                recipes={allRecipes}
                collections={collections}
                bySlug={bySlug}
                savedSlugs={todayList}
                ratings={ratings}
                onShiftWeek={d => setWeekOffset(w => w + d)}
                onRebuildWeek={handleRebuildWeek}
                onSwapSlot={handleSwapSlot}
                onToggleLock={handleToggleLock}
                onSetSlotStatus={handleSetSlotStatus}
                onRate={(slug, rating) => {
                  setRatings(prev => ({ ...prev, [slug]: prev[slug] === rating ? undefined! : rating }));
                  showToast(rating === 'up' ? 'Liked — boosted in future weeks' : 'Disliked — hidden from auto-plan');
                }}
                onToggleSave={slug => {
                  setTodayList(prev => (prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug]));
                }}
                onOpenRecipe={openRecipe}
                onJumpToCollection={col => {
                  setSelectedCollection(col);
                  setView('library');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onUpdateNotes={notes => setWeekPlans(prev => ({ ...prev, [weekOffset]: { ...currentPlan, notes } }))}
                onGoGrocery={() => setView('grocery')}
              />
            )}

            {view === 'library' && (
              <LibraryView
                key="library"
                recipes={allRecipes}
                collections={collections}
                selectedCollection={selectedCollection}
                onSelectCollection={setSelectedCollection}
                progressMap={progressMap}
                todayList={todayList}
                ratings={ratings}
                onOpenRecipe={openRecipe}
                onToggleToday={slug => {
                  setTodayList(prev => (prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug]));
                }}
              />
            )}

            {view === 'cook' && activeRecipe && activeProgress && (
              <RecipeCard
                key={`cook-${activeRecipe.slug}`}
                recipe={activeRecipe}
                progress={activeProgress}
                pinned={todayList.includes(activeRecipe.slug)}
                timers={activeRecipeTimers}
                onBackToLibrary={() => setView('home')}
                onTogglePin={() => setTodayList(prev => (prev.includes(activeRecipe.slug) ? prev.filter(s => s !== activeRecipe.slug) : [...prev, activeRecipe.slug]))}
                onModeChange={mode => updateProgress(activeRecipe, p => ({ ...p, mode }))}
                onServingsChange={nextServ => {
                  sound.hazeScrub(nextServ >= activeProgress.serv ? 'up' : 'down');
                  updateProgress(activeRecipe, p => ({ ...p, serv: nextServ }));
                }}
                onTapCell={(ci, cx, cy) => handleTapCell(activeRecipe, ci, cx, cy)}
                onTapTimer={ci => handleTapTimer(activeRecipe, ci)}
                onTapShopRow={(li, cx, cy) => {
                  const shopSet = new Set(activeProgress.shop);
                  if (shopSet.has(li)) {
                    shopSet.delete(li);
                    sound.undo();
                  } else {
                    shopSet.add(li);
                    sound.stepDone(2);
                    spawnDopamineBurst(cx, cy, null);
                  }
                  updateProgress(activeRecipe, p => ({ ...p, shop: [...shopSet] }));
                }}
                onReset={() => {
                  updateProgress(activeRecipe, p => ({ ...p, done: [], shop: [], streak: 0, pts: 0, prevUnlocked: false }));
                  setTimers(prev => prev.filter(t => t.slug !== activeRecipe.slug));
                  showToast('Card reset');
                }}
                onNextRecipe={() => {
                  const idx = allRecipes.findIndex(x => x.slug === activeRecipe.slug);
                  openRecipe(allRecipes[(idx + 1) % allRecipes.length].slug);
                }}
              />
            )}

            {view === 'grocery' && (
              <GroceryView
                key="grocery"
                items={weeklyGroceries}
                onToggleCheck={id =>
                  setCheckedGroceryIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
                }
                onAddManual={(name, channel) => {
                  setManualGroceries(prev => [
                    ...prev,
                    { id: `man-${Date.now()}`, name, count: 1, recipes: [], channel, checked: false, manual: true },
                  ]);
                  showToast(`Added "${name}"`);
                }}
                onChangeChannel={(id, channel) => setChannelOverrides(prev => ({ ...prev, [id]: channel }))}
              />
            )}

            {view === 'kitchen' && (
              <KitchenView
                key="kitchen"
                pantry={pantry}
                onToggleStock={id => setPantry(prev => prev.map(p => (p.id === id ? { ...p, inStock: !p.inStock } : p)))}
                onAddPantry={(name, category) => {
                  setPantry(prev => [...prev, { id: `p-${Date.now()}`, name, category, inStock: true }]);
                  showToast(`Added "${name}" to Kitchen`);
                }}
              />
            )}

            {view === 'plan' && (
              <PlanView
                key="plan"
                settings={settings}
                onUpdateSettings={patch => setSettings(prev => ({ ...prev, ...patch }))}
                onRebuildWeek={() => {
                  handleRebuildWeek();
                  setView('home');
                }}
              />
            )}
          </AnimatePresence>
        </div>
      </main>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} recipes={allRecipes} onSelect={openRecipe} />

      <AddFromVideoModal
        open={videoModalOpen}
        collections={collections}
        onClose={() => setVideoModalOpen(false)}
        onApproveRecipe={newRecipe => {
          setCustomRecipes(prev => [newRecipe, ...prev]);
          openRecipe(newRecipe.slug);
          showToast(`Saved "${newRecipe.title}" to Library`);
        }}
      />

      <TimerDock
        timers={timers}
        onToggle={(slug, ci) =>
          setTimers(prev => prev.map(t => (t.slug === slug && t.cellIndex === ci ? { ...t, running: !t.running } : t)))
        }
        onAddMinute={(slug, ci) =>
          setTimers(prev =>
            prev.map(t =>
              t.slug === slug && t.cellIndex === ci
                ? { ...t, totalSec: t.totalSec + 60, remainingSec: t.remainingSec + 60, finished: false, running: true }
                : t
            )
          )
        }
        onDone={(slug, ci, e) => {
          setTimers(prev => prev.filter(t => !(t.slug === slug && t.cellIndex === ci)));
          const r = bySlug[slug];
          if (r && !getProgress(r).done.includes(ci)) {
            handleTapCell(r, ci, e.clientX, e.clientY);
          }
        }}
        onDismiss={(slug, ci) => setTimers(prev => prev.filter(t => !(t.slug === slug && t.cellIndex === ci)))}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl px-5 py-3 text-[13px] font-semibold md:bottom-6"
            style={{ background: 'var(--ink)', color: 'var(--bg)', boxShadow: 'var(--shadow-card)' }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
