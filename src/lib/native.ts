import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { DayKey } from './planner';

export const isNativePlatform = (): boolean => {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
};

export type HapticKind = 'light' | 'medium' | 'heavy' | 'selection' | 'success' | 'warning' | 'error';

/**
 * Fires crisp native Android haptics via Capacitor when running in the Android app,
 * falling back to navigator.vibrate on mobile web browsers.
 */
export function nativeHaptic(kind: HapticKind, fallbackPattern?: number | number[]) {
  if (isNativePlatform()) {
    try {
      switch (kind) {
        case 'light':
          void Haptics.impact({ style: ImpactStyle.Light });
          return;
        case 'medium':
          void Haptics.impact({ style: ImpactStyle.Medium });
          return;
        case 'heavy':
          void Haptics.impact({ style: ImpactStyle.Heavy });
          return;
        case 'selection':
          void Haptics.selectionChanged();
          return;
        case 'success':
          void Haptics.notification({ type: NotificationType.Success });
          return;
        case 'warning':
          void Haptics.notification({ type: NotificationType.Warning });
          return;
        case 'error':
          void Haptics.notification({ type: NotificationType.Error });
          return;
      }
    } catch {
      // ignore if unavailable
    }
  }
  try {
    if (fallbackPattern !== undefined) navigator.vibrate?.(fallbackPattern);
  } catch {
    // not supported
  }
}

/** Deterministic positive 32-bit int ID from a string key for LocalNotifications. */
function hashNotificationId(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Keep in 10000..999999999 so it never collides with daily reminder IDs (7000..7099)
  return 10000 + (Math.abs(h) % 900000000);
}

let permissionChecked = false;
let permissionGranted = false;

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!isNativePlatform()) return false;
  if (permissionChecked && permissionGranted) return true;
  try {
    const status = await LocalNotifications.checkPermissions();
    if (status.display === 'granted') {
      permissionChecked = true;
      permissionGranted = true;
      return true;
    }
    const req = await LocalNotifications.requestPermissions();
    permissionChecked = true;
    permissionGranted = req.display === 'granted';
    return permissionGranted;
  } catch {
    return false;
  }
}

/** Schedule an exact native Android notification for a running cooking timer. */
export async function scheduleTimerNotification(
  timerKey: string,
  recipeTitle: string,
  stepLabel: string,
  secondsFromNow: number
): Promise<void> {
  if (!isNativePlatform() || secondsFromNow <= 0) return;
  const ok = await ensureNotificationPermission();
  if (!ok) return;
  const id = hashNotificationId(timerKey);
  try {
    await LocalNotifications.cancel({ notifications: [{ id }] });
    await LocalNotifications.schedule({
      notifications: [
        {
          id,
          title: `Timer done · ${recipeTitle}`,
          body: stepLabel,
          schedule: {
            at: new Date(Date.now() + secondsFromNow * 1000),
            allowWhileIdle: true,
          },
          smallIcon: 'ic_stat_knife',
          iconColor: '#E61E2A',
        },
      ],
    });
  } catch {
    // ignore scheduling error
  }
}

export async function cancelTimerNotification(timerKey: string): Promise<void> {
  if (!isNativePlatform()) return;
  const id = hashNotificationId(timerKey);
  try {
    await LocalNotifications.cancel({ notifications: [{ id }] });
  } catch {
    // ignore
  }
}

// Capacitor Weekday enum: 1 = Sunday, 2 = Monday, ..., 7 = Saturday
const DAY_TO_CAP_WEEKDAY: Record<DayKey, number> = {
  Sun: 1,
  Mon: 2,
  Tue: 3,
  Wed: 4,
  Thu: 5,
  Fri: 6,
  Sat: 7,
};

const PREV_DAY: Record<DayKey, DayKey> = {
  Mon: 'Sun',
  Tue: 'Mon',
  Wed: 'Tue',
  Thu: 'Wed',
  Fri: 'Thu',
  Sat: 'Fri',
  Sun: 'Sat',
};

const DAY_LABEL: Record<DayKey, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};

/**
 * Syncs recurring native Android reminders based on Plan settings:
 * - 2:00 PM on cooking days: Instacart / grocery check reminder
 * - 6:30 PM the night before each office day: pack tomorrow's office lunch reminder
 */
export async function syncPlanReminders(cookingDays: DayKey[], officeDays: DayKey[]): Promise<void> {
  if (!isNativePlatform()) return;
  const ok = await ensureNotificationPermission();
  if (!ok) return;

  // Cancel previous plan reminders (IDs 7000..7030)
  const toCancel = Array.from({ length: 30 }, (_, i) => ({ id: 7000 + i }));
  try {
    await LocalNotifications.cancel({ notifications: toCancel });
  } catch {
    // ignore
  }

  const notifications: Parameters<typeof LocalNotifications.schedule>[0]['notifications'] = [];
  let nextId = 7000;

  for (const day of cookingDays) {
    notifications.push({
      id: nextId++,
      title: "Shef's Kitchen · Grocery check",
      body: `Cooking tonight (${DAY_LABEL[day]}) — check your grocery list before 2:00 PM.`,
      schedule: {
        on: { weekday: DAY_TO_CAP_WEEKDAY[day], hour: 13, minute: 45 },
        repeats: true,
        allowWhileIdle: true,
      },
      smallIcon: 'ic_stat_knife',
      iconColor: '#E61E2A',
    });
  }

  for (const officeDay of officeDays) {
    const prepNight = PREV_DAY[officeDay];
    notifications.push({
      id: nextId++,
      title: `Pack ${DAY_LABEL[officeDay]} office lunch`,
      body: `Tonight's dinner doubles as your ${DAY_LABEL[officeDay]} work lunch — pack a portion while it's fresh.`,
      schedule: {
        on: { weekday: DAY_TO_CAP_WEEKDAY[prepNight], hour: 18, minute: 30 },
        repeats: true,
        allowWhileIdle: true,
      },
      smallIcon: 'ic_stat_knife',
      iconColor: '#E61E2A',
    });
  }

  if (notifications.length > 0) {
    try {
      await LocalNotifications.schedule({ notifications });
    } catch {
      // ignore
    }
  }
}

/** Sync Android status bar icon brightness and background color with Light/Dark theme. */
export function syncStatusBarTheme(theme: 'atelier' | 'hearth') {
  if (!isNativePlatform()) return;
  const isDark = theme === 'hearth';
  void StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {});
  void StatusBar.setBackgroundColor({ color: isDark ? '#0F0F10' : '#FFFFFF' }).catch(() => {});
}

/** Keep screen awake during Cook Mode or active timers using Web Wake Lock (supported natively in Android WebView). */
let wakeLockSentinel: WakeLockSentinel | null = null;
export async function setScreenWakeLock(active: boolean) {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
  try {
    if (active) {
      if (!wakeLockSentinel) {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
        wakeLockSentinel.addEventListener('release', () => {
          wakeLockSentinel = null;
        });
      }
    } else if (wakeLockSentinel) {
      await wakeLockSentinel.release();
      wakeLockSentinel = null;
    }
  } catch {
    // ignore if page is hidden or unsupported
  }
}

/** Register Android hardware/gesture Back button handler inside Capacitor. */
export function installAndroidBackHandler(onBack: () => boolean): () => void {
  if (!isNativePlatform()) return () => {};
  let removeHandle: (() => Promise<void>) | null = null;
  void CapApp.addListener('backButton', () => {
    const handled = onBack();
    if (!handled) {
      void CapApp.exitApp();
    }
  }).then(handle => {
    removeHandle = () => handle.remove();
  });
  return () => {
    if (removeHandle) void removeHandle();
  };
}
