import React from 'react';
import { Pause, Play, RotateCcw, SkipForward, Square } from 'lucide-react';
import { ActiveFocusSession } from '../../db/db';

interface FocusTimerProps {
  session: ActiveFocusSession;
  remainingMs: number;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onSkip: () => void;
  onCancel: () => void;
  onComplete: () => void;
}

function formatTime(ms: number, stopwatch = false): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (stopwatch && hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export const FocusTimer: React.FC<FocusTimerProps> = ({
  session,
  remainingMs,
  onPause,
  onResume,
  onReset,
  onSkip,
  onCancel,
  onComplete,
}) => {
  const isStopwatch = session.mode === 'stopwatch';
  const elapsedOrRemaining = isStopwatch ? remainingMs : remainingMs;
  const progress = isStopwatch
    ? 0
    : session.targetDurationMs > 0
      ? Math.min(100, ((session.targetDurationMs - remainingMs) / session.targetDurationMs) * 100)
      : 0;

  return (
    <div className="glass-card rounded-3xl p-6 sm:p-8 text-center border border-white/10">
      <div className="mx-auto flex h-64 w-64 max-w-full items-center justify-center rounded-full border border-cyan-400/20 bg-slate-950/40 shadow-[0_0_50px_rgba(34,211,238,0.08)]">
        <div className="relative">
          {!isStopwatch && (
            <svg className="absolute -inset-8 h-48 w-48 -rotate-90" viewBox="0 0 192 192" aria-hidden="true">
              <circle cx="96" cy="96" r="88" fill="none" stroke="rgba(148,163,184,.12)" strokeWidth="4" />
              <circle cx="96" cy="96" r="88" fill="none" stroke="#22d3ee" strokeWidth="4" strokeLinecap="round"
                strokeDasharray={552.92} strokeDashoffset={552.92 * (1 - progress / 100)} />
            </svg>
          )}
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
              {session.sessionType === 'focus' ? 'Focus' : session.sessionType === 'stopwatch' ? 'Stopwatch' : session.sessionType === 'long-break' ? 'Long break' : 'Short break'}
            </p>
            <p className="mt-3 font-mono text-5xl font-bold text-white sm:text-6xl">
              {isStopwatch ? formatTime(elapsedOrRemaining, true) : formatTime(elapsedOrRemaining)}
            </p>
            <p className="mt-3 text-[11px] text-slate-400">
              {session.completedPomodoros} completed pomodoro{session.completedPomodoros === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap justify-center gap-2">
        {session.isPaused ? (
          <button type="button" onClick={onResume} className="flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950">
            <Play className="h-4 w-4" /> Resume
          </button>
        ) : (
          <button type="button" onClick={onPause} className="flex items-center gap-2 rounded-xl bg-cyan-500/15 px-5 py-2.5 text-sm font-semibold text-cyan-200 border border-cyan-400/30">
            <Pause className="h-4 w-4" /> Pause
          </button>
        )}
        {isStopwatch ? (
          <button type="button" onClick={onComplete} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-sm text-slate-200">
            <Square className="h-4 w-4" /> Stop & save
          </button>
        ) : (
          <button type="button" onClick={onComplete} className="rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-sm text-slate-200">
            Complete
          </button>
        )}
        {!isStopwatch && (
          <button type="button" onClick={onSkip} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-sm text-slate-200">
            <SkipForward className="h-4 w-4" /> Skip
          </button>
        )}
        <button type="button" onClick={onReset} title="Reset timer" className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-sm text-slate-300">
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
        <button type="button" onClick={onCancel} className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
          Cancel
        </button>
      </div>
    </div>
  );
};
