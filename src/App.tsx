import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ActiveTimer, AppView, CardMode, CookedLog, Recipe, RecipeProgress, ThemeId } from './types/recipe';
import { CRAFT_COCKTAILS } from './data/cocktails';
import { installTapFeedback, sound } from './lib/audio';
import {
  cancelTimerNotification,
  installAndroidBackHandler,
  scheduleTimerNotification,
  setScreenWakeLock,
  syncPlanReminders,
  syncStatusBarTheme,
} from './lib/native';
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
import { DayKey, DAYS, DEFAULT_PLAN_SETTINGS, enrichRecipe, generateWeekPlan, getNextOfficeDay, isMainCourseMeal, MealSlotType, pickComplementaryDish, PlanSettings, SlotStatus, WeekPlan } from './lib/planner';
import { computeStreakStats, dateKeyForWeekDay, toDateKey } from './lib/streaks';
import { buildCartGroceries, buildCatalog, canonicalName, DEFAULT_STOCKED, STORE_BY_ID, type Aisle, type GroceryStore } from './lib/ingredients';
import { buildPath, currentUrl, findCollectionBySlug, getIsoWeekForOffset, parseRoute, slugify } from './lib/routes';
import { YFL_CHANNEL, YFL_VIDEOS } from './data/yflVideos';
import type { Route } from './lib/routes';
import { classifyAction } from './components/Icons';
import { Sidebar } from './components/Sidebar';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { RecipeCard } from './components/RecipeCard';
import { GroceryView } from './components/GroceryView';
import { KitchenView } from './components/KitchenView';
import { CalendarView } from './components/CalendarView';
import { PlanView } from './components/PlanView';
import { TimerDock } from './components/TimerDock';
import { CommandPalette } from './components/CommandPalette';
import { AddRecipeModal } from './components/AddRecipeModal';
import { SubstitutionModal } from './components/SubstitutionModal';
import { deleteRecipeFromCloud, fetchCloudRecipes, getPasscode, PasscodeError, saveRecipeToCloud, setPasscode, syncFromNotion } from './lib/videoImport';

const LS_KEY = 'yesschef-full-v1';
const NO_RATINGS: Record<string, 'up' | 'down'> = {};

/**
 * Read saved state once, at module load. Reading inside the mount effect is unsafe: React StrictMode
 * runs effects twice in dev, and the persist effect's first write (still-default state) would be
 * read back by the second pass — wiping saved recipes and settings on every reload.
 */
