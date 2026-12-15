import { db, ActiveFocusSession, FocusSession } from './db';

export const FOCUS_SETTINGS_KEY = 'mantis_focus_settings';
export const FOCUS_DAILY_TARGET_KEY = 'mantis_focus_daily_target';

export interface FocusSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakAfter: number;
}

export const DEFAULT_FOCUS_SETTINGS: FocusSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakAfter: 4,
};

export function getFocusSettings(): FocusSettings {
  try {
    return { ...DEFAULT_FOCUS_SETTINGS, ...JSON.parse(localStorage.getItem(FOCUS_SETTINGS_KEY) || '{}') };
  } catch {
    return DEFAULT_FOCUS_SETTINGS;
  }
}

export function saveFocusSettings(settings: FocusSettings): void {
  localStorage.setItem(FOCUS_SETTINGS_KEY, JSON.stringify(settings));
}

export function getDailyFocusTarget(): number {
  return Number(localStorage.getItem(FOCUS_DAILY_TARGET_KEY) || 120);
}

export function saveDailyFocusTarget(minutes: number): void {
  localStorage.setItem(FOCUS_DAILY_TARGET_KEY, String(Math.max(0, minutes)));
}

export async function getActiveFocusSession(): Promise<ActiveFocusSession | undefined> {
  return db.activeFocusSession.get(1);
}

export async function saveActiveFocusSession(session: ActiveFocusSession): Promise<void> {
  await db.activeFocusSession.put({ ...session, updatedAt: Date.now() });
}

export async function clearActiveFocusSession(): Promise<void> {
  await db.activeFocusSession.delete(1);
}

export async function startPomodoro(options: {
  sessionType?: 'focus' | 'short-break' | 'long-break';
  targetMinutes?: number;
  completedPomodoros?: number;
  taskId?: number;
  subjectId?: number;
  customActivity?: string;
  notes?: string;
} = {}): Promise<ActiveFocusSession> {
  const settings = getFocusSettings();
  const sessionType = options.sessionType || 'focus';
  const targetMinutes =
    options.targetMinutes ??
    (sessionType === 'focus'
      ? settings.focusMinutes
      : sessionType === 'long-break'
        ? settings.longBreakMinutes
        : settings.shortBreakMinutes);
  const session: ActiveFocusSession = {
    id: 1,
    mode: 'pomodoro',
    sessionType,
    startedAt: Date.now(),
    pausedDurationMs: 0,
    targetDurationMs: targetMinutes * 60_000,
    isPaused: false,
    completedPomodoros: options.completedPomodoros || 0,
    taskId: options.taskId,
    subjectId: options.subjectId,
    customActivity: options.customActivity,
    notes: options.notes,
    updatedAt: Date.now(),
  };
  await saveActiveFocusSession(session);
  return session;
}

export async function startStopwatch(options: {
  taskId?: number;
  subjectId?: number;
  customActivity?: string;
  notes?: string;
} = {}): Promise<ActiveFocusSession> {
  const session: ActiveFocusSession = {
    id: 1,
    mode: 'stopwatch',
    sessionType: 'stopwatch',
    startedAt: Date.now(),
    pausedDurationMs: 0,
    targetDurationMs: 0,
    isPaused: false,
    completedPomodoros: 0,
    taskId: options.taskId,
    subjectId: options.subjectId,
    customActivity: options.customActivity,
    notes: options.notes,
    updatedAt: Date.now(),
  };
  await saveActiveFocusSession(session);
  return session;
}

export function getElapsedMs(session: ActiveFocusSession, now = Date.now()): number {
  if (session.isPaused) return session.pausedDurationMs;
  return session.pausedDurationMs + Math.max(0, now - session.startedAt);
}

export async function pauseActiveSession(session: ActiveFocusSession): Promise<ActiveFocusSession> {
  if (session.isPaused) return session;
  const paused = {
    ...session,
    pausedDurationMs: getElapsedMs(session),
    isPaused: true,
  };
  await saveActiveFocusSession(paused);
  return paused;
}

export async function resumeActiveSession(session: ActiveFocusSession): Promise<ActiveFocusSession> {
  if (!session.isPaused) return session;
  const resumed = {
    ...session,
    startedAt: Date.now(),
    isPaused: false,
  };
  await saveActiveFocusSession(resumed);
  return resumed;
}

export async function saveFocusSession(
  session: ActiveFocusSession,
  durationMs: number,
  completed: boolean
): Promise<number> {
  const now = Date.now();
  const safeDuration = Math.max(0, durationMs);
  return db.focusSessions.add({
    startTimestamp: now - safeDuration,
    endTimestamp: now,
    durationMs: Math.max(0, durationMs),
    sessionType: session.sessionType,
    completed,
    taskId: session.taskId,
    subjectId: session.subjectId,
    customActivity: session.customActivity,
    notes: session.notes,
    createdAt: new Date(now).toISOString(),
  });
}

export async function getFocusSessions(): Promise<FocusSession[]> {
  return db.focusSessions.orderBy('startTimestamp').reverse().toArray();
}
