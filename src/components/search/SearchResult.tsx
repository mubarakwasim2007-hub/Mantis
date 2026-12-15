import React from 'react';
import { BookOpen, CalendarDays, CheckSquare, FileText, Target, ListChecks } from 'lucide-react';
import { SearchResult as Result } from './searchService';

const icons = {
  Task: ListChecks,
  Habit: CheckSquare,
  Goal: Target,
  Note: FileText,
  Subject: BookOpen,
  Calendar: CalendarDays,
};

export const SearchResultRow: React.FC<{ result: Result; selected: boolean; onSelect: () => void }> = ({ result, selected, onSelect }) => {
  const Icon = icons[result.entity];
  return (
    <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={onSelect}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${selected ? 'bg-cyan-500/15 text-white' : 'text-slate-300 hover:bg-white/[0.05]'}`}>
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${selected ? 'border-cyan-400/30 bg-cyan-500/10 text-cyan-300' : 'border-white/[0.08] bg-white/[0.03] text-slate-400'}`}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-medium">{result.title}</span>
        {result.subtitle && <span className="mt-1 block truncate text-[10px] text-slate-500">{result.subtitle}</span>}
      </span>
      <span className="shrink-0 rounded-md border border-white/[0.08] px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-slate-500">{result.entity}</span>
    </button>
  );
};