const PERSISTED_STATE = (() => {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || 'null');
  } catch {
    return null;
  }
})();
const THEMES: ThemeId[] = ['atelier', 'hearth'];
const THEME_COLORS: Record<ThemeId, string> = {
  atelier: '#FFFFFF',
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
  // Initial state comes from the URL so deep links (/recipe/:slug, /library/:collection, …) work on first paint
  const [initialRoute] = useState(() => parseRoute(window.location.pathname, window.location.search));
  const [view, setView] = useState<AppView>(initialRoute.route.view);
  const [returnView, setReturnView] = useState<AppView>('home');
  const [selectedCollection, setSelectedCollection] = useState<string>('All');
  const [activeSlug, setActiveSlug] = useState<string>(initialRoute.route.slug ?? 'maharashtrian-baingan');
  const [libraryQuery, setLibraryQuery] = useState<string>(initialRoute.route.q);
  const [recipesLoaded, setRecipesLoaded] = useState(false);
  /** Collection slug from the URL waiting for collections to load */
  const pendingCollectionRef = useRef<string | null>(initialRoute.route.collection);
  /** Cook/Shop mode from the URL waiting for the recipe to load */
  const pendingModeRef = useRef<{ slug: string; mode: CardMode } | null>(
    initialRoute.route.slug ? { slug: initialRoute.route.slug, mode: initialRoute.route.mode } : null
  );
  const [progressMap, setProgressMap] = useState<Record<string, RecipeProgress>>({});
  // Ratings/likes were removed from the UI; the planner still accepts a ratings map
  const ratings = NO_RATINGS;
  const [settings, setSettings] = useState<PlanSettings>(DEFAULT_PLAN_SETTINGS);
  const [weekOffset, setWeekOffset] = useState<number>(initialRoute.route.week);
  const [weekPlans, setWeekPlans] = useState<Record<number, WeekPlan>>({});
  /** Recipes added to the shopping cart (slugs) */
  const [cart, setCart] = useState<string[]>([]);
  /** Kitchen inventory: canonical ingredient key -> on hand */
  const [kitchenStock, setKitchenStock] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(DEFAULT_STOCKED.map(k => [k, true]))
  );
  /** Ingredients the cook added to the Kitchen that no recipe uses */
  const [kitchenExtras, setKitchenExtras] = useState<Array<{ key: string; name: string; aisle: Aisle }>>([]);
  const [manualGroceries, setManualGroceries] = useState<Array<{ id: string; name: string }>>([]);
  const [checkedGroceryIds, setCheckedGroceryIds] = useState<string[]>([]);
  const [groceryStoreOverrides, setGroceryStoreOverrides] = useState<Record<string, GroceryStore>>(() => {
    const saved = PERSISTED_STATE?.groceryStoreOverrides;
    return saved && typeof saved === 'object' ? saved : {};
  });
  const [substitutions, setSubstitutions] = useState<Record<string, string>>(() => {
    const saved = PERSISTED_STATE?.substitutions;
    return saved && typeof saved === 'object' ? saved : {};
  });
  /** One-time per-recipe substitutions (cleared on card reset or cook completion) */
  const [recipeOneTimeSubs, setRecipeOneTimeSubs] = useState<Record<string, Record<string, string>>>(() => {
    const saved = PERSISTED_STATE?.recipeOneTimeSubs ?? PERSISTED_STATE?.recipeSubstitutions;
    return saved && typeof saved === 'object' ? saved : {};
  });
  /** Permanent per-recipe substitutions ("Always" for a specific recipe) */
  const [recipeAlwaysSubs, setRecipeAlwaysSubs] = useState<Record<string, Record<string, string>>>(() => {
    const saved = PERSISTED_STATE?.recipeAlwaysSubs;
    return saved && typeof saved === 'object' ? saved : {};
  });
  const [cookedLog, setCookedLog] = useState<CookedLog>(() => {
    const saved = PERSISTED_STATE?.cookedLog;
    return saved && typeof saved === 'object' ? saved : {};
  });
  const [subTarget, setSubTarget] = useState<{ ingredient: string; recipeSlug?: string; recipeTitle?: string } | null>(null);
  const [timers, setTimers] = useState<ActiveTimer[]>([]);
  const [theme, setTheme] = useState<ThemeId>('atelier');
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [cmdOpen, setCmdOpen] = useState<boolean>(initialRoute.route.modal === 'search');
  const [videoModalOpen, setVideoModalOpen] = useState<boolean>(initialRoute.route.modal === 'add');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  // Tap sound + vibration on every button, and unlock audio on the first touch (mobile browsers)
  useEffect(() => installTapFeedback(), []);

  // Load persisted state
  useEffect(() => {
    try {
      const raw = PERSISTED_STATE;
      if (raw) {
        // A recipe in the URL wins over the last-opened recipe
        if (raw.activeSlug && !initialRoute.route.slug) setActiveSlug(raw.activeSlug);
        if (raw.theme && THEMES.includes(raw.theme)) setTheme(raw.theme);
        if (raw.progressMap) setProgressMap(raw.progressMap);
        if (raw.settings) setSettings({ ...DEFAULT_PLAN_SETTINGS, ...raw.settings });
        if (raw.weekPlans) setWeekPlans(raw.weekPlans);
        if (Array.isArray(raw.cart)) setCart(raw.cart);
        if (raw.kitchenStock && typeof raw.kitchenStock === 'object') setKitchenStock(raw.kitchenStock);
        if (Array.isArray(raw.kitchenExtras)) setKitchenExtras(raw.kitchenExtras);
        // Older saves stored store-channel grocery items; only keep the hand-added ones
        if (Array.isArray(raw.manualGroceries))
          setManualGroceries(
            raw.manualGroceries
              .filter((m: { id?: string; name?: string }) => m?.name && m.id !== 'man-croissant')
              .map((m: { id: string; name: string }) => ({ id: m.id, name: m.name }))
          );
        if (Array.isArray(raw.checkedGroceryIds)) setCheckedGroceryIds(raw.checkedGroceryIds);
        if (raw.groceryStoreOverrides && typeof raw.groceryStoreOverrides === 'object') setGroceryStoreOverrides(raw.groceryStoreOverrides);
        if (raw.substitutions && typeof raw.substitutions === 'object') setSubstitutions(raw.substitutions);
        if (raw.recipeOneTimeSubs && typeof raw.recipeOneTimeSubs === 'object') setRecipeOneTimeSubs(raw.recipeOneTimeSubs);
        else if (raw.recipeSubstitutions && typeof raw.recipeSubstitutions === 'object') setRecipeOneTimeSubs(raw.recipeSubstitutions);
        if (raw.recipeAlwaysSubs && typeof raw.recipeAlwaysSubs === 'object') setRecipeAlwaysSubs(raw.recipeAlwaysSubs);
        if (raw.cookedLog && typeof raw.cookedLog === 'object') setCookedLog(raw.cookedLog);
        if (Array.isArray(raw.customRecipes)) setCustomRecipes(raw.customRecipes);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.getElementById('themeColorMeta')?.setAttribute('content', THEME_COLORS[theme]);
    syncStatusBarTheme(theme);
  }, [theme]);

  // Keep Android reminders synced with Plan settings (cooking days + office-lunch packing)
  useEffect(() => {
    void syncPlanReminders(settings.cookingDays, settings.officeDays);
  }, [settings.cookingDays, settings.officeDays]);

  useEffect(() => {
    try {
      localStorage.setItem(
        LS_KEY,
        JSON.stringify({
          activeSlug,
          theme,
          progressMap,
          settings,
          weekPlans,
          cart,
          kitchenStock,
          kitchenExtras,
          manualGroceries,
          checkedGroceryIds,
          groceryStoreOverrides,
          substitutions,
          recipeOneTimeSubs,
          recipeAlwaysSubs,
          cookedLog,
          customRecipes,
        })
      );
    } catch {
      // ignore
    }
  }, [activeSlug, theme, progressMap, settings, weekPlans, cart, kitchenStock, kitchenExtras, manualGroceries, checkedGroceryIds, groceryStoreOverrides, substitutions, recipeOneTimeSubs, recipeAlwaysSubs, cookedLog, customRecipes]);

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
        }
      })
      .catch(() => {})
      .finally(() => setRecipesLoaded(true));
  }, []);

  const allRecipes = useMemo(
    () =>
      // Cloud recipes override built-ins with the same slug (e.g. a built-in recipe edited in Notion)
      [...customRecipes, ...recipes.filter(r => !customRecipes.some(c => c.slug === r.slug))].map(r => {
        // Link recipes to their Your Food Lab video (photo + embedded video on the recipe page)
        const yfl = YFL_VIDEOS[r.slug];
        if (r.source || !yfl) return r;
        return {
          ...r,
          source: {
            type: 'youtube' as const,
            videoId: yfl.videoId,
            url: `https://www.youtube.com/watch?v=${yfl.videoId}`,
            title: yfl.title,
            channel: YFL_CHANNEL.name,
            thumbnail: `https://i.ytimg.com/vi/${yfl.videoId}/maxresdefault.jpg`,
            isShort: false,
            importedAt: '',
          },
        };
      }),
    [customRecipes, recipes]
  );

  const existingSlugs = useMemo(() => new Set(allRecipes.map(r => r.slug)), [allRecipes]);

  /* ---------- Cloud library sync (Vercel Blob via /api/recipes) ---------- */
  const [cloudReady, setCloudReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    fetchCloudRecipes()
      .then(async cloud => {
        if (cancelled) return;
        const cloudSlugs = new Set(cloud.map(r => r.slug));
        // Recipes added before cloud sync existed (or while offline) live only in this browser — upload them
        const localOnly = (PERSISTED_STATE?.customRecipes ?? []).filter(
          (r: Recipe) => r && !cloudSlugs.has(r.slug) && !r.cloud
        ) as Recipe[];
        const uploaded: Recipe[] = [];
        if (localOnly.length && getPasscode()) {
          for (const r of localOnly) {
            try {
              uploaded.push(await saveRecipeToCloud(r));
            } catch {
              /* keep it local; we'll try again next load */
            }
          }
        }
        const uploadedSlugs = new Set(uploaded.map(r => r.slug));
        setCustomRecipes([...cloud, ...uploaded, ...localOnly.filter(r => !uploadedSlugs.has(r.slug))]);
        setCloudReady(true);
      })
      .catch(() => setCloudReady(true)); // offline / API down: keep the local copy
    return () => {
      cancelled = true;
    };
  }, []);

  /* ---------- Notion sync ---------- */
  const [notionSyncing, setNotionSyncing] = useState(false);
  const runNotionSync = useCallback(
    async (manual: boolean) => {
      if (notionSyncing) return;
      if (!manual && !getPasscode()) return;
      setNotionSyncing(true);
      try {
        let res;
        try {
          res = await syncFromNotion();
        } catch (e) {
          if (e instanceof PasscodeError && manual) {
            const code = window.prompt("Enter your Shef's Kitchen passcode to sync from Notion");
            if (!code) return;
            setPasscode(code);
            res = await syncFromNotion();
          } else throw e;
        }
        try {
          localStorage.setItem('yesschef-notion-sync-at', String(Date.now()));
        } catch {
          /* ignore */
        }
        const cloud = await fetchCloudRecipes();
        const cloudSlugs = new Set(cloud.map(r => r.slug));
        setCustomRecipes(prev => [...cloud, ...prev.filter(r => !r.cloud && !cloudSlugs.has(r.slug))]);
        const names = (l: string[]) => (l.length > 3 ? `${l.slice(0, 3).join(', ')} +${l.length - 3}` : l.join(', '));
        const parts = [
          res.added.length ? `added ${names(res.added)}` : '',
          res.updated.length ? `updated ${names(res.updated)}` : '',
          res.pending.length ? `${res.pending.length} more next time` : '',
        ].filter(Boolean);
        if (manual || parts.length) showToast(parts.length ? `Notion: ${parts.join(' · ')}` : 'Notion: everything is up to date');
        // Show where they went: new recipes sit in the "Recently added" shelf at the top of the Library
        if (manual && (res.added.length || res.updated.length)) {
          setSelectedCollection('All');
          setLibraryQuery('');
          setView('library');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } catch (e) {
        if (manual) showToast(e instanceof Error ? `Notion sync failed: ${e.message}` : 'Notion sync failed');
      } finally {
        setNotionSyncing(false);
      }
    },
    [notionSyncing, showToast]
  );
  // Quietly check Notion when the app opens (at most once an hour, only on devices with the passcode)
  useEffect(() => {
    if (!cloudReady) return;
    const last = Number(localStorage.getItem('yesschef-notion-sync-at') || 0);
    if (Date.now() - last > 60 * 60 * 1000) void runNotionSync(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudReady]);

  const deleteCustomRecipe = useCallback(
    async (recipe: Recipe) => {
      if (!window.confirm(`Delete "${recipe.title}" from your library? This can't be undone.`)) return;
      const run = async () => {
        if (recipe.cloud) await deleteRecipeFromCloud(recipe.slug);
      };
      try {
        await run();
      } catch (e) {
        if (e instanceof PasscodeError) {
          const code = window.prompt("Enter your Shef's Kitchen passcode to delete this recipe");
          if (!code) return;
          setPasscode(code);
          try {
            await run();
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Could not delete');
            return;
          }
        } else {
          showToast(e instanceof Error ? e.message : 'Could not delete');
          return;
        }
      }
      setCustomRecipes(prev => prev.filter(r => r.slug !== recipe.slug));
      setView('library');
      showToast(`Deleted "${recipe.title}"`);
    },
    [showToast]
  );
  const customSlugs = useMemo(() => new Set(customRecipes.map(r => r.slug)), [customRecipes]);

  const bySlug = useMemo(() => {
    const map: Record<string, Recipe> = {};
    allRecipes.forEach(r => {
      map[r.slug] = r;
    });
    return map;
  }, [allRecipes]);

  // Auto-seed current week plan once recipes load, and auto-heal cached plans that contain
  // non-meal items (snacks, desserts, vadas, chutneys, cocktails, brunch) in unlocked planned slots.
  useEffect(() => {
    if (allRecipes.length < 10) return;
    setWeekPlans(prev => {
      const existing = prev[weekOffset];
      if (!existing) {
        return {
          ...prev,
          [weekOffset]: generateWeekPlan(allRecipes, settings, ratings, weekOffset),
        };
      }
      const missingMorning = existing.days.some(d => !d.slots.morning);
      const hasInvalidMeal = existing.days.some(d =>
        (['lunch', 'dinner'] as const).some(sk => {
          const slot = d.slots[sk];
          if (slot.locked || slot.status !== 'planned' || !slot.recipeSlug) return false;
          const r = bySlug[slot.recipeSlug];
          return r ? !isMainCourseMeal(r) : false;
        })
      );
      if (!hasInvalidMeal && !missingMorning) return prev;
      if (missingMorning && !hasInvalidMeal) {
        const fresh = generateWeekPlan(allRecipes, settings, ratings, weekOffset);
        return {
          ...prev,
          [weekOffset]: {
            ...existing,
            days: existing.days.map((d, idx) => ({
              ...d,
              slots: {
                morning: d.slots.morning || fresh.days[idx]?.slots.morning,
                ...d.slots,
              },
            })),
          },
        };
      }
      return {
        ...prev,
        [weekOffset]: generateWeekPlan(allRecipes, settings, ratings, weekOffset, existing),
      };
    });
  }, [allRecipes, bySlug, weekOffset, settings, ratings]);

  const currentPlan = useMemo(() => {
    return weekPlans[weekOffset] || generateWeekPlan(allRecipes, settings, ratings, weekOffset);
  }, [weekPlans, weekOffset, allRecipes, settings, ratings]);

  /* ---------- Cart → Groceries, Kitchen catalog ---------- */
  const inKitchen = useCallback((key: string) => !!kitchenStock[key], [kitchenStock]);
  const groceryItems = useMemo(
    () => buildCartGroceries(cart, bySlug, manualGroceries, groceryStoreOverrides),
    [cart, bySlug, manualGroceries, groceryStoreOverrides]
  );
  const checkedSet = useMemo(() => new Set(checkedGroceryIds), [checkedGroceryIds]);
  const groceryRemaining = useMemo(
    () => groceryItems.filter(i => !checkedSet.has(i.key) && (i.manual || !inKitchen(i.key))).length,
    [groceryItems, checkedSet, inKitchen]
  );
  const catalog = useMemo(() => {
    const base = buildCatalog(allRecipes);
    const keys = new Set(base.map(c => c.key));
    return [...base, ...kitchenExtras.filter(e => !keys.has(e.key)).map(e => ({ ...e, uses: 0 }))].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [allRecipes, kitchenExtras]);
  const cartSet = useMemo(() => new Set(cart), [cart]);
  const weekDinnerSlugs = useMemo(
    () =>
      [...new Set(currentPlan.days.map(d => d.slots.dinner).filter(s => s.recipeSlug && s.status !== 'eat-out' && s.status !== 'away').map(s => s.recipeSlug!))],
    [currentPlan]
  );
  const toggleCart = useCallback(
    (slug: string) => {
      const recipe = bySlug[slug];
      setCart(prev => {
        const has = prev.includes(slug);
        showToast(has ? `Removed ${recipe?.title ?? 'recipe'} from cart` : `Added ${recipe?.title ?? 'recipe'} to cart`);
        return has ? prev.filter(s => s !== slug) : [...prev, slug];
      });
    },
    [bySlug, showToast]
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

  // Keep screen awake while in Cook Mode or while a timer is running
  useEffect(() => {
    void setScreenWakeLock(view === 'cook' || hasRunningTimer);
    return () => {
      void setScreenWakeLock(false);
    };
  }, [view, hasRunningTimer]);

  // Android hardware / gesture Back button: close modals -> exit cook -> return Home -> exit app
  useEffect(() => {
    return installAndroidBackHandler(() => {
      if (subTarget) {
        setSubTarget(null);
        return true;
      }
      if (cmdOpen) {
        setCmdOpen(false);
        return true;
      }
      if (videoModalOpen) {
        setVideoModalOpen(false);
        return true;
      }
      if (view === 'cook') {
        setView(returnView);
        return true;
      }
      if (view !== 'home') {
        setView('home');
        return true;
      }
      return false;
    });
  }, [subTarget, cmdOpen, videoModalOpen, view, returnView]);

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
    setView(cur => {
      if (cur !== 'cook') setReturnView(cur);
      return 'cook';
    });
    setActiveSlug(slug);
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
    (day: DayKey, slotType: MealSlotType, targetSlug?: string, customText?: string) => {
      if (customText !== undefined) {
        const trimmed = customText.trim();
        setWeekPlans(prev => {
          const base = prev[weekOffset] || currentPlan;
          const nextDays = base.days.map(d =>
            d.day === day
              ? {
                  ...d,
                  slots: {
                    ...d.slots,
                    [slotType]: {
                      type: slotType,
                      recipeSlug: null,
                      freeText: trimmed || undefined,
                      status: 'planned' as SlotStatus,
                      locked: false,
                    },
                  },
                }
              : d
          );
          return { ...prev, [weekOffset]: { ...base, days: nextDays } };
        });
        showToast(trimmed ? `Set ${day} ${slotType} to ${trimmed}` : `Cleared ${day} ${slotType}`);
        return;
      }

      const cur = weekPlans[weekOffset] || currentPlan;
      let pick: Recipe | undefined;
      if (targetSlug) {
        pick = bySlug[targetSlug];
      } else {
        pick = pickComplementaryDish(cur, day, slotType, allRecipes, bySlug, settings) ?? undefined;
      }
      if (!pick) return;
      const nextOfficeDay = slotType === 'dinner' ? getNextOfficeDay(day, settings.officeDays) : null;
      setWeekPlans(prev => {
        const base = prev[weekOffset] || currentPlan;
        const nextDays = base.days.map(d => {
          if (d.day === day) {
            return {
              ...d,
              slots: {
                ...d.slots,
                [slotType]: { type: slotType, recipeSlug: pick!.slug, freeText: undefined, status: 'planned' as SlotStatus, locked: false },
              },
            };
          }
          // Keep next day's office lunch synced with the previous night's cook-once-pack-for-office dinner
          if (nextOfficeDay && d.day === nextOfficeDay && !d.slots.lunch.locked) {
            return {
              ...d,
              slots: {
                ...d.slots,
                lunch: {
                  type: 'lunch' as const,
                  recipeSlug: pick!.slug,
                  freeText: undefined,
                  status: 'office-lunch' as SlotStatus,
                  isWorkMealLeftover: true,
                },
              },
            };
          }
          return d;
        });
        return { ...prev, [weekOffset]: { ...base, days: nextDays } };
      });
      showToast(
        nextOfficeDay
          ? `Swapped ${day} dinner & ${nextOfficeDay} office lunch to ${pick.title}`
          : `Swapped ${day} ${slotType} to ${pick.title}`
      );
    },
    [allRecipes, bySlug, settings, weekPlans, weekOffset, currentPlan, showToast]
  );

  const handleToggleLock = useCallback(
    (day: DayKey, slotType: MealSlotType) => {
      setWeekPlans(prev => {
        const cur = prev[weekOffset] || currentPlan;
        const nextDays = cur.days.map(d => {
          if (d.day !== day) return d;
          const prevSlot = d.slots[slotType] || { type: slotType, recipeSlug: null, status: 'planned' as SlotStatus };
          return { ...d, slots: { ...d.slots, [slotType]: { ...prevSlot, locked: !prevSlot.locked } } };
        });
        return { ...prev, [weekOffset]: { ...cur, days: nextDays } };
      });
    },
    [weekOffset, currentPlan]
  );

  const streakStats = useMemo(() => computeStreakStats(cookedLog), [cookedLog]);

  const logCookedDish = useCallback(
    (dateKey: string, recipe: Recipe, silent = false) => {
      setCookedLog(prev => {
        const list = prev[dateKey] || [];
        if (list.some(e => e.slug === recipe.slug)) return prev;
        const next: CookedLog = {
          ...prev,
          [dateKey]: [{ slug: recipe.slug, title: recipe.title, cookedAt: new Date().toISOString() }, ...list],
        };
        if (!silent) {
          const prevStats = computeStreakStats(prev);
          const nextStats = computeStreakStats(next);
          const newlyUnlocked = nextStats.badges.find(
            (b, i) => b.unlocked && !prevStats.badges[i]?.unlocked
          );
          if (newlyUnlocked) {
            sound.dishComplete();
            showToast(`${newlyUnlocked.emoji} Reward unlocked: ${newlyUnlocked.label}!`);
          } else {
            sound.stepDone(Math.min(6, Math.max(1, nextStats.currentStreak)));
            showToast(`Marked ${recipe.title} cooked · ${nextStats.currentStreak}-day streak!`);
          }
        }
        return next;
      });
      // Clear any one-time substitutions for this recipe now that the cook is done
      setRecipeOneTimeSubs(prev => {
        if (!prev[recipe.slug]) return prev;
        const next = { ...prev };
        delete next[recipe.slug];
        return next;
      });
    },
    [showToast]
  );

  const removeCookedDish = useCallback(
    (dateKey: string, slug: string) => {
      setCookedLog(prev => {
        const list = (prev[dateKey] || []).filter(e => e.slug !== slug);
        const next = { ...prev };
        if (list.length) next[dateKey] = list;
        else delete next[dateKey];
        return next;
      });
    },
    []
  );

  const handleSetSlotStatus = useCallback(
    (day: DayKey, slotType: MealSlotType, status: SlotStatus) => {
      const cur = weekPlans[weekOffset] || currentPlan;
      const dayIdx = DAYS.indexOf(day);
      const slot = cur.days[dayIdx]?.slots[slotType];
      const r = slot?.recipeSlug ? bySlug[slot.recipeSlug] : undefined;
      if (r && dayIdx >= 0) {
        const dateKey = dateKeyForWeekDay(weekOffset, dayIdx);
        if (status === 'cooked') logCookedDish(dateKey, r);
        else removeCookedDish(dateKey, r.slug);
      }
      setWeekPlans(prev => {
        const base = prev[weekOffset] || currentPlan;
        const nextDays = base.days.map(d => {
          if (d.day !== day) return d;
          const prevSlot = d.slots[slotType] || { type: slotType, recipeSlug: null, status: 'planned' as SlotStatus };
          return {
            ...d,
            slots: {
              ...d.slots,
              [slotType]: {
                ...prevSlot,
                status,
                freeText: status === 'eat-out' ? (prevSlot.freeText || 'Buy from outside') : prevSlot.freeText,
              },
            },
          };
        });
        return { ...prev, [weekOffset]: { ...base, days: nextDays } };
      });
    },
    [weekPlans, weekOffset, currentPlan, bySlug, logCookedDish, removeCookedDish]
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
          logCookedDish(toDateKey(new Date()), r, true);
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
      const timerKey = `${r.slug}:${ci}`;
      setTimers(prev => {
        const idx = prev.findIndex(t => t.slug === r.slug && t.cellIndex === ci);
        if (idx === -1) {
          sound.timerStart();
          showToast(`Timer started: ${c.timer || 5} min for "${c.label}"`);
          void scheduleTimerNotification(timerKey, r.title, c.label, totalSec);
          return [...prev, { slug: r.slug, cellIndex: ci, recipeTitle: r.title, stepLabel: c.label, totalSec, remainingSec: totalSec, running: true, finished: false }];
        }
        const willRun = !prev[idx].running;
        if (willRun) {
          sound.timerStart();
          void scheduleTimerNotification(timerKey, r.title, c.label, prev[idx].remainingSec);
        } else {
          sound.undo();
          void cancelTimerNotification(timerKey);
        }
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

  /* ===================== URL routing ===================== */

  // Apply a parsed route to app state (used for back/forward navigation)
  const applyRoute = useCallback(
    (route: Route) => {
      setView(route.view);
      setCmdOpen(route.modal === 'search');
      setVideoModalOpen(route.modal === 'add');
      if (route.view === 'home') setWeekOffset(route.week);
      if (route.view === 'library') {
        setLibraryQuery(route.q);
        if (!route.collection) {
          pendingCollectionRef.current = null;
          setSelectedCollection('All');
        } else {
          const name = findCollectionBySlug(collections, route.collection);
          if (name) {
            pendingCollectionRef.current = null;
            setSelectedCollection(name);
          } else {
            pendingCollectionRef.current = route.collection;
          }
        }
      }
      if (route.view === 'cook' && route.slug) {
        setActiveSlug(route.slug);
        pendingModeRef.current = { slug: route.slug, mode: route.mode };
      }
    },
    [collections]
  );

  // Unknown URL on first load
  useEffect(() => {
    if (initialRoute.notFound) showToast('Page not found — showing Home');
  }, [initialRoute.notFound, showToast]);

  // Back / forward buttons
  useEffect(() => {
    const onPop = () => applyRoute(parseRoute(window.location.pathname, window.location.search).route);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [applyRoute]);

  // Resolve a collection slug from the URL once collections are known
  useEffect(() => {
    const pending = pendingCollectionRef.current;
    if (!pending) return;
    const name = findCollectionBySlug(collections, pending);
    if (name) {
      pendingCollectionRef.current = null;
      setSelectedCollection(name);
      setRouteTick(t => t + 1);
    } else if (recipesLoaded) {
      pendingCollectionRef.current = null;
      setSelectedCollection('All');
      setRouteTick(t => t + 1);
      showToast('Collection not found');
    }
  }, [collections, recipesLoaded, showToast]);

  // Recipe from the URL that doesn't exist
  const activeSlugMissing = view === 'cook' && !bySlug[activeSlug];
  useEffect(() => {
    if (activeSlugMissing && recipesLoaded && cloudReady) {
      pendingModeRef.current = null;
      setView('library');
      showToast('Recipe not found');
    }
  }, [activeSlugMissing, recipesLoaded, cloudReady, showToast]);

  // Keep the URL in sync with app state
  const routeUrl = buildPath({
    view,
    week: weekOffset,
    collection: selectedCollection === 'All' ? null : slugify(selectedCollection),
    q: libraryQuery,
    slug: activeSlug,
    mode: activeProgress?.mode ?? 'cook',
    modal: cmdOpen ? 'search' : videoModalOpen ? 'add' : null,
  });
  const lastUrlRef = useRef<string | null>(null);
  const [routeTick, setRouteTick] = useState(0);
  useEffect(() => {
    // Wait until URL-provided data has resolved, otherwise we'd overwrite the deep link
    if (pendingCollectionRef.current || pendingModeRef.current) return;
    if (view === 'cook' && !bySlug[activeSlug]) return;
    const prev = lastUrlRef.current;
    lastUrlRef.current = routeUrl;
    if (routeUrl === currentUrl()) return;
    // First write canonicalizes aliases; search typing shouldn't flood history
    const onlyQueryChanged =
      prev !== null && prev.split('?')[0] === routeUrl.split('?')[0] && view === 'library';
    if (prev === null || onlyQueryChanged) window.history.replaceState(null, '', routeUrl);
    else window.history.pushState(null, '', routeUrl);
  }, [routeUrl, view, bySlug, activeSlug, routeTick]);

  // Apply Cook/Shop mode from the URL once the recipe is available (declared after the sync effect on purpose)
  useEffect(() => {
    const pending = pendingModeRef.current;
    if (!pending) return;
    const r = bySlug[pending.slug];
    if (!r) return;
    pendingModeRef.current = null;
    if (getProgress(r).mode !== pending.mode) updateProgress(r, p => ({ ...p, mode: pending.mode }));
    setRouteTick(t => t + 1);
  }, [bySlug, activeSlug, getProgress, updateProgress]);

  // Page titles
  useEffect(() => {
    const titles: Record<AppView, string> = {
      home: weekOffset ? `Week ${getIsoWeekForOffset(weekOffset)}` : 'This week',
      library: selectedCollection === 'All' ? 'Library' : selectedCollection,
      calendar: 'Calendar',
      cook: bySlug[activeSlug]?.title ?? 'Recipe',
      grocery: 'Groceries',
      kitchen: 'Kitchen',
      plan: 'Plan settings',
    };
    document.title = `${titles[view]} · Shef's Kitchen`;
  }, [view, weekOffset, selectedCollection, bySlug, activeSlug]);

  // Changes when the user moves to a different page (not on in-page filtering), drives the page transition
  const pageKey = view === 'cook' ? `cook-${activeSlug}` : view;

  return (
    <div className="min-h-dvh lg:flex">
      <Sidebar
        view={view}
        onViewChange={setView}
        collections={collections}
        countsByCollection={countsByCollection}
        selectedCollection={selectedCollection}
        onSelectCollection={setSelectedCollection}
        totalCount={allRecipes.length}
        groceryRemaining={groceryRemaining}
        currentStreak={streakStats.currentStreak}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(c => !c)}
        soundOn={soundOn}
        onToggleSound={() => {
          const next = !soundOn;
          sound.enabled = next;
          setSoundOn(next);
          showToast(next ? 'Sound & vibration on' : 'Sound & vibration off');
          if (next) sound.stepDone(2);
        }}
        theme={theme}
        onCycleTheme={() => {
          const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
          setTheme(next);
          showToast(`Theme: ${next === 'atelier' ? 'Light' : 'Dark'}`);
        }}
        onOpenCmd={() => setCmdOpen(true)}
        onOpenAddVideo={() => setVideoModalOpen(true)}
        hrefForView={v => (v === 'cook' ? buildPath({ view: 'cook', slug: activeSlug }) : buildPath({ view: v }))}
      />

      <main className={`relative min-w-0 flex-1 ${view === 'cook' ? 'px-2.5 pt-4 sm:px-8 sm:pt-8' : 'px-4 pt-6 sm:px-8 sm:pt-8'}`}>
        <div key={`page-${pageKey}`} className="ai-page-enter mx-auto max-w-[1200px]">
          <AnimatePresence mode="wait">
            {view === 'home' && (
              <HomeView
                key={`home-${weekOffset}`}
                cartSlugs={cartSet}
                onToggleCart={toggleCart}
                plan={currentPlan}
                settings={settings}
                recipes={allRecipes}
                collections={collections}
                bySlug={bySlug}
                onShiftWeek={d => setWeekOffset(w => w + d)}
                onRebuildWeek={handleRebuildWeek}
                onSwapSlot={handleSwapSlot}
                onToggleLock={handleToggleLock}
                onSetSlotStatus={handleSetSlotStatus}
                onOpenRecipe={openRecipe}
                onJumpToCollection={col => {
                  setSelectedCollection(col);
                  setView('library');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onUpdateNotes={notes => setWeekPlans(prev => ({ ...prev, [weekOffset]: { ...currentPlan, notes } }))}
                onGoGrocery={() => setView('grocery')}
                inKitchen={inKitchen}
              />
            )}

            {view === 'library' && (
              <LibraryView
                key="library"
                recipes={allRecipes}
                collections={collections}
                selectedCollection={selectedCollection}
                onSelectCollection={setSelectedCollection}
                query={libraryQuery}
                onSyncNotion={() => void runNotionSync(true)}
                notionSyncing={notionSyncing}
                cartSlugs={cartSet}
                onToggleCart={toggleCart}
                recentlyAdded={[...customRecipes].sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')))}
                onQueryChange={setLibraryQuery}
                progressMap={progressMap}
                onOpenRecipe={openRecipe}
              />
            )}

            {view === 'cook' && !bySlug[activeSlug] && (
              <div key="cook-loading" className="py-24 text-center text-[14px]" style={{ color: 'var(--ink-3)' }}>
                Loading recipe…
              </div>
            )}

            {view === 'cook' && bySlug[activeSlug] && activeRecipe && activeProgress && (
              <RecipeCard
                key={`cook-${activeRecipe.slug}`}
                recipe={activeRecipe}
                progress={activeProgress}
                timers={activeRecipeTimers}
                onBackToLibrary={() => setView(returnView)}
                backLabel={
                  returnView === 'library'
                    ? selectedCollection !== 'All'
                      ? `Back to ${selectedCollection}`
                      : 'Back to Library'
                    : returnView === 'calendar'
                      ? 'Back to Calendar'
                      : returnView === 'grocery'
                        ? 'Back to Groceries'
                        : 'Back to Home'
                }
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
                onDelete={customSlugs.has(activeRecipe.slug) ? () => void deleteCustomRecipe(activeRecipe) : undefined}
                inCart={cartSet.has(activeRecipe.slug)}
                onToggleCart={() => toggleCart(activeRecipe.slug)}
                onGoToCart={() => setView('grocery')}
                substitutions={{
                  ...substitutions,
                  ...(recipeAlwaysSubs[activeRecipe.slug] || {}),
                  ...(recipeOneTimeSubs[activeRecipe.slug] || {}),
                }}
                onOpenSubstitutions={ing =>
                  setSubTarget({ ingredient: ing, recipeSlug: activeRecipe.slug, recipeTitle: activeRecipe.title })
                }
                onMarkCooked={() => logCookedDish(toDateKey(new Date()), activeRecipe)}
                onReset={() => {
                  updateProgress(activeRecipe, p => ({ ...p, done: [], shop: [], streak: 0, pts: 0, prevUnlocked: false }));
                  setTimers(prev => prev.filter(t => t.slug !== activeRecipe.slug));
                  setRecipeOneTimeSubs(prev => {
                    if (!prev[activeRecipe.slug]) return prev;
                    const next = { ...prev };
                    delete next[activeRecipe.slug];
                    return next;
                  });
                  showToast('Card reset');
                }}
                onNextRecipe={() => {
                  const idx = allRecipes.findIndex(x => x.slug === activeRecipe.slug);
                  openRecipe(allRecipes[(idx + 1) % allRecipes.length].slug);
                }}
              />
            )}

            {view === 'calendar' && (
              <CalendarView
                key="calendar"
                cookedLog={cookedLog}
                recipes={allRecipes}
                bySlug={bySlug}
                weekPlans={weekPlans}
                settings={settings}
                onLogCooked={(dateKey, r) => logCookedDish(dateKey, r)}
                onRemoveCooked={removeCookedDish}
                onOpenRecipe={openRecipe}
              />
            )}

            {view === 'grocery' && (
              <GroceryView
                key="grocery"
                items={groceryItems}
                cartRecipes={cart.map(slug => bySlug[slug]).filter(Boolean)}
                checked={checkedSet}
                inKitchen={inKitchen}
                onToggleCheck={key =>
                  setCheckedGroceryIds(prev => (prev.includes(key) ? prev.filter(x => x !== key) : [...prev, key]))
                }
                onAddManual={(name, store) => {
                  setManualGroceries(prev => [...prev, { id: `man-${Date.now()}`, name }]);
                  if (store) {
                    const key = canonicalName(name) || name.toLowerCase().trim();
                    setGroceryStoreOverrides(prev => ({ ...prev, [key]: store }));
                    showToast(`Added "${name}" to ${STORE_BY_ID[store].label}`);
                  } else {
                    showToast(`Added "${name}"`);
                  }
                }}
                onMoveStore={(key, name, store) => {
                  setGroceryStoreOverrides(prev => ({ ...prev, [key]: store }));
                  showToast(`Moved "${name}" to ${STORE_BY_ID[store].label}`);
                }}
                onRemoveManual={key =>
                  setManualGroceries(prev => prev.filter(m => (canonicalName(m.name) || m.name.toLowerCase().trim()) !== key))
                }
                onRemoveFromCart={slug => setCart(prev => prev.filter(s => s !== slug))}
                onOpenRecipe={openRecipe}
                onClearCart={() => {
                  setCart([]);
                  setManualGroceries([]);
                  setCheckedGroceryIds([]);
                  showToast('Cart cleared');
                }}
                weekDinnerCount={weekDinnerSlugs.length}
                recipeDaysBySlug={(() => {
                  const map: Record<string, string[]> = {};
                  if (currentPlan) {
                    for (const d of currentPlan.days) {
                      for (const sl of [d.slots.morning, d.slots.lunch, d.slots.dinner]) {
                        const slug = sl?.recipeSlug;
                        if (slug) {
                          if (!map[slug]?.includes(d.day)) {
                            map[slug] = [...(map[slug] || []), d.day];
                          }
                        }
                      }
                    }
                  }
                  return map;
                })()}
                onAddWeekToCart={() => {
                  setCart(prev => [...new Set([...prev, ...weekDinnerSlugs])]);
                  showToast(`Added ${weekDinnerSlugs.length} dinners to cart`);
                }}
                substitutions={{
                  ...substitutions,
                  ...Object.assign(
                    {},
                    ...cart.map(slug => ({
                      ...(recipeAlwaysSubs[slug] || {}),
                      ...(recipeOneTimeSubs[slug] || {}),
                    }))
                  ),
                }}
                onOpenSubstitutions={ing => setSubTarget({ ingredient: ing })}
              />
            )}

            {view === 'kitchen' && (
              <KitchenView
                key="kitchen"
                catalog={catalog}
                inStock={inKitchen}
                onToggleStock={key => setKitchenStock(prev => ({ ...prev, [key]: !prev[key] }))}
                onSetMany={(keys, stocked) => setKitchenStock(prev => ({ ...prev, ...Object.fromEntries(keys.map(k => [k, stocked])) }))}
                onAddItem={(name, aisle) => {
                  const key = canonicalName(name) || name.toLowerCase().trim();
                  setKitchenExtras(prev => (prev.some(e => e.key === key) ? prev : [...prev, { key, name, aisle }]));
                  setKitchenStock(prev => ({ ...prev, [key]: true }));
                  showToast(`Added "${name}" to Kitchen`);
                }}
                substitutions={substitutions}
                onOpenSubstitutions={ing => setSubTarget({ ingredient: ing })}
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

      <AddRecipeModal
        open={videoModalOpen}
        collections={collections}
        existingSlugs={existingSlugs}
        onClose={() => setVideoModalOpen(false)}
        onSaved={newRecipe => {
          setCustomRecipes(prev => [newRecipe, ...prev.filter(r => r.slug !== newRecipe.slug)]);
          openRecipe(newRecipe.slug);
          showToast(`Saved "${newRecipe.title}" to ${newRecipe.collections[0] || 'your library'}`);
        }}
      />

      <SubstitutionModal
        ingredient={subTarget?.ingredient || null}
        recipeTitle={subTarget?.recipeTitle || null}
        selectedReplacement={(() => {
          if (!subTarget) return null;
          const key = canonicalName(subTarget.ingredient) || subTarget.ingredient.toLowerCase().trim();
          const slug = subTarget.recipeSlug;
          if (slug) {
            return recipeOneTimeSubs[slug]?.[key] ?? recipeAlwaysSubs[slug]?.[key] ?? substitutions[key] ?? null;
          }
          return substitutions[key] ?? null;
        })()}
        activeScope={(() => {
          if (!subTarget) return null;
          const key = canonicalName(subTarget.ingredient) || subTarget.ingredient.toLowerCase().trim();
          const slug = subTarget.recipeSlug;
          if (slug) {
            if (recipeOneTimeSubs[slug]?.[key]) return 'one-time';
            if (recipeAlwaysSubs[slug]?.[key]) return 'recipe-always';
            if (substitutions[key]) return 'all-always';
            return null;
          }
          return substitutions[key] ? 'all-always' : null;
        })()}
        inKitchen={inKitchen}
        onSelect={(replacement, scope) => {
          if (!subTarget) return;
          const key = canonicalName(subTarget.ingredient) || subTarget.ingredient.toLowerCase().trim();
          const slug = subTarget.recipeSlug;

          const removeFromMap = (
            setter: React.Dispatch<React.SetStateAction<Record<string, Record<string, string>>>>,
            targetSlug: string
          ) => {
            setter(prev => {
              if (!prev[targetSlug]?.[key]) return prev;
              const copy = { ...prev[targetSlug] };
              delete copy[key];
              const next = { ...prev };
              if (Object.keys(copy).length === 0) delete next[targetSlug];
              else next[targetSlug] = copy;
              return next;
            });
          };

          if (!replacement) {
            if (slug) {
              const hadRecipeSub = Boolean(recipeOneTimeSubs[slug]?.[key] || recipeAlwaysSubs[slug]?.[key]);
              removeFromMap(setRecipeOneTimeSubs, slug);
              removeFromMap(setRecipeAlwaysSubs, slug);
              if (!hadRecipeSub && substitutions[key]) {
                setSubstitutions(prev => {
                  const next = { ...prev };
                  delete next[key];
                  return next;
                });
              }
            } else if (substitutions[key]) {
              setSubstitutions(prev => {
                const next = { ...prev };
                delete next[key];
                return next;
              });
            }
            showToast('Reset to original ingredient');
            return;
          }

          if (scope === 'one-time' && slug) {
            setRecipeOneTimeSubs(prev => ({
              ...prev,
              [slug]: { ...(prev[slug] || {}), [key]: replacement },
            }));
            removeFromMap(setRecipeAlwaysSubs, slug);
            showToast(`Replaced with ${replacement} (one time)`);
          } else if (scope === 'recipe-always' && slug) {
            setRecipeAlwaysSubs(prev => ({
              ...prev,
              [slug]: { ...(prev[slug] || {}), [key]: replacement },
            }));
            removeFromMap(setRecipeOneTimeSubs, slug);
            showToast(`Always use ${replacement} for this recipe`);
          } else {
            setSubstitutions(prev => ({ ...prev, [key]: replacement }));
            if (slug) {
              removeFromMap(setRecipeOneTimeSubs, slug);
              removeFromMap(setRecipeAlwaysSubs, slug);
            }
            showToast(`Always use ${replacement} for all recipes`);
          }
        }}
        onClose={() => setSubTarget(null)}
      />

      <TimerDock
        timers={timers}
        onToggle={(slug, ci) =>
          setTimers(prev =>
            prev.map(t => {
              if (t.slug !== slug || t.cellIndex !== ci) return t;
              const willRun = !t.running;
              if (willRun) void scheduleTimerNotification(`${slug}:${ci}`, t.recipeTitle, t.stepLabel, t.remainingSec);
              else void cancelTimerNotification(`${slug}:${ci}`);
              return { ...t, running: willRun };
            })
          )
        }
        onAddMinute={(slug, ci) =>
          setTimers(prev =>
            prev.map(t => {
              if (t.slug !== slug || t.cellIndex !== ci) return t;
              const nextSec = t.remainingSec + 60;
              void scheduleTimerNotification(`${slug}:${ci}`, t.recipeTitle, t.stepLabel, nextSec);
              return { ...t, totalSec: t.totalSec + 60, remainingSec: nextSec, finished: false, running: true };
            })
          )
        }
        onDone={(slug, ci, e) => {
          void cancelTimerNotification(`${slug}:${ci}`);
          setTimers(prev => prev.filter(t => !(t.slug === slug && t.cellIndex === ci)));
          const r = bySlug[slug];
          if (r && !getProgress(r).done.includes(ci)) {
            handleTapCell(r, ci, e.clientX, e.clientY);
          }
        }}
        onDismiss={(slug, ci) => {
          void cancelTimerNotification(`${slug}:${ci}`);
          setTimers(prev => prev.filter(t => !(t.slug === slug && t.cellIndex === ci)));
        }}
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
            className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl px-5 py-3 text-[13px] font-semibold lg:bottom-6"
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
