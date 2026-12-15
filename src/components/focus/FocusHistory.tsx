import React from 'react';
import { Trash2 } from 'lucide-react';
import { FocusSession, Subject } from '../../db/db';

interface Props {
  sessions: FocusSession[];
  subjects: Subject[];
  onClear: () => void;
}

function durationLabel(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export const FocusHistory: React.FC<Props> = ({ sessions, subjects, onClear }) => {
  const subjectMap = new Map(subjects.map((subject) => [subject.id, subject.name || subject.code]));
  return (
    <div className="glass-card rounded-3xl p-5 border border-white/10">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-white">Recent sessions</h3>
        {sessions.length > 0 && (
          <button type="button" onClick={onClear} className="flex items-center gap-1.5 rounded-lg border border-rose-400/20 bg-rose-500/10 px-2.5 py-1.5 text-[10px] font-semibold text-rose-200 hover:bg-rose-500/15">
            <Trash2 className="h-3 w-3" /> Clear
          </button>
        )}
      </div>
      {sessions.length === 0 ? (
        <p className="mt-4 text-xs text-slate-500">Completed and stopped sessions will appear here.</p>
      ) : (
        <div className="mt-3 space-y-2">
          {sessions.slice(0, 8).map((session) => (
            <div key={session.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-slate-200">
                  {session.customActivity || (session.subjectId ? subjectMap.get(session.subjectId) : null) || (session.sessionType === 'stopwatch' ? 'Stopwatch' : session.sessionType === 'focus' ? 'Focus session' : 'Break')}
                </p>
                <p className="mt-1 text-[10px] text-slate-500">
                  {new Date(session.startTimestamp).toLocaleDateString()} · {session.completed ? 'Completed' : 'Stopped'}
                </p>
              </div>
              <span className="shrink-0 font-mono text-xs text-cyan-300">{durationLabel(session.durationMs)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
