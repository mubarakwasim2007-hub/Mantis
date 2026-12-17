import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Timer, Square, BookOpen, Target, RotateCcw } from 'lucide-react';
import { db, ActiveFocusSession } from '../db/db';
import {
  clearActiveFocusSession,
  getActiveFocusSession,
  getElapsedMs,
  getFocusSettings,
  getDailyFocusTarget,
  pauseActiveSession,
  resumeActiveSession,
  saveActiveFocusSession,
  saveDailyFocusTarget,
  saveFocusSession,
  saveFocusSettings,
  startPomodoro,
  startStopwatch,
  DEFAULT_FOCUS_SETTINGS,
  FocusSettings,
} from '../db/focusService';
import { FocusTimer } from './focus/FocusTimer';
import { FocusSettingsPanel } from './focus/FocusSettings';
import { FocusHistory } from './focus/FocusHistory';

function startOfDay(date = new Date()) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy.getTime();
}

function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export const FocusView: React.FC = () => {
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) || [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) || [];
  const sessions = useLiveQuery(
    () => db.focusSessions.orderBy('startTimestamp').reverse().limit(8).toArray(),
    []
  ) || [];
  const [active, setActive] = useState<ActiveFocusSession | null>(null);
  const [now, setNow] = useState(Date.now());
  const [recoveryAvailable, setRecoveryAvailable] = useState(false);
  const [settings, setSettingsState] = useState<FocusSettings>(() => getFocusSettings());
  const [dailyTarget, setDailyTarget] = useState(() => getDailyFocusTarget());
  const [taskId, setTaskId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [activity, setActivity] = useState('');
  const [notes, setNotes] = useState('');
  const completingRef = useRef(false);

  useEffect(() => {
    getActiveFocusSession().then((saved) => {
      if (saved) {
        setActive(saved);
        setRecoveryAvailable(true);
      }
    });
  }, []);

  useEffect(() => {
    if (!active) return;
    const refresh = () => setNow(Date.now());
    const interval = window.setInterval(refresh, 1000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [active]);

  useEffect(() => {
    if (!active || active.mode !== 'pomodoro' || active.isPaused) return;
    const elapsed = getElapsedMs(active, now);
    if (elapsed >= active.targetDurationMs && !completingRef.current) {
      completingRef.current = true;
      void completeSession().finally(() => {
        completingRef.current = false;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-hooks
  }, [now, active]);

  const elapsedMs = active ? getElapsedMs(active, now) : 0;
  const remainingMs = active
    ? active.mode === 'stopwatch'
      ? elapsedMs
      : Math.max(0, active.targetDurationMs - elapsedMs)
    : 0;

  const association = () => ({
    taskId: taskId ? Number(taskId) : undefined,
    subjectId: subjectId ? Number(subjectId) : undefined,
    customActivity: activity.trim() || undefined,
    notes: notes.trim() || undefined,
  });

  const beginPomodoro = async (sessionType: 'focus' | 'short-break' | 'long-break' = 'focus') => {
    const started = await startPomodoro({ sessionType, completedPomodoros: active?.completedPomodoros || 0, ...association() });
    setActive(started);
    setNow(Date.now());
    setRecoveryAvailable(false);
  };

  const beginStopwatch = async () => {
    const started = await startStopwatch(association());
    setActive(started);
    setNow(Date.now());
    setRecoveryAvailable(false);
  };

  const pause = async () => {
    if (!active) return;
    setActive(await pauseActiveSession(active));
  };

  const resume = async () => {
    if (!active) return;
    setActive(await resumeActiveSession(active));
    setRecoveryAvailable(false);
  };

  const reset = async () => {
    if (!active) return;
    if (active.mode === 'stopwatch') {
      setActive(await startStopwatch(association()));
    } else {
      setActive(await startPomodoro({
        sessionType: active.sessionType as 'focus' | 'short-break' | 'long-break',
        targetMinutes: active.targetDurationMs / 60000,
        completedPomodoros: active.completedPomodoros,
        ...association(),
      }));
    }
    setNow(Date.now());
  };

  const cancel = async () => {
    await clearActiveFocusSession();
    setActive(null);
    setRecoveryAvailable(false);
  };

  const completeSession = async () => {
    if (!active) return;
    const elapsed = getElapsedMs(active, Date.now());
    if (active.mode === 'stopwatch') {
      await saveFocusSession(active, elapsed, elapsed > 0);
      await clearActiveFocusSession();
      setActive(null);
      return;
    }

    await saveFocusSession(active, active.targetDurationMs, true);
    if (active.sessionType === 'focus') {
      const count = active.completedPomodoros + 1;
      const nextType = count > 0 && count % settings.longBreakAfter === 0 ? 'long-break' : 'short-break';
      const started = await startPomodoro({
        sessionType: nextType,
        completedPomodoros: count,
        ...association(),
      });
      setActive(started);
    } else {
      const started = await startPomodoro({
        sessionType: 'focus',
        completedPomodoros: active.completedPomodoros,
        ...association(),
      });
      setActive(started);
    }
  };

  const skip = async () => {
    if (!active) return;
    await saveFocusSession(active, getElapsedMs(active, Date.now()), false);
    if (active.sessionType === 'focus') {
      const count = active.completedPomodoros;
      const nextType = count > 0 && count % settings.longBreakAfter === 0 ? 'long-break' : 'short-break';
      setActive(await startPomodoro({ sessionType: nextType, completedPomodoros: count, ...association() }));
    } else {
      setActive(await startPomodoro({ sessionType: 'focus', completedPomodoros: active.completedPomodoros, ...association() }));
    }
  };

  const changeSettings = (next: FocusSettings) => {
    setSettingsState(next);
    saveFocusSettings(next);
  };

  const changeTarget = (minutes: number) => {
    setDailyTarget(Math.max(0, minutes));
    saveDailyFocusTarget(Math.max(0, minutes));
  };

  const resetDefaults = () => {
    setSettingsState(DEFAULT_FOCUS_SETTINGS);
    saveFocusSettings(DEFAULT_FOCUS_SETTINGS);
    setDailyTarget(120);
    saveDailyFocusTarget(120);
  };

  const clearRecentSessions = async () => {
    await db.focusSessions.clear();
  };

  const focusSummary = useMemo(() => {
    const nowMs = Date.now();
    const dayStart = startOfDay();
    const weekStart = nowMs - 7 * 24 * 60 * 60 * 1000;
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    let todayMs = 0;
    let weekMs = 0;
    let monthMs = 0;
    let completedCount = 0;
    const subjectMinutes = new Map<string, number>();

    sessions.forEach((session) => {
      if (session.sessionType !== 'focus') return;
      const duration = session.durationMs || 0;
      if (session.startTimestamp >= dayStart) todayMs += duration;
      if (session.startTimestamp >= weekStart) weekMs += duration;
      if (session.startTimestamp >= monthStart.getTime()) monthMs += duration;
      if (session.completed) completedCount++;
      if (session.subjectId != null) {
        const key = String(session.subjectId);
        subjectMinutes.set(key, (subjectMinutes.get(key) || 0) + duration);
      }
    });

    const subjectTotals = subjects
      .map((subject) => ({
        subject,
        minutes: subjectMinutes.get(String(subject.id)) || 0,
      }))
      .filter((item) => item.minutes > 0)
      .sort((a, b) => b.minutes - a.minutes);

    return { todayMs, weekMs, monthMs, completedCount, subjectTotals };
  }, [sessions, subjects]);
  const { todayMs, weekMs, monthMs, completedCount, subjectTotals } = focusSummary;
  const targetProgress = dailyTarget > 0 ? Math.min(100, (todayMs / (dailyTarget * 60000)) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 md:px-8">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">Focus</h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">Timestamp-based timer with local session history</p>
        </div>
        {active && (
          <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-200">
            Session active
          </div>
        )}
      </header>

      {recoveryAvailable && active && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/20 bg-cyan-500/[0.08] p-4">
          <div>
            <p className="text-sm font-semibold text-white">Recovered active session</p>
            <p className="mt-1 text-xs text-slate-400">Elapsed time was recalculated from saved timestamps.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={resume} className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950">Resume</button>
            <button type="button" onClick={cancel} className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">Discard</button>
          </div>
        </div>
      )}

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(280px,.75fr)]">
        <div>
          {active ? (
            <FocusTimer
              session={active}
              remainingMs={remainingMs}
              onPause={pause}
              onResume={resume}
              onReset={reset}
              onSkip={skip}
              onCancel={cancel}
              onComplete={completeSession}
            />
          ) : (
            <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/10">
              <div className="mx-auto max-w-sm text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-cyan-500/10 border border-cyan-400/20">
                  <Timer className="h-8 w-8 text-cyan-300" />
                </div>
                <h2 className="mt-5 text-lg font-semibold text-white">Start a focus session</h2>
                <p className="mt-2 text-xs text-slate-400">Choose Pomodoro or a manual stopwatch.</p>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <label className="text-[11px] text-slate-400">
                  Subject
                  <select value={subjectId} onChange={(event) => setSubjectId(event.target.value)} className="mt-1.5 w-full rounded-xl glass-input px-3 py-2 text-sm text-white">
                    <option value="">No subject</option>
                    {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name || subject.code}</option>)}
                  </select>
                </label>
                <label className="text-[11px] text-slate-400">
                  Task
                  <select value={taskId} onChange={(event) => setTaskId(event.target.value)} className="mt-1.5 w-full rounded-xl glass-input px-3 py-2 text-sm text-white">
                    <option value="">No task</option>
                    {tasks.filter((task) => task.status !== 'completed').map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
                  </select>
                </label>
              </div>
              <label className="mt-3 block text-[11px] text-slate-400">
                Activity name
                <input value={activity} onChange={(event) => setActivity(event.target.value)} placeholder="Custom activity" className="mt-1.5 w-full rounded-xl glass-input px-3 py-2 text-sm text-white placeholder-slate-500" />
              </label>
              <label className="mt-3 block text-[11px] text-slate-400">
                Notes
                <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} className="mt-1.5 w-full resize-none rounded-xl glass-input px-3 py-2 text-sm text-white placeholder-slate-500" />
              </label>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => beginPomodoro('focus')} className="flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950">
                  <Timer className="h-4 w-4" /> Start {settings.focusMinutes}m
                </button>
                <button type="button" onClick={beginStopwatch} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-5 py-2.5 text-sm text-slate-200">
                  <Square className="h-4 w-4" /> Stopwatch
                </button>
                <button type="button" onClick={resetDefaults} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-5 py-2.5 text-sm text-slate-300">
                  <RotateCcw className="h-4 w-4" /> Reset
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <FocusSettingsPanel settings={settings} dailyTarget={dailyTarget} onChangeSettings={changeSettings} onChangeTarget={changeTarget} />
          <FocusHistory sessions={sessions} subjects={subjects} onClear={clearRecentSessions} />
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-card rounded-2xl p-4"><p className="text-[11px] text-slate-400">Today</p><p className="mt-1 text-xl font-bold text-white">{formatDuration(todayMs)}</p></div>
        <div className="glass-card rounded-2xl p-4"><p className="text-[11px] text-slate-400">This week</p><p className="mt-1 text-xl font-bold text-white">{formatDuration(weekMs)}</p></div>
        <div className="glass-card rounded-2xl p-4"><p className="text-[11px] text-slate-400">This month</p><p className="mt-1 text-xl font-bold text-white">{formatDuration(monthMs)}</p></div>
        <div className="glass-card rounded-2xl p-4"><p className="text-[11px] text-slate-400">Completed</p><p className="mt-1 text-xl font-bold text-white">{completedCount}</p></div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="glass-card rounded-3xl p-5 border border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2"><Target className="h-4 w-4 text-cyan-400" /><h3 className="text-sm font-semibold text-white">Daily target</h3></div>
            <span className="font-mono text-xs text-cyan-300">{targetProgress.toFixed(0)}%</span>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.06]">
            <div className="h-full rounded-full bg-cyan-400 transition-all" style={{ width: `${targetProgress}%` }} />
          </div>
          <p className="mt-2 text-[11px] text-slate-400">{formatDuration(todayMs)} of {dailyTarget}m</p>
        </div>
        <div className="glass-card rounded-3xl p-5 border border-white/10">
          <div className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-cyan-400" /><h3 className="text-sm font-semibold text-white">Focus by subject</h3></div>
          {subjectTotals.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No subject-linked focus sessions yet.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {subjectTotals.slice(0, 5).map(({ subject, minutes }) => (
                <div key={subject.id} className="flex items-center justify-between text-xs">
                  <span className="truncate text-slate-300">{subject.name || subject.code}</span>
                  <span className="font-mono text-cyan-300">{formatDuration(minutes)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
