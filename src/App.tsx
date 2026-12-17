/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { lazy, Suspense, useState, useEffect } from 'react';
import { Sidebar, NavTab } from './components/Sidebar.tsx';
const DashboardGrid = lazy(() => import('./components/DashboardGrid.tsx').then((module) => ({ default: module.DashboardGrid })));
const HabitTrackerView = lazy(() => import('./components/HabitTrackerView.tsx').then((module) => ({ default: module.HabitTrackerView })));
const GoalsView = lazy(() => import('./components/GoalsView.tsx').then((module) => ({ default: module.GoalsView })));
const StudyPlannerView = lazy(() => import('./components/StudyPlannerView.tsx').then((module) => ({ default: module.StudyPlannerView })));
const NotesView = lazy(() => import('./components/NotesView.tsx').then((module) => ({ default: module.NotesView })));
const AnalyticsView = lazy(() => import('./components/AnalyticsView.tsx').then((module) => ({ default: module.AnalyticsView })));
const SettingsView = lazy(() => import('./components/SettingsView.tsx').then((module) => ({ default: module.SettingsView })));
const CalendarView = lazy(() => import('./components/CalendarView.tsx').then((module) => ({ default: module.CalendarView })));
const FocusView = lazy(() => import('./components/FocusView.tsx').then((module) => ({ default: module.FocusView })));
const TasksView = lazy(() => import('./components/TasksView.tsx').then((module) => ({ default: module.TasksView })));
import { Menu, X, Sparkles, Flame, Plus } from 'lucide-react';
import { MantisLogo } from './components/MantisLogo.tsx';
import { startPomodoro } from './db/focusService.ts';
import { CommandPalette } from './components/CommandPalette.tsx';
import { QuickCaptureModal } from './components/QuickCaptureModal.tsx';
import { SearchResult } from './components/search/searchService.ts';
import { profileName, useProfile } from './components/profile.tsx';

export default function App() {
  const getTabFromHash = (): NavTab => {
    const hash = window.location.hash.replace(/^#/, '') as NavTab;
    const validTabs: NavTab[] = ['dashboard', 'calendar', 'planner', 'tasks', 'habits', 'goals', 'notes', 'focus', 'analytics', 'settings'];
    return validTabs.includes(hash) ? hash : 'dashboard';
  };

  const [activeTab, setActiveTabState] = useState<NavTab>(getTabFromHash);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const profile = useProfile();

  const setActiveTab = (tab: NavTab) => {
    setActiveTabState(tab);
    window.history.replaceState(null, '', `#${tab}`);
  };

  const quickStartFocus = async () => {
    await startPomodoro();
    setActiveTab('focus');
  };

  const navigateSearchResult = (result: SearchResult) => {
    setSearchOpen(false);
    setActiveTab(result.tab);
  };

  useEffect(() => {
    const handleHashChange = () => setActiveTabState(getTabFromHash());
    window.addEventListener('hashchange', handleHashChange);
    if (!window.location.hash) window.history.replaceState(null, '', '#dashboard');
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const editing = !!target?.closest('input, textarea, select, [contenteditable="true"]');

      if (event.key === 'Escape') {
        setSearchOpen(false);
        setCaptureOpen(false);
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCaptureOpen(false);
        setSearchOpen(true);
        return;
      }

      if (!editing && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        setSearchOpen(false);
        setCaptureOpen(true);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  // Render the full-page view cleanly based on active sidebar navigation
  const renderMainContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardGrid onNavigate={setActiveTab} />;
      case 'planner':
        return <StudyPlannerView />;
      case 'calendar':
        return <CalendarView />;
      case 'tasks':
        return <TasksView />;
      case 'focus':
        return <FocusView />;
      case 'habits':
        return <HabitTrackerView />;
      case 'goals':
        return <GoalsView />;
      case 'notes':
        return <NotesView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardGrid onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-slate-950 text-slate-100 font-['Plus_Jakarta_Sans',sans-serif] overflow-x-hidden flex flex-col">
      {/* 
        MUTED CALM DARK AMBIENT BACKGROUND
        Deep charcoal/slate canvas with low-opacity soft indigo and graphite blurs
      */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {/* Deep calm slate base */}
        <div className="absolute inset-0 bg-[#090d16]" />

        {/* Soft, low-opacity ambient blurs (no loud neons) */}
        <div className="absolute -top-[10%] -left-[10%] w-[50vw] h-[55vh] rounded-full bg-slate-800/25 blur-[150px]" />
        <div className="absolute top-[10%] left-[20%] w-[45vw] h-[50vh] rounded-full bg-indigo-950/35 blur-[160px]" />
        <div className="absolute top-[15%] left-[5%] w-[35vw] h-[40vh] rounded-full bg-cyan-950/15 blur-[140px]" />
        <div className="absolute top-[25%] -right-[5%] w-[40vw] h-[55vh] rounded-full bg-zinc-800/20 blur-[150px]" />
        <div className="absolute -bottom-[10%] right-[5%] w-[45vw] h-[50vh] rounded-full bg-slate-800/20 blur-[160px]" />

        {/* Subtle noise / specular texture overlay */}
        <div className="absolute inset-0 opacity-[0.025] bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
      </div>

      {/* Mobile Top Navigation Header (visible only on small mobile viewports) */}
      <div className="md:hidden relative z-30 px-4 py-3.5 flex items-center justify-between glass-pill border-b border-white/10 m-3 rounded-2xl">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            type="button"
            className="p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-2">
            <MantisLogo size={24} />
            <span className="font-bold text-white text-base">Mantis</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <button type="button" onClick={() => setCaptureOpen(true)} aria-label="Quick capture" className="flex h-8 w-8 items-center justify-center rounded-full border border-cyan-400/20 bg-cyan-500/10 text-cyan-300">
            <Plus className="h-4 w-4" />
          </button>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-semibold">
            {profile.course || profile.semester || profileName(profile)}
          </span>
        </div>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-2xl p-6 pt-16 flex flex-col justify-between">
          <Sidebar
            activeTab={activeTab}
            onQuickStart={quickStartFocus}
            onQuickCapture={() => setCaptureOpen(true)}
            setActiveTab={(tab) => {
              setActiveTab(tab);
              setMobileMenuOpen(false);
            }}
          />
        </div>
      )}

      {/* Fixed Desktop Left Sidebar */}
      <div className="hidden md:block relative z-20 w-full sticky top-0 border-b border-white/10 bg-slate-950/20 backdrop-blur-xl">
        <Sidebar
          activeTab={activeTab}
          onQuickStart={quickStartFocus}
          onQuickCapture={() => setCaptureOpen(true)}
          setActiveTab={setActiveTab}
        />
      </div>

      {/* Main Full-Page Content Viewport */}
      <main className="relative z-10 w-full flex-1 min-w-0 min-h-screen overflow-y-auto">
        <Suspense
          fallback={
            <div className="flex min-h-[40vh] items-center justify-center">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-400" />
            </div>
          }
        >
          {renderMainContent()}
        </Suspense>
      </main>
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} onNavigate={navigateSearchResult} />
      <QuickCaptureModal open={captureOpen} onClose={() => setCaptureOpen(false)} />
    </div>
  );
}
