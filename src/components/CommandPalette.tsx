import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { searchWorkspace, SearchResult } from './search/searchService';
import { SearchResultRow } from './search/SearchResult';

interface Props {
  open: boolean;
  onClose: () => void;
  onNavigate: (result: SearchResult) => void;
}

export const CommandPalette: React.FC<Props> = ({ open, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelectedIndex(0);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }, [open]);

  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(async () => {
      const next = await searchWorkspace(query);
      if (active) {
        setResults(next);
        setSelectedIndex(0);
      }
    }, 80);
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [query]);

  const grouped = useMemo(() => {
    const map = new Map<string, SearchResult[]>();
    results.forEach((result) => map.set(result.entity, [...(map.get(result.entity) || []), result]));
    return Array.from(map.entries());
  }, [results]);

  if (!open) return null;

  const handleKeys = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') onClose();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedIndex((index) => Math.min(results.length - 1, index + 1));
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedIndex((index) => Math.max(0, index - 1));
    }
    if (event.key === 'Enter' && results[selectedIndex]) onNavigate(results[selectedIndex]);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/70 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="glass-card w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 shadow-2xl" onKeyDown={handleKeys}>
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <Search className="h-4 w-4 text-cyan-300" />
          <input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks, habits, goals, notes, subjects, and calendar..."
            className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500" />
          <button type="button" onClick={onClose} aria-label="Close search" className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[55vh] overflow-y-auto p-2">
          {!query.trim() ? (
            <p className="px-3 py-8 text-center text-xs text-slate-500">Type to search your workspace.</p>
          ) : results.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-slate-500">No matching records.</p>
          ) : grouped.map(([entity, items]) => (
            <section key={entity} className="mb-2">
              <p className="px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">{entity}s</p>
              {items.map((result) => {
                const index = results.indexOf(result);
                return <SearchResultRow key={result.id} result={result} selected={selectedIndex === index} onSelect={() => onNavigate(result)} />;
              })}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
