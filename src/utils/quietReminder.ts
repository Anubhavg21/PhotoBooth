import { todaysPrompt } from './dailyPrompt';
import { keptPageToday, listKeeps } from './keeps';

const PREFS_KEY = 'kept_quiet_reminder_v1';
const SENT_KEY = 'kept_quiet_reminder_sent_v1';

export interface QuietReminderPrefs {
  enabled: boolean;
  hour: number;
  minute: number;
}

const DEFAULT_PREFS: QuietReminderPrefs = {
  enabled: false,
  hour: 19,
  minute: 0,
};

function clampHour(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_PREFS.hour;
  return Math.min(23, Math.max(0, Math.round(value)));
}

function clampMinute(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_PREFS.minute;
  return Math.min(59, Math.max(0, Math.round(value)));
}

export function todayStamp(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function getQuietReminderPrefs(): QuietReminderPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<QuietReminderPrefs>;
    return {
      enabled: parsed.enabled === true,
      hour: clampHour(Number(parsed.hour)),
      minute: clampMinute(Number(parsed.minute)),
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function setQuietReminderPrefs(next: QuietReminderPrefs): QuietReminderPrefs {
  const prefs: QuietReminderPrefs = {
    enabled: next.enabled === true,
    hour: clampHour(next.hour),
    minute: clampMinute(next.minute),
  };
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage issues.
  }
  return prefs;
}

export function reminderTimeValue(prefs = getQuietReminderPrefs()): string {
  return `${String(prefs.hour).padStart(2, '0')}:${String(prefs.minute).padStart(2, '0')}`;
}

export function parseReminderTime(value: string): { hour: number; minute: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return { hour: DEFAULT_PREFS.hour, minute: DEFAULT_PREFS.minute };
  return { hour: clampHour(Number(match[1])), minute: clampMinute(Number(match[2])) };
}

function lastSentDay(): string | null {
  try {
    return localStorage.getItem(SENT_KEY);
  } catch {
    return null;
  }
}

export function markReminderSent(now = new Date()): void {
  try {
    localStorage.setItem(SENT_KEY, todayStamp(now));
  } catch {
    // Ignore storage issues.
  }
}

export function reminderAlreadySentToday(now = new Date()): boolean {
  return lastSentDay() === todayStamp(now);
}

export function msUntilReminder(prefs = getQuietReminderPrefs(), now = new Date()): number {
  const target = new Date(now);
  target.setHours(prefs.hour, prefs.minute, 0, 0);
  return target.getTime() - now.getTime();
}

export function canUseNotifications(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function askReminderPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!canUseNotifications()) return 'unsupported';
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

async function showLocalNotice(prompt: string): Promise<boolean> {
  if (!canUseNotifications() || Notification.permission !== 'granted') return false;
  const options: NotificationOptions = {
    body: prompt,
    tag: 'kept-quiet-reminder',
    data: { url: '/?make=today' },
  };
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration?.showNotification) {
      await registration.showNotification('Kept', options);
      return true;
    }
  } catch {
    // Fall through to a page notification.
  }
  try {
    const notice = new Notification('Kept', options);
    notice.onclick = () => {
      window.focus();
      window.location.assign('/?make=today');
      notice.close();
    };
    return true;
  } catch {
    return false;
  }
}

export async function maybeSendQuietReminder(now = new Date()): Promise<boolean> {
  const prefs = getQuietReminderPrefs();
  if (!prefs.enabled) return false;
  if (reminderAlreadySentToday(now)) return false;
  if (msUntilReminder(prefs, now) > 0) return false;
  const keeps = await listKeeps();
  if (keptPageToday(keeps, now)) {
    markReminderSent(now);
    return false;
  }
  const shown = await showLocalNotice(todaysPrompt());
  if (shown) markReminderSent(now);
  await syncReminderWithWorker();
  return shown;
}

let stopWatch: (() => void) | null = null;

export function startQuietReminderWatch(): () => void {
  stopWatch?.();
  let timer = 0;
  const arm = () => {
    window.clearTimeout(timer);
    const prefs = getQuietReminderPrefs();
    if (!prefs.enabled) return;
    const wait = msUntilReminder(prefs);
    const delay = wait > 0 ? wait : 0;
    timer = window.setTimeout(() => {
      maybeSendQuietReminder().finally(() => {
        const untilTomorrow = new Date();
        untilTomorrow.setHours(24, 0, 5, 0);
        timer = window.setTimeout(arm, Math.max(1000, untilTomorrow.getTime() - Date.now()));
      });
    }, delay);
  };
  arm();
  const onVisible = () => {
    if (document.visibilityState === 'visible') {
      maybeSendQuietReminder().catch(() => undefined);
    }
  };
  const onMessage = (event: MessageEvent) => {
    if (event.data?.type === 'kept-reminder-due') {
      maybeSendQuietReminder().catch(() => undefined);
    }
  };
  document.addEventListener('visibilitychange', onVisible);
  navigator.serviceWorker?.addEventListener('message', onMessage);
  maybeSendQuietReminder().catch(() => undefined);
  stopWatch = () => {
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisible);
    navigator.serviceWorker?.removeEventListener('message', onMessage);
  };
  return stopWatch;
}

export function refreshQuietReminderWatch(): void {
  startQuietReminderWatch();
  syncReminderWithWorker().catch(() => undefined);
}

export async function syncReminderWithWorker(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    registration.active?.postMessage({
      type: 'kept-reminder-sync',
      prefs: getQuietReminderPrefs(),
      sentDay: lastSentDay(),
      prompt: todaysPrompt(),
    });
  } catch {
    // The album still works without the worker.
  }
}
