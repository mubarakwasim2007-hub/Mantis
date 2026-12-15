import React, { useState } from 'react';
import { LayoutDashboard, CalendarDays, BookOpen, ListChecks, CheckSquare, Target, FileText, Timer, BarChart3, Settings, Bell, Menu, X, Plus } from 'lucide-react';

export type NavTab = 'dashboard' | 'calendar' | 'planner' | 'tasks' | 'habits' | 'goals' | 'notes' | 'focus' | 'analytics' | 'settings';
interface SidebarProps { activeTab: NavTab; setActiveTab: (tab: NavTab) => void; onQuickStart?: () => void; onQuickCapture?: () => void; }
const NAV_ITEMS: { id: NavTab; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }, { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'planner', label: 'Study Planner', icon: BookOpen }, { id: 'tasks', label: 'Tasks', icon: ListChecks },
  { id: 'habits', label: 'Habit Tracker', icon: CheckSquare }, { id: 'goals', label: 'Goals', icon: Target },
  { id: 'notes', label: 'Notes', icon: FileText }, { id: 'focus', label: 'Focus', icon: Timer },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 }, { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, onQuickStart, onQuickCapture }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const databaseReady = typeof window !== 'undefined' && 'indexedDB' in window;
  const select = (tab: NavTab) => { setActiveTab(tab); setMobileMenuOpen(false); };
  return <header className="sticky top-0 z-50 w-full px-4 pt-3 pb-2 pointer-events-none">
    <nav className="pointer-events-auto mx-auto max-w-7xl h-14 px-3 rounded-2xl bg-[#0d1322]/80 backdrop-blur-xl border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.45)] flex items-center gap-2">
      <button type="button" onClick={() => select('dashboard')} className="flex shrink-0 items-center gap-2.5 pl-1 pr-2 py-1 rounded-xl hover:bg-white/[0.04]"><div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 flex items-center justify-center text-slate-950 font-extrabold text-sm">M</div><span className="font-bold tracking-tight text-white text-base">Mantis</span></button>
      <div className="hidden lg:flex flex-1 items-center gap-1 bg-white/[0.03] p-1 rounded-xl border border-white/[0.05]">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => { const isActive = activeTab === id; return <button key={id} type="button" onClick={() => select(id)} title={label} aria-label={label} className={`flex min-w-0 flex-1 items-center justify-center px-2.5 py-1.5 rounded-lg transition-colors ${isActive ? 'bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border border-cyan-400/30' : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'}`}><Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} /></button>; })}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2.5">
        <button type="button" onClick={onQuickStart} title="Quick start 25-minute focus" aria-label="Quick start focus" className="hidden sm:flex h-8 items-center gap-1.5 rounded-full border border-cyan-400/20 bg-cyan-500/10 px-2.5 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/20"><Timer className="h-3.5 w-3.5" /><span>Focus</span></button>
        <button type="button" onClick={onQuickCapture} title="Quick capture (Ctrl/Cmd+N)" aria-label="Quick capture" className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white"><Plus className="h-4 w-4" /></button>
        <div className="group relative hidden sm:flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.04] border border-white/[0.08]" title={databaseReady ? 'Local DB ready' : 'Local DB unavailable'}><span className={`h-2 w-2 rounded-full ${databaseReady ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.8)]'}`} /><span className="pointer-events-none absolute right-0 top-full z-50 mt-2 whitespace-nowrap rounded-lg border border-white/10 bg-[#0d1322] px-2.5 py-1.5 text-[10px] text-slate-200 opacity-0 shadow-xl transition-opacity group-hover:opacity-100">{databaseReady ? 'Local DB ready' : 'Local DB unavailable'}</span></div>
        <div className="relative"><button type="button" onClick={() => setNotificationsOpen((open) => !open)} aria-label="Notifications" className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-300 hover:text-white"><Bell className="w-4 h-4" /></button>{notificationsOpen && <div className="absolute right-0 top-full mt-3 w-72 rounded-2xl glass-card p-4 z-50 shadow-2xl border border-white/15"><p className="text-sm font-semibold text-white">Notifications</p><p className="mt-2 text-xs text-slate-400">Local notifications are ready.</p></div>}</div>
        <button type="button" onClick={() => setMobileMenuOpen((open) => !open)} aria-label="Toggle Menu" className="lg:hidden p-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-300 hover:text-white">{mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}</button>
      </div>
    </nav>
    {mobileMenuOpen && <div className="pointer-events-auto lg:hidden mx-auto max-w-7xl mt-2 p-2 rounded-2xl bg-[#0d1322]/95 backdrop-blur-2xl border border-white/[0.1] shadow-2xl grid grid-cols-2 sm:grid-cols-4 gap-1.5">{NAV_ITEMS.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => select(id)} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium ${activeTab === id ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30' : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'}`}><Icon className="w-4 h-4 shrink-0" /><span>{label}</span></button>)}</div>}
  </header>;
};
export default Sidebar;
